import { type Paint, paint } from '../../drawing/ink';
import { GILT, GREEN, GREY_DARK, PAVING, RED, STONE, TILES, VERGE, couplets, lantern, lattice, luck, sign, sunHeater } from '../kit/china';
import { car, fruitTree, kitchenGarden } from '../kit/garden';
import { P, airCon, bars, bicycle, gable, hip, hut, parapet, pent, posy, potted, sapling, sash, washing, waterTank } from '../kit/parts';
import { FOLK, dog, figure } from '../kit/people';
import { INKS, slidingDoors } from '../kit/shell';
import { type Kinds, Site } from '../kit/site';

/** Villages in China, from the south with its white walls to the north with its red brick, and the halt where the slow train stops. */

const { cream } = INKS;
const LIME = paint('#ece7da');
const BLACK = paint('#5c605f', 'pantiles');
const EARTH = paint('#c3ad84', 'ground');
const BRICK = paint('#a9634b', 'bricks');
const RED_TILES = paint('#a5604a', 'pantiles');
const CONCRETE = paint('#c4bcab');
const [CORN, CHILLI, OAK] = [paint('#dba63d'), paint(RED), paint('#8a5d3c')];

/** Half the ground that a house stands on with its yard. */
const [X, Z] = [26, 21];
const plot = (coat: Paint): Site => new Site().facing(0).block(coat, -X, X, 0, 0.5, -Z, Z, false);

/** Cobs of corn or chillies on a string, hung up to dry. */
function string(b: Site, coat: Paint, u: number, v: number, w: number, count = 4): void {
  for (let i = 0; i < count; i++) b.ball(coat, u, v - i * 1.6, w, 0.62, 0.98, 0.55, { round: 6, rows: 4 });
}

function hen(b: Site, u: number, w: number, turn: number, coat = paint('#a8683f')): void {
  b.at(u, 0.5, w, () => {
    b.ball(coat, 0, 1.25, 0, 0.7, 0.75, 1.05, { round: 7, rows: 4 }).ball(coat, 0, 2.2, 0.9, 0.38, 0.5, 0.42, { round: 6, rows: 4 }).block(CHILLI, -0.1, 0.1, 2.5, 3, 0.7, 1.2, false);
    b.block(coat, -0.15, 0.15, 1.4, 2.5, -1.5, -0.8, false).rod(GILT, [0, 0, 0], [0, 0.7, 0], 0.18, { sides: 4 });
  }, turn);
}

/** A door of two leaves with lines of luck round it. It stands before the foot of the wall. */
function door(b: Site, u: number, wood: Paint, half = 2.8, high = 12): void {
  b.block(GREY_DARK, u - half - 0.5, u + half + 0.5, 0.5, high + 0.9, 0, 0.55, false).rect(wood, u - half, u + half, 0.8, high + 0.4, 0.65).rect(P.dark, u - 0.12, u + 0.12, 0.8, high + 0.4, 0.75);
  couplets(b, u, 0.5, half + 0.4, high + 0.6, 0.3);
  for (const s of [-1, 1]) b.at(u + (s * half) / 2, 5.4, 0.79, () => b.drawn(luck(), 0, 0, 0, 1.9, 1.9));
}

/** The wall of a yard from the front of the house to the street, with a gap for the gate as seen from there. */
function yardWall(b: Site, coat: Paint, cap: Paint, high: number, half: number, front: number, [from, to]: readonly [number, number], street = 0.4 - Z): void {
  b.facing(Math.PI, 0, 0, street);
  for (const [u0, u1] of [[-half, from], [to, half]]) b.block(coat, u0, u1, 0.5, high, -1.4, 0).block(cap, u0 - 0.6, u1, high, high + 0.8, -2, 0.6, false);
  b.facing(0);
  for (const s of [-1, 1]) b.block(coat, s * (half - 0.7) - 0.7, s * (half - 0.7) + 0.7, 0.5, high, street + 1, front).block(cap, s * (half - 0.7) - 1.3, s * (half - 0.7) + 1.3, high, high + 0.8, street + 1, front, false);
}

/** The end of a ridge or of the coping of a wall, turned up. */
const horn = (b: Site, coat: Paint, u: number, v: number, side: number, w0: number, w1: number, size = 1): void => {
  const points = [[-0.6, 0], [0.8, 0], [2, 2.6], [0.6, 1.5]].map(([x, y]) => [u + side * x * size, v + y * size] as const);
  b.prism(coat, side > 0 ? points : points.reverse(), w0, w1, false);
};

// ---------------------------------------------------------------------------
// Houses

/** White walls under black tiles. The gables climb over the roof in steps, so that no fire jumps across to the neighbour. */
function whitewashed(): Site {
  const b = plot(PAVING);
  const [HX, FRONT, BACK, EAVE] = [20, -3, 19, 29];
  const middle = (FRONT + BACK) / 2;
  b.block(LIME, -HX, HX, 0.5, EAVE, FRONT, BACK).block(STONE, -HX - 0.6, HX + 0.6, 0.5, 2.8, FRONT - 0.4, BACK + 0.4, false);
  gable(b, BLACK, { width: 2 * HX - 3, depth: BACK - FRONT, eave: EAVE, rise: 8, over: 1.4, z: middle, thick: 1, verge: VERGE, ridge: VERGE });
  const each = 4.6;
  for (const s of [-1, 1]) {
    b.facing((s * Math.PI) / 2, s * HX, 0, middle);
    [EAVE + 12, EAVE + 7.4, EAVE + 2.8].forEach((high, step) => {
      const reach = (step + 0.5) * each;
      b.block(LIME, -reach, reach, 0.5, high, -1.6, 0.4);
      for (const side of [-1, 1]) {
        const inner = step ? reach - each : 0;
        const [u0, u1] = side > 0 ? [inner, reach + 0.7] : [-reach - 0.7, -inner];
        b.block(BLACK, u0, u1, high, high + 0.8, -2.4, 1.2, false).block(VERGE, u0, u1, high + 0.8, high + 1.6, -1, -0.2, false);
        horn(b, VERGE, side * (reach + 0.3), high + 0.9, side, -1, -0.2, 0.55);
      }
    });
    for (const [u, v] of [[-4.6, 19], [5, 8]]) b.rect(VERGE, u - 1.8, u + 1.8, v, v + 4.6, 0.5).rect(P.dim, u - 1.4, u + 1.4, v + 0.4, v + 4.2, 0.6).block(BLACK, u - 2.6, u + 2.6, v + 5, v + 5.7, 0.4, 1.6, false);
  }
  for (const [turn, w] of [[Math.PI, FRONT], [0, BACK]] as const) {
    b.facing(turn, 0, 0, w);
    for (const u of [-11.4, 0, 11.4]) {
      lattice(b, u, 17.6, 4.6, 5.6, VERGE);
      b.block(BLACK, u - 3.4, u + 3.4, 24, 24.8, 0, 1.5, false);
    }
    if (turn) {
      door(b, 0, OAK);
      for (const u of [-11.4, 11.4]) lattice(b, u, 5.4, 7, 6.6, OAK);
    } else for (const u of [-11.4, 11.4]) lattice(b, u, 7, 4, 4.4, VERGE);
  }
  // the gate has a frame of stone, a carved beam, and a little roof of its own
  const street = 3 - Z;
  yardWall(b, LIME, BLACK, 12, HX, FRONT, [-6, 6], street);
  b.facing(Math.PI, 0, 0, street);
  b.block(LIME, -6, 6, 0.5, 18, -1.6, 0.3).rect(paint('#5b4331'), -3, 3, 0.5, 11, 0.45).rect(P.dark, -0.12, 0.12, 0.5, 11, 0.55);
  for (const s of [-1, 1]) {
    b.block(STONE, s * 3.6 - 0.6, s * 3.6 + 0.6, 0.5, 11.6, 0.3, 0.9, false).disc(GILT, s * 0.9, 5.8, 0.4, 0.6, 8);
    lantern(b, s * 5.2, 9.4, 2, 1.25, 11.8, true);
    horn(b, VERGE, s * 7, 19, s, -1.1, -0.2, 0.7);
  }
  b.block(STONE, -4.2, 4.2, 11, 12.2, 0.3, 0.9, false).rect(GREY_DARK, -5, 5, 13, 16.6, 0.4);
  b.drawn(sign('gate:south', 8, 2.4, (pen) => pen.ground('#74776f').frame(0.1, 7.9, 0.1, 2.3, 0.16, '#b9b1a0').text('清风入户', 4, 1.2, 1.6, '#e6dcc3', { type: 'li', apart: 0.12 })), 0, 13.6, 0.5);
  b.block(BLACK, -7.4, 7.4, 18, 19, -2.8, 1.8, false).block(VERGE, -7, 7, 19, 19.8, -1.1, -0.2, false);
  b.facing(0);
  sapling(b, -13.6, 0.5, -11, 17, 4.4, paint('#d59aa0', 'leaves', 0.7));
  b.rod(STONE, [12, 0.5, -11], [12, 4.4, -11], 2, { to: 2.7, sides: 10 });
  b.facing(Math.PI);
  figure(b, 9.6, 9, FOLK.grandmother, 0.4, 0.5);
  return b;
}

/** One floor of red brick behind a wall of the same, corn under the eaves and a persimmon tree in the yard. */
function brickFarm(): Site {
  const b = plot(EARTH);
  const [HX, FRONT, BACK, EAVE] = [23, 1, 19, 16.6];
  b.block(BRICK, -HX, HX, 0.5, EAVE, FRONT, BACK).block(STONE, -HX - 0.3, HX + 0.3, 0.5, 2.6, FRONT - 0.3, BACK + 0.3, false);
  gable(b, RED_TILES, { width: 2 * HX, depth: BACK - FRONT, eave: EAVE, rise: 7.6, over: 1.7, z: (FRONT + BACK) / 2, wall: BRICK, verge: VERGE, ridge: VERGE });
  b.block(BRICK, 13, 16, 19, 28, 12, 15).block(VERGE, 12.6, 16.4, 28, 28.8, 11.6, 15.4, false);
  const frame = paint('#5f8d95');
  b.facing(Math.PI, 0, 0, FRONT);
  door(b, 0, paint('#8f3a2c'));
  for (const u of [-12.6, 12.6]) {
    b.block(STONE, u - 5.2, u + 5.2, 5, 5.8, 0, 0.9, false).rect(P.white, u - 4.8, u + 4.8, 5.8, 13.6, 0.1);
    for (const k of [-1, 0, 1]) b.rect(frame, u + k * 3.1 - 1.5, u + k * 3.1 + 1.5, 6.1, 13.3, 0.2).rect(P.glass, u + k * 3.1 - 1.1, u + k * 3.1 + 1.1, 6.5, 10.2, 0.3).rect(P.glass, u + k * 3.1 - 1.1, u + k * 3.1 + 1.1, 10.7, 12.9, 0.3);
  }
  for (const [u, coat] of [[-6.6, CORN], [-5.4, CORN], [5.4, CHILLI], [6.6, CORN], [19.4, CORN], [20.6, CHILLI]] as const) string(b, coat, u, 13.8, 0.6);
  b.facing(0, 0, 0, BACK);
  for (const u of [-14, 0, 14]) sash(b, u, 8, 5, 4.4, { frame, glass: P.dim });
  yardWall(b, BRICK, STONE, 9, 25, FRONT, [-15, -3]);
  // the gate: two pillars and a beam, doors of iron, and what every family wishes for
  b.facing(Math.PI, 0, 0, 0.4 - Z);
  for (const u of [-14, -4]) b.block(BRICK, u - 1.4, u + 1.4, 0.5, 14, -2.1, 0.4);
  b.block(BRICK, -15.4, -2.6, 14, 17.8, -2.1, 0.4).block(RED_TILES, -16.4, -1.6, 17.8, 18.8, -2.8, 0.4, false);
  b.drawn(sign('gate:north', 9, 2.4, (pen) => pen.ground('#f0e4c8').frame(0.1, 8.9, 0.1, 2.3, 0.2, '#4c7f8c').text('家和万事兴', 4.5, 1.2, 1.5, RED, { type: 'kai', apart: 0.06 })), -9, 14.8, 0.5);
  b.block(BRICK, -12.6, -5.4, 12, 14, -2, 0.4, false).block(paint('#a5382b'), -12.6, -5.4, 0.8, 12, -1.2, -0.8, false).rect(P.dark, -9.1, -8.9, 0.8, 12, -0.7);
  for (const u of [-12, -9.6, -8.4, -6]) for (const v of [3, 6, 9]) b.disc(GILT, u + (u < -9 ? 0.6 : -0.6), v, 0.35, -0.65, 6);
  couplets(b, -9, 0.5, 3.9, 11.4, 0.5);
  b.facing(0);
  kitchenGarden(b, -22, -3, -17.6, -13.6);
  b.facing(Math.PI);
  fruitTree(b, 13, 0.5, 10, 16, 5, P.leaves, '#dc7a2e', 14, 0.7);
  for (const [u, w, turn] of [[-15, 9, 0.8], [-6, 12, -1.6], [2, 7, 2.4]]) hen(b, u, w, turn, turn > 2 ? P.white : undefined);
  figure(b, -4, 5, FOLK.farmer, 0.5, 0.5);
  return b;
}

/** Built when there was money at last: three floors of white tiles and blue glass, and water that the sun warms on the roof. */
function tiled(): Site {
  const b = plot(CONCRETE);
  const [wall, blue, glaze] = [paint('#e9e7dd', 'bricks', 0.5), paint('#6b9bb2', 'bare'), paint('#bf8a3a', 'pantiles')];
  const [HX, FRONT, BACK, GROUND, FLOOR] = [19, -7, 18, 18, 15.5];
  const TALL = GROUND + 2 * FLOOR;
  const middle = (FRONT + BACK) / 2;
  b.block(wall, -HX, HX, 0.5, TALL, FRONT, BACK).block(STONE, -HX - 0.3, HX + 0.3, 0.5, 3, FRONT - 0.3, BACK + 0.3, false);
  parapet(b, wall, 2 * HX, BACK - FRONT, TALL, middle, 3);
  b.at(0, 0, middle, () => {
    hut(b, wall, -11, TALL + 0.4, 5, 11, 10, 9);
    sunHeater(b, 7.2, TALL + 0.4, -1.6, 4.2);
  });
  b.at(0, 0, middle, () => waterTank(b, 10, TALL + 0.4, 6.6, true));
  b.facing(Math.PI, 0, 0, FRONT);
  // a skirt of glazed tiles round the top, as on a palace
  pent(b, glaze, -HX - 0.6, HX + 0.6, TALL + 2.6, 2.8, 2.4, 0.6);
  // a shutter for whatever has wheels, and the door
  b.block(P.steel, -16.4, -3.6, 0.5, 14, 0, 0.4, false).rect(paint('#a9b0ae', 'boards'), -15.8, -4.2, 0.5, 13.4, 0.5).block(P.steel, -16.4, -3.6, 13.4, 15.2, 0, 1.4, false);
  door(b, 8, paint('#9a4032'), 3.4, 12.6);
  b.rect(GILT, 5.2, 7.4, 8.4, 11.6, 0.75).rect(GILT, 8.6, 10.8, 8.4, 11.6, 0.75);
  for (const floor of [0, 1]) {
    const v = GROUND + floor * FLOOR;
    b.block(P.white, -HX, HX, v - 1, v + 0.3, 0, 5.4);
    b.block(P.white, -HX, HX, v + 5.6, v + 6.3, 4.6, 5.4, false);
    for (let i = 0; i <= 18; i++) b.rod(P.white, [-HX + 0.6 + i * 2.045, v + 0.3, 5], [-HX + 0.6 + i * 2.045, v + 5.6, 5], 0.42, { sides: 5, open: true });
    for (const s of [-1, 1]) b.block(P.white, s * (HX - 0.4) - 0.4, s * (HX - 0.4) + 0.4, v + 5.6, v + 6.3, 0, 4.6, false);
    for (const [u, half] of [[-10.6, 5.4], [10.6, 5.4]]) {
      b.rect(P.white, u - half, u + half, v + 3.6, v + 12.6, 0.1).rect(blue, u - half + 0.4, u + half - 0.4, v + 4, v + 12.2, 0.2);
      for (const k of [-0.33, 0.33]) b.rect(P.white, u + k * half - 0.2, u + k * half + 0.2, v + 4, v + 12.2, 0.32);
    }
    b.rect(P.white, -3.2, 3.2, v + 0.3, v + 12.6, 0.1).rect(blue, -2.8, 2.8, v + 0.6, v + 12.2, 0.2).rect(P.white, -0.2, 0.2, v + 0.3, v + 12.2, 0.32);
    if (!floor) washing(b, 5, 17, v + 13, 3.6, 2, v + 0.3);
  }
  for (const s of [-1, 1]) {
    b.rod(P.white, [s * (HX - 1), 0.5, 4.4], [s * (HX - 1), GROUND - 1, 4.4], 0.9, { sides: 10, casts: true });
    lantern(b, s * 14, GROUND + FLOOR - 3.2, 5, 1.5);
  }
  airCon(b, 17, GROUND + FLOOR + 8, 0.3);
  for (const [turn, at] of [[Math.PI / 2, HX], [-Math.PI / 2, HX]] as const) {
    b.facing(turn, Math.sign(turn) * at, 0, middle);
    for (const floor of [0, 1, 2]) sash(b, 4, floor ? GROUND + (floor - 1) * FLOOR + 4.6 : 6, 6, 7, { frame: P.white, glass: blue });
  }
  b.facing(0, 0, 0, BACK);
  for (const floor of [0, 1, 2]) for (const u of [-11, 0, 11]) sash(b, u, floor ? GROUND + (floor - 1) * FLOOR + 5 : 7, 5, 6, { frame: P.white, glass: u ? blue : P.dim });
  b.facing(Math.PI);
  bicycle(b, -20, 14, '#3f4a55', 0.4);
  for (const u of [2.6, 13.4]) potted(b, u, 13.4, 1.5, P.pot);
  figure(b, 12, 17, FOLK.mother, -0.5, 0.5);
  figure(b, 8.6, 18.4, FOLK.boy, 0.7, 0.5);
  return b;
}

/** Walls of rammed earth, cool in summer and warm in winter, and enough firewood for all of it. */
function earthen(): Site {
  const b = plot(EARTH);
  const [HX, FRONT, BACK, EAVE] = [21, -1, 17, 16];
  const wall = paint('#cba873');
  b.block(wall, -HX, HX, 0.5, EAVE, FRONT, BACK).block(paint('#a2977f', 'stones'), -HX - 0.5, HX + 0.5, 0.5, 4, FRONT - 0.5, BACK + 0.5, false);
  gable(b, TILES, { width: 2 * HX, depth: BACK - FRONT, eave: EAVE, rise: 9, over: 3.4, z: (FRONT + BACK) / 2, wall, verge: OAK, ridge: VERGE });
  b.facing(Math.PI, 0, 0, FRONT);
  // the seams where one lift of earth was rammed on the other
  for (const v of [7.4, 11]) b.rect(paint('#b8945f'), -HX, HX, v, v + 0.3, 0.05);
  door(b, 0, OAK, 3, 11.6);
  lattice(b, -11.6, 7, 6, 5, OAK);
  lattice(b, 11.6, 7, 6, 5, OAK);
  b.block(STONE, -5, 5, 0.5, 1.4, 0, 3, false);
  for (const u of [-20, -6.8, 6.8, 20]) b.rod(OAK, [u, 0.5, 3], [u, EAVE - 0.6, 3], 0.5, { sides: 7, casts: true });
  const logs = sign('firewood', 11, 5.6, (pen) => {
    pen.ground('#5b4331');
    for (let row = 0; row < 5; row++) for (let i = 0; i < 10 - (row % 2); i++) pen.disc(0.55 + i * 1.1 + (row % 2) * 0.55, 0.55 + row * 1.08, 0.53, ['#c9a06a', '#b98d58', '#d6b27e'][(i * 2 + row) % 3]).disc(0.55 + i * 1.1 + (row % 2) * 0.55, 0.55 + row * 1.08, 0.2, '#a3764a');
  });
  b.block(OAK, 8.4, 19.4, 0.5, 6.1, 0.4, 2.4, false).drawn(logs, 13.9, 0.5, 2.45);
  for (const [u, coat] of [[-17.6, CORN], [-16.4, CORN], [-5.6, CHILLI], [5.6, CORN]] as const) string(b, coat, u, 14.6, 2.6, 5);
  for (const s of [-1, 1]) {
    b.facing((s * Math.PI) / 2, s * HX, 0, (FRONT + BACK) / 2);
    for (const v of [7.4, 11]) b.rect(paint('#b8945f'), -9, 9, v, v + 0.3, 0.05);
    lattice(b, 0, 8, 3.6, 3.6, OAK);
  }
  b.facing(0, 0, 0, BACK);
  for (const u of [-11, 11]) lattice(b, u, 8, 4, 4, OAK);
  // in the yard: a mill to grind maize on, pumpkins, a fence of sticks with beans on it
  b.facing(Math.PI);
  b.rod(STONE, [-13, 0.5, 11], [-13, 4, 11], 2.4, { sides: 12, casts: true }).rod(STONE, [-13, 4, 11], [-13, 4.9, 11], 4.4, { sides: 16 }).rod(STONE, [-13, 4.9, 11], [-13, 6.6, 11], 2.6, { sides: 14 }).rod(OAK, [-15, 6, 11], [-7.6, 6, 12.6], 0.3, { sides: 5 });
  for (const [u, w, r] of [[17, 7, 1.5], [19.6, 8.4, 1.2], [16.4, 9.8, 1.1]]) b.ball(paint('#d18a3a'), u, 0.5 + r * 0.7, w, r, r * 0.72, r, { round: 10, rows: 5 }).rod(paint('#6f7a45'), [u, 0.5 + r * 1.3, w], [u, 1 + r * 1.5, w], 0.2, { sides: 4 });
  b.dear(3, () => {
    for (const u of [-25, 25]) for (let w = 3; w < 20; w += 2.4) b.rod(OAK, [u, 0.5, w], [u, 7, w], 0.22, { sides: 4 });
    for (const [u0, u1] of [[-25, -4], [4, 25]]) {
      for (let u = u0; u <= u1; u += 2.1) b.rod(OAK, [u, 0.5, 20], [u, 6.4 + (u % 2) * 0.4, 20], 0.22, { sides: 4 });
      b.rod(OAK, [u0, 4.6, 20], [u1, 4.6, 20], 0.2, { sides: 4 });
    }
  });
  for (const [u, v] of [[-22, 4.4], [-18, 3.6], [-9.4, 4.4], [9, 4], [14, 4.6], [21.4, 3.8]]) b.ball(P.leaves, u, v, 20, 1.7, 1.6, 0.6, { round: 8, rows: 4, rough: 0.12 });
  figure(b, -4, 5.6, { ...FOLK.grandfather, holds: undefined, sits: true }, 0.5, 3.4);
  b.rod(OAK, [-4, 0.5, 5.6], [-4, 3.4, 5.6], 0.9, { sides: 7 });
  dog(b, 3.6, 11, '#c79a5b', -0.7, 0.5);
  hen(b, 9, 14, 1.2);
  return b;
}

/** What the son built who works in the city: columns, an arch, a red roof, and nobody at home but the grandparents. */
function villa(): Site {
  const b = plot(PAVING);
  const [wall, dado, roof] = [paint('#ecdcb6'), paint('#b99c7c', 'bricks'), paint('#a4553f', 'pantiles')];
  const [HX, FRONT, BACK, EAVE] = [18, -3, 18, 33];
  const middle = (FRONT + BACK) / 2;
  b.block(wall, -HX, HX, 0.5, EAVE, FRONT, BACK).block(dado, -HX - 0.3, HX + 0.3, 0.5, 5, FRONT - 0.3, BACK + 0.3, false).block(P.white, -HX - 0.4, HX + 0.4, 16.4, 17.4, FRONT - 0.4, BACK + 0.4, false);
  hip(b, roof, { width: 2 * HX, depth: BACK - FRONT, eave: EAVE, rise: 9, over: 2.6, z: middle, verge: P.white });
  b.facing(Math.PI, 0, 0, FRONT);
  /** A window with a white frame, round at the top if there is room for that. */
  const window = (u: number, v: number, half: number, high: number, arched = false): void => {
    b.rect(P.white, u - half - 0.6, u + half + 0.6, v - 0.6, v + high + (arched ? 0 : 0.6), 0.1).rect(P.glass, u - half, u + half, v, v + high, 0.25);
    if (arched) b.disc(P.white, u, v + high, half + 0.6, 0.1, 18).disc(P.glass, u, v + high, half, 0.24, 18);
    b.rect(P.white, u - 0.2, u + 0.2, v, v + high + (arched ? half : 0), 0.36).rect(P.white, u - half, u + half, v + high * 0.62, v + high * 0.62 + 0.4, 0.36);
  };
  for (const u of [-12.4, 12.4]) {
    window(u, 6.6, 3.4, 7.4);
    window(u, 21, 3.4, 7.4);
  }
  window(0, 18.4, 3.6, 8, true);
  b.block(P.white, -4.6, 4.6, 0.5, 14.4, 0, 0.4, false).rect(paint('#7f3226'), -3.8, 3.8, 0.8, 13.6, 0.5).rect(P.dark, -0.14, 0.14, 0.8, 13.6, 0.6);
  for (const s of [-1, 1]) {
    b.rect(GILT, s * 1.9 - 1, s * 1.9 + 1, 7, 12, 0.6).at(s * 1.9, 3, 0.65, () => b.drawn(luck(), 0, 0, 0, 2, 2));
    // the porch, and the balcony on it
    b.block(STONE, s * 6.4 - 1.5, s * 6.4 + 1.5, 0.5, 3, 5.6, 8.6, false).rod(P.white, [s * 6.4, 3, 7.1], [s * 6.4, 14.6, 7.1], 1.05, { to: 0.9, sides: 12, casts: true }).block(P.white, s * 6.4 - 1.5, s * 6.4 + 1.5, 14.6, 15.6, 5.6, 8.6, false);
    lantern(b, s * 3.4, 12.6, 7, 1.4, 15.7);
  }
  b.block(P.white, -8.4, 8.4, 15.6, 17.4, 0, 9.2).block(P.white, -8.4, 8.4, 22, 22.7, 8.4, 9.2, false);
  for (let i = 0; i <= 8; i++) b.rod(P.white, [-7.8 + i * 1.95, 17.4, 8.8], [-7.8 + i * 1.95, 22, 8.8], 0.42, { sides: 5, open: true });
  for (const s of [-1, 1]) {
    b.block(P.white, s * 8 - 0.4, s * 8 + 0.4, 22, 22.7, 0, 8.4, false);
    for (const w of [1.6, 3.6, 5.6]) b.rod(P.white, [s * 8, 17.4, w], [s * 8, 22, w], 0.42, { sides: 5, open: true });
  }
  b.block(STONE, -5, 5, 0.5, 1.4, 0, 10, false);
  for (const s of [-1, 1]) {
    b.facing((s * Math.PI) / 2, s * HX, 0, middle);
    for (const v of [6.6, 21]) for (const u of [-5, 5]) window(u, v, 2.2, 6.4);
  }
  b.facing(0, 0, 0, BACK);
  for (const v of [6.6, 21]) for (const u of [-11, 0, 11]) window(u, v, u ? 2.6 : 1.8, 6);
  airCon(b, 6, 19, 0.4);
  // a low wall with a railing, and the car that comes home for the New Year
  b.facing(Math.PI, 0, 0, 0.4 - Z);
  for (const [u0, u1] of [[-25.4, -21], [-7.4, -3.4], [5, 25.4]]) {
    b.block(dado, u0, u1, 0.5, 3.6, -1.2, 0).block(P.white, u0 - 0.2, u1 + 0.2, 3.6, 4.2, -1.5, 0.3, false).block(P.white, u0, u1, 8.4, 8.8, -0.8, -0.4, false);
    bars(b, P.white, u0 + 0.6, u1 - 0.6, 4.2, 8.4, -0.6, Math.round((u1 - u0) / 1.8), 0.3);
  }
  for (const u of [-21, -7.4, -3.4, 5]) b.block(dado, u - 1, u + 1, 0.5, 9.8, -1.6, 0.4).block(P.white, u - 1.3, u + 1.3, 9.8, 10.6, -1.9, 0.7, false);
  b.facing(Math.PI);
  car(b, -14, 9.4, '#4b5058', 0);
  posy(b, 12, 0.9, 12, 2.2, ['#d9705a', '#e6c04e', '#efe6d2'], 4);
  sapling(b, 20, 0.5, 10, 15, 4.4);
  figure(b, 9.6, 15.6, { ...FOLK.grandfather, holds: undefined }, 0.6, 0.5);
  return b;
}

/** In the hills nothing is level, so the house stands on legs: the firewood and the pig below, a gallery round the rooms. */
function stilts(): Site {
  const b = plot(EARTH);
  const wood = paint('#93643f', 'ribs');
  const beam = paint('#6b4830');
  const [HX, FRONT, BACK, FLOOR, EAVE] = [17, -7, 16, 12.4, 29];
  b.block(paint('#a2977f', 'stones'), -22, 22, 0.5, FLOOR - 1, 5, 20.4).block(beam, -HX - 5, HX + 5, FLOOR - 1, FLOOR, FRONT - 6, BACK);
  b.block(wood, -HX, HX, FLOOR, EAVE, FRONT, BACK);
  gable(b, TILES, { width: 2 * HX, depth: BACK - FRONT, eave: EAVE, rise: 9.6, over: 4.4, z: (FRONT + BACK) / 2, wall: wood, verge: beam, ridge: VERGE });
  for (const s of [-1, 1]) horn(b, VERGE, s * (HX + 4), EAVE + 10.6, s, (FRONT + BACK) / 2 - 0.6, (FRONT + BACK) / 2 + 0.6, 1.3);
  for (const x of [-21, -10.5, 0, 10.5, 21]) {
    b.rod(beam, [x, 0.5, FRONT - 5.2], [x, EAVE - 2.6, FRONT - 5.2], 0.7, { sides: 8, casts: true }).rod(beam, [x, 0.5, 0], [x, FLOOR - 1, 0], 0.7, { sides: 8 });
    b.block(STONE, x - 1.1, x + 1.1, 0.5, 1.3, FRONT - 6.3, FRONT - 4.1, false);
  }
  /** The rail of the gallery along one side of it. */
  const rail = (u0: number, u1: number, w: number): void => {
    b.block(beam, u0, u1, FLOOR + 5.4, FLOOR + 6, w - 0.4, w + 0.2, false).block(beam, u0, u1, FLOOR + 1, FLOOR + 1.5, w - 0.3, w + 0.1, false);
    bars(b, beam, u0 + 0.6, u1 - 0.6, FLOOR + 1.5, FLOOR + 5.4, w, Math.round((u1 - u0) / 1.5), 0.34);
    for (const u of [u0 + 0.4, u1 - 0.4]) b.block(beam, u - 0.4, u + 0.4, FLOOR, FLOOR + 6, w - 0.4, w + 0.2, false);
  };
  b.facing(Math.PI, 0, 0, FRONT);
  rail(-21, 12, 5.4);
  b.at(0, FLOOR - 0.5, 0, () => door(b, 0, paint('#7a4a2f'), 2.8, 11.6));
  for (const u of [-10.4, 10.4]) lattice(b, u, FLOOR + 5, 6, 6, beam);
  for (const [u, coat] of [[-15.6, CORN], [-14.4, CORN], [-5.6, CHILLI], [5.4, CORN], [15.6, CHILLI]] as const) string(b, coat, u, EAVE - 3, 3, 4);
  for (const u of [-10.5, 10.5]) lantern(b, u, EAVE - 4.6, 4.2, 1.5);
  for (const s of [-1, 1]) {
    b.facing((s * Math.PI) / 2, s * HX, 0, 0);
    rail(s > 0 ? -5 : -12.4, s > 0 ? 12.4 : 5, 4.4);
    b.at(0, 0, 0, () => lattice(b, s * -3, FLOOR + 5, 5, 5.4, beam));
  }
  b.facing(0, 0, 0, BACK);
  for (const u of [-9, 9]) lattice(b, u, FLOOR + 5, 4.6, 5, beam);
  // the steps up to it
  b.facing(Math.PI);
  for (let i = 0; i < 8; i++) b.block(STONE, 13, 20, 0.5, 0.5 + (i + 1) * 1.38, 20.4 - i * 1, 20.4 - i * 1 - 1.1, false);
  for (const u of [12.8, 20.2]) b.rod(beam, [u, 6, 20.6], [u, FLOOR + 5.6, 13], 0.35, { sides: 5 }).rod(beam, [u, 0.5, 20.6], [u, 6, 20.6], 0.35, { sides: 5 });
  // what is kept under it
  b.block(OAK, -20, -12.6, 0.5, 5.4, -4, -1).rod(P.crate, [-6, 0.5, 4], [-6, 4, 4], 2, { to: 2.6, sides: 10 }).rod(P.crate, [-1, 0.5, 6], [-1, 3, 6], 1.6, { to: 2.1, sides: 10 });
  const pink = paint('#d9a08c');
  b.at(5, 0.5, 6, () => {
    b.ball(pink, 0, 2.6, 0, 1.6, 1.5, 2.6, { round: 9, rows: 5 }).ball(pink, 0, 2.8, 2.6, 0.95, 0.95, 0.9, { round: 8, rows: 4 }).rod(pink, [0, 2.6, 3], [0, 2.6, 3.9], 0.45, { sides: 7 });
    for (const x of [-0.8, 0.8]) for (const z of [-1.5, 1.4]) b.rod(pink, [x, 0, z], [x, 1.8, z], 0.35, { sides: 5 });
  }, -0.9);
  figure(b, -8, 9.6, { ...FOLK.grandmother, holds: undefined }, 0.2, FLOOR);
  hen(b, 9, 17, -0.6);
  hen(b, -10, 18, 1, P.white);
  return b;
}

// ---------------------------------------------------------------------------
// The halt

/** Yellow walls, a red roof and trees with white feet: two trains a day stop here, and the stationmaster knows everybody in them. */
function halt(): Site {
  const b = new Site();
  const [HALF, DEEP, HX, FRONT, BACK, EAVE] = [36, 23, 27, -7, 13, 18];
  const [wall, foot, trim] = [paint('#dfbe78'), paint('#8f8272'), paint('#f0e6cf')];
  b.facing(0).block(EARTH, -HALF, HALF, 0, 0.5, -DEEP, DEEP, false).block(wall, -HX, HX, 0.5, EAVE, FRONT, BACK).block(foot, -HX - 0.3, HX + 0.3, 0.5, 4, FRONT - 0.3, BACK + 0.3, false);
  gable(b, RED_TILES, { width: 2 * HX, depth: BACK - FRONT, eave: EAVE, rise: 8, over: 2.2, z: (FRONT + BACK) / 2, wall, verge: trim, ridge: VERGE });
  // the middle stands out and goes up higher, to have room for the name
  b.block(wall, -10, 10, 0.5, 27, FRONT - 2.4, FRONT + 8).block(foot, -10.3, 10.3, 0.5, 4, FRONT - 2.7, FRONT, false).block(trim, -10.8, 10.8, 27, 28.2, FRONT - 3.2, FRONT + 8.4, false).block(trim, -6, 6, 28.2, 30, FRONT - 2.4, FRONT + 1, false);
  b.facing(Math.PI, 0, 0, FRONT - 2.4);
  for (const u of [-9.4, 9.4]) b.rect(trim, u - 0.6, u + 0.6, 4, 27, 0.12);
  b.drawn(sign('halt', 17, 6, (pen) => pen.ground('#dfbe78').text('火车站', 8.5, 3, 5, RED, { type: 'kai', apart: 0.16, max: 16 })), 0, 19.6, 0.15);
  b.disc(P.dark, 0, 29.4, 2.2, 0.2, 16).disc(P.white, 0, 29.4, 1.8, 0.3, 16).rect(P.dark, -0.15, 0.15, 29.4, 30.8, 0.4).rect(P.dark, 0, 1, 29.3, 29.55, 0.4);
  slidingDoors(b, 0, 9, 13, 0.2, GREEN, 4);
  b.block(trim, -7.4, 7.4, 14.4, 15.6, 0, 5.4).drawn(sign('entrance', 15, 2.4, (pen) => pen.ground(RED).text('候 车 室', 7.5, 1.2, 1.9, cream, { type: 'hei' })), 0, 15.9, 0.3, 11, 1.8);
  for (const s of [-1, 1]) b.rod(P.steel, [s * 6.4, 15.4, 5], [s * 8.4, 19.4, 0], 0.2, { sides: 4 });
  b.block(STONE, -8, 8, 0.5, 1.4, 0, 5, false);
  // when the trains go, for whoever does not know that by heart
  b.drawn(sign('halt:hours', 4, 5.4, (pen) => {
    pen.ground('#f0e8d2').fill(0, 4, 4.2, 5.4, '#2f6b4a').text('时刻', 2, 4.8, 0.95, cream, { type: 'hei', apart: 0.2 });
    [['花园', '7:46'], ['风口', '9:15'], ['花园', '16:30']].forEach(([to, at], i) => pen.text(to, 1.1, 3.4 - i * 1.2, 0.76, '#3b332d', { type: 'hei' }).text(at, 2.95, 3.4 - i * 1.2, 0.72, '#3b332d', { type: 'latin' }));
  }, 20), 6.8, 5.6, 0.2);
  /** A tall window in a white frame. */
  const window = (u: number): void => void b.rect(trim, u - 3.2, u + 3.2, 5.4, 14.8, 0.1).rect(GREEN, u - 2.6, u + 2.6, 6, 14.2, 0.2).rect(P.glass, u - 2.2, u - 0.2, 6.4, 13.8, 0.3).rect(P.glass, u + 0.2, u + 2.2, 6.4, 13.8, 0.3).rect(GREEN, u - 2.2, u + 2.2, 11, 11.4, 0.4);
  b.facing(Math.PI, 0, 0, FRONT);
  for (const u of [-22.4, -14.6, 14.6, 22.4]) window(u);
  b.drawn(sign('tickets', 12, 2.4, (pen) => pen.ground(RED).text('售 票 处', 6, 1.2, 1.8, cream, { type: 'hei' })), -18.5, 15.3, 0.2, 8, 1.6);
  for (const s of [-1, 1]) {
    // trees that were painted white against the beetles, in rings of brick, and a flower bed
    sapling(b, s * 29.6, 0.5, 9.4, 20, 5);
    b.rod(P.white, [s * 29.6, 0.5, 9.4], [s * 29.6, 6.4, 9.4], 0.85, { sides: 7 }).rod(BRICK, [s * 29.6, 0.5, 9.4], [s * 29.6, 1.5, 9.4], 2.4, { sides: 12 });
    b.block(BRICK, Math.min(s * 11, s * 25), Math.max(s * 11, s * 25), 0.5, 1.9, 5, 9, false);
    for (let i = 0; i < 3; i++) posy(b, s * (13.4 + i * 4.6), 1.9, 7, 1.8, i % 2 ? ['#e6c04e', '#efe6d2'] : ['#d9705a', '#e6c04e'], 2.2);
  }
  bicycle(b, -31.4, 0, '#3f4a55', 0.9);
  figure(b, 4, 11, { ...FOLK.traveller, held: '#8a5a3f' }, 2.6, 0.5);
  hen(b, 12, 13, 0.8);
  // the side of the trains: a roof to wait under, a bell, a bench, and the stationmaster with his flag
  b.facing(0, 0, 0, BACK);
  pent(b, paint('#8d8a7a', 'ribs'), -HX, HX, EAVE - 1.4, 7.4, 2, 0.6);
  for (const u of [-25, -9, 9, 25]) b.block(GREEN, u - 0.45, u + 0.45, 0.5, EAVE - 3.6, 6, 6.9, false);
  slidingDoors(b, 0, 9, 12.6, 0.2, GREEN, 4);
  for (const u of [-19, 19]) window(u);
  b.board(sign('halt:out', 7, 1.8, (pen) => pen.ground('#2f6496').text('出 站 口', 3.5, 0.9, 1.3, cream, { type: 'hei' })), P.steel, 0, 12.4, 7, 0.3);
  b.block(OAK, -23, -11, 3, 3.6, 1.6, 4, false).block(OAK, -22, -21, 0.5, 3, 1.8, 3.8, false).block(OAK, -13, -12, 0.5, 3, 1.8, 3.8, false);
  b.rod(P.iron, [10.6, 15.6, 2], [10.6, 11.4, 2], 0.14, { sides: 4 }).rod(GILT, [10.6, 9.8, 2], [10.6, 11.4, 2], 1, { to: 0.4, sides: 9 });
  figure(b, 14, 5, FOLK.stationmaster, 0.2, 0.5);
  for (const s of [-1, 1]) {
    b.facing((s * Math.PI) / 2, s * HX, 0, (FRONT + BACK) / 2);
    window(0);
    b.drawn(sign('halt:safety', 15, 3.4, (pen) => pen.ground('#dfbe78').text(s > 0 ? '安全第一' : '正点运行', 7.5, 1.7, 2.7, RED, { type: 'hei', apart: 0.12 })), 0, 16.2, 0.1, 11, 2.5);
  }
  return b;
}

export const CHINA_VILLAGE: Kinds = {
  'house-cn': { whitewashed, brickFarm, tiled, earthen, villa, stilts },
  'halt-cn': { '': halt },
};
