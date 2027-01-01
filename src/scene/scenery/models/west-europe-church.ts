import { paint } from '../../drawing/ink';
import {
  CAST_IRON, CLAY_EDGE, COPING, GILT, GRAVEL, LAWN, LEAD, OAK, PAINTED, type Point, ROSES, TRIM,
  arc, arched, casement, slopes, turned, upright,
} from '../kit/europe';
import { bench, border } from '../kit/europe-yard';
import { gable, posy, sapling } from '../kit/parts';
import { figure } from '../kit/people';
import { type Kinds, Site, type Spot } from '../kit/site';
import { clock } from '../kit/station';

/** A village church as in the hills of Bavaria, white all over, with an onion of green copper on its tower. */

const [X, Z] = [50, 27];
/** The middle of the church from front to back. */
const AXIS = 5;
const WALL = paint('#f3e9d1');
const BAND = paint('#e2c27c');
const TILES = paint('#a5573d', 'tiles');
const COPPER = paint('#86ab9a', 'ribs');
const DOOR = paint('#6f4a34', 'ribs');

/** A pillar that leans against the wall and keeps it up, with a slope of tiles on it. */
function buttress(b: Site, u: number, high: number, out = 3.4): void {
  b.at(u, 0, 0, () => {
    b.prism(WALL, [[-out, 0.5], [0, 0.5], [0, high], [-out, high * 0.72]], -1.2, 1.2);
    b.prism(TILES, [[-out - 0.5, high * 0.72 - 0.4], [0, high], [0, high + 0.9], [-out - 0.5, high * 0.72 + 0.5]], -1.6, 1.6, false);
  }, Math.PI / 2);
}

/** The nave and, a little narrower and lower, the choir, which ends in half an octagon. */
function nave(b: Site): void {
  const [LEFT, RIGHT, HALF, EAVE] = [-20, 20, 12, 35];
  b.facing(0).block(WALL, LEFT, RIGHT, 0.5, EAVE, AXIS - HALF, AXIS + HALF).block(COPING, LEFT + 0.1, RIGHT + 0.5, 0.5, 3, AXIS - HALF - 0.5, AXIS + HALF + 0.5, false);
  b.block(BAND, LEFT + 0.1, RIGHT - 0.1, EAVE - 2, EAVE + 0.2, AXIS - HALF - 0.6, AXIS + HALF + 0.6, false);
  gable(b, TILES, { width: RIGHT - LEFT, depth: 2 * HALF, eave: EAVE, rise: 23, over: 1.4, x: (LEFT + RIGHT) / 2, z: AXIS, thick: 1, wall: WALL, verge: CLAY_EDGE, ridge: CLAY_EDGE });
  for (const [turn, windows] of [[Math.PI, [5, -5, -15]], [0, [-15, -5, 5, 15]]] as const) {
    b.facing(turn, 0, 0, AXIS + (turn ? -HALF : HALF));
    for (const u of windows) casement(b, u, 11, 5, 13, { arch: 2.5, panes: [2, 5], round: BAND, band: 1, sill: TRIM });
    for (const u of [-10, 0, 10]) buttress(b, u, 27);
  }

  const [end, low, top] = [34, 30, 47];
  /** The outline of the choir from the nave round to the nave again, as x and z. */
  const plan: Point[] = [[RIGHT, -9], [end, -9], [end + 6.4, -4], [end + 6.4, 4], [end, 9], [RIGHT, 9]];
  b.facing(Math.PI);
  const outline = (more: number): Point[] => plan.map(([x, z]): Point => [-x - Math.sign(x - RIGHT) * more, -(AXIS + z + Math.sign(z) * more)]).reverse();
  upright(b, WALL, outline(0), 0.5, low);
  upright(b, COPING, outline(0.5), 0.5, 3, false);
  upright(b, BAND, outline(0.6), low - 1.8, low, false);
  b.facing(0);
  // its roof comes together over the altar
  const peak: Spot = [end - 3, top, AXIS];
  const foot = plan.map(([x, z]): Spot => [x === RIGHT ? x : peak[0] + (x - peak[0]) * 1.12, top - (top - low) * 1.12, AXIS + z * 1.12]);
  const ridge: Spot = [RIGHT, top, AXIS];
  b.facet(TILES, [foot[1], foot[0], ridge, peak]).facet(TILES, [foot[5], foot[4], peak, ridge]);
  for (let i = 1; i < 4; i++) b.facet(TILES, [foot[i + 1], foot[i], peak]);
  b.facet(CLAY_EDGE, foot);
  b.rod(CLAY_EDGE, ridge, peak, 0.6, { sides: 6 });
  for (let i = 1; i < 5; i++) b.rod(CLAY_EDGE, foot[i], peak, 0.45, { sides: 4, open: true });
  b.rod(GILT, [peak[0], top, AXIS], [peak[0], top + 6, AXIS], 0.2, { sides: 5 }).block(GILT, peak[0] - 0.2, peak[0] + 0.2, top + 4, top + 4.4, AXIS - 1.2, AXIS + 1.2, false);
  for (const turn of [Math.PI, 0]) {
    b.facing(turn, 27, 0, AXIS + (turn ? -9 : 9));
    casement(b, 0, 11, 4.4, 9.4, { arch: 2.2, panes: [2, 4], round: BAND, band: 1, sill: TRIM });
  }
  b.facing(Math.PI / 2, end + 6.4, 0, AXIS);
  casement(b, 0, 11, 4, 9.4, { arch: 2, panes: [2, 4], round: BAND, band: 1, sill: TRIM });
}

/** The tower: bells under a clock, the clock under a roof that nobody but a coppersmith could have thought of. */
function tower(b: Site): void {
  const [x, half, top] = [-30, 10, 83];
  b.facing(0).block(WALL, x - half, x + half, 0.5, top, AXIS - half, AXIS + half).block(COPING, x - half - 0.5, x + half, 0.5, 3, AXIS - half - 0.5, AXIS + half + 0.5, false);
  for (const v of [30, 56]) b.block(BAND, x - half - 0.5, x + half + 0.5, v, v + 1.2, AXIS - half - 0.5, AXIS + half + 0.5, false);
  b.block(BAND, x - half - 1.2, x + half + 1.2, top - 1.4, top + 0.4, AXIS - half - 1.2, AXIS + half + 1.2, false);
  for (const turn of [Math.PI, 0, Math.PI / 2, -Math.PI / 2]) {
    b.facing(turn, x + half * Math.sin(turn), 0, AXIS + half * Math.cos(turn));
    // painted stones at the corners, because real ones were too dear
    for (const s of [-1, 1]) for (const [v0, v1] of [[31.2, 56], [57.2, top - 1.4]]) b.rect(BAND, s > 0 ? half - 2 : -half, s > 0 ? half : -half + 2, v0, v1, 0.12);
    b.shape(BAND, arched(0, 4, 58.4, 65.4), 0.12).shape(paint('#7a6652', 'boards'), arched(0, 3, 59.2, 65.4), 0.24).rect(BAND, -0.35, 0.35, 59.2, 68, 0.36);
    clock(b, 0, 76, 0.8, 4.6);
    if (turn !== Math.PI / 2) casement(b, 0, 38, 3, 6, { arch: 1.5, panes: [1, 1], round: BAND, band: 0.8, sill: null });
  }
  slopes(b.facing(0), COPPER, [half + 1.8, top + 0.4, half + 1.8], [7.6, 88.6, 7.6], x, AXIS, LEAD);
  turned(b, COPPER, 8, [[8.6, 88], [8.2, 90.6], [10.6, 95], [11.6, 100], [10.9, 105.4], [8, 111], [4.6, 116], [2.4, 121.4], [1.2, 129], [0.5, 136]], x, AXIS);
  b.ball(GILT, x, 137, AXIS, 1.3, 1.3, 1.3, { round: 8, rows: 6 }).block(GILT, x - 0.3, x + 0.3, 138, 149, AXIS - 0.3, AXIS + 0.3, false).block(GILT, x - 2.6, x + 2.6, 143.4, 144.1, AXIS - 0.28, AXIS + 0.28, false);
}

/** A stone with a round head, or a cross of iron, and a bed of flowers before it. */
function grave(b: Site, u: number, w: number, i: number): void {
  if (i % 3 === 2) b.block(CAST_IRON, u - 0.25, u + 0.25, 0.5, 7, w - 0.2, w + 0.2, false).block(CAST_IRON, u - 1.5, u + 1.5, 4.6, 5.1, w - 0.2, w + 0.2, false).rod(GILT, [u, 4.85, w - 0.3], [u, 4.85, w + 0.3], 0.7, { sides: 7 });
  else b.prism(i % 2 ? COPING : paint('#a7a79e'), [[u - 1.5, 0.5], [u + 1.5, 0.5], ...arc(u, 1.5, 3.4 + (i % 2), 1.4, { n: 4 })], w - 0.5, w + 0.5, false);
  b.block(paint('#8a7458'), u - 1.5, u + 1.5, 0.5, 1, w + 0.6, w + 4, false);
  for (const [du, dw] of [[-0.8, 1.4], [0.7, 2], [-0.4, 3]]) b.ball(paint(ROSES[(i + (du > 0 ? 1 : 0)) % 3], 'leaves'), u + du, 1.2, w + dw, 0.6, 0.6, 0.6, { round: 5, rows: 3 });
}

/** Round it a wall, a gate with a roof, the graves, an old lime tree, and a wedding. */
function yard(b: Site): void {
  const [gate, door, porch] = [30, 15, AXIS - 12];
  b.facing(0).block(LAWN, -X, X, 0, 0.5, -Z, Z, false).block(GRAVEL, -gate - 3.4, -gate + 3.4, 0.5, 0.65, -Z, -12.4, false).block(GRAVEL, -gate + 3.4, -door + 6, 0.5, 0.65, -21.6, porch - 6.2, false);
  // the porch over the door of the church
  b.facing(Math.PI, 0, 0, porch);
  b.block(WALL, door - 5, door + 5, 0.5, 13, 0, 5.6).block(COPING, door - 5.4, door + 5.4, 0.5, 2.4, 0, 6, false);
  b.facing(Math.PI / 2);
  gable(b, TILES, { width: 7, depth: 10, eave: 13, rise: 6, over: 0.9, x: -porch + 2.4, z: -door, thick: 0.8, wall: WALL, verge: CLAY_EDGE, ridge: CLAY_EDGE });
  b.facing(Math.PI, 0, 0, porch - 6);
  b.shape(BAND, arched(door, 3.8, 0.5, 8.4), 0.12).shape(DOOR, arched(door, 2.9, 0.5, 8.4), 0.24).rect(OAK, door - 0.14, door + 0.14, 0.5, 11, 0.36).rect(GILT, door + 0.4, door + 0.7, 5, 6.2, 0.36).block(COPING, door - 4, door + 4, 0.5, 1.1, 0, 2, false);

  b.facing(Math.PI);
  const rail = (u0: number, u1: number, w0: number, w1: number): void => void b.block(WALL, u0, u1, 0.5, 4.6, w0, w1).block(TILES, u0 - 0.5, u1 + 0.5, 4.6, 5.4, w0 - 0.5, w1 + 0.5, false);
  rail(-X + 0.6, gate - 4.4, Z - 2, Z - 0.6);
  rail(gate + 4.4, X - 0.6, Z - 2, Z - 0.6);
  rail(-X + 0.6, -X + 2, -Z + 0.6, Z - 2);
  rail(X - 2, X - 0.6, -Z + 0.6, Z - 2);
  rail(-X + 2, X - 2, -Z + 0.6, -Z + 2);
  for (const s of [-1, 1]) b.block(OAK, gate + s * 4 - 0.5, gate + s * 4 + 0.5, 0.5, 13, Z - 1.9, Z - 0.7, false);
  b.facing(0);
  gable(b, paint('#8d7c69', 'tiles'), { width: 9.4, depth: 3.4, eave: 13, rise: 3, over: 1, x: -gate, z: -Z + 2.4, thick: 0.6, wall: OAK });

  b.facing(Math.PI);
  for (const [i, [u, w]] of ([[-44, 13], [-38.6, 14], [-33, 13.4], [-27.4, 14], [-42, 20.4], [-36, 20.8], [-29.4, 20.4], [-6, 19.6]] as const).entries()) grave(b, u, w - 3, i);
  sapling(b, 40, 0.5, 13.6, 35, 7.4, paint('#7d9150', 'leaves'));
  bench(b, 30, 6.6, { long: 11, coat: OAK });
  for (const s of [-1, 1]) border(b, door + s * 7.4 - 2, door + s * 7.4 + 2, 10, ['#f0e8d6', '#efc4bd', '#e6b84a'], 1.7);

  // the bride throws her flowers, and somebody has to take the picture
  figure(b, door - 1.6, 17, { top: '#f2ebdc', bottom: '#f2ebdc', skirt: true, hair: 'brown', long: true }, 0.1, 0.65);
  b.at(door - 1.6, 0.65, 17, () => b.rod(PAINTED, [0, 0.4, 0], [0, 5, 0], 2.4, { to: 1, sides: 9, open: true }).facet(PAINTED, [[-1, 11.2, -0.9], [1, 11.2, -0.9], [1.7, 1, -3.2], [-1.7, 1, -3.2]]), 0.1);
  posy(b, door - 1.4, 6.4, 18.6, 0.9, ROSES);
  figure(b, door + 2.2, 16.6, { top: '#434a55', bottom: '#434a55', hair: 'black', scarf: '#efe8d8' }, -0.1, 0.65);
  figure(b, door - 9, 21.4, { top: '#7f8a5c', bottom: '#6a5f50', holds: 'camera' }, 2.1, 0.5);
}

function church(): Site {
  const b = new Site();
  yard(b);
  nave(b);
  tower(b);
  return b;
}

export const EUROPE_CHURCH: Kinds = { 'church-west': { '': church } };
