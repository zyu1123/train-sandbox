import { type PlacedPiece, type Topology, pieceTrace, portKey } from './layout';
import { type Pose, clamp, compose, isAlike, seenFrom } from './math';
import { type PathDef, isStraight, nearestOnPath, pathPoseAt } from './path';
import { getDef } from './pieces';
import { perSetting } from './setting';
import { type Seg, type Switches, type TrainState, type TurnoutThrow, neighbour, segLength } from './train';

/**
 * Several trains on one table. Each of them holds the track that it stands on
 * and as much of the track ahead of it as it needs to stop, and no other goes
 * where it would be in the way of that. This one rule keeps a train behind the
 * one it follows, lets one at a time over a crossing or into a set of points,
 * first come first served, and stops two that meet head on. It goes by where
 * the track lies on the table and not by how it is joined, so that it also
 * holds for tracks that only pass near each other.
 *
 * Where tracks cross or part they are too near to each other for a stretch. A
 * train takes such a stretch as a whole or stops before it. If two could each
 * take a part of it, neither would ever get any further.
 */

/**
 * Two trains have room to pass where the middles of their tracks are this far
 * apart. The widest vehicles are 21 mm wide, and on the curves that lead out of
 * a set of points their ends and middles swing out by 3 mm more. Parallel
 * tracks lie 37 mm apart.
 */
export const PASSING = 30;

/**
 * Side by side on the straight, where nothing swings out, they have room with
 * less than that between them: with no more than what either of them takes up
 * to its side. That is known of a train if it is given with it, and this is the
 * most that it is for any of them. Whoever lays the sidings of a yard by eye
 * lays them as near to each other as they will go.
 */
export const WIDEST = 11.6;
/** So far from the nearest curve no vehicle swings out any more. */
const CALM = 90;

/** Tracks this far apart in height have nothing to do with each other: the one passes over the other. */
const LEVELS_APART = 30;
/** How far on to look again for a line that is overhead, or underneath, here. */
const OVERHEAD = 10;

/** Millimetres that are there or missing only because of rounding. */
export const ROUNDING = 0.01;

/** A part of one path of a piece of track, run over from `from` to `to`, both measured along the path. */
export interface Stretch {
  piece: PlacedPiece;
  /** Which path of the piece it is, what that looks like, and what it is called on this table. */
  index: number;
  path: PathDef;
  key: string;
  from: number;
  to: number;
  /** A circle on the table that holds all of it. */
  x: number;
  y: number;
  radius: number;
  /** The points at its beginning lie against whoever comes this way, and have to be thrown like this. */
  against?: TurnoutThrow;
}

/** The same stretch run over the other way. */
const reversed = (here: Stretch): Stretch => ({ ...here, from: here.to, to: here.from });

/** The paths of a piece from end to end, each of them forth and back. Nearly all of the track that a train stands on or looks at is made up of these, and they stay as they are. */
const known = new WeakMap<PlacedPiece, (readonly [forth: Stretch, back: Stretch])[]>();

/** All of a path, as it is run over by whoever goes along it, or the other way if `dir` is -1. */
function wholeOf({ pieces }: Topology, { piece: id, path: index }: Pick<Seg, 'piece' | 'path'>, dir: 1 | -1): Stretch {
  const piece = pieces.get(id);
  if (!piece) throw new Error(`a train stands on a piece that is gone: ${id}`);
  let paths = known.get(piece);
  if (!paths) {
    paths = getDef(piece.def).paths.map((path, index) => {
      const { x, y } = compose(piece.pose, pathPoseAt(path, path.len / 2));
      const forth: Stretch = { piece, index, path, key: portKey(id, index), from: 0, to: path.len, x, y, radius: path.len / 2 };
      return [forth, reversed(forth)] as const;
    });
    known.set(piece, paths);
  }
  return paths[index][dir > 0 ? 0 : 1];
}

/** What lies between two spots of a stretch, `a` and `b` millimetres after its beginning. */
export function partOf(whole: Stretch, a: number, b: number): Stretch {
  if (!a && b === Math.abs(whole.to - whole.from)) return whole;
  const { piece, path } = whole;
  const forth = Math.sign(whole.to - whole.from);
  const [from, to] = [whole.from + forth * a, whole.from + forth * b];
  const { x, y } = compose(piece.pose, pathPoseAt(path, (from + to) / 2));
  return { ...whole, from, to, x, y, radius: (b - a) / 2 };
}

/** What lies under a train is asked for several times while it stands there. */
const under = new WeakMap<TrainState, { pieces: Topology['pieces']; track: readonly Stretch[] }>();

/** The track under a train, from its rear to its front. */
export function trackUnder(topo: Topology, train: TrainState): readonly Stretch[] {
  const { pieces } = topo;
  const asked = under.get(train);
  if (asked?.pieces === pieces) return asked.track;
  const { route, front, length } = train;
  const track: Stretch[] = [];
  let start = 0; // of the piece, along the route
  for (const seg of route) {
    if (!pieces.has(seg.piece)) continue;
    const here = wholeOf(topo, seg, seg.dir);
    const { len } = here.path;
    const [a, b] = [Math.max(front - length - start, 0), Math.min(front - start, len)];
    if (b > a) track.push(partOf(here, a, b));
    start += len;
  }
  under.set(train, { pieces, track });
  return track;
}

/** All of the next piece, as whoever runs on from the end of a stretch comes over it with the points as they are set. */
const onward = perSetting((topo, switches, { piece, index, from, to }: Stretch): { here: Stretch; against?: TurnoutThrow } | null => {
  const next = neighbour(topo, switches, { piece: piece.id, path: index, dir: to > from ? 1 : -1 }, 'front');
  return next && { here: wholeOf(topo, next.seg, next.seg.dir), against: next.throw };
});

/**
 * The track beyond the front of a train, or behind its rear if `dir` is -1:
 * where it would go with the points as they are set, for `length` millimetres
 * or as far as there is any.
 */
export function* trackBeyond(topo: Topology, switches: Switches, train: TrainState, dir: 1 | -1, length: number): Generator<Stretch> {
  const { route, front } = train;
  const ahead = dir > 0;
  const seg = route[ahead ? route.length - 1 : 0];
  let here = wholeOf(topo, seg, seg.dir === dir ? 1 : -1);
  // how much of the first piece the end of the train has already come over
  let done = ahead ? front - route.slice(0, -1).reduce((sum, s) => sum + segLength(topo, s), 0) : here.path.len - (front - train.length);
  let against: TurnoutThrow | undefined;
  for (let left = length; ; ) {
    const end = Math.min(done + left, here.path.len);
    const part = partOf(here, done, end);
    yield against ? { ...part, against } : part;
    left -= end - done;
    // or a bit too short to be there would lie at the beginning of the next piece
    if (left <= ROUNDING) return;
    const next = onward(topo, switches, here);
    if (!next) return;
    ({ here, against } = next);
    done = 0;
  }
}

/** The track that one train keeps to itself. */
export interface Hold {
  /** The number of the train. */
  id: number;
  track: readonly Stretch[];
  /** How much room the train takes up to either side of a straight line, if that is known. */
  elbow?: number;
}

/** What a train holds: the track under it, and `claim` millimetres of what lies ahead of it, or of what lies behind it if that is negative. */
export const holdOf = (topo: Topology, switches: Switches, id: number, train: TrainState, claim: number): Hold => ({
  id,
  track: [...trackUnder(topo, train), ...(claim ? trackBeyond(topo, switches, train, claim > 0 ? 1 : -1, Math.abs(claim)) : [])],
  elbow: topo.elbow,
});

/** The spot at `s` along the path of a stretch, facing along the path. */
export const spotOn = ({ piece, path }: Stretch, s: number): Pose => compose(piece.pose, pathPoseAt(path, s));

/** How far a point on the table is from the nearest spot of a stretch, and how far along the path that is. */
export function nearestOnStretch({ piece, path, from, to }: Stretch, x: number, y: number): { s: number; dist: number } {
  const own = seenFrom(piece.pose, x, y);
  return nearestOnPath(path, own.x, own.y, Math.min(from, to), Math.max(from, to));
}

/** From where to where: millimetres along a path, or ahead of a train. */
export type Span = [from: number, to: number];

/** How far apart the spots are at which a path is tested for other track beside it. */
const FINE = 2;
/** What can be reached from a spot in so few millimetres is the line that it is on, and not another one beside it. */
const OWN_LINE = 2 * PASSING;

/** The parts of paths that can be reached from a spot by going `left` millimetres on, whichever way the points lie. */
function* reached(topo: Topology, piece: PlacedPiece, index: number, s: number, dir: 1 | -1, left: number): Generator<{ key: string; span: Span }> {
  const path = getDef(piece.def).paths[index];
  const end = clamp(s + dir * left, 0, path.len);
  yield { key: portKey(piece.id, index), span: [Math.min(s, end), Math.max(s, end)] };
  const rest = left - Math.abs(end - s);
  const joined = rest > ROUNDING ? topo.joints.get(portKey(piece.id, dir > 0 ? path.b : path.a)) : undefined;
  const next = joined && topo.pieces.get(joined.piece);
  if (!joined || !next) return;
  for (const [i, { a, b, len }] of getDef(next.def).paths.entries()) {
    if (a === joined.port) yield* reached(topo, next, i, 0, 1, rest);
    else if (b === joined.port) yield* reached(topo, next, i, len, -1, rest);
  }
}

/** How far it is from an end of a piece to the nearest curve beyond it, whichever way the points lie, or `most` if that is less. */
function toCurve(topo: Topology, piece: PlacedPiece, port: number, most: number): number {
  const joined = most > 0 ? topo.joints.get(portKey(piece.id, port)) : undefined;
  const next = joined && topo.pieces.get(joined.piece);
  if (!joined || !next) return Math.max(most, 0);
  const ways = getDef(next.def).paths.filter(({ a, b }) => a === joined.port || b === joined.port);
  return Math.min(...ways.map((path) => (isStraight(path) ? path.len + toCurve(topo, next, path.a === joined.port ? path.b : path.a, most - path.len) : 0)), most);
}

/** The part of a path on which nothing swings out, because it is straight for a good way before and after it. */
function findCalm(topo: Topology, piece: PlacedPiece, index: number): Span | null {
  const path = getDef(piece.def).paths[index];
  if (!isStraight(path)) return null;
  const [from, to] = [CALM - toCurve(topo, piece, path.a, CALM), path.len - (CALM - toCurve(topo, piece, path.b, CALM))];
  return to > from ? [from, to] : null;
}

/** The pieces out of a row that lie no farther than `reach` from one of them, itself included, by the circles that hold them. */
function piecesNear(all: Iterable<PlacedPiece>, piece: PlacedPiece, reach: number): PlacedPiece[] {
  const own = pieceTrace(piece);
  const near: PlacedPiece[] = [];
  for (const other of all) {
    const { cx, cy, radius } = pieceTrace(other);
    if (Math.hypot(cx - own.cx, cy - own.cy) <= own.radius + radius + reach) near.push(other);
  }
  return near;
}

/** Where a path is too near to track that is not a part of its own line, for trains to be on both. `around` are the pieces that may have to do with it. */
function findShared(topo: Topology, piece: PlacedPiece, index: number, around: readonly PlacedPiece[]): Span[] {
  const path = getDef(piece.def).paths[index];
  const beside = piecesNear(around, piece, PASSING).flatMap((other) => {
    const { paths, places } = getDef(other.def);
    // of the ways over a turntable there is only the one that its bridge lies on
    if (other === piece && places) return [];
    return paths.flatMap((p, i) => {
      if (other === piece && i === index) return [];
      const [here, there] = [{ piece, index }, { piece: other, index: i }];
      return [{ piece: other, path: p, key: portKey(other.id, i), room: roomBeside(topo, here, there, apart(here, there), 2 * WIDEST) }];
    });
  });

  const isShared = (s: number): boolean => {
    const { x, y, z } = compose(piece.pose, pathPoseAt(path, s));
    let line: { key: string; span: Span }[] | null = null;
    return beside.some((other) => {
      const at = seenFrom(other.piece.pose, x, y);
      const near = nearestOnPath(other.path, at.x, at.y);
      if (near.dist >= PASSING || isIn(other.room, s, near.s)) return false;
      // a line that passes over this one, or under it, shares nothing with it
      if (Math.abs(other.piece.pose.z + pathPoseAt(other.path, near.s).z - z) >= LEVELS_APART) return false;
      line ??= [...reached(topo, piece, index, s, 1, OWN_LINE), ...reached(topo, piece, index, s, -1, OWN_LINE)];
      const mine = line.filter(({ key }) => key === other.key).map(({ span }) => span);
      if (!mine.length) return true;
      // the rest of it, before and after what belongs to this line
      const [from, to] = [Math.min(...mine.map(([a]) => a)), Math.max(...mine.map(([, b]) => b))];
      return [[0, from], [to, other.path.len]].some(([a, b]) => b > a && nearestOnPath(other.path, at.x, at.y, a, b).dist < PASSING);
    });
  };

  const out: Span[] = [];
  const steps = Math.ceil(path.len / FINE);
  for (let i = 0; i <= steps; i++) {
    if (!isShared((path.len * i) / steps)) continue;
    // it begins and ends somewhere between two of the spots
    join(out, [(path.len * Math.max(i - 1, 0)) / steps, (path.len * Math.min(i + 1, steps)) / steps], 0);
  }
  return out;
}

/** Add a span to a row of them, or to the last one if there is no more than `gap` between the two. */
export function join(row: Span[], [from, to]: Span, gap: number): void {
  const last = row.at(-1);
  if (last && from <= last[1] + gap) last[1] = Math.max(last[1], to);
  else row.push([from, to]);
}

/** What was found out about the paths of a piece from what lay around it: where each of them is too near to other track, and where it is calm. */
interface Place {
  around: readonly PlacedPiece[];
  shared: Span[][];
  calm: (Span | null)[];
}

/** By the pieces that lie there, which are the same however tight a curve somebody can go round. */
const places = new WeakMap<Topology['pieces'], Map<string, Place>>();
const lastPlace = new WeakMap<PlacedPiece, Place>();

/** What lies farther from a piece than this has no part in any of that: the line that it is on is followed no farther, and an end needs no more room than the rest of it to be joined to another. */
const AROUND = Math.max(OWN_LINE, CALM) + 5;

/** All of it is looked for only once, and again only if something has changed around the piece: whoever lays track lays it in one place, and the rest of the table stays as it is. */
function placeOf(topo: Topology, piece: PlacedPiece): Place {
  let known = places.get(topo.pieces);
  if (!known) places.set(topo.pieces, (known = new Map()));
  let found = known.get(piece.id);
  if (!found) {
    const around = piecesNear(topo.pieces.values(), piece, AROUND);
    const last = lastPlace.get(piece);
    found = last && isAlike(last.around, around) ? last : { around, shared: [], calm: [] };
    lastPlace.set(piece, found);
    known.set(piece.id, found);
  }
  return found;
}

function sharedOn(topo: Topology, { piece, index }: Stretch): Span[] {
  const { shared, around } = placeOf(topo, piece);
  return (shared[index] ??= findShared(topo, piece, index, around));
}

function calmOn(topo: Topology, { piece, index }: Pick<Stretch, 'piece' | 'index'>): Span | null {
  const { calm } = placeOf(topo, piece);
  if (calm[index] === undefined) calm[index] = findCalm(topo, piece, index);
  return calm[index];
}

/** Where two lines run side by side with room for a train on either: from where to where along the one path, and along the other. */
interface Room {
  here: Span;
  there: Span;
}

const isWithin = ([from, to]: Span, s: number): boolean => s > from - ROUNDING && s < to + ROUNDING;
const isIn = (room: Room | null | undefined, here: number, there: number): boolean => !!room && isWithin(room.here, here) && isWithin(room.there, there);

/** How far apart the lines are that two straight paths lie on, where they are nearest to each other. Nothing if they cross. */
function apart(a: Pick<Stretch, 'piece' | 'index'>, b: Pick<Stretch, 'piece' | 'index'>): number {
  const [mine, theirs] = [a, b].map(({ piece, index }) => {
    const path = getDef(piece.def).paths[index];
    return [0, path.len].map((s) => compose(piece.pose, pathPoseAt(path, s)));
  });
  const [from, to] = theirs.map(({ x, y }) => (y - mine[0].y) * Math.cos(mine[0].h) - (x - mine[0].x) * Math.sin(mine[0].h));
  return from * to > 0 ? Math.min(Math.abs(from), Math.abs(to)) : 0;
}

/** Where there is room for a train on each of two paths that lie `between` millimetres apart, if they need so much. Null if there is none anywhere. */
function roomBeside(topo: Topology, a: Pick<Stretch, 'piece' | 'index'>, b: Pick<Stretch, 'piece' | 'index'>, between: number, need: number): Room | null {
  if (between < need - ROUNDING) return null;
  const [here, there] = [calmOn(topo, a), calmOn(topo, b)];
  return here && there ? { here, there } : null;
}

/** How far something can go, and the number of the train that is in its way there. Null if it is not a train that ends it. */
export interface Way {
  room: number;
  by: number | null;
}

/** The shortest step of the search, so that it comes to an end where a track draws near slowly. */
const STEP = 1;

/** A stretch that somebody holds, the number of that train, and where there is room for another one beside it. */
interface Held {
  id: number;
  track: Stretch;
  room?: Room | null;
}

/** How far along a stretch one comes too near to what others hold, and to whom. Null if that happens nowhere. */
function closeTo(here: Stretch, near: readonly Held[]): { room: number; by: number } | null {
  const length = Math.abs(here.to - here.from);
  const forth = Math.sign(here.to - here.from);
  // What is so many millimetres away cannot be reached in fewer, so that much can be skipped.
  let last = { at: 0, dist: Infinity };
  for (let at = 0; ; ) {
    const s = here.from + forth * at;
    const { x, y, z } = spotOn(here, s);
    let [dist, by] = [Infinity, 0];
    for (const { id, track, room } of near) {
      const hit = nearestOnStretch(track, x, y);
      // a train overhead, or underneath, is in nobody's way, nor is one that has room beside this
      let d = Math.abs(spotOn(track, hit.s).z - z) >= LEVELS_APART ? Math.max(hit.dist, PASSING + OVERHEAD) : hit.dist;
      if (d < PASSING && isIn(room, s, hit.s)) d = PASSING;
      if (d < dist) [dist, by] = [d, id];
    }
    if (dist < PASSING - ROUNDING) {
      const part = last.dist === Infinity ? 1 : (last.dist - PASSING) / (last.dist - dist);
      return { room: last.at + (at - last.at) * part, by };
    }
    if (at >= length) return null;
    last = { at, dist: Math.max(dist, PASSING) };
    at = Math.min(at + Math.max(dist - PASSING, STEP), length);
  }
}

type Circle = Pick<Stretch, 'x' | 'y' | 'radius'>;

/** Is there any spot of the one that may be too near to one of the other, by the circles that they lie in? Asked for thousands of times in every picture. */
const mayMeet = (a: Circle, b: Circle): boolean => (a.x - b.x) ** 2 + (a.y - b.y) ** 2 < (a.radius + b.radius + PASSING) ** 2;

const circles = new WeakMap<readonly Stretch[], Circle>();

/** A circle round all of some track. Most trains are somewhere else altogether, and nobody has to look any closer at what they hold. */
function circleOf(track: readonly Stretch[]): Circle {
  let circle = circles.get(track);
  if (circle) return circle;
  let [west, east, south, north] = [Infinity, -Infinity, Infinity, -Infinity];
  for (const { x, y, radius } of track) {
    [west, east] = [Math.min(west, x - radius), Math.max(east, x + radius)];
    [south, north] = [Math.min(south, y - radius), Math.max(north, y + radius)];
  }
  circle = { x: (west + east) / 2, y: (south + north) / 2, radius: Math.hypot(east - west, north - south) / 2 };
  circles.set(track, circle);
  return circle;
}

/** Whether two paths come too near to each other anywhere, and how far apart they lie if they do. */
interface Meeting {
  ever: boolean;
  between: number;
}

/** For two pieces, by the numbers of their paths. Most tracks that run side by side do not meet. */
const meetings = new WeakMap<PlacedPiece, WeakMap<PlacedPiece, Meeting[][]>>();

/** Can anybody on the path of the one stretch ever be too near to somebody on that of the other? Looked for only once for each two. */
function meetingOf(a: Stretch, b: Stretch): Meeting {
  let of = meetings.get(a.piece);
  if (!of) meetings.set(a.piece, (of = new WeakMap()));
  let both = of.get(b.piece);
  if (!both) of.set(b.piece, (both = []));
  const row = (both[a.index] ??= []);
  if (!row[b.index]) {
    const all = (part: Stretch): Stretch => ({ ...part, from: 0, to: part.path.len });
    const ever = closeTo(all(a), [{ id: 0, track: all(b) }]) !== null;
    row[b.index] = { ever, between: ever && isStraight(a.path) && isStraight(b.path) ? apart(a, b) : 0 };
  }
  return row[b.index];
}
const everMeet = (a: Stretch, b: Stretch): boolean => meetingOf(a, b).ever;

/** Is there room beside all of the one stretch for a train on any of the other? */
const isAllIn = (room: Room | null, here: Stretch, there: Stretch): boolean => isIn(room, here.from, there.from) && isIn(room, here.to, there.to);

/**
 * How much of `way` can be run over before coming too near to what the others
 * hold. Whoever runs over it takes up so much room to either side of it.
 */
export function clearWay(way: readonly Stretch[], others: readonly Hold[], topo?: Topology, own = topo?.elbow): Way {
  const around = circleOf(way);
  const about = others.filter(({ track }) => mayMeet(around, circleOf(track)));
  let before = 0;
  for (const here of way) {
    const near: Held[] = [];
    for (const { id, track, elbow } of about) {
      for (const t of track) {
        if (!mayMeet(here, t)) continue;
        const { ever, between } = meetingOf(here, t);
        if (!ever) continue;
        const room = between && topo && own && elbow ? roomBeside(topo, here, t, between, own + elbow) : null;
        if (!isAllIn(room, here, t)) near.push({ id, track: t, room });
      }
    }
    const end = near.length ? closeTo(here, near) : null;
    if (end) return { room: before + end.room, by: end.by };
    before += Math.abs(here.to - here.from);
  }
  return { room: before, by: null };
}

/** Stretches one after the other, each with how far along the row it begins. */
function* inARow(row: Iterable<Stretch>): Generator<[here: Stretch, before: number]> {
  let before = 0;
  for (const here of row) {
    yield [here, before];
    before += Math.abs(here.to - here.from);
  }
}

/** The track under a train from the end that leads to the other one, for one that runs forwards (1) or backwards. */
const underFrom = (topo: Topology, train: TrainState, dir: 1 | -1): Stretch[] => {
  const track = [...trackUnder(topo, train)];
  return dir > 0 ? track.reverse().map(reversed) : track;
};

/**
 * How much of `way` a train can run over before it comes to its own cars: those
 * that are still on a crossing or in a set of points when it comes there again,
 * or the last of them on a ring that is shorter than the train. Infinity if it
 * never does, because the rest of it will be gone from there by then.
 */
export function clearOfItself(topo: Topology, train: TrainState, dir: 1 | -1, way: Iterable<Stretch>): number {
  const { length } = train;
  if (length <= OWN_LINE) return Infinity;
  const rest = [...inARow(underFrom(topo, train, dir))].flatMap(([here, before]) => {
    const long = Math.abs(here.to - here.from);
    // what is right behind its nose is the line that it is on
    const skip = Math.max(OWN_LINE - before, 0);
    return skip < long ? [{ track: skip ? partOf(here, skip, long) : here, before: before + skip }] : [];
  });
  let room = Infinity;
  for (const [here, before] of inARow(way)) {
    if (before >= Math.min(room, length - OWN_LINE)) break;
    for (const { track, before: behind } of rest) {
      if (behind + before >= length || !mayMeet(here, track) || !everMeet(here, track)) continue;
      const hit = closeTo(here, [{ id: 0, track }]);
      if (!hit) continue;
      const { x, y } = spotOn(here, here.from + Math.sign(here.to - here.from) * hit.room);
      const there = behind + Math.abs(nearestOnStretch(track, x, y).s - track.from);
      if (before + hit.room + there < length) room = Math.min(room, before + hit.room);
    }
  }
  return room;
}

/** Does a train lie across itself, because the ring that it is on is shorter than it, or a loop leads it back over a crossing under it? */
export function isOverItself(topo: Topology, train: TrainState): boolean {
  const row = [...inARow(trackUnder(topo, train))];
  return row.some(([here, before], i) =>
    row.slice(i + 1).some(([other, start]) => {
      const long = Math.abs(other.to - other.from);
      const skip = Math.max(before + Math.abs(here.to - here.from) + OWN_LINE - start, 0);
      if (skip >= long || !mayMeet(here, other) || !everMeet(here, other)) return false;
      return closeTo(here, [{ id: 0, track: partOf(other, skip, long) }]) !== null;
    }),
  );
}

/** The parts of a stretch where other track is too near, in millimetres from its beginning. */
export function sharedAlong(topo: Topology, here: Stretch): Span[] {
  const [low, high] = [Math.min(here.from, here.to), Math.max(here.from, here.to)];
  const spans = sharedOn(topo, here).filter(([a, b]) => b > low && a < high).map(([a, b]): Span => [Math.max(a, low), Math.min(b, high)]);
  return here.to > here.from ? spans.map(([a, b]): Span => [a - low, b - low]) : spans.map(([a, b]): Span => [high - b, high - a]).reverse();
}

/** The number of a train that would be too near to one standing here, or null if it has the place to itself. */
export const inTheWay = (topo: Topology, train: TrainState, others: readonly Hold[]): number | null =>
  clearWay(trackUnder(topo, train), others, topo).by;
