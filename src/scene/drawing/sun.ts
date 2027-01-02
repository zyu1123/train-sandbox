import * as THREE from 'three';

/** Where the light comes from, seen from the middle of the table: over the left shoulder, as a draughtsman has it. */
export const FROM = new THREE.Vector3(-1250, 2100, 1500);

/**
 * The one light that a scene has. It only decides what lies in the sun and what in the shade. Every scene
 * needs one just like it: with another kind of light, all the shaders would
 * have to be compiled again.
 */
export function sun(): THREE.DirectionalLight {
  const light = new THREE.DirectionalLight();
  light.castShadow = true;
  light.shadow.radius = 2;
  light.shadow.map = plate();
  // it is there whatever is drawn: a scene with another number of lights would need other shaders
  light.layers.enableAll();
  return light;
}

/** What shadows are drawn on: how far off everything is that the light falls on first. */
export type Plate = THREE.WebGLRenderTarget & { depthTexture: THREE.DepthTexture };

/** A new one, which has no size yet. Left to itself, three.js would keep depths that are finer than a table needs. */
export function plate(): Plate {
  const depth = new THREE.DepthTexture(1, 1, THREE.UnsignedShortType);
  depth.compareFunction = THREE.LessEqualCompare;
  depth.minFilter = depth.magFilter = THREE.LinearFilter;
  return new THREE.WebGLRenderTarget(1, 1, { format: THREE.RedFormat, depthTexture: depth }) as Plate;
}

/**
 * Have a plate that is so many pixels wide and high. three.js puts a colour to
 * each of them as well, which nobody ever looks at. That is given back at once.
 */
export function cut(gl: THREE.WebGLRenderer, onto: Plate, { x, y }: THREE.Vector2): void {
  const known = gl.properties as { get(thing: unknown): { __webglFramebuffer?: WebGLFramebuffer; __webglTexture?: WebGLTexture } };
  onto.setSize(x, y);
  if (known.get(onto).__webglFramebuffer) return;
  gl.initRenderTarget(onto);
  const frame = known.get(onto).__webglFramebuffer;
  const colour = known.get(onto.texture);
  if (!frame || !colour.__webglTexture) return;
  const card = gl.getContext();
  gl.state.bindFramebuffer(card.FRAMEBUFFER, frame);
  card.framebufferTexture2D(card.FRAMEBUFFER, card.COLOR_ATTACHMENT0, card.TEXTURE_2D, null, 0);
  gl.state.bindFramebuffer(card.FRAMEBUFFER, null);
  card.deleteTexture(colour.__webglTexture);
  delete colour.__webglTexture;
  gl.info.memory.textures--;
}

// a solid throws its shadow with the sides that are turned away from the light, or it would have specks of it on the others
const shade = (vertexShader: string): THREE.ShaderMaterial =>
  new THREE.ShaderMaterial({ vertexShader, fragmentShader: 'void main() {}', colorWrite: false, side: THREE.BackSide });

/** What anything looks like to the light, whatever it is made of: only how far off it is. */
export const SHADE = shade('void main() { gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }');
/** The same for models drawn many at a time, which stay what they are. */
export const CROWD_SHADE = shade('void main() { gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0); }');
CROWD_SHADE.allowOverride = false;
