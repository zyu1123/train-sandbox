import { type TrackConflict, insideBoard, trackConflict } from './conflict';
import type { Layout, PlacedPiece } from './layout';
import { type PieceDef, getDef } from './pieces';
import { sceneryHitsTrack, trackHitsScenery } from './scenery';
import { wouldDisplace } from './terrain/changes';
import { groundOf } from './terrain/ground';

/** Beds that are the surface of a street, which lies on the ground. */
const STREET: readonly PieceDef['bed'][] = ['paved', 'setts', 'lawn'];

/** Is it for the ground only? A hill or a street would hang in the air if it were joined to a line above the table. */
const staysDown = ({ frame, bed }: PieceDef): boolean => frame === 'tunnel' || STREET.includes(bed);

/** The same as trackHitsScenery where there are hills: it depends on how high everything stands, and on what is cut away for the track. */
function hitsOnHills(piece: PlacedPiece, layout: Layout): boolean {
  const ground = groundOf(layout);
  return layout.scenery.some((item) => sceneryHitsTrack(item, [piece], ground.standing(item) - item.pose.z)) || wouldDisplace(piece, layout);
}

/** Why a piece of track cannot be laid where it is. `raised`: it is for the ground only. */
export type Blocked = TrackConflict | 'outside' | 'raised' | 'scenery';

/** The same for a certain piece on such a layout, or null if it can lie there. */
export function whyNot(piece: PlacedPiece, layout: Layout): Blocked | null {
  const { board, pieces, scenery, terrain } = layout;
  if (!insideBoard(piece, board)) return 'outside';
  if (staysDown(getDef(piece.def)) && piece.pose.z > 0.5) return 'raised';
  return trackConflict(piece, pieces) ?? ((terrain ? hitsOnHills(piece, layout) : trackHitsScenery(piece, scenery)) ? 'scenery' : null);
}
