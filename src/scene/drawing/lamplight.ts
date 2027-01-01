import * as THREE from 'three';
import { AIR } from './air';
import { Pass } from './pass';
import type { View } from './view';

/**
 * What lamps do once it is dark. Every lamp lights what is round it, or what is
 * in its beam, and leaves some of its light in the air; and whatever glows, such
 * as a window with somebody at home, has a halo. None of it needs to be sharp,
 * so it is worked out on much smaller pages than the drawing. By day there is
 * nothing of all this, not even the pages.
 */

/** A lamp or a row of them, in twelve numbers: from where, and how far it reaches; to where, and the cosine of half the angle of a beam, or less than nothing if it shines all round; its colour, and how much of it is seen in the air. */
export const LAMP = 12;

/** Takes in the lamps of a model that stands where the matrix has it, which begins at this place in its list. */
export type Put = (lamps: ArrayLike<number>, at: ArrayLike<number>, from?: number) => void;

/** All that may have lamps. Each of them tells where its lamps are now. */
export const lamplight = new Set<(put: Put) => void>();

/** Pixels of the drawing to one of those that the light of lamps is worked out in, along a side, and to one of the halos. */
const [COARSE, SOFT] = [4, 8];

const RAYS = /* glsl */ `
uniform sampler2D tDepth;
uniform vec2 uClip;
uniform vec4 uLens; // how the picture widens with the distance, and where its middle is

/** One over the distance. */
float nearness(vec2 uv) {
  return (uClip.y - textureLod(tDepth, uv, 0.0).x * (uClip.y - uClip.x)) / (uClip.x * uClip.y);
}

/** As far as this one has to go to be one millimetre further off. */
vec3 rayAt(vec2 uv) {
  return vec3((uv * 2.0 - 1.0 + uLens.zw) / uLens.xy, -1.0);
}
`;

const VERTEX = /* glsl */ `
in vec2 corner;
in vec4 from;
in vec4 to;
in vec4 hue;
uniform mat4 uSeen;
uniform mat4 uThrough;
flat out vec4 vFrom;
flat out vec4 vTo;
flat out vec4 vHue;
flat out vec4 vRound; // a ball round all that it lights

void main() {
  vec3 a = (uSeen * vec4(from.xyz, 1.0)).xyz;
  vec3 b = (uSeen * vec4(to.xyz, 1.0)).xyz;
  vFrom = vec4(a, from.w);
  vTo = vec4(b, to.w);
  vHue = hue;
  vec3 middle = 0.5 * (a + b);
  float row = distance(a, b);
  float r = to.w > 0.0 ? row * max(0.5, sqrt(1.25 - to.w)) : 0.5 * row + from.w;
  vRound = vec4(middle, r);
  float far = length(middle);
  if (far < r * 1.05) {
    // somebody stands in the middle of it
    gl_Position = vec4(corner, 0.0, 1.0);
    return;
  }
  vec3 w = middle / far;
  vec3 u = normalize(cross(w, abs(w.y) < 0.9 ? vec3(0.0, 1.0, 0.0) : vec3(1.0, 0.0, 0.0)));
  vec3 v = cross(u, w);
  gl_Position = uThrough * vec4(middle + (u * corner.x + v * corner.y) * r * far / sqrt(far * far - r * r), 1.0);
  gl_Position.z = 0.0;
}
`;

const FRAGMENT = /* glsl */ `
precision highp float;
precision highp sampler2D;
${RAYS}
uniform sampler2D tSurface;
uniform vec2 uPixel;
uniform float uThick; // how much there is in the air for the light to be seen on
flat in vec4 vFrom;
flat in vec4 vTo;
flat in vec4 vHue;
flat in vec4 vRound;
out vec4 result;

float falls(float x) {
  float rest = max(1.0 - x * x, 0.0);
  return rest * rest / (1.0 + 2.5 * x * x);
}

/** How much of a beam there is so far along it, and so far from its middle. Near the lamp there is a little light all round that. */
float beam(vec3 way, float far, vec3 axis) {
  float off = dot(way, axis);
  float x = clamp(1.0 - far / vFrom.w, 0.0, 1.0);
  float near = clamp(1.0 - 2.6 * far / vFrom.w, 0.0, 1.0);
  return smoothstep(vTo.w, mix(vTo.w, 1.0, 0.7), off) * x * (2.0 - x) + 0.42 * smoothstep(0.7, 1.0, off) * near * (2.0 - near);
}

void main() {
  vec2 uv = gl_FragCoord.xy * uPixel;
  float here = nearness(uv);
  vec3 ray = rayAt(uv);
  vec3 at = ray / here;
  vec3 row = vTo.xyz - vFrom.xyz;
  float light = 0.0;
  float air = 0.0;
  bool isBeam = vTo.w > 0.0;
  vec3 axis = isBeam ? normalize(row) : vec3(0.0);
  if (here * uClip.y > 1.001) {
    vec3 facing = textureLod(tSurface, uv, 0.0).xyz * 2.0 - 1.0;
    if (isBeam) {
      vec3 way = at - vFrom.xyz;
      float far = length(way);
      way /= far;
      // a wall that stands across it would dazzle
      float square = -dot(facing, way);
      light = beam(way, far, axis) * smoothstep(0.0, 0.35, square) * mix(1.0, 0.36, smoothstep(0.15, 0.7, square));
    } else {
      float t = clamp(dot(at - vFrom.xyz, row) / max(dot(row, row), 1e-4), 0.0, 1.0);
      vec3 way = vFrom.xyz + row * t - at;
      float far = length(way);
      light = falls(far / vFrom.w) * smoothstep(-0.15, 0.75, dot(facing, way) / far);
    }
  }
  if (vHue.a > 0.0) {
    float whole = length(ray);
    vec3 way = ray / whole;
    float end = whole / here;
    if (isBeam) {
      // where this look goes into the cone and out of it again
      vec3 o = -vFrom.xyz;
      float da = dot(way, axis);
      float oa = dot(o, axis);
      float c2 = vTo.w * vTo.w;
      float a = da * da - c2;
      float b = da * oa - c2 * dot(way, o);
      float d = b * b - a * (oa * oa - c2 * dot(o, o));
      if (d > 0.0 && abs(a) > 1e-6) {
        float root = sqrt(d);
        float r1 = (-b - root) / a;
        float r2 = (-b + root) / a;
        float start = min(r1, r2);
        float stop = max(r1, r2);
        if (a > 0.0) {
          start = da > 0.0 ? stop : -1e5;
          stop = da > 0.0 ? 1e5 : min(r1, r2);
        } else if (oa + 0.5 * (start + stop) * da < 0.0) {
          stop = start;
        }
        float middle = dot(vFrom.xyz, way);
        float miss = max(distance(vFrom.xyz, way * middle), 0.6);
        start = max(start, max(0.0, middle - vFrom.w));
        stop = min(stop, min(end, middle + vFrom.w));
        if (stop > start) {
          // more looks where the lamp is near
          float from = atan((start - middle) / miss);
          float turn = (atan((stop - middle) / miss) - from) / 8.0;
          for (int i = 0; i < 8; i++) {
            float t = miss * tan(from + (float(i) + 0.5) * turn);
            vec3 on = way * (middle + t) - vFrom.xyz;
            float far = length(on);
            float x = max(1.0 - far / vFrom.w, 0.0);
            air += smoothstep(vTo.w, mix(vTo.w, 1.0, 0.6), dot(on / far, axis)) * x * x * (far + 2.5);
          }
          air *= 0.075 * turn / miss;
        }
      }
    } else {
      float t = 0.5;
      float along = 0.0;
      for (int i = 0; i < 2; i++) {
        along = clamp(dot(vFrom.xyz + row * t, way), 0.0, end);
        t = clamp(dot(way * along - vFrom.xyz, row) / max(dot(row, row), 1e-4), 0.0, 1.0);
      }
      float miss = distance(vFrom.xyz + row * t, way * along) / (0.42 * vFrom.w);
      air = pow(max(1.0 - miss, 0.0), 3.0);
    }
  }
  result = vec4(vHue.rgb * light, air * vHue.a * uThick);
}
`;

/** What glows, one look for each spot of a much smaller page. */
const GATHER = /* glsl */ `
uniform sampler2D tColour;
uniform sampler2D tChanges;

void main() {
  ivec2 corner = ivec2(gl_FragCoord.xy) * ${SOFT};
  vec3 sum = vec3(0.0);
  for (int i = 0; i < 16; i++) {
    ivec2 at = corner + ivec2(i & 3, i >> 2) * 2 + ivec2((i >> 2) & 1, i & 1);
    float glow = floor(texelFetch(tChanges, at, 0).r * 15.9375 + 0.001) / 15.0;
    if (glow > 0.4) sum += texelFetch(tColour, at, 0).rgb * glow;
  }
  result = vec4(sum / 16.0, 1.0);
}
`;

/** Spread out one way. */
const BLUR = /* glsl */ `
uniform sampler2D tGlow;
uniform vec2 uWay;

void main() {
  vec2 pixel = 1.0 / vec2(textureSize(tGlow, 0));
  vec2 uv = gl_FragCoord.xy * pixel;
  vec3 sum = textureLod(tGlow, uv, 0.0).rgb * 0.16;
  for (int i = 1; i < 6; i++) {
    float x = float(i) * 2.0 - 0.5;
    float share = 0.150 * exp(-x * x / 34.0);
    sum += share * (textureLod(tGlow, uv + uWay * x * pixel, 0.0).rgb + textureLod(tGlow, uv - uWay * x * pixel, 0.0).rgb);
  }
  result = vec4(sum, 1.0);
}
`;

const page = (): THREE.WebGLRenderTarget => new THREE.WebGLRenderTarget(1, 1, { depthBuffer: false });

/** What step one of a drawing has written down about it: see draughtsman.ts. */
type Known = Record<'tColour' | 'tSurface' | 'tChanges' | 'tDepth' | 'uClip', THREE.IUniform>;

const EYE = new THREE.Camera();
const spot = new THREE.Vector3();
const whole = new THREE.Matrix4();

/** Works out what all the lamps do to a picture. */
export class Lamplight {
  /** The light that falls on things, and what is left of it in the air. */
  private readonly shine = page();
  private readonly glow = page();
  private readonly halo = page();
  readonly given = { tShine: { value: this.shine.texture }, tHalo: { value: this.halo.texture } };
  private numbers = new Float32Array(64 * LAMP);
  private count = 0;
  private readonly shape = new THREE.InstancedBufferGeometry();
  private readonly lens = { uLens: { value: new THREE.Vector4() }, uSeen: { value: new THREE.Matrix4() }, uThrough: { value: new THREE.Matrix4() }, uPixel: { value: new THREE.Vector2() } };
  private readonly lamps: THREE.Mesh<THREE.InstancedBufferGeometry, THREE.RawShaderMaterial>;
  private readonly gather: Pass;
  private readonly across: Pass;
  private readonly up: Pass;

  constructor(private readonly known: Known) {
    const { shape } = this;
    shape.setAttribute('corner', new THREE.Float32BufferAttribute([-1, -1, 1, -1, 1, 1, -1, 1], 2));
    shape.setIndex([0, 1, 2, 0, 2, 3]);
    this.makeRoom();
    const material = new THREE.RawShaderMaterial({
      glslVersion: THREE.GLSL3,
      vertexShader: `precision highp float;\n${VERTEX}`,
      fragmentShader: FRAGMENT,
      uniforms: { ...known, ...this.lens, uThick: AIR.uThick },
      depthTest: false,
      depthWrite: false,
      side: THREE.DoubleSide,
      transparent: true,
      blending: THREE.CustomBlending,
      blendSrc: THREE.OneFactor,
      blendDst: THREE.OneFactor,
      blendSrcAlpha: THREE.OneFactor,
      blendDstAlpha: THREE.OneFactor,
    });
    this.lamps = new THREE.Mesh(shape, material);
    this.lamps.frustumCulled = false;
    this.gather = new Pass(GATHER, known);
    this.across = new Pass(BLUR, { tGlow: { value: this.halo.texture }, uWay: { value: new THREE.Vector2(1, 0) } });
    this.up = new Pass(BLUR, { tGlow: { value: this.glow.texture }, uWay: { value: new THREE.Vector2(0, 1) } });
  }

  /** What has to be compiled before the first night. */
  get parts(): THREE.Object3D[] {
    return [this.lamps, this.gather.mesh, this.up.mesh];
  }

  private makeRoom(): void {
    const list = new THREE.InstancedInterleavedBuffer(this.numbers, LAMP);
    list.setUsage(THREE.DynamicDrawUsage);
    ['from', 'to', 'hue'].forEach((name, i) => this.shape.setAttribute(name, new THREE.InterleavedBufferAttribute(list, 4, i * 4)));
  }

  /** Ask everybody where their lamps are, and keep those that light anything in the picture. */
  private collect(view: View): void {
    this.count = 0;
    const put: Put = (lamps, at, from = 0) => {
      whole.fromArray(at, from);
      const size = whole.getMaxScaleOnAxis();
      for (let i = 0; i < lamps.length; i += LAMP) {
        spot.set(lamps[i], lamps[i + 1], lamps[i + 2]).applyMatrix4(whole);
        const { x, y, z } = spot;
        spot.set(lamps[i + 4], lamps[i + 5], lamps[i + 6]).applyMatrix4(whole);
        const reach = lamps[i + 3] * size;
        const half = Math.hypot(spot.x - x, spot.y - y, spot.z - z) / 2;
        if (view.speckAt((x + spot.x) / 2, (y + spot.y) / 2, (z + spot.z) / 2, half + (lamps[i + 7] > 0 ? half * 0.3 : reach)) < 0) continue;
        if ((this.count + 1) * LAMP > this.numbers.length) {
          const more = new Float32Array(this.numbers.length * 2);
          more.set(this.numbers);
          this.numbers = more;
          this.shape.dispose();
          this.makeRoom();
        }
        this.numbers.set([x, y, z, reach, spot.x, spot.y, spot.z, lamps[i + 7], lamps[i + 8], lamps[i + 9], lamps[i + 10], lamps[i + 11]], this.count++ * LAMP);
      }
    };
    for (const source of lamplight) source(put);
  }

  draw(gl: THREE.WebGLRenderer, camera: THREE.PerspectiveCamera, view: View): void {
    const { width, height } = this.known.tDepth.value.image as { width: number; height: number };
    const [w, h] = [Math.ceil(width / COARSE), Math.ceil(height / COARSE)];
    this.shine.setSize(w, h);
    for (const one of [this.glow, this.halo]) one.setSize(Math.ceil(width / SOFT), Math.ceil(height / SOFT));
    this.collect(view);
    const { elements: e } = camera.projectionMatrix;
    this.lens.uLens.value.set(e[0], e[5], e[8], e[9]);
    this.lens.uSeen.value.copy(camera.matrixWorldInverse);
    this.lens.uThrough.value.copy(camera.projectionMatrix);
    this.lens.uPixel.value.set(COARSE / width, COARSE / height);
    const list = (this.shape.attributes.from as THREE.InterleavedBufferAttribute).data;
    list.clearUpdateRanges();
    list.addUpdateRange(0, this.count * LAMP);
    list.needsUpdate = true;
    this.shape.instanceCount = this.count;
    // where no lamp shines there is no light, and nothing of it in the air
    const alpha = gl.getClearAlpha();
    gl.setClearAlpha(0);
    gl.setRenderTarget(this.shine);
    if (this.count) gl.render(this.lamps, EYE);
    else gl.clear();
    gl.setClearAlpha(alpha);
    this.gather.draw(gl, this.halo);
    this.across.draw(gl, this.glow);
    this.up.draw(gl, this.halo);
  }

  /** It is day: nothing of it is needed for a while. */
  rest(): void {
    if (this.shine.width === 1) return;
    for (const one of [this.shine, this.glow, this.halo]) one.setSize(1, 1);
  }

  dispose(): void {
    for (const one of [this.shine, this.glow, this.halo]) one.dispose();
    this.lamps.material.dispose();
    this.shape.dispose();
    for (const pass of [this.gather, this.across, this.up]) pass.dispose();
  }
}
