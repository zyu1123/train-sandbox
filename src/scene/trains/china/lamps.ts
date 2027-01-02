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

  /** A small round bulb in a housing with straight edges whose sides slope down to its bottom. `corners` go round that. Returns the glass. */
  bulb(corners: Line, r: number, floor: number): THREE.BufferGeometry {
    const { kit } = this;
    const [d0, a0] = [0, 1].map((k) => corners.reduce((sum, p) => sum + p[k], 0) / 4);
    const smaller = corners.map(([d, a]) => [d0 + (d - d0) * 0.88, a0 + (a - a0) * 0.86] as const);
    const [rim, bottom] = [corners.map(([d, a]) => this.at(d, a, floor + 0.2)), smaller.map(([d, a]) => this.at(d, a, floor))];
    kit.add(paint('#eef1f0', 'bare'), this.faces([0, 1, 2, 3].map((i) => [rim[i], rim[(i + 1) % 4], bottom[(i + 1) % 4], bottom[i]])));
    kit.add(paint('#6d777c', 'bare'), this.faces([bottom]));
    // it looks half way between ahead and upwards, or nobody would see that it is round
    const way = this.out.clone().normalize().add(new THREE.Vector3(1, 0, 0)).normalize();
    const turn = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), way);
    const round = (radius: number, high: number, off: number): THREE.BufferGeometry => {
      const { x, y, z } = this.at(d0, a0, floor + 0.12).addScaledVector(way, off);
      return new THREE.CylinderGeometry(radius, radius, high, 20).applyQuaternion(turn).translate(x, y, z);
    };
    kit.add(paint('#dfe4e3', 'bare'), round(r * 1.25, 0.4, -0.12));
    return round(r, 0.08, 0.12);
  }

  /** A headlight: a housing with straight edges, `tray`, and in it a glass that is straight in front and behind and round at its sides. The outlines go round from the front corner next to the middle. Returns the glass. */
  panel(tray: Line, glass: Line, by: number): THREE.BufferGeometry {
    const { kit } = this;
    type Spot = readonly [number, number];
    const on = (from: Spot, to: Spot, part: number): Spot => [from[0] + (to[0] - from[0]) * part, from[1] + (to[1] - from[1]) * part];
    const middle = on(on(tray[0], tray[2], 0.5), on(tray[1], tray[3], 0.5), 0.5);
    const [rim, bottom] = [tray.map(([d, a]) => this.at(d, a, by + 0.25)), tray.map((p) => this.at(...on(middle, p, 0.93), by))];
    kit.add(paint('#8d979b', 'bare'), this.faces([0, 1, 2, 3].map((i) => [rim[i], rim[(i + 1) % 4], bottom[(i + 1) % 4], bottom[i]])));
    kit.add(paint('#4b545a', 'bare'), this.faces([bottom]));
    const [p, q, r, t] = glass;
    /** A side from one straight edge to the other, which swells out as far as the line that it is drawn from. */
    const side = (from: Spot, to: Spot, most: Spot): Spot[] =>
      Array.from({ length: 9 }, (_, i) => i / 8).map((u) => [0, 1].map((k) => (1 - u) ** 2 * from[k] + 2 * u * (1 - u) * (2 * most[k] - (from[k] + to[k]) / 2) + u * u * to[k]) as unknown as Spot);
    const IN = 0.16;
    return this.flat([...side(on(p, t, IN), on(q, r, IN), on(p, q, 0.5)), ...side(on(r, q, IN), on(t, p, IN), on(r, t, 0.5))], by + 0.05);
  }

  /**
   * A headlight that stands on the floor of the hole and looks ahead: a box with
   * a bright rim, and in it a glass that is straight above and below and round at
   * its sides. Its middle is at (d, a), so far from the skin. Returns the glass.
   */
  projector(d: number, a: number, by: number, wide: number, high: number): THREE.BufferGeometry {
    const { kit } = this;
    // dead ahead, however much the cover over it leans back
    const way = new THREE.Vector3(1, 0, 0);
    // and upright, however much that leans to the side
    const right = new THREE.Vector3(0, 0, 1);
    const place = new THREE.Matrix4().makeBasis(right, new THREE.Vector3().crossVectors(way, right), way).setPosition(this.at(d, a, by));
    /** An outline that swells out on either side, with another in it if it is hollow. */
    const outline = (w: number, h: number): THREE.Vector2[] => {
      const r = h * 0.24;
      const end = (s: 1 | -1): THREE.Vector2[] => Array.from({ length: 9 }, (_, i) => ((i / 8) * 2 - 1) * s).map((t) => new THREE.Vector2(s * (w / 2 - r + r * Math.sqrt(1 - t * t)), (t * h) / 2));
      return [...end(1), ...end(-1)];
    };
    const solid = (w: number, h: number, from: number, to: number, hole?: readonly [number, number]): THREE.BufferGeometry => {
      const shape = new THREE.Shape(outline(w, h));
      if (hole) shape.holes.push(new THREE.Path(outline(...hole).reverse()));
      return new THREE.ExtrudeGeometry(shape, { depth: to - from, bevelEnabled: false }).translate(0, 0, from).applyMatrix4(place);
    };
    const [dark, bright] = [paint('#262c30', 'bare'), paint('#aeb7ba', 'bare')];
    // the box goes back into the nose, and its hood stands out over the glass
    kit.add(dark, solid(wide, high, -1.1, -0.2), solid(wide, high, -0.2, 0.3, [wide * 0.86, high * 0.8]));
    kit.add(bright, solid(wide * 0.86, high * 0.8, -0.2, 0.18, [wide * 0.74, high * 0.64]));
    return solid(wide * 0.74, high * 0.64, -0.18, 0.02);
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
