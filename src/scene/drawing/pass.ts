import * as THREE from 'three';

/** One triangle that covers all of a picture. */
const PAGE = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3));
const EYE = new THREE.Camera();

const VERTEX = /* glsl */ `
in vec3 position;

void main() {
  gl_Position = vec4(position, 1.0);
}
`;

const HEAD = /* glsl */ `
precision highp float;
precision highp int;
precision highp sampler2D;
precision highp usampler2D;
out vec4 result;
`;

/**
 * Something that is worked out for every pixel of a picture by itself. The
 * shader is written down in full: three.js would put a great deal before it
 * that nothing here needs, and make another one for each sort of picture.
 */
export class Pass {
  readonly mesh: THREE.Mesh<THREE.BufferGeometry, THREE.RawShaderMaterial>;

  constructor(fragmentShader: string, uniforms: Record<string, THREE.IUniform>) {
    const material = new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: VERTEX, fragmentShader: HEAD + fragmentShader, uniforms, depthTest: false, depthWrite: false });
    this.mesh = new THREE.Mesh(PAGE, material);
    this.mesh.frustumCulled = false;
  }

  draw(gl: THREE.WebGLRenderer, onto: THREE.WebGLRenderTarget | null): void {
    gl.setRenderTarget(onto);
    gl.render(this.mesh, EYE);
  }

  dispose(): void {
    this.mesh.material.dispose();
  }
}
