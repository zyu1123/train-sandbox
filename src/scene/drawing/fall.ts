import * as THREE from 'three';
import { type Beams, FAR } from './beams';
import { Pass } from './pass';
import { ROOFED, VAULT, roofs, roofsNear, uRoofAt, uRoofOf, uRoofs } from './roofs';

/**
 * Rain and snow as they come down. They are drawn on top of a finished picture,
 * which only has to say how far off everything in it is. As long as nothing
 * else moves, the same picture serves again and again: the weather alone costs
 * next to nothing.
 *
 * What falls is in four boxes, one within the other, that go along with the
 * camera. Each is three times as large as the last, with drops in proportion,
 * so that there are some of a good size whatever is looked at. A drop that
 * leaves its box on one side comes in again on the other.
 *
 * At night a lamp is seen by what falls through its light. There is one more box
 * for that in front of each of the nearest headlights, with small drops in it,
 * of which only those in the light are drawn, and a smaller one behind the tail
 * lamps, whose light goes round them and not far.
 */

/** How long the sides of the boxes are, in millimetres. */
const BOXES = [150, 450, 1350, 4050];
/** So many there are in a box when a lens takes in this part of it, which is what one sees of the table. */
const MOST = 30_000;
const [SNOW, RAIN] = [24_000, 20_000];
/** So many headlights have a box, which is as long as this, with so many drops in it. */
const [HEADS, AHEAD, LIT] = [4, 280, 7000];
/** And so many tail lamps. */
const [TAILS, BEHIND] = [6, 84];
/** There are as many of them in every cubic millimetre as before a headlight, or the red would look like a downpour of its own. */
const RED = Math.round(LIT * (BEHIND / AHEAD) ** 3);
/** How far drops are red, and how much more of that light they show than the track does. */
const [REDDER, SHOWN] = [84, 3.2];
const LAMPS = HEADS + TAILS;
/** Seconds until nothing falls in front of a train that has gone into a tunnel. */
const CLEARS = 0.25;
/** Half as wide as the largest flake there is, in pixels of the page. */
const LARGEST = 3.5;
const USUAL = Math.tan(THREE.MathUtils.degToRad(9)) ** 2;
/** How far they come in a second, as parts of their box. */
const SPEED = { snow: new THREE.Vector3(0.05, -0.13, 0.025), rain: new THREE.Vector3(0.12, -1.7, 0.06) };

const VERTEX = /* glsl */ `
precision highp float;
precision highp int;
uniform mat4 uSee;     // from the table to the camera
uniform mat4 uThrow;   // and from there to the picture
uniform vec3 uFrom;    // the middle of the boxes lies ahead of this
uniform vec3 uAhead;
uniform vec4 uCome[4]; // how far everything in each box has come, as parts of it, and how long that is
uniform vec3 uWay;     // which way it falls
uniform vec2 uCanvas;
uniform float uScreen; // pixels of the canvas to one of the page
uniform bool uSnows;
uniform float uTime;
uniform mat4 uHouse;   // into the vehicle that somebody sits in, where none of it falls
uniform vec3 uRoom;    // half as long as that is, and as wide, and how high
uniform int uHeads;    // how many headlights there are, and how many tail lamps, which come after ${HEADS} of the others
uniform int uTails;
uniform vec3 uLampAt[${LAMPS}];
uniform vec3 uLampWay[${LAMPS}];
uniform vec3 uLampHue[${LAMPS}];
uniform float uBright; // how bright all of them are at this hour
uniform vec3 uLampOut[${LAMPS}]; // away from the coach that one of them is on the side of, or nothing
uniform bool uInLight; // these are the boxes in front of them
uniform bool uIsTail;  // and those of tail lamps
in vec3 position;
out vec3 vLit;
out vec2 vAt;
out float vThick;

vec3 hash(uint n) {
  uvec3 x = uvec3(n * 1597334677u, n * 3812015801u + 77u, n * 2798796415u + 5u);
  x = (x ^ (x.yzx >> 15u)) * 1103515245u;
  x = (x ^ (x.zxy >> 13u)) * 12345671u;
  return vec3(x >> 8u) / 16777216.0;
}

/** What a lamp throws on a drop: as on everything else, see beams.ts. */
vec3 lit(vec3 at, int i) {
  vec3 to = at - uLampAt[i];
  float off = length(to);
  bool isHead = i < ${HEADS};
  if (off > (isHead ? ${FAR}.0 : ${REDDER}.0)) return vec3(0.0);
  float ahead = dot(to / max(off, 1e-3), uLampWay[i]);
  if (!isHead) {
    float less = 1.0 - off / ${REDDER}.0;
    // the coach is in the way of what would go to its other side
    less *= smoothstep(-1.0, -0.3, dot(to, uLampOut[i]));
    return uLampHue[i] * ${SHOWN} * smoothstep(0.4, 0.9, ahead) * less * less / (1.0 + off * off / 1200.0);
  }
  float fade = 1.0 - off / ${FAR}.0;
  return uLampHue[i] * smoothstep(0.94, 0.99, ahead) * fade * fade / (1.0 + off * off / 30000.0);
}

${ROOFED}
void main() {
  vec4 box = uCome[gl_InstanceID & 3];
  int lamp = !uInLight ? 0 : uIsTail ? ${HEADS} + gl_InstanceID % max(uTails, 1) : gl_InstanceID % max(uHeads, 1);
  float side = !uInLight ? box.w : uIsTail ? ${BEHIND}.0 : ${AHEAD}.0;
  float large = uInLight ? ${AHEAD}.0 : side; // for the size of a drop: it is the same before a train and behind it
  vec3 seed = hash(uint(gl_InstanceID) + 9u);
  vec3 middle = uInLight ? uLampAt[lamp] + uLampWay[lamp] * side * 0.5 : uFrom + uAhead * side * 0.5;
  vec3 at = middle + (fract(seed + box.xyz * (large / side) - middle / side) - 0.5) * side;
  if (uSnows) at += large * 0.012 * vec3(sin(uTime * (0.7 + seed.x) + 40.0 * seed.y), 0.0, cos(uTime * (0.6 + seed.y) + 40.0 * seed.x));
  float off = distance(at, uFrom);
  vThick = smoothstep(0.05, 0.16, off / side) * (1.0 - smoothstep(0.62, 0.98, off / side));
  vLit = vec3(0.0);
  if (uInLight) {
    vLit = lit(at, lamp);
    vThick = smoothstep(4.0, 14.0, off) * (1.0 - smoothstep(0.7, 1.0, distance(at, uLampAt[lamp]) / side));
    if (max(vLit.r, vLit.g) < 0.02) vThick = 0.0;
  } else {
    for (int i = 0; i < uHeads; i++) vLit += lit(at, i);
    for (int i = 0; i < uTails; i++) vLit += lit(at, ${HEADS} + i);
  }
  vLit *= uBright;
  vAt = position.xy;
  vec3 indoors = (uHouse * vec4(at, 1.0)).xyz;
  gl_Position = vec4(0.0, 0.0, 2.0, 1.0);
  if (vThick <= 0.0 || (uRoom.x > 0.0 && abs(indoors.x) < uRoom.x && abs(indoors.z) < uRoom.y && indoors.y < uRoom.z) || roofed(at, ${VAULT}.0)) return;
  vec4 seen = uSee * vec4(at, 1.0);
  if (seen.z > -0.5) return;
  vec4 head = uThrow * seen;
  float pixel = 2.0 * head.w / (uThrow[1][1] * uCanvas.y); // millimetres that one of the canvas covers there
  if (uSnows) {
    float size = large * (0.0011 + 0.0012 * seed.z);
    // one right before the lens would be a ball, and that as large as a house
    float drawn = clamp(size, (uInLight ? 1.3 : 0.9) * pixel, max(${LARGEST} * uScreen, 1.4) * pixel);
    vThick *= min(size / drawn, 1.0);
    gl_Position = uThrow * (seen + vec4(position.xy * drawn, 0.0, 0.0));
    return;
  }
  // a streak, from where the drop is to where it was a moment ago
  vec4 tail = uThrow * (uSee * vec4(at - uWay * large * (0.022 + 0.018 * seed.z), 1.0));
  if (tail.w < 0.5) return;
  vec2 along = (head.xy / head.w - tail.xy / tail.w) * uCanvas;
  vec2 across = vec2(-along.y, along.x) / max(length(along), 1e-3);
  vec4 end = position.y > 0.0 ? head : tail;
  float wide = clamp(large * 0.0007 / pixel, 0.7, 1.8);
  end.xy += across * position.x * wide * 2.0 / uCanvas * end.w;
  gl_Position = end;
}
`;

const FRAGMENT = /* glsl */ `
precision highp float;
precision highp sampler2D;
uniform sampler2D tDepth;
uniform vec2 uCanvas;
uniform vec3 uHue;
uniform float uMuch;
uniform bool uSnows;
uniform bool uInLight;
in vec3 vLit;
in vec2 vAt;
in float vThick;
out vec4 result;

void main() {
  if (gl_FragCoord.z > textureLod(tDepth, gl_FragCoord.xy / uCanvas, 0.0).x) discard;
  float part = uSnows ? 1.0 - smoothstep(0.35, 1.0, length(vAt)) : (1.0 - vAt.x * vAt.x) * (0.5 + 0.5 * vAt.y);
  float much = part * vThick * uMuch;
  result = uInLight ? vec4(min(vLit * much, 1.0), 0.0) : vec4((uHue + vLit) * much, much);
}
`;

/**
 * Rings on the water in the rain. They are drawn on the finished picture as
 * well, wherever what was written down says that there is water: see WET in
 * ink.ts. Each patch of it has a drop falling somewhere on it every so often,
 * and there are two sets of patches, or one would see how they lie. Seen from
 * far off the patches are larger, as the rings would be too small to be seen.
 */
const RINGS = /* glsl */ `
uniform sampler2D tChanges;
uniform sampler2D tDepth;
uniform vec2 uCanvas;
uniform vec2 uClip;   // the nearest and the furthest that the camera sees
uniform vec2 uSpan;   // half as much as it sees at a distance of one
uniform mat4 uTable;  // from the camera to the table
uniform float uTime;
uniform float uMuch;
uniform vec3 uHue;

vec3 hash(vec3 p) {
  p = fract(p * vec3(0.1031, 0.1030, 0.0973));
  p += dot(p, p.yxz + 33.33);
  return fract((p.xxy + p.yxx) * p.zyx);
}

/** How light and how dark it is at a place, for patches of this size. */
vec2 rings(vec2 at, float size, float pixel, float salt) {
  vec2 sum = vec2(0.0);
  vec2 own = floor(at / size);
  for (int i = 0; i < 9; i++) {
    vec2 cell = own + vec2(i % 3 - 1, i / 3 - 1);
    vec3 luck = hash(vec3(cell, salt));
    float t = uTime * (0.75 + 0.4 * luck.x) + luck.y * 7.0;
    vec3 where = hash(vec3(cell, salt + 1.0 + mod(floor(t), 97.0)));
    if (where.z > 0.45) continue; // not every time
    float age = fract(t);
    float off = length(at - (cell + 0.2 + 0.6 * where.xy) * size);
    float line = max(0.035 * size, 0.75 * pixel);
    float fade = (1.0 - age) * smoothstep(0.0, 0.08, age);
    // one ring, and a smaller one that follows it
    for (int k = 0; k < 2; k++) {
      float r = (age - 0.28 * float(k)) * 0.78 * size;
      if (r <= 0.0) continue;
      float beside = (off - r) / line;
      sum += fade * (k == 0 ? 1.0 : 0.6) * vec2(exp(-beside * beside), exp(-(beside + 1.7) * (beside + 1.7)));
    }
  }
  return sum;
}

void main() {
  vec2 uv = gl_FragCoord.xy / uCanvas;
  float wet = textureLod(tChanges, uv, 0.0).g * 255.0;
  if (abs(wet - 3.0) > 0.6) discard;
  float off = uClip.x * uClip.y / (uClip.y - textureLod(tDepth, uv, 0.0).x * (uClip.y - uClip.x));
  vec3 at = (uTable * vec4(vec3((uv * 2.0 - 1.0) * uSpan, -1.0) * off, 1.0)).xyz;
  float pixel = 2.0 * off * uSpan.y / uCanvas.y;
  // between two sizes there is some of either
  float step2 = log2(clamp(pixel * 11.0, 5.0, 14.0) / 5.0);
  float size = 5.0 * exp2(floor(step2));
  float larger = smoothstep(0.6, 1.0, fract(step2));
  vec2 sum = vec2(0.0);
  if (larger < 1.0) sum += (1.0 - larger) * (rings(at.xz, size, pixel, 3.0) + rings(at.xz + 0.5 * size, size, pixel, 51.0));
  if (larger > 0.0) sum += larger * (rings(at.xz, size * 2.0, pixel, 3.0) + rings(at.xz + size, size * 2.0, pixel, 51.0));
  sum = min(sum, 1.0) * uMuch * (1.0 - smoothstep(2.0, 4.0, pixel));
  result = vec4(uHue * sum.x, sum.x + 0.45 * sum.y * (1.0 - sum.x));
}
`;

/** Where somebody sits dry: see CameraRig. It is out of use while `half` is 0. */
export const shelter = { into: new THREE.Matrix4(), half: 0, wide: 0, high: 0 };

/** What the weather is like: how much of everything there is, from 0 to 1. Only rain and snow fall. */
export interface Falling {
  rain: number;
  snow: number;
  clouds: number;
  fog: number;
}

/** From when to when it changes its colour for the night, and what it has by day and then. */
const DUSK = [0.3, 0.8] as const;
const hue = (r: number, g: number, b: number): THREE.Color => new THREE.Color().setRGB(r, g, b, THREE.LinearSRGBColorSpace);
const HUES = { rain: [hue(0.86, 0.9, 0.95), hue(0.42, 0.5, 0.66)], snow: [hue(1, 1, 1), hue(0.5, 0.56, 0.7)] } as const;

const canvas = new THREE.Vector2();
const triples = (): THREE.Vector3[] => Array.from({ length: LAMPS }, () => new THREE.Vector3());

export class Fall {
  private readonly uniforms = {
    uSee: { value: new THREE.Matrix4() },
    uThrow: { value: new THREE.Matrix4() },
    uFrom: { value: new THREE.Vector3() },
    uAhead: { value: new THREE.Vector3() },
    uCome: { value: BOXES.map((side) => new THREE.Vector4(0, 0, 0, side)) },
    uWay: { value: new THREE.Vector3() },
    uCanvas: { value: new THREE.Vector2(1, 1) },
    uScreen: { value: 1 },
    uSnows: { value: false },
    uTime: { value: 0 },
    uHouse: { value: shelter.into },
    uRoom: { value: new THREE.Vector3() },
    tDepth: { value: null as THREE.Texture | null },
    uHue: { value: new THREE.Color() },
    uMuch: { value: 0 },
    uHeads: { value: 0 },
    uTails: { value: 0 },
    uIsTail: { value: false },
    uLampAt: { value: triples() },
    uLampWay: { value: triples() }, uLampOut: { value: triples() },
    uLampHue: { value: triples() },
    uBright: { value: 0 },
    uRoofs,
    uRoofAt,
    uRoofOf,
    uInLight: { value: false },
  };
  private readonly onWater = {
    tChanges: { value: null as THREE.Texture | null },
    tDepth: this.uniforms.tDepth,
    uCanvas: this.uniforms.uCanvas,
    uClip: { value: new THREE.Vector2(1, 2) },
    uSpan: { value: new THREE.Vector2(1, 1) },
    uTable: { value: new THREE.Matrix4() },
    uTime: this.uniforms.uTime,
    uMuch: { value: 0 },
    uHue: this.uniforms.uHue,
  };
  readonly rings = new Pass(RINGS, this.onWater);
  readonly mesh: THREE.Mesh<THREE.InstancedBufferGeometry, THREE.RawShaderMaterial>;
  private last = 0;
  /** How much of it is to be seen: none when one looks into a tunnel from beside it. */
  private seen = 1;
  private readonly come = { rain: new THREE.Vector3(), snow: new THREE.Vector3() };
  private readonly eye = new THREE.Camera();
  private part = 1;

  constructor() {
    const geometry = new THREE.InstancedBufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)).setIndex([0, 1, 2, 0, 2, 3]);
    const material = new THREE.RawShaderMaterial({
      glslVersion: THREE.GLSL3, vertexShader: VERTEX, fragmentShader: FRAGMENT, uniforms: this.uniforms, depthTest: false, depthWrite: false, side: THREE.DoubleSide,
      transparent: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
    });
    this.mesh = new THREE.Mesh(geometry, material);
    Object.assign(this.rings.mesh.material, { transparent: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor });
    this.mesh.frustumCulled = false;
  }

  /** Look at it through this camera from now on, with everything as far off as it says there, water where the other one says so, and in the light of these. */
  through(camera: THREE.PerspectiveCamera, depth: THREE.Texture, changes: THREE.Texture, { heads, tails }: Pick<Beams, 'heads' | 'tails'>): void {
    const { tChanges, uClip, uSpan, uTable } = this.onWater;
    tChanges.value = changes;
    uClip.value.set(camera.near, camera.far);
    const half = Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2) / camera.zoom;
    uSpan.value.set(half * camera.aspect, half);
    uTable.value.copy(camera.matrixWorld);
    const { uSee, uThrow, uFrom, uAhead, tDepth, uHeads, uTails, uLampAt, uLampWay, uLampHue, uLampOut } = this.uniforms;
    uHeads.value = Math.min(heads.length, HEADS);
    uTails.value = Math.min(tails.length, TAILS);
    const all: (readonly [Beams['tails'][number], number])[] = [...heads.slice(0, HEADS).map((lamp, i) => [lamp, i] as const), ...tails.slice(0, TAILS).map((lamp, i) => [lamp, HEADS + i] as const)];
    all.forEach(([{ at, way, hue, out }, i]) => {
      uLampAt.value[i].copy(at).applyMatrix4(camera.matrixWorld);
      uLampWay.value[i].copy(way).transformDirection(camera.matrixWorld);
      if (out) uLampOut.value[i].copy(out).transformDirection(camera.matrixWorld);
      else uLampOut.value[i].set(0, 0, 0);
      // that of a lantern is weak, but at night even that is enough to see a drop by
      uLampHue.value[i].copy(hue).multiplyScalar(Math.max(hue.x, hue.y, hue.z) ** -0.6);
    });
    uSee.value.copy(camera.matrixWorldInverse);
    uThrow.value.copy(camera.projectionMatrix);
    uFrom.value.setFromMatrixPosition(camera.matrixWorld);
    uAhead.value.setFromMatrixColumn(camera.matrixWorld, 2).negate();
    tDepth.value = depth;
    roofsNear(uFrom.value);
    // a wide lens takes in more of every box, and would show more than there should be
    this.part = Math.min((1.3 * USUAL) / (Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2) / camera.zoom) ** 2, 1);
  }

  /** Draw it over what is on the canvas, as it is at this time in seconds. */
  draw(gl: THREE.WebGLRenderer, { rain, snow }: Falling, { night, lamps }: { night: number; lamps: number }, now: number): void {
    // it gets its colour for the night little by little, as everything does
    const late = THREE.MathUtils.smoothstep(night, ...DUSK);
    const dt = Math.min(Math.max(now - this.last, 0), 0.25);
    this.last = now;
    this.seen = roofs.dry ? Math.max(this.seen - dt / CLEARS, 0) : Math.min(this.seen + dt / CLEARS, 1);
    const { uniforms: own, mesh } = this;
    own.uCanvas.value.copy(gl.getDrawingBufferSize(canvas));
    own.uScreen.value = gl.getPixelRatio();
    own.uTime.value = now % 10_000;
    own.uRoom.value.set(shelter.half, shelter.wide, shelter.high);
    const { autoClear } = gl;
    gl.autoClear = false;
    gl.setRenderTarget(null);
    for (const [kind, much] of [['rain', rain * this.seen], ['snow', snow * this.seen]] as const) {
      const come = this.come[kind].addScaledVector(SPEED[kind], dt);
      for (const axis of ['x', 'y', 'z'] as const) come[axis] -= Math.floor(come[axis]);
      if (much < 0.01) continue;
      const isSnow = kind === 'snow';
      for (const box of own.uCome.value) box.set(come.x, come.y, come.z, box.w);
      own.uWay.value.copy(SPEED[kind]).normalize();
      own.uSnows.value = isSnow;
      const [byDay, byNight] = HUES[kind];
      own.uHue.value.copy(byDay).lerp(byNight, late);
      own.uBright.value = lamps;
      if (!isSnow) {
        this.onWater.uMuch.value = THREE.MathUtils.lerp(0.55, 0.4, late) * much;
        this.rings.draw(gl, null);
      }
      own.uMuch.value = (isSnow ? 0.95 : THREE.MathUtils.lerp(0.42, 0.3, late)) * much;
      mesh.geometry.instanceCount = Math.round(Math.min(isSnow ? SNOW : RAIN, MOST) * this.part * much);
      mesh.material.uniformsNeedUpdate = true;
      gl.render(mesh, this.eye);
      own.uInLight.value = true;
      own.uMuch.value = (isSnow ? 2.6 : 1.8) * much;
      if (lamps > 0) for (const [isTail, count] of [[false, LIT * own.uHeads.value], [true, RED * own.uTails.value]] as const) {
        if (!count) continue;
        own.uIsTail.value = isTail;
        mesh.geometry.instanceCount = Math.round(count * much);
        mesh.material.uniformsNeedUpdate = true;
        gl.render(mesh, this.eye);
      }
      own.uInLight.value = false;
    }
    gl.autoClear = autoClear;
  }

  dispose(): void {
    this.rings.dispose();
    this.mesh.geometry.dispose();
    this.mesh.material.dispose();
  }
}

/** Milliseconds from one picture of what falls to the next, while nothing else moves. With any more it is seen to jerk. */
export const DRIPS = 16;
/** Draws the next of these, if anything falls. Set by whoever has the last picture, and called by the clockwork. */
export const weather = { drip: null as (() => void) | null };
