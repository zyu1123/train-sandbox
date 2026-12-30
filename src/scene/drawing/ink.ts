import * as THREE from 'three';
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

/** Rendered pixels per CSS pixel. Strokes are measured in CSS pixels. Whoever draws sets it. */
export const uRatio = { value: 2 };
/** How many CSS pixels wide and high the picture is, for what must not get too small to be seen. So is that. */
export const uPage = { value: new THREE.Vector2(1, 1) };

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

void main() {
  vAt = position + uGone;
  vSheet = vec2(uv.x, 1.0 - uFull * (1.0 - uv.y));
  vColour = paint.rgb;
  float pen = floor(paint.a * 255.0 + 0.5);
  vPen = vec2(mod(pen, 16.0), floor(pen / 16.0) / 15.0);
  #include <beginnormal_vertex>
  #include <defaultnormal_vertex>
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
varying vec3 vAt;
varying vec3 vFacing;
varying vec2 vSheet;
flat varying vec3 vColour;
flat varying vec2 vPen;

void main() {
  // the drawing pasted on here, or plain paint where there is none
  vec4 sheet = mix(texture2D(uSheet, vSheet), vec4(1.0), step(vSheet.x, -0.5));
  // letter() leaves its lettering slightly see-through, which asks the pen to stay off it
  float lettering = 1.0 - smoothstep(0.84, 0.97, sheet.a);
  vec3 facing = normalize(vFacing);
  float light = dot(facing, directionalLights[0].direction);
  if (light > 0.0) light *= inkSun();
  else light = 0.0;
  inkLook(vAt);
  inkLevel = dot(facing, viewMatrix[1].xyz);
  inkDeep = vSheet.y * 16.0;
  float strokes = inkMark(vPen.x, vAt, light);
  vec3 colour = vColour;
  if (vPen.x == TURF) {
    if (inkLevel > 0.995 && vAt.y > -1.0) colour = inkTurf(vAt.xz);
    else colour = inkLand(vAt);
  }
  gl_FragColor = vec4(colour * pow(sheet.rgb, vec3(1.0 / 2.2)), strokes * (1.0 - 0.75 * lettering));
  inkSurface = vec4(facing * 0.5 + 0.5, light);
  inkChanges = vec4(vPen.y * (1.0 - lettering));
}
`;

const BLANK = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1);
BLANK.needsUpdate = true;

/**
 * The material of everything that light falls on. Its colours are on the
 * solids; `sheet` holds the drawings pasted on them. As long as that is only
 * the upper part of what it is going to be, `uFull` says how much there will be of it.
 */
export function inked(sheet: THREE.Texture = BLANK, uFull = { value: 1 }): THREE.ShaderMaterial {
  const material = new THREE.ShaderMaterial({
    vertexShader: VERTEX,
    fragmentShader: FRAGMENT,
    uniforms: { ...THREE.UniformsUtils.clone(THREE.UniformsLib.lights), uRatio, uSheet: { value: sheet }, uFull, uGone: { value: new THREE.Vector3() } },
    lights: true,
  });
  // what every corner has of a model that says nothing about that
  material.defaultAttributeValues.uv = [NOWHERE, NOWHERE];
  return material;
}

/** For every model with nothing pasted on it. */
export const INK = inked();

/** The same for models drawn many at a time, which takes another variant of the shader. */
export const CROWD_INK = inked();

/** What draws many copies at a time of what is made of such a material. Any other one does for both. */
export const FOR_MANY = new Map<THREE.Material, THREE.Material>([[INK, CROWD_INK]]);

/** For the ground, which gives way to anything that is just as near as it is, like the foot of a wall. */
export const GROUND_INK = inked();
GROUND_INK.depthFunc = THREE.LessDepth;

/** What is see-through mixes its colour with the one that is there. All else that has been written down stays as it is. */
const TINTS = { transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor } as const;

/** A flat colour that takes no light, like a lamp. If it is see-through, it tints what is under it and leaves the lines alone. */
export function wash(color: string, opacity = 1): THREE.ShaderMaterial {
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
void main() {
  gl_FragColor = ${sheer ? 'uColour' : 'vec4(uColour.rgb, 0.0)'};
  inkSurface = ${sheer ? 'vec4(0.0)' : 'vec4(0.5, 0.5, 1.0, 1.0)'};
  inkChanges = vec4(${sheer ? '0.0' : '1.0'});
}`,
    uniforms: { uColour: { value: new THREE.Vector4(r / 255, g / 255, b / 255, opacity) } },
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
