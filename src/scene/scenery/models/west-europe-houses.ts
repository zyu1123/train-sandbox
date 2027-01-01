import { type Paint, paint } from '../../drawing/ink';
import {
  BRICK, CAST_IRON, CLAY, CLAY_EDGE, COPING, GERANIUMS, LAWN, OAK, PAINTED, type Point, SETTS, SLATE, SLATE_EDGE, TRIM,
  arc, arched, beam, casement, chimney, dormer, shapedWall, sign, upright,
} from '../kit/europe';
import { bench, pales, wallLantern, woodpile } from '../kit/europe-yard';
import { fruitTree, kitchenGarden } from '../kit/garden';
import { P, aerial, bicycle, bush, gable, guard, pent, washing } from '../kit/parts';
import { FOLK, figure } from '../kit/people';
import { Site } from '../kit/site';

/** Houses of old towns: of timber and plaster, of red brick, and with gables to be proud of. */

const [X, Z] = [26, 21];

/** Somebody in white with red legs, who comes back every spring to a nest on the chimney. */
function stork(b: Site, u: number, v: number, w: number): void {
  const [straw, red] = [paint('#a98f5f', 'needles'), paint('#cf4a35', 'bare')];
  b.rod(straw, [u, v, w], [u, v + 1.5, w], 1.9, { to: 2.7, sides: 9 }).rod(red, [u, v + 1.4, w], [u, v + 3.4, w], 0.18, { sides: 3 });
  b.ball(PAINTED, u, v + 4, w, 1.5, 0.95, 0.9, { round: 7, rows: 4 }).ball(P.dark, u - 1.3, v + 3.9, w, 0.9, 0.5, 0.65, { round: 5, rows: 3 });
  b.rod(PAINTED, [u + 1, v + 4.2, w], [u + 1.5, v + 6, w], 0.45, { to: 0.36, sides: 5 }).rod(red, [u + 1.5, v + 5.8, w], [u + 3.3, v + 5.4, w], 0.24, { to: 0.04, sides: 4 });
}

/** A house of oak and plaster with its gable to the street, the upper floor a little wider than the one below. */
export function timbered(): Site {
  const b = new Site();
  const [MID, FRONT, BACK, HALF, FLOOR, EAVE, RISE] = [5, -13, 15, 15, 16, 31, 23];
  const [wood, wall, green] = [paint('#74432f'), paint('#f0e2c2'), paint('#5d7a5a', 'boards')];
  const [half, mid, long] = [HALF + 1, (BACK - 1.2 + FRONT) / 2, BACK - FRONT + 2.4];
  b.facing(0).block(LAWN, -X, X, 0, 0.5, -Z, Z, false).block(SETTS, -10.6, X, 0.5, 0.8, -Z, FRONT, false);
  b.block(wall, MID - HALF, MID + HALF, 0.5, FLOOR, FRONT, BACK).block(COPING, MID - HALF - 0.4, MID + HALF + 0.4, 0.5, 4, FRONT - 0.4, BACK + 0.4, false);
  b.block(wall, MID - half, MID + half, FLOOR, EAVE, mid - long / 2, mid + long / 2).block(wood, MID - half - 0.3, MID + half + 0.3, FLOOR - 0.5, FLOOR + 1, mid - long / 2 - 0.3, mid + long / 2 + 0.3, false);
  b.facing(Math.PI / 2);
  gable(b, CLAY, { width: long, depth: 2 * half, eave: EAVE, rise: RISE, over: 1.7, x: -mid, z: MID, thick: 0.9, wall, verge: wood, ridge: CLAY_EDGE });

  const post = (u: number, v0: number, v1: number): void => beam(b, wood, [u, v0], [u, v1], 1.1);
  const rail = (reach: number, v: number, thick = 1): void => beam(b, wood, [-reach, v], [reach, v], thick, 0.24);
  const slant = (u0: number, v0: number, u1: number, v1: number): void => beam(b, wood, [u0, v0], [u1, v1], 0.8, 0.22);
  /** How far to either side the gable reaches, so high above the eaves. */
  const reach = (v: number): number => half * (1 - v / RISE);

  // the front: crosses under the windows, and flowers wherever there is a sill to put them on
  b.facing(Math.PI, MID, 0, mid - long / 2);
  for (const u of [-15.4, -12.2, -4.5, 4.5, 12.2, 15.4]) post(u, FLOOR + 1, EAVE);
  rail(half, 20.8);
  rail(half, EAVE - 0.7, 1.4);
  for (const [u, k] of [[-8.35, 3.3], [0, 3.9], [8.35, 3.3]]) {
    slant(u - k, 17.2, u + k, 20.4);
    slant(u - k, 20.4, u + k, 17.2);
    casement(b, u, 22, k * 2 - 1.6, 7, { panes: [2, 3], sill: null, curtains: true, flowers: GERANIUMS });
  }
  for (const s of [-1, 1]) slant(s * 15.2, 21.6, s * 12.4, 29.6);
  // the gable, with beams that lean against each other and hold it all together
  for (const v of [8.8, 15.4]) rail(reach(v) - 0.3, EAVE + v);
  for (const u of [-6.6, 0, 6.6]) post(u, EAVE, EAVE + 8.8);
  for (const u of [-2.6, 2.6]) post(u, EAVE + 8.8, EAVE + 15.4);
  post(0, EAVE + 15.4, EAVE + 21);
  for (const s of [-1, 1]) {
    slant(s * 13.8, EAVE, s * 7.4, EAVE + 8.4);
    slant(s * 6.2, EAVE + 9.2, s * 3, EAVE + 15);
    casement(b, s * 3.3, EAVE + 2.2, 4.4, 5, { panes: [2, 2], sill: null });
    beam(b, wood, [s * (half - 0.4), EAVE + 0.6], [s * 0.4, EAVE + RISE - 0.6], 1.2, 0.28);
  }
  casement(b, 0, EAVE + 10.2, 3.6, 4, { panes: [2, 1], sill: null });

  // the ground floor: a door in an arch of stone with the year over it, and a bench for the evening
  b.facing(Math.PI, MID, 0, FRONT - 0.42);
  for (const u of [-14, -7, 0, 7, 14]) b.prism(wood, [[u - 0.5, FLOOR - 3.2], [u + 0.5, FLOOR - 3.2], [u + 0.5, FLOOR - 0.5], [u - 0.5, FLOOR - 0.5]], 0, 1.7, false);
  b.shape(COPING, arched(7.6, 4, 0.8, 9.4, 3.2), 0.12).shape(green, arched(7.6, 3, 0.8, 9.4, 2.3), 0.24).rect(P.glass, 6.2, 9, 7.6, 10, 0.36).rect(P.brown, 9.3, 9.8, 5.4, 7, 0.36);
  b.block(COPING, 3.6, 11.6, 0.8, 1.8, 0.4, 2.8, false).drawn(sign('1687', 3.8, 1.3, (pen) => pen.ground('#b5a98f').text('1687', 1.9, 0.65, 1.2, '#4a3325', { type: 'roman' })), 7.6, 11, 0.36);
  casement(b, -8.4, 6.4, 6.6, 6.4, { round: COPING, shutters: green, panes: [2, 3], curtains: true, flowers: GERANIUMS });
  casement(b, 1, 6.4, 3, 5.4, { round: COPING, panes: [2, 2] });
  b.at(13.2, 9.6, 0, () => wallLantern(b, 0, 0, 2.4));
  bench(b, -8.4, 4.4, { long: 9, coat: OAK, v: 0.8 });

  // the sides and the back
  for (const [turn, x, z, wide, windows] of [[Math.PI / 2, MID + half, mid, long / 2, [-8, 8]], [-Math.PI / 2, MID - half, mid, long / 2, [-8, 8]], [0, MID, mid + long / 2, half, [-8.4, 0, 8.4]]] as const) {
    b.facing(turn, x, 0, z);
    for (let i = 0; i <= 6; i++) post((wide - 0.6) * (i / 3 - 1), FLOOR + 1, EAVE);
    rail(wide, 22.6);
    rail(wide, EAVE - 0.7, 1.4);
    for (const s of [-1, 1]) slant(s * (wide - 0.8), FLOOR + 1.4, s * (wide - 5), 22.2);
    for (const u of windows) casement(b, u, 23.6, 4, 5.4, { panes: [2, 2], round: wood, band: 0.7, sill: null, w: 0.25 });
  }
  rail(reach(8.8) - 0.3, EAVE + 8.8);
  for (const s of [-1, 1]) {
    beam(b, wood, [s * (half - 0.4), EAVE + 0.6], [s * 0.4, EAVE + RISE - 0.6], 1.2, 0.28);
    casement(b, s * 3, EAVE + 1.8, 3.8, 4.6, { panes: [2, 2], round: wood, band: 0.7, sill: null, w: 0.25 });
  }
  b.facing(0, MID, 0, BACK);
  casement(b, 7, 6.4, 5.6, 5.4, { round: COPING, panes: [2, 2] });
  b.rect(COPING, -9.4, -2.6, 0.5, 13.6, 0.1).rect(green, -8.8, -3.2, 0.5, 13, 0.22);
  b.facing(Math.PI / 2, MID + HALF, 0, mid);
  casement(b, 0, 6.6, 4.6, 5, { round: COPING, panes: [2, 2] });
  for (const s of [-1, 1]) {
    b.facing((s * Math.PI) / 2, MID + s * half, 0, mid);
    dormer(b, s * -4, EAVE + 5, -3.6, { wide: 7, high: 5.6, rise: 3.6, deep: 7, wall, tiles: CLAY, window: { round: wood, band: 0.6 } });
  }
  b.facing(0);
  chimney(b, BRICK, MID + 3.4, 46, 56.6, 6, 3.4, 3.4, 0);
  stork(b, MID + 3.4, 57.4, 6);

  // beside it wood for the winter, an apple tree, and somebody among the cabbages
  b.facing(-Math.PI / 2, MID - HALF, 0, mid);
  woodpile(b, -3, 9, 7);
  b.facing(Math.PI);
  fruitTree(b, 19.4, 0.5, 3, 20, 5.6, paint('#7f8a4a', 'leaves'), '#c43d30', 8, 0.6, 5);
  kitchenGarden(b, 12.6, 24.6, -19, -9.4);
  pales(b, PAINTED, 11, X - 0.4, Z - 0.8);
  bush(b, 23, 0.5, 16.4, 2);
  figure(b, 15.4, 10.4, { ...FOLK.farmer, skirt: true, bottom: '#8f5a4a' }, 0.7, 0.5);
  return b;
}

/** One of a pair of narrow houses of brick, its door towards the other one, and what each of them has made of so little ground. */
function terraceHouse(b: Site, s: 1 | -1, door: string, curtains: boolean): void {
  const [FRONT, FLOOR, EAVE] = [-12, 20, 38];
  const [coat, bay, way] = [paint(door), s * 16.4, s * 5];
  b.facing(Math.PI, 0, 0, FRONT);
  // the bay, with a roof of its own
  const plan: Point[] = [[-5.6, 0], [-3.4, 4], [3.4, 4], [5.6, 0]];
  b.at(bay, 0, 0, () => {
    upright(b, BRICK, plan, 0.5, 5.4);
    upright(b, TRIM, plan.map(([u, w]): Point => [u * 1.05, w && w + 0.3]), 5.4, 6, false);
    upright(b, PAINTED, plan, 6, 15);
    upright(b, TRIM, plan.map(([u, w]): Point => [u * 1.08, w && w + 0.5]), 15, 16.2, false);
    b.facet(SLATE, [[-3.8, 16.2, 4.7], [3.8, 16.2, 4.7], [3, 19.6, 0], [-3, 19.6, 0]]).facet(SLATE, [[3.8, 16.2, 4.7], [6.1, 16.2, 0], [3, 19.6, 0]]).facet(SLATE, [[-6.1, 16.2, 0], [-3.8, 16.2, 4.7], [-3, 19.6, 0]]);
    casement(b, 0, 6.8, 5.4, 7.4, { w: 4, panes: [1, 2], sill: null, curtains });
    for (const side of [-1, 1]) b.at(side * 4.5, 0, 2, () => casement(b, 0, 6.8, 3.2, 7.4, { panes: [1, 2], sill: null }), side * Math.atan2(4, 2.2));
  });
  // the front door under its fanlight, with the milk before it
  b.rect(TRIM, way - 3.9, way + 3.9, 0.5, 17.6, 0.1).rect(PAINTED, way - 2.9, way + 2.9, 1.6, 16.6, 0.2).rect(coat, way - 2.5, way + 2.5, 1.6, 13.4, 0.32).rect(P.glass, way - 2.5, way + 2.5, 14, 16.2, 0.32);
  for (const [u, v0, v1] of [[-1.2, 2.6, 6.4], [1.2, 2.6, 6.4], [-1.2, 7.6, 12.4], [1.2, 7.6, 12.4]]) b.rect(v0 > 7 ? P.dim : P.brown, way + u - 0.75, way + u + 0.75, v0, v1, 0.44);
  b.prism(TRIM, [[way - 4.6, 17.6], [way + 4.6, 17.6], [way, 20.2]], 0, 1.6, false).block(COPING, way - 3.4, way + 3.4, 0.5, 1.6, 0, 2.6, false);
  if (s > 0) for (const u of [2.4, 3.4]) b.rod(PAINTED, [way - u + 6, 1.6, 1.8], [way - u + 6, 3.4, 1.8], 0.36, { to: 0.22, sides: 6 });
  // sash windows with lintels of stone
  for (const u of [bay - 3.4, bay + 3.4, way]) {
    casement(b, u, FLOOR + 4.4, 4.8, 9, { panes: [2, 2], curtains, sill: TRIM });
    b.rect(TRIM, u - 3.3, u + 3.3, FLOOR + 13.6, FLOOR + 15.4, 0.1);
  }
  b.block(COPING, Math.min(0, s * X), Math.max(0, s * X), FLOOR + 0.8, FLOOR + 1.6, 0, 0.4, false).block(TRIM, Math.min(0, s * X), Math.max(0, s * X), EAVE - 1.4, EAVE, 0, 0.9, false);

  // a wall along the street, a privet hedge behind it, and tiles from the gate to the door
  const [post, end] = [s * 8.6, s * (X - 0.1)];
  b.block(paint('#c98f6f', 'setts'), way - 2.6, way + 2.6, 0.5, 0.7, 2.6, 8.4, false);
  b.block(BRICK, Math.min(post, end), Math.max(post, end), 0.5, 4, 7.4, 8.6).block(TRIM, Math.min(post, end), Math.max(post, end), 4, 4.6, 7.2, 8.8, false).block(P.hedge, Math.min(s * 9.6, end), Math.max(s * 9.6, end), 0.5, 5.8, 5.4, 7.2, false);
  b.block(BRICK, post - 0.9, post + 0.9, 0.5, 6.2, 7.1, 8.9, false).block(TRIM, post - 1.2, post + 1.2, 6.2, 6.9, 6.8, 9.2, false);
  guard(b, CAST_IRON, way - 2.5, way + 2.5, 1, 5.2, 8, 6, 0.22, 7.8);

  // the back: a kitchen under a roof that leans on the house, a yard, and a line between two walls
  b.facing(0, 0, 0, 11);
  const kitchen = -s * 19.4;
  b.block(BRICK, kitchen - 6.4, kitchen + 6.4, 0.5, 15, 0, 6.6);
  b.at(kitchen, 0, 0, () => pent(b, SLATE, -7, 7, 21, 7.4, 6, 0.7, SLATE_EDGE));
  b.at(kitchen, 0, 6.6, () => casement(b, 0, 6, 4.6, 6, { panes: [2, 2], sill: TRIM }));
  b.rect(P.brown, -s * 9 - 2.4, -s * 9 + 2.4, 0.5, 13, 0.12).rect(P.dim, -s * 9 - 1.6, -s * 9 + 1.6, 7.6, 12, 0.24);
  for (const u of [-s * 6.4, -s * 19]) casement(b, u, FLOOR + 4, 4.6, 7.4, { panes: [2, 2], sill: TRIM });
  b.rod(P.iron, [-s * 1.6, 0.5, 0.5], [-s * 1.6, EAVE - 0.6, 0.5], 0.36, { sides: 5 });
}

/** Two houses of red brick out of a row that is as long as whoever builds it wants. */
export function terrace(): Site {
  const b = new Site();
  const [FRONT, BACK, EAVE, RISE] = [-12, 11, 38, 10.6];
  b.facing(0).block(paint('#b3a487', 'setts'), -X, X, 0, 0.5, -Z, Z, false).block(LAWN, -X + 0.2, X - 0.2, 0.5, 0.65, -19.6, FRONT, false).block(BRICK, -X, X, 0.5, EAVE, FRONT, BACK);
  gable(b, SLATE, { width: 2 * X, depth: BACK - FRONT, eave: EAVE, rise: RISE, over: 0, z: (FRONT + BACK) / 2, thick: 1, wall: BRICK, verge: SLATE_EDGE, ridge: CLAY_EDGE });
  // the flues of both houses in one stack, a pot for every fire
  chimney(b, BRICK, 0, EAVE + 6, 55, -0.5, 4.4, 10.6, 5);
  b.block(BRICK, -2.6, 2.6, EAVE + 14.2, EAVE + 15.4, -6.2, 5.2, false);
  aerial(b, 1.4, 54, 4, 7);
  terraceHouse(b, 1, '#3f6183', true);
  terraceHouse(b, -1, '#a8443a', false);
  b.facing(0);
  for (const x of [-X + 0.5, 0, X - 0.5]) b.block(BRICK, x - 0.5, x + 0.5, 0.5, 9, BACK, Z - 0.2);
  b.block(BRICK, -X, X, 0.5, 9, Z - 1.2, Z - 0.2);
  for (const [x, coat] of [[-13, '#5d7a5a'], [13, '#6f7f8f']] as const) b.rect(paint(coat, 'ribs'), x - 2.4, x + 2.4, 0.5, 8, Z - 0.1);
  washing(b, 1, 12, 11, 17.4, 0, 0.5);
  b.rod(P.steel, [-7, 0.5, 17.4], [-7, 5.4, 17.4], 1.7, { to: 1.9, sides: 9 }).rod(P.steel, [-7, 5.4, 17.4], [-7, 6.4, 17.4], 2.1, { to: 0.6, sides: 9 });
  b.facing(Math.PI);
  figure(b, 5, 17.4, { top: '#3d5672', bottom: '#3d5672', hat: { kind: 'cap', colour: '#33475f' }, holds: 'satchel', held: '#8a5f3f', walks: true }, 2.9, 0.7);
  return b;
}

/** A pair of narrow houses on a canal, one with steps up its gable and one with a gable like a bell. The beams in them carry whatever does not go up the stairs. */
export function gabled(): Site {
  const b = new Site();
  const [FRONT, BACK] = [-12, 17];
  const TILE = paint('#b5573a', 'pantiles');
  b.facing(0).block(SETTS, -X, X, 0, 0.5, -Z, Z, false).block(LAWN, -X + 0.2, X - 0.2, 0.5, 0.65, BACK, Z - 0.2, false);

  /** The house behind the gable: its middle, half its width, its eaves and the height of its ridge. */
  const house = (x: number, half: number, brick: Paint, eave: number, ridge: number, tiles: Paint, verge: Paint): void => {
    b.facing(0).block(brick, x - half, x + half, 0.5, eave, FRONT, BACK);
    b.facing(Math.PI / 2);
    gable(b, tiles, { width: BACK - FRONT - 1, depth: 2 * half, eave, rise: ridge - eave, over: 0, x: -(BACK + FRONT + 1) / 2, z: x, thick: 0.8, wall: brick, verge, ridge: verge });
    b.facing(0, x, 0, BACK);
    for (const [u, v] of [[-half * 0.45, 6], [half * 0.45, 6], [-half * 0.45, 24], [half * 0.45, 24], [0, eave + 2]]) casement(b, u, v, 5, 7, { panes: [2, 3], sill: TRIM });
    b.rect(P.brown, -2.2, 2.2, 0.5, 13.4, 0.12);
    b.facing(0);
    chimney(b, brick, x + 3, ridge - 8, ridge + 3, 8, 3.2, 5.6, 2);
  };
  /** The beam over the loft, with a wheel and a hook on it. */
  const hoist = (v: number): void => {
    b.block(OAK, -0.6, 0.6, v, v + 1.2, 0, 5.4, false).rod(CAST_IRON, [-0.4, v - 0.7, 4.6], [0.4, v - 0.7, 4.6], 0.8, { sides: 8 });
  };

  // 1624: red brick with bands of white stone, and shutters below
  const red = paint('#a8503a', 'bricks');
  house(13, 13, red, 35, 57, TILE, CLAY_EDGE);
  b.facing(Math.PI, 13, 0, FRONT);
  const steps: Point[] = [[13, 35]];
  for (let i = 0; i < 5; i++) steps.push([13 - i * 2.4, 39.4 + i * 4.2], [10.6 - i * 2.4, 39.4 + i * 4.2]);
  shapedWall(b, red, TRIM, [...steps, [1, 60.6], [0.01, 60.6]], 0, 1.8);
  for (let i = 0; i < 5; i++) b.block(TRIM, i * 2.4 - 13.2, 13.2 - i * 2.4, 38.7 + i * 4.2, 39.6 + i * 4.2, -0.2, 2, false);
  for (const v of [18.4, 34.4]) b.block(TRIM, -13, 13, v, v + 1, 0, 0.7, false);
  const [green, half] = [paint('#46624f', 'boards'), 13];
  for (const u of [-7.6, 0, 7.6]) casement(b, u, 22, 5, 9.4, { panes: [2, 4], sill: TRIM });
  for (const u of [-4.2, 4.2]) casement(b, u, 41.4, 3.8, 6, { panes: [2, 3], sill: null, w: 2, arch: 1.9, round: TRIM, band: 0.7 });
  b.at(0, 0, 2, () => b.rect(TRIM, -2, 2, 50.2, 55.8, 0.1).rect(green, -1.5, 1.5, 50.2, 55.3, 0.2).at(0, 0, 0, () => hoist(56.6)));
  for (const u of [-6.8, 1.6]) casement(b, u, 5, 5.4, 10.4, { panes: [2, 4], sill: TRIM, shutters: u < 0 ? green : undefined });
  b.rect(TRIM, half - 7.4, half - 0.8, 0.5, 17.4, 0.1).rect(green, half - 6.6, half - 1.6, 1.6, 13, 0.22).rect(P.glass, half - 6.6, half - 1.6, 13.6, 16.6, 0.22).rect(P.dim, half - 5.4, half - 2.8, 8, 12, 0.34).block(COPING, half - 7.6, half - 0.6, 0.5, 1.6, 0, 3, false);

  // 1742: dark brick, tall windows, and stairs up to the door
  const dark = paint('#7f5746', 'bricks');
  house(-13, 13, dark, 40, 57, paint('#69707a', 'pantiles'), SLATE_EDGE);
  b.facing(Math.PI, -13, 0, FRONT);
  shapedWall(b, dark, TRIM, [[13, 40], [12.6, 42], [10.4, 44], [8.4, 47], [7.4, 50.4], [7, 54], [7.6, 55.4]], 0, 1.8);
  b.prism(TRIM, [[-8.4, 55.4], [8.4, 55.4], ...arc(0, 8, 56.2, 4.6)], -0.2, 2.2);
  b.ball(TRIM, 0, 61.6, 1, 0.9, 1.1, 0.9, { round: 7, rows: 4 });
  for (const s of [-1, 1]) b.rod(TRIM, [s * 11, 44.2, -0.1], [s * 11, 44.2, 2.1], 1.5, { sides: 10 });
  b.block(TRIM, -13, 13, 39, 40, 0, 0.9, false);
  for (const u of [-7.8, 0, 7.8]) casement(b, u, 24, 5.4, 11.6, { panes: [2, 4], sill: TRIM });
  b.at(0, 0, 1.8, () => {
    b.rect(TRIM, -2.9, 2.9, 43, 51.4, 0.1).rect(paint('#5f4433', 'ribs'), -2.3, 2.3, 43, 50.8, 0.22);
    for (const s of [-1, 1]) casement(b, s * 5.4, 43.6, 2.8, 4.6, { panes: [1, 2], sill: null });
    hoist(52.2);
  });
  for (const u of [-1, 7.6]) casement(b, u, 7, 5.6, 11.6, { panes: [2, 4], sill: TRIM });
  const door = -8.4;
  b.rect(TRIM, door - 3.7, door + 3.7, 3.6, 20.6, 0.1).rect(paint('#2f4a55'), door - 2.7, door + 2.7, 4.4, 15.6, 0.22).rect(P.glass, door - 2.7, door + 2.7, 16.2, 19.6, 0.22).rect(P.brown, door - 1.8, door + 1.8, 5.6, 9.4, 0.34).rect(P.brown, door - 1.8, door + 1.8, 10.4, 14.6, 0.34);
  b.block(COPING, door - 3.8, door + 3.8, 0.5, 4.4, 0, 4.4);
  for (let i = 0; i < 3; i++) b.block(COPING, door + 3.8 + i * 1.7, door + 5.5 + i * 1.7, 0.5, 3.4 - i, 0, 4.4, false);
  guard(b, CAST_IRON, door - 3.6, door + 3.6, 4.4, 8.6, 4.2, 5, 0.22, 3.9);

  // somebody is moving in: a cupboard hangs from the beam, and a man below holds the rope
  const [crate, rope] = [paint('#b5814e', 'ribs'), paint('#cdb684', 'bare')];
  b.rod(rope, [0, 51.6, 6.2], [0, 38.4, 6.2], 0.16, { sides: 3 }).block(crate, -2.6, 2.6, 29.6, 38, 4.6, 7.8).block(OAK, -2.9, 2.9, 37.4, 38.4, 4.4, 8, false).rect(P.brown, -0.12, 0.12, 30, 37.2, 7.95);
  b.rod(rope, [0.7, 51.6, 6.4], [4, 5.6, 7], 0.12, { sides: 3 });
  figure(b, 2.3, 6.6, { top: '#c9a24a', bottom: '#4c5f74', hair: 'brown', hat: { kind: 'cap', colour: '#6d5a48' } }, 0.4, 0.5);
  b.facing(Math.PI);
  bicycle(b, -14, 17.4, '#3a4a42', 0.1);
  for (const u of [-24, 1, 24]) b.rod(CAST_IRON, [u, 0.5, 19.4], [u, 5, 19.4], 0.7, { to: 0.5, sides: 7 });
  return b;
}
