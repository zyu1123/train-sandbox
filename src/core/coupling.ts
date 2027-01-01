import type { Topology } from './layout';
import { type Hold, PASSING, ROUNDING, type Stretch, clearWay, trackBeyond, trackUnder } from './traffic';
import { type Seg, type Switches, type TrainState, neighbour, segLength, trainFits } from './train';

/** Trains that are taken apart where they stand, and that are coupled to others: where all of that is on the track. */

/** A train on a route without what there is of that beyond either of its ends. */
function trimmed(topo: Topology, { route, front, length }: TrainState): TrainState {
  const lens = route.map((seg) => segLength(topo, seg));
  let [first, last] = [0, route.length];
  let [head, total] = [front, lens.reduce((sum, len) => sum + len, 0)];
  while (first < last - 1 && head - length >= lens[first]) {
    head -= lens[first];
    total -= lens[first++];
  }
  while (last > first + 1 && head <= total - lens[last - 1]) total -= lens[--last];
  return { route: route.slice(first, last), front: head, length };
}

/** A part of a train where it stands: so `long`, and so far `back` from the front of the whole. */
export const cutOut = (topo: Topology, { route, front }: TrainState, back: number, long: number): TrainState => trimmed(topo, { route, front: front - back, length: long });

/** Where somebody who comes along the track meets a train that stands on it: how far that is, and whether it is the front of that train (1) or its rear (-1). */
export interface Meeting {
  at: number;
  end: 1 | -1;
}

/** So far may two trains that are coupled reach into each other: the couplers of some engines sit deep in their fronts. */
const BITE = 5;

/** The track beyond the front of a train (1) or behind its rear (-1), on which it may meet others. It begins a little before that end, as it may have come so near to them already that they reach into each other. */
export const wayBeyond = (topo: Topology, switches: Switches, train: TrainState, end: 1 | -1, length: number): Stretch[] => [
  ...trackBeyond(topo, switches, cutOut(topo, train, end > 0 ? BITE : 0, train.length - BITE), end, length + BITE),
];

/** So much nearer to a train than along the track, in a bend, may the nearest spot of it be. */
const BENT = 8;

/** Which end of a train that stands there is met first on the way beyond another one. Null if that leads to neither of them, or comes upon the train from the side before. */
export function meetingOn(topo: Topology, way: readonly Stretch[], train: TrainState, hold: Hold): Meeting | null {
  const under = trackUnder(topo, train);
  const ends = [{ end: -1, here: under[0], s: under[0].from }, { end: 1, here: under[under.length - 1], s: under[under.length - 1].to }] as const;
  let before = 0;
  for (const { key, from, to } of way) {
    const forth = Math.sign(to - from);
    const length = Math.abs(to - from);
    for (const { end, here, s } of ends) {
      // its rear is met by those who go the same way, and its front by those who come towards it
      if (here.key !== key || Math.sign(here.to - here.from) !== -end * forth) continue;
      const along = (s - from) * forth;
      if (along < -ROUNDING || along > length + ROUNDING) continue;
      const at = before + along;
      return clearWay(way, [hold], topo).room < at - PASSING - BENT ? null : { at: at - BITE, end };
    }
    before += length;
  }
  return null;
}

const isSame = (a: Seg, b: Seg): boolean => a.piece === b.piece && a.path === b.path && a.dir === b.dir;
/** There are never more pieces of track between two trains that are about to be coupled. */
const BETWEEN = 4;

/** Two trains as one. */
export interface Joined {
  train: TrainState;
  /** How many millimetres the one behind still has to come up to the one ahead, or to go back if that is less than nothing. */
  open: number;
}

/**
 * Two trains that stand in a line, the one just ahead of the other, as one
 * that is `length` long. The one `ahead` stays where it is, unless that leaves
 * no room for the other. Null if the track does not lead from the one to the
 * other.
 */
export function joinedOn(topo: Topology, switches: Switches, ahead: TrainState, behind: TrainState, length: number): Joined | null {
  const route = [...behind.route];
  for (let i = 0; !isSame(route[route.length - 1], ahead.route[0]); i++) {
    const next = i < BETWEEN ? neighbour(topo, switches, route[route.length - 1], 'front') : null;
    if (!next || next.throw) return null;
    route.push(next.seg);
  }
  const start = route.slice(0, -1).reduce((sum, seg) => sum + segLength(topo, seg), 0);
  route.push(...ahead.route.slice(1));
  const front = start + ahead.front;
  const open = front - behind.front - (length - behind.length);
  const places = [{ at: front, open }, { at: front - open, open: 0 }].map((place) => ({ train: trimmed(topo, { route, front: place.at, length }), open: place.open }));
  return places.find(({ train }) => trainFits(topo, train)) ?? null;
}

/** No two trains that stand one behind the other are taken for that if they are further apart. */
const NEAR = 40;

/** Does a train stand right before another one or behind it, on the same track, and with nothing of the one beside the other? They may be as near to each other as they like then. */
export const isInLine = (topo: Topology, switches: Switches, train: TrainState, other: TrainState, hold: Hold): boolean =>
  ([1, -1] as const).some((end) => meetingOn(topo, wayBeyond(topo, switches, train, end, NEAR), other, hold) !== null);
