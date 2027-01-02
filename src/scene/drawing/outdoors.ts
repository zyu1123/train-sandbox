import * as THREE from 'three';
import { AIR } from './air';
import { LAMPLIGHT } from './beams';
import { HALO } from './halo';
import { PAINT } from './look';
import { STARS } from './stars';
import { BLOCK } from './survey';
import { TOWNLIGHT } from './town';

/**
 * The same notes that a drawing is made of (see draughtsman.ts) will do for a
 * picture as it would look outdoors: in the light of the sun with hardly any
 * pen in it, or in that of the moon, with all the lamps and windows lit. What
 * hour it is and what the weather is like is asked of `AIR`, as for a drawing.
 */

type Rgb = readonly [r: number, g: number, b: number];

/** The light at one time of the day. */
interface Hour {
  /** How much of a night it is, as core/air.ts has it. */
  night: number;
  direct: Rgb;
  sky: Rgb;
  /** From above, when there are clouds. */
  overcast: Rgb;
  ground: Rgb;
  mist: Rgb;
  lamps: number;
  /** What is seen of the sky just above the horizon, and high up. */
  low: Rgb;
  high: Rgb;
}

/** These are the numbers to turn for another light. At night there is more of it than there would be, and it is bluer, or nobody could see the trains. */
const HOURS: readonly Hour[] = [
  { night: 0, direct: [1.34, 1.2, 0.96], sky: [0.235, 0.3, 0.4], overcast: [0.44, 0.49, 0.555], ground: [0.15, 0.13, 0.1], mist: [0.62, 0.64, 0.64], lamps: 0.35, low: [0.8, 0.9, 0.96], high: [0.4, 0.66, 0.91] },
  { night: 0.45, direct: [1.02, 0.7, 0.42], sky: [0.19, 0.225, 0.315], overcast: [0.27, 0.285, 0.33], ground: [0.095, 0.075, 0.06], mist: [0.56, 0.45, 0.37], lamps: 0.7, low: [0.97, 0.81, 0.67], high: [0.56, 0.68, 0.84] },
  { night: 0.8, direct: [0.6, 0.29, 0.13], sky: [0.088, 0.09, 0.165], overcast: [0.115, 0.115, 0.155], ground: [0.045, 0.033, 0.03], mist: [0.2, 0.14, 0.15], lamps: 1.05, low: [0.9, 0.53, 0.34], high: [0.27, 0.29, 0.47] },
  { night: 1, direct: [0.06, 0.092, 0.182], sky: [0.022, 0.035, 0.075], overcast: [0.021, 0.033, 0.069], ground: [0.011, 0.0145, 0.023], mist: [0.025, 0.036, 0.064], lamps: 1.25, low: [0.125, 0.165, 0.27], high: [0.035, 0.055, 0.13] },
];

const three = (): { value: THREE.Vector3 } => ({ value: new THREE.Vector3() });

/** The light as it is now, for the shader. */
export const daylight = {
  uNight: { value: false },
  uLate: { value: 0 },
  uLit: { value: 0 },
  uDirect: three(),
  uSkylight: three(),
  uOvercast: three(),
  uBounced: three(),
  uMist: three(),
  uLowSky: three(),
  uHighSky: three(),
  uLamps: { value: 0 },
  uLying: AIR.uLying,
};

/** From when on the lamps are lit, and when they are as bright as they get: at dusk. In between they follow the night, or they would all seem to be switched on at once. */
const [DARK, FULL] = [0.01, 0.8];
export const isDark = (): boolean => AIR.uNight.value > DARK;
/** How bright they are at this hour, from 0 to 1. */
export const lampsNow = (): number => Math.min(AIR.uNight.value / FULL, 1);

/** See what time it is. */
export function lookUp(): void {
  const night = AIR.uNight.value;
  const next = Math.max(HOURS.findIndex((hour) => hour.night >= night), 1);
  const [a, b] = [HOURS[next - 1], HOURS[next]];
  const part = (night - a.night) / (b.night - a.night);
  const mix = (into: THREE.Vector3, of: 'direct' | 'sky' | 'overcast' | 'ground' | 'mist' | 'low' | 'high'): THREE.Vector3 => into.set(...a[of]).lerp(new THREE.Vector3(...b[of]), part);
  // while it turns into another hour the shadows fade, and come back on the other side
  mix(daylight.uDirect.value, 'direct').multiplyScalar(AIR.uTurned.value);
  mix(daylight.uSkylight.value, 'sky');
  mix(daylight.uOvercast.value, 'overcast');
  mix(daylight.uBounced.value, 'ground');
  mix(daylight.uMist.value, 'mist');
  mix(daylight.uLowSky.value, 'low');
  mix(daylight.uHighSky.value, 'high');
  daylight.uLamps.value = a.lamps + (b.lamps - a.lamps) * part;
  daylight.uNight.value = isDark();
  daylight.uLate.value = THREE.MathUtils.smoothstep(night, 0.6, 1);
  daylight.uLit.value = lampsNow();
}

/** The second step for a picture in the light of the sun or the moon. */
export const OUTDOORS = /* glsl */ `
uniform sampler2D tColour;  // and the strokes that belong to the surface
uniform sampler2D tSurface; // direction, light
uniform sampler2D tChanges; // how strongly a change of colour is drawn as a line, and how much light comes out of it
uniform sampler2D tDepth;
uniform sampler2D tBusy;
uniform vec2 uFine;   // pixels of step one per pixel of the canvas
uniform vec2 uPixel;  // the size of one of them, as a part of the picture
uniform float uRatio; // how many there are to the CSS pixel
uniform int uSpots;   // spots looked at for one pixel of the canvas
uniform vec2 uSpot[4];
uniform int uFines;   // directions in which the finer lines within a thing are looked for
uniform vec2 uFineWay[8];
uniform vec2 uClip;   // the camera's near and far planes
uniform float uFocus; // distance to what the camera is looking at
uniform float uView;  // height of the picture at that distance, in millimetres
uniform float uLens;  // CSS pixels taken up by one millimetre at a distance of one
uniform vec2 uSpan;   // half of what the camera sees at a distance of one
uniform vec3 uUp;     // which way is up, as the camera sees it
uniform bool uNight;  // it is dark enough for the lamps to be lit
uniform float uLate;  // how much of a night it is, from 0 to 1
uniform float uLit;   // how much of the light of windows is to be seen
uniform vec4 uWeather; // how much it rains, how much it snows, how much other weather there is with clouds, and how much of that is fog: from 0 to 1
uniform vec3 uDirect; // what comes from the sun or the moon on what faces it squarely: see HOURS
uniform vec3 uSkylight; // and from above, also in the shade
uniform vec3 uOvercast; // the same when it rains
uniform vec3 uBounced; // and from the ground
uniform float uLamps; // how much lamps count beside all that
uniform vec3 uLowSky; // the sky above the horizon, and high up
uniform vec3 uHighSky;
uniform mat3 uAround; // from what the camera sees to how it lies
uniform vec3 uMist;   // what fog looks like
uniform float uLying; // how much of it lies on the ground
uniform float uLevel; // the light that falls on the sheet under the table
uniform vec3 uMoon;   // where the moon is, as the camera sees it
uniform mat4 uTable;  // from what the camera sees to where it is on the table
uniform sampler2D tOpen; // how open to the sky each place is

const vec3 INK = vec3(0.180, 0.140, 0.105);
const vec3 SHEET = vec3(${PAINT.sheet.slice(0, 3).map((part) => (part / 255).toFixed(4)).join(', ')});

// When it rains, and at night also when it snows. By day it snows in the sun. What that gives then comes from everywhere, hardly throws a shadow, and has no colour.
const float CLOUDED = 0.80;                       // so much of the sun and the moon they keep back
const float SCATTERED = 0.55;                     // what falling snow takes from the sun by day, and gives back from everywhere
const vec3 SCATTER = vec3(0.440, 0.430, 0.400);
const vec3 RAIN_HAZE = vec3(0.300, 0.335, 0.375); // what things fade into far away
const vec3 SNOW_HAZE = vec3(0.740, 0.770, 0.800);
const vec3 NIGHT_HAZE = vec3(0.020, 0.028, 0.050);
const float WET = 0.45;                           // so much darker is what has got wet

const vec3 MOONGLOW = vec3(0.007, 0.012, 0.027);  // the softest part of the light of the moon, which comes round corners and has no shadows

float luma(vec3 c) {
  return dot(c, vec3(0.30, 0.59, 0.11));
}

/** One over the distance. Unlike the distance itself, it changes evenly across a flat surface. */
float nearness(vec2 uv) {
  return (uClip.y - textureLod(tDepth, uv, 0.0).x * (uClip.y - uClip.x)) / (uClip.x * uClip.y);
}

${LAMPLIGHT}
#define TRUE_MOON
${STARS}
${TOWNLIGHT}
${HALO}

vec3 toLight(vec3 c) {
  return pow(c, vec3(2.2));
}

/** What is brighter than the screen can be comes closer and closer to white. */
vec3 toScreen(vec3 c) {
  c = mix(c, 0.70 + 0.30 * (1.0 - exp((0.70 - c) / 0.30)), step(0.70, c));
  return pow(c, vec3(1.0 / 2.2));
}

/** The mean of four by four of its pixels, for the angles in them are all different. Those that belong to something nearer or further off do not count, or there would be a smear along every edge. */
float openness(vec2 uv) {
  vec2 pixel = 1.0 / vec2(textureSize(tOpen, 0));
  vec2 corner = floor(uv / pixel + 0.5) * pixel;
  float here = nearness(uv);
  vec2 sum = vec2(0.0);
  for (int i = 0; i < 4; i++) {
    vec2 to = corner + (vec2(i & 1, i >> 1) * 2.0 - 1.0) * pixel;
    sum += vec2(textureLod(tOpen, to, 0.0).r, 1.0) * (0.0001 + 1.0 - smoothstep(0.002, 0.006, abs(nearness(to) / here - 1.0)));
  }
  return sum.x / sum.y;
}

/** Whatever lies well behind the subject is drawn faintly. */
float farness(float here) {
  return smoothstep(0.80, 5.00, (1.0 / here - uFocus) / uView);
}

/** How far the pen reaches, in CSS pixels. */
float reach(float here, float far) {
  return clamp(0.80 + 0.36 * uLens * here, 1.0, 2.5) * (1.0 - 0.4 * far);
}

float clouds() {
  return min(uWeather.x + uWeather.z + uLate * uWeather.y, 1.0);
}

/** The light that comes from above. */
vec3 skylight() {
  return mix(uSkylight, uOvercast, min(uWeather.x + uWeather.z, 1.0)) * (1.0 + 0.7 * uLate * uWeather.y);
}

/** What is far away behind the rain or the snow. Nearer than what the camera looks at there is none of it. */
vec3 hazy(vec3 col, float here) {
  float thick = uWeather.x + uWeather.y;
  if (thick <= 0.0) return col;
  float deep = max(1.0 / max(here, 1e-6) - uFocus * 1.1, 0.0) / (uView * 2.2 + 900.0);
  vec3 haze = mix((RAIN_HAZE * uWeather.x + SNOW_HAZE * uWeather.y) / thick, NIGHT_HAZE, sqrt(uLate));
  return mix(col, toScreen(haze), mix(uWeather.x + 0.5 * uWeather.y, thick, uLate) * 0.85 * (1.0 - exp(-deep)));
}

/** What the fog leaves of a colour at a place, which is thicker near the ground. */
vec3 misty(vec3 col, vec3 at, float here) {
  if (uWeather.w + uLying <= 0.0) return col;
  float off = (1.0 / max(here, 1e-6) - uFocus) / uView;
  float clear = exp(-0.62 * uWeather.w * pow(max(off + 1.0, 0.0), 1.5));
  clear *= 1.0 - 0.85 * uLying * exp(-max((uTable * vec4(at, 1.0)).y - 4.0, 0.0) / 34.0) * smoothstep(-1.1, 0.9, off);
  return mix(toScreen(uMist), col, clear);
}

/** A colour in the light of the sun, with the strokes on it. */
vec3 inSun(vec3 own, float light, vec3 facing, float open, vec3 lamps, float strokes) {
  float up = 0.5 + 0.5 * dot(facing, uUp);
  light *= 1.0 - CLOUDED * clouds();
  vec3 around = mix(uBounced, skylight(), up) * open;
  // so bright a day, but with faint shadows: the flakes scatter the light
  float scattered = uWeather.y * (1.0 - uLate);
  light *= 1.0 - SCATTERED * scattered;
  around += SCATTER * scattered * (0.5 + 0.5 * up) * open * luma(uSkylight) / 0.29;
  float round = 0.5 + 0.5 * dot(facing, uMoon);
  around += uLate * MOONGLOW * round * round * (0.4 + 0.6 * open);
  // the paints are as light as paper, which is more than there is outdoors
  vec3 lit = toLight(own) * 0.84 * (uDirect * light * (0.75 + 0.25 * open) + around + uLamps * lamps);
  return toScreen(lit * (1.0 - 0.45 * strokes));
}

/** The same in the rain: what looks up is darker, and the sky and the lamps are mirrored in it, the more so the flatter one looks at it. */
vec3 wetted(vec3 lit, vec3 at, vec3 facing, float open, vec3 lamps) {
  float level = uWeather.x * smoothstep(0.4, 0.95, dot(facing, uUp)) * open;
  if (level <= 0.0) return lit;
  float flat2 = pow(1.0 - clamp(dot(normalize(-at), facing), 0.0, 1.0), 4.0);
  vec3 mirrored = (0.03 + 0.55 * flat2) * (skylight() * mix(1.1, 2.2, uLate) + 0.5 * lamps);
  return toScreen(toLight(lit) * (1.0 - WET * level) + mirrored * level);
}

/** What shines by itself: a lamp in its own colour, and a window in that of the light in the room, which is never quite the same. */
vec3 shining(vec3 own, float glow) {
  if (glow > 0.93) return own;
  float some = glow / 0.85;
  vec3 room = mix(vec3(1.0, 0.56, 0.20), vec3(1.0, 0.76, 0.46), fract(some * 7.3));
  // curtains are lighter than the glass, and so there is still something to be seen of them
  return toScreen(room * some * (0.45 + 1.15 * luma(toLight(own))));
}

/** What is behind everything: the same as the sheet under the table, so that nobody sees where that ends. */
vec3 backdrop() {
  return inSun(SHEET, uLevel, uUp, 1.0, vec3(0.0), 0.0);
}

/** How far the sheet has turned into the sky in this direction. Who looks down on the table sees nothing of that. */
float horizon(vec3 way) {
  return smoothstep(-0.25, -0.02, way.y);
}

/** What there is where nothing stands: the sky, and below the horizon what the sheet turns into. */
vec3 heavens(vec3 way) {
  float covered = max(clouds(), 0.7 * uWeather.y);
  vec3 sky = mix(uLowSky, uHighSky, smoothstep(0.0, 0.5, way.y));
  sky = mix(sky, luma(sky) * vec3(0.91, 0.96, 1.02), 0.85 * covered);
  sky = starry(sky, way, smoothstep(0.75, 1.0, uLate) * (1.0 - smoothstep(0.0, 0.4, covered)));
  return mix(backdrop(), sky, horizon(way));
}

/** The colour at a place, with the strokes that belong to the surface. */
vec3 washed(vec2 uv, float here, float far) {
  vec3 behind = backdrop();
  vec3 way = normalize(uAround * vec3((uv * 2.0 - 1.0) * uSpan, -1.0));
  // the nearer things may come to the camera, the less exactly is known how far off the others are
  if (here * uClip.y < 1.001 + 1.5e-7 * uClip.y / uClip.x) return misty(hazy(heavens(way), 0.0), vec3((uv * 2.0 - 1.0) * uSpan, -1.0) * uClip.y, 0.0);
  vec4 seen = textureLod(tColour, uv, 0.0);
  vec4 surface = textureLod(tSurface, uv, 0.0);
  vec3 facing = normalize(surface.xyz * 2.0 - 1.0);
  vec3 at = vec3((uv * 2.0 - 1.0) * uSpan, -1.0) / here;
  vec3 lamps = uBeams > 0 ? lamplight(uv, at, facing) : vec3(0.0);
  if (uNight) lamps += uLit * townlight((uTable * vec4(at, 1.0)).xyz, mat3(uTable) * facing);
  float strokes = seen.a * (1.0 - 0.8 * far);
  float glow = textureLod(tChanges, uv, 0.0).g;
  // by day only what says so is bright enough to be seen to shine
  bool isAlways = abs(glow - 0.94) < 0.012;
  if (isAlways || !uNight) glow = isAlways ? 1.0 : 0.0;
  float open = openness(uv);
  vec3 lit = inSun(seen.rgb, surface.a, facing, open, lamps, strokes);
  if (uWeather.x > 0.0) lit = wetted(lit, at, facing, open, lamps);
  if (glow > 0.02) lit = max(lit, shining(seen.rgb, glow) * (isAlways ? 1.0 : uLit));
  if (!isAlways) glow *= uLit;
  // a lamp indoors adds its light to what there is without it
  vec2 indoors = textureLod(tChanges, uv, 0.0).ba;
  float adds = indoors.x;
  // and behind dark glass there is hardly any but that
  lit *= 1.0 - indoors.y * (1.0 - glow);
  if (adds > 0.0) {
    lit = toScreen(toLight(lit) + toLight(seen.rgb * adds));
    glow = max(glow, adds);
  }
  vec3 there = mix(lit, behind, 0.45 * far * (1.0 - glow));
  // the sheet turns into the sky somewhere out there
  float lost = smoothstep(2500.0, 12500.0, 1.0 / here) * horizon(way);
  if (lost > 0.0) there = mix(there, heavens(vec3(way.x, min(way.y, 0.0), way.z)), lost);
  return misty(mix(hazy(there, here), lit, glow * 0.7), at, here);
}

/** What is drawn at one spot, which is the middle of a pixel of step one. */
vec3 drawn(vec2 at, int spot, bool edges, bool changes) {
  vec2 uv = at * uPixel;
  float here = nearness(uv);
  float far = farness(here);
  // in the sun nothing has an outline. Only the seams within a thing are drawn, as fine as can be.
  float pen = 0.6 * uRatio;
  // Depths are compared as far one way as the other, also where the page ends and
  // nothing is known of what lies beyond. Else the ground would get a line there.
  vec2 room = min(at, vec2(textureSize(tDepth, 0)) - at) - 0.5;
  float ink = 0.0;
  if (changes) {
    float before = 0.0; // this is the nearer thing, close to its own edge
    float crease = 0.0;
    float change = 0.0;
    for (int i = 0; i < uFines; i++) {
      vec2 way = uFineWay[spot * uFines + i] * pen;
      if (edges) {
        vec2 whole = clamp(floor(way + 0.5), -room, room) * uPixel;
        before += smoothstep(0.003, 0.009, 2.0 - (nearness(uv + whole) + nearness(uv - whole)) / here);
      }
      way *= uPixel;
      vec3 n1 = textureLod(tSurface, uv + way, 0.0).xyz * 2.0 - 1.0;
      vec3 n2 = textureLod(tSurface, uv - way, 0.0).xyz * 2.0 - 1.0;
      crease += smoothstep(0.86, 0.70, dot(n1, n2));
      vec3 c1 = textureLod(tColour, uv + way, 0.0).rgb;
      vec3 c2 = textureLod(tColour, uv - way, 0.0).rgb;
      // lettering and seams are dark already and need no line round them
      change += smoothstep(0.09, 0.22, distance(c1, c2)) * smoothstep(0.24, 0.38, min(luma(c1), luma(c2)));
    }
    // Outlines go round the outside of a thing, not over it, or a thin rail
    // between two lines would be nothing but ink.
    float ways = float(uFines);
    float inside = 1.0 - smoothstep(0.0, 0.25, before / ways);
    ink = max(ink, 0.88 * inside * smoothstep(0.12, 0.60, crease / ways));
    ink = max(ink, 0.80 * inside * textureLod(tChanges, uv, 0.0).r * smoothstep(0.12, 0.62, change / ways));
  }
  ink *= 1.0 - 0.70 * far;
  ink *= smoothstep(0.6, 0.8, max(14000.0, 1.2 * uFocus) * here); // the sheet ends somewhere out there, and not with a line
  return mix(washed(uv, here, far), INK, 0.30 * ink);
}

void main() {
  vec2 at = gl_FragCoord.xy * uFine;
  vec2 uv = at * uPixel;
  float here = nearness((floor(at) + 0.5) * uPixel);
  float far = farness(here);
  vec3 busy = texelFetch(tBusy, ivec2(at) / ${BLOCK}, 0).rgb;
  bool edges = (reach(here, far) * uRatio > ${BLOCK - 1}.0 ? busy.g : busy.r) > 0.5;
  bool changes = busy.b > 0.5;

  vec3 col = vec3(0.0);
  if (edges || changes) {
    for (int i = 0; i < uSpots; i++) {
      col += drawn(floor((gl_FragCoord.xy + uSpot[i]) * uFine) + 0.5, i, edges, changes);
    }
    col /= float(uSpots);
  } else {
    col = washed(uv, here, far);
  }
  col = haloed(col, uv, here);
  if (uGlows > 0) col = 1.0 - (1.0 - min(col, 1.0)) * exp(-shine(uv, here));
  result = vec4(col, 1.0);
}
`;

/** Edges without steps, for a picture that has no lines along them: where there is a step, colours are taken from along the edge, and nowhere else. */
export const SMOOTH = /* glsl */ `
uniform sampler2D tPage;

float bright(vec2 uv) {
  return dot(textureLod(tPage, uv, 0.0).rgb, vec3(0.30, 0.59, 0.11));
}

void main() {
  vec2 pixel = 1.0 / vec2(textureSize(tPage, 0));
  vec2 uv = gl_FragCoord.xy * pixel;
  vec3 own = textureLod(tPage, uv, 0.0).rgb;
  float m = dot(own, vec3(0.30, 0.59, 0.11));
  float a = bright(uv + vec2(-0.5, 0.5) * pixel), b = bright(uv + vec2(0.5, 0.5) * pixel);
  float c = bright(uv + vec2(-0.5, -0.5) * pixel), d = bright(uv + vec2(0.5, -0.5) * pixel);
  float low = min(m, min(min(a, b), min(c, d)));
  float high = max(m, max(max(a, b), max(c, d)));
  result = vec4(own, 1.0);
  if (high - low < max(0.03, 0.09 * high)) return;
  vec2 way = vec2((c + d) - (a + b), (a + c) - (b + d));
  way /= min(abs(way.x), abs(way.y)) + max((a + b + c + d) * 0.03, 0.004);
  way = clamp(way, -6.0, 6.0) * pixel;
  vec3 near = 0.5 * (textureLod(tPage, uv - way / 6.0, 0.0).rgb + textureLod(tPage, uv + way / 6.0, 0.0).rgb);
  vec3 wide = 0.5 * near + 0.25 * (textureLod(tPage, uv - way * 0.5, 0.0).rgb + textureLod(tPage, uv + way * 0.5, 0.0).rgb);
  float w = dot(wide, vec3(0.30, 0.59, 0.11));
  result = vec4(w < low || w > high ? near : wide, 1.0);
}
`;
