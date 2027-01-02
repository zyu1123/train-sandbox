import { type Paint, paint } from '../../drawing/ink';
import { P, bars, bush, gable, hip, hippedGable, sapling } from '../kit/parts';
import { stoneLantern } from '../kit/garden';
import type { SignPen } from '../kit/pen';
import { drawing } from '../kit/sheet';
import { type Kinds, type Floodlit, type Looks, Site, type Spot } from '../kit/site';
import { TOWN } from '../kit/town';

/** Shrines and temples. */

const VERMILION = paint('#bf4a2f');
const BLACK = paint('#403a35');
const STONE = paint('#b9ae98');
const PAVING = paint('#c4baa4', 'setts');
const GRAVEL = paint('#d3c8ab', 'ground');
const WOOD = paint('#7a5b42');
const DARK_WOOD = paint('#5f4632');
/** What is seen between the bars of a window: dark by day, and at night the light of the lamps in there. */
const WITHIN = paint('#c7a673', 'inner');
const PLASTER = paint('#ece3ce');
const TILES = paint('#6a7074', 'pantiles');
const COPPER = paint('#7fa08c', 'planks');
const GOLD = paint('#d3a53c', 'bare');

const board = (name: string, width: number, height: number, draw: (pen: SignPen) => void) => drawing(`sacred:${name}`, width, height, draw, 16);

/** A gate that is only two posts and two beams, and yet one bows before walking through it. Its middle is at u, its posts `half` to either side. */
function gateway(b: Site, u: number, w: number, half: number, high: number, coat: Paint, foot: Paint, thick: number, plaque?: string): void {
  b.at(u, 0, w, () => {
    for (const s of [-1, 1]) {
      b.rod(foot, [s * half * 1.06, 0, 0], [s * half * 1.055, high * 0.09, 0], thick * 1.5, { sides: 10, casts: true });
      b.rod(coat, [s * half * 1.055, high * 0.09, 0], [s * half * 0.93, high * 0.9, 0], thick * 1.12, { to: thick * 0.95, sides: 10, casts: true });
    }
    // the lower beam goes through the posts; the upper one bends up at its ends, with a black cap
    b.block(coat, -half * 1.22, half * 1.22, high * 0.66, high * 0.72, -thick * 0.62, thick * 0.62);
    const n = 10;
    for (let i = 0; i < n; i++) {
      const at = (k: number): readonly [number, number] => [(k / n - 0.5) * 2 * half * 1.42, high * (0.86 + 0.055 * Math.abs((k / n - 0.5) * 2) ** 2.4)];
      const [[x0, y0], [x1, y1]] = [at(i), at(i + 1)];
      b.prism(coat, [[x0, y0], [x1, y1], [x1, y1 + high * 0.062], [x0, y0 + high * 0.062]], -thick * 0.95, thick * 0.95).prism(BLACK, [[x0, y0 + high * 0.062], [x1, y1 + high * 0.062], [x1, y1 + high * 0.095], [x0, y0 + high * 0.095]], -thick * 1.3, thick * 1.3);
    }
    b.block(coat, -thick * 0.55, thick * 0.55, high * 0.72, high * 0.87, -thick * 0.5, thick * 0.5, false);
    if (!plaque) return;
    for (const turn of [0, Math.PI]) {
      b.at(0, 0, 0, () => b.board(board(`plaque:${plaque}`, 3.4, 5, (pen) => pen.ground('#4a5f63').frame(0.15, 3.25, 0.15, 4.85, 0.3, '#d3a53c').down(plaque, 1.7, 4.5, 1.8, '#e9d08a', { type: 'clerk', max: 4 })), GOLD, 0, high * 0.705, thick * 0.62, 0.4), turn);
    }
  });
}

function torii(coat: Paint, foot: Paint): Site {
  const b = new Site();
  b.facing(Math.PI);
  gateway(b, 0, 0, 20, 49, coat, foot, 1.9, `${TOWN}宮`);
  return b.floodlit([{ half: [29, 2], from: 0, to: 54 }]);
}

const TORII: Looks = { red: () => torii(VERMILION, BLACK), stone: () => torii(STONE, STONE) };

/** A fox of stone in a red bib, looking to the right or to the left. */
function fox(b: Site, u: number, w: number, to: number): void {
  b.block(STONE, u - 1.9, u + 1.9, 0.4, 5, w - 1.9, w + 1.9).block(STONE, u - 2.3, u + 2.3, 5, 5.8, w - 2.3, w + 2.3, false);
  b.at(u, 5.8, w, () => {
    const coat = paint('#e0d8c4');
    b.prism(coat, [[-1.7, 0], [1.5, 0], [1.3, 2.6], [0.4, 4.4], [-0.6, 3.6], [-1.7, 1.4]], -0.9, 0.9, false).ball(coat, 0.7, 5, 0, 1.1, 1, 0.9, { round: 8, rows: 5 });
    b.prism(coat, [[1.4, 4.4], [2.7, 4.6], [1.4, 5.4]], -0.4, 0.4, false).prism(coat, [[-1.5, 0.4], [-2.4, 1.6], [-2.6, 4.2], [-1.7, 2.4]], -0.45, 0.45, false);
    for (const z of [-0.5, 0.5]) b.prism(coat, [[0.1, 5.7], [0.9, 5.7], [0.4, 7.1]], z - 0.25, z + 0.25, false);
    b.block(paint('#bf4a2f'), 0.4, 1.7, 2.5, 4, -1, 1, false);
  }, to);
}

/** A hall for a god, a rope to ring the bell with, a box for coins, and a pair of foxes. */
function shrine(): Site {
  const b = new Site();
  const [X, Z] = [36, 33];
  b.facing(0).block(GRAVEL, -X, X, 0, 0.4, -Z, Z, false).block(PAVING, -5, 5, 0.4, 0.8, -Z, 4, false);
  b.facing(Math.PI);
  gateway(b, 0, 27.6, 10, 27, VERMILION, BLACK, 1.15, '稲荷');
  // the hall, on a foot of stone
  const [HX, FRONT, BACK, FLOOR, EAVE] = [16, 2, 24, 6, 24];
  b.facing(0).block(STONE, -HX - 4, HX + 4, 0.4, 3, FRONT - 3, BACK + 3).block(WOOD, -HX - 2.4, HX + 2.4, FLOOR - 1.2, FLOOR, FRONT - 2.4, BACK + 1.4, false);
  for (const x of [-HX - 1.6, HX + 1.6]) for (const z of [FRONT - 1.6, BACK + 0.6]) b.block(WOOD, x - 0.6, x + 0.6, 3, FLOOR, z - 0.6, z + 0.6, false);
  b.block(PLASTER, -HX, HX, FLOOR, EAVE, FRONT + 4, BACK);
  for (const x of [-HX, -HX / 3, HX / 3, HX]) for (const z of [FRONT, BACK]) b.block(VERMILION, x - 0.9, x + 0.9, FLOOR, EAVE + 1, z - 0.9, z + 0.9);
  b.block(VERMILION, -HX - 1, HX + 1, EAVE - 2, EAVE - 0.4, FRONT - 0.7, FRONT + 0.7).block(VERMILION, -HX - 1, HX + 1, EAVE - 2, EAVE - 0.4, BACK - 0.7, BACK + 0.7, false);
  b.at(0, 0, (FRONT + BACK) / 2, () => {
    // a steep roof with crossed boards at its ends and short logs along its ridge
    gable(b, COPPER, { width: 2 * HX, depth: BACK - FRONT, eave: EAVE, rise: 16, over: 5, thick: 2, wall: PLASTER, verge: WOOD, ridge: WOOD });
    const top = EAVE + 18;
    b.block(WOOD, -HX - 4, HX + 4, top, top + 1.8, -1.3, 1.3);
    for (const x of [-12, -6, 0, 6, 12]) b.rod(DARK_WOOD, [x, top + 2.6, -3.4], [x, top + 2.6, 3.4], 1, { sides: 8 }).rod(GOLD, [x, top + 2.6, -3.7], [x, top + 2.6, 3.7], 0.8, { sides: 8 });
    for (const x of [-HX - 3.4, HX + 3.4]) for (const s of [-1, 1]) b.rod(DARK_WOOD, [x, top - 4, -s * 5], [x, top + 10.4, s * 5], 0.75, { sides: 4 });
  });
  b.facing(Math.PI, 0, 0, FRONT + 4);
  b.rect(DARK_WOOD, -5.6, 5.6, FLOOR, EAVE - 4, 0.1);
  for (const u of [-2.8, 2.8]) b.rect(paint('#8f6d4c', 'ribs'), u - 2.5, u + 2.5, FLOOR + 0.4, EAVE - 4.6, 0.2);
  for (const u of [-10.6, 10.6]) {
    b.rect(WITHIN, u - 3.6, u + 3.6, FLOOR + 4, EAVE - 5, 0.1);
    bars(b, VERMILION, u - 3.2, u + 3.2, FLOOR + 4.4, EAVE - 5.4, 0.2, 7, 0.35);
  }
  // a twisted rope with paper lightning hangs across the front
  b.facing(Math.PI, 0, 0, FRONT - 1);
  const rope = paint('#d9c48e', 'needles');
  for (let i = 0; i < 8; i++) {
    const at = (k: number): Spot => [-9.6 + k * 2.4, EAVE - 3 - 2.4 * (1 - ((k - 4) / 4) ** 2), 0];
    b.rod(rope, at(i), at(i + 1), 0.5 + 0.5 * (1 - Math.abs(i - 3.5) / 4), { sides: 7 });
    if (i % 2) b.shape(P.white, [[at(i)[0] - 0.7, EAVE - 9.6], [at(i)[0] + 0.5, EAVE - 9.6], [at(i)[0] + 0.9, EAVE - 5], [at(i)[0] - 0.5, EAVE - 5]], 0.4);
  }
  b.rod(paint('#c4483a'), [0, EAVE - 6, 0.6], [0, FLOOR + 5, 1.4], 0.42, { sides: 6 }).ball(GOLD, 0, EAVE - 5.4, 0.6, 1.2);
  b.at(0, 0, 0, () => {
    b.block(WOOD, -4.4, 4.4, 3, 7.6, 1.4, 5, false);
    for (let i = 0; i < 6; i++) b.block(DARK_WOOD, -4 + i * 1.45, -3.3 + i * 1.45, 7.6, 8, 1.4, 5, false);
    b.drawn(board('offering', 6, 2.6, (pen) => pen.ground('#7a5b42').text('奉納', 3, 1.3, 1.9, '#efe0b8', { type: 'clerk', apart: 0.3 })), 0, 4, 5.1);
  });
  for (const v of [0.4, 1.3, 2.2]) b.block(STONE, -8, 8, v, v + 0.9, 2, 9 - v * 1.6, false);
  b.facing(Math.PI);
  fox(b, -10, 13.4, 0);
  fox(b, 10, 13.4, Math.PI);
  stoneLantern(b, -15, 20);
  stoneLantern(b, 15, 20);
  // the old tree has a rope round it as well
  b.rod(paint('#7f6a55', 'ribs'), [-25, 0.4, -15], [-25, 27, -15], 3, { to: 2, sides: 9, casts: true });
  for (const [u, v, w, r] of [[-25.4, 34, -15, 10], [-20, 28, -12, 7], [-28.4, 28, -20, 7], [-24, 42, -16, 7]]) b.ball(paint('#5f7040', 'leaves'), u, v, w, r, r * 0.85, r, { round: 11, rows: 7, casts: true, rough: 0.1 });
  b.rod(rope, [-25, 9.4, -15], [-25, 10.8, -15], 3.5, { sides: 10 });
  for (const a of [-0.6, 0.3, 1.2]) b.at(-25 + 3.6 * Math.sin(a), 6, -15 + 3.6 * Math.cos(a), () => b.rect(P.white, -0.5, 0.5, 0, 3.6, 0), a);
  // prayers on little boards, and a fence of red
  b.block(WOOD, 23.2, 24.2, 0.4, 10, 4.4, 5.4, false).block(WOOD, 32.4, 33.4, 0.4, 10, 4.4, 5.4, false).block(TILES, 22.4, 34.2, 10, 11, 3, 6.8, false);
  for (const v of [3, 5.3, 7.7]) b.block(WOOD, 24, 32.6, v, v + 0.5, 4.7, 5.1, false);
  for (let i = 0; i < 12; i++) b.shape(paint(['#dcc08a', '#e4cd9c', '#d2b47c'][i % 3]), ([[-0.65, 0], [0.65, 0], [0.65, 0.9], [0, 1.4], [-0.65, 0.9]] as const).map(([x, y]) => [24.95 + (i % 6) * 1.34 + x, 4.2 + Math.floor(i / 6) * 2.4 + y] as const), 5.2);
  for (const s of [-1, 1]) {
    for (let i = 0; i < 5; i++) b.block(VERMILION, s * (17 + i * 4) - 0.4, s * (17 + i * 4) + 0.4, 0.4, 5.6, 30.6, 31.4, false);
    for (const v of [2.2, 4.4]) b.block(VERMILION, Math.min(s * 15, s * 35), Math.max(s * 15, s * 35), v, v + 0.6, 30.8, 31.2, false);
  }
  bush(b, 29, 0.4, 21, 2.6);
  sapling(b, 28, 0.4, -20, 14, 6);
  return b.floodlit([{ z: 13, half: [HX, 11], from: FLOOR, to: EAVE + 4, lamps: { before: 3.4, on: 3 } }, { z: -27.6, half: [15, 1], from: 0, to: 30 }]);
}

/** A wall between posts, with doors or with windows of thin bars. */
function bay(b: Site, u: number, wide: number, v0: number, v1: number, kind: 'door' | 'window' | 'wall'): void {
  const h = wide / 2 - 0.8;
  if (kind === 'wall') return void b.rect(PLASTER, u - h, u + h, v0, v1, 0.08);
  b.rect(kind === 'window' ? WITHIN : DARK_WOOD, u - h, u + h, v0, v1, 0.08);
  if (kind === 'window') {
    b.rect(PLASTER, u - h, u + h, v0, v0 + (v1 - v0) * 0.32, 0.12);
    bars(b, paint('#6f8568'), u - h + 0.5, u + h - 0.5, v0 + (v1 - v0) * 0.36, v1 - 0.6, 0.2, Math.round(h * 1.6), 0.4);
    return;
  }
  for (const s of [-1, 1]) {
    b.rect(paint('#8a6748', 'boards'), Math.min(u + s * 0.15, u + s * (h - 0.3)), Math.max(u + s * 0.15, u + s * (h - 0.3)), v0 + 0.3, v1 - 0.4, 0.16);
    bars(b, DARK_WOOD, Math.min(u + s * 0.6, u + s * (h - 0.6)), Math.max(u + s * 0.6, u + s * (h - 0.6)), v0 + (v1 - v0) * 0.45, v1 - 0.8, 0.26, 4, 0.25);
  }
}

/** A great hall under a great roof, a tower for the bell, and incense in front. */
function temple(): Site {
  const b = new Site();
  const [X, Z] = [50, 42];
  b.facing(0).block(GRAVEL, -X, X, 0, 0.4, -Z, Z, false).block(PAVING, -6, 6, 0.4, 0.8, -Z, -10, false);
  // the hall
  const [HX, FRONT, BACK, FLOOR, EAVE] = [30, -6, 32, 9, 35];
  const UNDER = 25; // the eaves, seen from below
  const middle = (FRONT + BACK) / 2;
  b.block(STONE, -HX - 6, HX + 6, 0.4, 5, FRONT - 6, BACK + 6).block(WOOD, -HX - 4, HX + 4, FLOOR - 1.4, FLOOR, FRONT - 4, BACK + 4, false).block(WOOD, -HX, HX, FLOOR, EAVE + 2, FRONT, BACK);
  for (const [turn, x, z, half, bays] of [[Math.PI, 0, FRONT, HX, 5], [0, 0, BACK, HX, 5], [Math.PI / 2, HX, middle, 19, 3], [-Math.PI / 2, -HX, middle, 19, 3]] as const) {
    b.facing(turn, x, 0, z);
    const wide = (2 * half) / bays;
    for (let i = 0; i <= bays; i++) b.rod(DARK_WOOD, [-half + i * wide, FLOOR, 0], [-half + i * wide, UNDER, 0], 1, { sides: 8 });
    for (let i = 0; i < bays; i++) bay(b, -half + (i + 0.5) * wide, wide, FLOOR + 0.8, UNDER - 3.6, turn === 0 ? 'wall' : bays === 5 ? (i > 0 && i < 4 ? 'door' : 'window') : i === 1 ? 'door' : 'wall');
    b.rect(PLASTER, -half, half, UNDER - 3.2, UNDER, 0.12);
    // brackets under the eaves, one over every post and one between them
    for (let i = 0; i <= bays * 2; i++) {
      const u = -half + (i * wide) / 2;
      b.block(WOOD, u - 0.8, u + 0.8, UNDER - 3, UNDER - 1.6, 0, 1.8, false).block(WOOD, u - 1.8, u + 1.8, UNDER - 1.6, UNDER, 0.2, 3.4, false);
    }
    // a railing round the veranda, open where the steps come up
    b.block(WOOD, -half - 4, turn === Math.PI ? -9 : half + 4, FLOOR + 4, FLOOR + 4.6, 3, 3.6, false);
    if (turn === Math.PI) b.block(WOOD, 9, half + 4, FLOOR + 4, FLOOR + 4.6, 3, 3.6, false);
    for (let u = -half - 3.6; u <= half + 4; u += 4) if (turn !== Math.PI || Math.abs(u) > 8.6) b.block(WOOD, u - 0.35, u + 0.35, FLOOR, FLOOR + 5.2, 3, 3.6, false);
  }
  b.facing(0);
  hippedGable(b, TILES, { width: 2 * HX, depth: BACK - FRONT, eave: EAVE, rise: 23, over: 8, thick: 2, z: middle, wall: PLASTER, verge: DARK_WOOD, ridge: paint('#5b6165') }, 44);
  // the porch over the steps
  b.facing(Math.PI, 0, 0, FRONT);
  for (const u of [-8.6, 8.6]) b.block(WOOD, u - 0.9, u + 0.9, 0.8, 26, 12, 13.8).block(STONE, u - 1.6, u + 1.6, 0.4, 1.4, 11.3, 14.5, false);
  b.block(WOOD, -10.6, 10.6, 24, 26, 12.2, 13.6, false);
  b.facet(TILES, [[-13, 25.4, 17], [13, 25.4, 17], [13, 31.4, 7], [-13, 31.4, 7]]).facet(DARK_WOOD, [[-13, 24.2, 17], [13, 24.2, 17], [13, 25.4, 17], [-13, 25.4, 17]]).facet(DARK_WOOD, [[13, 24.2, 17], [-13, 24.2, 17], [-13, 30, 7], [13, 30, 7]]);
  for (let i = 0; i < 6; i++) b.block(WOOD, -7.4, 7.4, 0.8 + i * 1.36, 0.8 + (i + 1) * 1.36, 3, 13 - i * 1.7, false);
  b.board(board('temple', 11, 3.4, (pen) => pen.ground('#4a5f63').frame(0.18, 10.82, 0.18, 3.22, 0.34, '#d3a53c').text(`${TOWN}寺`, 5.5, 1.7, 2.3, '#e9d08a', { type: 'clerk', apart: 0.2, max: 9.6 })), GOLD, 0, 22.2, 14, 0.5);
  // incense in a great bowl under a roof of its own
  b.facing(Math.PI);
  b.rod(paint('#6f6a5c'), [0, 0.8, 30], [0, 2, 30], 1.6, { sides: 8 }).rod(paint('#7f7a68'), [0, 2, 30], [0, 5.4, 30], 1.8, { to: 3, sides: 12 }).rod(paint('#d9cfba', 'bare'), [0, 5.4, 30], [0, 5.6, 30], 2.6, { sides: 12 });
  for (const k of [-1.2, 0, 0.9]) b.rod(paint('#8d5a43'), [k, 5.4, 30 + k * 0.4], [k, 8, 30 + k * 0.4], 0.16, { sides: 4 });
  // the bell hangs in a tower that is open all round
  b.facing(0);
  b.block(STONE, 27, 45, 0.4, 5.4, -38, -20);
  for (const x of [29.4, 42.6]) for (const z of [-35.6, -22.4]) b.rod(WOOD, [x, 5.4, z], [36 + (x - 36) * 0.86, 24, -29 + (z + 29) * 0.86], 0.9, { sides: 8, casts: true });
  b.block(WOOD, 29, 43, 22.4, 24, -36, -22, false);
  b.at(36, 0, -29, () => hippedGable(b, TILES, { width: 13, depth: 13, eave: 24, rise: 9, over: 4.4, thick: 1.4, wall: PLASTER, verge: DARK_WOOD }, 8));
  b.rod(paint('#6b7a68'), [36, 9.4, -29], [36, 17.4, -29], 3.1, { to: 2.7, sides: 14, casts: true }).ball(paint('#6b7a68'), 36, 17.4, -29, 2.7, 1.4, 2.7, { round: 14, rows: 4 }).rod(P.iron, [36, 18.6, -29], [36, 22.4, -29], 0.3, { sides: 5 });
  // and the log it is struck with, on two ropes
  b.rod(WOOD, [41.4, 12, -29], [47, 12.4, -29], 0.7, { sides: 7 });
  for (const x of [42.6, 45.6]) b.rod(P.dark, [x, 12, -29], [x, 18, -29], 0.15, { sides: 4 });
  b.facing(Math.PI);
  stoneLantern(b, -14, 22);
  stoneLantern(b, 14, 22);
  bush(b, -42, 0.4, 34, 3);
  bush(b, -36, 0.4, 37, 2.2);
  sapling(b, 40, 0.4, 30, 17, 7.4, paint('#b3502f', 'leaves'));
  sapling(b, 30, 0.4, 36, 12, 5, paint('#c06a34', 'leaves'));
  return b.floodlit([{ z: middle, half: [HX, 19], from: FLOOR, to: UNDER + 6, lamps: { before: 5, on: 5 } }, { x: 36, z: -29, half: [7, 7], from: 5, to: 24 }]);
}

/** Five roofs one above the other round a single great post. */
function pagoda(): Site {
  const b = new Site();
  b.facing(0).block(GRAVEL, -28, 28, 0, 0.4, -28, 28, false).block(STONE, -21, 21, 0.4, 5, -21, 21).block(STONE, -19, 19, 5, 6, -19, 19, false);
  const storeys: Floodlit[] = [];
  let v = 6;
  for (let floor = 0; floor < 5; floor++) {
    const half = 13.4 - floor * 1.25;
    const high = floor ? 14.5 : 21;
    const [rise, over] = [floor === 4 ? 12 : 7, 8.4 - floor * 0.35];
    const under = high - (over * rise) / half; // the eaves, seen from below
    b.facing(0).block(PLASTER, -half, half, v, v + high + 1.4, -half, half);
    storeys.push({ half: [half, half], from: v, to: v + high, lamps: floor ? { before: 1.6, on: v + 0.6 } : { before: 3.6, on: 6 } });
    if (floor) b.block(VERMILION, -half - 2.4, half + 2.4, v - 0.2, v + 0.6, -half - 2.4, half + 2.4, false);
    for (let side = 0; side < 4; side++) {
      b.facing((side * Math.PI) / 2, [0, half, 0, -half][side], v, [half, 0, -half, 0][side]);
      const wide = (2 * half) / 3;
      for (let i = 0; i <= 3; i++) b.rod(VERMILION, [-half + i * wide, 0, 0], [-half + i * wide, high, 0], 0.85, { sides: 7 });
      for (const e of [0.6, under - 3.4]) b.block(VERMILION, -half, half, e, e + 0.8, 0, 0.5, false);
      for (const i of [0, 1, 2]) {
        const u = -half + (i + 0.5) * wide;
        if (i === 1) b.rect(DARK_WOOD, u - wide / 2 + 1, u + wide / 2 - 1, 1.6, under - 3.4, 0.15).rect(paint('#a5532f', 'ribs'), u - wide / 2 + 1.5, u - 0.2, 1.8, under - 3.8, 0.25).rect(paint('#a5532f', 'ribs'), u + 0.2, u + wide / 2 - 1.5, 1.8, under - 3.8, 0.25);
        // the upper half of each leaf is a lattice
        if (i === 1) for (const s of [-1, 1]) {
          const [a, c] = [0.5, wide / 2 - 1.9].map((x) => u + s * x).sort((p, q) => p - q);
          const [low, high] = [1.8 + (under - 5.6) * 0.5, under - 4.2];
          b.rect(WITHIN, a, c, low, high, 0.3);
          bars(b, DARK_WOOD, a, c, low, high, 0.36, 3, 0.25);
        }
        else {
          b.rect(DARK_WOOD, u - 2.3, u + 2.3, under * 0.3, under - 3.7, 0.15).rect(WITHIN, u - 2, u + 2, under * 0.3 + 0.3, under - 4, 0.2);
          bars(b, paint('#6f8568'), u - 2, u + 2, under * 0.3 + 0.3, under - 4, 0.25, 5, 0.28);
        }
      }
      for (let i = 0; i <= 6; i++) {
        const u = -half + (i * wide) / 2;
        b.block(VERMILION, u - 0.6, u + 0.6, under - 2.6, under - 1.3, 0, 1.8, false).block(VERMILION, u - 1.4, u + 1.4, under - 1.3, under, 0.2, 3.4, false);
      }
      if (floor) {
        // a railing goes round every floor but the first
        b.block(VERMILION, -half - 2.2, half + 2.2, 3.2, 3.7, 1.9, 2.3, false);
        for (let i = 0; i <= 6; i++) b.block(VERMILION, -half - 2 + (i * (2 * half + 4)) / 6 - 0.25, -half - 2 + (i * (2 * half + 4)) / 6 + 0.25, 0.4, 3.4, 1.95, 2.25, false);
      }
    }
    b.facing(0);
    hip(b, TILES, { width: 2 * half, depth: 2 * half, eave: v + high, rise, over, thick: 1.4, verge: DARK_WOOD, ridge: paint('#5b6165') }, 0);
    v += high + 6;
  }
  // the spire: a bowl, nine rings, and a flame
  const base = v + 6;
  b.block(paint('#7f8a72'), -2.4, 2.4, base, base + 2.4, -2.4, 2.4).ball(paint('#7f8a72'), 0, base + 2.4, 0, 2.2, 1.8, 2.2).rod(P.iron, [0, base + 3, 0], [0, base + 36, 0], 0.55, { sides: 6 });
  for (let i = 0; i < 9; i++) b.rod(paint('#7f8a72'), [0, base + 7 + i * 2.4, 0], [0, base + 7.8 + i * 2.4, 0], 2.7 - i * 0.12, { sides: 12 });
  b.ball(GOLD, 0, base + 33, 0, 1.4).ball(GOLD, 0, base + 36.4, 0, 1, 1.5, 1);
  b.facing(Math.PI);
  for (let i = 0; i < 4; i++) b.block(STONE, -5, 5, 0.4 + i * 1.35, 0.4 + (i + 1) * 1.35, 18, 27 - i * 2, false);
  for (const [u, w] of [[-24, 24], [24, 24], [-24, -24], [24, -24]]) bush(b, u, 0.4, w, 2.4);
  return b.floodlit(storeys);
}

export const SACRED: Kinds = {
  shrine: { '': shrine },
  torii: TORII,
  temple: { '': temple },
  'five-storey-pagoda': { '': pagoda },
};

