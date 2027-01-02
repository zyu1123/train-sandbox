import * as THREE from 'three';
import type { Lighting } from '../../app/taste';
import { PRINT } from '../scenery/kit/sheet';
import type { Weather } from '../../core/air';
import { AIR } from './air';
import { Beams, LAMPLIGHT } from './beams';
import { Fall, type Falling } from './fall';
import { uDark, uPage, uRatio, uSketch, uSnow } from './ink';
import { Lamplight } from './lamplight';
import { OPENNESS } from './openness';
import { OUTDOORS, SMOOTH, daylight, isDark, lookUp } from './outdoors';
import { Pass } from './pass';
import { oneOfEach } from './oneOfEach';
import { SETTLED, isNear } from './quality';
import { roofsNear } from './roofs';
import { Shades } from './shades';
import { SHRINK } from './sheets';
import { BLOCK, SPREAD, SURVEY } from './survey';
import { Town } from './town';
import { View, Watched } from './view';

/**
 * The second step of a drawing: out of what every material wrote down about
 * itself (see ink.ts) come outlines, washes and paper.
 *
 * Pen lines are finer than the pixels of an ordinary screen, so step one is
 * done in finer pixels than the screen has. The screen's own pixels are then
 * drawn from several spots each, but only where there are lines.
 *
 * The same notes will do for a picture as it would look outdoors: see
 * outdoors.ts. Rain and snow come down in front of either: see fall.ts.
 */

const DRAW = /* glsl */ `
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
uniform int uWides;   // directions in which outlines are looked for from each spot
uniform vec2 uWide[12];
uniform int uFines;   // and directions for the finer lines within an outline
uniform vec2 uFineWay[8];
uniform vec2 uClip;   // the camera's near and far planes
uniform float uFocus; // distance to what the camera is looking at
uniform float uView;  // height of the picture at that distance, in millimetres
uniform float uLens;  // CSS pixels taken up by one millimetre at a distance of one
uniform float uSky;   // where the sky begins, as a part of the height of the picture
uniform mat3 uAround; // which way every spot of the picture looks, in the world
uniform vec4 uLens3;  // how the picture widens with the distance, and where its middle is

uniform vec3 uDim;    // how much of each colour the hour leaves, and what it adds
uniform vec3 uVeil;
uniform vec3 uShade;  // what is left of it in the shade
uniform vec3 uLow;    // the sky above the horizon, and high up
uniform vec3 uHigh;
uniform float uOwn;   // how much of the sky is that, and not the one of a fine day
uniform vec4 uFog;    // what is in the air: its colour, and how soon everything vanishes in it
uniform float uLying; // and how much of that lies on the ground
uniform float uEye;   // how high above the table the camera is
uniform float uNight;
uniform vec2 uSpan;   // half of what the camera sees at a distance of one
uniform vec3 uUp;     // which way is up, as the camera sees it
uniform sampler2D tShine; // the light of lamps, and what is left of it in the air
uniform sampler2D tHalo;  // what glows, spread out

const vec3 INK = vec3(0.180, 0.140, 0.105);
const vec3 PAPER = vec3(0.905, 0.868, 0.768);
const vec3 SKY = vec3(0.810, 0.830, 0.780);

float luma(vec3 c) {
  return dot(c, vec3(0.30, 0.59, 0.11));
}

/** What the hour makes of a colour. */
vec3 atThisHour(vec3 c) {
  return c * uDim + uVeil;
}

/** Any number between nought and one for each of these places. */
float dice(vec2 at) {
  return fract(sin(dot(at, vec2(127.1, 311.7))) * 43758.5453);
}

/** The sky as the hour and the weather have it, and at night with a few stars and the moon. */
vec3 ownSky(vec2 uv) {
  vec3 way = normalize(uAround * vec3((uv * 2.0 - 1.0 + uLens3.zw) / uLens3.xy, -1.0));
  float up = clamp(way.y, 0.0, 1.0);
  vec3 sky = mix(uLow, uHigh, smoothstep(0.0, 0.48, up));
  float clear = uNight * (1.0 - smoothstep(0.02, 0.2, uFog.a)) * smoothstep(0.75, 1.0, uNight);
  if (clear <= 0.0) return sky;
  // stars keep their places in the sky: one to every cell of a net, and not in every one of them
  vec2 net = vec2(atan(way.z, way.x) * 26.0, asin(way.y) * 26.0);
  vec2 cell = floor(net);
  float chance = dice(cell);
  if (way.y > 0.02 && chance > 0.58) {
    vec2 at = fract(net) - 0.5 - 0.6 * (vec2(dice(cell + 7.0), dice(cell + 13.0)) - 0.5);
    at.x *= max(cos(asin(way.y)), 0.2);
    float large = mix(0.018, 0.052, pow(dice(cell + 3.0), 4.0));
    float far = length(at);
    float star = 1.0 - smoothstep(large * 0.6, large * 1.1, far);
    // the brightest of them have rays, as they are drawn
    star = max(star, step(0.94, dice(cell + 3.0)) * (1.0 - smoothstep(0.004, 0.016, min(abs(at.x), abs(at.y)))) * (1.0 - smoothstep(0.03, 0.15, far)));
    sky = mix(sky, vec3(0.98, 0.95, 0.82), star * smoothstep(0.02, 0.14, way.y) * clear * mix(0.55, 1.0, dice(cell + 5.0)));
  }
  const vec3 MOON = vec3(-0.420, 0.300, -0.857);
  vec3 off = way - MOON;
  float far = length(off);
  if (dot(way, MOON) > 0.0) {
    float disc = 1.0 - smoothstep(0.0315, 0.0330, far);
    // the shadow on it, and the pen round it
    float dark = 1.0 - smoothstep(0.0300, 0.0320, length(off - vec3(-0.016, 0.010, 0.0)));
    vec3 moon = mix(vec3(0.985, 0.945, 0.800), sky * 1.12, dark);
    sky += vec3(0.30, 0.28, 0.20) * clear * exp(-max(far - 0.03, 0.0) * 16.0) * (1.0 - disc);
    sky = mix(sky, moon, disc * clear);
  }
  return sky;
}

/** How small things are drawn here: nothing for a window that fills some pixels, 1 for one that is hardly one of them. */
float tiny(float here) {
  float speck = 2.0 / (here * uLens3.y * float(textureSize(tDepth, 0).y));
  return smoothstep(0.45, 1.6, speck);
}

/** How strongly a change of colour is drawn as a line here (x), and how much of a light there is (y). */
vec2 marks(vec2 uv) {
  return textureLod(tChanges, uv, 0.0).rg;
}

/** One over the distance. Unlike the distance itself, it changes evenly across a flat surface. */
float nearness(vec2 uv) {
  return (uClip.y - textureLod(tDepth, uv, 0.0).x * (uClip.y - uClip.x)) / (uClip.x * uClip.y);
}

${LAMPLIGHT}

/** Whatever lies well behind the subject is drawn faintly. */
float farness(float here) {
  return smoothstep(0.80, 5.00, (1.0 / here - uFocus) / uView);
}

/** How far the pen reaches, in CSS pixels. */
float reach(float here, float far) {
  return clamp(0.80 + 0.36 * uLens * here, 1.0, 2.5) * (1.0 - 0.4 * far);
}

/** How much of what is in the air there is before a place. */
float mistAt(vec2 uv, float here) {
  if (uFog.a + uLying == 0.0) return 0.0;
  float off = (1.0 / here - uFocus) / uView;
  float clear = exp(-uFog.a * pow(max(off + 1.0, 0.0), 1.5));
  if (uLying > 0.0) {
    float high = uEye + (uAround * vec3((uv * 2.0 - 1.0 + uLens3.zw) / uLens3.xy, -1.0)).y / here;
    clear *= 1.0 - 0.85 * uLying * exp(-max(high - 4.0, 0.0) / 34.0) * smoothstep(-1.1, 0.9, off);
  }
  return 1.0 - clear;
}

/** The colour of the wash at a place, with the strokes that belong to the surface. */
vec3 washed(vec2 uv, float here, float far) {
  // past the edge of everything there is only the paper, with a breath of sky on it
  if (here * uClip.y < 1.001) {
    vec3 sky = mix(PAPER, SKY, 0.62 * smoothstep(uSky, uSky + 0.45, uv.y));
    return uOwn > 0.0 ? mix(sky, ownSky(uv), uOwn) : sky;
  }
  vec4 seen = textureLod(tColour, uv, 0.0);
  vec3 wash = seen.rgb;
  vec4 surface = textureLod(tSurface, uv, 0.0);
  float light = surface.a;
  wash = mix(vec3(luma(wash)), wash, 0.70);          // quiet pigments
  wash = mix(wash, vec3(1.0), 0.10);                 // thin enough for the paper to show
  wash *= mix(vec3(1.0), PAPER / 0.90, 0.75);
  wash *= mix(uShade, vec3(1.0), smoothstep(0.05, 0.36, light));
  wash = mix(wash, PAPER, 0.62 * far);
  float mist = mistAt(uv, here);
  wash = mix(wash, uFog.rgb, mist);
  float lost = uOwn * smoothstep(1500.0, 12500.0, 1.0 / here); // the sheet turns into the sky somewhere out there
  // those of the trains and signals, and by night those of everything else too
  vec3 lamps = uBeams > 0 ? lamplight(uv, vec3((uv * 2.0 - 1.0) * uSpan, -1.0) / here, normalize(surface.xyz * 2.0 - 1.0)) : vec3(0.0);
  if (uNight > 0.0) {
    // where a lamp shines the colours come back, but they are never brighter than by day
    vec3 shone = 1.0 - exp(-1.8 * (textureLod(tShine, uv, 0.0).rgb + lamps));
    wash = mix(atThisHour(wash), wash * vec3(1.0, 0.96, 0.86), shone);
    wash = mix(wash, seen.rgb, marks(uv).y * (1.0 - 0.75 * mist));
  } else {
    wash = min(atThisHour(wash) + 0.13 * seen.rgb * lamps, 1.0);
    // a lamp in a train that is brighter than the day
    wash = mix(wash, seen.rgb, step(0.9, marks(uv).y) * 0.8);
  }
  wash = mix(wash, uLow, lost);
  return mix(wash, INK, 0.56 * seen.a * (1.0 - 0.8 * far) * (1.0 - mist) * (1.0 - lost));
}

/** What is drawn at one spot, which is the middle of a pixel of step one. */
vec3 drawn(vec2 at, int spot, bool edges, bool changes) {
  vec2 uv = at * uPixel;
  float here = nearness(uv);
  float far = farness(here);
  float pen = reach(here, far) * uRatio;
  // Depths are compared as far one way as the other, also where the page ends and
  // nothing is known of what lies beyond. Else the ground would get a line there.
  vec2 room = min(at, vec2(textureSize(tDepth, 0)) - at) - 0.5;
  float ink = 0.0;
  if (edges) {
    float behind = 0.0; // something nearer starts within reach of the pen
    for (int i = 0; i < uWides; i++) {
      // Depths are looked up in whole pixels. In between, a flat surface seen at a
      // slant would seem to have steps in it, and get lines it should not have.
      vec2 way = clamp(floor(uWide[spot * uWides + i] * pen + 0.5), -room, room) * uPixel;
      behind += smoothstep(0.003, 0.009, (nearness(uv + way) + nearness(uv - way)) / here - 2.0);
    }
    ink = smoothstep(0.08, 0.42, behind / float(uWides));
  }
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
    ink = max(ink, 0.80 * inside * marks(uv).x * smoothstep(0.12, 0.62, change / ways));
  }
  ink *= 1.0 - 0.70 * far;
  if (ink > 0.0) ink *= 1.0 - 0.88 * mistAt(uv, here);
  // the pen leaves a small light alone, or there would be nothing left of it
  if (uNight > 0.0 && ink > 0.0) ink *= 1.0 - 0.85 * marks(uv).y * tiny(here);
  ink *= smoothstep(0.6, 0.8, max(14000.0, 1.2 * uFocus) * here); // the sheet ends somewhere out there, and not with a line
  return mix(washed(uv, here, far), INK, 0.93 * ink);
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
  if (uNight > 0.0) {
    vec3 air = textureLod(tHalo, uv, 0.0).rgb * mix(0.85, 2.4, tiny(here)) + vec3(1.0, 0.86, 0.60) * textureLod(tShine, uv, 0.0).a;
    col = 1.0 - (1.0 - min(col, 1.0)) * (1.0 - min(air, 0.85));
  }
  if (uGlows > 0) col = 1.0 - (1.0 - min(col, 1.0)) * exp(-shine(uv, here));
  result = vec4(col, 1.0);
}
`;

/** A picture as it is. */
const COPY = /* glsl */ `
uniform sampler2D tPage;

void main() {
  result = texelFetch(tPage, ivec2(gl_FragCoord.xy), 0);
}
`;

/** Seconds that it takes for the weather to change. */
const CHANGES = 1.6;

/** Where in a pixel of the canvas the spots are, in quarters of it, from so many pixels of step one on along a side of it. */
const SPOTS = [
  { from: 1.75, at: [[-1, -1], [1, 1], [1, -1], [-1, 1]] },
  { from: 1.2, at: [[-1, -1], [1, 1]] },
];

/**
 * Shares out directions among the spots of a pixel, so that together they look
 * every way, and says how many each one gets. They stand for both ways along a
 * line, which makes half a turn enough.
 */
function shareOut(ways: THREE.Vector2[], spots: number, reach: number): number {
  const each = Math.min(Math.floor(ways.length / spots), 6);
  for (let i = 0; i < each * spots; i++) {
    const angle = (((i % each) + (Math.floor(i / each) + 0.6) / spots) * Math.PI) / each;
    ways[i].set(Math.cos(angle) * reach, Math.sin(angle) * reach);
  }
  return each;
}

/** How far the edge of a shadow is blurred, in pixels of the shadows: in the sun, and by the light of the moon. */
const [SHARP, SOFT] = [2, 4];

/** So many pixels wide and high. */
interface Page {
  width: number;
  height: number;
}

/** How closely to look at a scene. */
export interface Care {
  /** Pixels of step one to each CSS pixel, along a side. */
  fineness: number;
  /** What is no larger than so many pixels of step one makes no difference. */
  speck: number;
}

/** What step one is written down in. It takes more room than anything else there is, so there is nothing in it that nobody reads. */
function notebook(): THREE.WebGLRenderTarget {
  const target = new THREE.WebGLRenderTarget(1, 1, { count: 3, depthTexture: new THREE.DepthTexture(1, 1, THREE.FloatType) });
  target.textures[2].format = THREE.RGFormat;
  return target;
}

/** Draws a scene in pen and wash. */
export class InkRenderer {
  private readonly written = notebook();
  private readonly found = new THREE.WebGLRenderTarget(1, 1, { depthBuffer: false, format: THREE.RGFormat });
  private readonly busy = new THREE.WebGLRenderTarget(1, 1, { depthBuffer: false });
  private readonly open = new THREE.WebGLRenderTarget(1, 1, { depthBuffer: false, format: THREE.RedFormat });
  /** The finished picture, if its edges still have to be smoothed. */
  private readonly page = new THREE.WebGLRenderTarget(1, 1, { depthBuffer: false });
  /** It without what falls in front of it, for as long as anything does. */
  private still: THREE.WebGLRenderTarget | null = null;
  private fall: Fall | null = null;
  private readonly falling: Falling = { rain: 0, snow: 0, clouds: 0, fog: 0 };
  private readonly beams = new Beams();
  private readonly town = new Town();
  /** Whether it is drawn in washes on paper, or as it would look outdoors. */
  light: Lighting = 'studio';
  /** What the sky is like, as far as that is not in `AIR`. A change takes a moment: see `drift`. */
  weather: Weather = 'fair';
  private readonly known = {
    tColour: { value: this.written.textures[0] },
    tSurface: { value: this.written.textures[1] },
    tChanges: { value: this.written.textures[2] },
    tDepth: { value: this.written.depthTexture },
    uClip: { value: new THREE.Vector2(1, 2) },
    uSpan: { value: new THREE.Vector2(1, 1) },
  };
  private readonly lamplight = new Lamplight(this.known);
  private readonly drawing = {
    ...this.known,
    ...this.lamplight.given,
    ...this.beams.uniforms,
    uUp: { value: new THREE.Vector3(0, 1, 0) },
    tBusy: { value: this.busy.texture },
    uFine: { value: new THREE.Vector2(1, 1) },
    uPixel: { value: new THREE.Vector2(1, 1) },
    uRatio,
    uSpots: { value: 1 },
    uSpot: { value: Array.from({ length: 4 }, () => new THREE.Vector2()) },
    uWides: { value: 3 },
    uWide: { value: Array.from({ length: 12 }, () => new THREE.Vector2()) },
    uFines: { value: 2 },
    uFineWay: { value: Array.from({ length: 8 }, () => new THREE.Vector2()) },
    uFocus: { value: 1 },
    uView: { value: 1 },
    uLens: { value: 1 },
    uSky: { value: 0.55 },
    uAround: { value: new THREE.Matrix3() },
    uLens3: { value: new THREE.Vector4() },
    uDim: AIR.uDim,
    uVeil: AIR.uVeil,
    uShade: AIR.uShade,
    uLow: AIR.uLow,
    uHigh: AIR.uHigh,
    uOwn: AIR.uOwn,
    uFog: AIR.uFog,
    uLying: AIR.uLying,
    uEye: { value: 0 },
    uNight: AIR.uNight,
  };
  /** What a picture as it looks outdoors asks for besides. */
  private readonly outdoors = {
    ...this.drawing,
    ...this.town.uniforms,
    ...daylight,
    uWeather: { value: new THREE.Vector4() },
    uMoon: { value: new THREE.Vector3(0, 1, 0) },
    uLevel: { value: 1 },
    uTable: { value: new THREE.Matrix4() },
    tOpen: { value: this.open.texture },
  };
  private readonly survey = new Pass(SURVEY, this.known);
  private readonly spread = new Pass(SPREAD, { tFound: { value: this.found.texture } });
  private readonly draw = new Pass(DRAW, this.drawing);
  private readonly look = new Pass(OPENNESS, this.known);
  private readonly lit = new Pass(OUTDOORS, this.outdoors);
  private readonly smooth = new Pass(SMOOTH, { tPage: { value: this.page.texture } });
  private readonly copy = new Pass(COPY, { tPage: { value: null } });
  private readonly view = new View();
  private readonly shades = new Shades();
  /** How large the notebook should be, and since when. */
  private readonly wanted = { across: 1, up: 1, since: 0 };
  /** Is it of another size for the time being, because somebody pulls at the window? What is in it is stretched a little then, and there has to be one more picture when the page has settled. */
  isMakeshift = false;
  /** One of everything that there can be in a scene, until it has been drawn once. */
  private first: THREE.Group | null = null;
  /** How many things had to be drawn for the last picture, with its shadows, and how many triangles in them. */
  calls = 0;
  triangles = 0;
  /** So many of them will be there in the next picture as well, if all goes on like this. */
  lasting = 0;

  /**
   * Have all the shaders made that a picture of this scene can ever need, at
   * the same time and beside everything else, and say when they are there.
   * Without this the page would stand still for each of them when it is first
   * needed, on Windows for a second or more.
   */
  async prepare(gl: THREE.WebGLRenderer, scene: THREE.Scene, camera: THREE.Camera): Promise<void> {
    const { scenery, shades } = oneOfEach();
    // they depend on what sort of picture they are for
    gl.setRenderTarget(this.written);
    const made = [scenery, shades, ...this.lamplight.parts, ...[this.survey, this.spread, this.draw, this.look, this.lit, this.smooth, PRINT, ...Object.values(SHRINK), this.town].map(({ mesh }) => mesh)].map((things) => gl.compileAsync(things, camera, scene));
    gl.setRenderTarget(null);
    await Promise.all(made);
    // Direct3D goes over them again when they are really used, and better now than later
    this.first = scenery;
  }

  /** Draw a page of so many CSS pixels: on the canvas or, if there is something else to draw on, all over that. */
  render(gl: THREE.WebGLRenderer, scene: THREE.Scene, camera: THREE.PerspectiveCamera, focus: number, page: Page, { fineness, speck }: Care, onto: THREE.WebGLRenderTarget | null = null): void {
    const canvas = onto ?? gl.getDrawingBufferSize(new THREE.Vector2());
    this.fit(page, fineness, canvas, !onto);

    this.known.uClip.value.set(camera.near, camera.far);
    uPage.value.set(page.width, page.height);
    const isReal = this.light === 'real';
    const isNight = isDark();
    uSketch.value = !isReal;
    uDark.value = isNight;
    uSnow.value = AIR.uSeason.value.w;
    if (this.isFalling || uSnow.value) roofsNear(camera.getWorldPosition(new THREE.Vector3()));
    const spread = (2 * Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2)) / camera.zoom;
    this.known.uSpan.value.set((spread / 2) * camera.aspect, spread / 2);
    this.drawing.uFocus.value = focus;
    this.drawing.uView.value = spread * focus;
    this.drawing.uLens.value = page.height / spread;
    // it starts at the horizon, or there would be an edge where the sheet ends
    const down = -camera.getWorldDirection(new THREE.Vector3()).y;
    this.drawing.uSky.value = Math.max(0.5 + Math.tan(Math.asin(down)) / spread, 0.55);

    if (this.first) scene.add(this.first);
    scene.updateMatrixWorld();
    camera.updateMatrixWorld();
    // everything is where it belongs, for all that is drawn from here on
    scene.matrixWorldAutoUpdate = false;
    this.view.through(camera, this.written.height, speck);
    const shaded: THREE.Mesh[] = [];
    this.beams.clear();
    this.town.clear();
    const light = this.lookAt(scene, shaded);
    if (isReal) {
      lookUp();
      const { outdoors, falling } = this;
      outdoors.uWeather.value.set(falling.rain, falling.snow, falling.clouds, falling.fog);
      outdoors.uTable.value.copy(camera.matrixWorld);
      if (isNight) {
        this.town.draw(gl);
        this.beams.note(this.town.roads);
      }
      if (light) {
        const way = light.position.clone().sub(light.target.position).normalize();
        outdoors.uLevel.value = way.y;
        outdoors.uMoon.value.copy(way).transformDirection(camera.matrixWorldInverse);
      }
    }
    this.beams.through(camera, page.height / spread);
    this.drawing.uUp.value.set(0, 1, 0).transformDirection(camera.matrixWorldInverse);
    if (light) light.shadow.radius = isReal && (AIR.uNight.value > 0.9 || this.isFalling || this.falling.clouds) ? SOFT : SHARP;
    // three.js has a way of its own to draw shadows, which is to draw all of them every time
    gl.shadowMap.autoUpdate = gl.shadowMap.needsUpdate = false;
    if (light) this.shades.draw(gl, scene, light, shaded);
    gl.setRenderTarget(this.written);
    gl.render(scene, camera);
    this.calls = gl.info.render.calls + this.shades.calls;
    this.triangles = gl.info.render.triangles + this.shades.triangles;
    this.lasting = this.triangles - this.shades.passing;
    scene.matrixWorldAutoUpdate = true;
    if (this.first) scene.remove(this.first);
    this.first = null;
    this.survey.draw(gl, this.found);
    this.spread.draw(gl, this.busy);
    this.drawing.uAround.value.setFromMatrix4(camera.matrixWorld);
    this.drawing.uEye.value = camera.matrixWorld.elements[13];
    const { elements: e } = camera.projectionMatrix;
    this.drawing.uLens3.value.set(e[0], e[5], e[8], e[9]);
    if (AIR.uNight.value && !isReal) this.lamplight.draw(gl, camera, this.view);
    else this.lamplight.rest();
    if (isReal) this.look.draw(gl, this.open);
    // what falls comes on top of a picture that is kept: see `drip`
    const falls = !onto && this.isFalling;
    if (falls) (this.still ??= new THREE.WebGLRenderTarget(1, 1, { depthBuffer: false })).setSize(canvas.width, canvas.height);
    const last = falls ? this.still : onto;
    // where several spots are looked at for each pixel, the edges are smooth already
    if (isReal && this.drawing.uSpots.value === 1) {
      this.page.setSize(canvas.width, canvas.height);
      this.lit.draw(gl, this.page);
      this.smooth.draw(gl, last);
    } else (isReal ? this.lit : this.draw).draw(gl, last);
    if (falls) {
      (this.fall ??= new Fall()).through(camera, this.written.depthTexture!, this.written.textures[2], isNight ? this.beams.heads : []);
      this.drip(gl);
    }
    gl.setRenderTarget(null);
  }

  get isFalling(): boolean {
    return this.falling.rain + this.falling.snow > 0;
  }

  /** Have the weather come closer to what it is to be. Returns whether it is still on its way. */
  drift(dt: number): boolean {
    const { falling, weather } = this;
    let isOnItsWay = false;
    for (const kind of ['rain', 'snow', 'clouds', 'fog'] as const) {
      const wanted = weather === kind || (kind === 'clouds' && (weather === 'cloudy' || weather === 'fog')) ? 1 : 0;
      if (falling[kind] === wanted) continue;
      const step = dt / CHANGES;
      falling[kind] = wanted ? Math.min(falling[kind] + step, 1) : Math.max(falling[kind] - step, 0);
      isOnItsWay = true;
    }
    if (!isOnItsWay && !this.isFalling && this.still) {
      this.still.dispose();
      this.fall?.dispose();
      this.still = this.fall = null;
    }
    return isOnItsWay;
  }

  /** The last picture once more, with what has come down since. That is hardly any work. */
  drip(gl: THREE.WebGLRenderer): void {
    if (!this.still || !this.fall || !this.isFalling) return;
    this.copy.mesh.material.uniforms.tPage.value = this.still.texture;
    this.copy.draw(gl, null);
    this.fall.draw(gl, this.falling, AIR.uNight.value > 0.6, performance.now() / 1000);
  }

  /** The pixels that are worked out for a picture. */
  get size(): Page {
    const { width, height } = this.written;
    return { width, height };
  }

  /** Tell everything that is to be seen from where it is, and gather what throws a shadow. Returns the light. */
  private lookAt(thing: THREE.Object3D, shaded: THREE.Mesh[]): THREE.DirectionalLight | null {
    if (!thing.visible) return null;
    if (thing instanceof Watched) thing.look(this.view);
    let light = thing instanceof THREE.DirectionalLight ? thing : null;
    if (thing.castShadow && thing instanceof THREE.Mesh) shaded.push(thing);
    this.beams.note(thing);
    this.town.note(thing);
    for (const part of thing.children) light = this.lookAt(part, shaded) ?? light;
    return light;
  }

  /** Make everything as large as it has to be for this page, at once or, if it `mayWait`, when the page has settled. */
  private fit(page: Page, fineness: number, { width, height }: Page, mayWait: boolean): void {
    const { written, drawing, wanted } = this;
    const screen = width / page.width;
    const ratio = Math.max(fineness, screen);
    const [across, up] = [Math.round(page.width * ratio), Math.round(page.height * ratio)];
    const now = performance.now();
    if (wanted.across !== across || wanted.up !== up) Object.assign(wanted, { across, up, since: now });
    const fits = written.width === across && written.height === up;
    this.isMakeshift = mayWait && !fits && now - wanted.since < SETTLED && isNear(written.width, across) && isNear(written.height, up);
    uRatio.value = this.isMakeshift ? written.width / page.width : ratio;
    const [fineX, fineY] = this.isMakeshift ? [written.width / width, written.height / height] : [across / width, up / height];
    if ((fits || this.isMakeshift) && drawing.uFine.value.x === fineX && drawing.uFine.value.y === fineY) return;
    if (!fits && !this.isMakeshift) {
      written.setSize(across, up);
      this.found.setSize(Math.ceil(across / BLOCK), Math.ceil(up / BLOCK));
      this.busy.setSize(Math.ceil(across / BLOCK), Math.ceil(up / BLOCK));
      this.open.setSize(Math.ceil(across / 2), Math.ceil(up / 2));
    }
    drawing.uFine.value.set(fineX, fineY);
    drawing.uPixel.value.set(1 / written.width, 1 / written.height);

    const places = SPOTS.find(({ from }) => ratio / screen >= from)?.at ?? [[0, 0]];
    places.forEach(([x, y], i) => drawing.uSpot.value[i].set(x / 4, y / 4));
    drawing.uSpots.value = places.length;
    drawing.uWides.value = shareOut(drawing.uWide.value, places.length, 1);
    drawing.uFines.value = shareOut(drawing.uFineWay.value, places.length, 0.4);
  }

  /** Give back all that it takes to draw. Should there be anything more to draw after that, it is there again. */
  dispose(): void {
    this.written.dispose();
    this.written.depthTexture?.dispose();
    this.found.dispose();
    this.busy.dispose();
    this.open.dispose();
    this.page.dispose();
    this.still?.dispose();
    this.fall?.dispose();
    this.still = this.fall = null;
    this.lamplight.dispose();
    this.beams.dispose();
    this.town.dispose();
    for (const pass of [this.survey, this.spread, this.draw, this.look, this.lit, this.smooth, this.copy]) pass.dispose();
    this.shades.dispose();
  }
}
