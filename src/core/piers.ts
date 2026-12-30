import { type PlacedPiece, type Trace, portPose } from './layout';
import type { Pose } from './math';
import { type PieceDef, type System, getDef, isSteel } from './pieces';

/** What stands under a line that lies above the table. */

/**
 * The sorts there are: a `post` with a cap of concrete under plain track and
 * under viaducts, a round-ended one of stone (`oval`) or of `brick` under a
 * bridge, and a `wide` one with a head like a hammer under two tracks. A
 * bridge of arches stands on legs of its `own`, and only where these do not
 * reach the ground is there something under them.
 */
export type PierForm = 'post' | 'oval' | 'brick' | 'wide' | 'own';

/** A pier, at the end of the piece it stands under and facing out of that. */
export interface Pier extends Pose {
  form: PierForm;
  /** Which system of track it carries. */
  system: System;
  /** How far below the bed of the track it ends, because what lies on it is so deep. */
  seat: number;
  /** A truss that hangs below its track stands on a ledge so far down, on the side that the pier faces away from. */
  ledge?: number;
  /** It is under the legs of two arches, and not only on the side that it faces away from. */
  both?: boolean;
  /** How near to its middle a lower track may pass. */
  clear: number;
  /** How high the ground is that it stands on, or a little less. */
  foot: number;
}

/** How high the ground is at a spot. Without one it is as level as the table. */
type GroundAt = (x: number, y: number) => number;
const LEVEL: GroundAt = () => 0;

/** Lower than this an end needs nothing under it but the table. */
const LOWEST_PIER = 2;
/** Piers nearer to each other than this would stand in each other's way: the second is left out. */
const PIER_APART = 45;
/** Half a pier, and half the widest train with a little to spare. */
const [CLEAR, CLEAR_OF_WIDE] = [20, 27];

const formOf = ({ kind, frame, tint }: PieceDef): PierForm => {
  if (kind === 'double') return 'wide';
  if (frame === 'arch') return 'own';
  if (!isSteel({ frame })) return 'post';
  return tint === 'blue' ? 'oval' : 'brick';
};

/** How far each sort of bridge reaches down below its track where it rests on a pier. */
const SEATS: Partial<Record<NonNullable<PieceDef['frame']>, number>> = { viaduct: 7, girder: 5, through: 4, trough: 3, pony: 1.9, truss: 2.4, bowed: 2.4 };
/** The deck under two tracks on one bed. That of K is no more than the bed, unless it is a viaduct. */
const DECK = 7;
/** What the legs of an arch stand on in a hollow comes so far up round their feet, above the ground where that is as level as the table. */
const ROUND_LEGS = 0.4;
const seatOf = ({ kind, system, frame, level = 0 }: PieceDef): number => (frame === 'arch' ? level - ROUND_LEGS : frame ? (SEATS[frame] ?? 0) : kind === 'double' && system === 't' ? DECK : 0);

/** Feet are let into the ground until they are at a multiple of this, so that there are not too many sorts of piers. */
const FOOT_STEP = 3;
/** Half the foot of a pier: so far along the track, and so far across it. */
const FOOT: Record<PierForm, [along: number, across: number]> = { post: [5, 9], oval: [5, 13], brick: [5, 13], wide: [6, 17], own: [20, 14] };

/** How high the lowest ground is under the foot of a pier. */
function footOf({ x, y, h }: Pose, form: PierForm, groundAt: GroundAt): number {
  if (groundAt === LEVEL) return 0;
  const [along, across] = FOOT[form];
  const [c, s] = [Math.cos(h), Math.sin(h)];
  const corners = [[1, 1], [1, -1], [-1, 1], [-1, -1]].map(([a, b]) => groundAt(x + c * a * along - s * b * across, y + s * a * along + c * b * across));
  return Math.floor(Math.min(...corners) / FOOT_STEP) * FOOT_STEP;
}

/** Where a piece needs a pier under it: at each of its ends that lies above the table, and at those of a bridge over a hollow. A bridge spans all that is between them. */
export function piersOf(piece: PlacedPiece, groundAt = LEVEL): Pier[] {
  const def = getDef(piece.def);
  if (piece.pose.z < LOWEST_PIER && !def.rise && !def.frame) return [];
  const form = formOf(def);
  const all = def.ports.map((_, port) => portPose(piece, port)).map((end) => ({ ...end, foot: footOf(end, form, groundAt) }));
  const ends = all.filter(({ z, foot }) => z >= LOWEST_PIER || (def.frame && z - foot >= LOWEST_PIER));
  const under = (end: Pose & { foot: number }): Pier => ({ ...end, form, system: def.system, seat: seatOf(def), ledge: def.depth, clear: form === 'wide' ? CLEAR_OF_WIDE : (def.legs ?? CLEAR) });
  if (def.kind !== 'double') return ends.map(under);
  // the first two are the ends of one track, and the others those of the track beside it
  const pairs = ends.length === 4 ? [[ends[0], ends[2]], [ends[1], ends[3]]] : ends.length === 2 ? [ends] : [];
  return pairs.map(([a, b]) => under({ ...a, x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, foot: Math.min(a.foot, b.foot) }));
}

/** Where a pier is wanted for several pieces, the first of these forms is the one that is put there. */
const RANK: PierForm[] = ['own', 'wide', 'oval', 'brick', 'post'];

/** Two that are wanted at the same joint made into one, which reaches as high as the higher of them. */
function shared(first: Pier, second: Pier): Pier {
  if (first.form === 'own') return { ...first, both: second.form === 'own' };
  // on the high side of a pier with a ledge lies the other of the two
  const seat = first.ledge ? second.seat : second.ledge ? first.seat : Math.min(first.seat, second.seat);
  if (first.ledge && second.ledge) return { ...first, seat: first.ledge, ledge: undefined }; // both hang down
  return { ...(second.ledge ? second : first), form: first.form, clear: first.clear, seat };
}

/** What is less high than this is not there. */
const LEAST_PIER = 0.5;

/** All the piers on the table: one under every joint above it, and none where a short piece would put two side by side, or where the ground reaches the track. */
export function piersUnder(pieces: Iterable<PlacedPiece>, groundAt = LEVEL): Pier[] {
  const stood: { pier: Pier; joined: boolean }[] = [];
  const all = [...pieces].flatMap((piece) => piersOf(piece, groundAt)).sort((a, b) => RANK.indexOf(a.form) - RANK.indexOf(b.form));
  for (const pier of all) {
    const near = stood.findIndex(({ pier: other }) => Math.hypot(other.x - pier.x, other.y - pier.y) < PIER_APART);
    if (near < 0) stood.push({ pier, joined: false });
    else {
      const other = stood[near];
      if (!other.joined && Math.hypot(other.pier.x - pier.x, other.pier.y - pier.y) < 1) stood[near] = { pier: shared(other.pier, pier), joined: true };
    }
  }
  // a truss that hangs down at the end of a line has nothing beside it that would need the high side of its pier
  return stood.map(({ pier, joined }) => (pier.ledge && !joined ? { ...pier, seat: pier.ledge, ledge: undefined } : pier)).filter(({ form, z, seat, foot }) => (form !== 'own' && !foot) || z - seat - foot >= LEAST_PIER);
}

/** Would a pier of the one stand in the way of the other, where that passes below the top of it? */
export function pierInWay(above: PlacedPiece, below: Trace): boolean {
  if (above.pose.z < LOWEST_PIER && !getDef(above.def).rise) return false;
  return piersOf(above).some((pier) => {
    const limit = pier.clear ** 2;
    for (let i = 0; i < below.points.length; i += 2) {
      if (below.heights[i / 2] > pier.z - 10) continue;
      if ((below.points[i] - pier.x) ** 2 + (below.points[i + 1] - pier.y) ** 2 < limit) return true;
    }
    return false;
  });
}

