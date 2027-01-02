import * as THREE from 'three';
import { AIR } from './air';
import { Pass } from './pass';
import { HAZE } from './town';

/**
 * The soft light round whatever glows at night, such as a window with somebody
 * at home, and what the lamps in the streets leave of theirs in the air. It need not be sharp, so it is worked out on a much smaller page
 * than the drawing. By day there is nothing of it, not even the page.
 */

/** Pixels of the drawing to one of those of the halos, along a side. */
const SOFT = 8;

/** What glows, one look for each spot of a much smaller page: what shines by itself, and what has a lamp indoors. */
const GATHER = /* glsl */ `
uniform sampler2D tColour;
uniform sampler2D tChanges;
uniform sampler2D tDepth;
uniform vec2 uClip;

void main() {
  ivec2 corner = ivec2(gl_FragCoord.xy) * ${SOFT};
  ivec2 last = textureSize(tChanges, 0) - 1;
  vec3 sum = vec3(0.0);
  for (int i = 0; i < 16; i++) {
    ivec2 at = min(corner + ivec2(i & 3, i >> 2) * 2 + ivec2((i >> 2) & 1, i & 1), last);
    vec2 lit = texelFetch(tChanges, at, 0).gb;
    float glow = max(lit.x, lit.y);
    if (glow <= 0.4) continue;
    // whoever is in a lit room looks out of its windows as clearly as ever
    float off = uClip.x * uClip.y / (uClip.y - texelFetch(tDepth, at, 0).x * (uClip.y - uClip.x));
    sum += texelFetch(tColour, at, 0).rgb * glow * smoothstep(12.0, 42.0, off);
  }
  result = vec4(sum / 16.0, 0.0);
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
  result = vec4(sum, 0.0);
}
`;

/** The light in the air round a lamp or a row of them, on a square that hides all of it. */
const [LAMP, IN_AIR] = [
  /* glsl */ `
precision highp float;
in vec3 position;
in vec4 from; // and how far it is seen
in vec4 to;   // and how much there is of it
uniform mat4 uSeen;
uniform mat4 uThrough;
flat out vec4 vFrom;
flat out vec4 vTo;

void main() {
  vec3 a = (uSeen * vec4(from.xyz, 1.0)).xyz;
  vec3 b = (uSeen * vec4(to.xyz, 1.0)).xyz;
  vFrom = vec4(a, from.w);
  vTo = vec4(b, to.w);
  vec3 middle = 0.5 * (a + b);
  float r = 0.5 * distance(a, b) + from.w;
  float far = length(middle);
  if (far < r * 1.05) {
    // the camera is in the middle of it
    gl_Position = vec4(position.xy, 0.0, 1.0);
    return;
  }
  vec3 w = middle / far;
  vec3 u = normalize(cross(w, abs(w.y) < 0.9 ? vec3(0.0, 1.0, 0.0) : vec3(1.0, 0.0, 0.0)));
  vec3 v = cross(u, w);
  gl_Position = uThrough * vec4(middle + (u * position.x + v * position.y) * r * far / sqrt(far * far - r * r), 1.0);
  gl_Position.z = 0.0;
}
`,
  /* glsl */ `
precision highp float;
precision highp sampler2D;
uniform sampler2D tDepth;
uniform vec2 uClip;
uniform vec2 uPage;
uniform vec4 uWide; // how the picture widens with the distance, and where its middle is
uniform float uThick; // how much there is in the air for the light to be seen on
flat in vec4 vFrom;
flat in vec4 vTo;
out vec4 result;

void main() {
  vec2 uv = gl_FragCoord.xy / uPage;
  float off = uClip.x * uClip.y / (uClip.y - textureLod(tDepth, uv, 0.0).x * (uClip.y - uClip.x));
  vec3 ray = vec3((uv * 2.0 - 1.0 + uWide.zw) / uWide.xy, -1.0);
  float whole = length(ray);
  vec3 way = ray / whole;
  vec3 row = vTo.xyz - vFrom.xyz;
  // where this look comes nearest to the lamps, or to what is in the way of it
  float t = 0.5;
  float along = 0.0;
  for (int i = 0; i < 2; i++) {
    along = clamp(dot(vFrom.xyz + row * t, way), 0.0, whole * off);
    t = clamp(dot(way * along - vFrom.xyz, row) / max(dot(row, row), 1e-4), 0.0, 1.0);
  }
  float miss = distance(vFrom.xyz + row * t, way * along) / vFrom.w;
  result = vec4(0.0, 0.0, 0.0, pow(max(1.0 - miss, 0.0), 3.0) * vTo.w * uThick);
}
`,
];

/** For the last step of a drawing. It needs `tChanges`, `uLens` and `uRatio`. */
export const HALO = /* glsl */ `
uniform sampler2D tHalo; // what glows, spread out, and the light of lamps in the air
uniform float uHalo;     // how much of it there is at this hour

/** A picture with the halos in it. What glows itself stays as clear as it is, or nobody could look in at a window. */
vec3 haloed(vec3 col, vec2 uv, float here) {
  if (uHalo <= 0.0) return col;
  vec2 lit = textureLod(tChanges, uv, 0.0).gb;
  // what is hardly a pixel large needs more of it to be seen from so far away
  float speck = 1.0 / (max(here, 1e-6) * uLens * uRatio);
  vec4 soft = textureLod(tHalo, uv, 0.0);
  vec3 air = soft.rgb * mix(0.85, 2.4, smoothstep(0.45, 1.6, speck)) * (1.0 - 0.85 * smoothstep(0.1, 0.6, max(lit.x, lit.y)));
  air = uHalo * (air + vec3(1.0, 0.86, 0.60) * soft.a);
  return 1.0 - (1.0 - min(col, 1.0)) * (1.0 - min(air, 0.85));
}
`;

const page = (): THREE.WebGLRenderTarget => new THREE.WebGLRenderTarget(1, 1, { depthBuffer: false });

export class Halo {
  private readonly glow = page();
  private readonly halo = page();
  readonly uniforms = { tHalo: { value: this.halo.texture }, uHalo: { value: 0 } };
  private readonly gather: Pass;
  private readonly across = new Pass(BLUR, { tGlow: { value: this.halo.texture }, uWay: { value: new THREE.Vector2(1, 0) } });
  private readonly up = new Pass(BLUR, { tGlow: { value: this.glow.texture }, uWay: { value: new THREE.Vector2(0, 1) } });

  /** The lamps in the streets, and the list that they are from. */
  private readonly lamps: THREE.Mesh<THREE.InstancedBufferGeometry, THREE.RawShaderMaterial>;
  private list: readonly number[] = [];
  private readonly eye = { uSeen: { value: new THREE.Matrix4() }, uThrough: { value: new THREE.Matrix4() }, uWide: { value: new THREE.Vector4() }, uPage: { value: new THREE.Vector2() } };

  constructor(known: Record<'tColour' | 'tChanges' | 'tDepth' | 'uClip', THREE.IUniform>) {
    this.gather = new Pass(GATHER, known);
    const material = new THREE.RawShaderMaterial({
      glslVersion: THREE.GLSL3,
      vertexShader: LAMP,
      fragmentShader: IN_AIR,
      uniforms: { tDepth: known.tDepth, uClip: known.uClip, uThick: AIR.uThick, ...this.eye },
      depthTest: false,
      depthWrite: false,
      side: THREE.DoubleSide,
      transparent: true,
      blending: THREE.CustomBlending,
      blendSrc: THREE.OneFactor,
      blendDst: THREE.OneFactor,
    });
    this.lamps = new THREE.Mesh(Halo.shapes([]), material);
    this.lamps.frustumCulled = false;
  }

  private static shapes(list: readonly number[]): THREE.InstancedBufferGeometry {
    const shapes = new THREE.InstancedBufferGeometry();
    shapes.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3));
    shapes.setIndex([0, 1, 2, 0, 2, 3]);
    const numbers = new THREE.InstancedInterleavedBuffer(new Float32Array(list.length ? list : Array<number>(HAZE).fill(0)), HAZE);
    shapes.setAttribute('from', new THREE.InterleavedBufferAttribute(numbers, 4, 0));
    shapes.setAttribute('to', new THREE.InterleavedBufferAttribute(numbers, 4, 4));
    shapes.instanceCount = list.length / HAZE;
    return shapes;
  }

  /** What has to be compiled before the first night. */
  get meshes(): THREE.Object3D[] {
    return [this.gather.mesh, this.up.mesh, this.lamps];
  }

  /** Work it out for a drawing of so many pixels, at an hour that is so much of a night, with these lamps in the streets: see `hazesOn`. */
  draw(gl: THREE.WebGLRenderer, camera: THREE.PerspectiveCamera, { width, height }: { width: number; height: number }, night: number, lamps: readonly number[]): void {
    this.uniforms.uHalo.value = night;
    const [w, h] = night > 0 ? [Math.ceil(width / SOFT), Math.ceil(height / SOFT)] : [1, 1];
    for (const one of [this.glow, this.halo]) one.setSize(w, h);
    if (night <= 0) return;
    this.gather.draw(gl, this.halo);
    this.across.draw(gl, this.glow);
    this.up.draw(gl, this.halo);
    if (lamps !== this.list) {
      this.list = lamps;
      this.lamps.geometry.dispose();
      this.lamps.geometry = Halo.shapes(lamps);
    }
    if (!lamps.length) return;
    const { uSeen, uThrough, uWide, uPage } = this.eye;
    const { elements: e } = camera.projectionMatrix;
    uSeen.value.copy(camera.matrixWorldInverse);
    uThrough.value.copy(camera.projectionMatrix);
    uWide.value.set(e[0], e[5], e[8], e[9]);
    uPage.value.set(w, h);
    // it comes on top of the halos that are there already
    const { autoClear } = gl;
    gl.autoClear = false;
    gl.render(this.lamps, camera);
    gl.autoClear = autoClear;
  }

  dispose(): void {
    for (const one of [this.glow, this.halo, this.gather, this.across, this.up, this.lamps.geometry, this.lamps.material]) one.dispose();
  }
}
