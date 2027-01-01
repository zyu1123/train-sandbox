import { type SceneryItem, type Topology, type TrackPoint, portKey } from './layout';
import { isStraight } from './path';
import { getDef } from './pieces';
import { getSceneryDef } from './scenery';
import { type Hold, type Stretch, PASSING, WIDEST, inTheWay, isOverItself, nearestOnStretch, spotOn, trackBeyond, trackUnder } from './traffic';
import { type Switches, type TrainState, type TurnoutThrow, advance, placeTrain, tooTight, turnedRound } from './train';

/**
 * Where to put a train down among those that are on the table already. It is
 * put where a person would: in a siding or a loop that is free before the line
 * the others run on, on the straight, at a platform, clear of any points, and
 * facing the way it will want to go.
 */

/** A train on the table already: where it is, which way it runs, and what it keeps to itself. */
export interface Other {
  at: TrainState;
  direction: 1 | -1;
  hold: Hold;
}

export interface Berth {
  train: TrainState;
  /** Points that had to be thrown for it. */
  throws: TurnoutThrow[];
  /** It stands clear of every other track, so that the points beside it are free. */
  clear: boolean;
}

/**
 * Why there is no berth: what is free of the track is not long enough for the
 * train, or its curves are too tight, or other trains are in the way. Where
 * somebody points, that is one that stands on the very spot, or `beside` it on
 * a line that is too near.
 */
export type NoBerth = 'short' | 'tight' | 'taken' | 'beside';

/** How far apart the places are that are tried, on the whole table and round a given spot. */
const COARSE = 40;
const FINE = 20;
/** How far from a given spot a train may be put, if it is in somebody's way there and not further along the same track. */
const FURTHER = 1200;
/** How far to follow a line to find out who runs on it and whether it comes to an end. */
const LINE = 8000;
/** Tracks no further apart than this belong together, as the two of a double line. */
const DOUBLE = 45;
/** A train that stands at a platform may be so much further from it than it should. */
const AT_PLATFORM = 3;

const lengthOf = (track: Iterable<Stretch>): number => [...track].reduce((sum, { from, to }) => sum + Math.abs(to - from), 0);

/** The length of track beyond one end of a train until there are points, a crossing, a turntable or the end of the line, or `most` if that is less. */
function runOf(topo: Topology, switches: Switches, train: TrainState, dir: 1 | -1, most: number): number {
  let run = 0;
  for (const { piece, from, to } of trackBeyond(topo, switches, train, dir, most)) {
    const { kind } = getDef(piece.def);
    if (kind === 'turnout' || kind === 'crossing' || kind === 'turntable') break;
    run += Math.abs(to - from);
  }
  return run;
}

/** Does a train stand clear of every other track, so that something could run there? */
export function standsClear(topo: Topology, switches: Switches, train: TrainState, all = allTrack(topo)): boolean {
  const own = new Set(trackUnder(topo, train).map(({ key }) => key));
  // the piece it would go on to is near, of course
  for (const dir of [1, -1] as const) for (const s of trackBeyond(topo, switches, train, dir, 2 * PASSING)) own.add(s.key);
  return inTheWay(topo, train, [{ id: 0, track: all.filter(({ key }) => !own.has(key)), elbow: WIDEST }]) === null;
}

/** Who has a spot already, before any train is put there: one that stands on it, or one on the line beside it. */
function whoHas(topo: Topology, switches: Switches, spot: TrainState, holds: readonly Hold[]): 'taken' | 'beside' | null {
  const [{ piece, path }] = spot.route;
  const here = portKey(piece, path);
  const on = ({ key, from, to }: Stretch): boolean => key === here && spot.front >= Math.min(from, to) && spot.front <= Math.max(from, to);
  if (holds.some(({ track }) => track.some(on))) return 'taken';
  const line = new Set([here]);
  for (const dir of [1, -1] as const) for (const { key } of trackBeyond(topo, switches, spot, dir, 2 * PASSING)) line.add(key);
  const beside = holds.map((hold) => ({ ...hold, track: hold.track.filter(({ key }) => !line.has(key)) }));
  // something has to stand there to be in the way
  const small: TrainState = { ...spot, front: Math.max(spot.front, 1), length: 1 };
  return inTheWay(topo, small, beside) === null ? null : 'beside';
}

/** All the track there is. */
function allTrack(topo: Topology): Stretch[] {
  const out: Stretch[] = [];
  for (const piece of topo.pieces.values()) {
    getDef(piece.def).paths.forEach(({ len }, path) => {
      const whole: TrainState = { route: [{ piece: piece.id, path, dir: 1 }], front: len, length: len };
      out.push(...trackUnder(topo, whole));
    });
  }
  return out;
}

/** The track that the others will come over if they go on as the points are set, or came over, and which way they go there: along the path (1) or against it. */
function linesOf(topo: Topology, switches: Switches, others: readonly Other[]): Map<string, number> {
  const lines = new Map<string, number>();
  for (const { at, direction } of others) {
    const note = (s: Stretch, dir: number): void => {
      if (!lines.has(s.key)) lines.set(s.key, Math.sign(s.to - s.from) * dir * direction);
    };
    for (const s of trackUnder(topo, at)) note(s, 1);
    for (const dir of [1, -1] as const) for (const s of trackBeyond(topo, switches, at, dir, LINE)) note(s, dir);
  }
  return lines;
}

/** Is this a spot on a curve that whoever looks at the track this way cannot go round? */
function onTightCurve(topo: Topology, { piece, path }: TrackPoint): boolean {
  const on = topo.pieces.get(piece);
  return !!on && tooTight(topo, getDef(on.def).paths[path]);
}

/** Which way somebody looks who stands `at` so far along a path and faces along it, or against it if `along` is negative. */
const lookingFrom = (s: Stretch, at: number, along: number): number => spotOn(s, at).h + (along > 0 ? 0 : Math.PI);

/**
 * Turn a train round if it would want to go the other way: out of a siding, or
 * the way the others go round the same ring, or against those on the other
 * track of a double line.
 */
function faced(topo: Topology, switches: Switches, train: TrainState, others: readonly Other[], lines: Map<string, number>): TrainState {
  const bodies = others.flatMap(({ at, direction }) =>
    trackUnder(topo, at).map((s) => ({ x: s.x, y: s.y, way: lookingFrom(s, (s.from + s.to) / 2, Math.sign(s.to - s.from) * direction) })),
  );
  const look = (dir: 1 | -1) => {
    // 1 if the others go the way that suits this train, and -1 if they go the other way
    let [same, beside, length] = [0, 0, 0];
    for (const s of trackBeyond(topo, switches, train, dir, LINE)) {
      const own = Math.sign(s.to - s.from) * dir; // the way it would face there, along the path or against it
      same ||= (lines.get(s.key) ?? 0) * own;
      for (const { x, y, way } of beside ? [] : bodies) {
        const { s: at, dist } = nearestOnStretch(s, x, y);
        if (dist > PASSING && dist < DOUBLE) beside ||= -Math.round(Math.cos(way - lookingFrom(s, at, own)));
      }
      length += Math.abs(s.to - s.from);
    }
    return { same, beside, length };
  };
  const [ahead, behind] = [look(1), look(-1)];
  const ring = Math.min(ahead.length, behind.length) > LINE - 1;
  const verdict = ring ? ahead.same || behind.same || ahead.beside || behind.beside : ahead.length - behind.length;
  return verdict < 0 ? turnedRound(topo, train) : train;
}

/**
 * The best place for a train of a certain length: anywhere on the table, or as
 * near as can be to `near`: with that spot under it, or further along the same
 * track if it would be in the way there.
 */
export function findBerth(
  topo: Topology,
  switches: Switches,
  length: number,
  others: readonly Other[],
  { near, scenery = [] }: { near?: TrackPoint; scenery?: readonly SceneryItem[] } = {},
): Berth | NoBerth {
  const holds = others.map((o) => o.hold);
  const all = allTrack(topo);
  const platforms = scenery.flatMap(({ kind, pose: { x, y } }) => {
    const { sort, trackside, footprint, level = 0 } = getSceneryDef(kind);
    return sort === 'platform' && trackside && footprint.shape === 'rect' ? [{ x, y, level, long: footprint.w, off: trackside.offset + AT_PLATFORM }] : [];
  });
  const lines = linesOf(topo, switches, others);

  let why: NoBerth = 'short';
  let best: (Berth & { cost: number }) | null = null;
  const clearNow = (): boolean => !!best?.clear;
  /** Lower is better. What takes long to find out is left to the end, for those that could still win. */
  const consider = (train: TrainState, throws: TurnoutThrow[], cost: number): void => {
    if (best && cost >= best.cost) return;
    if (inTheWay(topo, train, holds) !== null) {
      if (!near) why = 'taken';
      return;
    }
    if (isOverItself(topo, train)) return;
    const under = trackUnder(topo, train);
    if (!near) {
      if (under.some(({ key }) => lines.has(key))) cost += 300;
      cost += (100 * lengthOf(under.filter(({ path }) => !isStraight(path)))) / length;
      const beside = platforms
        .filter(({ x, y, level, off }) => under.some((s) => Math.abs(s.piece.pose.z - level) < 1 && Math.hypot(s.x - x, s.y - y) < s.radius + off && nearestOnStretch(s, x, y).dist < off))
        .reduce((sum, { long }) => sum + long, 0);
      cost += 80 * (1 - Math.min(beside / length, 1));
      const [ahead, behind] = [1, -1].map((dir) => runOf(topo, switches, train, dir as 1 | -1, 400));
      cost += Math.abs(ahead - behind) / 10;
      if (best && cost >= best.cost) return;
    }
    const clear = standsClear(topo, switches, train, all);
    if (!clear) cost += 1000;
    if (!best || cost < best.cost) best = { train, throws, clear, cost };
  };

  if (near) {
    const first = placeTrain(topo, switches, near, length);
    if (!first) return onTightCurve(topo, near) ? 'tight' : 'short';
    /** So much further on than with its front there. Says whether there is any more track that way. */
    const at = (on: number): boolean => {
      const { train, blocked, throws } = advance(topo, switches, first.train, on);
      consider(train, [...first.throws, ...throws], Math.abs(on - length / 2));
      return !blocked;
    };
    const spot: TrainState = { route: [{ piece: near.piece, path: near.path, dir: 1 }], front: near.s, length: 0 };
    const has = whoHas(topo, switches, spot, holds);
    if (has === 'taken') return has;
    why = has ?? 'short';
    // with a hundred wagons there are so many places that it does not have to be exactly the nearest one
    const step = Math.max(FINE, length / 200);
    for (let on = 0; on <= length && at(on); on += step);
    for (const dir of clearNow() ? [] : ([1, -1] as const)) {
      const most = runOf(topo, switches, spot, dir, FURTHER);
      for (let on = Math.min(step, most); on && at(dir > 0 ? length + on : -on) && on < most; on = Math.min(on + step, most));
    }
  } else {
    for (const piece of topo.pieces.values()) {
      getDef(piece.def).paths.forEach((track, path) => {
        const { len } = track;
        if (tooTight(topo, track) && why === 'short') why = 'tight';
        const at = (s: number): void => {
          const placed = placeTrain(topo, switches, { piece: piece.id, path, s }, length);
          if (placed) consider(placed.train, placed.throws, 0);
        };
        for (let s = Math.min(COARSE, len); s <= len; s += COARSE) at(s);
        // a siding may be just long enough for it, right up to the buffers
        if (len % COARSE && !topo.joints.has(portKey(piece.id, track.b))) at(len);
      });
    }
  }
  const found = best as (Berth & { cost: number }) | null; // it is set in `consider`, which the compiler does not see
  if (!found) return why;
  return { train: faced(topo, switches, found.train, others, lines), throws: found.throws, clear: found.clear };
}
