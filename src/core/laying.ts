import { type TrackConflict, insideBoard, trackConflict } from './conflict';
import { crowdsOutPiers } from './footing';
import { type Layout, type PlacedPiece, pieceTrace } from './layout';
import { getDef, staysDown } from './pieces';
import { type Pier, isInGround } from './piers';
import { trackHitsScenery, trackInWay } from './scenery';
import { wouldDisplace } from './terrain/changes';
import { Ground, groundOf } from './terrain/ground';
import { LOW, NEARLY } from './terrain/ways';

/** The same as trackHitsScenery where there are hills: it depends on how high everything stands. */
function hitsOnHills(piece: PlacedPiece, layout: Layout): boolean {
  const ground = groundOf(layout);
  return layout.scenery.some((item) => trackInWay(item, [piece], ground.standing(item) - item.pose.z, (x, y) => ground.at(x, y)));
}

/** Is a piece that is for the ground only above that? On a hill it may be by a little, for the ground comes up to it there. */
function hangsInTheAir(piece: PlacedPiece, layout: Layout): boolean {
  if (piece.pose.z <= 0.5 || !staysDown(getDef(piece.def))) return false;
  const ground = groundOf(layout);
  const { points, heights } = pieceTrace(piece);
  return heights.some((z, i) => {
    const under = ground.at(points[2 * i], points[2 * i + 1]);
    return z > (under > LOW ? under + NEARLY : 0.5);
  });
}

/** Is there no pier under a line because that lies on a hill? It has to do so still when the piece is there, for which the hill is cut through or has a tunnel led through it. */
function buriedWith(piece: PlacedPiece, layout: Layout): (pier: Pier) => boolean {
  const ground = groundOf(layout);
  let then: Ground | undefined;
  return (pier) => {
    if (!isInGround(pier, (x, y) => ground.at(x, y))) return false;
    then ??= new Ground({ ...layout, pieces: [...layout.pieces.filter(({ id }) => id !== piece.id), piece] }, ground);
    return isInGround(pier, (x, y) => then!.at(x, y));
  };
}

/** Why a piece of track cannot be laid where it is. `raised`: it is for the ground only. */
export type Blocked = TrackConflict | 'outside' | 'raised' | 'scenery';

/** What is in the way of a certain piece on such a layout, with the ground as it lies now. */
export function inItsWay(piece: PlacedPiece, layout: Layout): Blocked | null {
  const { board, pieces, scenery, terrain } = layout;
  if (!insideBoard(piece, board)) return 'outside';
  if (hangsInTheAir(piece, layout)) return 'raised';
  if (!terrain) return trackConflict(piece, pieces) ?? (trackHitsScenery(piece, scenery) || crowdsOutPiers(piece, layout) ? 'scenery' : null);
  const ground = groundOf(layout);
  return trackConflict(piece, pieces, buriedWith(piece, layout)) ?? (hitsOnHills(piece, layout) || crowdsOutPiers(piece, layout, (x, y) => ground.at(x, y)) ? 'scenery' : null);
}

/** Why it cannot lie there, or null if it can. Where there are hills, that is also because of what would have to go once the ground is cut away for it. */
export const whyNot = (piece: PlacedPiece, layout: Layout): Blocked | null => inItsWay(piece, layout) ?? (layout.terrain && wouldDisplace(piece, layout) ? 'scenery' : null);
