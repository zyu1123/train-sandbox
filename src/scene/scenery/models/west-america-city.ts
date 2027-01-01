import { type Paint, paint } from '../../drawing/ink';
import { BRICK, IRON, LAMP, WATER, WHITE, ZINC, cornice, door, fireEscape, hung, hydrant, lawnChair, pigeon, roofTank, sign, trashCan } from '../kit/america';
import { P, awning, bush, sapling, washing } from '../kit/parts';
import { FOLK, figure } from '../kit/people';
import type { Drawing } from '../kit/sheet';
import { type Kinds, Site } from '../kit/site';
import { ROMAN } from '../kit/station';

/** The big city: the steps on which half of a street spends its evenings, and the towers that everybody else goes to look at. */

const TAR = paint('#8f877b', 'paper');
const FLAGS = paint('#a59c8a');

// ---------------------------------------------------------------------------
// Brownstones

interface House {
  at: number;
  coat: Paint;
  /** The rough stone of the lowest floor, and what stands out from the wall. */
  rough: Paint;
  trim: Paint;
  leaf: string;
}

const HOUSES: readonly House[] = [
  { at: -27.6, coat: paint('#8f6552'), rough: paint('#83594a', 'setts'), trim: paint('#6f4d3f'), leaf: '#3f5a4c' },
  { at: 0, coat: paint('#ab8063'), rough: paint('#9b7058', 'setts'), trim: paint('#85604b'), leaf: '#6b3f2e' },
  { at: 27.6, coat: paint('#a4563f', 'bricks'), rough: paint('#8d4a37', 'bricks'), trim: paint('#cdb896'), leaf: '#3a4d68' },
];
/** Half the width of a house, where its front stands, and how far up its floors and its roof are. */
const [WIDE, FRONT, PARLOUR, SECOND, THIRD, ROOF] = [13.8, 8, 11.2, 31, 47.4, 66.4];

/** An advertisement on a wall that nobody has painted over since the house next door was pulled down. */
const ghost = (): Drawing =>
  sign('soap-flakes', 17, 25, (pen) => {
    pen.ground('#6b6a68').frame(0.6, 16.4, 0.6, 24.4, 0.35, '#c9b392').disc(8.5, 14.6, 4.6, '#d9c28e').disc(10.4, 15.6, 4, '#6b6a68');
    pen.disc(6.2, 15.4, 0.4, '#6b6a68').line([[5.6, 13], [6.6, 12.4], [7.8, 12.6]], 0.3, '#6b6a68');
    for (const [x, y] of [[12, 17.6], [13.6, 14.4], [11.4, 13.4]]) pen.disc(x, y, 0.35, '#d9c28e');
    pen.text('BLUE MOON', 8.5, 21.8, 2.7, '#d9c8a4', { type: 'latin', max: 14.6 }).text('SOAP FLAKES', 8.5, 7.4, 2.2, '#d9c8a4', { type: 'latin', max: 14.6 }).text('make Mondays shorter', 8.5, 3.6, 1.7, '#d9c8a4', { type: 'script', max: 14.6 });
  }, 8);

/** Steps up to the door, between two walls with a railing on each. */
function stoop(b: Site, u: number, coat: Paint): void {
  const [half, out, steps] = [3.2, 11, 7];
  for (let i = 0; i < steps; i++) {
    const [v, w] = [PARLOUR - (i + 1) * 1.36, 1.6 + i * 1.3];
    b.rect(coat, u - half, u + half, i < steps - 1 ? v - 1.36 : 0.5, v, w + 1.3).facet(coat, [[u - half, v, w + 1.3], [u + half, v, w + 1.3], [u + half, v, w], [u - half, v, w]], false);
  }
  b.block(coat, u - half, u + half, 0.5, PARLOUR, 0.6, 1.6, false);
  for (const s of [-1, 1]) {
    const x = u + s * (half + 0.45);
    b.at(x, 0, 0, () => b.prism(coat, [[0, 0.5], [out, 0.5], [out, 3], [1.4, PARLOUR + 1.4], [0, PARLOUR + 1.4]], -0.45, 0.45, false), -Math.PI / 2);
    b.rod(IRON, [x, 7.4, out - 0.6], [x, PARLOUR + 5.8, 1.2], 0.26, { sides: 4 }).rod(IRON, [x, 3, out - 0.6], [x, 7.6, out - 0.6], 0.42, { sides: 6 }).rod(IRON, [x, 7.6, out - 0.6], [x, 8.8, out - 0.6], 0.7, { to: 0.1, sides: 6 });
    for (let i = 1; i < 5; i++) {
      const t = i / 5;
      b.rod(IRON, [x, 3 + t * (PARLOUR - 1.6), out - 0.6 - t * 9.2], [x, 7.4 + t * (PARLOUR - 1.6), out - 0.6 - t * 9.2], 0.13, { sides: 3, open: true });
    }
  }
}

/** One house of the row, from in front of the middle of its foot. */
function brownstone(b: Site, { rough, trim, leaf }: House, i: number): void {
  const doorAt = -7.6;
  b.rect(rough, -WIDE, WIDE, 0.5, PARLOUR - 0.8, 0.08).block(trim, -WIDE, WIDE, PARLOUR - 0.8, PARLOUR, 0, 0.6, false);
  for (const v of [SECOND - 0.7, THIRD - 0.7]) b.block(trim, -WIDE, WIDE, v, v + 0.7, 0, 0.45, false);
  // the kitchen, half below the street, behind bars
  for (const u of [1.8, 9]) {
    b.rect(trim, u - 2.8, u + 2.8, 3, 9.2, 0.14).rect(P.dim, u - 2.2, u + 2.2, 3.6, 8.6, 0.24);
    for (const x of [-1.5, -0.5, 0.5, 1.5]) b.rect(IRON, u + x - 0.13, u + x + 0.13, 3.3, 8.9, 0.38);
  }
  stoop(b, doorAt, trim);
  // the door under a heavy hood on two brackets
  door(b, doorAt, PARLOUR, paint(leaf), { wide: 4.8, high: 11.6, frame: trim });
  b.rect(P.glass, doorAt - 2.4, doorAt + 2.4, PARLOUR + 12.4, PARLOUR + 14, 0.3);
  for (const s of [-1, 1]) b.block(trim, doorAt + s * 3.9 - 0.6, doorAt + s * 3.9 + 0.6, PARLOUR, PARLOUR + 14.6, 0, 0.9, false).block(trim, doorAt + s * 3.9 - 0.5, doorAt + s * 3.9 + 0.5, PARLOUR + 11.4, PARLOUR + 14.6, 0.9, 2, false);
  b.block(trim, doorAt - 5.2, doorAt + 5.2, PARLOUR + 14.6, PARLOUR + 16, 0, 2.8, false);
  if (i % 2) b.prism(trim, [[doorAt - 4.8, PARLOUR + 16], [doorAt + 4.8, PARLOUR + 16], [doorAt, PARLOUR + 18.4]], 0, 2, false);
  else b.block(trim, doorAt - 4, doorAt + 4, PARLOUR + 16, PARLOUR + 17, 0, 1.8, false);
  const looks = [['lace', 'blind', undefined], ['blind', undefined, 'lace'], [undefined, 'lace', 'blind']] as const;
  const hood = (u: number, v: number, half: number): Site => b.block(trim, u - half, u + half, v, v + 1, 0, 1, false);
  for (const [k, u] of [1.4, 9.2].entries()) {
    hung(b, u, PARLOUR + 1.8, 4.4, 12, { frame: trim, plain: true, inside: looks[i][k] });
    hood(u, PARLOUR + 14.8, 3.4);
  }
  for (const [k, u] of [-8.6, 0, 8.6].entries()) {
    hung(b, u, SECOND + 2.4, 4, 9.4, { frame: trim, plain: true, inside: looks[(i + 1) % 3][k] });
    hood(u, SECOND + 12.8, 3.1);
    hung(b, u, THIRD + 2, 4, 8, { frame: trim, plain: true, inside: looks[(i + 2) % 3][k] });
  }
  cornice(b, trim, -WIDE + 0.9, WIDE - 0.9, 60.8, { high: 5.6, out: 2.8, brackets: 5 });
}

/** The back that nobody was meant to see: plain bricks and plain windows. */
function rearOf(b: Site, i: number): void {
  b.rect(paint(i === 1 ? '#a8705a' : '#9c6450', 'bricks'), -WIDE, WIDE, 0.5, ROOF, 0.05);
  for (const v of [3.4, PARLOUR + 3, SECOND + 2.4, THIRD + 2]) {
    for (const u of [-7, 6.4]) {
      if (v < 4 && u < 0) continue;
      const high = v < 4 ? 6 : 8.4;
      b.rect(P.ivory, u - 2.7, u + 2.7, v - 0.8, v + high + 0.7, 0.12).rect((i + v) % 2 > 1 ? P.dim : P.glass, u - 2, u + 2, v, v + high, 0.22).rect(P.ivory, u - 2, u + 2, v + high / 2 - 0.2, v + high / 2 + 0.2, 0.32);
    }
  }
  b.rect(P.ivory, -9.8, -4.2, 0.5, 13, 0.12).rect(paint('#5f7264'), -9.1, -4.9, 0.5, 12.3, 0.22).rect(P.glass, -8.4, -5.6, 7, 11.4, 0.32);
  b.block(P.iron, 11.8, 12.6, 0.5, ROOF, 0, 0.8, false);
}

/** What there is on the roofs, seen from above: chimneys, the way up, a tub of water, and somebody who has found a beach. */
function rooftops(b: Site): void {
  const back = -14;
  for (const { at } of HOUSES) {
    b.block(TAR, at - WIDE + 0.5, at + WIDE - 0.5, ROOF, ROOF + 0.3, back + 0.6, FRONT, false).block(BRICK, at - WIDE - 0.4, at - WIDE + 0.5, ROOF, ROOF + 2.6, back, FRONT + 0.4, false);
    b.block(BRICK, at + 6, at + 10.4, ROOF, ROOF + 7, back + 0.7, back + 3.2).block(P.concrete, at + 5.7, at + 10.7, ROOF + 7, ROOF + 7.7, back + 0.3, back + 3.5, false);
    for (const u of [7, 9.4]) b.rod(P.pot, [at + u, ROOF + 7.7, back + 1.9], [at + u, ROOF + 9.7, back + 1.9], 0.65, { to: 0.5, sides: 7 });
  }
  b.block(BRICK, 40.5, 41.4, ROOF, ROOF + 2.6, back, FRONT + 0.4, false);
  // the head of the stairs, on two of them
  for (const at of [-33, 20]) {
    b.at(at, ROOF, 0, () => {
      b.block(paint('#a59a85', 'boards'), -2.8, 2.8, 0, 9, -3.6, 3).prism(TAR, [[-3.4, 9], [3.4, 9], [3.4, 9.7], [-3.4, 9.7]], -4.2, 3.6);
      b.rect(paint('#5f7264'), -1.9, 1.9, 0.4, 8.2, 3.1).disc(P.steel, 1.3, 4, 0.3, 3.2, 6);
    });
  }
  roofTank(b, -3.6, ROOF + 0.3, -3.6);
  // a towel on the tar, and a chair in the sun
  b.at(-21.4, ROOF + 0.3, -1, () => {
    b.block(paint('#c9705a'), 2.6, 5.4, 0, 0.12, -3.4, 3.4, false).block(paint('#ead9b4'), 2.6, 5.4, 0.12, 0.2, -1, 1, false);
    lawnChair(b, 0, 0, 0, 0.3, '#5f9a96');
    figure(b, 0, 0.4, { top: '#d8a13c', bottom: '#d8a13c', hair: 'brown', skirt: true, hat: { kind: 'brim', colour: '#efe0ba' }, sits: true }, 0.3, 2.8);
  });
  // and a loft for somebody's pigeons
  b.at(33.6, ROOF + 0.3, -6, () => {
    b.block(paint('#8f9a86', 'ribs'), -4, 4, 1, 6.4, -2.4, 2.4).rect(P.dark, -3.2, 3.2, 1.8, 5.4, 2.46).block(P.timber, -4.4, 4.4, 6.4, 6.9, -2.9, 3.4, false);
    for (let u = -2.4; u < 3; u += 1.2) b.rect(ZINC, u - 0.1, u + 0.1, 1.8, 5.4, 2.6);
    for (const u of [-3.6, 3.6]) b.block(P.timber, u - 0.3, u + 0.3, 0, 1, -2, 2, false);
    for (const [u, to] of [[-2.6, 1], [0.4, -1], [2.8, 1]] as const) pigeon(b, u, 6.9, 0.6, to);
  });
}

/** Three houses of a long row, with steps to sit on. */
function brownstones(): Site {
  const b = new Site();
  const [X, Z] = [42, 23];
  b.facing(0).block(FLAGS, -X, X, 0, 0.5, -Z, Z, false).facing(Math.PI);
  for (const [i, house] of HOUSES.entries()) {
    b.block(house.coat, house.at - WIDE, house.at + WIDE, 0.5, ROOF, -14, FRONT);
    b.at(house.at, 0, FRONT, () => brownstone(b, house, i));
    b.at(house.at, 0, -14, () => rearOf(b, i), Math.PI);
  }
  // the end of the row, where the next house is gone
  for (const s of [-1, 1]) b.at(s * 3 * WIDE, 0, -3, () => b.rect(BRICK, -11, 11, 0.5, ROOF, 0.06), (s * Math.PI) / 2);
  b.at(-3 * WIDE, 0, -3, () => b.drawn(ghost(), 0.6, 26, 0.14), -Math.PI / 2);
  b.at(HOUSES[2].at, 0, FRONT, () => {
    fireEscape(b, -3.4, 12, [SECOND + 0.4, THIRD + 0.2], IRON, 4);
    for (const [u, v, colour] of [[10.4, SECOND + 0.4, '#c9604a'], [4.6, THIRD + 0.2, '#e0a848']] as const) b.rod(P.pot, [u, v, 3], [u, v + 1.2, 3], 0.6, { to: 0.8, sides: 7 }).ball(paint(colour, 'leaves'), u, v + 1.8, 3, 1.1, 0.9, 0.9, { round: 7, rows: 4 });
  });
  rooftops(b);

  // --- the pavement: a line at every slab, a tree in its square, and cans that wait for the morning
  for (let u = -38; u < 40; u += 9.5) b.block(TAR, u - 0.1, u + 0.1, 0.5, 0.56, 19.6, Z, false);
  b.block(TAR, -X, X, 0.5, 0.56, 19.3, 19.6, false).block(paint('#8d7355', 'ground'), 11.8, 16.2, 0.5, 0.64, 16.2, 19.8, false);
  sapling(b, 14, 0.5, 18, 30, 4.7, paint('#7c8d4e', 'leaves'));
  for (const [u, w] of [[-14.8, 10.4], [-17.6, 10.2]]) trashCan(b, u, 0.5, w);
  b.at(-10, 0.6, 21.2, () => b.drawn(sign('hopscotch', 12, 3, (pen) => {
    pen.ground('#a59c8a');
    for (let i = 0; i < 6; i++) pen.frame(0.2 + i * 1.9, 2 + i * 1.9, i % 2 ? 0.1 : 0.7, i % 2 ? 2.9 : 2.3, 0.14, '#efe6d0').text(`${i + 1}`, 1.1 + i * 1.9, 1.5, 1.1, '#efe6d0', { type: 'latin' });
  }, 9), 0, -1.5, 0), 0, Math.PI / 2);
  // on a hot day somebody always has the key of the hydrant
  hydrant(b, -31.4, 0.5, 20.6);
  const spray = paint('#c5d8d0', 'bare', 0.4);
  for (const [out, aside, top] of [[6.4, 1.4, 4], [7.4, 0.5, 4.8], [7.2, -0.5, 4.5], [6, -1.3, 3.8]]) {
    const at = (t: number): [number, number, number] => [-30.2 + out * t, 3 + (top - 3) * 4 * t * (1 - t) - 2.4 * t * t, 20.6 + aside * t];
    for (let i = 0; i < 4; i++) b.rod(spray, at(i / 4), at((i + 1) / 4), 0.16 + i * 0.05, { to: 0.21 + i * 0.05, sides: 4, open: true });
  }
  b.at(-23.4, 0.6, 20.8, () => b.disc(WATER, 0, 0, 1.9, 0, 12), 0, Math.PI / 2);
  figure(b, -25.6, 20.4, { top: '#d9a98a', bottom: '#c9503f', tall: 0.64, hair: 'brown', walks: true }, -0.9, 0.5);
  // and the steps are the best seats in the street
  figure(b, -9, FRONT + 6.4, { top: '#c9604a', bottom: '#50688a', tall: 0.62, hair: 'brown', sits: true }, 0.15, PARLOUR - 4 * 1.36 + 0.4);
  figure(b, -6.2, FRONT + 8.6, { ...FOLK.girl, top: '#e0b24a', bottom: '#e0b24a', sits: true }, -0.35, PARLOUR - 6 * 1.36 + 0.9);

  // --- the yards
  const fence = paint('#a08c70', 'ribs');
  b.facing(0);
  b.block(fence, -41.4, 41.4, 0.5, 6.6, 22, 22.6);
  for (const x of [-41.4, -13.8, 13.8, 40.8]) b.block(fence, x, x + 0.6, 0.5, 6.6, 14, 22, false);
  washing(b, -12, 12.4, 13, 18, 1, 0.5);
  b.block(paint('#8f9a5f', 'lawn'), -40.8, -13.8, 0.5, 0.7, 14.2, 22, false);
  sapling(b, -34, 0.6, 18, 26, 4.4, paint('#8a9450', 'leaves'));
  bush(b, 38, 2.6, 19.4, 1.9, 5);
  trashCan(b, 17, 0.5, 20);
  return b;
}

// ---------------------------------------------------------------------------
// The skyscraper

const STONE = paint('#d3c4a3');
const [PIER, METAL, COPPER, GILT, BRONZE] = [paint('#dccfb0'), paint('#8a7d69', 'bare', 0.5), paint('#7fa595'), paint('#cfa24a', 'bare'), paint('#6b5a44')];
const FLOOR = 11.6;

/** Flowers and rays, as they were pressed by the yard. One goes between every two piers under the edge of a roof. */
const frieze = (): Drawing =>
  sign('deco-frieze', 4, 4, (pen) => {
    pen.ground('#c2b08a');
    for (let i = 0; i < 7; i++) {
      const a = Math.PI * (0.08 + (0.84 * i) / 6);
      pen.line([[2, 0.2], [2 + 3.1 * Math.cos(a), 0.2 + 3.1 * Math.sin(a)]], 0.3, i % 2 ? '#8a7650' : '#ead9b2');
    }
    pen.disc(2, 0.2, 0.9, '#8a7650').disc(2, 0.2, 0.5, '#ead9b2');
  }, 12);

/** A pier that runs up past the edge of the roof: its front, its two sides, and its slanting top. */
function pier(b: Site, u: number, v0: number, v1: number, w: number, thick = 1.7, deep = 1.3): void {
  const h = thick / 2;
  b.rect(PIER, u - h, u + h, v0, v1, w + deep);
  for (const s of [-1, 1]) b.at(u + s * h, 0, w + deep / 2, () => b.rect(PIER, -deep / 2, deep / 2, v0, v1, 0), (s * Math.PI) / 2);
  b.facet(PIER, [[u - h, v1, w + deep], [u + h, v1, w + deep], [u + h, v1 + 0.8, w - 0.6], [u - h, v1 + 0.8, w - 0.6]], false);
}

/** One side of a part of the tower: windows from its foot to its top, with metal between them, behind a row of piers. */
function curtain(b: Site, half: number, v0: number, floors: number, bays: number, w: number, ends: readonly number[] = [-1, 1]): void {
  const [each, top] = [(2 * half) / bays, v0 + floors * FLOOR];
  b.rect(P.glass, -half, half, v0, top, w + 0.06);
  for (let i = 0; i <= floors; i++) {
    b.rect(METAL, -half, half, Math.max(v0 + i * FLOOR - 1.7, v0), Math.min(v0 + i * FLOOR + 2, top), w + 0.16);
    if (i < floors && bays > 1) b.rect(BRONZE, -half, half, v0 + i * FLOOR + 5.8, v0 + i * FLOOR + 6.2, w + 0.12);
  }
  for (let i = 0; i <= bays; i++) if (i && i < bays) pier(b, -half + i * each, v0, top + 5, w);
  for (const s of ends) pier(b, s * (half - 0.85), v0, top + 5, w);
  for (let i = 0; i < bays; i++) b.drawn(frieze(), -half + (i + 0.5) * each, top + 0.3, w + 0.1, each - 1.7, 3.7);
  // somebody has pulled down a blind here and there
  for (let i = 0; i < floors * bays; i++) {
    if (bays < 2 || (i * 7 + floors) % 9 > 1) continue;
    const [u, v] = [-half + ((i % bays) + 0.5) * each, v0 + Math.floor(i / bays) * FLOOR];
    b.rect(P.curtain, u - each / 2 + 0.8, u + each / 2 - 0.8, v + 6.2, v + 9.9, w + 0.14);
  }
}

/** A part of the tower, so wide and deep, with a step cut out of each of its corners. It returns where the next one stands. */
function tier(b: Site, wide: number, deep: number, step: number, v0: number, floors: number, bays: readonly [number, number]): number {
  const top = v0 + floors * FLOOR + 4.4;
  const [x, z] = [wide / 2, deep / 2];
  b.block(STONE, -x, x, v0, top, -z + step, z - step).block(STONE, -x + step, x - step, v0, top, -z, z);
  for (let i = 0; i < 4; i++) {
    const [half, out] = i % 2 ? [z - step, x] : [x - step, z];
    b.at(0, 0, 0, () => {
      curtain(b, half, v0, floors, bays[i % 2], out);
      for (const s of [-1, 1]) b.at(s * (half + step / 2), 0, 0, () => curtain(b, step / 2, v0, floors, 1, out - step, [s]));
    }, (i * Math.PI) / 2);
  }
  b.block(TAR, -x + 2, x - 2, top, top + 0.2, -z + step + 2, z - step - 2, false).block(TAR, -x + step + 2, x - step - 2, top, top + 0.2, -z + 2, -z + step + 2, false).block(TAR, -x + step + 2, x - step - 2, top, top + 0.2, z - step - 2, z - 2, false);
  return top;
}

/** One of those after whom the town is called. It looks down from a corner and sticks its ears out. */
function gargoyle(b: Site, u: number, v: number, w: number, turn: number): void {
  b.at(u, v, w, () => {
    b.prism(COPPER, [[-1.7, -4], [1.7, -4], [2.2, 0], [-2.2, 0]], -3, 1.6).ball(COPPER, 0, 0.8, 3, 2.1, 1.9, 2.2, { round: 8, rows: 5, casts: true });
    for (const s of [-1, 1]) {
      b.facet(COPPER, s > 0 ? [[1.6, 0.2, 2.6], [6, 2.6, 1.4], [1.4, 2, 2.6]] : [[-1.6, 0.2, 2.6], [-1.4, 2, 2.6], [-6, 2.6, 1.4]], false).facet(COPPER, s > 0 ? [[1.6, 0.2, 2.5], [1.4, 2, 2.5], [6, 2.6, 1.3]] : [[-1.6, 0.2, 2.5], [-6, 2.6, 1.3], [-1.4, 2, 2.5]], false);
      b.disc(GILT, s * 0.8, 1.35, 0.44, 5.06, 7).block(COPPER, s * 1.5 - 0.5, s * 1.5 + 0.5, -4.6, -1.4, 1.4, 2.4, false);
    }
    b.rod(COPPER, [0, 0.8, 4.8], [0, -0.4, 6.8], 0.62, { to: 0.12, sides: 5 }).rect(P.dark, -1, 1, -0.55, -0.25, 5.12);
  }, turn, 0);
}

/** The lowest floors: shops behind tall panes, and higher windows over them. */
function arcade(b: Site, u0: number, u1: number, count: number, w: number): void {
  const each = (u1 - u0) / count;
  for (let i = 0; i <= count; i++) pier(b, u0 + i * each, 0.6, 33, w, 2.4, 1.5);
  for (let i = 0; i < count; i++) {
    const u = u0 + (i + 0.5) * each;
    const h = each / 2 - 1.5;
    b.rect(BRONZE, u - h - 0.5, u + h + 0.5, 3, 29.6, w + 0.1).rect(P.glass, u - h, u + h, 3.8, 16, w + 0.2).rect(P.dim, u - h, u + h, 19, 28.8, w + 0.2).rect(BRONZE, u - 0.2, u + 0.2, 19, 28.8, w + 0.3).rect(BRONZE, u - h, u + h, 23.6, 24, w + 0.3);
  }
}

/** Where the lifts begin: bronze doors, a sun that rises over them, and steps of stone on both sides. */
function entrance(b: Site): void {
  const sun = sign('sunrise', 16, 11, (pen) => {
    pen.ground('#35524c');
    for (let i = 0; i < 13; i++) {
      const [a, c] = [(Math.PI * (i - 0.27)) / 12, (Math.PI * (i + 0.27)) / 12];
      pen.poly([[8 + 3.4 * Math.cos(a), 3.4 * Math.sin(a)], [8 + 12 * Math.cos(a), 12 * Math.sin(a)], [8 + 12 * Math.cos(c), 12 * Math.sin(c)], [8 + 3.4 * Math.cos(c), 3.4 * Math.sin(c)]], i % 2 ? '#b98a3a' : '#e0b75c');
    }
    pen.disc(8, 0, 3, '#e6c26a').ring(8, 0, 3, 0.3, '#8a6428').ring(8, 0, 6.6, 0.3, '#e6c26a');
  }, 9);
  b.rect(P.dark, -8, 8, 0.6, 28, 0.12).drawn(sun, 0, 16.6, 0.3);
  for (const u of [-5.3, 0, 5.3]) door(b, u, 0.8, BRONZE, { wide: 3.9, high: 13, glass: 'full', frame: GILT });
  for (const s of [-1, 1]) {
    for (let k = 0; k < 3; k++) b.block(PIER, s > 0 ? 8 + k * 1.7 : -9.7 - k * 1.7, s > 0 ? 9.7 + k * 1.7 : -8 - k * 1.7, 0.6, 37 - k * 3.4, 0, 3 - k * 0.8);
    b.block(GILT, s * 8.9 - 0.5, s * 8.9 + 0.5, 11, 12, 3, 4.4, false).rod(LAMP, [s * 8.9, 12, 3.9], [s * 8.9, 15.6, 3.9], 0.7, { to: 0.9, sides: 7 }).shine([s * 8.9, 13.8, 5.4], 30);
  }
  b.block(BRONZE, -9, 9, 15, 16.4, 0, 6).block(GILT, -9.1, 9.1, 15.4, 16, 5.8, 6.2, false).block(PIER, -8, 8, 28, 34.4, 0, 2.2);
  b.drawn(sign('goblin-tower', 15.4, 3.4, (pen) => pen.ground('#dccfb0').text(`${ROMAN} TOWER`, 7.7, 1.7, 2.1, '#6b4f28', { type: 'latin', max: 14.4, apart: 0.12 }), 13), 0, 29.6, 2.26);
}

/** The end of it all: steps of copper, a lantern, and a mast. */
function crown(b: Site, v: number): void {
  const steps: [number, number, number, Paint][] = [[25, 20, 11, STONE], [18, 14.4, 8, COPPER], [11.6, 9.6, 6, COPPER]];
  let at = v;
  for (const [wide, deep, high, coat] of steps) {
    b.block(coat, -wide / 2, wide / 2, at, at + high, -deep / 2, deep / 2).block(coat === STONE ? PIER : GILT, -wide / 2 - 0.5, wide / 2 + 0.5, at + high - 0.9, at + high + 0.1, -deep / 2 - 0.5, deep / 2 + 0.5, false);
    for (let i = 0; i < 4; i++) {
      const [half, out] = i % 2 ? [deep / 2, wide / 2] : [wide / 2, deep / 2];
      b.at(0, at, 0, () => {
        const r = Math.min(half - 1.6, high - 2.4);
        const fan = Array.from({ length: 9 }, (_, k): [number, number] => [r * Math.cos((k / 8) * Math.PI), 0.8 + r * Math.sin((k / 8) * Math.PI)]);
        b.shape(P.glass, fan, out + 0.08);
        for (const a of [0.25, 0.5, 0.75]) b.shape(GILT, [[-0.2 * Math.sin(a * Math.PI), 0.8 + 0.2 * Math.cos(a * Math.PI)], [0.2 * Math.sin(a * Math.PI), 0.8 - 0.2 * Math.cos(a * Math.PI)], [r * Math.cos(a * Math.PI) + 0.2 * Math.sin(a * Math.PI), 0.8 + r * Math.sin(a * Math.PI) - 0.2 * Math.cos(a * Math.PI)], [r * Math.cos(a * Math.PI) - 0.2 * Math.sin(a * Math.PI), 0.8 + r * Math.sin(a * Math.PI) + 0.2 * Math.cos(a * Math.PI)]], out + 0.16);
        if (wide > 12) for (const s of [-1, 1]) b.block(coat === STONE ? PIER : COPPER, s * (half - 0.9) - 0.7, s * (half - 0.9) + 0.7, 0, high + 1.6, out, out + 0.9, false);
      }, (i * Math.PI) / 2);
    }
    at += high;
  }
  b.rod(P.glass, [0, at, 0], [0, at + 8, 0], 3, { sides: 8, open: true }).rod(COPPER, [0, at + 8, 0], [0, at + 13, 0], 4.1, { to: 0.9, sides: 8, casts: true });
  for (let i = 0; i < 8; i++) b.at(0, 0, 0, () => b.rod(GILT, [0, at, 3.2], [0, at + 8, 3.2], 0.45, { sides: 4, open: true }), ((i + 0.5) / 8) * Math.PI * 2);
  b.rod(GILT, [0, at + 13, 0], [0, at + 22, 0], 0.9, { to: 0.5, sides: 7, casts: true }).ball(GILT, 0, at + 22.4, 0, 1.3, 1.3, 1.3, { round: 9, rows: 6 }).rod(P.steel, [0, at + 23, 0], [0, at + 43, 0], 0.45, { to: 0.2, sides: 5 }).ball(paint('#c0493a', 'bare'), 0, at + 43.4, 0, 0.7, 0.7, 0.7, { round: 7, rows: 5 });
}

/** The pride of the town: thirty floors that step back as they rise, so that some light is left for the street. */
function skyscraper(): Site {
  const b = new Site();
  const [X, Z, BACK] = [42, 37, -4];
  b.facing(0).block(P.pavement, -X, X, 0, 0.6, -Z, Z, false).facing(Math.PI);
  b.at(0, 0, BACK, () => {
    b.block(STONE, -38, 38, 0.6, 34, -31, 31).block(paint('#57504a'), -38.6, 38.6, 0.6, 3, -31.6, 31.6, false);
    b.at(0, 0, 31, () => {
      arcade(b, 14, 36.6, 2, 0);
      arcade(b, -36.6, -14, 2, 0);
      entrance(b);
      for (const [u, colours] of [[19.7, ['#b5483a', '#ead9b4']], [-19.7, ['#3f6f64', '#ead9b4']]] as [number, [string, string]][]) awning(b, colours, u - 4.6, u + 4.6, 17.6, 3.6, 2.6);
    });
    b.at(-38, 0, 0, () => arcade(b, -29.6, 29.6, 5, 0), -Math.PI / 2);
    b.at(38, 0, 0, () => arcade(b, -29.6, 29.6, 5, 0), Math.PI / 2);
    b.at(0, 0, -31, () => {
      arcade(b, -36.6, -12.6, 2, 0);
      arcade(b, 12.6, 36.6, 2, 0);
      b.rect(BRONZE, -9.6, 9.6, 0.6, 19.6, 0.1).rect(paint('#77705f', 'boards'), -8.8, 8.8, 0.6, 18.8, 0.2);
    }, Math.PI);
    const second = tier(b, 76, 62, 6, 34, 5, [11, 9]);
    const third = tier(b, 61, 49, 5, second, 5, [9, 7]);
    const fourth = tier(b, 47, 37, 4, third, 5, [7, 5]);
    const last = tier(b, 34, 27, 3, fourth, 3, [5, 4]);
    crown(b, last - 0.3);
    for (const s of [-1, 1]) for (const f of [-1, 1]) gargoyle(b, s * 21.4, fourth - 0.3, f * 16.4, Math.atan2(s * 1, f * 1));

    // --- somebody is washing eleven hundred windows
    b.at(8.7, second + 22, 24.5, () => {
      b.block(P.timber, -6, 6, 0, 0.6, 1.8, 4.4, false).block(IRON, -6, 6, 5, 5.3, 4.2, 4.4, false);
      for (const s of [-1, 1]) b.rod(IRON, [s * 5.8, 0.4, 3.1], [s * 5.8, third - second - 20, 3.1], 0.13, { sides: 3 }).block(IRON, s * 5.8 - 0.2, s * 5.8 + 0.2, third - second - 22, third - second - 21.4, -3, 3.5, false).block(IRON, s * 5.8 - 0.15, s * 5.8 + 0.15, 0.6, 5.2, 4.2, 4.4, false);
      figure(b, 1, 3.1, { top: '#5f7f96', bottom: '#5f7f96', hat: { kind: 'cap', colour: '#4b5560' } }, Math.PI, 0.6);
      b.rod(ZINC, [-3, 0.6, 3.1], [-3, 2.2, 3.1], 0.7, { to: 0.9, sides: 7 });
    });
    // --- and up here there are gardens that nobody in the street knows about
    for (const [u, w] of [[-34, 20.4], [-34, -20], [34, 20.4], [34, -20]]) b.block(P.pot, u - 2, u + 2, second + 0.2, second + 2, w - 2, w + 2, false).ball(P.hedge, u, second + 3.8, w, 2.2, 2.4, 2.2, { round: 8, rows: 5, rough: 0.1 });
    roofTank(b, 0, second + 0.2, -27.4, 2.1, 4);
  });
  // --- the street
  figure(b, -11, 32.4, { ...FOLK.clerk, hat: { kind: 'brim', colour: '#5b5249' } }, 1.2, 0.6);
  figure(b, 27, 31.4, { ...FOLK.mother, hat: { kind: 'brim', colour: '#8a5f3f' } }, -1.2, 0.6);
  hydrant(b, -36, 0.6, 34.6);
  b.at(-27, 0.6, 33, () => {
    b.block(ZINC, -3.4, 3.4, 2.6, 6.4, -1.8, 1.8).block(WHITE, -3.5, 3.5, 6.4, 6.8, -1.9, 1.9, false).rod(P.timber, [0, 6.6, 0], [0, 14, 0], 0.24, { sides: 4 });
    b.rod(paint('#c0503f'), [0, 12.4, 0], [0, 14.6, 0], 3.9, { to: 0.2, sides: 10, casts: true });
    b.drawn(sign('frankfurters', 6.4, 2.6, (pen) => pen.ground('#e6cf9a').text('HOT DOGS 10¢', 3.2, 1.3, 1.25, '#b5382b', { type: 'poster', max: 5.8 }), 14), 0, 3.1, 1.86);
    for (const s of [-1, 1]) b.rod(P.dark, [s * 2.2, 1.4, -1.9], [s * 2.2, 1.4, 1.9], 1.4, { sides: 9 });
  });
  return b;
}

export const AMERICAN_CITY: Kinds = {
  'brownstone-west': { '': brownstones },
  'skyscraper-west': { '': skyscraper },
};
