import * as THREE from 'three';

/** Left, right, bottom, top, near and far: what is behind any of them is not in the picture. And how far off something is. */
const SIDES = 6;
const DEPTH = 4 * SIDES;

const projection = new THREE.Matrix4();
const frustum = new THREE.Frustum();

/** From where a picture is taken, and how much of what is in it a pixel takes in: whatever can be drawn more or less finely goes by that. */
export class View {
  /** Another number whenever anything about it has changed. */
  stamp = 0;
  /** A plane is four numbers. The last one tells the depth. */
  private readonly planes = new Float64Array(DEPTH + 4);
  private readonly before = new Float64Array(DEPTH + 6);
  private near = 1;
  private grain = 1;

  /** Look through this camera, at a picture so many pixels high, where things as large as so many of these pixels make a difference. */
  through(camera: THREE.PerspectiveCamera, height: number, speck: number): this {
    const { planes, before } = this;
    frustum.setFromProjectionMatrix(projection.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
    frustum.planes.forEach(({ normal, constant }, i) => planes.set([normal.x, normal.y, normal.z, constant], 4 * i));
    const { elements: e } = camera.matrixWorldInverse;
    planes.set([-e[2], -e[6], -e[10], -e[14]], DEPTH);
    this.near = camera.near;
    this.grain = (speck * 2) / camera.projectionMatrix.elements[5] / height;
    let same = before[DEPTH + 4] === this.near && before[DEPTH + 5] === this.grain;
    for (let i = 0; same && i < planes.length; i++) same = planes[i] === before[i];
    if (same) return this;
    before.set(planes);
    before[DEPTH + 4] = this.near;
    before[DEPTH + 5] = this.grain;
    this.stamp++;
    return this;
  }

  /** How many millimetres of a ball make a difference, where it is nearest, or less than nothing if none of it is in the picture. */
  speckAt(x: number, y: number, z: number, radius: number): number {
    const { planes } = this;
    for (let i = 0; i < DEPTH; i += 4) if (planes[i] * x + planes[i + 1] * y + planes[i + 2] * z + planes[i + 3] < -radius) return -1;
    return Math.max(planes[DEPTH] * x + planes[DEPTH + 1] * y + planes[DEPTH + 2] * z + planes[DEPTH + 3] - radius, this.near) * this.grain;
  }
}

/** Things that look different from where they are seen. Before every picture they are told about it. They have to be in the scene itself, and not in something that is moved. */
export class Watched extends THREE.Group {
  constructor(readonly look: (view: View) => void) {
    super();
  }
}
