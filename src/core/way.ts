import { type Topology, portKey } from './layout';
import { type Presence, barredBy } from './interlocking';
import { getDef } from './pieces';
import { type Block, STAND_OFF, blockOf, signalsOn } from './signals';
import { type Hold, ROUNDING, type Span, type Stretch, type Way, clearOfItself, clearWay, join, sharedAlong, trackBeyond } from './traffic';
import { type Switches, type TrainState, mustCreep } from './train';

/** How far a train can go: to the end of the line, to what another one holds, to its own last car, to a red signal, or on to the bridge of a turntable. */

/** What a train goes by if there are signals. */
export interface Minding {
  /** The other trains. */
  present: readonly Presence[];
  /** The signals that somebody keeps at red. */
  held: readonly string[];
  /** So far it runs even if it brakes as hard as it can: it cannot stop for a signal nearer than that. */
  late: number;
  /** A red signal that it may pass all the same. */
  permit: string | null;
  /** The number of a train that is to go before this one, though the block that lies ahead is free. */
  first(ahead: Ahead): number | null;
}

/** A block that lies ahead, and how far it is to its signal. */
export interface Ahead {
  at: number;
  block: Block;
}

export interface WayAhead extends Way {
  /** The parts of it where other track is too near, each of which is for one train at a time. */
  shared: Span[];
  /** The blocks that it leads into, each of which is for one train as well. */
  blocks: Ahead[];
  /** The block that it may not go into, if it is a red signal that it ends at. */
  red: Block | null;
  /** It is the train itself that is in its way. */
  self: boolean;
  /** How far it is to where it has to creep, as round a sharp curve. Infinity if there is no such place. */
  slow: number;
  /** The next turntable with a bridge that all of the train can stand on, and how far it is to the middle of that. */
  bridge: { at: number; table: string } | null;
}

/** Between two shared parts that are no further apart there is no room to stop. */
const NO_ROOM = 10;
/** How much further to look for the end of a shared part, or of a block. */
const LONGEST = 15000;
/** Before a turntable whose bridge lies elsewhere a train stops so much earlier than at the end of a line, to be out of the way of those that go to the places on either side. */
const OFF_THE_RIM = 8;

/** How far it is to where the middle of a train of this length is on the middle of the bridge, for one that comes over such a stretch. */
function toMiddle({ piece, path, from, to }: Stretch, length: number): number {
  const { bridge = 0 } = getDef(piece.def);
  const on = Math.sign(to - from) * (path.len / 2 - from) + length / 2;
  return length < bridge && from !== to && on > 0 ? on : Infinity;
}

/** Does a stretch lead to a turntable? */
function endsAtTable({ joints, pieces }: Topology, { piece, path, from, to }: Stretch): boolean {
  const next = joints.get(portKey(piece.id, to > from ? path.b : path.a));
  return !!next && !!getDef(pieces.get(next.piece)!.def).places;
}

/** From where a train has to have the whole of a block to where it can stop again. */
const spanOf = ({ at, block: { id, length, next } }: Ahead): Span => [at - STAND_OFF, at + length - (next && next !== id ? STAND_OFF : 0)];

/** How much of the way ahead a train is to hold if it needs so much of it to stop on: a shared part or a block as a whole, if it needs any of it. */
export function toHold({ shared, blocks }: Pick<WayAhead, 'shared' | 'blocks'>, needed: number): number {
  const whole = blocks.length ? [...shared, ...blocks.map(spanOf)] : shared;
  for (;;) {
    const part = whole.find(([from, to]) => from + ROUNDING < needed && needed < to - ROUNDING);
    if (!part) return needed;
    needed = part[1];
  }
}

/**
 * How far the front of a train can go, or its rear if `dir` is -1, until the
 * track ends, another train is in the way or a signal is red. If that is
 * somewhere in a shared part, it is to stop before that, unless it is in there
 * already. Looks no further than `enough`, or to the end of the shared part or
 * the block that this lies in.
 */
export function wayAhead(
  topo: Topology,
  switches: Switches,
  train: TrainState,
  dir: 1 | -1,
  enough: number,
  others: readonly Hold[] = [],
  minding?: Minding,
): WayAhead {
  const way: Stretch[] = [];
  const shared: Span[] = [];
  const blocks: Ahead[] = [];
  let length = 0;
  let limit = enough;
  let slow = Infinity;
  let bridge: WayAhead['bridge'] = null;
  for (const here of trackBeyond(topo, switches, train, dir, enough + LONGEST)) {
    for (const [from, to] of sharedAlong(topo, here)) join(shared, [length + from, length + to], NO_ROOM);
    for (const { id, after } of minding ? signalsOn(topo, here) : []) {
      if (id !== minding?.permit) blocks.push({ at: length + after, block: blockOf(topo, switches, id) });
    }
    if (slow === Infinity && mustCreep(topo, { piece: here.piece.id, path: here.index })) slow = length;
    const middle: number = bridge ? Infinity : toMiddle(here, train.length);
    if (middle < Infinity) bridge = { at: length + middle, table: here.piece.id };
    way.push(here);
    length += Math.abs(here.to - here.from);
    limit = toHold({ shared, blocks }, enough);
    if (length > limit) break;
  }

  const clear = clearWay(way, others, topo);
  let [room, by]: [number, number | null] = clear.room >= limit ? [limit, null] : [clear.room, clear.by];
  // the way has come to an end before the bridge of a turntable
  if (by === null && room === length && endsAtTable(topo, way[way.length - 1])) room = Math.max(room - OFF_THE_RIM, 0);
  const own = clearOfItself(topo, train, dir, way);
  let self = own < room;
  if (self) [room, by] = [own, null];
  let red: Block | null = null;
  for (const { at, block } of blocks) {
    if (!minding || at - STAND_OFF >= room) break;
    if (at - STAND_OFF < minding.late) continue;
    const barred = barredBy(topo, switches, block, minding.present, minding.held) ?? minding.first({ at, block });
    if (barred === null) continue;
    [room, by, red, self] = [at - STAND_OFF, barred, block, false];
    break;
  }
  const part = by === null ? undefined : shared.find(([from, to]) => from <= room && room <= to);
  if (part && part[0] > 0) room = part[0];
  return { room, by, shared, blocks: blocks.filter(({ at }) => at - STAND_OFF < room), red, self, slow, bridge };
}
