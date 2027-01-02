import * as THREE from 'three';
import { toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js';
import { facePolygon, facesOf, roundOf } from '../../drawing/build';
import { SNUG, cells, fused, madeUp } from '../../drawing/makeup';

/** A line of points: round a shape if it is closed, along its edge if it is not. */
export type Outline = ReadonlyArray<readonly [number, number]>;

/** An oval as an outline of points, anticlockwise. */
export const oval = (x: number, y: number, rx: number, ry = rx, points = 28): [number, number][] =>
  Array.from({ length: points }, (_, i) => {
    const a = (i / points) * Math.PI * 2;
    return [x + rx * Math.cos(a), y + ry * Math.sin(a)];
  });

/** The same outline on both sides of the centre line: points for the right half, from the bottom up. */
export const mirrored = (right: Outline): [number, number][] => [
  ...right.map(([a, y]): [number, number] => [a, y]),
  ...[...right].reverse().filter(([a]) => a !== 0).map(([a, y]): [number, number] => [-a, y]),
];

/** The same for points (d, a) seen from above. */
export const twin = (half: Outline): [number, number][] => mirrored(half.map(([d, a]) => [a, d] as const)).map(([a, d]) => [d, a]);

/** Points nearer to each other than this are one. */
const GRAIN = 1e-3;
/** An edge longer than `long` is cut in any case, and any other if it is further than `off` from the surface that it lies on, half way along it. */
const NEAR = { long: 6, off: 0.012 };
/** The same for when it is seen from further off. What is laid on a skin has to stay on it even so. */
const FAR = { long: 12, off: 0.04 };

/** A point of an outline, where that is on the surface, and which corner it is, if it is one. */
interface Laid {
  x: number;
  y: number;
  on: readonly [number, number, number];
  corner: number;
}

/** How far the surface is from an edge, half way along it. */
function away({ on: [ax, ay, az] }: Laid, { on: [bx, by, bz] }: Laid, { on: [mx, my, mz] }: Laid): number {
  const [wx, wy, wz, px, py, pz] = [bx - ax, by - ay, bz - az, mx - ax, my - ay, mz - az];
  const long = wx * wx + wy * wy + wz * wz;
  const t = long && (px * wx + py * wy + pz * wz) / long;
  return Math.sqrt((px - wx * t) ** 2 + (py - wy * t) ** 2 + (pz - wz * t) ** 2);
}

/**
 * An outline laid on a surface: `place` tells where each point of it is on
 * that. Where the surface is bent the outline is cut up into triangles, down
 * to edges as short as `finest`, and where it is flat they stay large. From
 * further off there are fewer of them between some of the same corners.
 */
export function laidOn(place: (x: number, y: number) => readonly [number, number, number], outline: Outline, finest = 0.7, hole?: Outline): THREE.BufferGeometry {
  const ring = (points: Outline): THREE.Vector2[] => points.map(([x, y]) => new THREE.Vector2(x, y));
  const shape = new THREE.Shape(ring(outline));
  if (hole) shape.holes.push(new THREE.Path(ring(hole)));
  const { index: order, attributes: { position: p } } = new THREE.ShapeGeometry(shape, 1);

  const known = new Map<number, Laid>();
  const laid = (x: number, y: number): Laid => {
    const name = Math.trunc(x / GRAIN + 0.5) * 2 ** 21 + Math.trunc(y / GRAIN + 0.5);
    let point = known.get(name);
    if (!point) known.set(name, (point = { x, y, on: place(x, y), corner: -1 }));
    return point;
  };
  const apart = (a: Laid, b: Laid): number => (a.x - b.x) ** 2 + (a.y - b.y) ** 2;
  // in two through the middle of the longest edge that has to be cut, and each half again
  const halve = (a: Laid, b: Laid, c: Laid, times: number, cut: (a: Laid, b: Laid, length: number) => Laid | null, add: (point: Laid) => void): void => {
    let [most, middle]: [number, Laid | null] = [0, null];
    let [from, to, off] = [a, b, c];
    for (const [one, other, third] of [[a, b, c], [b, c, a], [c, a, b]]) {
      const length = apart(one, other);
      const between = times && length > most ? cut(one, other, length) : null;
      if (between) [most, middle, from, to, off] = [length, between, one, other, third];
    }
    if (middle) {
      halve(from, middle, off, times - 1, cut, add);
      halve(middle, to, off, times - 1, cut, add);
    } else for (const corner of [a, b, c]) add(corner);
  };
  const position: number[] = [];
  const cutUp = ({ long, off }: typeof NEAR): number[] => {
    const isFirst = !position.length;
    const index: number[] = [];
    // whatever is on the other side of an edge is cut in the same place
    const cut = (a: Laid, b: Laid, length: number): Laid | null => {
      if (length <= finest ** 2) return null;
      const middle = laid((a.x + b.x) / 2, (a.y + b.y) / 2);
      return (isFirst || middle.corner >= 0) && (length > long ** 2 || away(a, b, middle) > off) ? middle : null;
    };
    const add = (point: Laid): void => {
      if (point.corner < 0) {
        point.corner = position.length / 3;
        position.push(...point.on);
      }
      index.push(point.corner);
    };
    const corner = (i: number): Laid => laid(p.getX(order!.getX(i)), p.getY(order!.getX(i)));
    for (let i = 0; i < order!.count; i += 3) halve(corner(i), corner(i + 1), corner(i + 2), 14, cut, add);
    return index;
  };
  const [index, sparse] = [cutUp(NEAR), cutUp(FAR)];
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
  g.setIndex(index);
  return madeUp(g, { sparse });
}

/**
 * A solid with a hole in its skin: whatever of its faces lies within the
 * outline is gone, and those on the edge are cut along it. `seen` tells where a
 * corner is in the view that the outline is drawn in, and `isThere` which faces
 * the hole goes through at all, by the middle of each.
 */
export function cutOut(solid: THREE.BufferGeometry, outline: Outline, seen: (x: number, y: number, z: number) => readonly [number, number], isThere: (x: number, y: number, z: number) => boolean): THREE.BufferGeometry {
  const points = outline.map(([x, y]) => new THREE.Vector2(x, y));
  return cutBy(solid, THREE.ShapeUtils.triangulateShape(points, []).map((face) => face.map((i) => points[i])), seen, isThere);
}

/** The same with a hole made of several triangles. With `isUnder` only that is gone which it says so of: the middle of a piece, and which of the triangles it is in. */
export function cutBy(solid: THREE.BufferGeometry, triangles: readonly THREE.Vector2[][], seen: (x: number, y: number, z: number) => readonly [number, number], isThere: (x: number, y: number, z: number) => boolean, isUnder?: (x: number, y: number, z: number, triangle: number) => boolean): THREE.BufferGeometry {
  const g = solid.index ? solid.toNonIndexed() : solid;
  const names = Object.keys(g.attributes);
  const sizes = names.map((name) => g.attributes[name].itemSize);
  const first = names.slice(0, names.indexOf('position')).reduce((sum, _, i) => sum + sizes[i], 0);
  type Corner = number[];
  const place = (c: Corner): readonly [number, number] => seen(c[first], c[first + 1], c[first + 2]);
  const points = triangles.flat();
  // whichever way round a triangle runs, these are to run to the left
  const stencils = triangles.map((stencil) => (THREE.ShapeUtils.isClockWise(stencil) ? [...stencil].reverse() : stencil));
  const spans = stencils.map((stencil) => [Math.min(...stencil.map(({ x }) => x)), Math.max(...stencil.map(({ x }) => x)), Math.min(...stencil.map(({ y }) => y)), Math.max(...stencil.map(({ y }) => y))]);
  /** How far a corner lies to the left of a line, which is the inner side of a stencil. */
  const beside = (c: Corner, a: THREE.Vector2, b: THREE.Vector2): number => {
    const [x, y] = place(c);
    return (b.x - a.x) * (y - a.y) - (b.y - a.y) * (x - a.x);
  };
  /** The two parts of a flat piece on either side of a line: outside, and inside. */
  const parted = (piece: Corner[], a: THREE.Vector2, b: THREE.Vector2): [Corner[], Corner[]] => {
    const [out, within]: [Corner[], Corner[]] = [[], []];
    piece.forEach((c, i) => {
      const d = piece[(i + 1) % piece.length];
      const [s, t] = [beside(c, a, b), beside(d, a, b)];
      if (s <= 0) out.push(c);
      if (s >= 0) within.push(c);
      if (s * t >= 0) return;
      const between = c.map((v, k) => v + ((d[k] - v) * s) / (s - t));
      out.push(between);
      within.push(between);
    });
    return [out, within];
  };
  const arrays = names.map((name) => g.attributes[name].array);
  const starts = sizes.map((_, n) => sizes.slice(0, n).reduce((sum, size) => sum + size, 0));
  const kept: number[][] = names.map(() => []);
  const keep = (piece: Corner[]): void => {
    for (let i = 2; i < piece.length; i++) for (const c of [piece[0], piece[i - 1], piece[i]]) {
      for (let n = 0; n < kept.length; n++) for (let j = 0; j < sizes[n]; j++) kept[n].push(c[starts[n] + j]);
    }
  };
  /** Most faces are nowhere near the hole, and stay as they are. */
  const keepWhole = (i: number): void => {
    for (let n = 0; n < kept.length; n++) for (let j = i * sizes[n]; j < (i + 3) * sizes[n]; j++) kept[n].push(arrays[n][j]);
  };
  const at = arrays[names.indexOf('position')];
  const [left, right] = [Math.min(...points.map(({ x }) => x)), Math.max(...points.map(({ x }) => x))];
  for (let i = 0; i < g.attributes.position.count; i += 3) {
    const [ax, bx, cx] = [0, 3, 6].map((k) => seen(at[3 * i + k], at[3 * i + k + 1], at[3 * i + k + 2])[0]);
    if (Math.max(ax, bx, cx) <= left || Math.min(ax, bx, cx) >= right) {
      keepWhole(i);
      continue;
    }
    const face = [0, 1, 2].map((k): Corner => names.flatMap((_, n) => Array.from({ length: sizes[n] }, (__, j) => arrays[n][(i + k) * sizes[n] + j])));
    const middle = [0, 1, 2].map((k) => (face[0][first + k] + face[1][first + k] + face[2][first + k]) / 3);
    const across = face.map((c) => place(c)[0]);
    let rest = [face];
    if (isThere(middle[0], middle[1], middle[2]) && Math.max(...across) > left && Math.min(...across) < right) {
      const up = face.map((c) => place(c)[1]);
      const [x0, x1, y0, y1] = [Math.min(...across), Math.max(...across), Math.min(...up), Math.max(...up)];
      for (const [n, stencil] of stencils.entries()) {
        const span = spans[n];
        if (x0 >= span[1] || x1 <= span[0] || y0 >= span[3] || y1 <= span[2]) continue;
        rest = rest.flatMap((piece) => {
          const outside: Corner[][] = [];
          let inner = piece;
          for (let k = 0; k < 3 && inner.length > 2; k++) {
            const [out, within] = parted(inner, stencil[k], stencil[(k + 1) % 3]);
            if (out.length > 2) outside.push(out);
            inner = within;
          }
          // nothing of it is in there: it need not be cut
          if (inner.length < 3) return [piece];
          if (!isUnder) return outside;
          const [x, y, z] = [0, 1, 2].map((k) => inner.reduce((sum, c) => sum + c[first + k], 0) / inner.length);
          return isUnder(x, y, z, n) ? outside : [piece];
        });
      }
    }
    rest.forEach(keep);
  }
  const cut = new THREE.BufferGeometry();
  names.forEach((name, n) => cut.setAttribute(name, new THREE.Float32BufferAttribute(kept[n], sizes[n])));
  return cut;
}

/** An outline of (z, y) points stretched along x, closed at both ends. */
export function prism(points: ReadonlyArray<readonly [number, number]>, x0: number, x1: number): THREE.BufferGeometry {
  // an end faces its viewer, to whose right z runs backwards at the front and forwards at the rear
  const front = facePolygon(points.map(([z, y]) => [-z, y] as const).reverse(), x1);
  const back = facePolygon(points, -x0).rotateY(Math.PI);
  const position: number[] = [];
  const uv: number[] = [];
  points.forEach(([za, ya], i) => {
    const [zb, yb] = points[(i + 1) % points.length];
    // a face looking outwards for an outline that runs up the +z side
    position.push(x0, ya, za, x1, ya, za, x1, yb, zb, x0, ya, za, x1, yb, zb, x0, yb, zb);
    uv.push(0, 0, 1, 0, 1, 1, 0, 0, 1, 1, 0, 1);
  });
  const skinned = new THREE.BufferGeometry();
  skinned.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
  skinned.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  skinned.computeVertexNormals();
  return fused(front, back, madeUp(skinned, { nets: [cells(0, points.length, 1, [0, 5, 2, 1])] }));
}

/** A flat plate: an outline of (x, z) points, given counter-clockwise from above with z towards the viewer, between two heights. */
export function slab(points: ReadonlyArray<readonly [number, number]>, y0: number, y1: number): THREE.BufferGeometry {
  const shape = new THREE.Shape(points.map(([x, z]) => new THREE.Vector2(x, -z)));
  const g = new THREE.ExtrudeGeometry(shape, { depth: y1 - y0, bevelEnabled: false });
  g.rotateX(-Math.PI / 2);
  g.translate(0, y0, 0);
  return g;
}

/** An outline of (x, y) points standing upright lengthwise, `half` thick to either side of z. */
export function slabUp(points: ReadonlyArray<readonly [number, number]>, half: number, z = 0): THREE.BufferGeometry {
  const shape = new THREE.Shape(points.map(([x, y]) => new THREE.Vector2(x, y)));
  return new THREE.ExtrudeGeometry(shape, { depth: half * 2, bevelEnabled: false }).translate(0, 0, z - half);
}

/** A plate whose lower outline differs from its upper one: a skirt drawn in towards the rail, a plough that juts out. */
export function tapered(lower: Outline, upper: Outline, y0: number, y1: number): THREE.BufferGeometry {
  const count = lower.length;
  const position: number[] = [];
  const uv: number[] = [];
  const corner = ([x, z]: readonly [number, number], y: number): void => {
    position.push(x, y, z);
    uv.push(0, 0);
  };
  // walk round so that the faces look outwards, whichever way the outline was given
  const area = lower.reduce((sum, [x, z], i) => sum + x * lower[(i + 1) % count][1] - lower[(i + 1) % count][0] * z, 0);
  const [below, above] = [lower, upper].map((points) => (area > 0 ? [...points].reverse() : points));
  below.forEach((_, i) => {
    const j = (i + 1) % count;
    corner(below[i], y0);
    corner(below[j], y0);
    corner(above[j], y1);
    corner(below[i], y0);
    corner(above[j], y1);
    corner(above[i], y1);
  });
  // the one lid is seen from above, and the other from below
  const rings = [[above, y1, -1] as const, [below, y0, 1] as const].map(([points, y, up]) => {
    const middle = [0, 1].map((k) => points.reduce((sum, p) => sum + p[k], 0) / count) as [number, number];
    const seen = ([x, z]: readonly [number, number]): [number, number] => [x * up, z];
    const line = points.map(seen);
    const faces = facesOf(up < 0 ? line : line.reverse(), seen(middle));
    const first = position.length / 3;
    for (const i of faces) corner(i < 0 ? middle : points[up < 0 ? i : count - 1 - i], y);
    return roundOf(count, faces).map((at) => first + at);
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  return madeUp(toCreasedNormals(g, 0.6), { nets: [cells(0, count, 1, [0, 1, 2, 5])], rings });
}

/** A rectangle with rounded corners, as an outline of (z, y) points for a prism. */
export function rounded(z0: number, z1: number, y0: number, y1: number, r: number): [number, number][] {
  const points: [number, number][] = [];
  const corners = [[z1 - r, y0 + r, -90], [z1 - r, y1 - r, 0], [z0 + r, y1 - r, 90], [z0 + r, y0 + r, 180]];
  for (const [z, y, from] of corners) {
    for (let i = 0; i <= 4; i++) {
      const a = ((from + i * 22.5) * Math.PI) / 180;
      points.push([z + r * Math.cos(a), y + r * Math.sin(a)]);
    }
  }
  return points;
}

/**
 * The rounded roof of a cab: it rises from an edge at x0, bowed like the front
 * below it, to `rise` above `base`, and ends in an upright edge at x1.
 */
export function dome(x0: number, x1: number, half: number, base: number, rise: number, bow = 0): THREE.BufferGeometry {
  const [along, across] = [14, 24];
  const back = Math.sign(x1 - x0);
  const position: number[] = [];
  const uv: number[] = [];
  const index: number[] = [];
  const height = (u: number, v: number): number =>
    base + rise * (1 - (1 - u) ** 2.3) ** (1 / 2.3) * (1 - Math.abs(v) ** 2.8) ** (1 / 2.8);
  for (let r = 0; r <= along + 1; r++) {
    // the last row comes back down to the base, which makes the upright end
    const u = (Math.min(r, along) / along) ** 1.5;
    for (let c = 0; c <= across; c++) {
      const v = -Math.cos((Math.PI * c) / across);
      const edge = x0 + back * bow * Math.abs(v) ** 3;
      position.push(edge + (x1 - edge) * u, r > along ? base : height(u, v), v * half);
      uv.push(u, c / across);
      if (!r || !c) continue;
      const at = r * (across + 1) + c;
      const [p, q, t, s] = [at - across - 2, at - across - 1, at, at - 1];
      if (back > 0) index.push(p, q, t, p, t, s);
      else index.push(p, t, q, p, s, t);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(index);
  return madeUp(toCreasedNormals(g, 0.6), { nets: [cells(0, along + 1, across, back > 0 ? [0, 5, 2, 1] : [0, 4, 1, 2])], play: SNUG });
}

/**
 * A surface through rows of (x, y, z) points. The rows follow each other forwards, each runs from the +z side over to the other.
 * Where it turns by more than `crease` radians it has an edge.
 */
export function loft(rows: [number, number, number][][], crease = 0.6): THREE.BufferGeometry {
  const across = rows[0].length;
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(rows.flat(2), 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(rows.flatMap((row, r) => row.flatMap((_, c) => [r / (rows.length - 1), c / (across - 1)])), 2));
  const index: number[] = [];
  for (let r = 1; r < rows.length; r++) {
    for (let c = 1; c < across; c++) {
      const at = r * across + c;
      index.push(at - across - 1, at - 1, at, at - across - 1, at, at - across);
    }
  }
  g.setIndex(index);
  return madeUp(toCreasedNormals(g, crease), { nets: [cells(0, rows.length - 1, across - 1, [0, 1, 2, 5])], play: SNUG });
}
