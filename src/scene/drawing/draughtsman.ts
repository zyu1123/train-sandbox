import * as THREE from 'three';
import { PRINT } from '../scenery/kit/sheet';
import { uPage, uRatio } from './ink';
import { Pass } from './pass';
import { oneOfEach } from './oneOfEach';
import { SETTLED, isNear } from './quality';
import { Shades } from './shades';
import { SHRINK } from './sheets';
import { BLOCK, SPREAD, SURVEY } from './survey';
import { View, Watched } from './view';

/**
 * The second step of a drawing: out of what every material wrote down about
 * itself (see ink.ts) come outlines, washes and paper.
 *
 * Pen lines are finer than the pixels of an ordinary screen, so step one is
 * done in finer pixels than the screen has. The screen's own pixels are then
 * drawn from several spots each, but only where there are lines.
 */

const DRAW = /* glsl */ `
uniform sampler2D tColour;  // and the strokes that belong to the surface
uniform sampler2D tSurface; // direction, light
uniform sampler2D tChanges; // how strongly a change of colour is drawn as a line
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

const vec3 INK = vec3(0.180, 0.140, 0.105);
const vec3 PAPER = vec3(0.905, 0.868, 0.768);
const vec3 SKY = vec3(0.810, 0.830, 0.780);

float luma(vec3 c) {
  return dot(c, vec3(0.30, 0.59, 0.11));
}

/** One over the distance. Unlike the distance itself, it changes evenly across a flat surface. */
float nearness(vec2 uv) {
  return (uClip.y - textureLod(tDepth, uv, 0.0).x * (uClip.y - uClip.x)) / (uClip.x * uClip.y);
}

/** Whatever lies well behind the subject is drawn faintly. */
float farness(float here) {
  return smoothstep(0.80, 5.00, (1.0 / here - uFocus) / uView);
}

/** How far the pen reaches, in CSS pixels. */
float reach(float here, float far) {
  return clamp(0.80 + 0.36 * uLens * here, 1.0, 2.5) * (1.0 - 0.4 * far);
}

/** The colour of the wash at a place, with the strokes that belong to the surface. */
vec3 washed(vec2 uv, float here, float far) {
  // past the edge of everything there is only the paper, with a breath of sky on it
  if (here * uClip.y < 1.001) return mix(PAPER, SKY, 0.62 * smoothstep(uSky, uSky + 0.45, uv.y));
  vec4 seen = textureLod(tColour, uv, 0.0);
  vec3 wash = seen.rgb;
  float light = textureLod(tSurface, uv, 0.0).a;
  wash = mix(vec3(luma(wash)), wash, 0.70);          // quiet pigments
  wash = mix(wash, vec3(1.0), 0.10);                 // thin enough for the paper to show
  wash *= mix(vec3(1.0), PAPER / 0.90, 0.75);
  wash *= mix(vec3(0.83, 0.80, 0.77), vec3(1.0), smoothstep(0.05, 0.36, light));
  return mix(mix(wash, PAPER, 0.62 * far), INK, 0.56 * seen.a * (1.0 - 0.8 * far));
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
    ink = max(ink, 0.80 * inside * textureLod(tChanges, uv, 0.0).r * smoothstep(0.12, 0.62, change / ways));
  }
  ink *= 1.0 - 0.70 * far;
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
  result = vec4(col, 1.0);
}
`;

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
  target.textures[2].format = THREE.RedFormat;
  return target;
}

/** Draws a scene in pen and wash. */
export class InkRenderer {
  private readonly written = notebook();
  private readonly found = new THREE.WebGLRenderTarget(1, 1, { depthBuffer: false, format: THREE.RGFormat });
  private readonly busy = new THREE.WebGLRenderTarget(1, 1, { depthBuffer: false });
  private readonly known = {
    tColour: { value: this.written.textures[0] },
    tSurface: { value: this.written.textures[1] },
    tChanges: { value: this.written.textures[2] },
    tDepth: { value: this.written.depthTexture },
    uClip: { value: new THREE.Vector2(1, 2) },
  };
  private readonly drawing = {
    ...this.known,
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
  };
  private readonly survey = new Pass(SURVEY, this.known);
  private readonly spread = new Pass(SPREAD, { tFound: { value: this.found.texture } });
  private readonly draw = new Pass(DRAW, this.drawing);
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
    const made = [scenery, shades, ...[this.survey, this.spread, this.draw, PRINT, ...Object.values(SHRINK)].map(({ mesh }) => mesh)].map((things) => gl.compileAsync(things, camera, scene));
    gl.setRenderTarget(null);
    await Promise.all(made);
    // Direct3D goes over them again when they are really used, and better now than later
    this.first = scenery;
  }

  /** Draw a page of so many CSS pixels: on the canvas or, if there is something else to draw on, all over that. */
  render(gl: THREE.WebGLRenderer, scene: THREE.Scene, camera: THREE.PerspectiveCamera, focus: number, page: Page, { fineness, speck }: Care, onto: THREE.WebGLRenderTarget | null = null): void {
    this.fit(page, fineness, onto ?? gl.getDrawingBufferSize(new THREE.Vector2()), !onto);

    this.known.uClip.value.set(camera.near, camera.far);
    uPage.value.set(page.width, page.height);
    const spread = 2 * Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2);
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
    const light = this.lookAt(scene, shaded);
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
    this.draw.draw(gl, onto);
    gl.setRenderTarget(null);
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
    for (const pass of [this.survey, this.spread, this.draw]) pass.dispose();
    this.shades.dispose();
  }
}
