import { type PlacedPiece, type SceneryItem, nearestOnPiece, pieceTrace } from '../layout';
import { type Pose, clamp, compose, normAngle, seenFrom } from '../math';
import { isStraight, pathPoseAt } from '../path';
import { type PieceDef, getDef } from '../pieces';
import { type SceneryDef, getSceneryDef } from './catalogue';
import { roomByPlatform, roomFor, sceneryHitsTrack } from './ground';

/** Where things belong that stand beside the track: masts, signals and platforms. */

/** How far a line of sight passes from where it meets the table, for every millimetre above that. */
export interface Lean {
  x: number;
  y: number;
}
export const UPRIGHT: Lean = { x: 0, y: 0 };

/** What lies so far below the ground that hides it is still pointed at: a track in a cutting is, by its slopes. */
const HIDDEN = 12;

/**
 * How far from the middle of a track an item that belongs beside it stands:
 * further off where the track is wide or bends sharply. Null if there is no
 * place for it, as for a platform beside a wall or in a street. A platform on
 * columns reaches over the wall of the deck that it stands beside.
 */
export function offsetBeside(track: PieceDef, { sort, trackside, footprint, level }: SceneryDef): number | null {
  if (!trackside) return null;
  if (level) return trackside.offset;
  const reach = footprint.shape === 'circle' ? footprint.r : footprint.d / 2;
  const clear = (sort === 'platform' ? roomByPlatform : roomFor)(track) + reach + 0.2;
  if (clear <= trackside.offset) return trackside.offset;
  return trackside.straightOnly ? null : clear;
}

/** Where an item stands that belongs beside the track: beside a spot of a path, to the left of it or to the right, and facing it. */
export function besideAt(piece: PlacedPiece, { path, s }: { path: number; s: number }, left: boolean, def: SceneryDef): Pose {
  const track = getDef(piece.def);
  const on = compose(piece.pose, pathPoseAt(track.paths[path], s));
  // between the two tracks of one piece there is nothing but the bed they lie on
  const inside = track.kind === 'double' && left === (path === 1);
  const offset = (inside ? def.trackside?.offset : offsetBeside(track, def)) ?? 0;
  const sign = left ? 1 : -1;
  return {
    x: on.x - sign * offset * Math.sin(on.h),
    y: on.y + sign * offset * Math.cos(on.h),
    z: def.level ? 0 : on.z,
    // the item's front is its +y; turned this way it points back at the rails
    h: normAngle(left ? on.h + Math.PI : on.h),
  };
}

/** Does all of a piece lie on the table, and not in a hill? */
export const onTheGround = ({ frame }: PieceDef, heights: readonly number[]): boolean => frame !== 'tunnel' && heights.every((z) => z <= 0.5);

/**
 * May an item stand beside such a piece, lying where it does? Masts, and
 * platforms that are not on columns, stand on the ground: beside a line up in the air, or in
 * a hill, there is no place for them. Nor is there any round a turntable.
 */
function goesBeside({ trackside, level }: SceneryDef, track: PieceDef, heights: readonly number[]): boolean {
  const { kind, frame, places, shed } = track;
  if (places || shed) return false;
  if (level) return frame === 'viaduct' && heights.every((z) => Math.abs(z - level) < 0.1);
  if (trackside?.hangs) return kind !== 'turnout' && kind !== 'crossing' && (!frame || frame === 'viaduct');
  return onTheGround(track, heights);
}

/** The spot of the track nearest to where somebody points, among the pieces that will do, and which piece it is on. Nobody sees further than to the ground, which their line of sight meets at the height of `floor`. */
export function nearestSpot(pieces: Iterable<PlacedPiece>, x: number, y: number, within: number, lean: Lean, floor: number, will: (track: PieceDef, heights: readonly number[]) => boolean, straightOnly: boolean) {
  let best: { piece: PlacedPiece; path: number; s: number; dist: number } | null = null;
  for (const piece of pieces) {
    const { cx, cy, radius, heights } = pieceTrace(piece);
    const high = Math.max(heights[heights.length >> 1], floor);
    if (high > heights[heights.length >> 1] + HIDDEN) continue;
    const [px, py] = [x + lean.x * high, y + lean.y * high];
    if (Math.hypot(px - cx, py - cy) > radius + within || !will(getDef(piece.def), heights)) continue;
    const hit = nearestOnPiece(piece, px, py, straightOnly ? isStraight : undefined);
    if (hit.dist <= within && (!best || hit.dist < best.dist)) best = { piece, path: hit.path, s: hit.s, dist: hit.dist };
  }
  return best;
}

/** Is a spot on the table to the left of a pose, for whoever looks the way of it? */
export const isLeft = (on: Pose, x: number, y: number): boolean => seenFrom(on, x, y).y >= 0;

/**
 * Where a trackside item stands when the cursor is at (x, y): beside the
 * nearest track within `within`, on the cursor's side of it, facing the
 * rails. Null if no suitable track is that near. `lean` is how far from there
 * the line of sight passes for every millimetre above the table, for those that
 * hang on the side of a viaduct, and `floor` how high it ends.
 */
export function tracksidePose(pieces: Iterable<PlacedPiece>, x: number, y: number, def: SceneryDef, within: number, lean = UPRIGHT, floor = 0): Pose | null {
  const side = def.trackside;
  if (!side) return null;
  const best = nearestSpot(pieces, x, y, within, lean, floor, (track, heights) => offsetBeside(track, def) !== null && goesBeside(def, track, heights), side.straightOnly);
  if (!best) return null;

  const path = getDef(best.piece.def).paths[best.path];
  const s = side.step ? clamp(Math.round(best.s / side.step) * side.step, 0, path.len) : best.s;
  const on = compose(best.piece.pose, pathPoseAt(path, s));
  const high = Math.max(on.z, floor);
  return besideAt(best.piece, { path: best.path, s }, isLeft(on, x + lean.x * high, y + lean.y * high), def);
}

/**
 * The same scenery, with whatever belongs beside the track moved out to where
 * it stands today. Older layouts have masts and platforms nearer to the rails,
 * where the wide trains would brush against them.
 */
export function standBack(scenery: SceneryItem[], pieces: PlacedPiece[]): SceneryItem[] {
  return scenery.map((item) => {
    const def = getSceneryDef(item.kind);
    if (!def.trackside || !sceneryHitsTrack(item, pieces)) return item;
    const at = tracksidePose(pieces, item.pose.x, item.pose.y, def, def.trackside.offset + 5);
    return at ? { ...item, pose: at } : item;
  });
}
