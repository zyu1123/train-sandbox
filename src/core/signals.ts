import { type SceneryItem, type Topology, pieceTrace, portKey } from './layout';
import { compose, seenFrom } from './math';
import { nearestOnPath, pathPoseAt } from './path';
import { getDef } from './pieces';
import { perSetting } from './setting';
import { PASSING, ROUNDING, type Stretch, partOf, trackBeyond } from './traffic';
import type { Seg, Switches, TrainState, TurnoutThrow } from './train';

/**
 * Signals, and the track that they guard. A signal stands to the left of the
 * track, as seen by the trains that it is for, and the line from there to the
 * next one for the same direction is its block. Which track it is for is
 * worked out from where it stands, like everything about a layout, and so is
 * how far its block reaches: it goes the way the points lie.
 */

/** The spot of a path that a signal stands at, and which way the trains go there that mind it: along the path (1) or against it. */
interface Post {
  id: string;
  /** One of four lamps, which stands before a station: it throws the points of its block to find a train a track that is free. */
  home: boolean;
  piece: string;
  path: number;
  s: number;
  dir: 1 | -1;
}

interface Posts {
  byId: ReadonlyMap<string, Post>;
  /** Those on each path of each piece. */
  on: ReadonlyMap<string, readonly Post[]>;
}

/** No signal stands further from the middle of its track than this, nor so much higher or lower. */
const REACH = 24;
const LEVEL_WITH_IT = 6;
/** How far the spot that a signal looks at may be from straight ahead of it. */
const ASKEW = 3;

/** Every path that runs past a signal on the side that it faces, near enough and at its height. */
function pathsPast({ pieces }: Topology, { id, kind, pose: at }: SceneryItem): (Post & { dist: number })[] {
  return [...pieces.values()].flatMap((piece) => {
    const { cx, cy, radius } = pieceTrace(piece);
    if (Math.hypot(at.x - cx, at.y - cy) > radius + REACH) return [];
    const own = seenFrom(piece.pose, at.x, at.y);
    return getDef(piece.def).paths.flatMap((path, index): (Post & { dist: number })[] => {
      const { s, dist } = nearestOnPath(path, own.x, own.y);
      const spot = compose(piece.pose, pathPoseAt(path, s));
      // the rails are on its own +y side
      const off = seenFrom(at, spot.x, spot.y);
      const along = -Math.cos(spot.h - at.h);
      if (dist > REACH || off.y < 0 || Math.abs(off.x) > ASKEW || Math.abs(spot.z - at.z) > LEVEL_WITH_IT || Math.abs(along) < 0.9) return [];
      return [{ id, home: kind === 'signal-home', piece: piece.id, path: index, s, dir: along > 0 ? 1 : -1, dist }];
    });
  });
}

const known = new WeakMap<Topology['signals'], Posts>();

function postsOf(topo: Topology): Posts {
  let posts = known.get(topo.signals);
  if (!posts) {
    const byId = new Map<string, Post>();
    const on = new Map<string, Post[]>();
    for (const signal of topo.signals) {
      const past = pathsPast(topo, signal);
      const nearest = Math.min(...past.map(({ dist }) => dist));
      // at a joint it stands beside the end of one piece as well as the beginning of the next
      for (const { dist, ...post } of past) {
        if (dist > nearest + 1) continue;
        byId.set(post.id, post);
        const key = portKey(post.piece, post.path);
        on.set(key, [...(on.get(key) ?? []), post]);
      }
    }
    known.set(topo.signals, (posts = { byId, on }));
  }
  return posts;
}

/** The signals that have track to be for, all by their ids. */
export const signalsAt = (topo: Topology): string[] => [...postsOf(topo).byId.keys()];

/** Does a signal stand beside track that it can be for? */
export const hasTrack = (topo: Topology, id: string): boolean => postsOf(topo).byId.has(id);

/** A signal on the way, and how far along that is. */
export interface Met {
  id: string;
  after: number;
}

const NONE: readonly Met[] = [];

/**
 * The signals beside a stretch of track for trains that run over it, in the
 * order that they come to them. One right at its beginning has been passed
 * already. With `way` -1 they are those for trains that come the other way.
 */
export function signalsOn(topo: Topology, { key, from, to }: Stretch, way: 1 | -1 = 1): readonly Met[] {
  const posts = topo.signals.length ? postsOf(topo).on.get(key) : undefined;
  if (!posts) return NONE;
  const forth = Math.sign(to - from);
  const met = posts.flatMap(({ id, s, dir }): Met[] => {
    const after = (s - from) * forth;
    return dir === forth * way && after > ROUNDING && after < Math.abs(to - from) + ROUNDING ? [{ id, after }] : [];
  });
  return met.sort((a, b) => a.after - b.after);
}

/** What a signal guards. There is never more than one train in it. */
export interface Block {
  /** The signal in front of it. */
  id: string;
  home: boolean;
  track: Stretch[];
  length: number;
  /** The same without the very beginning, so that who stands before the signal is not taken to be in there. */
  inside: Stretch[];
  /** The signal at the end of it. Null if the line ends there, or goes on and on without one. */
  next: string | null;
  /** Points in it that lie against whoever comes this way. */
  throws: TurnoutThrow[];
  /** Two trains can pass each other in there, as in a station. */
  station: boolean;
  /** The line after it, up to where they could do so next: each path, and which way it is gone over. */
  beyond: ReadonlyMap<string, number>;
}

/** To the front of a train that waits for a signal from the signal itself. */
export const STAND_OFF = 10;

/** No block is longer than this. */
const LONGEST = 12000;
/** So far after a signal nobody that stands before it is too near any more, round a bend as well, where the straight line between the two is shorter. */
const PAST_IT = PASSING + 2;

/** The way over a stretch, as it is written down for each path: 1 is along the path. */
export const wayOver = ({ from, to }: Stretch): number => Math.sign(to - from);

/** The port by which whoever goes over a stretch has come onto its piece. */
const entryOf = ({ path, from, to }: Stretch): number => (to > from ? path.a : path.b);

/** All the ways on from where a set of points is entered. There is only one if it is not entered by its toe, and none where there are no points. */
function waysOn(here: Stretch): Pick<Seg, 'path' | 'dir'>[] {
  const { paths, states } = getDef(here.piece.def);
  const entry = entryOf(here);
  return states ? paths.flatMap(({ a, b }, path): Pick<Seg, 'path' | 'dir'>[] => (a === entry ? [{ path, dir: 1 }] : b === entry ? [{ path, dir: -1 }] : [])) : [];
}

/** Does more than one way on from a set of points lead to a signal? Then trains can pass each other there. */
function isPassingPlace(topo: Topology, switches: Switches, here: Stretch): boolean {
  const ways = waysOn(here);
  if (ways.length < 2) return false;
  return ways.filter((way) => {
    const start: TrainState = { route: [{ piece: here.piece.id, ...way }], front: 0, length: 0 };
    for (const stretch of trackBeyond(topo, switches, start, 1, LONGEST)) if (signalsOn(topo, stretch).length) return true;
    return false;
  }).length > 1;
}

/** A line from so many millimetres after its beginning to so many after it. */
function cut(track: readonly Stretch[], from: number, to: number): Stretch[] {
  let before = 0;
  return track.flatMap((here) => {
    const start = before;
    before += Math.abs(here.to - here.from);
    const [a, b] = [Math.max(from, start), Math.min(to, before)];
    return a < b ? [partOf(here, a - start, b - start)] : [];
  });
}

function findBlock(topo: Topology, switches: Switches, { id, home, piece, path, s, dir }: Post): Block {
  const { len } = getDef(topo.pieces.get(piece)!.def).paths[path];
  const start: TrainState = { route: [{ piece, path, dir }], front: dir > 0 ? s : len - s, length: 0 };
  const track: Stretch[] = [];
  const throws: TurnoutThrow[] = [];
  const beyond = new Map<string, number>();
  let length = 0;
  let next: string | null = null;
  let station = false;
  for (const here of trackBeyond(topo, switches, start, 1, 2 * LONGEST)) {
    const passing = track.length > 0 && isPassingPlace(topo, switches, here);
    if (next === null) {
      station ||= passing;
      if (here.against) throws.push(here.against);
      const [end] = signalsOn(topo, here);
      track.push(end ? partOf(here, 0, end.after) : here);
      length += end ? end.after : Math.abs(here.to - here.from);
      if (end) next = end.id;
      else if (length > LONGEST) break;
      else continue;
    } else if (passing || beyond.has(here.key)) break;
    beyond.set(here.key, wayOver(here));
  }
  // the only one on a ring guards half of it, or no two trains could ever run there
  if (next === id) length /= 2;
  return { id, home, track: cut(track, 0, length), length, inside: cut(track, Math.min(PAST_IT, length / 2), length), next, throws, station, beyond };
}

/** The block of a signal, with the points as they lie. The signal must have track to be for. */
export const blockOf = perSetting((topo, switches, id): Block => {
  const post = postsOf(topo).byId.get(id);
  if (!post) throw new Error(`no track for the signal ${id}`);
  return findBlock(topo, switches, post);
});

/** So many ways through a station are looked at, and no more. */
const MOST_WAYS = 24;

/** A way on from a signal, and which points have to be thrown for it. */
interface WayOn {
  throws: TurnoutThrow[];
  block: Block;
}

/** All the ways on from a signal: the one for which the points lie, and then the others, those first for which the fewest points have to be thrown. */
export const waysFrom = perSetting((topo, switches, id): WayOn[] => {
  const placeOf = ({ track }: Block): string => track.map(({ key }) => key).join();
  const present = { throws: [], lie: switches, block: blockOf(topo, switches, id) };
  const seen = new Set([placeOf(present.block)]);
  const found: WayOn[] = [present];
  const open: (WayOn & { lie: Switches })[] = [present];
  for (const { throws, lie, block } of open) {
    for (const here of block.track) {
      if (waysOn(here).length < 2) continue;
      const { id: piece, def } = here.piece;
      for (const state of getDef(def).states?.keys() ?? []) {
        if (found.length >= MOST_WAYS || state === (lie[piece] ?? 0)) continue;
        const thrown = { ...lie, [piece]: state };
        const other = blockOf(topo, thrown, id);
        if (seen.has(placeOf(other))) continue;
        seen.add(placeOf(other));
        const way = { throws: [...throws, { piece, state }], block: other };
        found.push(way);
        open.push({ ...way, lie: thrown });
      }
    }
  }
  return found;
});
