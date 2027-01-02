import * as THREE from 'three';
import type { Light } from './beams';
import { type Always, brightnessOf, homeAt, shinesOf } from './ink';

/**
 * What the windows of all the houses throw on the ground, and on whatever
 * stands in front of them, when it is night. There are far too many of them to
 * go through for every pixel, as is done with the lamps of the trains. But
 * houses stay where they are. So it is all written down once on a map of the
 * table, seen from above, and only again when something has been built.
 */

/** Windows next to each other count as one light, and so does a lamp with all its sides: up to so many millimetres. */
const TOGETHER = 16;
/** Nothing is left of their light so far away from them, in millimetres, and what shines from higher up makes no difference on the ground. */
const REACH = 80;
const HIGH = 60;
/** How much there is of it for each square millimetre of a window. A lamp gives some of it however small it is, and no more than so much. */
const WINDOW = 2;
const [LAMP_LEAST, LAMP_EACH, LAMP_MOST] = [80, 3, 260];
/** A window that looks up to the sky further than this lights nothing on the ground. */
const UPWARDS = 0.6;
/** What a headlamp throws on the road, and how large the shine round one is, and round a tail lamp. */
const HEADLAMP = 520;
const [HEAD_SHINE, TAIL_SHINE] = [1, 0.9];
/** A red one is as much brighter as those of the trains are. */
const [HEAD_BRIGHT, TAIL_BRIGHT] = [1.2, 2.2];
/** What both tail lamps together throw on the road, and how far. The map knows one colour only, so this is a light like those of the trains. */
const [TAIL_THROWS, TAIL_REACH] = [2.4, 30];
const RED = '#ff2a18';
/** Millimetres to each pixel of the map, and the most pixels along a side. */
const [FINE, MOST] = [2.5, 2048];

/** One light of a model: where it is, which way it looks unless it is a lamp that shines all round, and how much there is of it. Windows belong to a group, and everything else is always lit. */
export interface Shining {
  at: readonly [x: number, y: number, z: number];
  way: readonly [x: number, z: number];
  amount: number;
  group: number | Always;
}

/** As much of a list of faces as it takes to find the windows in it. */
interface Painted {
  position: readonly number[];
  normal: readonly number[];
  paint: readonly number[];
  index: readonly number[];
  solids: readonly { begins: number; shown: { from: number } }[];
}

const isOfCar = (group: number | Always): boolean => group === 'head' || group === 'tail';

/** Everything that shines among these faces. */
export function shiningOf({ position, normal, paint, index, solids }: Painted): Shining[] {
  const found = new Map<string, { sum: [number, number, number]; area: number; way: [number, number]; group: number | Always }>();
  for (const [i, { begins, shown }] of solids.entries()) {
    // what only takes the place of something finer is there already
    if (shown.from > 0) continue;
    const ends = solids[i + 1]?.begins ?? index.length;
    for (let k = begins; k < ends; k += 3) {
      const [a, b, c] = [index[k], index[k + 1], index[k + 2]];
      const shines = shinesOf(paint[a * 4 + 3]);
      if (!shines) continue;
      const group = typeof shines === 'string' ? shines : shines.window;
      const [nx, ny, nz] = [normal[a * 3], normal[a * 3 + 1], normal[a * 3 + 2]];
      if (group !== 'lamp' && Math.abs(ny) > UPWARDS) continue;
      const middle = [0, 1, 2].map((e) => (position[a * 3 + e] + position[b * 3 + e] + position[c * 3 + e]) / 3);
      if (middle[1] > HIGH) continue;
      const side = (from: number, to: number): number[] => [0, 1, 2].map((e) => position[to * 3 + e] - position[from * 3 + e]);
      const [p, q] = [side(a, b), side(a, c)];
      // a wall that is only shone on gives back so much of it
      const part = group === 'inner' ? (paint[a * 4 + 3] >> 5) / 7 : 1;
      const area = part * Math.hypot(p[1] * q[2] - p[2] * q[1], p[2] * q[0] - p[0] * q[2], p[0] * q[1] - p[1] * q[0]) / 2;
      const flat = Math.hypot(nx, nz) || 1;
      const way: [number, number] = group === 'lamp' ? [0, 0] : [nx / flat, nz / flat];
      // the two lamps at either end of a vehicle are one on its left and one on its right
      const where = isOfCar(group) ? [Math.sign(middle[0]), Math.sign(middle[2])] : middle.map((part) => Math.round(part / TOGETHER));
      const key = [group, ...way.map((part) => Math.round(part * 4)), ...where].join();
      let one = found.get(key);
      if (!one) found.set(key, (one = { sum: [0, 0, 0], area: 0, way, group }));
      one.area += area;
      for (const e of [0, 1, 2]) one.sum[e] += middle[e] * area;
    }
  }
  return [...found.values()]
    .filter(({ area }) => area > 0)
    .map(({ sum, area, way, group }) => ({
      at: [sum[0] / area, sum[1] / area, sum[2] / area],
      way,
      amount: group === 'head' ? HEADLAMP : group === 'tail' ? 0 : group === 'lamp' ? Math.min(LAMP_LEAST + LAMP_EACH * area, LAMP_MOST) : WINDOW * area,
      group,
    }));
}

const known = new WeakMap<THREE.BufferGeometry, readonly Shining[]>();

/** Say what shines on a model, which nobody could tell once it is on the graphics card. */
export function lightsUp(geometry: THREE.BufferGeometry, lights: readonly Shining[]): void {
  if (lights.length) known.set(geometry, lights);
}

/** All the copies of a model that has lights on it, and how often their places have been written anew. */
export interface Lit {
  lights: readonly Shining[];
  /** Its lamps that are to be seen in the air, twelve numbers for each: see `shine` in scenery/kit/site.ts. */
  hazes?: readonly number[];
  copies: THREE.InstancedMesh;
}

/** The copies of a model, if it has any lights. */
export function litBy(geometry: THREE.BufferGeometry, copies: THREE.InstancedMesh): Lit | null {
  const lights = known.get(geometry);
  const hazes = geometry.userData.lamps as readonly number[] | undefined;
  return lights || hazes ? { lights: lights ?? [], hazes, copies } : null;
}

/** For the light in the air round every lamp: from where to where it is, how far from there it is seen, and how much there is of it. */
export const HAZE = 8;
/** What is left of the light of a lamp in the air, as a part of how far that reaches. */
const AIRY = 0.42;

export function hazesOn(lit: readonly Lit[]): number[] {
  const all: number[] = [];
  const [from, to] = [new THREE.Vector3(), new THREE.Vector3()];
  const matrix = new THREE.Matrix4();
  for (const { hazes, copies } of lit) {
    for (let i = 0; hazes && i < copies.count; i++) {
      copies.getMatrixAt(i, matrix);
      for (let k = 0; k < hazes.length; k += 12) {
        const [reach, isBeam, much] = [hazes[k + 3], hazes[k + 7] > 0, hazes[k + 11]];
        if (isBeam || !much) continue;
        from.fromArray(hazes, k).applyMatrix4(matrix);
        to.fromArray(hazes, k + 4).applyMatrix4(matrix);
        all.push(...from.toArray(), reach * AIRY * matrix.getMaxScaleOnAxis(), ...to.toArray(), much);
      }
    }
  }
  return all;
}

/** For each light on the table: where it is, how much there is of it, which way it looks, how high it is above the ground. */
const NUMBERS = 7;

/** All of them that are lit, one after the other. */
export function lightsOn(lit: readonly Lit[]): number[] {
  const all: number[] = [];
  const at = new THREE.Vector3();
  const matrix = new THREE.Matrix4();
  for (const { lights, copies } of lit) {
    for (let i = 0; i < copies.count; i++) {
      copies.getMatrixAt(i, matrix);
      const e = matrix.elements;
      const home = homeAt(e[12], e[14]);
      for (const { at: place, way: [x, z], amount, group } of lights) {
        const bright = typeof group === 'string' ? 1 : brightnessOf(group, home);
        if (!bright || !amount) continue;
        at.set(...place).applyMatrix4(matrix);
        const [wx, wz] = [e[0] * x + e[8] * z, e[2] * x + e[10] * z];
        const long = Math.hypot(wx, wz) || 1;
        // the light of a headlamp goes further ahead than to the sides, which a longer way says
        const narrow = group === 'head' ? 2 : 1;
        all.push(at.x, at.y, at.z, amount * bright, (narrow * wx) / long, (narrow * wz) / long, Math.max(place[1], 5));
      }
    }
  }
  return all;
}

/** The shine round the lamps of everything that stands on the roads, and the red light behind it. */
export function shineOn(lit: readonly Lit[]): Light[] {
  const all: Light[] = [];
  const matrix = new THREE.Matrix4();
  for (const { lights, copies } of lit) {
    const lamps = lights.filter(({ group }) => isOfCar(group));
    for (let i = 0; lamps.length && i < copies.count; i++) {
      copies.getMatrixAt(i, matrix);
      for (const { at, way: [x, z], group } of lamps) {
        const isHead = group === 'head';
        all.push({ at: new THREE.Vector3(...at).applyMatrix4(matrix), way: new THREE.Vector3(x, 0, z).transformDirection(matrix), hue: isHead ? '#ffe2b0' : RED, size: isHead ? HEAD_SHINE : TAIL_SHINE, strength: isHead ? HEAD_BRIGHT : TAIL_BRIGHT, mute: true });
      }
      const red = lamps.filter(({ group }) => group === 'tail');
      if (!red.length) continue;
      const middle = red.reduce((sum, { at }) => sum.add(new THREE.Vector3(...at)), new THREE.Vector3()).divideScalar(red.length);
      const [x, z] = red[0].way;
      all.push({ at: middle.applyMatrix4(matrix), way: new THREE.Vector3(x, -0.3, z).transformDirection(matrix), hue: RED, strength: TAIL_THROWS, reach: TAIL_REACH, unseen: true, spare: true, road: true });
    }
  }
  return all;
}

const VERTEX = /* glsl */ `
in vec3 position;
in vec4 light;  // where it is, and how much there is of it
in vec3 towards; // the way it looks, if it is a window, and how high above the ground it is
uniform vec4 uTown;
out vec2 vOff;
flat out vec4 vLight;
flat out vec3 vTowards;

void main() {
  vOff = position.xy * ${REACH}.0;
  vLight = light;
  vTowards = towards;
  gl_Position = vec4((light.xz + vOff - uTown.xy) * uTown.zw * 2.0 - 1.0, 0.0, 1.0);
}
`;

const FRAGMENT = /* glsl */ `
precision highp float;
in vec2 vOff;
flat in vec4 vLight;
flat in vec3 vTowards;
out vec4 result;

void main() {
  float beside = length(vOff);
  float off = sqrt(beside * beside + vTowards.z * vTowards.z + 9.0);
  float ahead = length(vTowards.xy);
  float window = step(0.5, ahead);
  vec2 way = vTowards.xy / max(ahead, 1.0);
  float seen = mix(vTowards.z, max(dot(vOff, way), 0.0), window) / off;
  if (ahead > 1.5) seen *= seen * seen;
  float edge = 1.0 - smoothstep(0.4, 1.0, beside / ${REACH}.0);
  float much = vLight.w * seen * edge / (off * off);
  result = much * vec4(1.0, way, vLight.y);
}
`;

/** The map of it. */
export class Town {
  /** For whoever reads the map: how much light there is, as much of it times the way it goes, and times the height that it comes from; and where the map begins and what part of it a millimetre is. */
  readonly uniforms = { tTown: { value: null as THREE.Texture | null }, uTown: { value: new THREE.Vector4(0, 0, 1, 1) } };
  private readonly map = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, depthBuffer: false });
  private readonly scene = new THREE.Scene();
  private readonly eye = new THREE.Camera();
  readonly mesh: THREE.Mesh<THREE.InstancedBufferGeometry, THREE.RawShaderMaterial>;
  /** What the lamps on the roads look like, for whoever draws the shine of lamps. */
  readonly roads = new THREE.Object3D();
  /** The light in the air round all lamps: see `hazesOn`. There is another list whenever anything has changed. */
  hazes: number[] = [];
  private lit: Lit[] = [];
  /** What is on the map: these things, each written anew so many times. */
  private drawn: (THREE.InstancedMesh | number)[] | null = null;

  constructor() {
    this.uniforms.tTown.value = this.map.texture;
    const material = new THREE.RawShaderMaterial({
      glslVersion: THREE.GLSL3,
      vertexShader: VERTEX,
      fragmentShader: FRAGMENT,
      uniforms: { uTown: this.uniforms.uTown },
      depthTest: false,
      depthWrite: false,
      transparent: true,
      blending: THREE.CustomBlending,
      blendSrc: THREE.OneFactor,
      blendDst: THREE.OneFactor,
    });
    this.mesh = new THREE.Mesh(Town.shapes([]), material);
    this.mesh.frustumCulled = false;
    this.scene.add(this.mesh);
  }

  private static shapes(lights: number[]): THREE.InstancedBufferGeometry {
    const shapes = new THREE.InstancedBufferGeometry();
    shapes.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3));
    shapes.setIndex([0, 1, 2, 0, 2, 3]);
    const list = new THREE.InstancedInterleavedBuffer(new Float32Array(lights.length ? lights : Array<number>(NUMBERS).fill(0)), NUMBERS);
    shapes.setAttribute('light', new THREE.InterleavedBufferAttribute(list, 4, 0));
    shapes.setAttribute('towards', new THREE.InterleavedBufferAttribute(list, 3, 4));
    shapes.instanceCount = lights.length / NUMBERS;
    return shapes;
  }

  clear(): void {
    this.lit = [];
  }

  /** Take something in, if it is a crowd with lights in it. */
  note({ userData }: THREE.Object3D): void {
    if (userData.lit) this.lit.push(...(userData.lit as Map<unknown, Lit>).values());
  }

  /** Have the map as things are now. */
  draw(gl: THREE.WebGLRenderer): void {
    const now = this.lit.flatMap(({ copies }) => [copies, copies.instanceMatrix.version]);
    if (this.drawn?.length === now.length && now.every((one, i) => one === this.drawn![i])) return;
    this.drawn = now;
    const lights = lightsOn(this.lit);
    this.roads.userData.lights = shineOn(this.lit);
    this.hazes = hazesOn(this.lit);
    let [left, top, right, bottom] = [Infinity, Infinity, -Infinity, -Infinity];
    for (let i = 0; i < lights.length; i += NUMBERS) {
      [left, right] = [Math.min(left, lights[i] - REACH), Math.max(right, lights[i] + REACH)];
      [top, bottom] = [Math.min(top, lights[i + 2] - REACH), Math.max(bottom, lights[i + 2] + REACH)];
    }
    if (!lights.length) [left, top, right, bottom] = [0, 0, 1, 1];
    const [wide, deep] = [right - left, bottom - top];
    const pixels = (long: number): number => Math.min(Math.max(Math.ceil(long / FINE), 1), MOST);
    this.map.setSize(pixels(wide), pixels(deep));
    this.uniforms.uTown.value.set(left, top, 1 / wide, 1 / deep);
    this.mesh.geometry.dispose();
    this.mesh.geometry = Town.shapes(lights);
    const [before, alpha] = [gl.getClearColor(new THREE.Color()), gl.getClearAlpha()];
    gl.setRenderTarget(this.map);
    gl.setClearColor(0x000000, 0);
    gl.clear();
    if (lights.length) gl.render(this.scene, this.eye);
    gl.setClearColor(before, alpha);
  }

  dispose(): void {
    this.drawn = null;
    this.map.dispose();
    this.mesh.geometry.dispose();
    this.mesh.material.dispose();
  }
}

/** What falls from the windows on a place on the table, for a shader that has the uniforms of a `Town`. */
export const TOWNLIGHT = /* glsl */ `
uniform sampler2D tTown;
uniform vec4 uTown;

vec3 townlight(vec3 at, vec3 facing) {
  vec2 spot = (at.xz - uTown.xy) * uTown.zw;
  if (any(lessThan(spot, vec2(0.0))) || any(greaterThan(spot, vec2(1.0)))) return vec3(0.0);
  vec4 there = textureLod(tTown, spot, 0.0);
  if (there.r < 0.0005) return vec3(0.0);
  vec2 way = there.gb / there.r;
  float caught = 0.75 * max(facing.y, 0.0) + max(-dot(facing.xz, way), 0.0) + 0.4 * (1.0 - min(length(way), 1.0));
  // it does not shine upwards on the roofs
  float above = at.y - there.a / there.r;
  float under = 1.0 - mix(smoothstep(0.0, 16.0, above), smoothstep(-6.0, 0.0, above), smoothstep(0.3, 0.7, facing.y));
  // and nothing of it gets past the edge of the table, down to the sheet that this stands on
  return vec3(1.0, 0.66, 0.34) * there.r * caught * under * smoothstep(-28.0, -22.0, at.y);
}
`;
