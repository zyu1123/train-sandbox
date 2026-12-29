import { type Layout, type PlacedPiece, type SceneryItem, pieceTrace } from '../layout';
import { inEachOthersWay, isInWater, sceneryHitsTrack } from '../scenery';
import { TILE, type Terrain, WATER, keyOf, madeOn, tileAt } from './field';
import { Ground, groundOf } from './ground';
import { LOW, REACH, waysOf } from './ways';

/** What comes of it for all that is on the table when the ground changes, or when something is put on ground that is not level. */

/** Things that cannot stay where they are, because they stand in the water now, in the way of a train, or on something that has come to light under them. */
export function displaced({ pieces, scenery }: Pick<Layout, 'pieces' | 'scenery'>, before: Ground, now: Ground): SceneryItem[] {
  const standing = (item: SceneryItem): number => now.standing(item);
  const uncovered = scenery.filter((item) => before.covers(item) && !now.covers(item));
  return scenery.filter((item) => {
    const z = standing(item);
    if (z === before.standing(item)) return false;
    return isInWater(item, z) || sceneryHitsTrack(item, pieces, z - item.pose.z) || uncovered.some((other) => other !== item && inEachOthersWay(item, other, standing));
  });
}

/** Is any of the ground within so far of a spot higher or lower than the table? */
function isUneven(ground: Ground, x: number, y: number, far: number): boolean {
  for (let column = tileAt(x - far); column * TILE <= x + far; column++) {
    for (let row = tileAt(y - far); row * TILE <= y + far; row++) if (ground.tile(keyOf(column, row))) return true;
  }
  return false;
}

/**
 * Would anything have to go if a piece of track lay where it is held? A
 * mountain is cut through for it, or has a tunnel led through it, and whatever
 * stood on that comes down.
 */
export function wouldDisplace(piece: PlacedPiece, layout: Layout): boolean {
  const ground = groundOf(layout);
  const { cx, cy, radius } = pieceTrace(piece);
  if (ground.isLevel || !isUneven(ground, cx, cy, radius + REACH)) return false;
  if (!layout.scenery.some(({ pose: { x, y } }) => Math.hypot(x - cx, y - cy) < radius + 2 * REACH)) return false;
  const pieces = [...layout.pieces, piece];
  return displaced({ pieces, scenery: layout.scenery }, ground, new Ground({ ...layout, pieces }, ground)).length > 0;
}

/** The same for a thing that is put on the ground over a tunnel, which may open up under it. */
export function wouldBreakIn(item: SceneryItem, layout: Layout): boolean {
  const ground = groundOf(layout);
  if (!ground.isTunnelled(item.pose.x, item.pose.y)) return false;
  const scenery = [...layout.scenery, item];
  const now = new Ground({ ...layout, scenery }, ground);
  return now.tunnels.bores.length < ground.tunnels.bores.length || displaced({ pieces: layout.pieces, scenery }, ground, now).length > 0;
}

/** The track that lies on a bank across the water, where there would be a river if it were a bridge. */
export const damming = (terrain: Terrain | undefined, pieces: readonly PlacedPiece[]): PlacedPiece[] =>
  !terrain
    ? []
    : pieces.filter((piece) => {
        if (waysOf(piece).some(({ under }) => under > 0)) return false;
        const { points, heights } = pieceTrace(piece);
        return heights.some((z, i) => z <= LOW && madeOn(terrain, points[2 * i], points[2 * i + 1]) < WATER);
      });
