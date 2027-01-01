import type { Topology } from './layout';
import { perSetting } from './setting';
import { type Block, STAND_OFF, blockOf, signalsAt, signalsOn, wayOver, waysFrom } from './signals';
import { type Hold, type Span, type Stretch, WIDEST, clearWay, join, partOf, sharedAlong, trackBeyond, trackUnder } from './traffic';
import { type Seg, type Switches, type TrainState, type TurnoutThrow, segLength } from './train';

/**
 * What the signals show, and who may pass them. A signal is red while any
 * other train is in its block, or has been let into it, or comes towards it on
 * a line where the two could not get past each other.
 */

/** A train, as the signals and the other trains know of it. */
export interface Presence {
  id: number;
  /** The track that it holds. */
  hold: Hold;
  /** That, and the rest of the block that it is in. */
  taken: Hold;
  /** Which way it goes, or means to go, over each of the paths of all this. Nothing if it is to stay where it is. */
  runs: ReadonlyMap<string, number>;
}

/** How far to look for a signal behind a train and before it. */
const LONGEST = 12000;

/** The line beyond the end of a piece, for whoever leaves it going the way of a seg. */
const lineFrom = (topo: Topology, switches: Switches, seg: Seg): Iterable<Stretch> =>
  trackBeyond(topo, switches, { route: [seg], front: segLength(topo, seg), length: 0 }, 1, LONGEST);
const nameOf = ({ piece, path, dir }: Seg): string => [piece, path, dir].join(':');

/** Is there a signal there for those who come the other way? */
const comesPast = perSetting((topo, switches, seg: Seg): boolean => {
  for (const here of lineFrom(topo, switches, seg)) if (signalsOn(topo, here, -1).length) return true;
  return false;
}, nameOf);

/** The track from there to the next signal for whoever goes that way. Null if there is none. */
const upToSignal = perSetting((topo, switches, seg: Seg): Stretch[] | null => {
  const track: Stretch[] = [];
  for (const here of lineFrom(topo, switches, seg)) {
    const [end] = signalsOn(topo, here);
    if (end) return [...track, partOf(here, 0, end.after)];
    track.push(here);
  }
  return null;
}, nameOf);

/** What there is beyond one end of a train of the piece that this end is on, and the way off that piece. */
function restOf(topo: Topology, switches: Switches, train: TrainState, dir: 1 | -1): { rest: Stretch; off: Seg } {
  const [rest] = trackBeyond(topo, switches, train, dir, LONGEST);
  const seg = dir > 0 ? train.route.at(-1)! : train.route[0];
  return { rest, off: { ...seg, dir: seg.dir === dir ? 1 : -1 } };
}

/** Has a train come past a signal for the way that it faces, so that it is in a block? */
function isInBlock(topo: Topology, switches: Switches, train: TrainState, facing: 1 | -1): boolean {
  if (trackUnder(topo, train).some((here) => signalsOn(topo, here, facing).length)) return true;
  const { rest, off } = restOf(topo, switches, train, facing > 0 ? -1 : 1);
  return signalsOn(topo, rest, -1).length > 0 || comesPast(topo, switches, off);
}

/** The track from the front of a train to the next signal for it. Nothing if there is none. */
function toNextSignal(topo: Topology, switches: Switches, train: TrainState, facing: 1 | -1): Stretch[] {
  const { rest, off } = restOf(topo, switches, train, facing);
  const [end] = signalsOn(topo, rest);
  if (end) return [partOf(rest, 0, end.after)];
  const further = upToSignal(topo, switches, off);
  return further ? [rest, ...further] : [];
}

/**
 * What a train means to the signals. `hold` is what it holds, `facing` the way
 * that its controls are set, 1 being forwards, and `going` whether it goes that
 * way or means to.
 */
export function presenceOf(topo: Topology, switches: Switches, hold: Hold, train: TrainState, facing: 1 | -1, going: boolean): Presence {
  const { id } = hold;
  const runs = new Map<string, number>();
  // where there are no signals nobody asks for more than what it holds
  if (!topo.signals.length) return { id, hold, taken: hold, runs };
  const track = isInBlock(topo, switches, train, facing) ? [...hold.track, ...toNextSignal(topo, switches, train, facing)] : hold.track;
  if (going) {
    const under = trackUnder(topo, train).length;
    // what is under it is listed from its rear to its front, and all the rest the way it goes
    track.forEach((here, i) => runs.set(here.key, wayOver(here) * (i < under ? facing : 1)));
  }
  return { id, hold, taken: { ...hold, track }, runs };
}

/** Does a train come towards whoever goes into a block, on the line beyond it? */
const isBeyond = ({ runs }: Presence, { beyond }: Block): boolean => {
  for (const [key, way] of runs) if (beyond.get(key) === -way) return true;
  return false;
};
/** Does it do so in the block itself? */
const isWithin = ({ runs }: Presence, { track }: Block): boolean => track.some((here) => runs.get(here.key) === -wayOver(here));

/** Does another train come towards whoever goes into a block, in there or beyond it? */
export const comesTowards = (present: readonly Presence[], block: Block): boolean => present.some((other) => isWithin(other, block) || isBeyond(other, block));

/** The number of a train that is in a block, or has been let into it. */
const takerOf = (topo: Topology, { inside }: Block, present: readonly Presence[]): number | null => clearWay(inside, present.map(({ taken }) => taken), topo, topo.elbow ?? WIDEST).by;

/**
 * Is this the last free track of a station, with trains on all the others that
 * go the same way and cannot leave while something comes towards them? Then it
 * is for that to come in on, or none of them would ever get any further.
 */
const isLastTrack = (topo: Topology, switches: Switches, block: Block, present: readonly Presence[]): boolean =>
  waysFrom(topo, switches, block.id).every(({ block: other }) => {
    if (other.next === block.next || other.next === null) return true;
    const taker = takerOf(topo, other, present);
    return taker !== null && !isWithin(present.find(({ id }) => id === taker)!, other);
  });

/** Who keeps a train from going into a block: the number of another one, 0 if somebody keeps its signal at red by hand, and null if nobody does. */
export function barredBy(topo: Topology, switches: Switches, block: Block, present: readonly Presence[], held: readonly string[]): number | null {
  if (held.includes(block.id)) return 0;
  const taker = takerOf(topo, block, present);
  if (taker !== null) return taker;
  const coming = present.find((other) => isBeyond(other, block));
  return coming && (!block.station || isLastTrack(topo, switches, block, present)) ? coming.id : null;
}

/** How long a train can be that is to stand at the end of a block, clear of all the points in it. */
function berthIn(topo: Topology, { track, length }: Block): number {
  const shared: Span[] = [];
  let before = 0;
  for (const here of track) {
    for (const [from, to] of sharedAlong(topo, here)) join(shared, [before + from, before + to], 0);
    before += Math.abs(here.to - here.from);
  }
  let front = length - STAND_OFF;
  for (const [from, to] of shared.reverse()) {
    if (to <= front) return front - to;
    front = Math.min(front, from);
  }
  return front;
}

/**
 * How to throw the points of a block to a track that is free and that the whole
 * of a train finds room on. It has a signal at the end of it, or a train that
 * is to go on would be led into a siding; only if the way that the points lie
 * leads to the end of the line itself will another such one do. Null if there
 * is none.
 */
export function wayRound(topo: Topology, switches: Switches, id: string, length: number, present: readonly Presence[], held: readonly string[]): TurnoutThrow[] | null {
  const ends = blockOf(topo, switches, id).next === null;
  const free = waysFrom(topo, switches, id).find(
    ({ throws, block }) => throws.length && (ends || block.next !== null) && berthIn(topo, block) >= length && barredBy(topo, switches, block, present, held) === null,
  );
  return free?.throws ?? null;
}

/** Red, two yellows, one yellow and green: nothing, one block, two blocks and more of them are free. A signal of three lamps has no two yellows. */
export type Aspect = 'stop' | 'slow' | 'caution' | 'clear';

/** What every signal shows. A train that has been let past one, and is still on its way there, is not in the way of itself: `cleared` has those signals. */
export function aspectsOf(topo: Topology, switches: Switches, present: readonly (Presence & { cleared: readonly string[] })[], held: readonly string[]): Record<string, Aspect> {
  const red = new Set(
    signalsAt(topo).filter((id) => {
      const block = blockOf(topo, switches, id);
      // it is not for this track that the points lie
      if (block.throws.length) return true;
      return barredBy(topo, switches, block, present.filter(({ cleared }) => !cleared.includes(id)), held) !== null;
    }),
  );
  /** How many blocks are free from a signal on, up to `most`. */
  const free = (id: string, most: number): number => {
    if (!most || red.has(id)) return 0;
    const { next } = blockOf(topo, switches, id);
    return next === id ? most : 1 + (next ? free(next, most - 1) : 0);
  };
  return Object.fromEntries(
    signalsAt(topo).map((id): [string, Aspect] => {
      const { home } = blockOf(topo, switches, id);
      const ahead = free(id, home ? 3 : 2);
      return [id, ahead === 0 ? 'stop' : ahead === 1 ? (home ? 'slow' : 'caution') : ahead === 2 && home ? 'caution' : 'clear'];
    }),
  );
}
