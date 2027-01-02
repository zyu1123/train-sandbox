import * as THREE from 'three';
import { AIR } from './air';
import { NOWHERE } from './corners';
import { SEATS } from './seats';
import { STROKES } from './strokes';
import { ROOFED, uRoofAt, uRoofOf, uRoofs } from './roofs';

/**
 * Everything is drawn in pen and wash, like an old engineering plate: brown
 * ink over flat washes on paper.
 *
 * It takes two steps. First every material, instead of a lit colour, writes
 * down what a draughtsman would need to know about each point: its own colour,
 * which way it faces and how much light falls on it, and any strokes that
 * belong to the surface itself (tiles, stones, grass).
 * That is in here. Then the outlines are inked wherever depth, direction or
 * colour jumps, the washes laid, and the paper put underneath: see draughtsman.ts.
 *
 * What a surface looks like is written on its corners, so that a whole model
 * is one mesh and all the models share one shader. Anything in the scene that
 * is not made of `inked` or `wash` material leaves a hole in the drawing.
 */

const MARKS = [
  'plain', // nothing but its colour
  'bare', // nothing: glass, lamps, dark gear
  'leaves',
  'needles',
  'ground', // tufts and pebbles
  'stones',
  'tiles', // slates and shingles
  'planks',
  'paper', // the sheet round the table
  'pantiles', // Japanese roof tiles, which run in ribs down the slope
  'boards', // siding laid across a wall, and the slats of a shutter
  'ribs', // corrugated iron, battens, anything upright
  'bricks', // and the glazed tiles that cover blocks of flats
  'setts', // blocks of stone, laid in a street
  'lawn', // grass that is kept short
  'turf', // the ground of the table, which is of more than one colour
  'window', // glass with a room behind it, where there may be light at night
  'blind', // and what is drawn in front of that
  'lamp', // what shines whenever it is dark
  'inner', // the window of a temple or a bus, behind which there is always light at night, or a wall that lamps shine on: `changes` says how much of it
  'head', // the headlamp of something on the road, which lights what is in front of it
  'tail', // and its red lamps, which are only there to be seen
  'water', // it does not stay snow, and there are rings on it in the rain
  'flood', // a wall with lamps at its foot that shine up it at night: `changes` of each corner says how much of their light there is
  'floodbricks', // and one of bricks
  'cloth', // curtains in a room that one can look into: woven with a small pattern, and darker on one side of every fold
  'crop', // a drawing of what grows on a field, which goes by the seasons
  'dial', // an instrument that somebody sits in front of: it is as bright by day as at night
] as const;

/** What is drawn on a surface besides its colour. */
export type Mark = (typeof MARKS)[number];

/** The marks whose colours run into one another without a line between them. */
const SOFT: ReadonlySet<Mark> = new Set(['ground', 'stones', 'paper', 'lawn', 'turf']);

/** Those that say which window of a house they belong to, where others say how strong their lines are. */
const PANES: readonly number[] = [MARKS.indexOf('window'), MARKS.indexOf('blind')];

/** A colour and what the pen does with it, as the four bytes that every corner of a solid carries. */
export type Paint = readonly [r: number, g: number, b: number, pen: number];

/** `changes` is how strongly a change of colour within the surface is drawn as a line, 0 to 1. */
export function paint(color: string, mark: Mark = 'plain', changes = SOFT.has(mark) ? 0 : 1): Paint {
  const hex = new THREE.Color(color).getHex();
  const pen = MARKS.indexOf(mark);
  return [hex >> 16, (hex >> 8) & 255, hex & 255, pen + 32 * (PANES.includes(pen) ? 0 : Math.round(changes * 7))];
}

/** So many groups of windows there are in a house. Those of one group are lit together or not at all. */
const GROUPS = 7;

/** The same paint for the window at this place on a wall. Anything else, and a window that knows its group already, stays as it is. */
export function atWindow(coat: Paint, u: number, v: number): Paint {
  const [r, g, b, pen] = coat;
  if (!PANES.includes(pen)) return coat;
  return [r, g, b, pen + 32 * (1 + (Math.abs(Math.round(u * 1.7) * 5 + Math.round(v * 0.9) * 3) % GROUPS))];
}

/** So many of those as there are sorts of people who live behind them: the fourth byte of their glass, for houses that somebody has brought along. */
export const HOMES = [1, 2, 3, 4].map((group) => MARKS.indexOf('window') + 32 * group);

/** Glass that is lit at night, if somebody is at home. */
export const homely = (color: string): Paint => paint(color, 'window');

/** A lamp that is lit as soon as it is dark, or glass with a light behind it that nobody puts out. A white lamp and a strong colour stay what they are, as with neon. */
export function lamplit(color: string): Paint {
  const [r, g, b] = paint(color);
  return paint(color, r > 229 || Math.max(r, g, b) - Math.min(r, g, b) > 61 ? 'lamp' : 'inner');
}

/** The same paint where a house is `open` all night: there is always a light on. */
export const openAt = (coat: Paint, open: boolean): Paint => (open && coat[3] % 32 === MARKS.indexOf('window') ? [coat[0], coat[1], coat[2], MARKS.indexOf('inner') + 32 * 7] : coat);

/** A drawing of what grows on a field. The pen draws its colours as faintly as at a quarter. */
export const grown = (color: string): Paint => paint(color, 'crop', 0.25);

/** The same for one that the pen draws as strongly as anything else. */
export const crop = (color: string): Paint => paint(color, 'crop');

/** Those that are lit whenever it is dark. */
const ALWAYS = ['lamp', 'inner', 'head', 'tail'] as const;
export type Always = (typeof ALWAYS)[number];

/** The same paint for a place where so much light falls on it from below, from 0 to 1. Only plain walls and those of bricks show it. */
export function flooded(coat: Paint, light: number): Paint {
  const [r, g, b, pen] = coat;
  const mark = MARKS[pen % 32];
  const much = Math.round(Math.min(Math.max(light, 0), 1) * 7);
  if (!much || (mark !== 'plain' && mark !== 'bricks')) return coat;
  return [r, g, b, MARKS.indexOf(mark === 'plain' ? 'flood' : 'floodbricks') + 32 * much];
}

/** What shines at night of something with this paint: a window of a group, something that always does, or nothing. */
export function shinesOf(pen: number): { window: number } | Always | null {
  const mark = pen % 32;
  if (PANES.includes(mark)) return { window: pen >> 5 };
  return ALWAYS.find((one) => MARKS.indexOf(one) === mark) ?? null;
}

/** A number for the place where a house stands, and whether there is light in one of its groups of windows then, as a part of the brightest. The card works it out in the same way. */
export const homeAt = (x: number, z: number): number => (Math.floor(x + 0.5) * 7 + Math.floor(z + 0.5) * 13) & 63;
export function brightnessOf(group: number, home: number): number {
  const n = (group * 27 + home * 11 + group * home * 5) & 63;
  return n < LIT ? 0.5 + ((n * 5) & 7) / 14 : 0;
}
/** How far the lamps stand apart that shine up a wall, in millimetres. One is always opposite the middle of the model. */
export const LAMPS_APART = 8;
/** What water writes down as the light that comes from it. It is three parts of 255, and less than anything that shines. */
const WET = 0.012;
/** How strong the light in a cab is with its lamp fully on: see CAB_LIGHT. */
const CAB_FULL = 0.85;
/** How much of the light of a lamp indoors is seen from outside: behind most windows less by day, as all else is brighter. In a cab it is always the same, and behind dark glass half as much. */
const INDOORS = 'mix(0.4, 1.0, uNight)';
const [IN_CAB, IN_DARK_CAB] = ['0.85', '0.55'];
/** And so much of the light of day does not get in through such glass. */
const SHADY = '0.85';
/** In so many of 64 windows somebody is at home. */
const LIT = 42;

/** Rendered pixels per CSS pixel. Strokes are measured in CSS pixels. Whoever draws sets it. */
export const uRatio = { value: 2 };
/** Is it night? Whoever draws says so. What has light of its own looks different then. */
/** Is it drawn in pen and wash, and not as it would look outdoors? Whoever draws says that too: what shines is painted another way then. */
export const uSketch = { value: false };
/** No snow lies on what is less high than that above the floor of a tunnel. The ground over it is higher up. */
const UNDER = 36;
/** How much snow lies on everything, from 0 to 1. */
export const uSnow = { value: 0 };
/** How many CSS pixels wide and high the picture is, for what must not get too small to be seen. So is that. */
export const uPage = { value: new THREE.Vector2(1, 1) };

/** So many lamps there can be in a room that one can look into. */
export const LAMPS = 40;

const NAMES = MARKS.map((mark, i) => `#define ${mark.toUpperCase()} ${i}.0`).join('\n');

const VERTEX = /* glsl */ `
${NAMES}
#include <common>
#include <shadowmap_pars_vertex>
attribute vec4 paint; // colour, then mark + 32 * changes
uniform float uFull;  // the length of a sheet with all the drawings on it, measured in the one that there is
uniform float uNight;
uniform vec4 uSeason;
uniform vec3 uGone;   // how far a table has gone the other way while everything on it is moved
varying vec3 vAt;     // where on the model, so that what is drawn on it stays put
varying vec3 vFacing;
varying vec3 vOwnWay; // the same for the model itself
varying vec3 vPlace;  // where on the table
varying vec2 vSheet;
flat varying vec3 vColour;
flat varying vec2 vPen;
flat varying float vShines; // how much light comes from it at night
varying float vFlood; // how much falls on it from the lamps at its foot
flat varying vec2 vHome; // who lives behind this window, and what sort of lamp there is; 4: it is a lamp itself; -1: nobody
flat varying float vOwn; // a number that each copy of a model has for itself

#if defined(HALL) || defined(SEATS)
varying vec3 vEye;
#endif
void main() {
  vAt = position + uGone;
  vSheet = vec2(uv.x, 1.0 - uFull * (1.0 - uv.y));
  vColour = paint.rgb;
  float pen = floor(paint.a * 255.0 + 0.5);
  float mark = mod(pen, 32.0);
  float rest = floor(pen / 32.0);
  vFlood = 0.0;
  if (mark == FLOOD || mark == FLOODBRICKS) {
    vFlood = uNight > 0.0 ? rest / 7.0 : 0.0;
    mark = mark == FLOOD ? PLAIN : BRICKS;
    rest = 7.0;
  }
  vPen = vec2(mark, rest / 7.0);
  vShines = mark == LAMP || mark == HEAD || mark == TAIL ? 1.0 : mark == INNER ? 0.9 * vPen.y : mark == DIAL ? 0.94 : 0.0;
  if (mark == INNER) vPen.y = 1.0;
  // the red lamps of a car are dark by day
  if (mark == TAIL) vColour *= mix(0.4, 1.0, min(uNight / 0.8, 1.0));
  #ifdef DEAD
  vShines = 0.0;
  if (mark == LAMP || mark == DIAL) vColour *= 0.3;
  #endif
  if (mark == WINDOW || mark == BLIND) {
    vec4 home = modelMatrix[3];
    #ifdef USE_INSTANCING
    home = modelMatrix * instanceMatrix[3];
    #endif
    int house = (int(floor(home.x + 0.5)) * 7 + int(floor(home.z + 0.5)) * 13) & 63;
    int group = int(rest);
    int n = (group * 27 + house * 11 + group * house * 5) & 63;
    vShines = n < ${LIT} ? 0.85 * (0.5 + float((n * 5) & 7) / 14.0) : 0.0;
    vPen.y = mark == WINDOW ? 1.0 : 0.35;
  }
  vHome = vec2(vShines > 0.0 && mark != DIAL && mark != WINDOW && mark != BLIND ? 4.0 : -1.0, 0.0);
  vec4 stands = modelMatrix[3];
  #ifdef USE_INSTANCING
  stands = instanceMatrix[3];
  #endif
  if (mark == WINDOW || mark == BLIND) {
    float chance = fract(sin(dot(stands.xz, vec2(12.9898, 78.233))) * 43758.5453);
    // in one house all the lamps are of one sort. Where nobody is at home it is dark at any hour.
    vHome = vec2(vShines > 0.0 ? mod(rest + floor(chance * 4.0), 3.0) : 9.0, fract(chance * 7.0));
  }
  vOwn = uSeason.x + uSeason.y > 0.0 ? fract(sin(dot(stands.xz, vec2(39.3467, 11.1351))) * 24634.6345) : 0.0;
  #include <beginnormal_vertex>
  #include <defaultnormal_vertex>
  #ifdef USE_INSTANCING
  // three.js does not reckon with a copy that is tilted, as track is along a slope
  mat3 own = mat3(instanceMatrix);
  vec3 side = cross(own[1], own[2]);
  transformedNormal = normalMatrix * (mat3(side, cross(own[2], own[0]), cross(own[0], own[1])) * objectNormal) * sign(dot(own[0], side));
  #endif
  vFacing = transformedNormal;
  vOwnWay = objectNormal;
  #include <begin_vertex>
  #include <project_vertex>
  vec4 place = vec4(transformed, 1.0);
  #ifdef USE_INSTANCING
  place = instanceMatrix * place;
  #endif
  vPlace = (modelMatrix * place).xyz;
  #if defined(HALL) || defined(SEATS)
  vEye = (inverse(modelMatrix) * vec4(cameraPosition, 1.0)).xyz;
  #endif
  #include <worldpos_vertex>
  #include <shadowmap_vertex>
}
`;

/** The other two things that every material writes, besides the colour with the strokes as its fourth part. */
export const WRITES = /* glsl */ `
layout(location = 1) out highp vec4 inkSurface; // direction, light
layout(location = 2) out highp vec4 inkChanges; // how strongly a change of colour is drawn as a line, and how much light of its own it has in the dark: up to 0.9 that of a lamp behind a window, and above that its own colour, which it has by day as well if it is 0.94. Then how much of its own colour a lamp indoors adds to it in the dark
`;

/** The five places round a spot where three.js looks for a shadow, before they are turned: on a spiral, a golden angle apart. */
const ROUND = Array.from({ length: 5 }, (_, i) => {
  const [r, a] = [Math.sqrt((i + 0.5) / 5), i * 2.399963229728653];
  return `vec2(${(r * Math.cos(a)).toFixed(7)}, ${(r * Math.sin(a)).toFixed(7)})`;
});

/**
 * How much of the light gets past everything that throws a shadow. It comes to
 * what `getShadowMask` of three.js does, but the angle by which the places are
 * turned from pixel to pixel is worked out once for all of them, and all of it
 * may be left out where no light falls anyway.
 */
const SHADOW = /* glsl */ `
float inkPast(sampler2DShadow map, vec3 at, vec2 pixel) {
  float past = 1.0;
  if (at.x >= 0.0 && at.x <= 1.0 && at.y >= 0.0 && at.y <= 1.0 && at.z <= 1.0) {
    float angle = interleavedGradientNoise(gl_FragCoord.xy) * PI2;
    vec2 way = vec2(cos(angle), sin(angle));
    mat2 turn = mat2(way.x, way.y, -way.y, way.x);
    past = 0.2 * (
      ${ROUND.map((place) => `textureLod(map, vec3(at.xy + turn * ${place} * pixel, at.z), 0.0)`).join(' +\n      ')});
  }
  return past;
}

float inkSun() {
  float sun = 1.0;
  #ifdef USE_SHADOWMAP
  // parallel light: there is nothing to divide by
  vec3 at = vDirectionalShadowCoord[0].xyz;
  if (receiveShadow) sun = inkPast(directionalShadowMap[0], at, directionalLightShadows[0].shadowRadius / directionalLightShadows[0].shadowMapSize);
  #endif
  return sun;
}
`;

const FRAGMENT = /* glsl */ `
#include <common>
#include <lights_pars_begin>
#include <shadowmap_pars_fragment>
${WRITES}
${NAMES}
${STROKES}
${SHADOW}
uniform sampler2D uSheet;
uniform bool uSketch;
uniform float uNight;
uniform float uAwake;
uniform float uSun;
uniform float uWet;
uniform vec4 uSeason; // spring, autumn, winter, and snow
uniform float uOpen;  // does it stand in the open all year round?
uniform float uSnow; // how much of it lies on everything that is level, from 0 to 1
uniform float uRoof; // and from which height on
${ROOFED}
varying vec3 vPlace;
#define DARK_GLASS vec3(0.075, 0.088, 0.100)
uniform vec4 uCabin; // the light behind the windows that are drawn on it, and how strong that is
uniform vec2 uSpan;  // from where to where along the vehicle it reaches
uniform float uEnds; // if that is so at either end, at which of them it is lit: 1 or -1
#ifdef OPEN
uniform vec2 uGap;     // the same for a cab that one can look into
uniform vec4 uCabLamp; // and the light in there
#endif
#ifdef ROOM
#define LAMPS ${LAMPS}
uniform int uLamps;          // how many lamps there are in this room
uniform vec4 uLampAt[LAMPS]; // where the bulb of each is, and how strong it is: one with less than 1 has no shade
uniform vec3 uLampHue;       // the colour of their light
uniform float uLit;          // 0 if they are out, and 1 if they are on
uniform bool uDials;         // the lamps in the instruments are on by themselves
#endif
varying vec3 vAt;
varying vec3 vFacing;
varying vec3 vOwnWay;
varying vec2 vSheet;
flat varying vec3 vColour;
flat varying vec2 vPen;
flat varying float vShines;
varying float vFlood;
flat varying vec2 vHome;
flat varying float vOwn;

/** What grows, as it is in another season than summer. */
vec3 inkSeason(vec3 colour) {
  bool isLeaf = vPen.x == LEAVES;
  float green = smoothstep(-0.070, -0.010, colour.g - colour.r) * smoothstep(0.06, 0.13, colour.g - colour.b);
  float pink = smoothstep(0.10, 0.18, colour.r - colour.g) * smoothstep(-0.05, 0.01, colour.b - colour.g);
  if (isLeaf) {
    float tall = smoothstep(11.0, 14.0, vAt.y);
    // pines and hedges stay as they are
    float falls = smoothstep(0.385, 0.398, colour.r) * tall;
    vec3 fresh = mix(colour * vec3(1.06, 1.10, 0.94) + vec3(0.055, 0.075, 0.0), vec3(0.905, 0.735, 0.735), step(0.72, vOwn) * falls);
    colour = mix(colour, fresh, uSeason.x * green);
    float turn = vOwn + 0.16 * (inkNoise(vAt * 0.11 + vOwn * 40.0) - 0.5);
    vec3 turned = turn < 0.26 ? vec3(0.850, 0.655, 0.270) : turn < 0.50 ? vec3(0.800, 0.490, 0.250) : turn < 0.68 ? vec3(0.680, 0.350, 0.250) : turn < 0.86 ? vec3(0.730, 0.610, 0.310) : vec3(0.590, 0.570, 0.310);
    colour = mix(colour, mix(colour, turned, 0.35 + 0.65 * falls), uSeason.y * max(green, pink) * mix(0.45, 1.0, falls));
    colour = mix(colour, vec3(0.655, 0.595, 0.530), uSeason.z * max(green * falls, pink) * 0.92);
  } else if (vPen.x == TURF || vPen.x == LAWN || vPen.x == GROUND) {
    if (inkDeep < -0.5) {
      float grass = smoothstep(-0.055, 0.005, colour.g - colour.r) * smoothstep(0.05, 0.12, colour.g - colour.b);
      colour = mix(colour, colour * vec3(0.965, 1.035, 0.90) + vec3(0.0, 0.012, 0.0), uSeason.x * grass);
      colour = mix(colour, vec3(0.858, 0.790, 0.585) * mix(0.86, 1.0, colour.g), uSeason.y * grass * 0.85);
      colour = mix(colour, vec3(0.850, 0.815, 0.705) * mix(0.86, 1.0, colour.g), uSeason.z * grass * 0.85);
    }
  }
  return colour;
}

/** The same for a drawing of what grows on a field. */
vec3 inkCrop(vec3 colour) {
  float grey = dot(colour, vec3(0.30, 0.59, 0.11));
  // what is yellow in summer was green before
  float ripe = smoothstep(0.03, 0.12, colour.r - colour.g);
  colour = mix(colour, grey * vec3(0.90, 1.13, 0.62), uSeason.x * ripe);
  colour = mix(colour, colour * vec3(0.93, 1.05, 0.86) + vec3(0.0, 0.02, 0.0), uSeason.x);
  colour = mix(colour, grey * vec3(1.32, 1.08, 0.56), uSeason.y * 0.80);
  return mix(colour, grey * vec3(1.14, 0.99, 0.76), uSeason.z * 0.85);
}

/** What the glass of a coach looks like, dark at the bottom and pale at the top: how much of a colour is that? */
float inkGlass(vec3 colour) {
  const vec3 LOW = vec3(0.275, 0.318, 0.306);
  const vec3 WAY = vec3(0.290, 0.298, 0.298);
  vec3 from = colour - LOW;
  return 1.0 - smoothstep(0.05, 0.13, length(from - WAY * clamp(dot(from, WAY) / dot(WAY, WAY), 0.0, 1.0)));
}

#ifdef HALL
uniform vec4 uHall; // the light in there
varying vec3 vEye;  // where one looks from

/** A passage behind the glass, as deep as it would be: the side of the machines with their doors and pipes, and tubes under the ceiling. Nothing of it is there but in the eye. */
vec3 inkHall() {
  vec3 way = normalize(vAt - vEye);
  float side = sign(vAt.z);
  float toWall = 4.2 / max(-way.z * side, 0.03);
  float toTop = way.y > 1e-3 ? max(24.2 - vAt.y, 0.1) / way.y : 1e4;
  float toFloor = way.y < -1e-3 ? (vAt.y - 9.8) / -way.y : 1e4;
  float off = min(toWall, min(toTop, toFloor));
  vec3 at = vAt + way * off;
  float along = abs(fract(at.x / 13.0) - 0.5) * 13.0;
  vec3 own = vec3(0.30, 0.31, 0.29);
  if (off == toTop) {
    own = vec3(0.74, 0.76, 0.70);
    float tube = (1.0 - smoothstep(2.2, 2.5, along)) * (1.0 - smoothstep(0.3, 0.5, abs(abs(at.z) - 7.6)));
    if (tube > 0.5) return vec3(1.0, 0.98, 0.90);
  } else if (off == toWall) {
    float bay = floor(at.x / 7.0);
    float x = (fract(at.x / 7.0) - 0.5) * 7.0;
    float y = at.y - 19.0;
    float kind = inkHash(vec3(bay, side, 3.0));
    float soft = clamp(inkMm, 0.04, 0.6);
    #define IN(d) (1.0 - smoothstep(-soft, soft, d))
    if (kind < 0.45) {
      // the diesel itself: a row of round covers, each with its rim, and the pipe that feeds them
      own = vec3(0.36, 0.47, 0.42);
      float cover = length(vec2((fract(at.x / 2.333) - 0.5) * 2.333, y + 0.3));
      own = mix(own, vec3(0.16, 0.19, 0.18), IN(cover - 0.95));
      own = mix(own, vec3(0.62, 0.66, 0.60), IN(cover - 0.78));
      own = mix(own, vec3(0.20, 0.22, 0.21), IN(cover - 0.2));
      own = mix(own, vec3(0.72, 0.36, 0.20), IN(abs(y - 1.0) - 0.16));
    } else if (kind < 0.75) {
      // a cupboard with two doors and slits to let the heat out
      own = vec3(0.62, 0.63, 0.55);
      float slit = IN(abs(fract(at.y / 0.55) - 0.5) * 0.55 - 0.09) * IN(abs(abs(x) - 1.6) - 1.0) * IN(abs(y + 0.2) - 1.0);
      own *= 1.0 - 0.6 * slit;
      own = mix(own, vec3(0.20, 0.20, 0.19), max(IN(abs(x) - 0.06), IN(abs(abs(x) - 0.3) - 0.07) * IN(abs(y) - 0.4)));
    } else {
      // a board with gauges, and a red wheel to shut something off
      own = vec3(0.33, 0.36, 0.38);
      float dial = length(vec2(abs(abs(x + 0.9) - 0.75), y - 0.6));
      own = mix(own, vec3(0.10), IN(dial - 0.55));
      own = mix(own, vec3(0.93, 0.92, 0.84), IN(dial - 0.42));
      float wheel = length(vec2(x - 1.9, y + 0.4));
      own = mix(own, vec3(0.78, 0.16, 0.10), max(IN(abs(wheel - 0.72) - 0.13), IN(wheel - 0.2)));
    }
    own *= 1.0 - 0.6 * IN(3.38 - abs(x));
    // pipes along the top
    own = mix(own, abs(x) < 0.5 ? vec3(0.84, 0.68, 0.20) : vec3(0.70, 0.70, 0.66), IN(abs(y - 2.05) - 0.24));
    own = mix(own, vec3(0.55, 0.25, 0.19), IN(abs(y - 1.5) - 0.14));
    // a lamp on the wall, in its cage
    if (length(max(abs(vec2(along, y - 1.7)) - vec2(0.55, 0.0), 0.0)) < 0.42) return vec3(1.0, 0.97, 0.86);
  }
  // the rail to hold on to runs just behind the glass
  float toRail = 0.9 / max(-way.z * side, 0.03);
  if (toRail < off) {
    float rail = vAt.y + way.y * toRail - 18.3;
    if (abs(rail) < 0.15) own = vec3(0.86, 0.74, 0.40) * (rail > 0.0 ? 1.0 : 0.6);
  }
  vec2 from = vec2(along, at.y - 20.0);
  float near = 1.0 / (1.0 + dot(from, from) / 34.0);
  return min(own * uHall.rgb * uHall.a * (0.42 + 1.05 * near), vec3(1.0));
}
#endif

#ifdef SEATS
uniform bool uFolk;
varying vec3 vEye;
${SEATS}
#endif

#ifdef ROOM
/** What a lamp with a shade does: a pool of light under it, a smaller one on the ceiling, and a glimmer through the cloth. */
vec3 inkRoom(vec3 own, vec3 facing) {
  vec3 sum = 0.085 * uLampHue;
  for (int i = 0; i < uLamps; i++) {
    vec3 to = uLampAt[i].xyz - vAt;
    float off = length(to);
    if (off > 24.0) continue;
    to /= max(off, 1e-3);
    float through = uLampAt[i].w < 1.0 ? uLampAt[i].w : 0.22 + 0.78 * smoothstep(0.45, 0.8, abs(to.y));
    float square = 0.3 + 0.7 * max(dot(facing, to), 0.0);
    sum += uLampHue * 1.5 * through * square / (1.0 + off * off / 7.0);
  }
  return pow(min(pow(own, vec3(2.2)) * sum * 1.5, vec3(1.0)), vec3(1.0 / 2.2));
}

/** What is woven into a curtain: rows of small lozenges, and the threads from very near. The folds are in the way its corners face. None of it takes another face or a picture. */
vec3 inkCloth(vec3 own, vec3 facing) {
  vec2 at = vec2(vAt.x / 0.46 + 0.5 * floor(vAt.y / 0.62), vAt.y / 0.62);
  vec2 off = abs(fract(at) - 0.5);
  float lozenge = off.x + off.y;
  float soft = clamp(inkMm * 2.5, 0.03, 0.3);
  float some = 1.0 - smoothstep(0.06, 0.2, inkMm);
  float woven = (1.0 - smoothstep(0.30 - soft, 0.30 + soft, lozenge)) * smoothstep(0.13 - soft, 0.13 + soft, lozenge);
  float threads = sin(vAt.y * 110.0) * sin(vAt.x * 110.0) * (1.0 - smoothstep(0.008, 0.02, inkMm));
  return own * (1.0 + some * (0.34 * woven - 0.06) + 0.06 * threads) * (0.80 + 0.34 * facing.x);
}

/** The cloth of a shade with the light behind it: brightest next to the bulb, and darker on one side of every pleat. */
vec3 inkShade(vec3 own, vec3 facing) {
  float near = 1e6;
  vec3 from = vec3(0.0);
  for (int i = 0; i < uLamps; i++) {
    vec3 to = vAt - uLampAt[i].xyz;
    if (dot(to, to) < near) {
      near = dot(to, to);
      from = to;
    }
  }
  if (near > 9.0) return own;
  vec2 out2 = normalize(from.xz + vec2(1e-4));
  float fold = smoothstep(-0.25, 0.25, facing.x * out2.y - facing.z * out2.x);
  return own * vec3(1.0, 0.97 - 0.10 * abs(from.y), 0.95 - 0.22 * abs(from.y)) * (1.0 - 0.16 * fold - 0.10 * abs(from.y));
}
#endif

void main() {
  // the drawing pasted on here, or plain paint where there is none
  vec4 sheet = mix(texture2D(uSheet, vSheet), vec4(1.0), step(vSheet.x, -0.5));
  // letter() leaves its lettering slightly see-through, which asks the pen to stay off it
  float lettering = (1.0 - smoothstep(0.84, 0.97, sheet.a)) * smoothstep(0.30, 0.35, sheet.a);
  // where such places lie over each other there is still a good third of it left, and of the glass of a window less than that: see pen.ts
  float glass = 1.0 - smoothstep(0.30, 0.35, sheet.a);
  #if defined(DOUBLE_SIDED) && !defined(OPEN)
  // made elsewhere: where a picture is see-through there is nothing, and thin things are to be seen from behind as well
  if (sheet.a < 0.45) discard;
  lettering = glass = 0.0;
  #endif
  #ifdef OPEN
  float along = uEnds == 0.0 ? vAt.x : abs(vAt.x);
  bool isInside = along > uGap.x && along < uGap.y;
  // one sees the back of its walls from within, but not that of a plough or of a fan on the roof, which would flicker through the front of it
  // there is a pane of its own in its place: see panes()
  if (isInside && glass > 0.5) discard;
  if (!gl_FrontFacing && (!isInside || vAt.y < 8.5 || vAt.y > 26.5)) discard;
  #endif
  vec3 facing = normalize(vFacing);
  #if defined(DOUBLE_SIDED) && !defined(OPEN)
  if (!gl_FrontFacing) facing = -facing;
  #endif
  float light = dot(facing, directionalLights[0].direction);
  if (light > 0.0) light *= inkSun();
  else light = 0.0;
  inkLook(vAt);
  inkLevel = dot(facing, viewMatrix[1].xyz);
  inkDeep = vSheet.y * 16.0;
  // under clouds it comes from all over the sky
  if (uSketch && uSun < 1.0) light = mix(0.31 + 0.14 * inkLevel, light, uSun);
  float strokes = inkMark(vPen.x, vAt, light);
  vec3 colour = vColour;
  if (vPen.x == TURF) {
    if (inkLevel > 0.995 && vAt.y > -1.0) colour = inkTurf(vAt.xz);
    else colour = inkLand(vAt);
  }
  bool isChanged = uOpen > 0.0 && uSeason.x + uSeason.y + uSeason.z > 0.0;
  if (isChanged && vPen.x != CROP) colour = inkSeason(colour);
  if (uSketch && uOpen > 0.0 && uWet > 0.0 && vPen.x != LEAVES && vPen.x != BARE) colour *= 1.0 - uWet * smoothstep(0.80, 0.95, inkLevel) * vec3(0.17, 0.145, 0.10);
  colour *= pow(sheet.rgb, vec3(1.0 / 2.2));
  if (isChanged && vPen.x == CROP) colour = inkCrop(colour);
  #ifndef ROOM
  // on glass, water, rails and the gear of the trains it does not stay, but a field under water, which is a drawing, freezes over
  bool isBare = vPen.x == BARE || vPen.x == WINDOW || vPen.x == BLIND || vPen.x == LAMP || vPen.x == DIAL || vPen.x == INNER || vPen.x == HEAD || vPen.x == TAIL || vPen.x == PAPER || (vPen.x == WATER && vSheet.x < -0.5) || (vPen.x == TURF && inkDeep > -0.5 && vAt.y < -1.0);
  if (uSnow > 0.0 && vAt.y > uRoof && (!isBare || uRoof > 0.0)) {
    bool isGreen = vPen.x == LEAVES || vPen.x == NEEDLES;
    float uneven = inkField(vAt.xz / 17.0);
    // tiles, thatch and sheets of iron hold it on a roof so steep that it would slide off anything smooth
    bool isRough = vPen.x == TILES || vPen.x == PANTILES || vPen.x == RIBS || vPen.x == BOARDS;
    // and it covers the slopes of hills: bare earth between patches of snow only looks dirty
    bool isGround = vPen.x == TURF || vPen.x == CROP;
    float lies = (isGreen ? smoothstep(0.05, 0.75, inkLevel) : isRough ? smoothstep(0.2, 0.55, inkLevel) : isGround ? smoothstep(0.3, 0.55, inkLevel) : smoothstep(0.5, 0.85, inkLevel)) * (0.93 + 0.07 * smoothstep(0.25, 0.6, uneven));
    lies *= smoothstep(0.0, 0.5, uSnow * 1.5 - uneven);
    // on a nose that slopes down from a roof it gets thinner and thinner, and does not end in a line
    lies *= clamp((vAt.y - uRoof - 1.5 * uneven) / 3.0, 0.0, 1.0);
    // none of it has come into a tunnel
    if (lies > 0.01 && roofed(vPlace, ${UNDER}.0)) lies = 0.0;
    colour = mix(colour, vec3(0.925, 0.945, 0.975) - 0.035 * uneven, lies);
    strokes *= 1.0 - 0.9 * lies;
  }
  #endif
  float shines = vShines;
  // the letters on a board made of small lights, which are written in a colour that nothing else has: see the boards in kit/pen.ts
  // their edges run into the dark of the board, and shine as well. Only trains have them: brown letters on wood would look the same
  vec3 painted = pow(sheet.rgb, vec3(1.0 / 2.2));
  float letter = clamp((painted.r - 0.078) / 0.922, 0.0, 1.0);
  vec3 onBoard = mix(vec3(0.078, 0.090, 0.102), vec3(1.0, 0.455, 0.0), letter);
  shines = max(shines, 0.97 * step(uOpen, 0.5) * lettering * smoothstep(0.12, 0.45, letter) * (1.0 - smoothstep(0.06, 0.13, distance(painted, onBoard))));
  // how strong the light is that a lamp indoors adds to what falls on it from outside
  float adds = 0.0;
  // and how much of that does not get there
  float shady = 0.0;
  #ifndef ROOM
  // whoever draws the rain looks for this, and nobody else can tell it from nothing
  if (vPen.x == WATER || (vPen.x == TURF && inkDeep > -0.5 && vAt.y < -1.0)) shines = ${WET};
  if (vFlood > 0.0) {
    // one lamp stands beside the next, and the light of each goes up the wall in a cone that gets wider and weaker
    vec3 wall = normalize(vOwnWay);
    float along = dot(vAt, vec3(wall.z, 0.0, -wall.x)) / ${LAMPS_APART}.0;
    float cone = mix(1.0, 0.55 + 0.45 * cos(6.2832 * along), 0.7 * smoothstep(0.45, 1.0, vFlood) * step(abs(wall.y), 0.3));
    colour = mix(colour, min(colour * (0.15 + 1.05 * vFlood * cone * vec3(1.0, 0.80, 0.52)), vec3(1.0)), min(uNight / 0.8, 1.0));
    shines = 1.0;
  }
  #endif
  #ifdef SEATS
  if (glass > 0.5 && vAt.x > SEAT_END && vAt.x < SEAT_START && abs(vAt.z) > 9.0) {
    vec3 seats = inkSeats();
    // without a lamp it is as dark in there as anywhere else at night
    colour = mix(colour, seats, uCabin.a > 0.0 ? mix(0.82, 1.0, uNight) : 0.7);
    adds = uCabin.a > 0.0 ? ${INDOORS} : 0.0;
    shines = 0.0;
  } else
  #endif
  if (glass > 0.5 && uCabin.a > 0.0 && vAt.x > uSpan.x && vAt.x < uSpan.y) {
    // the lamps are under the ceiling, and it is brighter towards that
    vec3 room = uCabin.rgb * (0.55 + 0.45 * clamp(2.0 - 5.0 * sheet.a, 0.0, 1.0)) * (0.72 + 0.5 * colour.g);
    float on = min(uCabin.a, 1.0);
    shines = 0.0;
    #ifdef TINTED
    // the glass is always as dark, and by day next to nothing of a lamp gets out of it
    on *= mix(0.04, 0.85, uNight);
    colour = mix(DARK_GLASS, min(room, vec3(1.0)), on);
    adds = on;
    #else
    colour = mix(colour, min(room, vec3(1.0)), on * mix(0.6, 1.0, uNight));
    adds = on * ${INDOORS};
    #endif
  }
  #ifdef TINTED
  // without any light on as well
  else if (glass > 0.5) colour = DARK_GLASS;
  #endif
  #ifdef HALL
  if (glass > 0.5 && (uCabin.a <= 0.0 || vAt.x <= uSpan.x || vAt.x >= uSpan.y)) {
    float on = min(uHall.a, 1.0);
    colour = mix(colour, min(inkHall() / max(on, 0.01), vec3(1.0)), on * mix(0.75, 1.0, uNight));
    adds = on * ${INDOORS};
    shines = 0.0;
  }
  #endif
  #ifdef OPEN
  if (!gl_FrontFacing) {
    bool isLit = uCabLamp.a > 0.0 && vAt.x * uEnds >= 0.0;
    float on = isLit ? min(uCabLamp.a / ${CAB_FULL}, 1.0) : 0.0;
    colour = vec3(0.79, 0.80, 0.74) * mix(vec3(0.5), uCabLamp.rgb * 0.8, on);
    adds = 0.78 * on;
    #ifdef TINTED
    adds *= ${IN_DARK_CAB};
    shady = ${SHADY};
    #else
    adds *= ${IN_CAB};
    #endif
    strokes = 0.0;
    shines = 0.0;
  }
  #endif
  #ifdef ROOM
  shines = 0.0;
  if (vPen.x == CLOTH) colour = min(inkCloth(colour, normalize(vOwnWay)), vec3(1.0));
  #ifdef SHADED
  shady = ${SHADY};
  #endif
  if (uLit > 0.0) {
    vec3 before = colour;
    bool isShade = vPen.x == LAMP;
    vec3 lit = isShade ? inkShade(colour, normalize(vOwnWay)) : inkRoom(colour, normalize(vOwnWay));
    // what is read on a board has a lamp of its own
    if (vPen.x == INNER) colour = vColour * mix(1.0, 0.92, uNight);
    if (vPen.x == INNER && uDials) {
      // these stay as they are while the lamps grow dim
      shines = 0.94;
    } else {
      // the light of the lamps comes on top of what there is already, so that nothing ever gets darker when one is turned on
      float strong = isShade || vPen.x == INNER ? 0.94 : clamp(max(lit.r, max(lit.g, lit.b)) / max(max(before.r, max(before.g, before.b)), 0.02), 0.05, 1.0);
      colour = mix(before, min((vPen.x == INNER ? colour : lit) / strong, vec3(1.0)), uLit);
      adds = strong * uLit;
      // only a cab has dials in it
      #ifdef SHADED
      adds *= ${IN_DARK_CAB};
      #else
      adds *= uDials ? ${IN_CAB} : ${INDOORS};
      #endif
      shines = 0.0;
    }
  } else if (vPen.x == INNER) {
    if (uDials) shines = 0.94;
    else colour *= 0.28;
  } else if (vPen.x == LAMP) colour *= vec3(0.80, 0.78, 0.74);
  #endif
  #ifndef ROOM
  // there is a lamp behind every sign in the street, or in front of it, but nobody puts one behind what lies on a roof
  if (uOpen > 0.0 && uNight > 0.0 && vSheet.x > -0.5 && shines < 0.1) {
    float sign = step(0.74, sheet.a) * (1.0 - smoothstep(0.82, 0.86, sheet.a)) * (1.0 - smoothstep(0.3, 0.5, inkLevel));
    if (sign > 0.5) {
      shines = uSketch ? 0.62 : 0.97;
      if (!uSketch) colour *= mix(1.0, 0.8, uNight);
    }
  }
  #endif
  if (uSketch) {
    // by day only the lamps in a train that are brighter than the day
    float glow = shines > 0.92 && shines < 0.96 ? 0.94 : uNight * shines;
    #ifndef ROOM
    if (uNight > 0.0 && vFlood == 0.0) {
      if (vHome.x >= 0.0) {
        bool isLamp = vHome.x == 4.0;
        float strong = max(vColour.r, max(vColour.g, vColour.b)) - min(vColour.r, min(vColour.g, vColour.b));
        vec3 lamp = vColour.r > 0.90 ? vec3(1.0, 0.945, 0.760) : strong > 0.24 ? min(vColour * 1.25 + 0.10, 1.0) : vec3(1.0, 0.885, 0.625);
        // what is painted on a lantern or a board is still there
        if (vSheet.x > -0.5) lamp *= pow(sheet.rgb, vec3(1.0 / 2.2));
        glow = uNight * (isLamp ? 1.0 : step(vHome.x + 0.5, uAwake)) * (vPen.x == BLIND ? 0.6 : 1.0);
        colour = mix(colour, isLamp ? lamp : vHome.y < 0.62 ? vec3(1.0, 0.835, 0.480) : vHome.y < 0.86 ? vec3(1.0, 0.740, 0.370) : vec3(0.930, 0.930, 0.800), glow);
      } else if (uOpen > 0.0 && vSheet.x > -0.5 && shines < 0.1) {
        // a window that is only drawn on a house; a train has other ways to light its own
        float clear = 1.0 - sheet.a;
        float pane = clamp(clear * 64.0, 0.0, 1.0) * (1.0 - smoothstep(0.02, 0.05, clear)) * inkGlass(pow(sheet.rgb, vec3(1.0 / 2.2)));
        colour = mix(colour, vec3(1.0, 0.870, 0.560), uNight * pane);
        glow = uNight * pane;
      }
    }
    #endif
    // where there is water there are rings in the rain, however it is drawn
    shines = shines == ${WET} ? shines : glow;
  }
  gl_FragColor = vec4(colour, strokes * (1.0 - 0.75 * lettering));
  inkSurface = vec4(facing * 0.5 + 0.5, light);
  inkChanges = vec4(vPen.y * (1.0 - lettering), shines, adds, shady);
}
`;

const BLANK = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1);
BLANK.needsUpdate = true;

/**
 * The material of everything that light falls on. Its colours are on the
 * solids; `sheet` holds the drawings pasted on them. As long as that is only
 * the upper part of what it is going to be, `uFull` says how much there will be of it.
 */
export function inked(sheet: THREE.Texture = BLANK, uFull = { value: 1 }, isStreet = sheet === BLANK): THREE.ShaderMaterial {
  const material = new THREE.ShaderMaterial({
    vertexShader: VERTEX,
    fragmentShader: FRAGMENT,
    uniforms: { ...THREE.UniformsUtils.clone(THREE.UniformsLib.lights), uRatio, uSketch, uNight: AIR.uNight, uAwake: AIR.uAwake, uSun: AIR.uSun, uWet: AIR.uWet, uSeason: AIR.uSeason, uOpen: { value: isStreet ? 1 : 0 }, uSnow, uRoofs, uRoofAt, uRoofOf, uRoof: { value: -1e4 }, uCabin: { value: new THREE.Vector4() }, uSpan: { value: new THREE.Vector2(-1e4, 1e4) }, uSheet: { value: sheet }, uFull, uGone: { value: new THREE.Vector3() } },
    lights: true,
  });
  // what every corner has of a model that says nothing about that
  material.defaultAttributeValues.uv = [NOWHERE, NOWHERE];
  return material;
}

/** The same for what players have brought along, of which nobody knows how it has been made. `isOpen` if it stands in the open all year round. */
export const ownInked = (isOpen = false): THREE.ShaderMaterial => Object.assign(inked(undefined, undefined, isOpen), { side: THREE.DoubleSide });

/** The light in a train: its colour as the screen has it, and how strong it is. */
export interface CabinLight {
  hue: string;
  strength: number;
  /** From where to where along the vehicle there is any, if not in all of it. */
  span?: readonly [from: number, to: number];
  /** What there is in the rest of it: lamps in a passage beside the machines, into which one can look. */
  hall?: { hue: string; strength: number };
  /** The panes let so little through that it is nearly dark behind them by day. */
  tinted?: true;
  /** One looks into a saloon with seats, and there may be people on them. */
  seats?: true;
  folk?: boolean;
  /** From where to where there is a cab that one can look into, for which no glass is drawn, and how strong the light in there is. */
  open?: { span: readonly [from: number, to: number]; hue: string; strength: number };
  /** There is the same at the other end as well, and this is the one where the light is. */
  ends?: 1 | -1;
}

/** The same material with the light on behind its windows. All else of it is shared, so that it changes with the other one. */
export function withLight({ vertexShader, fragmentShader, uniforms, defaultAttributeValues }: THREE.ShaderMaterial, { hue, strength, span = [-1e4, 1e4], hall, seats, folk, open, ends, tinted }: CabinLight): THREE.ShaderMaterial {
  const [r, g, b] = paint(hue);
  const material = new THREE.ShaderMaterial({ vertexShader, fragmentShader, lights: true });
  material.uniforms = { ...uniforms, uCabin: { value: new THREE.Vector4(r / 255, g / 255, b / 255, strength) }, uSpan: { value: new THREE.Vector2(...span) }, uEnds: { value: ends ?? 0 } };
  if (tinted) material.defines = { ...material.defines, TINTED: '' };
  if (hall) {
    const [x, y, z] = paint(hall.hue);
    material.defines = { ...material.defines, HALL: '' };
    material.uniforms.uHall = { value: new THREE.Vector4(x / 255, y / 255, z / 255, hall.strength) };
  }
  if (open) {
    const [x, y, z] = paint(open.hue);
    material.defines = { ...material.defines, OPEN: '' };
    material.uniforms.uGap = { value: new THREE.Vector2(...open.span) };
    material.uniforms.uCabLamp = { value: new THREE.Vector4(x / 255, y / 255, z / 255, open.strength) };
    // the walls of the cab are the inside of those of the engine
    material.side = THREE.DoubleSide;
  }
  if (seats) {
    material.defines = { ...material.defines, SEATS: '' };
    material.uniforms.uFolk = { value: !!folk };
  }
  material.defaultAttributeValues = defaultAttributeValues;
  return material;
}

/** For the inside of a coach that can be looked into, or of a cab, which is `shaded` if it is behind dark glass. Its lamps light nothing but that, and so there may be as many as there really are. */
export function roomInk(lamps: readonly (readonly [x: number, y: number, z: number, strength?: number])[], lit: number, hue?: string, dials = false, shaded = false, bright = 1): THREE.ShaderMaterial {
  const material = inked();
  material.defines = { ...material.defines, ROOM: '', ...(shaded && { SHADED: '' }) };
  const at = Array.from({ length: LAMPS }, (_, i) => {
    const [x, y, z, strength = 1] = lamps[i] ?? [0, 0, 0];
    return new THREE.Vector4(x, y, z, strength);
  });
  Object.assign(material.uniforms, { uOpen: { value: 0 }, uLamps: { value: Math.min(lamps.length, LAMPS) }, uLampAt: { value: at }, uLampHue: { value: hue ? new THREE.Vector3().fromArray(paint(hue)).multiplyScalar(bright / 255) : new THREE.Vector3(1, 0.66, 0.34) }, uDials: { value: dials }, uLit: { value: lit } });
  return material;
}

/** The same as INK for what has lamps of its own in it, like a desk, while these are out. */
export const DEAD_INK = inked();
DEAD_INK.defines = { ...DEAD_INK.defines, DEAD: '' };

/** For every model with nothing pasted on it. */
export const INK = inked();

/** The same for models drawn many at a time, which takes another variant of the shader. */
export const CROWD_INK = inked();

/** What draws many copies at a time of what is made of such a material. Any other one does for both. */
export const FOR_MANY = new Map<THREE.Material, THREE.Material>([[INK, CROWD_INK]]);

/** For models with nothing pasted on them that players have brought along: the trains with their trucks, and what stands on the table. */
export const [OWN_INK, OWN_OPEN_INK] = [ownInked(), ownInked(true)];
FOR_MANY.set(OWN_INK, ownInked()).set(OWN_OPEN_INK, ownInked(true));

/** For the ground, which gives way to anything that is just as near as it is, like the foot of a wall. */
export const GROUND_INK = inked();
GROUND_INK.depthFunc = THREE.LessDepth;

/** What is see-through mixes its colour with the one that is there. All else that has been written down stays as it is. */
const TINTS = { transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor } as const;

/** The same for a lamp that is out: at night it is as dark as anything else. */
export const unlit = (color: string): THREE.ShaderMaterial => wash(color, 1, 0);

/** A flat colour that takes no light, like a lamp, and is there at night as well if it `shines`. If it is see-through, it tints what is under it and leaves the lines alone. What `shines` in part is taken for a window, and has the colour of a lit room; a lamp that is not quite on `adds` so much of its own by night. */
export function wash(color: string, opacity = 1, shines = 1, adds = 0): THREE.ShaderMaterial {
  const [r, g, b] = paint(color);
  const sheer = opacity < 1;
  return new THREE.ShaderMaterial({
    vertexShader: `
void main() {
  vec4 at = vec4(position, 1.0);
  #ifdef USE_INSTANCING
  at = instanceMatrix * at;
  #endif
  gl_Position = projectionMatrix * modelViewMatrix * at;
}`,
    fragmentShader: `${WRITES}
uniform vec4 uColour;
uniform float uShines;
uniform float uAdds;
uniform float uNight;
void main() {
  gl_FragColor = ${sheer ? 'uColour' : 'vec4(uColour.rgb, 0.0)'};
  inkSurface = ${sheer ? 'vec4(0.0)' : 'vec4(0.5, 0.5, 1.0, 1.0)'};
  inkChanges = ${sheer ? 'vec4(0.0)' : 'vec4(1.0, uShines, uAdds * min(uNight / 0.8, 1.0), 0.0)'};
}`,
    uniforms: { uColour: { value: new THREE.Vector4(r / 255, g / 255, b / 255, opacity) }, uShines: { value: shines }, uAdds: { value: adds }, uNight: AIR.uNight },
    ...(sheer && TINTS),
  });
}

/**
 * What one sees of a pane from outside: a little of the sky and the ground in
 * it, and what is behind it. All of it is tinted, and that of a fast train so
 * much that little is to be seen behind it by day, in its cab as in its coaches.
 * At night there is no light outside to outshine the lamps behind it, and one
 * sees more of these.
 */
const [BY_DAY, LIT_BEHIND] = ['0.70', '0.06'];
const PANE = /* glsl */ `
uniform float uNight;
void pane(vec3 own, vec3 way, vec3 facing) {
  vec3 back = reflect(way, own);
  float much = pow(1.0 - min(abs(dot(way, own)), 1.0), 4.0);
  vec3 sky = mix(vec3(0.42, 0.43, 0.38), vec3(0.66, 0.77, 0.86), smoothstep(-0.05, 0.35, back.y));
  #ifdef TINTED
  float cover = mix(${BY_DAY}, ${LIT_BEHIND}, uNight) + 0.12 * much;
  gl_FragColor = vec4(mix(vec3(0.075, 0.088, 0.100), sky, 0.07 + 0.75 * much), cover);
  #else
  float cover = 0.30 + 0.50 * much;
  gl_FragColor = vec4(mix(vec3(0.17, 0.22, 0.23), sky, 0.10 + 0.80 * much), cover);
  #endif
  inkSurface = vec4(facing * 0.5 + 0.5, cover);
  // the light behind it has been made weaker by then
  inkChanges = vec4(0.0);
}`;
/** Of what lies behind it the strokes get weaker as well. */
const SHEETS = { ...TINTS, blendDstAlpha: THREE.OneMinusSrcAlphaFactor } as const;
const TINT = { TINTED: '' };

/** A pane that is a solid of its own. */
export function glazing(isTinted: boolean): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    vertexShader: `
varying vec3 vFacing;
varying vec3 vOwn;
varying vec3 vWay;
void main() {
  vec4 at = modelMatrix * vec4(position, 1.0);
  vOwn = mat3(modelMatrix) * normal;
  vFacing = normalMatrix * normal;
  vWay = at.xyz - cameraPosition;
  gl_Position = projectionMatrix * viewMatrix * at;
}`,
    fragmentShader: `${WRITES}
${PANE}
varying vec3 vFacing;
varying vec3 vOwn;
varying vec3 vWay;
void main() {
  pane(normalize(vOwn), normalize(vWay), normalize(vFacing));
}`,
    uniforms: { uNight: AIR.uNight },
    ...(isTinted && { defines: TINT }),
    ...SHEETS,
    depthWrite: isTinted,
  });
}

/** The glass that is only drawn on a vehicle, as far as its cab goes: the ink leaves it out there (see `open`), and this is laid on the same model once more and draws nothing else. */
export function panes({ uniforms: { uSheet, uFull } }: THREE.ShaderMaterial, [from, to]: readonly [from: number, to: number], atBoth: boolean, isTinted: boolean): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    vertexShader: `
uniform float uFull;
varying vec3 vFacing;
varying vec3 vOwn;
varying vec3 vWay;
varying vec2 vSheet;
varying float vAlong;
void main() {
  // in just the same way as the body, or one of them would lie in front of the other
  vec3 transformed = position;
  #include <project_vertex>
  vAlong = position.x;
  vSheet = vec2(uv.x, 1.0 - uFull * (1.0 - uv.y));
  vOwn = mat3(modelMatrix) * normal;
  vFacing = normalMatrix * normal;
  vWay = (modelMatrix * vec4(position, 1.0)).xyz - cameraPosition;
}`,
    fragmentShader: `${WRITES}
${PANE}
uniform sampler2D uSheet;
uniform vec2 uGap;
uniform bool uBoth;
varying vec3 vFacing;
varying vec3 vOwn;
varying vec3 vWay;
varying vec2 vSheet;
varying float vAlong;
void main() {
  float glass = 1.0 - smoothstep(0.30, 0.35, texture2D(uSheet, vSheet).a);
  float along = uBoth ? abs(vAlong) : vAlong;
  if (vSheet.x < -0.5 || glass < 0.5 || along < uGap.x || along > uGap.y) discard;
  pane(normalize(vOwn), normalize(vWay), normalize(vFacing));
}`,
    uniforms: { uNight: AIR.uNight, uSheet, uFull, uGap: { value: new THREE.Vector2(from, to) }, uBoth: { value: atBoth } },
    ...(isTinted && { defines: TINT }),
    ...SHEETS,
    depthWrite: isTinted,
  });
}

/** White glass as it is in a washroom: it is ground, and one sees no more than light and shade through it. */
export function frosted(color: string, shines: number): THREE.ShaderMaterial {
  const [r, g, b] = paint(color);
  return new THREE.ShaderMaterial({
    vertexShader: `
varying vec3 vAt;
void main() {
  vAt = position;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}`,
    fragmentShader: `${WRITES}
uniform vec3 uColour;
uniform float uShines;
uniform float uNight;
varying vec3 vAt;
void main() {
  // the lamp is above it, and what stands behind it is a soft shadow
  float shade = 0.90 + 0.09 * sin(vAt.x * 1.1 + vAt.z) * sin(vAt.y * 0.8 + vAt.x * 0.37) + 0.05 * smoothstep(14.0, 20.0, vAt.y);
  gl_FragColor = vec4(uColour * shade * mix(0.62, 1.0, uNight), 0.0);
  inkSurface = vec4(0.5, 0.5, 1.0, 1.0);
  // by day it is the sky that one sees it by
  inkChanges = vec4(1.0, uShines * uNight, 0.0, 0.0);
}`,
    uniforms: { uNight: AIR.uNight, uColour: { value: new THREE.Vector3(r / 255, g / 255, b / 255) }, uShines: { value: shines } },
  });
}

/**
 * A breath of colour that the pen leaves alone, thick in the middle and gone at
 * the edge, for round things drawn many at a time. The red of each one's own
 * colour says how much there is of it.
 */
export function haze(color: string, opacity: number): THREE.ShaderMaterial {
  const [r, g, b] = paint(color);
  return new THREE.ShaderMaterial({
    vertexShader: `
varying vec3 vFacing;
varying vec3 vSeen;
varying float vThick;
void main() {
  vec4 at = modelViewMatrix * instanceMatrix * vec4(position, 1.0);
  vFacing = mat3(modelViewMatrix) * mat3(instanceMatrix) * normal;
  vSeen = at.xyz;
  vThick = instanceColor.r;
  gl_Position = projectionMatrix * at;
}`,
    fragmentShader: `${WRITES}
uniform vec4 uColour;
varying vec3 vFacing;
varying vec3 vSeen;
varying float vThick;
void main() {
  float deep = max(-dot(normalize(vFacing), normalize(vSeen)), 0.0);
  gl_FragColor = vec4(uColour.rgb, uColour.a * vThick * deep * deep);
  inkSurface = vec4(0.0);
  inkChanges = vec4(0.0);
}`,
    uniforms: { uColour: { value: new THREE.Vector4(r / 255, g / 255, b / 255, opacity) } },
    ...TINTS,
  });
}
