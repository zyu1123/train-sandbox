import * as THREE from 'three';
import { type Paint, paint } from '../../drawing/ink';
import { over } from '../bullet';
import { type Car, type Hull, cutOut } from '../kit';

/**
 * Lamps that lie in a hole in the nose, under a clear cover that goes on in the
 * shape of it: what the CR400AF-Z and the CR400BF-Z have. Everything is seen
 * from above, as points (d, a): how far back from the tip, and how far off the
 * middle. The nose needs a hole along the same line: see `pits` in kit/hull.ts.
 */

export type Line = readonly (readonly [d: number, a: number])[];

/** From where a speck is so large nobody sees that there is a hole. */
export const FLAT = 1;
/** How far the edge of the hole stands out from the skin, over all that is laid on it there. */
const BRIM = 0.14;

/** What is laid on the nose round a lamp, with a hole in it on both sides. */
export const holed = (solid: THREE.BufferGeometry, long: number, line: Line): THREE.BufferGeometry => cutOut(solid, line, (x, _, z) => [long / 2 - x, Math.abs(z)], () => true);

export class Pit {
  private readonly out: THREE.Vector3;
  constructor(
    private readonly kit: Car,
    private readonly hull: Hull,
    private readonly line: Line,
    private readonly s: 1 | -1,
    private readonly deep: number,
  ) {
    const [d, a] = this.middle;
    this.out = this.at(d, a, 1).sub(this.at(d, a, 0));
  }

  private get middle(): [number, number] {
    const { line } = this;
    return [0, 1].map((k) => line.reduce((sum, p) => sum + p[k], 0) / line.length) as [number, number];
  }

  /** A point over the floor of the hole, or `by` from the skin if that is given. */
  at(d: number, a: number, by = 0.1 - this.deep): THREE.Vector3 {
    return this.hull.crown(d, this.s * a, by);
  }

  /** Something flat, so far from the skin. */
  flat(line: Line, by: number): THREE.BufferGeometry {
    const { x, y, z } = this.out;
    // `onTop` has the left where `crown` has the right
    return this.hull.onTop(line.map(([d, a]) => [d, -this.s * a] as const)).translate(x * by, y * by, z * by);
  }

  /** Flat pieces with four corners each, seen from outside. */
  faces(corners: readonly THREE.Vector3[][], out = this.out): THREE.BufferGeometry {
    const g = new THREE.BufferGeometry().setFromPoints(corners.flatMap(([a, b, c, d]) => (b.clone().sub(a).cross(c.clone().sub(a)).dot(out) > 0 ? [a, b, c, a, c, d] : [a, c, b, a, d, c])));
    g.computeVertexNormals();
    return g;
  }

  /** The floor, the walls, and the cover. From afar there is only something flat in the colour of `plain`. */
  dig(floor: Paint, wall: Paint, plain: Paint): void {
    const { kit, line, deep } = this;
    kit.afar(FLAT, () => {
      kit.add(floor, this.flat(line, -deep));
      const [d0, a0] = this.middle;
      const middle = this.at(d0, a0, 0);
      const ring = [...line, line[0]];
      const walls = ring.slice(1).flatMap(([d, a], i) => {
        // straight up from the edge of the hole, or there would be a gap beside it
        const [p, q] = [ring[i], [d, a] as const].map(([e, b]) => this.at(e, b, 0).add(new THREE.Vector3(0, BRIM, 0)));
        const [u, v] = [this.at(d, a, -deep - 0.1), this.at(...ring[i], -deep - 0.1)];
        return q.clone().sub(p).cross(u.clone().sub(p)).dot(middle.clone().sub(p)) > 0 ? [p, q, u, p, u, v] : [p, u, q, p, v, u];
      });
      const g = new THREE.BufferGeometry().setFromPoints(walls);
      g.computeVertexNormals();
      kit.add(wall, g);
    }, () => kit.add(plain, over(this.flat(line, 0), 0.06)));
    kit.lens('glass', this.flat(line, 0.03));
  }

  /** A reflector with straight edges: a bright tray whose sides slope down to its bottom, and in that one lamp beside the other. `corners` go round it. Returns the lamps. */
  tray(corners: Line, [across, along]: readonly [number, number], floor: number): THREE.Vector3[][] {
    const { kit } = this;
    const [d0, a0] = [0, 1].map((k) => corners.reduce((sum, p) => sum + p[k], 0) / 4);
    const smaller = corners.map(([d, a]) => [d0 + (d - d0) * 0.84, a0 + (a - a0) * 0.8] as const);
    const [rim, bottom] = [corners.map(([d, a]) => this.at(d, a, floor + 0.26)), smaller.map(([d, a]) => this.at(d, a, floor))];
    kit.add(paint('#eef1f0', 'bare'), this.faces([0, 1, 2, 3].map((i) => [rim[i], rim[(i + 1) % 4], bottom[(i + 1) % 4], bottom[i]])));
    kit.add(paint('#8b9497', 'bare'), this.faces([bottom]));
    const on = (u: number, v: number): readonly [number, number] => [0, 1].map((k) => (1 - v) * ((1 - u) * smaller[0][k] + u * smaller[1][k]) + v * ((1 - u) * smaller[3][k] + u * smaller[2][k])) as unknown as readonly [number, number];
    return Array.from({ length: across * along }, (_, n) => {
      const [i, j] = [n % across, Math.floor(n / across)];
      return ([[0.06, 0.08], [0.94, 0.08], [0.94, 0.92], [0.06, 0.92]] as const).map(([u, v]) => this.at(...on((i + u) / across, (j + v) / along), floor + 0.05));
    });
  }

  /** A narrow strip along a line, such as a tube. */
  strip(line: Line, wide: number, by: number): THREE.BufferGeometry {
    const sides = line.map(([d, a], i) => {
      const [p, q] = [line[Math.max(i - 1, 0)], line[Math.min(i + 1, line.length - 1)]];
      const part = wide / 2 / Math.hypot(q[0] - p[0], q[1] - p[1]);
      return [1, -1].map((e) => this.at(d - e * part * (q[1] - p[1]), a + e * part * (q[0] - p[0]), by));
    });
    return this.faces(sides.slice(1).map(([l, r], i) => [sides[i][0], sides[i][1], r, l]));
  }

  /** Places so far from each other along a line, which the shine of a tube comes from. */
  places(line: Line, apart: number, by: number): THREE.Vector3[] {
    return line.slice(1).flatMap(([d, a], i) => {
      const [d0, a0] = line[i];
      const count = Math.max(1, Math.round(Math.hypot(d - d0, a - a0) / apart));
      return Array.from({ length: count }, (_, k) => this.at(d0 + ((d - d0) * (k + 0.5)) / count, a0 + ((a - a0) * (k + 0.5)) / count, by));
    });
  }
}

/** The same line with more points on it, so that it follows the curve of the nose. */
export const finer = (line: Line, closed = true): Line =>
  (closed ? [...line, line[0]] : line).slice(0, -1).flatMap(([d, a], i) => {
    const [e, b] = line[(i + 1) % line.length];
    const count = Math.max(1, Math.ceil(Math.hypot(e - d, b - a) / 0.9));
    return Array.from({ length: count }, (_, k) => [d + ((e - d) * k) / count, a + ((b - a) * k) / count] as const);
  });
