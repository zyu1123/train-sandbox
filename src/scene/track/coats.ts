import type { Tint } from '../../core/pieces';
import { type Paint, paint } from '../drawing/ink';

/** What the track and all that carries it is painted with. */

export const CONCRETE = paint('#cdc6b6');
/** Ballast, and that of younger lines, which is grey and holds sleepers of concrete. */
export const GRAVEL = paint('#c1b5a0', 'stones');
export const GREY_GRAVEL = paint('#bcb8ad', 'stones');
/** The ballast of K is a bluish granite, and its sleepers are nearly black. */
export const GRANITE = paint('#b1b3b2', 'stones');
export const WOOD = paint('#9a7d5c');
export const DARK_WOOD = paint('#735e4c');
export const PALE = paint('#dcd7ca');
export const RAIL = paint('#cfd3d8', 'bare');
export const RED = paint('#b5402c');
/** Dark gear and dirty corners: the floor of a steel bridge, the fastenings of a rail, the grooves beside one in a street. */
export const DECK = paint('#8d8678');
export const GROOVE = paint('#6d665a', 'bare');

/** The surfaces of streets. */
export const PAVING = paint('#bbb5a8');
export const SETTS = paint('#b3b8b6', 'setts');
export const LAWN = paint('#b9c092', 'lawn');

/** Steel bridges: red lead, as they were painted for a hundred years, and what came after it. */
export const STEEL: Record<Tint, Paint> = {
  red: paint('#a6482f'), blue: paint('#7596a3'), green: paint('#5c6e60'), brown: paint('#80604a'), grey: paint('#8f938f'), pale: paint('#9db59b'),
};

/** The same colour with the light on it. */
export const lighter = ([r, g, b, pen]: Paint): Paint => [Math.min(r + 42, 255), Math.min(g + 42, 255), Math.min(b + 42, 255), pen];

export const MASONRY = paint('#b9ad96', 'bricks');
export const BRICK = paint('#a9654e', 'bricks');
export const DRESSED_STONE = paint('#d6cdb9', 'stones');
export const CUT_STONE = paint('#c9c3b2', 'bricks');
export const SOOT = paint('#8b8376');
/** Grass a little darker than that of the table, so that a hill stands out from it. */
export const HILLSIDE = paint('#c3c49d', 'ground');
