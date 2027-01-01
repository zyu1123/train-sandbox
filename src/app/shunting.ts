import { type Meeting, meetingOn, wayBeyond } from '../core/coupling';
import { isHauled, trainType } from '../data/trains';
import { countIn, gapIn, turnedBlock } from '../data/trains/row';
import { type Train, holdFor, rowOf, sim, trackOf } from './fleet';
import type { State } from './store/state';

/**
 * What goes on in a yard: trains are taken apart, and an engine comes up to
 * wagons that stand somewhere and is coupled to them. Only what an engine
 * pulls can be taken apart, and only while it stands.
 */

/** What a train can be coupled to, and at which end of that: see `Meeting`. */
export interface Partner extends Meeting {
  id: number;
  /** How many millimetres are missing until they are as far apart as they are when they are coupled. */
  rest: number;
}

/** So far ahead of it a train finds wagons that stand on its way. No block is longer. */
const LOOK = 6000;
/** Two that stand this near to where they would be coupled, or a little too near, can be so without moving. */
const REACH = 3;
/** They are never further apart than this then. */
const WIDEST_GAP = 20;

/** Can it be coupled to others, and taken apart? */
export const canShunt = ({ spec }: Pick<Train, 'spec'>): boolean => isHauled(trainType(spec.type));
/** Does it stand, and is to do so? */
export const isStill = ({ id, throttle }: Train): boolean => !throttle && !sim.get(id)?.v;

type Yard = Pick<State, 'topo' | 'switches' | 'trains'>;

/** The gap that there would be between two trains: `end` is that of the one, and `its` that of the other, which face each other. */
function gapOf(train: Train, end: 1 | -1, other: Train, its: 1 | -1): number {
  const [row, theirs] = [rowOf(train.spec), rowOf(other.spec)];
  const own = end > 0 ? row[0] : row[row.length - 1];
  const block = its > 0 ? theirs[0] : theirs[theirs.length - 1];
  // the other one is turned round if need be
  const facing = end === its ? turnedBlock(block) : block;
  return end > 0 ? gapIn(facing, own) : gapIn(own, facing);
}

/** What stands on the way of a train, if it goes on from its front (1) or its rear (-1), and can be coupled to it: the nearest of that, if nothing else is in the way before. */
export function partnerOf(train: Train, going: 1 | -1, { topo, switches, trains }: Yard, look = LOOK): Partner | null {
  const moving = sim.get(train.id);
  const others = trains.filter((other) => other.id !== train.id && canShunt(other) && isStill(other));
  if (!moving || !others.length || !canShunt(train)) return null;
  const track = trackOf(topo, train.spec);
  const way = wayBeyond(track, switches, moving.at, going, look);
  let nearest: Partner | null = null;
  for (const other of others) {
    const there = sim.get(other.id)!;
    const meeting = meetingOn(track, way, there.at, holdFor(topo, switches, other, there));
    if (meeting && meeting.at < (nearest?.at ?? Infinity)) nearest = { ...meeting, id: other.id, rest: meeting.at - gapOf(train, going, other, meeting.end) };
  }
  return nearest;
}

/** The ends of two trains that stand so near to each other that they can be coupled at once. */
export interface Joint {
  id: number;
  end: 1 | -1;
  partner: Partner;
}

/**
 * What the mouse can be over while trains are taken apart: a joint in a train,
 * with so many blocks ahead of it, or two ends that can be coupled.
 */
export const cutName = (id: number, after: number): string => `cut:${id}:${after}`;
export const jointName = ({ id, end }: Pick<Joint, 'id' | 'end'>): string => `joint:${id}:${end}`;

/** What a click on one of them comes to: how many vehicles there are on either side of it, and whether these are one train yet. */
export interface Sides {
  coupled: boolean;
  ahead: number;
  behind: number;
}

export function sidesOf(s: Yard, name: string | null): Sides | null {
  const [what, id, where] = name?.split(':') ?? [];
  if (what !== 'cut' && what !== 'joint') return null;
  const train = s.trains.find((one) => one.id === Number(id));
  if (!train) return null;
  const row = rowOf(train.spec);
  if (what === 'cut') return { coupled: true, ahead: countIn(row.slice(0, Number(where))), behind: countIn(row.slice(Number(where))) };
  const joint = jointsHere(s).find((one) => jointName(one) === name);
  const other = joint && s.trains.find((one) => one.id === joint.partner.id);
  if (!other) return null;
  const [own, theirs] = [countIn(row), countIn(rowOf(other.spec))];
  return joint.end > 0 ? { coupled: false, ahead: theirs, behind: own } : { coupled: false, ahead: own, behind: theirs };
}

/** All of these on the table, each of them once. */
export function jointsHere(s: Yard): Joint[] {
  const found: Joint[] = [];
  for (const train of s.trains) {
    if (!canShunt(train) || !isStill(train)) continue;
    for (const end of [1, -1] as const) {
      const partner = partnerOf(train, end, s, WIDEST_GAP);
      if (!partner || Math.abs(partner.rest) > REACH) continue;
      if (!found.some((one) => one.partner.id === train.id && one.partner.end === end)) found.push({ id: train.id, end, partner });
    }
  }
  return found;
}
