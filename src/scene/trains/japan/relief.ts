import * as THREE from 'three';
import { LAID, type Makeup, SKIN, SNUG, fused, grid, madeUp, makeupOf, ringFrom } from '../../drawing/makeup';
import { type Station, halfSection, laidOn } from '../kit';

/**
 * Tools for the fronts of expresses: sections in short, and faces that no row
 * of sections could describe.
 */

export const st = (d: number, top: number, bottom: number, half: number, belt: number, e: number, tuck = 0.8): Station => ({
  d,
  top,
  bottom,
  half,
  belt,
  e,
  tuck,
});

/** A value read off a table of points, in a straight line between them. */
export const table =
  (...points: [at: number, value: number][]) =>
  (x: number): number => {
    const i = points.findIndex(([at]) => at >= x);
    if (i <= 0) return points[i < 0 ? points.length - 1 : 0][1];
    const [[a, p], [b, q]] = [points[i - 1], points[i]];
    return p + ((q - p) * (x - a)) / (b - a);
  };

/** A face seen from in front: how far behind the tip it lies, `a` to either side at height y. */
export type Relief = (a: number, y: number) => number;

type Bound = number | ((y: number) => number);
const bound = (b: Bound) => (y: number): number => (typeof b === 'number' ? b : b(y));

/**
 * A patch of such a face on each side of the centre line, between two heights
 * and from `inner` out to `outer`. `lift` is how far it stands off the face.
 */
export function onRelief(length: number, face: Relief, y0: number, y1: number, inner: Bound, outer: Bound, lift = 0, rows = 14, columns = 14): THREE.BufferGeometry {
  const position: number[] = [];
  const index: number[] = [];
  for (const side of [1, -1]) {
    const first = position.length / 3;
    for (let r = 0; r <= rows; r++) {
      const y = y0 + ((y1 - y0) * r) / rows;
      const [from, to] = [bound(inner)(y), bound(outer)(y)];
      for (let c = 0; c <= columns; c++) {
        const a = from + ((to - from) * c) / columns;
        position.push(length / 2 - face(a, y), y, side * a);
        if (!r || !c) continue;
        const at = first + r * (columns + 1) + c;
        const [p, q, t, u] = [at - columns - 2, at - columns - 1, at, at - 1];
        if (side > 0) index.push(p, u, t, p, t, q);
        else index.push(p, t, u, p, q, t);
      }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
  g.setIndex(index);
  g.computeVertexNormals();
  if (lift) {
    const [p, n] = [g.attributes.position, g.attributes.normal];
    for (let i = 0; i < p.count; i++) p.setXYZ(i, p.getX(i) + n.getX(i) * lift, p.getY(i) + n.getY(i) * lift, p.getZ(i) + n.getZ(i) * lift);
  }
  return madeUp(g, { nets: [0, 1].map((half) => grid(half * (rows + 1) * (columns + 1), rows, columns)), play: lift ? SNUG : SKIN });
}

/** The whole outline of a section as (z, y), from the lower edge on the +z side over the top to the other. */
export const outlineOf = (s: Station): [number, number][] => {
  const right = halfSection(s);
  return [...right, ...right.slice(0, -1).reverse().map(([z, y]): [number, number] => [-z, y])];
};

/** A skin between two outlines of as many points each: straight lines from the front one, at an x that may depend on the height, back to the other. */
export function ruled(front: [number, number][], back: [number, number][], x1: (y: number) => number, x0: number): THREE.BufferGeometry {
  const position = front.flatMap(([z, y], i) => [x0, back[i][1], back[i][0], x1(y), y, z]);
  const index = front.slice(1).flatMap((_, i) => [2 * i, 2 * i + 1, 2 * i + 3, 2 * i, 2 * i + 3, 2 * i + 2]);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
  g.setIndex(index);
  g.computeVertexNormals();
  return madeUp(g, { nets: [grid(0, front.length - 1, 1)], play: SKIN });
}

/** A point of a flat facet: back from the tip, out from the centre line, and up. */
export type Corner = readonly [d: number, a: number, y: number];

/**
 * A flat pane between corners given as for the +z side, turned to face away
 * from the vehicle. `shrink` moves its edges inwards, `lift` moves it outwards.
 */
export function facet(length: number, corners: readonly Corner[], side: 1 | -1, shrink = 0, lift = 0): THREE.BufferGeometry {
  let points = corners.map(([d, a, y]) => new THREE.Vector3(length / 2 - d, y, side * a));
  const normal = new THREE.Vector3();
  points.forEach((p, i) => normal.add(new THREE.Vector3().crossVectors(p, points[(i + 1) % points.length])));
  normal.normalize();
  const middle = points.reduce((sum, p) => sum.add(p), new THREE.Vector3()).divideScalar(points.length);
  if (normal.dot(middle.clone().sub(new THREE.Vector3(length / 2 - 30, 12, 0))) < 0) {
    normal.negate();
    points.reverse();
  }
  if (shrink) {
    const inward = points.map((p, i) => new THREE.Vector3().crossVectors(normal, points[(i + 1) % points.length].clone().sub(p)).normalize());
    points = points.map((p, i) => {
      const [before, after] = [inward[(i + points.length - 1) % points.length], inward[i]];
      return p.clone().add(before.clone().add(after).multiplyScalar(shrink / (1 + before.dot(after))));
    });
  }
  const position = points.flatMap((p) => p.addScaledVector(normal, lift).toArray());
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(points.flatMap(() => normal.toArray()), 3));
  g.setIndex(points.slice(2).flatMap((_, i) => [0, i + 1, i + 2]));
  return madeUp(g, { rings: [ringFrom(0, points.length)] });
}

/** A surface, such as one through a net of measured points: where it is at two running numbers. */
export type Surface = (p: number, q: number) => Corner;

/** How much each of four points in a row counts, `f` of the way from the second to the third, on a curve that passes through them all (Catmull and Rom). */
const shares = (f: number): [number, number, number, number] => {
  const [f2, f3] = [f * f, f * f * f];
  return [f2 - (f + f3) / 2, 1 - 2.5 * f2 + 1.5 * f3, f / 2 + 2 * f2 - 1.5 * f3, (f3 - f2) / 2];
};

/** The smooth surface through a net of points, straight on beyond its edges. The numbers count its rows and the points along them. */
export function net(rows: readonly (readonly Corner[])[]): Surface {
  // with one more point at either end of a row, and one more row on either side
  const past = (a: Corner, b: Corner): Corner => [2 * a[0] - b[0], 2 * a[1] - b[1], 2 * a[2] - b[2]];
  const longer = rows.map((row) => [past(row[0], row[1]), ...row, past(row[row.length - 1], row[row.length - 2])]);
  const next = (a: Corner[], b: Corner[]): Corner[] => a.map((corner, i) => past(corner, b[i]));
  const points = Float64Array.from([next(longer[0], longer[1]), ...longer, next(longer[rows.length - 1], longer[rows.length - 2])].flat(2));
  const wide = longer[0].length;
  return (p, q) => {
    const i = Math.max(0, Math.min(rows.length - 2, Math.floor(p)));
    const j = Math.max(0, Math.min(wide - 4, Math.floor(q)));
    const [down, across] = [shares(p - i), shares(q - j)];
    let [d, a, y] = [0, 0, 0];
    for (let r = 0; r < 4; r++) {
      for (let c = 0; c < 4; c++) {
        const [share, at] = [down[r] * across[c], ((i + r) * wide + j + c) * 3];
        d += share * points[at];
        a += share * points[at + 1];
        y += share * points[at + 2];
      }
    }
    return [d, a, y];
  };
}

/** Put points of a surface on one side of the vehicle, faces outwards, and stand them `lift` off it. */
function outwards(length: number, corners: Corner[], index: number[], side: 1 | -1, lift: number, { sparse, ...makeup }: Partial<Makeup>): THREE.BufferGeometry {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(corners.flatMap(([d, a, y]) => [length / 2 - d, y, side * a]), 3));
  g.setIndex(index);
  g.computeVertexNormals();
  const [p, n] = [g.attributes.position, g.attributes.normal];
  let out = 0;
  for (let i = 0; i < p.count; i++) out += n.getX(i) * (p.getX(i) - length / 2 + 30) + n.getY(i) * (p.getY(i) - 12) + n.getZ(i) * p.getZ(i);
  const round = (faces: readonly number[]): number[] => faces.map((_, i) => faces[i - (i % 3) + 2 - (i % 3)]);
  if (out < 0) {
    g.setIndex(round(index));
    for (let i = 0; i < n.count; i++) n.setXYZ(i, -n.getX(i), -n.getY(i), -n.getZ(i));
  }
  for (let i = 0; lift && i < p.count; i++) p.setXYZ(i, p.getX(i) + n.getX(i) * lift, p.getY(i) + n.getY(i) * lift, p.getZ(i) + n.getZ(i) * lift);
  return madeUp(g, { ...makeup, sparse: sparse && (out < 0 ? round(sparse) : sparse) });
}

/** A stretch of a surface as a skin, from one pair of running numbers to another, on both sides. */
export function loft(length: number, on: Surface, [p0, p1]: [number, number], [q0, q1]: [number, number], lift = 0, fine = 4): THREE.BufferGeometry[] {
  const [rows, columns] = [Math.ceil((p1 - p0) * fine), Math.ceil((q1 - q0) * fine)];
  const corners: Corner[] = [];
  const index: number[] = [];
  for (let r = 0; r <= rows; r++) {
    for (let c = 0; c <= columns; c++) {
      corners.push(on(p0 + ((p1 - p0) * r) / rows, q0 + ((q1 - q0) * c) / columns));
      if (!r || !c) continue;
      const at = r * (columns + 1) + c;
      index.push(at - columns - 2, at - columns - 1, at, at - columns - 2, at, at - 1);
    }
  }
  return ([1, -1] as const).map((side) => outwards(length, corners, index, side, lift, { nets: [grid(0, rows, columns)], play: lift ? SNUG : SKIN }));
}

/** An outline drawn on a surface in its running numbers, laid on it `lift` off, on both sides. */
export function draped(length: number, on: Surface, outline: readonly (readonly [number, number])[], lift = 0.06, largest = 0.5): THREE.BufferGeometry[] {
  const laid = laidOn(on, outline, largest);
  const { index, attributes: { position: p } } = laid;
  const corners = Array.from({ length: p.count }, (_, i): Corner => [p.getX(i), p.getY(i), p.getZ(i)]);
  return ([1, -1] as const).map((side) => outwards(length, corners, [...index!.array], side, lift, makeupOf(laid)!));
}

/** The middle of a front, `half` to either side of the centre line, as one piece to paste a drawing on that was made as seen from in front. */
export function panel(length: number, face: Relief, half: number, y0: number, y1: number, lift = 0.05, steps = 12): THREE.BufferGeometry {
  const g = new THREE.PlaneGeometry(half * 2, y1 - y0, steps, steps);
  const p = g.attributes.position;
  // to the viewer's right is -z
  for (let i = 0; i < p.count; i++) p.setXYZ(i, length / 2 - face(Math.abs(p.getX(i)), p.getY(i) + (y0 + y1) / 2) + lift, p.getY(i) + (y0 + y1) / 2, -p.getX(i));
  g.computeVertexNormals();
  return madeUp(g, { nets: [grid(0, steps, steps)], play: LAID });
}

/**
 * The same surface told by two of its coordinates (0 is d, 1 is a, 2 is y), as
 * it is seen along the third. Only the stretch between the running numbers
 * given is looked at, where nothing may hide behind anything else.
 */
export function seen(on: Surface, [i, j]: readonly [number, number], [p0, p1]: [number, number], [q0, q1]: [number, number]): Surface {
  const steps = 36;
  const wide = steps + 1;
  const grid = Array.from({ length: wide ** 2 }, (_, k): [number, number] => [p0 + ((p1 - p0) * (k % wide)) / steps, q0 + ((q1 - q0) * Math.floor(k / wide)) / steps]);
  const known = grid.map(([p, q]) => on(p, q));
  const [us, vs] = [i, j].map((k) => Float64Array.from(known, (c) => c[k]));
  // the nearest point of the grid: first among every fourth, then among those round it
  const nearest = (u: number, v: number): [number, number] => {
    let best = 0;
    let least = Infinity;
    const look = (r0: number, r1: number, c0: number, c1: number, step: number): void => {
      for (let r = Math.max(0, r0); r <= Math.min(steps, r1); r += step) {
        for (let c = Math.max(0, c0); c <= Math.min(steps, c1); c += step) {
          const k = r * wide + c;
          const off = (us[k] - u) ** 2 + (vs[k] - v) ** 2;
          if (off >= least) continue;
          best = k;
          least = off;
        }
      }
    };
    look(0, steps, 0, steps, 4);
    const [r, c] = [Math.floor(best / wide), best % wide];
    look(r - 3, r + 3, c - 3, c + 3, 1);
    return grid[best];
  };
  return (u, v) => {
    let [p, q] = nearest(u, v);
    for (let round = 0; round < 8; round++) {
      const [c, cp, cq] = [on(p, q), on(p + 1e-3, q), on(p, q + 1e-3)];
      const [a, b, m, n] = [cp[i] - c[i], cq[i] - c[i], cp[j] - c[j], cq[j] - c[j]].map((x) => x * 1e3);
      const det = a * n - b * m;
      if (Math.abs(det) < 1e-9) break;
      const before = [p, q];
      p = Math.max(p0, Math.min(p1, p + ((u - c[i]) * n - (v - c[j]) * b) / det));
      q = Math.max(q0, Math.min(q1, q + ((v - c[j]) * a - (u - c[i]) * m) / det));
      if (Math.abs(p - before[0]) + Math.abs(q - before[1]) < 1e-7) break;
    }
    return on(p, q);
  };
}

/** A line as the outline of a stripe `width` wide. */
export function stripe(line: readonly (readonly [number, number])[], width: number): [number, number][] {
  const edge = (side: number): [number, number][] =>
    line.map(([x, y], i) => {
      const [a, b] = [line[Math.max(0, i - 1)], line[Math.min(line.length - 1, i + 1)]];
      const long = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
      return [x + (side * width * (b[1] - a[1])) / long / 2, y - (side * width * (b[0] - a[0])) / long / 2];
    });
  return [...edge(1), ...edge(-1).reverse()];
}

/** Give a skin of one side the drawing of the whole side of the vehicle, as `buildStreamliner` lays it on a body. */
export function sided(length: number, g: THREE.BufferGeometry, side: 1 | -1, low: number, high: number): THREE.BufferGeometry {
  const p = g.attributes.position;
  const uv = Array.from({ length: p.count }, (_, i) => {
    const u = p.getX(i) / length + 0.5;
    return [side > 0 ? u : 1 - u, (p.getY(i) - low) / (high - low)];
  });
  return g.setAttribute('uv', new THREE.Float32BufferAttribute(uv.flat(), 2));
}

type Spot = readonly [x: number, y: number, z: number];

/** A strip between two lines of as many points each, seen from the side on which the first runs above the second from left to right. */
export function curtain(upper: readonly Spot[], lower: readonly Spot[]): THREE.BufferGeometry {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(upper.flatMap((p, i) => [...p, ...lower[i]]), 3));
  g.setIndex(upper.slice(1).flatMap((_, i) => [2 * i, 2 * i + 1, 2 * i + 3, 2 * i, 2 * i + 3, 2 * i + 2]));
  g.computeVertexNormals();
  return g;
}

/** A tube bent into a closed loop through the points given. */
export function tubing(points: readonly Spot[], r: number): THREE.BufferGeometry {
  const path = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p)), true, 'centripetal');
  return new THREE.TubeGeometry(path, points.length * 3, r, 10, true);
}

/** A rod with a half ball at each end. */
export function pill(from: Spot, to: Spot, r: number): THREE.BufferGeometry {
  const [a, b] = [new THREE.Vector3(...from), new THREE.Vector3(...to)];
  const way = b.clone().sub(a);
  const g = new THREE.CapsuleGeometry(r, way.length(), 8, 20);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), way.clone().normalize()));
  return g.translate(...a.add(b).multiplyScalar(0.5).toArray());
}

/** The front half of an egg, with a flat back that stands at x. */
export function bowl(x: number, y: number, z: number, rx: number, ry: number, rz: number): THREE.BufferGeometry {
  const half = new THREE.SphereGeometry(1, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2).rotateZ(-Math.PI / 2);
  const back = new THREE.CircleGeometry(1, 20).rotateY(-Math.PI / 2);
  return fused(half, back).scale(rx, ry, rz).translate(x, y, z);
}

/** More points along a line, on a curve that passes through all of those given. */
export function eased(line: readonly (readonly [number, number])[], per = 4, closed = false): [number, number][] {
  const path = new THREE.SplineCurve(line.map(([x, y]) => new THREE.Vector2(x, y)));
  if (!closed) return path.getPoints((line.length - 1) * per).map((p) => [p.x, p.y]);
  const ring = [...line.slice(-2), ...line, ...line.slice(0, 2)].map(([x, y]) => new THREE.Vector2(x, y));
  const round = new THREE.SplineCurve(ring);
  return Array.from({ length: line.length * per }, (_, i) => round.getPoint((2 + i / per) / (ring.length - 1))).map((p) => [p.x, p.y]);
}

/** A strip `tall` high along a line on a surface seen from the side, to paste a drawing of that length on. It reads forwards on either side. */
export function scroll(length: number, on: Surface, line: readonly (readonly [number, number])[], tall: number, side: 1 | -1, lift = 0.12): THREE.BufferGeometry {
  const position: number[] = [];
  const uv: number[] = [];
  const far = line.map((_, i) => line.slice(1, i + 1).reduce((sum, [x, y], k) => sum + Math.hypot(x - line[k][0], y - line[k][1]), 0));
  line.forEach(([d, y], i) => {
    const [a, b] = [line[Math.max(0, i - 1)], line[Math.min(line.length - 1, i + 1)]];
    const long = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const share = far[i] / far[far.length - 1];
    [0, 1].forEach((v) => {
      const [dd, aa, yy] = on(d - ((b[1] - a[1]) / long) * tall * v, y + ((b[0] - a[0]) / long) * tall * v);
      position.push(length / 2 - dd, yy, side * (aa + lift));
      uv.push(side > 0 ? 1 - share : share, v);
    });
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(line.slice(1).flatMap((_, i) => (side > 0 ? [2 * i, 2 * i + 3, 2 * i + 2, 2 * i, 2 * i + 1, 2 * i + 3] : [2 * i, 2 * i + 2, 2 * i + 3, 2 * i, 2 * i + 3, 2 * i + 1])));
  g.computeVertexNormals();
  return g;
}
