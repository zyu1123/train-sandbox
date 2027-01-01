import { BOARD, type Board } from '../board';
import { USUAL, gradeOf } from '../gradient';
import {
  type Layout,
  type PlacedPiece,
  type SceneryItem,
  type TrackPoint,
  pieceTrace,
  portPose,
  snapPose,
} from '../layout';
import { type Pose, pose } from '../math';
import { NO_PORT } from '../path';
import { getDef, isPieceId, sloped } from '../pieces';
import { type Region, besideAt, getSceneryDef, kindIn, lanePose, loosePose, onTheGround, sceneryConflict, tracksidePose } from '../scenery';
import { type Brush, type Size, touched } from '../terrain/brush';
import { Cells } from '../terrain/cells';
import type { Terrain } from '../terrain/field';
import { Ground } from '../terrain/ground';

/** A layout ready to run, with trains to go with it. */
export interface Sample {
  id: string;
  name: string;
  /** What it is and what there is to do on it, for the card in the list. */
  about: string;
  build(): SampleLayout;
}

/** A train of a sample, and where its front starts. */
export interface SampleTrain {
  type: string;
  livery: string;
  cars: number;
  /** The wagons of a goods train, front first, if they are not the usual ones. */
  load?: readonly string[];
  at: TrackPoint & { dir?: 1 | -1 };
}

export interface SampleLayout {
  layout: Layout;
  /** The first of them is the one at the controls. */
  trains: SampleTrain[];
}

export const [EAST, NORTH, WEST, SOUTH] = [0, Math.PI / 2, Math.PI, -Math.PI / 2];

// ---------------------------------------------------------------------------
// Track

/** A piece as it was laid: which of its ends joins the piece before it, and which leads on. */
export interface Laid {
  piece: PlacedPiece;
  via: number;
  out: number;
}

/** Pieces in the order a train meets them, and the open end they leave. */
export interface Run {
  laid: Laid[];
  end: Pose;
}

/** A curve in a plan, such as `L280`, `R391-45-PC` or `HL317`: what comes before the C in the name of the part, which way it bends, and the rest. */
const BEND = /^([HTD]*)([LR])(\d+)(.*)$/;

/**
 * The part that a word of a plan stands for, by which end it joins and which
 * leads on. It is the name of the part, but with L or R in place of the C of
 * a curve, for the way it bends; an angle that is not given is the usual one.
 * Of two tracks in one piece the line is the left one.
 */
function partOf(word: string): [def: string, via: number, out: number] {
  const [, before, side, radius, after] = (!isPieceId(word) && BEND.exec(word)) || [];
  const id = side ? `${before}C${radius}${after || (radius === '541' ? '-15' : '-45')}` : word === 'END' ? 'E70' : word;
  const { kind } = getDef(id);
  if (kind === 'stop') return [id, 0, NO_PORT];
  return side === 'R' ? (kind === 'double' ? [id, 3, 2] : [id, 1, 0]) : [id, 0, 1];
}

/**
 * Lays track by joining pieces end to end, the way a person would, so that a
 * sample also proves that its geometry closes.
 */
export class Track {
  readonly pieces: PlacedPiece[] = [];

  /** Join end `via` of a new piece to the open end at `at`. */
  add(def: string, at: Pose, via = 0): PlacedPiece {
    const piece = { id: `s${this.pieces.length + 1}`, def, pose: snapPose(getDef(def), via, at) };
    this.pieces.push(piece);
    return piece;
  }

  /**
   * Lay a line from an open end: `'S280*3 L317*4'` is three straights and then
   * a half turn to the left. `END` puts buffers there. A `+` after the name of
   * a piece lays it uphill and a `-` downhill, as far as there is anywhere to
   * climb or to fall to, and all of them as steep as the `gradient` says.
   */
  line(from: Pose, plan: string, gradient = USUAL): Run {
    const laid: Laid[] = [];
    let end = from;
    for (const word of plan.split(' ')) {
      const [part, count = '1'] = word.split('*');
      const slope = part.endsWith('+') ? 1 : part.endsWith('-') ? -1 : 0;
      const [def, via, out] = partOf(slope ? part.slice(0, -1) : part);
      for (let i = 0; i < Number(count); i++) {
        const piece = this.add(sloped(getDef(def), via, slope, end.z, gradeOf(gradient)).id, end, via);
        laid.push({ piece, via, out });
        if (out !== NO_PORT) end = portPose(piece, out);
      }
    }
    return { laid, end };
  }

  /** A turnout entered at its toe: `on` is where it leads straight ahead, `off` where it branches. */
  split(hand: 'L' | 'R', at: Pose, size = '541-15'): { piece: PlacedPiece; on: Pose; off: Pose } {
    const piece = this.add(`P${hand}${size}`, at, 0);
    return { piece, on: portPose(piece, 1), off: portPose(piece, 2) };
  }

  /** The same turnout entered by its straight leg: `on` is its toe, and `off` where another track may join. */
  merge(hand: 'L' | 'R', at: Pose, size = '541-15'): { piece: PlacedPiece; on: Pose; off: Pose } {
    const piece = this.add(`P${hand}${size}`, at, 1);
    return { piece, on: portPose(piece, 0), off: portPose(piece, 2) };
  }
}

/**
 * A place for the front of a train, `along` millimetres into the n-th piece of
 * a run. The train faces the way the run leads, or the other way if it is to
 * go `back`.
 */
export function placeOn({ laid }: Run, n: number, along: number, back = false): SampleTrain['at'] {
  const { piece, out } = laid[n];
  const { paths } = getDef(piece.def);
  const path = paths.findIndex((p) => p.a === out || p.b === out);
  const forwards = paths[path].b === out;
  return { piece: piece.id, path, s: forwards ? along : paths[path].len - along, dir: forwards === back ? -1 : 1 };
}

// ---------------------------------------------------------------------------
// The ground

type Spot = readonly [x: number, y: number];

/** What somebody does to the ground: the brush goes from spot to spot, and takes so many seconds from each to the next. One that levels makes it `high`. */
interface Stroke {
  brush: Brush;
  size: Size;
  way: readonly Spot[];
  seconds?: number;
  high?: number;
}

export const shaped = (strokes: readonly Stroke[]): Terrain | undefined =>
  strokes.reduce<Terrain | undefined>((all, { brush, size, way, seconds = 1, high = 0 }) => {
    const [first, ...rest] = way.map(([x, y]) => ({ x, y }));
    let from = first;
    for (const to of rest) {
      all = touched(all, { brush, size, from, to, seconds, start: high });
      from = to;
    }
    return all;
  }, undefined);

/** A line that winds through some spots, as a river does, in steps of about 40 mm. */
export function winding(spots: readonly Spot[]): Spot[] {
  const line: Spot[] = [spots[0]];
  for (let i = 1; i < spots.length; i++) {
    const [a, b] = [spots[i - 1], spots[i]];
    const [before, after] = [spots[i - 2] ?? a, spots[i + 1] ?? b];
    const steps = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 40);
    for (let k = 1; k <= steps; k++) {
      const t = k / steps;
      const on = (axis: 0 | 1): number =>
        a[axis] + (t * (b[axis] - before[axis]) + t * t * (2 * before[axis] - 5 * a[axis] + 4 * b[axis] - after[axis]) + t ** 3 * (3 * a[axis] - before[axis] - 3 * b[axis] + after[axis])) / 2;
      line.push([on(0), on(1)]);
    }
  }
  return line;
}

// ---------------------------------------------------------------------------
// Scenery

/** A small repeatable random-number generator, so that a sample looks the same every time. */
function seeded(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

type Range = readonly [number, number];

/** Things whose middles are further apart than this have nothing to do with each other, nor has a track with what stands so far beside it. */
export const APART = 220;
export const BESIDE = 150;

interface Setting {
  board?: Board;
  /** Where in the world it is, if not in Japan: all that is put on it is taken as it is there. */
  region?: Region;
  /** What has been made of its ground. */
  terrain?: Terrain;
}

/** Dresses a table. Whatever would not fit where it is put is left out. */
export class Stage {
  readonly items: SceneryItem[] = [];
  readonly random: () => number;
  private readonly board: Board;
  /** What a kind of thing is called in the country that the table is in. */
  private readonly local: (kind: string) => string;
  private readonly terrain?: Terrain;
  /** Where all of it stands and the tracks lie, so that not everything has to be looked at for whatever comes next. */
  private readonly near = new Cells<SceneryItem>();
  private readonly tracks = new Cells<PlacedPiece>();
  /** The ground as it is before anything stands on it. */
  private readonly ground: Ground | null;

  constructor(
    private readonly pieces: PlacedPiece[],
    seed: number,
    { board = BOARD, region = 'japan', terrain }: Setting = {},
  ) {
    this.random = seeded(seed);
    this.board = board;
    this.local = (kind) => kindIn(region, kind);
    this.terrain = terrain;
    this.ground = terrain ? new Ground({ board, pieces, scenery: [], terrain }) : null;
    for (const piece of pieces) {
      const { cx, cy, radius } = pieceTrace(piece);
      this.tracks.add(piece, cx, cy, radius + BESIDE);
    }
  }

  put(kind: string, at: Pose | null, variant = this.random()): boolean {
    if (!at) return false;
    const item = { id: `sc${this.items.length + 1}`, kind: this.local(kind), pose: at, variant };
    const { x, y } = at;
    if (sceneryConflict(item, this.tracks.at(x, y), this.near.at(x, y), this.board, this.ground ? (one) => this.ground!.wouldStand(one) : undefined)) return false;
    this.items.push(item);
    this.near.add(item, x, y, APART);
    return true;
  }

  /** The table with everything on it. */
  get layout(): Layout {
    return { board: this.board, pieces: this.pieces, scenery: this.items, ...(this.terrain && { terrain: this.terrain }) };
  }

  /** The same for what goes on top of whatever is there: somebody on a platform, a cart in a field. */
  stand(kind: string, x: number, y: number, h: number, variant?: number): boolean {
    return this.put(kind, loosePose(getSceneryDef(kind), { scenery: this.items }, x, y, h), variant);
  }

  /** Vehicles on the roads, each in the lane that its spot lies in. */
  traffic(kind: string, spots: readonly (readonly [x: number, y: number])[], variant?: number): void {
    for (const [x, y] of spots) this.put(kind, lanePose(this.items, x, y, getSceneryDef(this.local(kind))), variant);
  }

  /** Several of a kind along a line at height `y` on the table, all facing the same way. */
  row(kind: string, xs: readonly number[], y: number, h: number, variants?: readonly number[]): void {
    xs.forEach((x, i) => this.put(kind, pose(x, y, h), variants?.[i]));
  }

  /** The same up and down the table. */
  column(kind: string, x: number, ys: readonly number[], h: number): void {
    for (const y of ys) this.put(kind, pose(x, y, h));
  }

  /**
   * Lengths of platform beside straight track, on the side of the track that
   * (x, y) lies on. The middle ones have a roof if there are enough of them.
   */
  platforms(spots: readonly (readonly [x: number, y: number])[]): void {
    const edge = spots.length > 5 ? 2 : spots.length > 2 ? 1 : 0;
    spots.forEach(([x, y], i) => {
      const roofed = spots.length === 2 ? i === 1 : i >= edge && i < spots.length - edge;
      const kind = roofed ? 'platform-roof' : 'platform';
      this.put(kind, tracksidePose(this.pieces, x, y, getSceneryDef(kind), 40));
    });
  }

  /** Catenary masts along a run, to the left or to the right of the way it leads, wherever it lies on the ground. */
  masts(run: Run, side: 'left' | 'right', every = 140): void {
    let next = every / 2;
    run.laid.forEach(({ piece }, n) => {
      const { path, dir } = placeOn(run, n, 0);
      const track = getDef(piece.def);
      const { len } = track.paths[path];
      const grounded = onTheGround(track, pieceTrace(piece));
      for (; next < len; next += every) {
        if (grounded) this.put('pole', besideAt(piece, { path, s: dir === 1 ? next : len - next }, (dir === 1) === (side === 'left'), getSceneryDef('pole')), 0.5);
      }
      next -= len;
    });
  }

  /**
   * A signal `along` millimetres into the n-th piece of a run, for the trains
   * that go the way it leads, or for those that come `back` along it. It is to
   * the left of them, and has three lamps, or four if it is a `home` signal.
   */
  signal(run: Run, n: number, along: number, { back = false, home = false } = {}): void {
    const { path, s, dir } = placeOn(run, n, along, back);
    const kind = home ? 'signal-home' : 'signal';
    if (!this.put(kind, besideAt(run.laid[n].piece, { path, s }, dir === 1, getSceneryDef(kind)), 0.5)) throw new Error(`no room for a signal ${along} mm into piece ${n}`);
  }

  /** A handful of trees, mostly of one kind, within `spread` of a spot. */
  clump(x: number, y: number, trees: number, spread = 50, conifers = 0.3): void {
    const kind = this.random() < conifers ? 'conifer' : 'tree';
    for (let i = 0; i < trees; i++) {
      const r = 8 + this.random() * (spread - 8);
      const a = this.random() * Math.PI * 2;
      const at = pose(x + r * Math.cos(a), y + r * Math.sin(a), this.random() * Math.PI * 2);
      // trees may touch, but two trunks in one spot would look like one tree
      if (this.near.at(at.x, at.y).some((s) => (s.pose.x - at.x) ** 2 + (s.pose.y - at.y) ** 2 < 12 ** 2)) continue;
      this.put(this.random() < 0.85 ? kind : kind === 'tree' ? 'conifer' : 'tree', at);
    }
  }

  /** Clumps of trees anywhere within a part of the table. */
  woods(x: Range, y: Range, clumps: number, conifers = 0.3): void {
    for (let i = 0; i < clumps; i++) {
      const at = [x, y].map(([lo, hi]) => lo + this.random() * (hi - lo));
      this.clump(at[0], at[1], 3 + Math.floor(this.random() * 4), 50, conifers);
    }
  }
}

/** Evenly spaced numbers from `from` to `to`, both included. */
export function spaced(from: number, to: number, step: number): number[] {
  const count = Math.round((to - from) / step);
  return Array.from({ length: count + 1 }, (_, i) => from + ((to - from) * i) / Math.max(count, 1));
}
