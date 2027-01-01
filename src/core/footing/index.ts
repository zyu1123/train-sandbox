import type { Board } from '../board';
import { type PlacedPiece, type SceneryItem, pieceTrace } from '../layout';
import { compose, pose } from '../math';
import { getDef } from '../pieces';
import { FOOT, type GroundAt, LEVEL, type Pier, footOf, isInGround, isOnTrack, piersOf, piersUnder } from '../piers';
import { makeRoom } from '../scenery/catalogue';
import { overlap, reachOf } from '../scenery/patches';
import { Cells } from '../terrain/cells';
import { type Kept, keptBy, keptRound } from './kept';
import { ROUND_ABOUT, Search, type Standing } from './search';
import { LEG, shapeOf, standsOn } from './shape';

/**
 * Where the piers of a line really stand. Usually that is under every joint of
 * it. But one that would stand on a road makes room for that, and so it does in
 * a field for what stands there, so that both can lie below a line in the air.
 * So it does for another track below: nobody can lay one like that on the
 * table, but there may have been a hill with a tunnel through it. All that is
 * found out from what is on the table and never stored: when the road has gone
 * the pier is back in its place.
 */

interface Table {
  board: Board;
  pieces: readonly PlacedPiece[];
  scenery: readonly SceneryItem[];
}

/** Nothing takes up more room round the middle of a pier in its usual place than this. */
const WIDEST = 40;

/** The legs of bridges of arches. They belong to the bridge, and nothing can move them. */
const legsOf = (pieces: readonly PlacedPiece[]): Pier[] => pieces.flatMap((piece) => (getDef(piece.def).frame === 'arch' ? piersOf(piece) : []));

/** Each of these piers in its place once it has made room, or null if there is none for it. */
function settled(piers: readonly Pier[], { board, pieces }: Pick<Table, 'board' | 'pieces'>, kept: readonly Kept[]): (Pier | null)[] {
  const usual = piers.map((pier): Standing => ({ pier, shape: shapeOf(pier) }));
  const grounds = new Cells<Kept>();
  for (const one of kept) grounds.add(one, one.ground.x, one.ground.y, one.far + WIDEST);
  const traces = pieces.map(pieceTrace);
  const isInWay = usual.map(({ pier, shape }) => grounds.at(pier.x, pier.y).some(({ ground }) => standsOn(shape, ground)) || traces.some((trace) => isOnTrack(pier, trace)));
  // those that need not move come first, and the others keep clear of them
  const standing = [...legsOf(pieces).map((pier): Standing => ({ pier, shape: shapeOf(pier) })), ...usual.filter((_, i) => !isInWay[i])];
  return piers.map((pier, i) => {
    if (!isInWay[i]) return pier;
    const moved = new Search(pier, { board, pieces, kept, piers: standing }).best();
    if (moved) standing.push({ pier: moved, shape: shapeOf(moved) });
    return moved;
  });
}

/** A pier let down to the ground where it stands now. */
function letDown(pier: Pier, groundAt: GroundAt): Pier {
  if (groundAt === LEVEL) return pier;
  if (!pier.beam) return { ...pier, foot: footOf(pier, FOOT[pier.form], groundAt) };
  const legs = pier.beam.legs.map(({ at }) => ({ at, foot: footOf(compose(pier, pose(0, at)), [LEG, LEG], groundAt) }));
  return { ...pier, foot: Math.min(...legs.map(({ foot }) => foot)), beam: { ...pier.beam, legs } };
}

/** The piers of all the track on a table, or of some of it, where they stand. One that finds no place stays where it is. */
export function footings(table: Table, groundAt = LEVEL, piers = piersUnder(table.pieces, groundAt)): Pier[] {
  if (!piers.length) return piers;
  const found = settled(piers, table, table.scenery.flatMap(keptBy));
  return piers.map((pier, i) => (found[i] && found[i] !== pier ? letDown(found[i], groundAt) : pier));
}

// ---------------------------------------------------------------------------
// Is there room for them?

/** What was asked last. As long as something is only held over a table that stays the same. */
let last: { table: Table; pieces: number; things: number; piers: readonly Pier[] } | null = null;

function standingOn(table: Table): readonly Pier[] {
  const { board, pieces, scenery } = table;
  const isSame = last?.table.pieces === pieces && last.table.scenery === scenery && last.table.board === board && last.pieces === pieces.length && last.things === scenery.length;
  if (!isSame) last = { table: { board, pieces, scenery }, pieces: pieces.length, things: scenery.length, piers: footings(table, LEVEL, [...usualUnder(pieces)]) };
  return last!.piers;
}

const usual = new WeakMap<readonly PlacedPiece[], { count: number; piers: readonly Pier[] }>();

/** All that so much track stands on, each in its usual place. */
function usualUnder(pieces: readonly PlacedPiece[]): readonly Pier[] {
  let known = usual.get(pieces);
  if (known?.count !== pieces.length) usual.set(pieces, (known = { count: pieces.length, piers: [...piersUnder(pieces), ...legsOf(pieces)] }));
  return known.piers;
}

/** Those that find no place although they had one before. */
const isCrowdedOut = (piers: readonly Pier[], now: readonly (Pier | null)[], before: () => readonly Pier[]): boolean => {
  const lost = piers.filter((_, i) => !now[i]);
  if (!lost.length) return false;
  const stuck = before();
  return lost.some(({ x, y }) => !stuck.some((pier) => Math.hypot(pier.x - x, pier.y - y) < 1));
};

/**
 * Do the piers of the lines above keep an item from standing there? They make
 * room for a road, and for what there is in a field, unless there is nowhere
 * else for one of them. Anything else has to look for a place between them.
 */
export function isAmongPiers(item: SceneryItem, table: Table, groundAt = LEVEL): boolean {
  const own = keptBy(item);
  if (!own.length) return false;
  const far = reachOf(item) + 2 * ROUND_ABOUT;
  const near = usualUnder(table.pieces).filter((pier) => Math.hypot(pier.x - item.pose.x, pier.y - item.pose.y) < far && !isInGround(pier, groundAt));
  if (!near.length) return false;
  const others = table.scenery.some(({ id }) => id === item.id) ? table.scenery.filter(({ id }) => id !== item.id) : table.scenery;
  if (!makeRoom(item.kind)) {
    const isIn = ({ ground, room }: Kept, pier: Pier): boolean => {
      const shape = shapeOf(pier);
      return standsOn(shape, ground) || (room > shape.under && overlap(shape.head, ground));
    };
    return standingOn({ ...table, scenery: others }).some((pier) => own.some((kept) => isIn(kept, pier)) && !isInGround(pier, groundAt));
  }
  const kept = keptRound(others, item.pose.x, item.pose.y, far + ROUND_ABOUT);
  return isCrowdedOut(near, settled(near, table, [...kept, ...own]), () => {
    const before = settled(near, table, kept);
    return near.filter((_, i) => !before[i]);
  });
}

/** Would a pier be left without a place if a piece of track lay there: one of its own, or one of a line that it passes below? */
export function crowdsOutPiers(piece: PlacedPiece, { board, pieces, scenery }: Table, groundAt = LEVEL): boolean {
  const { cx, cy, radius } = pieceTrace(piece);
  const kept = keptRound(scenery, cx, cy, radius + 2 * ROUND_ABOUT);
  if (!kept.length) return false;
  const others = pieces.filter((other) => other.id !== piece.id && Math.hypot(pieceTrace(other).cx - cx, pieceTrace(other).cy - cy) < radius + pieceTrace(other).radius + 2 * ROUND_ABOUT);
  const near = (piers: readonly Pier[]): Pier[] => piers.filter((pier) => Math.hypot(pier.x - cx, pier.y - cy) < radius + ROUND_ABOUT && !isInGround(pier, groundAt));
  const all = [...others, piece];
  const piers = near(piersUnder(all));
  if (!piers.length) return false;
  return isCrowdedOut(piers, settled(piers, { board, pieces: all }, kept), () => {
    const before = near(piersUnder(others));
    const placed = settled(before, { board, pieces: others }, kept);
    return before.filter((_, i) => !placed[i]);
  });
}
