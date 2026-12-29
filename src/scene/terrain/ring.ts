import * as THREE from 'three';
import { type Board, holds } from '../../core/board';
import type { Spot } from '../../core/terrain/brush';
import { WATER } from '../../core/terrain/field';
import type { Ground } from '../../core/terrain/ground';
import { MAT } from '../drawing/look';

const AROUND = 96;
/** It lies so high above the ground, which bulges a little between two of its points. */
const LIFT = 1.4;

/** A ring that lies on the ground, however uneven that is, to show how far a brush reaches. */
export class Ring {
  readonly mesh: THREE.Mesh;
  private readonly at = new THREE.BufferAttribute(new Float32Array(AROUND * 6), 3).setUsage(THREE.DynamicDrawUsage);

  constructor() {
    const geometry = new THREE.BufferGeometry().setAttribute('position', this.at);
    geometry.setIndex(Array.from({ length: AROUND }, (_, i) => [i, (i + 1) % AROUND].map((n) => 2 * n)).flatMap(([a, b]) => [a, a + 1, b, b, a + 1, b + 1]));
    this.mesh = new THREE.Mesh(geometry, MAT.openEnd);
    this.mesh.frustumCulled = false;
  }

  /** Round a spot, with a line so many millimetres wide. What would lie beyond the edge of the table is left out. */
  show(ground: Ground, board: Board, { x, y }: Spot, radius: number, wide: number): void {
    for (let i = 0; i < AROUND; i++) {
      const angle = (2 * Math.PI * i) / AROUND;
      const c = Math.cos(angle);
      const s = Math.sin(angle);
      const half = holds(board, x + c * radius, y + s * radius) ? wide / 2 : 0;
      this.put(2 * i, ground, x + c * (radius - half), y + s * (radius - half));
      this.put(2 * i + 1, ground, x + c * (radius + half), y + s * (radius + half));
    }
    this.at.needsUpdate = true;
  }

  private put(i: number, ground: Ground, x: number, y: number): void {
    this.at.setXYZ(i, x, Math.max(ground.at(x, y), WATER) + LIFT, -y);
  }

  dispose(): void {
    this.mesh.geometry.dispose();
  }
}
