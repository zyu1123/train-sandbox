import * as THREE from 'three';
import { AIR } from './air';
import { NOWHERE } from './corners';
import { STROKES } from './strokes';

/**
 * Everything is drawn in pen and wash, like an old engineering plate: brown
 * ink over flat washes on paper.
 *
 * It takes two steps. First every material, instead of a lit colour, writes
 * down what a draughtsman would need to know about each point: its own colour,
 * which way it faces and how much light falls on it, and any strokes that
 * belong to the surface itself (hatching in the shade, tiles, stones, grass).
 * That is in here. Then the outlines are inked wherever depth, direction or
 * colour jumps, the washes laid, and the paper put underneath: see draughtsman.ts.
 *
 * What a surface looks like is written on its corners, so that a whole model
 * is one mesh and all the models share one shader. Anything in the scene that
 * is not made of `inked` or `wash` material leaves a hole in the drawing.
 */

const MARKS = [
  'plain', // hatching where no light falls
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
] as const;

/** What is drawn on a surface besides its colour. */
export type Mark = (typeof MARKS)[number];

/** The marks whose colours run into one another without a line between them. */
const SOFT: ReadonlySet<Mark> = new Set(['ground', 'stones', 'paper', 'lawn', 'turf']);

/** A colour and what the pen does with it, as the four bytes that every corner of a solid carries. */
export type Paint = readonly [r: number, g: number, b: number, pen: number];

/** `changes` is how strongly a change of colour within the surface is drawn as a line, 0 to 1. */
export function paint(color: string, mark: Mark = 'plain', changes = SOFT.has(mark) ? 0 : 1): Paint {
  const hex = new THREE.Color(color).getHex();
  return [hex >> 16, (hex >> 8) & 255, hex & 255, MARKS.indexOf(mark) + 16 * Math.round(changes * 15)];
}

/** The fourth byte of glass with a room behind it, in which there may be a lamp at night: which of four sorts of people live there. */
export const HOMES = [14, 13, 10, 7].map((code) => MARKS.indexOf('bare') + 16 * code);

/** The same for what is always lit. */
const LIT = MARKS.indexOf('bare') + 16 * 3;

/** Glass that is lit at night. */
export const homely = (color: string): Paint => [...paint(color).slice(0, 3), HOMES[0]] as unknown as Paint;

/** A lamp that is lit as soon as it is dark, or glass with a light behind it that nobody puts out. A strong colour stays what it is, as with neon. */
export const lamplit = (color: string): Paint => [...paint(color).slice(0, 3), LIT] as unknown as Paint;

/** A drawing of what grows on a field, which goes by the seasons. The pen draws its colours as faintly as at a quarter. */
export const grown = (color: string): Paint => [...paint(color).slice(0, 3), MARKS.indexOf('plain') + 16] as unknown as Paint;

/** The same for one that the pen draws as strongly as anything else. */
export const crop = (color: string): Paint => [...paint(color).slice(0, 3), CROP] as unknown as Paint;
const CROP = MARKS.indexOf('bare') + 16;

/** Up to here a house is one shop or one flat, with the light on in all of it or in none. */
const UPSTAIRS = 17;

/** Not everybody goes to bed at the same time: which of the four it is depends on where the window is. Where a house is `open` all night there is always a light on. */
export function homeAt(coat: Paint, x: number, y: number, z: number, open = false): Paint {
  if (coat[3] !== HOMES[0]) return coat;
  if (open) return [coat[0], coat[1], coat[2], LIT];
  if (y < UPSTAIRS) return coat;
  const v = Math.sin(x * 12.9898 + y * 78.233 + z * 37.719) * 43758.5453;
  return [coat[0], coat[1], coat[2], HOMES[Math.floor((v - Math.floor(v)) * 4)]];
}

/** Rendered pixels per CSS pixel. Strokes are measured in CSS pixels. Whoever draws sets it. */
export const uRatio = { value: 2 };
/** How many CSS pixels wide and high the picture is, for what must not get too small to be seen. So is that. */
export const uPage = { value: new THREE.Vector2(1, 1) };

const HOMES_GLSL = [14, 13, 10, 7].map((code, i) => `floor(pen / 16.0) == ${code}.0 ? ${i}.0`).join(' : ') + ' : -1.0';

const VERTEX = /* glsl */ `
#include <common>
#include <shadowmap_pars_vertex>
attribute vec4 paint; // colour, then mark + 16 * changes
uniform float uFull;  // the length of a sheet with all the drawings on it, measured in the one that there is
uniform vec3 uGone;   // how far a table has gone the other way while everything on it is moved
varying vec3 vAt;     // where on the model, so that what is drawn on it stays put
varying vec3 vFacing;
varying vec2 vSheet;
flat varying vec3 vColour;
flat varying vec2 vPen;
flat varying vec2 vHome; // who lives behind this window, and what sort of lamp there is; -1: nobody; -2: it is a field
flat varying float vOwn;  // a number that each copy of a model has for itself
uniform vec4 uSeason;

void main() {
  vAt = position + uGone;
  vSheet = vec2(uv.x, 1.0 - uFull * (1.0 - uv.y));
  vColour = paint.rgb;
  float pen = floor(paint.a * 255.0 + 0.5);
  vPen = vec2(mod(pen, 16.0), floor(pen / 16.0) / 15.0);
  vHome = vec2(-1.0);
  if (pen == 16.0) {
    vHome.x = -2.0;
    vPen.y = 4.0 / 15.0;
  } else if (pen == ${CROP}.0) {
    vHome.x = -2.0;
    vPen = vec2(0.0, 1.0);
  }
  vOwn = 0.0;
  if (uSeason.x + uSeason.y > 0.0) {
    vec4 stands = modelMatrix[3];
    #ifdef USE_INSTANCING
    stands = instanceMatrix[3];
    #endif
    vOwn = fract(sin(dot(stands.xz, vec2(39.3467, 11.1351))) * 24634.6345);
  }
  if (vPen.x == 1.0) {
    float home = ${HOMES_GLSL};
    if (home >= 0.0) {
      vec4 place = modelMatrix[3];
      #ifdef USE_INSTANCING
      place = instanceMatrix[3];
      #endif
      float chance = fract(sin(dot(place.xz, vec2(12.9898, 78.233))) * 43758.5453);
      vHome = vec2(mod(home + floor(chance * 4.0), 4.0), fract(chance * 7.0 + home * 0.37));
      vPen.y = 1.0;
    } else if (floor(pen / 16.0) == 3.0) {
      vHome.x = 4.0;
      vPen.y = 1.0;
    }
  }
  #include <beginnormal_vertex>
  #include <defaultnormal_vertex>
  #ifdef USE_INSTANCING
  // three.js does not reckon with a copy that is tilted, as track is along a slope
  mat3 own = mat3(instanceMatrix);
  vec3 side = cross(own[1], own[2]);
  transformedNormal = normalMatrix * (mat3(side, cross(own[2], own[0]), cross(own[0], own[1])) * objectNormal) * sign(dot(own[0], side));
  #endif
  vFacing = transformedNormal;
  #include <begin_vertex>
  #include <project_vertex>
  #include <worldpos_vertex>
  #include <shadowmap_vertex>
}
`;

/** The other two things that every material writes, besides the colour with the strokes as its fourth part. */
export const WRITES = /* glsl */ `
layout(location = 1) out highp vec4 inkSurface; // direction, light
layout(location = 2) out highp vec4 inkChanges; // how strongly a change of colour is drawn as a line; only the first part of it is kept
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
${MARKS.map((mark, i) => `#define ${mark.toUpperCase()} ${i}.0`).join('\n')}
${STROKES}
${SHADOW}
uniform sampler2D uSheet;
uniform float uNight;
uniform float uAwake;
uniform float uSigns; // is there a lamp behind what is written here, or in front of it?
uniform float uSun;
uniform float uWet;
uniform vec4 uSeason; // spring, autumn, winter, and snow
uniform float uOpen;  // does it stand in the open all year round?
varying vec3 vAt;
varying vec3 vFacing;
varying vec2 vSheet;
flat varying vec3 vColour;
flat varying vec2 vPen;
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

/** How much of the snow stays on a surface like this one. */
float inkSnow() {
  float bed = 0.0;
  if (vPen.x == TURF) bed = inkDeep < -0.5 ? 1.0 : 0.0;
  else if (vPen.x == LAWN || vPen.x == GROUND || vPen.x == LEAVES || vPen.x == NEEDLES || vPen.x == TILES || vPen.x == PANTILES || vPen.x == RIBS) bed = 1.0;
  else if (vPen.x == STONES) bed = 0.62;
  else if (vPen.x != PAPER && vPen.x != BARE) bed = smoothstep(12.5, 14.0, vAt.y);
  if (vHome.x == -2.0) return 0.88;
  if (bed == 0.0) return 0.0;
  float uneven = inkNoise(vAt * 0.16) - 0.5;
  float lies = smoothstep(0.34, 0.50, inkLevel + 0.34 * uneven);
  if (vPen.x == STONES) lies *= smoothstep(-0.12, 0.10, uneven);
  return bed * lies;
}

/** What the glass of a coach looks like, dark at the bottom and pale at the top: how much of a colour is that? */
float inkGlass(vec3 colour) {
  const vec3 LOW = vec3(0.275, 0.318, 0.306);
  const vec3 WAY = vec3(0.290, 0.298, 0.298);
  vec3 from = colour - LOW;
  return 1.0 - smoothstep(0.05, 0.13, length(from - WAY * clamp(dot(from, WAY) / dot(WAY, WAY), 0.0, 1.0)));
}

void main() {
  // the drawing pasted on here, or plain paint where there is none
  vec4 sheet = mix(texture2D(uSheet, vSheet), vec4(1.0), step(vSheet.x, -0.5));
  // letter() leaves its lettering slightly see-through, which asks the pen to stay off it
  float lettering = 1.0 - smoothstep(0.84, 0.97, sheet.a);
  vec3 facing = normalize(vFacing);
  #ifdef DOUBLE_SIDED
  // made elsewhere: where a picture is see-through there is nothing, and thin things are to be seen from behind as well
  if (sheet.a < 0.45) discard;
  lettering = 0.0;
  if (!gl_FrontFacing) facing = -facing;
  #endif
  float light = dot(facing, directionalLights[0].direction);
  if (light > 0.0) light *= inkSun();
  else light = 0.0;
  inkLook(vAt);
  inkLevel = dot(facing, viewMatrix[1].xyz);
  inkDeep = vSheet.y * 16.0;
  // under clouds it comes from all over the sky
  if (uSun < 1.0) light = mix(0.31 + 0.14 * inkLevel, light, uSun);
  float strokes = inkMark(vPen.x, vAt, light);
  vec3 colour = vColour;
  if (vPen.x == TURF) {
    if (inkLevel > 0.995 && vAt.y > -1.0) colour = inkTurf(vAt.xz);
    else colour = inkLand(vAt);
  }
  if (uOpen > 0.0) {
    if (uSeason.x + uSeason.y + uSeason.z > 0.0) colour = inkSeason(colour);
    if (uWet > 0.0 && vPen.x != LEAVES && vPen.x != BARE) colour *= 1.0 - uWet * smoothstep(0.80, 0.95, inkLevel) * vec3(0.17, 0.145, 0.10);
    if (uSeason.w > 0.0 && vHome.x != -2.0) {
      float snow = uSeason.w * inkSnow();
      colour = mix(colour, vec3(0.985, 0.985, 0.975), snow);
      strokes *= 1.0 - 0.8 * snow;
      sheet.rgb = mix(sheet.rgb, vec3(1.0), snow);
    }
  }
  vec3 seen = colour * pow(sheet.rgb, vec3(1.0 / 2.2));
  if (vHome.x == -2.0 && uOpen > 0.0) seen = mix(inkCrop(seen), vec3(0.985, 0.985, 0.975), uSeason.w * inkSnow());
  float glow = 0.0;
  if (uNight > 0.0) {
    if (vHome.x >= 0.0) {
      bool isLamp = vHome.x == 4.0;
      float strong = max(vColour.r, max(vColour.g, vColour.b)) - min(vColour.r, min(vColour.g, vColour.b));
      vec3 lamp = vColour.r > 0.90 ? vec3(1.0, 0.945, 0.760) : strong > 0.24 ? min(vColour * 1.25 + 0.10, 1.0) : vec3(1.0, 0.885, 0.625);
      glow = uNight * (isLamp ? 1.0 : step(vHome.x + 0.5, uAwake));
      seen = mix(seen, isLamp ? lamp : vHome.y < 0.62 ? vec3(1.0, 0.835, 0.480) : vHome.y < 0.86 ? vec3(1.0, 0.740, 0.370) : vec3(0.930, 0.930, 0.800), glow);
    } else if (vSheet.x > -0.5) {
      float clear = 1.0 - sheet.a;
      float pane = clamp(clear * 64.0, 0.0, 1.0) * (1.0 - smoothstep(0.02, 0.05, clear)) * inkGlass(pow(sheet.rgb, vec3(1.0 / 2.2)));
      glow = uNight * pane;
      seen = mix(seen, vec3(1.0, 0.870, 0.560), glow);
      // nobody puts a lamp behind what lies on a roof
      float sign = uSigns * step(0.74, sheet.a) * (1.0 - smoothstep(0.82, 0.86, sheet.a)) * (1.0 - smoothstep(0.3, 0.5, inkLevel));
      glow = max(glow, 0.62 * uNight * sign);
    }
  }
  gl_FragColor = vec4(seen, strokes * (1.0 - 0.75 * lettering));
  inkSurface = vec4(facing * 0.5 + 0.5, light);
  // at night both have to share one byte
  float changes = vPen.y * (1.0 - lettering);
  inkChanges = vec4(uNight > 0.0 ? (floor(changes * 15.0 + 0.5) + 16.0 * floor(glow * 15.0 + 0.5)) / 255.0 : changes);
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
    uniforms: { ...THREE.UniformsUtils.clone(THREE.UniformsLib.lights), uRatio, uNight: AIR.uNight, uAwake: AIR.uAwake, uSheet: { value: sheet }, uFull, uSigns: { value: isStreet ? 1 : 0 }, uOpen: { value: isStreet ? 1 : 0 }, uSun: AIR.uSun, uWet: AIR.uWet, uSeason: AIR.uSeason, uGone: { value: new THREE.Vector3() } },
    lights: true,
  });
  // what every corner has of a model that says nothing about that
  material.defaultAttributeValues.uv = [NOWHERE, NOWHERE];
  return material;
}

/** The same for what players have brought along, of which nobody knows how it has been made. `isOpen` if it stands in the open all year round. */
export const ownInked = (isOpen = false): THREE.ShaderMaterial => Object.assign(inked(undefined, undefined, isOpen), { side: THREE.DoubleSide });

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

/** A flat colour that takes no light, like a lamp. If it is see-through, it tints what is under it and leaves the lines alone. */
export function wash(color: string, opacity = 1, glow = 0): THREE.ShaderMaterial {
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
uniform float uNight;
void main() {
  gl_FragColor = ${sheer ? 'uColour' : 'vec4(uColour.rgb, 0.0)'};
  inkSurface = ${sheer ? 'vec4(0.0)' : 'vec4(0.5, 0.5, 1.0, 1.0)'};
  inkChanges = vec4(${sheer ? '0.0' : `uNight > 0.0 ? ${((15 + 16 * glow * 15) / 255).toFixed(6)} : 1.0`});
}`,
    uniforms: { uColour: { value: new THREE.Vector4(r / 255, g / 255, b / 255, opacity) }, uNight: AIR.uNight },
    ...(sheer && TINTS),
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
