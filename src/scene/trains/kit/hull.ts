import * as THREE from 'three';
import { toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js';
import { box, facePolygon } from '../../drawing/build';
import { paint } from '../../drawing/ink';
import { LAID, SKIN, cells, fused, grid, madeUp } from '../../drawing/makeup';
import { Car } from './car';
import { M } from './materials';
import { SidePen, bothSides } from './pen';
import { type Outline, cutOut, laidOn, prism } from './solids';

/** The section of a streamlined body at one distance back from its tip. */
export interface Station {
  /** Distance from the tip. */
  d: number;
  top: number;
  bottom: number;
  half: number;
  /** Height where it is widest. */
  belt: number;
  /** Squareness above the belt: 2 is an ellipse, more is boxier, less is a hump with hollow flanks. */
  e: number;
  /** How far the lower edge is drawn in. */
  tuck: number;
  /** How far a skirt hangs down from that edge. */
  hem?: number;
  /** How deep its flanks are hollow half way up to the crown, where a cab stands on shoulders. */
  hollow?: number;
  /** How far the wall below the belt swells out, for a body that leans in from its waist up to the gutter. */
  swell?: number;
  /** How much is cut off its crown, which is flat there: the deck of an engine between the shoulders of its roof. */
  cut?: number;
}

const FIELDS = ['top', 'bottom', 'half', 'belt', 'e', 'tuck', 'hem', 'hollow', 'swell', 'cut'] as const;

/** What lies between two stations: of each of the measures how much it is at the first of them and how steep there, and the same at the second. */
interface Stretch {
  from: number;
  to: number;
  measures: Float64Array;
}

/** Worked out once for a body, as its surface is asked for many thousands of times. */
const STRETCHES = new WeakMap<readonly Station[], Stretch[]>();

function stretchesOf(stations: readonly Station[]): Stretch[] {
  const known = STRETCHES.get(stations);
  if (known) return known;
  const all = stations.slice(1).map((b, i) => {
    const a = stations[i];
    const [before, after] = [stations[i - 1] ?? a, stations[i + 2]];
    const measures = FIELDS.flatMap((f) => {
      // monotone cubic: no bulges between stations
      const slope = (p: Station, q: Station): number => (q.d === p.d ? 0 : ((q[f] ?? 0) - (p[f] ?? 0)) / (q.d - p.d));
      const s = slope(a, b);
      const limit = (m: number): number => (s === 0 || m * s <= 0 ? 0 : Math.sign(s) * Math.min(Math.abs(m), 3 * Math.abs(s)));
      return [a[f] ?? 0, i ? limit((slope(before, a) + s) / 2) : s, b[f] ?? 0, after ? limit((s + slope(b, after)) / 2) : 0];
    });
    return { from: a.d, to: b.d, measures: Float64Array.from(measures) };
  });
  STRETCHES.set(stations, all);
  return all;
}

/** The section at a distance from the tip, passing smoothly through the stations given. */
export function stationAt(stations: readonly Station[], d: number): Station {
  const last = stations[stations.length - 1];
  if (stations.length < 2 || d > last.d) return { ...last, d };
  const stretches = stretchesOf(stations);
  let i = 0;
  while (stretches[i].to < d) i++;
  const { from, to, measures: m } = stretches[i];
  const long = to - from;
  const t = (d - from) / long;
  const t2 = t * t;
  const t3 = t2 * t;
  const [a, b, c, e] = [2 * t3 - 3 * t2 + 1, (t3 - 2 * t2 + t) * long, 3 * t2 - 2 * t3, (t3 - t2) * long];
  const at = (k: number): number => a * m[k] + b * m[k + 1] + c * m[k + 2] + e * m[k + 3];
  return { d, top: at(0), bottom: at(4), half: at(8), belt: at(12), e: at(16), tuck: at(20), hem: at(24), hollow: at(28), swell: at(32), cut: at(36) };
}

const LOWER = 5;
const UPPER = 18;

/**
 * Above the belt a section is a superellipse, t^e + h^e = 1, with t the part
 * of the half width and h that of the height. Below 2 that would come to a
 * ridge along the crown, so there it is a bell, h = (1 - t^2)^q, as full as the
 * superellipse half way out.
 */
const bell = (e: number): number => Math.log(1 - 0.5 ** e) / e / Math.log(0.75);

/** Half the width of a section at a part `h` of the height from its belt to its crown. */
function widthAt(s: Station, h: number): number {
  const full = s.half * (s.e < 2 ? Math.sqrt(1 - h ** (1 / bell(s.e))) : (1 - h ** s.e) ** (1 / s.e));
  return s.hollow ? full - s.hollow * Math.max(1 - ((h - 0.55) / 0.3) ** 2, 0) ** 2 : full;
}

/** The same at a part `t` of the height from its lower edge up to its belt. */
const wallAt = (s: Station, t: number): number => s.half - (1 - t) ** 2 * (s.tuck - (s.swell ?? 0) * t);

/** The highest point of a section, or its deck. */
const headOf = (s: Station): number => s.top - (s.cut ?? 0);

/** The lowest point of a section, skirt included. */
const footOf = (s: Station): number => s.bottom - (s.hem ?? 0);

/** Half a section, from the lower edge out to the belt and over to the crown, as (z, y). */
export function halfSection(s: Station): [number, number][] {
  const line: [number, number][] = [[s.half - s.tuck, footOf(s)]];
  for (let i = 0; i <= LOWER; i++) {
    const t = i / LOWER;
    line.push([wallAt(s, t), s.bottom + (s.belt - s.bottom) * t]);
  }
  for (let i = 1; i <= UPPER; i++) {
    const a = (Math.PI / 2) * (i / UPPER);
    const out = s.e < 2 ? Math.cos(a) : Math.cos(a) ** (2 / s.e);
    const up = Math.sin(a) ** (s.e < 2 ? 2 * bell(s.e) : 2 / s.e);
    line.push([s.hollow ? widthAt(s, up) : s.half * out, Math.min(s.belt + (s.top - s.belt) * up, headOf(s))]);
  }
  return line;
}

/** Half the width of a section at height y, or -1 where it does not reach. */
function reachOf(s: Station, y: number): number {
  if (y < footOf(s) || y > headOf(s)) return -1;
  if (y < s.bottom) return s.half - s.tuck;
  if (y <= s.belt) return wallAt(s, (y - s.bottom) / (s.belt - s.bottom));
  return widthAt(s, (y - s.belt) / (s.top - s.belt));
}

/** The surface of a streamlined body, for laying things on that have to follow its curves. */
export class Hull {
  /** Its sections from the tip back to the last station, close together at the tip. */
  private sections?: Station[];

  constructor(
    private readonly stations: readonly Station[],
    private readonly length: number,
  ) {}

  /** Half the width `d` back from the tip at height y, or -1 where the body does not reach. */
  private halfAt(d: number, y: number): number {
    return reachOf(stationAt(this.stations, d), y);
  }

  /** How far back from the tip the surface is met at height y, z off the centre line. */
  private depthAt(y: number, z: number): number {
    const out = Math.abs(z);
    const last = this.stations[this.stations.length - 1].d;
    this.sections ??= Array.from({ length: 61 }, (_, i) => stationAt(this.stations, last * (i / 60) ** 1.7));
    // from the tip back to the first place that is wide enough: further on the skirts may be cut away
    const first = this.sections.findIndex((s) => reachOf(s, y) >= out);
    if (first < 0) return last;
    if (!first) return 0;
    let near = this.sections[first - 1].d;
    let far = this.sections[first].d;
    for (let i = 0; i < 20; i++) {
      const mid = (near + far) / 2;
      if (this.halfAt(mid, y) >= out) far = mid;
      else near = mid;
    }
    return far;
  }

  /** Height of the surface `d` back from the tip, z off the centre line. */
  private topAt(d: number, z: number): number {
    const s = stationAt(this.stations, d);
    const t = Math.min(Math.abs(z) / s.half, 1);
    let up = s.e < 2 ? (1 - t * t) ** bell(s.e) : (1 - t ** s.e) ** (1 / s.e);
    // in a hollow it is lower than that: narrow it down
    for (let step = up / 2; s.hollow && step > 1e-4; step /= 2) if (widthAt(s, Math.max(up - step, 0)) < Math.abs(z)) up -= step;
    return Math.min(s.belt + (s.top - s.belt) * up, headOf(s));
  }

  /** Something seen from in front. Points are (a, y), with a to the viewer's right. */
  onFront(outline: Outline, hole?: Outline): THREE.BufferGeometry {
    return this.lay(outline, hole, (a, y) => [this.length / 2 - this.depthAt(y, a), y, -a]);
  }

  /** A point of the front, seen at (a, y) as in `onFront`, moved `out` from the surface. */
  front(a: number, y: number, out = 0): THREE.Vector3 {
    const p = new THREE.Vector3(this.length / 2 - this.depthAt(y, a), y, -a);
    return p.addScaledVector(this.facing(p), out);
  }

  /** Something seen from above, such as a windscreen that lies back. Points are (d, a), with d back from the tip. */
  onTop(outline: Outline, hole?: Outline): THREE.BufferGeometry {
    const [seen, open] = [outline, hole].map((line) => line?.map(([d, a]) => [-a, -d] as const));
    return this.lay(seen!, open, (z, x) => [this.length / 2 + x, this.topAt(-x, z), z]);
  }

  /** Something seen from the side. Points are (d, y), with d back from the tip. */
  onSide(outline: Outline, side: 1 | -1): THREE.BufferGeometry {
    const seen = outline.map(([d, y]) => [side > 0 ? -d : d, y] as const);
    return this.lay(seen, undefined, (p, y) => {
      const d = Math.abs(p);
      return [this.length / 2 - d, y, side * this.halfAt(d, y)];
    });
  }

  /** Which way the surface faces at a point on it. */
  private facing(p: THREE.Vector3): THREE.Vector3 {
    const [d, h] = [this.length / 2 - p.x, 0.05];
    const half = (dd: number, dy: number): number => Math.max(this.halfAt(Math.max(d + dd, 0), p.y + dy), 0);
    const n = new THREE.Vector3((half(h, 0) - half(-h, 0)) / (2 * h), (half(0, -h) - half(0, h)) / (2 * h), Math.sign(p.z));
    return n.normalize();
  }

  /** A point of the flank, `d` back from the tip at height y, moved `out` from the surface. */
  flank(d: number, y: number, side: 1 | -1, out = 0): THREE.Vector3 {
    const p = new THREE.Vector3(this.length / 2 - d, y, side * this.halfAt(d, y));
    return p.addScaledVector(this.facing(p), out);
  }

  /** A point above the body, `d` back from the tip and `a` off the centre line, `out` from its surface. */
  crown(d: number, a: number, out = 0): THREE.Vector3 {
    const [h, half] = [0.05, a || 0.01];
    const up = (dd: number, da: number): number => this.topAt(Math.max(d + dd, 0), half + da);
    const n = new THREE.Vector3((up(h, 0) - up(-h, 0)) / (2 * h), 1, (up(0, -h) - up(0, h)) / (2 * h)).normalize();
    return new THREE.Vector3(this.length / 2 - d, this.topAt(d, a), a).addScaledVector(n, out);
  }

  /** A seam between two panels: a ribbon that follows the surface through points seen from in front. */
  seam(line: Outline, wide = 0.17): THREE.BufferGeometry {
    const at = ([a, y]: Outline[number]): THREE.Vector3 => new THREE.Vector3(this.length / 2 - this.depthAt(y, a), y, -a);
    const on = [at(line[0])];
    // where the surface lies back, points that look close together from in front are far apart on it
    const reach = (from: Outline[number], to: Outline[number], halvings: number): void => {
      const end = at(to);
      if (halvings && on[on.length - 1].distanceTo(end) > 0.4) {
        const between = [(from[0] + to[0]) / 2, (from[1] + to[1]) / 2] as const;
        reach(from, between, halvings - 1);
        reach(between, to, halvings - 1);
      } else on.push(end);
    };
    line.slice(1).forEach((to, i) => reach(line[i], to, 5));
    const position: number[] = [];
    const normal: number[] = [];
    const index: number[] = [];
    on.forEach((p, i) => {
      const along = on[Math.min(i + 1, on.length - 1)].clone().sub(on[Math.max(i - 1, 0)]);
      const up = this.facing(p);
      normal.push(up.x, up.y, up.z, up.x, up.y, up.z);
      const across = along.cross(up).normalize().multiplyScalar(wide / 2);
      const lifted = p.clone().addScaledVector(up, 2 * LIFT);
      for (const q of [lifted.clone().sub(across), lifted.add(across)]) position.push(q.x, q.y, q.z);
      if (i) index.push(2 * i - 2, 2 * i - 1, 2 * i + 1, 2 * i - 2, 2 * i + 1, 2 * i, 2 * i - 2, 2 * i + 1, 2 * i - 1, 2 * i - 2, 2 * i, 2 * i + 1);
    });
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(normal, 3));
    g.setIndex(index);
    return madeUp(g, { nets: [grid(0, on.length - 1, 1)], play: LAID });
  }

  /** Lay an outline on the body, a hair off the paint. */
  private lay(
    outline: Outline,
    hole: Outline | undefined,
    place: (right: number, up: number) => [number, number, number],
  ): THREE.BufferGeometry {
    const g = laidOn(place, outline, 0.7, hole);
    g.computeVertexNormals();
    const { position: p, normal: n } = g.attributes;
    for (let i = 0; i < p.count; i++) {
      p.setXYZ(i, p.getX(i) + n.getX(i) * LIFT, p.getY(i) + n.getY(i) * LIFT, p.getZ(i) + n.getZ(i) * LIFT);
    }
    return g;
  }
}

/** How far something laid on a body stands off its paint, so that the two do not flicker through each other. */
const LIFT = 0.08;

export interface StreamPlan {
  length: number;
  /**
   * From the tip back to the first full section, which then runs to the rear end. One station: no nose.
   * Where the first is not at 0, the car lays a front of its own before it.
   */
  stations: Station[];
  side(pen: SidePen): void;
  fit(kit: Car, hull: Hull): void;
  /** Colour of an ordinary end wall with a narrow gangway. Without it, covers close the gap to the next car. */
  endWall?: string;
  /** Colour of those covers. */
  hood?: string;
  /** The body reaches down to the rails and is cut away over its bogies, so that a car without a nose has several stations too. */
  wells?: boolean;
  /** The cover is off the coupler: the car ends so far back from the tip of its nose, in a dark mouth. All that is laid on it is still measured from the tip. */
  open?: number;
  /** Where the upper lip of that mouth juts out over it: the edge of the lip seen from the side, from the mouth to its foremost point. */
  lip?: Lip;
  /** The mouth has no lower edge: it goes on in what hangs under the nose. */
  deep?: boolean;
  /** Holes in the skin of its upper side, which are there on both sides of it and seen from above: points (d, a). From where a speck is so large nobody sees that they are holes. */
  /** They are only cut where the skin is so far above its widest place, which is 1 unless it says otherwise. */
  pits?: { lines: readonly Outline[]; until: number; above?: number };
  /** Openings with something behind them: windows in both sides, points (d, y), and a windscreen, half of it seen from above, points (d, a). */
  openings?: { sides: readonly Outline[]; top?: Outline };
  px?: number;
}

type Lip = ReadonlyArray<readonly [d: number, y: number]>;

/** Faces meeting at more than this angle meet in an edge; at less, in a curve. */
const CREASE = 1.3;

/** How thick the wall of an open nose is, and what is seen inside of it. */
const LIP = 0.75;
const MOUTH = paint('#2e2c29', 'bare');

/** A point of half a section: how far out it is, how high, and how far back from the tip. */
type Spot = [z: number, y: number, d: number];

/** Half a section `d` back from the tip, from its lowest point to its highest. */
const halfAt = (stations: readonly Station[], d: number): Spot[] => {
  const half = halfSection(stationAt(stations, d));
  return [[0, half[0][1], d], ...half.map(([z, y]): Spot => [z, y, d])];
};

/** The same, drawn in by the thickness of its wall all round, or everywhere but at its foot. */
function within(half: readonly Spot[], deep?: boolean): Spot[] {
  const [low, high] = [half[0][1], half[half.length - 1][1]];
  const [still, wide] = [deep ? low : (low + high) / 2, Math.max(...half.map(([z]) => z))];
  return half.map(([z, y, d]) => [z * (1 - LIP / wide), still + (y - still) * (1 - LIP / (high - still)), d]);
}

/** How far behind the mouth the lines along the body have come back to where they are without a lip. */
const SETTLED = 3;

/**
 * The sections of a nose whose upper lip juts out over its mouth. Every line
 * along the body begins where it comes out from under the edge of the lip, or
 * at the mouth. The first row is the underside of the lip.
 */
function lipped(stations: Station[], cuts: readonly number[], open: number, lip: Lip, deep?: boolean): Spot[][] {
  const [first, last] = [lip[lip.length - 1][0], open + SETTLED];
  const edge = (d: number): number => {
    const i = Math.max(lip.findIndex(([x]) => x <= d), 1);
    const [[x0, y0], [x1, y1]] = [lip[i - 1], lip[i]];
    return y0 + ((y1 - y0) * (d - x0)) / (x1 - x0);
  };
  const begins = halfAt(stations, first).map((_, i) => {
    for (let d = first; d < open; d += 0.02) if (halfAt(stations, d)[i][1] >= edge(d)) return d;
    return open;
  });
  const at = (d: number, i: number): number => (d >= last ? d : begins[i] + ((last - begins[i]) * (d - first)) / (last - first));
  const rows = cuts.map((d) => begins.map((_, i) => halfAt(stations, at(d, i))[i]));
  const rim = within(halfAt(stations, open), deep);
  // from the wall at its sides the mouth passes into the underside of the lip
  const inside = rows[0].map(([z, y, d], i): Spot => {
    const share = Math.min((open - d) / 0.4, 1);
    return [z * 0.96, y - 0.06, open + 0.3].map((v, k) => rim[i][k] + (v - rim[i][k]) * share) as Spot;
  });
  return [inside, ...rows];
}

/** The glass in one side of a car, each pane as an outline of points (d, y), on the right (1) and on the left (-1). */
export type Panes = Readonly<Record<1 | -1, readonly Outline[]>>;
/** What there is behind the windows of a car that is being made: which of the panes are holes, and who furnishes it. */
export type Rooms = (length: number, panes: Panes, hull: Hull) => { holes: Panes; fit: (kit: Car, hull: Hull) => void } | null;
let rooms: Rooms | null = null;
/** Make a car with something behind its windows. Without this they are only drawn on it. */
export function withRooms<T>(furnish: Rooms, make: () => T): T {
  const before = rooms;
  rooms = furnish;
  try {
    return make();
  } finally {
    rooms = before;
  }
}

/**
 * A car shaped by its cross-sections. The paint is laid on from the side, so
 * anything drawn above the outline, such as a windscreen, wraps over the top.
 */
export function buildStreamliner(plan: StreamPlan): Car {
  const { length, stations, wells, open, lip, deep, pits, openings, px = 12 } = plan;
  const kit = new Car();
  const full = stations[stations.length - 1];
  const nosed = stations.length > 1 && stations[0].half < full.half;
  const low = Math.min(...stations.map(footOf));
  const high = Math.max(...stations.map((s) => s.top));

  // at every station, and in between: close together at the tip, where the shape changes fastest
  const first = lip && open ? lip[lip.length - 1][0] : (open ?? stations[0].d);
  const cuts = stations.map((s) => s.d).filter((d) => d >= first);
  if (open && cuts[0] > first) cuts.unshift(first);
  const nose = wells ? stations.find((s) => s.half === full.half && s.top === full.top)!.d : full.d;
  for (let i = 1; nosed && i < 56; i++) {
    const d = first + (nose - first) * (i / 56) ** 1.7;
    if (!stations.some((s) => Math.abs(s.d - d) < 0.4)) cuts.push(d);
  }
  cuts.sort((a, b) => a - b);
  if (full.d < length) cuts.push(length);

  // Each section is closed underneath. The first is drawn once more with no
  // width at all, which closes the front if the nose is a blunt one, or as the
  // edge of the mouth if it is open.
  const rows = lip && open ? lipped(stations, cuts, open, lip, deep) : cuts.map((d) => halfAt(stations, d));
  if (!lip || !open) rows.unshift(open ? within(rows[0], deep) : rows[0].map(([, y, d]) => [0, y, d]));
  const per = rows[0].length;
  const panes: Record<1 | -1, Outline[]> = { [1]: [], [-1]: [] };
  const drawings = bothSides(length, low, high, px, (pen) => plan.side(pen), (pen) => {
    panes[pen.far ? -1 : 1] = pen.panes.map((line) => line.map(([x, y]) => [length - x, y] as const));
  });
  const room = rooms?.(length, panes, new Hull(stations, length));
  ([1, -1] as const).forEach((side, k) => {
    const position: number[] = [];
    const uv: number[] = [];
    // the wall of an open nose meets the outside of it in an edge all round, and is made for itself
    const [edge, skin]: [number[], number[]] = [[], []];
    rows.forEach((row, r) => {
      for (const [z, y, d] of row) {
        position.push(length / 2 - d, y, side * z);
        uv.push(side > 0 ? 1 - d / length : d / length, (y - low) / (high - low));
      }
      if (!r) return;
      const index = open && r === 1 ? edge : skin;
      for (let i = 0; i < per - 1; i++) {
        const [a, b, c, d] = [(r - 1) * per + i, (r - 1) * per + i + 1, r * per + i + 1, r * per + i];
        if (side > 0) index.push(a, b, c, a, c, d);
        else index.push(a, c, b, a, d, c);
      }
    });
    const parts = [edge, skin].filter((index) => index.length).map((index) => {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
      g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
      g.setIndex(index);
      return madeUp(toCreasedNormals(g, CREASE), { nets: [cells(0, index.length / 6 / (per - 1), per - 1, side > 0 ? [0, 5, 2, 1] : [0, 4, 1, 2])], play: SKIN });
    });
    let smooth = parts.length > 1 ? fused(...parts) : parts[0];
    // the two halves meet along the centre line without a crease
    const [p, n] = [smooth.attributes.position, smooth.attributes.normal];
    for (let i = 0; i < p.count; i++) {
      if (Math.abs(p.getZ(i)) > 1e-4) continue;
      const len = Math.hypot(n.getX(i), n.getY(i)) || 1;
      n.setXYZ(i, n.getX(i) / len, n.getY(i) / len, 0);
    }
    if (openings) {
      const back = (x: number): number => length / 2 - x;
      for (const line of openings.sides) smooth = cutOut(smooth, line, (x, y) => [back(x), y], () => true);
      if (openings.top) smooth = cutOut(smooth, openings.top, (x, _, z) => [back(x), Math.abs(z)], (x, y) => y > stationAt(stations, back(x)).belt + 1);
    }
    for (const line of room?.holes[side] ?? []) smooth = cutOut(smooth, line, (x, y) => [length / 2 - x, y], () => true);
    if (!pits) return void kit.paste(drawings[k], smooth);
    const pitted = pits.lines.reduce((skin, line) => cutOut(skin, line, (x, _, z) => [length / 2 - x, Math.abs(z)], (x, y) => y > stationAt(stations, length / 2 - x).belt + (pits.above ?? 1)), smooth);
    kit.afar(pits.until, () => void kit.paste(drawings[k], pitted), () => void kit.paste(drawings[k], smooth));
  });

  const cap = (s: Station): [number, number][] => {
    const right = halfSection(s);
    return [...right, ...right.slice(0, -1).reverse().map(([z, y]): [number, number] => [-z, y])];
  };
  const inner = cap({ ...full, half: full.half * 0.965, top: full.top - 0.4, bottom: full.bottom + 1.4, belt: full.belt });
  const hood = plan.hood ? paint(plan.hood) : M.hood;
  for (const end of nosed ? [-1] : [-1, 1]) {
    const closed = facePolygon(cap(full), length / 2);
    kit.add(plan.endWall ? paint(plan.endWall) : hood, end < 0 ? closed.rotateY(Math.PI) : closed);
    const from = (end * length) / 2;
    if (plan.endWall) kit.add(M.bellows, box(1.6, 12.6, 7.2, from + end * 0.8, full.bottom + 8.3, 0));
    else kit.add(hood, prism(inner, Math.min(from, from + end * 1.55), Math.max(from, from + end * 1.55)));
  }
  if (open) {
    kit.add(MOUTH, facePolygon(cap(stationAt(stations, open)), length / 2 - open - 0.25));
    kit.ahead = first / 2;
  }
  if (!wells) kit.add(M.dark, box(length - (nosed ? full.d * 0.7 : 0) - 4, 1, full.half * 1.5, nosed ? -full.d * 0.3 : 0, full.bottom + 0.9, 0));
  plan.fit(kit, new Hull(stations, length));
  room?.fit(kit, new Hull(stations, length));
  return kit;
}
