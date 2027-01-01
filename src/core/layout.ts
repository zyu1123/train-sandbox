import type { Board } from './board';
import { DEG, type Pose, compose, isAlike, meet, normAngle, pose, seenFrom } from './math';
import { type PathDef, nearestOnPath, pathPoseAt } from './path';
import { type PieceDef, type System, getDef } from './pieces';
import type { WaySpot } from './roads/course';
import type { Terrain } from './terrain/field';

export interface PlacedPiece {
  id: string;
  def: string;
  /** Where the piece's own frame sits on the layout. */
  pose: Pose;
}

/** Something standing on the table that is not track: a tree, a house, a platform. */
export interface SceneryItem {
  id: string;
  kind: string;
  /** Where its origin stands and how it is turned. Its front is on its own +y side. */
  pose: Pose;
  /** 0 to 1. Picks among the looks an item of this kind can have: size, colours, storeys. */
  variant: number;
  /** The spots that a road leads through which somebody has drawn, in the item's own frame. */
  way?: readonly WaySpot[];
}

/** Does it stand beside the track and tell the trains whether they may go on? */
export const isSignal = ({ kind }: Pick<SceneryItem, 'kind'>): boolean => kind === 'signal' || kind === 'signal-home';

export interface Layout {
  /** The table that all of it stands on. */
  board: Board;
  pieces: PlacedPiece[];
  scenery: SceneryItem[];
  /** What somebody has made of its ground. Not there as long as that is level. */
  terrain?: Terrain;
}

/** Is there nothing at all on a table, and its ground as it came? */
export const isBare = ({ pieces, scenery, terrain }: Layout): boolean => !pieces.length && !scenery.length && !terrain;

export interface PortRef {
  piece: string;
  port: number;
}

/** A port with nothing joined to it. The heading points out of its piece. */
export interface FreePort {
  ref: PortRef;
  pose: Pose;
  /** What goes together with it: an end of the same system. */
  joint: System;
}

/** A spot on the track: `s` millimetres along one path of one piece. */
export interface TrackPoint {
  piece: string;
  path: number;
  s: number;
}

/** What is joined to what. Worked out from where the pieces lie, never stored. */
export interface Topology {
  pieces: Map<string, PlacedPiece>;
  /** portKey → the port joined to it; every joint appears in both directions. */
  joints: Map<string, PortRef>;
  freePorts: FreePort[];
  /** The signals beside it. Which track each of them is for is worked out in signals.ts. */
  signals: readonly SceneryItem[];
  /** The radius of the tightest curve that whoever looks at the track this way can go round, and of the tightest that is not `sharp` to it. All of them unless given: see `trackFor`. */
  least?: number;
  easy?: number;
  /** How much room whoever looks at the track this way takes up to either side of a straight line. Not known unless given. */
  elbow?: number;
}

/**
 * How far apart two ports may be and still count as joined. Real sectional
 * track has about this much play, and it is what lets a passing loop close
 * even though its two sides differ in length by a few hundredths of a millimetre.
 */
export const JOIN_DIST = 1;
export const JOIN_ANGLE = 2 * DEG;
const JOIN_HEIGHT = 0.5;

export const portKey = (piece: string, port: number): string => `${piece}:${port}`;

export function portPose(piece: PlacedPiece, port: number): Pose {
  return compose(piece.pose, getDef(piece.def).ports[port].pose);
}

/** The middle of the track of a piece, or of the first of them. */
export function midOf(piece: PlacedPiece): Pose {
  const [path] = getDef(piece.def).paths;
  return compose(piece.pose, pathPoseAt(path, path.len / 2));
}

/** All the ends of a piece. */
export const endsOf = (piece: PlacedPiece): FreePort[] =>
  getDef(piece.def).ports.map(({ joint }, port) => ({ ref: { piece: piece.id, port }, pose: portPose(piece, port), joint }));

/** Are these two ends joined to each other, lying as they do? */
export const canJoin = (a: FreePort, b: FreePort): boolean => a.joint === b.joint && doMeet(a, b);

/** Do they lie against each other? They are not joined for all that if one of them is T and the other K. */
export function doMeet(a: FreePort, b: FreePort): boolean {
  if (a.ref.piece === b.ref.piece) return false;
  const dx = a.pose.x - b.pose.x;
  const dy = a.pose.y - b.pose.y;
  if (dx * dx + dy * dy > JOIN_DIST * JOIN_DIST) return false;
  if (Math.abs(a.pose.z - b.pose.z) > JOIN_HEIGHT) return false;
  // joined ports face each other
  return Math.abs(normAngle(a.pose.h - b.pose.h + Math.PI)) <= JOIN_ANGLE;
}

/**
 * What is joined to what on a table. `before` is what it was like until now: a
 * tree that is put down beside the track changes nothing about it, and so
 * everything that was found out by the topology still holds and stays the same.
 */
export function buildTopology(layout: Pick<Layout, 'pieces'> & Partial<Pick<Layout, 'scenery'>>, before?: { layout: Layout; topo: Topology }): Topology {
  const signals = (layout.scenery ?? []).filter(isSignal);
  if (before?.layout.pieces !== layout.pieces) return { ...joinUp(layout.pieces), signals };
  return isAlike(before.topo.signals, signals) ? before.topo : { ...before.topo, signals };
}

/** The part of it that comes of the track alone. */
type Joined = Pick<Topology, 'pieces' | 'joints' | 'freePorts'>;

/** What came of the last track: more than one asks about it after a change. */
let last: { track: readonly PlacedPiece[]; count: number; joined: Joined } | null = null;

function joinUp(track: readonly PlacedPiece[]): Joined {
  if (last?.track !== track || last.count !== track.length) last = { track, count: track.length, joined: joinAnew(track) };
  return last.joined;
}

function joinAnew(track: readonly PlacedPiece[]): Joined {
  const pieces = new Map<string, PlacedPiece>();
  const ports: FreePort[] = [];
  for (const piece of track) {
    pieces.set(piece.id, piece);
    ports.push(...endsOf(piece));
  }

  // Ports close enough to join always fall in the same or a neighbouring cell.
  const cell = JOIN_DIST * 2;
  const grid = new Map<string, number[]>();
  const joints = new Map<string, PortRef>();
  const joined = new Array<boolean>(ports.length).fill(false);

  ports.forEach((port, i) => {
    const cx = Math.floor(port.pose.x / cell);
    const cy = Math.floor(port.pose.y / cell);
    let partner = -1;
    for (let dx = -1; dx <= 1 && partner < 0; dx++) {
      for (let dy = -1; dy <= 1 && partner < 0; dy++) {
        for (const j of grid.get(`${cx + dx},${cy + dy}`) ?? []) {
          if (!joined[j] && canJoin(ports[j], port)) {
            partner = j;
            break;
          }
        }
      }
    }
    if (partner >= 0) {
      joined[i] = joined[partner] = true;
      const other = ports[partner];
      joints.set(portKey(port.ref.piece, port.ref.port), other.ref);
      joints.set(portKey(other.ref.piece, other.ref.port), port.ref);
    }
    const key = `${cx},${cy}`;
    const bucket = grid.get(key);
    if (bucket) bucket.push(i);
    else grid.set(key, [i]);
  });

  return { pieces, joints, freePorts: ports.filter((_, i) => !joined[i]) };
}

/**
 * Where a piece must sit for its port `port` to join an open end at `target`
 * (a pose whose heading points out of the track already there). The piece then
 * extends from `target` in the direction of that heading.
 */
export function snapPose(def: PieceDef, port: number, target: Pose): Pose {
  return meet(def.ports[port].pose, target);
}

/**
 * The open end nearest to where somebody points. (x, y) is where their line of
 * sight meets the table, and `lean` how far it is from there, for each
 * millimetre above the table, to where the same line passes at that height: an
 * end up on a viaduct is pointed at where it is seen, not at the ground below.
 */
export function nearestFreePort(free: FreePort[], x: number, y: number, radius: number, lean = { x: 0, y: 0 }): FreePort | null {
  let best: FreePort | null = null;
  let bestD = radius * radius;
  for (const port of free) {
    const d = (port.pose.x - x - lean.x * port.pose.z) ** 2 + (port.pose.y - y - lean.y * port.pose.z) ** 2;
    if (d <= bestD) {
      best = port;
      bestD = d;
    }
  }
  return best;
}

// ---------------------------------------------------------------------------
// Where a piece runs, as points on the table

/** The points are at most this far apart, and there is always one in the middle of a path. */
const SAMPLE_STEP = 5;

/** Points along every path of a piece, in layout coordinates, as [x0, y0, x1, y1, …], and how high each of them is. Those nearer than `endMargin` to an end are left out. After them come those along its walls. */
export function samplePiece(piece: PlacedPiece, endMargin: number): { points: number[]; heights: number[] } {
  const points: number[] = [];
  const heights: number[] = [];
  const { paths, walls = [] } = getDef(piece.def);
  for (const path of paths) {
    const n = 2 * Math.ceil(path.len / SAMPLE_STEP / 2);
    // a piece too short for its margins still has its middle
    const margin = Math.min(endMargin, path.len / 2);
    for (let i = 0; i <= n; i++) {
      const s = (path.len * i) / n;
      if (s < margin || s > path.len - margin) continue;
      const w = compose(piece.pose, pathPoseAt(path, s));
      points.push(w.x, w.y);
      heights.push(w.z);
    }
  }
  for (const [from, to] of walls) {
    const n = Math.ceil(Math.hypot(to.x - from.x, to.y - from.y) / SAMPLE_STEP);
    for (let i = 0; i <= n; i++) {
      const w = compose(piece.pose, pose(from.x + ((to.x - from.x) * i) / n, from.y + ((to.y - from.y) * i) / n));
      points.push(w.x, w.y);
      heights.push(w.z);
    }
  }
  return { points, heights };
}

/** The centre lines of a piece as sampled points [x0, y0, x1, y1, …], and a circle that holds them all. */
export interface Trace {
  points: number[];
  /** The height of each of the points above the table. */
  heights: number[];
  cx: number;
  cy: number;
  radius: number;
}

const traces = new WeakMap<PlacedPiece, Trace>();

export function pieceTrace(piece: PlacedPiece): Trace {
  let f = traces.get(piece);
  if (!f) {
    const { points, heights } = samplePiece(piece, 0);
    let minX = Infinity;
    let minY = Infinity;
    let maxX = -Infinity;
    let maxY = -Infinity;
    for (let i = 0; i < points.length; i += 2) {
      minX = Math.min(minX, points[i]);
      maxX = Math.max(maxX, points[i]);
      minY = Math.min(minY, points[i + 1]);
      maxY = Math.max(maxY, points[i + 1]);
    }
    f = {
      points,
      heights,
      cx: (minX + maxX) / 2,
      cy: (minY + maxY) / 2,
      radius: Math.hypot(maxX - minX, maxY - minY) / 2,
    };
    traces.set(piece, f);
  }
  return f;
}

// ---------------------------------------------------------------------------
// Picking: which spot on the track is nearest to a point on the table?

/**
 * The spot on a piece nearest to a point on the table. `accept` can rule
 * paths out, for callers that only want, say, the straight ones.
 */
export function nearestOnPiece(
  piece: PlacedPiece,
  x: number,
  y: number,
  accept?: (path: PathDef) => boolean,
): TrackPoint & { dist: number } {
  const own = seenFrom(piece.pose, x, y);
  let best = { piece: piece.id, path: 0, s: 0, dist: Infinity };
  getDef(piece.def).paths.forEach((path, index) => {
    if (accept && !accept(path)) return;
    const hit = nearestOnPath(path, own.x, own.y);
    if (hit.dist < best.dist) best = { piece: piece.id, path: index, s: hit.s, dist: hit.dist };
  });
  return best;
}

/** The spot on any piece nearest to a point on the table, if there is track within `reach` of it. */
export function nearestTrackPoint(pieces: Iterable<PlacedPiece>, x: number, y: number, reach: number): TrackPoint | null {
  let best: (TrackPoint & { dist: number }) | null = null;
  for (const piece of pieces) {
    const f = pieceTrace(piece);
    if (Math.hypot(x - f.cx, y - f.cy) > f.radius + reach) continue;
    const hit = nearestOnPiece(piece, x, y);
    if (hit.dist <= reach && (!best || hit.dist < best.dist)) best = hit;
  }
  return best && { piece: best.piece, path: best.path, s: best.s };
}
