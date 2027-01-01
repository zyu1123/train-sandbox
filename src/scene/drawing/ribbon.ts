import * as THREE from 'three';
import { AIR } from './air';
import { WRITES, uPage } from './ink';

/**
 * Bands of flat colour that lie on something, like the paint between the rails
 * of a set of points. Each is given by its middle line. How wide it is drawn
 * depends on how far off it is: from near by as wide as it was painted, and
 * from the other end of the table wide enough to be found.
 */

/** Half the width of a band in millimetres, as it was painted, thin or bold, and the most that it may get: a line of track has the next one beside it. */
const [THIN, BOLD, MOST] = [1.3, 1.9, 11];
/** Half the width of the boldest in CSS pixels, which is what a `bold` of 1 stands for. */
export const BOLDEST = 8;
/** Before it gets too wide to fit between the rails it comes up to lie on them, which is so many millimetres higher. */
const [BELOW, ABOVE, UP] = [2.2, 3, 1.6];

/** One corner of a band, or rather a place on its middle line: `side` is the way from there to the edge, one millimetre long, and `paint` its colour and how bold it is. */
export const RIBBON = new THREE.ShaderMaterial({
  vertexShader: `
attribute vec3 side;
attribute vec4 paint;
uniform vec2 uPage;
flat varying vec3 vColour;

void main() {
  vColour = paint.rgb;
  mat4 seen = projectionMatrix * modelViewMatrix;
  vec4 at = seen * vec4(position, 1.0);
  // where a millimetre goes on the page, across the band and along it
  vec4 across = seen * vec4(side, 0.0);
  vec4 along = seen * vec4(side.z, 0.0, -side.x, 0.0);
  vec2 a = (across.xy * at.w - at.xy * across.w) * uPage;
  vec2 b = (along.xy * at.w - at.xy * along.w) * uPage;
  float pixels = abs(a.x * b.y - a.y * b.x) / max(length(b) * 2.0 * at.w * at.w, 1e-6);
  float reach = clamp(paint.a * ${BOLDEST.toFixed(1)} / max(pixels, 1e-4), paint.a > 0.0 ? ${BOLD.toFixed(1)} : ${THIN.toFixed(1)}, ${MOST.toFixed(1)});
  float lift = ${UP.toFixed(1)} * smoothstep(${BELOW.toFixed(1)}, ${ABOVE.toFixed(1)}, reach);
  gl_Position = seen * vec4(position + side * reach + vec3(0.0, lift, 0.0), 1.0);
}`,
  fragmentShader: `${WRITES}
flat varying vec3 vColour;
uniform float uNight;
void main() {
  gl_FragColor = vec4(vColour, 0.0);
  inkSurface = vec4(0.5, 0.5, 1.0, 1.0);
  // at night it keeps some of its colour, but it is no lamp
  inkChanges = vec4(uNight > 0.0 ? ${((15 + 16 * 5) / 255).toFixed(6)} : 1.0);
}`,
  uniforms: { uPage, uNight: AIR.uNight },
});
