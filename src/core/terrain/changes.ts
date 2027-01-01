import { type Layout, type PlacedPiece, type SceneryItem, pieceTrace } from '../layout';
import { isDrawn } from '../roads/drawn';
import { inEachOthersWay, isInWater, trackInWay } from '../scenery';
import { type Terrain, WATER, madeOn, tilesRound } from './field';
import { Ground, groundOf } from './ground';
import { LOW, REACH, waysOf } from './ways';

/** What comes of it for all that is on the table when the ground changes, or when something is put on ground that is not level. */

/** Things that cannot stay where they are, because they stand in the water now, in the way of a train, or on something that has come to light under them or been put down there. */
export function displaced({ pieces, scenery }: Pick<Layout, 'pieces' | 'scenery'>, before: Ground, now: Ground): SceneryItem[] {
  const standing = (item: SceneryItem): number => now.standing(item);
  const known = new Set(before.table.scenery);
  const come = scenery.filter((item) => !known.has(item) || (before.covers(item) && !now.covers(item)));
  return scenery.filter((item) => {
    if (isDrawn(item)) return now.floods(item) && !before.floods(item);
    const z = standing(item);
    if (z === before.standing(item)) return false;
    return isInWater(item, z) || !!trackInWay(item, pieces, z - item.pose.z) || come.some((other) => other !== item && inEachOthersWay(item, other, standing));
  });
}

/** Things that are in the way of track which has gone up or down with the ground, and have not been in the way before that. A road that is drawn stays: whoever drew it can draw it otherwise. */
export function crowdedOut({ pieces, scenery }: Pick<Layout, 'pieces' | 'scenery'>, before: Ground, now: Ground): SceneryItem[] {
  const known = new Set(before.table.pieces);
  const moved = pieces.filter((piece) => !known.has(piece));
  if (!moved.length) return [];
  const old = new Map(before.table.scenery.map((item) => [item.id, item]));
  const inWay = (item: SceneryItem, ground: Ground, track: readonly PlacedPiece[]): boolean => !!trackInWay(item, track, ground.standing(item) - item.pose.z);
  return scenery.filter((item) => {
    if (isDrawn(item) || !inWay(item, now, moved)) return false;
    const was = old.get(item.id);
    return !was || !inWay(was, before, before.table.pieces);
  });
}

/** Is any of the ground within so far of a spot higher or lower than the table? */
function isUneven(ground: Ground, x: number, y: number, far: number): boolean {
  return tilesRound(x, y, far).some((key) => ground.tile(key));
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

/**
 * What a thing would do that is put on ground that is not level, or null if it
 * does no harm. The ground is levelled for it: a tunnel may open up under it,
 * and what stands on the slope above it would come down on it.
 */
export function wouldUpset(item: SceneryItem, layout: Layout): 'track' | 'scenery' | null {
  const ground = groundOf(layout);
  if (ground.isLevel || isDrawn(item)) return null;
  const { pieces } = layout;
  if (!ground.isTunnelled(item.pose.x, item.pose.y) && !layout.scenery.some((other) => inEachOthersWay(item, other))) return null;
  const scenery = [...layout.scenery, item];
  const now = new Ground({ ...layout, scenery }, ground);
  if (now.tunnels.bores.length < ground.tunnels.bores.length) return 'track';
  return displaced({ pieces, scenery }, ground, now).length ? 'scenery' : null;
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
