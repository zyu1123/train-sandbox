import { atWindow, paint } from '../../drawing/ink';
import type { Drawing } from '../kit/sheet';
import {
  CAST_IRON, CLAY, CLAY_EDGE, COPING, GERANIUMS, GILT, LEAD, OAK, PAINTED, type Point, SETTS, SLATE, SLATE_EDGE, TRIM,
  arched, casement, chimney, dormer, hangingSign, lathe, shapedWall, shopfront, sign, upright,
} from '../kit/europe';
import { apron, churn, sparrow, wallLantern, woodpile } from '../kit/europe-yard';
import { P, awning, bicycle, bush, easel, gable, guard, ivy, pent, washing } from '../kit/parts';
import { figure } from '../kit/people';
import { Site } from '../kit/site';

/** Shops of an old town with a house over each of them: bread, cheese and books. */

const [X, Z] = [29, 23];

const CRUST = ['#c98d4b', '#b5763a', '#d9a862'].map((colour) => paint(colour, 'bare'));

/** What every baker used to hang out: a roll of dough, crossed over itself, and gilded. */
function pretzel(b: Site, u: number, v: number, w: number, r: number): void {
  const half: Point[] = [[0, -1], [0.62, -0.86], [1.02, -0.38], [0.98, 0.24], [0.62, 0.64], [0.2, 0.5], [0, 0.12], [-0.3, -0.38], [-0.56, -0.86]];
  for (const s of [-1, 1]) for (let i = 1; i < half.length; i++) {
    const [[x0, y0], [x1, y1]] = [half[i - 1], half[i]];
    b.rod(GILT, [u, v + y0 * r, w + s * x0 * r], [u, v + y1 * r, w + s * x1 * r], r * (i < 4 ? 0.19 : 0.14), { sides: 5, open: true });
  }
}

/** Loaves in a row on a shelf behind glass, from u0 to u1. */
function loaves(b: Site, u0: number, u1: number, v: number, w: number, count: number, high: number): void {
  b.rect(P.timber, u0, u1, v - 0.35, v, w);
  const half = (u1 - u0) / count / 2;
  for (let i = 0; i < count; i++) {
    const [u, r] = [u0 + (2 * i + 1) * half, half * (0.72 + 0.2 * ((i * 5) % 2))];
    b.shape(CRUST[i % 3], [[u - r, v], [u + r, v], [u + r * 0.92, v + high * 0.62], [u + r * 0.45, v + high], [u - r * 0.45, v + high], [u - r * 0.92, v + high * 0.62]], w);
  }
}

/** A baker's house of the south of Germany, broad and tall, its gable drawn like the back of a grand old bed. */
export function bakery(): Site {
  const b = new Site();
  const [FRONT, BACK, HALF, FLOOR, EAVE] = [-13, 11, 21, 20.4, 36];
  const [wall, green, mid] = [paint('#ecc48d'), paint('#5d7a5a', 'boards'), (FRONT + BACK) / 2];
  b.facing(0).block(SETTS, -X, X, 0, 0.5, -Z, Z, false).block(wall, -HALF, HALF, 0.5, EAVE, FRONT, BACK);
  b.facing(Math.PI / 2);
  gable(b, CLAY, { width: BACK - FRONT - 1, depth: 2 * HALF, eave: EAVE, rise: 21, over: 0, x: -mid - 0.5, z: 0, thick: 0.9, wall, verge: CLAY_EDGE, ridge: CLAY_EDGE });
  for (const s of [-1, 1]) {
    b.facing((s * Math.PI) / 2, s * HALF, 0, mid);
    b.block(TRIM, -11.4, 11.8, EAVE - 1.2, EAVE + 0.2, 0, 0.8, false);
    for (const u of [-6.6, 6.6]) {
      casement(b, u, FLOOR + 3, 4.8, 7, { panes: [2, 3], round: TRIM });
      dormer(b, u, EAVE + 4, -4.4, { wide: 6, high: 5, rise: 3.4, deep: 8, wall, tiles: CLAY, window: { panes: [2, 1] } });
    }
  }
  b.facing(0);
  chimney(b, wall, 6, 50, 61, 3, 3.6, 5, 2);

  // the gable: scrolls and ledges of stone, with a ball wherever one will stand
  b.facing(Math.PI, 0, 0, FRONT);
  shapedWall(b, wall, TRIM, [[21, 36], [21, 38.6], [17.4, 38.6], [17, 41.6], [15, 44.4], [12.4, 46], [12.4, 47.6], [10.4, 47.6], [10, 51], [8.4, 53.8], [6, 55.6], [6, 57], [4.4, 57], [4, 59.4], [2.4, 61.6], [0.01, 62.4]], 0, 1.8);
  for (const [half, v] of [[21.4, FLOOR], [21.4, 35.2], [13, 46.5], [6.6, 55.9]]) b.block(TRIM, -half, half, v, v + 1, v > 36 ? -0.2 : 0, v > 36 ? 2.4 : 2, false);
  for (const s of [-1, 1]) b.ball(TRIM, s * 19.2, 39.8, 0.9, 1.1, 1.3, 1.1, { round: 7, rows: 4 });
  b.ball(GILT, 0, 63.4, 0.9, 1, 1.1, 1, { round: 8, rows: 5 });
  for (const u of [-15.6, -5.2, 5.2, 15.6]) casement(b, u, FLOOR + 3.6, 4.2, 7.6, { panes: [2, 3], round: TRIM, shutters: green, curtains: Math.abs(u) > 9, flowers: Math.abs(u) > 9 ? GERANIUMS : undefined });
  b.at(0, 0, 1.8, () => {
    for (const u of [-9, 0, 9]) casement(b, u, 38.6, 4, 5.4, { panes: [2, 2], round: TRIM, shutters: u ? undefined : green });
    for (const u of [-4, 4]) casement(b, u, 49, 3.2, 4.2, { panes: [2, 2], round: TRIM });
    b.disc(TRIM, 0, 58.6, 1.7, 0.1, 10).disc(P.dim, 0, 58.6, 1.1, 0.2, 10);
  });

  // two windows as wide as arches will carry, and bread in them up to the top
  for (const s of [-1, 1]) {
    const u = s * 11.8;
    b.shape(TRIM, arched(u, 7.2, 4.4, 12.4, 3.8), 0.1).shape(OAK, arched(u, 6.2, 5.2, 12.4, 3), 0.2).shape(P.glass, arched(u, 5.6, 5.8, 12.4, 2.5), 0.3);
    loaves(b, u - 5.2, u + 5.2, 6.4, 0.42, 5, 2);
    loaves(b, u - 5.2, u + 5.2, 10.4, 0.42, 7, 1.5);
    b.rect(OAK, u - 0.16, u + 0.16, 5.4, 15, 0.55).block(TRIM, u - 7.6, u + 7.6, 3.6, 4.4, 0, 1.4, false);
  }
  b.shape(TRIM, arched(0, 4, 0.5, 11.4, 3.6), 0.1).shape(OAK, arched(0, 3, 0.5, 11.4, 2.8), 0.22).rect(atWindow(P.glass, 0, 6), -2, 2, 6, 11, 0.34).shape(atWindow(P.glass, 0, 6), arched(0, 2.4, 12, 12, 1.8), 0.34).rect(OAK, -0.14, 0.14, 6, 11, 0.46).block(COPING, -4, 4, 0.5, 1.2, 0, 2, false);
  b.board(sign('bakery', 32, 3, (pen) => {
    pen.ground('#2f4a3c').frame(0.2, 31.8, 0.2, 2.8, 0.14, '#d6a63e').text('BÄCKEREI KRÜMEL', 16, 1.5, 1.95, '#e8c368', { type: 'roman', apart: 0.2, max: 22.4 });
    for (const s of [-1, 1]) for (let i = 0; i < 5; i++) pen.line([[16 + s * (12.4 + i * 0.5), 1.5], [16 + s * (13.1 + i * 0.5), 2.1]], 0.16, '#d6a63e').line([[16 + s * (12.4 + i * 0.5), 1.5], [16 + s * (13.1 + i * 0.5), 0.9]], 0.16, '#d6a63e');
  }), OAK, 0, 17, 0, 0.7);
  b.block(CAST_IRON, -20.2, -19.8, 32.6, 33.1, 0, 8, false).rod(CAST_IRON, [-20, 28.4, 0], [-20, 32.4, 5.4], 0.2, { sides: 4 }).block(CAST_IRON, -20.1, -19.9, 31.2, 32.6, 5, 5.2, false);
  pretzel(b, -20, 29, 5.1, 3);

  // the baker before the door, sticks of bread in a basket, and sparrows that know him well
  b.facing(Math.PI, 0, 0, 0);
  const wicker = paint('#b98f55', 'boards');
  b.rod(wicker, [-6.4, 0.5, 16], [-6.4, 5, 16], 1.5, { to: 2, sides: 9 });
  for (const [u, w, lean] of [[-7.2, 15.6, -0.9], [-6.2, 15, 0.2], [-5.6, 16.2, 1], [-6.8, 16.8, -0.4]]) b.rod(CRUST[0], [u, 3.4, w], [u + lean, 9.4, w - 0.3], 0.44, { to: 0.32, sides: 5 });
  b.block(OAK, 6.4, 17, 4.6, 5.2, 14.4, 18.2, false);
  for (const u of [7, 16.4]) b.block(OAK, u - 0.3, u + 0.3, 0.5, 4.6, 14.8, 17.8, false);
  for (const [i, u] of [8.2, 11.4, 14.8].entries()) {
    b.rod(wicker, [u, 5.2, 16.3], [u, 6.2, 16.3], 1.2, { to: 1.5, sides: 8 });
    for (const d of [-0.6, 0.6]) b.ball(CRUST[i], u + d, 6.6, 16.3 + d * 0.4, 0.9, 0.6, 0.7, { round: 6, rows: 3 });
  }
  figure(b, 1.8, 16.6, { top: '#efe8d8', bottom: '#8d9aa5' }, -0.5, 0.5);
  apron(b, 1.8, 16.6, -0.5, paint('#d8cfba', 'plain'));
  b.rod(PAINTED, [1.8, 11.4, 16.6], [1.8, 13.6, 16.6], 0.95, { to: 1.3, sides: 8 });
  for (const [u, w, turn] of [[-10, 19.6, 0.4], [-12.4, 18.4, 2.6]]) sparrow(b, u, w, turn);

  // behind it: the oven under a roof of its own, and all that it burns
  b.facing(0, 0, 0, BACK);
  b.block(wall, -19, 3, 0.5, 9.4, 0, 9.4);
  pent(b, CLAY, -19.6, 3.6, 14, 10.4, 4.8, 0.8, CLAY_EDGE);
  chimney(b, paint('#a9553d', 'bricks'), -15, 8, 23, 5.4, 4, 4, 1);
  b.at(-8, 0, 9.4, () => {
    casement(b, 5.6, 4, 4, 3.4, { panes: [2, 2], round: TRIM });
    b.rect(OAK, -4.2, 0.4, 0.5, 8.4, 0.1).rect(green, -3.6, -0.2, 0.5, 7.8, 0.2);
  });
  woodpile(b, 10.8, 20.6, 7, 4);
  b.rect(OAK, 5, 9.4, 0.5, 12.6, 0.1).rect(green, 5.6, 8.8, 0.5, 12, 0.22);
  for (const u of [-14, 0, 14]) casement(b, u, FLOOR + 3.6, 4.4, 7, { panes: [2, 3], round: TRIM });
  casement(b, 0, 40.4, 4.4, 5.4, { panes: [2, 2], round: TRIM, shutters: green });
  b.facing(0);
  for (const [x, z] of [[9, 18], [11.6, 18.6]]) b.ball(paint('#e3d8bf', 'plain', 0.7), x, 2, z, 1.6, 2, 1.3, { round: 8, rows: 4 }).rod(paint('#e3d8bf', 'bare'), [x, 3.6, z], [x, 4.6, z], 0.5, { to: 0.8, sides: 6 });
  return b;
}

/** A shop for cheese of the south of France, white, with red shutters and iron before the windows. */
export function cheese(): Site {
  const b = new Site();
  const [FRONT, BACK, HALF, FLOOR, EAVE] = [-12, 12, 22, 20.6, 46];
  const [wall, red, wine, mid] = [paint('#efe4cb'), paint('#c4513f', 'boards'), paint('#7d3035'), (FRONT + BACK) / 2];
  b.facing(0).block(SETTS, -X, X, 0, 0.5, -Z, Z, false).block(wall, -HALF, HALF, 0.5, EAVE, FRONT, BACK);
  const tiles = paint('#cf8f63', 'pantiles');
  const edge = paint('#b2744d');
  b.block(edge, -HALF + 0.1, HALF - 0.1, EAVE - 1.2, EAVE - 0.4, FRONT - 0.8, BACK + 0.8, false);
  gable(b, tiles, { width: 2 * HALF, depth: BACK - FRONT, eave: EAVE, rise: 7, over: 1.6, z: mid, thick: 0.9, wall, verge: edge, ridge: edge });
  chimney(b, wall, 15, EAVE + 2, EAVE + 13, 5, 3.4, 5, 2);

  // the house: tall windows that open on nothing but a rail, and small ones under the eaves where the maid used to sleep
  b.facing(Math.PI, 0, 0, FRONT);
  for (const u of [-14, 0, 14]) {
    casement(b, u, FLOOR + 3, 5, 10.6, { panes: [2, 4], round: TRIM, shutters: red, sill: null, curtains: u === 14 });
    b.block(TRIM, u - 3.6, u + 3.6, FLOOR + 1.8, FLOOR + 2.6, 0, 1.8, false);
    guard(b, CAST_IRON, u - 3.3, u + 3.3, FLOOR + 2.6, FLOOR + 6.8, 1.6, 9, 0.2, 1.3);
    casement(b, u, 39, 3.6, 3.8, { panes: [2, 1], round: TRIM, shutters: red, sill: null });
  }
  b.block(TRIM, -HALF, HALF, 36.6, 37.4, 0, 0.5, false);
  shopfront(b, wine, [-19, 19], sign('cheese', 34, 3.2, (pen) => pen.ground('#7d3035').text('FROMAGERIE COLINE', 17, 1.6, 2.3, '#f0e2c4', { type: 'slab', apart: 0.2, max: 31 })), { windows: [[-17, -4.4], [4.4, 17]], door: [-2.8, 2.8], panel: paint('#652529') });
  awning(b, ['#e9c45c', '#f2e8d2'], -18.4, 18.4, 15.6, 7.4, 3.6, 12);

  // cheese of every size: whole ones, one with a piece out of it, and small ones on straw
  const [rind, wax, cut] = [paint('#dfb04e'), paint('#b8402f', 'plain', 0.8), paint('#f1d98c', 'bare')];
  const wheel = (u: number, v: number, w: number, r: number, high: number, coat = rind): void => void b.rod(coat, [u, v, w], [u, v + high, w], r, { sides: 11 });
  b.facing(Math.PI, 0, 0, FRONT);
  for (const [i, u] of [-14.6, -10.6, -6.8, 6.8, 10.6, 14.6].entries()) b.disc(i % 3 ? rind : wax, u, 6.6, 1.7, 1.2, 10).rect(P.timber, u - 1.9, u + 1.9, 4.6, 4.95, 1.2);
  b.facing(Math.PI, 0, 0, 0);
  for (const [u0, u1] of [[-17, -6], [6.4, 15.4]]) {
    b.block(P.timber, u0, u1, 4.4, 5, 14.4, 19, false);
    for (const u of [u0 + 0.8, u1 - 0.8]) b.block(P.timber, u - 0.3, u + 0.3, 0.5, 4.4, 14.8, 18.6, false);
  }
  wheel(-14.4, 5, 16.6, 2, 1.5);
  wheel(-14.4, 6.5, 16.6, 1.9, 1.4);
  wheel(-9.8, 5, 16, 1.5, 1.2, wax);
  b.prism(cut, [[-8, 5], [-6.4, 5], [-6.4, 6.3], [-8, 6.3]], 17, 18.4, false);
  for (const [u, w] of [[8, 16], [10.4, 16], [12.8, 16], [9.2, 18], [11.6, 18]]) wheel(u, 5, w, 0.95, 0.8, PAINTED);
  easel(b, sign('cheese:board', 4.6, 6.4, (pen) => pen.ground('#33403c').text('Brebis', 2.3, 5.1, 1.2, '#f0e8d6', { type: 'script', max: 4 }).text('Tomme', 2.3, 3.5, 1.2, '#f2d98c', { type: 'script', max: 4 }).text('Bleu', 2.3, 1.9, 1.2, '#cfe0e6', { type: 'script', max: 4 }).line([[0.8, 0.8], [3.8, 0.8]], 0.12, '#f0e8d6')), 19.4, 18.6, OAK);
  figure(b, 2, 20.6, { top: '#dfe5e3', bottom: '#5f6f7d', hair: 'grey', hat: { kind: 'cap', colour: '#7d3035' } }, 0.6, 0.5);
  apron(b, 2, 20.6, 0.6, paint('#7d3035', 'plain', 0.7));
  b.facing(Math.PI, 0, 0, FRONT);
  hangingSign(b, sign('cheese:hanging', 6, 6, (pen) => {
    pen.ground('#f2e3bd').frame(0.2, 5.8, 0.2, 5.8, 0.25, '#7d3035').poly([[0.9, 1], [5.2, 1], [5.2, 2.5], [0.9, 3.4]], '#e6b84a').disc(2, 1.8, 0.35, '#c98f2e').disc(3.6, 1.6, 0.42, '#c98f2e').disc(4.4, 2.1, 0.25, '#c98f2e');
    // somebody small has come for it
    pen.disc(3.5, 3.6, 0.8, '#8a8178').disc(2.7, 4, 0.5, '#8a8178').disc(2.75, 4.55, 0.3, '#8a8178').disc(3.1, 4.5, 0.28, '#8a8178').disc(2.5, 4.05, 0.09, '#2c2622').line([[4.2, 3.4], [4.9, 3.7], [5.2, 4.6]], 0.13, '#8a8178');
  }), OAK, 20.6, 23, 1.2);
  b.facing(Math.PI);
  goat(b, -23.6, 18.4, 0.7);

  // the sides and the yard: milk that has just come, and cloths on a line
  for (const s of [-1, 1]) {
    b.facing((s * Math.PI) / 2, s * HALF, 0, mid);
    casement(b, 0, FLOOR + 4, 4.6, 8, { panes: [2, 3], round: TRIM, shutters: red });
    casement(b, s * 5, 7, 4, 5.6, { panes: [2, 2], round: TRIM });
  }
  b.facing(0, 0, 0, BACK);
  for (const u of [-14, 0, 14]) casement(b, u, FLOOR + 4, 4.4, 8, { panes: [2, 3], round: TRIM, shutters: u ? red : undefined });
  casement(b, 11, 6.4, 5, 5.6, { panes: [2, 2], round: TRIM });
  b.rect(TRIM, -3.4, 3.4, 0.5, 14, 0.1).rect(wine, -2.6, 2.6, 0.5, 13.2, 0.22).rect(P.dim, -1.8, 1.8, 7.4, 12, 0.34).block(COPING, -3.6, 3.6, 0.5, 1.3, 0, 2.4, false);
  for (const [u, w] of [[7, 2.4], [9.6, 2.2], [8.4, 4.6]]) churn(b, u, w);
  washing(b, -20, -6, 11, 6, 0, 0.5);
  bush(b, 18.6, 0.8, 5.4, 2.6);
  return b;
}

/** A goat, tied up where there is nothing to eat but the sign. */
function goat(b: Site, u: number, w: number, turn: number): void {
  const [coat, horn] = [paint('#efe6d4', 'plain', 0.8), paint('#8a7a66', 'bare')];
  b.at(u, 0.5, w, () => {
    b.ball(coat, 0, 4.2, 0, 2.7, 1.5, 1.3, { round: 9, rows: 5, casts: true }).rod(coat, [1.8, 4.6, 0], [2.9, 6.7, 0], 0.85, { to: 0.6, sides: 6 }).ball(coat, 3.5, 6.9, 0, 1.15, 0.65, 0.6, { round: 7, rows: 4 });
    for (const [x, z] of [[-1.7, -0.7], [-1.7, 0.7], [1.6, -0.7], [1.6, 0.7]]) b.rod(coat, [x, 0, z], [x, 3.4, z], 0.28, { to: 0.45, sides: 5, open: true });
    for (const z of [-0.35, 0.35]) b.rod(horn, [3, 7.4, z], [2.1, 8.9, z * 1.8], 0.24, { to: 0.05, sides: 4, open: true }).rod(coat, [2.9, 7.1, z], [2.5, 6.9, z * 4], 0.3, { to: 0.05, sides: 4, open: true });
    b.rod(coat, [4, 6.4, 0], [4, 5.4, 0], 0.26, { to: 0.03, sides: 4, open: true }).rod(coat, [-2.5, 4.8, 0], [-3.1, 5.7, 0], 0.32, { to: 0.1, sides: 4, open: true });
    b.rod(CAST_IRON, [2.3, 5.2, 0], [2.5, 5.7, 0], 0.86, { to: 0.8, sides: 7 });
  }, turn);
}

/** The backs of old books, side by side, `rows` shelves of them. */
const spines = (name: string, width: number, height: number, rows: number): Drawing => sign(`books:${name}`, width, height, (pen) => {
  pen.ground('#5b4330');
  const high = height / rows;
  const colours = ['#8a3a32', '#3f5b6e', '#6a7a4c', '#c79a4a', '#5a4a6e', '#d9c9a0', '#a8623a', '#33504a'];
  for (let row = 0; row < rows; row++) for (let x = 0.2, i = row * 5; x < width - 0.6; i++) {
    const [wide, up] = [0.42 + ((i * 7) % 4) * 0.13, high * (0.66 + ((i * 5) % 4) * 0.07)];
    pen.fill(x, Math.min(x + wide, width - 0.15), row * high + 0.2, row * high + up, colours[(i * 3 + row) % colours.length]);
    if (i % 3) pen.fill(x, Math.min(x + wide, width - 0.15), row * high + up * 0.72, row * high + up * 0.8, '#e6d2a0');
    x += wide + 0.06;
  }
}, 12);

/** Three narrow floors full of old books, and the ones that found no room stand in the street. */
export function bookshop(): Site {
  const b = new Site();
  const [FRONT, BACK, LEFT, RIGHT, FLOOR, EAVE] = [-11, 12, -22, 13, 21, 51];
  const [wall, blue, deep, mid, half, centre] = [paint('#c2ad8d', 'bricks'), paint('#3c5f7c'), paint('#2e4a62'), (FRONT + BACK) / 2, (RIGHT - LEFT) / 2, -(LEFT + RIGHT) / 2];
  b.facing(0).block(SETTS, -X, X, 0, 0.5, -Z, Z, false).block(wall, -RIGHT, -LEFT, 0.5, EAVE, FRONT, BACK);
  gable(b, SLATE, { width: 2 * half, depth: BACK - FRONT, eave: EAVE, rise: 10, over: 0.3, x: centre, z: mid, thick: 0.9, wall, verge: SLATE_EDGE, ridge: CLAY_EDGE });
  for (const s of [-1, 1]) chimney(b, wall, centre + s * (half - 2), EAVE + 2, EAVE + 13.6, mid, 3.4, 7, 3);

  // the house: sash windows, the ones on the first floor a little grander than those over them
  b.facing(Math.PI, centre, 0, FRONT);
  b.block(TRIM, -half - 0.4, half + 0.4, EAVE - 1.2, EAVE, 0, 1.2, false).block(TRIM, -half, half, 36.6, 37.4, 0, 0.6, false);
  for (const u of [-11, 0, 11]) {
    casement(b, u, FLOOR + 3.4, 5.4, 9.4, { panes: [2, 4], sill: TRIM, curtains: u < 0 });
    b.prism(TRIM, [[u - 3.4, FLOOR + 13.6], [u + 3.4, FLOOR + 13.6], [u + 3.8, FLOOR + 15], [u - 3.8, FLOOR + 15]], 0, 0.5, false);
    casement(b, u, 39.4, 4.6, 7.2, { panes: [2, 3], sill: TRIM });
  }
  for (const u of [-7, 7]) dormer(b, u, EAVE + 0.8, -2, { wide: 6.4, high: 5.4, rise: 3, deep: 8, wall: PAINTED, tiles: SLATE_EDGE });

  // two bows of small panes with a door between them, under one long board
  const plan: Point[] = [[-5.6, 0], [-4.4, 2.4], [-1.7, 3.6], [1.7, 3.6], [4.4, 2.4], [5.6, 0]];
  const wider = (k: number, more: number): Point[] => plan.map(([u, w]) => [u * k, w && w + more]);
  b.block(blue, -half + 0.4, half - 0.4, 0.5, 20.4, 0, 1).block(blue, -half, half, 20.4, 21.4, 0, 4.6);
  b.drawn(sign('bookshop', 32, 3.4, (pen) => pen.ground('#2e4a62').frame(0.2, 31.8, 0.2, 3.2, 0.14, '#c99b3f').text('THISTLE & QUILL', 11, 1.7, 2.1, '#e6c06a', { type: 'roman', max: 18 }).text('Old Books', 25.4, 1.7, 2.2, '#f0e2c4', { type: 'script', max: 9 })), 0, 16.8, 1.12);
  for (const s of [-1, 1]) b.at(s * 9.6, 0, 1, () => {
    upright(b, blue, plan, 0.5, 5);
    upright(b, P.glass, plan, 5, 15);
    for (const v of [5, 8.2, 11.4]) upright(b, blue, wider(1.03, 0.2), v, v + 0.4, false);
    upright(b, LEAD, wider(1.08, 0.5), 15, 16.2, false);
    for (const [u, w] of [...plan.slice(1, 5), [0, 3.6] as const]) b.block(blue, u - 0.2, u + 0.2, 5, 15, w - 0.1, w + 0.25, false);
    b.at(0, 0, 3.6, () => b.drawn(spines('window', 3.2, 2.4, 1), 0, 5.4, 0.12));
  });
  b.rect(deep, -2.8, 2.8, 0.6, 15.6, 1.1).rect(P.glass, -1.9, 1.9, 5.4, 12, 1.2).rect(P.glass, -2.4, 2.4, 12.8, 15.2, 1.2).rect(blue, -0.16, 0.16, 5.4, 12, 1.35).block(COPING, -3, 3, 0.5, 1.1, 1, 3, false);
  hangingSign(b, sign('bookshop:hanging', 5.4, 5.4, (pen) => {
    pen.ground('#2e4a62').frame(0.18, 5.22, 0.18, 5.22, 0.2, '#c99b3f').poly([[0.8, 1.5], [2.7, 1.1], [2.7, 3], [0.8, 3.4]], '#f0e2c4').poly([[2.7, 1.1], [4.6, 1.5], [4.6, 3.4], [2.7, 3]], '#e0cfa8').line([[2.7, 2.6], [4.3, 4.7]], 0.2, '#e6c06a').poly([[3.5, 3.6], [4.6, 4.3], [4.5, 4.9], [3.9, 4.7]], '#f0e2c4');
    for (const y of [1.9, 2.3, 2.7]) pen.line([[1.1, y + 0.25], [2.4, y]], 0.08, '#8a7a66').line([[3, y], [4.3, y + 0.25]], 0.08, '#8a7a66');
  }), CAST_IRON, -half + 1.4, 22.6, 1.2);
  b.at(half - 1.2, 25.4, 0, () => wallLantern(b, 0, 0));

  // beside it a wall of shelves under a little roof, for whoever leaves a coin in the box
  b.facing(Math.PI);
  const yard = RIGHT + 0.1;
  b.block(wall, yard, X - 0.4, 0.5, 17, 6.4, 8);
  b.at(0, 0, 8, () => {
    b.block(OAK, yard + 1, X - 1.4, 0.5, 14, 0, 2.6);
    b.drawn(spines('street', 12.4, 12, 4), (yard + X) / 2 - 0.2, 1.4, 2.75);
    pent(b, SLATE, yard, X - 0.2, 18, 5.4, 2.6, 0.7, SLATE_EDGE);
  });
  // boxes on trestles, a ladder for the top shelf, and somebody who only wanted to look
  for (const [u, w] of [[-14.6, 18.4], [-6.4, 18.8]]) {
    b.block(P.crate, u - 3.4, u + 3.4, 4.4, 7, w - 1.9, w + 1.9, false);
    b.at(u, 7, w, () => b.drawn(spines('box', 6.2, 3.2, 1), 0, -1.6, 0.12), 0, Math.PI / 2);
    for (const s of [-2.6, 2.6]) b.block(OAK, u + s - 0.25, u + s + 0.25, 0.5, 4.4, w - 1.5, w + 1.5, false);
  }
  for (const u of [23.6, 26.4]) b.rod(OAK, [u, 0.5, 14.6], [u, 15.4, 11], 0.3, { sides: 4 });
  for (const v of [3, 5.6, 8.2, 10.8]) b.block(OAK, 23.6, 26.4, v, v + 0.4, 14 - v * 0.242, 14.4 - v * 0.242, false);
  figure(b, 4, 18.6, { top: '#7a6a8c', bottom: '#5c5346', hair: 'brown', long: true, scarf: '#c9824a', holds: 'bag', held: '#a8874a' }, 2.6, 0.5);
  bicycle(b, 18.6, 18.8, '#7d3035', 0.3);

  // the sides and the back: on the bare gable is still to be read what was painted there long ago
  b.facing(Math.PI / 2, -LEFT, 0, mid);
  b.drawn(sign('bookshop:wall', 17, 14, (pen) => {
    pen.ground('#c9b594').round(0.4, 16.6, 0.4, 13.6, 0.8, '#7f8f8c').round(0.8, 16.2, 0.8, 13.2, 0.6, '#d3c3a0');
    pen.text('GOOD', 8.5, 11, 3, '#8a5a48', { type: 'poster', max: 13 }).text('BOOKS', 8.5, 7.4, 4, '#8a5a48', { type: 'poster', max: 14.4 }).text('BOUGHT & SOLD', 8.5, 3.8, 1.7, '#5f7270', { type: 'slab', max: 14 }).text('since 1871', 8.5, 1.9, 1.5, '#8a5a48', { type: 'script', max: 10 });
  }, 9), 0, 27, 0.12);
  b.facing(-Math.PI / 2, -RIGHT, 0, mid);
  for (const u of [-5, 5]) casement(b, u, FLOOR + 4, 4, 7, { panes: [2, 3], sill: TRIM });
  b.facing(0, centre, 0, BACK);
  for (const u of [-10, 10]) for (const v of [FLOOR + 3.6, 39.4]) casement(b, u, v, 4.6, 7.2, { panes: [2, 3], sill: TRIM });
  casement(b, 8, 6, 5, 7, { panes: [2, 3], sill: TRIM });
  b.rect(TRIM, -9, -2.6, 0.5, 14, 0.1).rect(deep, -8.2, -3.4, 0.5, 13.2, 0.22).rod(P.iron, [half - 1, 0.5, 0.5], [half - 1, EAVE - 1, 0.5], 0.36, { sides: 5 });
  ivy(b, [[3 - half, 3.4, 2.4], [4 - half, 7.4, 2.7], [2.9 - half, 11.6, 2.3], [4.2 - half, 15.6, 2.6], [3 - half, 19.4, 2.4], [2.6 - half, 23, 1.7]]);
  lathe(b, P.pot, [[1.2, 0.5], [1.7, 3.2]], 0.6, 2.2);
  bush(b, 0.6, 2.6, 2.2, 1.7);
  return b;
}
