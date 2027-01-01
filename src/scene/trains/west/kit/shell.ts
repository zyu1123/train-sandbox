import * as THREE from 'three';
import { facePolygon } from '../../../drawing/build';
import { paint } from '../../../drawing/ink';
import { SKIN, cells, madeUp } from '../../../drawing/makeup';
import { Car, type Outline, type SidePen, bothSides, laidOn } from '../../kit';

/**
 * Bodies that are made up of panels with folds between them, as those of the
 * first TGV are. Those in the kit swell and taper in one smooth curve instead.
 */

/** A point of a section: how far out from the middle, how high above the rails, and how far back from the tip of the nose. */
export type Spot = readonly [out: number, up: number, back: number];
/** Half a section, from its lowest point up to its crown. It may be bent, so that some of its spots lie further back than others. */
export type Rib = readonly Spot[];

export interface ShellPlan {
  length: number;
  /** From the front to the rear, all with the same number of spots. A nose begins with one that has no width at all. */
  ribs: readonly Rib[];
  /** The spots, by their number in every rib, along which there is an edge even where the panels on either side of it meet at a flat angle. */
  folds?: readonly number[];
  /** The same for the ribs, by their number: an edge that runs round the body. */
  creases?: readonly number[];
  side(pen: SidePen): void;
  /** Colours of the floor, which is the panel between the first two spots, and of the flat ends. */
  floor: string;
  end: string;
  fit(kit: Car, shell: Shell): void;
  px?: number;
}

/** Panels that meet at more than this angle meet in an edge. */
const CREASE = Math.cos(0.5);
/** How far something laid on a body stands off its paint. */
const LIFT = 0.08;

/** What runs across the picture, what runs up it, and what is nearest to whoever looks: numbers of the axes x, y and z. */
const VIEWS = { side: [0, 1, 2], top: [0, 2, 1], front: [2, 1, 0] } as const;
type View = keyof typeof VIEWS;

type Triple = readonly [number, number, number];
/** Three corners of a panel, and which way it faces. */
interface Facet {
  at: readonly [Triple, Triple, Triple];
  normal: Triple;
}

/** The surface of a body, for laying things on. It is known for the right side, and the left one is the same turned over. */
export class Shell {
  private readonly bins = new Map<string, Facet[]>();

  constructor(
    private readonly facets: readonly Facet[],
    private readonly length: number,
  ) {}

  /** The panels that can be met at a place across a picture. */
  private near(view: View, across: number): Facet[] {
    const [u] = VIEWS[view];
    const bin = Math.floor(across);
    const name = `${view}${bin}`;
    let found = this.bins.get(name);
    if (!found) {
      found = this.facets.filter(({ at }) => Math.min(...at.map((p) => p[u])) <= bin + 1.01 && Math.max(...at.map((p) => p[u])) >= bin - 0.01);
      this.bins.set(name, found);
    }
    return found;
  }

  /** The outermost point of the body at a place on a picture of it, or the nearest one to that if there is none. */
  private meet(view: View, across: number, up: number): { p: [number, number, number]; normal: Triple } {
    const [u, v, w] = VIEWS[view];
    let [best, deep, off]: [Facet | null, number, number] = [null, -Infinity, -Infinity];
    for (const facet of this.near(view, across)) {
      const [a, b, c] = facet.at;
      const area = (b[u] - a[u]) * (c[v] - a[v]) - (c[u] - a[u]) * (b[v] - a[v]);
      if (Math.abs(area) < 1e-6) continue;
      const s = ((across - a[u]) * (c[v] - a[v]) - (c[u] - a[u]) * (up - a[v])) / area;
      const t = ((b[u] - a[u]) * (up - a[v]) - (across - a[u]) * (b[v] - a[v])) / area;
      const inside = Math.min(s, t, 1 - s - t, 0);
      const depth = a[w] + s * (b[w] - a[w]) + t * (c[w] - a[w]);
      if (inside < off - 1e-4 || (inside < off + 1e-4 && depth <= deep)) continue;
      [best, deep, off] = [facet, depth, inside];
    }
    const p: [number, number, number] = [0, 0, 0];
    [p[u], p[v], p[w]] = [across, up, deep];
    return { p, normal: best?.normal ?? [0, 1, 0] };
  }

  private lay(outline: Outline, place: (x: number, y: number) => Triple): THREE.BufferGeometry {
    const g = laidOn(place, outline);
    g.computeVertexNormals();
    const { position: p, normal: n } = g.attributes;
    for (let i = 0; i < p.count; i++) p.setXYZ(i, p.getX(i) + n.getX(i) * LIFT, p.getY(i) + n.getY(i) * LIFT, p.getZ(i) + n.getZ(i) * LIFT);
    return g;
  }

  /** Something seen from in front. Points are (a, y), with a to the viewer's right. */
  onFront(outline: Outline): THREE.BufferGeometry {
    return this.lay(outline, (a, y) => {
      const { p } = this.meet('front', Math.abs(a), y);
      return [p[0], y, -a];
    });
  }

  /** Something seen from above. Points are (d, a), with d back from the tip. */
  onTop(outline: Outline): THREE.BufferGeometry {
    return this.lay(outline.map(([d, a]) => [-a, -d] as const), (z, x) => {
      const { p } = this.meet('top', this.length / 2 + x, Math.abs(z));
      return [p[0], p[1], z];
    });
  }

  /** Something seen from the side. Points are (d, y). */
  onSide(outline: Outline, side: 1 | -1): THREE.BufferGeometry {
    return this.lay(outline.map(([d, y]) => [side > 0 ? -d : d, y] as const), (along, y) => {
      const { p } = this.meet('side', this.length / 2 - Math.abs(along), y);
      return [p[0], y, side * p[2]];
    });
  }

  /** A seam between two panels: a ribbon that is everywhere as wide, through points of a picture of the body. On its top they may lie on both sides of the middle. */
  seam(view: View, line: Outline, side: 1 | -1 = 1, wide = 0.13): THREE.BufferGeometry {
    const points = line.slice(1).flatMap(([x, y], i) => {
      const [x0, y0] = line[i];
      const count = Math.ceil(Math.hypot(x - x0, y - y0) / 0.4);
      return Array.from({ length: count + (i === line.length - 2 ? 1 : 0) }, (_, k) => [x0 + ((x - x0) * k) / count, y0 + ((y - y0) * k) / count] as const);
    });
    const at = points.map(([x, y]) => {
      const { p, normal } = this.meet(view, view === 'front' ? Math.abs(x) : this.length / 2 - x, view === 'top' ? Math.abs(y) : y);
      const turned = view === 'side' ? side : Math.sign(view === 'top' ? y : -x) || 1;
      return { p: [p[0], p[1], p[2] * turned] as const, n: new THREE.Vector3(normal[0], normal[1], normal[2] * turned) };
    });
    const position: number[] = [];
    at.forEach(({ p, n }, i) => {
      const [before, after] = [at[Math.max(i - 1, 0)].p, at[Math.min(i + 1, at.length - 1)].p];
      const across = new THREE.Vector3(...minus(after, before)).cross(n).normalize().multiplyScalar(wide / 2);
      for (const s of [1, -1]) position.push(p[0] + n.x * LIFT + across.x * s, p[1] + n.y * LIFT + across.y * s, p[2] + n.z * LIFT + across.z * s);
    });
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
    g.setIndex(at.slice(1).flatMap((_, i) => [0, 2, 1, 1, 2, 3].map((k) => 2 * i + k)));
    g.computeVertexNormals();
    return g;
  }

  /** A point of the body, moved `out` from its surface: of a flank by (d, y), of its front by (a, y), of its top by (d, a). */
  spot(view: View, across: number, up: number, side: 1 | -1 = 1, out = 0): THREE.Vector3 {
    const { p, normal } = view === 'front' ? this.meet(view, across, up) : this.meet(view, this.length / 2 - across, up);
    return new THREE.Vector3(p[0] + normal[0] * out, p[1] + normal[1] * out, side * (p[2] + normal[2] * out));
  }
}

/** A closed outline moved outwards all round by the same distance, for a frame. Its points are given anticlockwise. */
export const grown = (outline: Outline, by: number): [number, number][] =>
  outline.map(([x, y], i): [number, number] => {
    const [[x0, y0], [x1, y1]] = [outline.at(i - 1)!, outline[(i + 1) % outline.length]];
    const [before, after] = [Math.atan2(y - y0, x - x0), Math.atan2(y1 - y, x1 - x)];
    const turn = Math.atan2(Math.sin(after - before), Math.cos(after - before)) / 2;
    const out = by / Math.cos(turn);
    return [x + Math.sin(before + turn) * out, y - Math.cos(before + turn) * out];
  });

/** A narrow band along a line, as an outline: a seam between two panels, or a frame. */
export function strip(line: Outline, wide = 0.17): [number, number][] {
  const sides = [1, -1].map((s) =>
    line.map(([x, y], i): [number, number] => {
      const [[x0, y0], [x1, y1]] = [line[Math.max(i - 1, 0)], line[Math.min(i + 1, line.length - 1)]];
      const by = (s * wide) / 2 / Math.hypot(x1 - x0, y1 - y0);
      return [x - (y1 - y0) * by, y + (x1 - x0) * by];
    }),
  );
  return [...sides[1], ...sides[0].reverse()];
}

const dot = (a: Triple, b: Triple): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const minus = (a: Triple, b: Triple): Triple => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (a: Triple, b: Triple): Triple => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

/** Which way each of the panels between the ribs faces, as an arrow as long as it is large. */
const facings = (at: readonly Triple[][]): Triple[][] =>
  at.slice(1).map((rib, r) => rib.slice(1).map((c, i) => {
    const [a, b, d] = [at[r][i], at[r][i + 1], rib[i]];
    const [one, other] = [cross(minus(b, a), minus(c, a)), cross(minus(c, a), minus(d, a))];
    return [one[0] + other[0], one[1] + other[1], one[2] + other[2]];
  }));

/** Along which spots and which ribs there is an edge in any case. */
type Edges = readonly [folds: readonly number[], creases: readonly number[]];

/** The normal of a panel (r, i) at the corner that it has at rib j and spot k: with those round it that it meets in a curve, not in an edge. */
function normalAt(faces: readonly Triple[][], [r, i]: readonly [number, number], [j, k]: readonly [number, number], [folds, creases]: Edges, middle: boolean): Triple {
  const own = faces[r][i];
  const size = Math.sqrt(dot(own, own)) || 1;
  const sum: [number, number, number] = [0, 0, 0];
  for (const row of [j - 1, j]) {
    for (const column of [k - 1, k]) {
      const other = faces[row]?.[column];
      if (!other || (column !== i && folds.includes(k)) || (row !== r && creases.includes(j))) continue;
      const long = Math.sqrt(dot(other, other));
      if (long && dot(own, other) >= CREASE * size * long) other.forEach((v, axis) => (sum[axis] += v));
    }
  }
  // the two halves meet along the middle without an edge
  if (middle) sum[2] = 0;
  const long = Math.sqrt(dot(sum, sum)) || 1;
  return [sum[0] / long, sum[1] / long, sum[2] / long];
}

/** The panels between the ribs, from one of their spots to another, on the right side or the left. */
function panels(at: readonly Triple[][], from: number, to: number, side: 1 | -1, edges: Edges, uvAt: (x: number, y: number) => [number, number]): THREE.BufferGeometry {
  const faces = facings(at);
  const [position, normal, uv]: [number[], number[], number[]] = [[], [], []];
  for (let r = 0; r < faces.length; r++) {
    for (let i = from; i < to; i++) {
      const corners = ([[r, i], [r, i + 1], [r + 1, i + 1], [r + 1, i]] as const).map(([rib, spot]) => {
        const p = at[rib][spot];
        return { p, n: normalAt(faces, [r, i], [rib, spot], edges, !p[2]) };
      });
      // the six corners of its two triangles, so that they are seen from outside on either side
      for (const c of side > 0 ? [0, 1, 2, 0, 2, 3] : [0, 2, 1, 0, 3, 2]) {
        const { p: [x, y, z], n } = corners[c];
        position.push(x, y, side * z);
        normal.push(n[0], n[1], side * n[2]);
        uv.push(...uvAt(x, y));
      }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(normal, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  return madeUp(g, { nets: [cells(0, faces.length, to - from, side > 0 ? [0, 5, 2, 1] : [0, 4, 1, 2])], play: SKIN });
}

/** The triangles of the right side, for whatever is laid on them. */
const facetsOf = (at: readonly Triple[][]): Facet[] =>
  at.slice(1).flatMap((rib, r) => rib.slice(1).flatMap((c, i) => {
    const [a, b, d] = [at[r][i], at[r][i + 1], rib[i]];
    return ([[a, b, c], [a, c, d]] as const).flatMap((three): Facet[] => {
      const n = cross(minus(three[1], three[0]), minus(three[2], three[0]));
      const long = Math.sqrt(dot(n, n));
      return long > 1e-6 ? [{ at: three, normal: [n[0] / long, n[1] / long, n[2] / long] }] : [];
    });
  }));

export function buildShell({ length, ribs, folds = [], creases = [], side: drawSide, floor, end, fit, px = 16 }: ShellPlan): Car {
  const kit = new Car();
  const heights = ribs.flatMap((rib) => rib.map(([, up]) => up));
  const [low, high] = [Math.min(...heights), Math.max(...heights)];
  const at = ribs.map((rib) => rib.map(([out, up, back]): Triple => [length / 2 - back, up, out]));
  const across = ribs[0].length - 1;
  const drawings = bothSides(length, low, high, px, drawSide);
  ([1, -1] as const).forEach((side, half) => {
    const uvAt = (x: number, y: number): [number, number] => [side * (x / length) + 0.5, (y - low) / (high - low)];
    kit.paste(drawings[half], panels(at, 1, across, side, [folds, creases], uvAt));
    kit.add(paint(floor), panels(at, 0, 1, side, [folds, creases], uvAt));
  });

  for (const [rib, turned] of [[ribs[0], false], [ribs[ribs.length - 1], true]] as const) {
    if (rib.every(([out]) => !out)) continue;
    const right = rib.map(([out, up]): [number, number] => [out, up]);
    const wall = facePolygon([...right, ...[...right].reverse().filter(([out]) => out).map(([out, up]): [number, number] => [-out, up])], length / 2);
    kit.add(paint(end), turned ? wall.rotateY(Math.PI) : wall);
  }
  fit(kit, new Shell(facetsOf(at), length));
  return kit;
}
