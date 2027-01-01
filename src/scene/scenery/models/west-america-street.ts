import { type Paint, paint } from '../../drawing/ink';
import { BRASS, BRICK, IRON, LAMP, NEON_RED, REDDISH, SHINGLES, WHITE, ZINC, barrel, bay, cat, cornice, door, fireEscape, hung, hydrant, ladder, newspaper, pigeon, roofTank, sign, trashCan } from '../kit/america';
import { P, awning, bars, bush, gable, parapet, washing } from '../kit/parts';
import { type Figure, FOLK, figure } from '../kit/people';
import type { SignPen } from '../kit/pen';
import { INKS } from '../kit/shell';
import type { Drawing } from '../kit/sheet';
import { type Looks, Site } from '../kit/site';
import { ROMAN } from '../kit/station';

/** The street that every small town in America has only one of: rows of three shops, with somebody living over most of them. */

const { cream, gold, brown, navy } = INKS;

/** The line of the fronts, how deep the houses are, and how high one steps up from the street. */
const [FRONT, DEEP, KERB] = [-14, 29, 1.2];
/** What lies in a show window, before glass that looks the same. */
const shown = (name: string, draw: (pen: SignPen) => void): Drawing => sign(`window:${name}`, 9.6, 4.6, (pen) => draw(pen.ground('#7f9297')));

const tools = (): Drawing =>
  shown('tools', (pen) => {
    pen.fill(0, 9.6, 0, 0.5, '#8a6340');
    for (const [x, y] of [[0.4, 0.5], [1.5, 0.5], [2.6, 0.5], [0.95, 1.6], [2.05, 1.6], [1.5, 2.7]]) pen.fill(x, x + 0.95, y, y + 1, ['#c5372a', '#e6b23f', '#2c7440'][Math.round(x * 10) % 3]).fill(x, x + 0.95, y + 0.35, y + 0.65, cream);
    pen.poly([[4.2, 0.9], [7, 0.6], [7, 1.7], [4.2, 1.3]], '#c9ccc6').round(6.8, 8, 0.6, 2, 0.3, '#8a5a35');
    pen.line([[4.6, 2.4], [6.8, 3.6]], 0.3, '#8a5a35').fill(6.4, 7.6, 3.2, 3.9, '#4a4641').disc(8.8, 2.9, 0.55, '#e6b23f').fill(8.5, 9.1, 2, 2.5, '#4a4641').fill(8.5, 9.1, 3.3, 3.6, '#4a4641');
  });
const remedies = (): Drawing =>
  shown('remedies', (pen) => {
    pen.fill(0, 9.6, 0, 0.5, '#a5683c');
    for (const [x, colour] of [[1.6, '#c5372a'], [8, '#2c8a5c']] as const) pen.disc(x, 1.7, 1.15, colour).fill(x - 0.25, x + 0.25, 2.6, 3.7, colour).disc(x, 3.9, 0.32, gold).disc(x - 0.4, 2.1, 0.25, '#f6ecd2');
    for (let i = 0; i < 4; i++) pen.fill(3.4 + i * 0.85, 4.05 + i * 0.85, 0.5, 1.7 + (i % 2) * 0.6, [cream, '#d9a441', '#7fa0b4', cream][i]);
    pen.text('SODA 5¢', 4.9, 3.5, 1.1, cream, { type: 'poster', max: 3.8 });
  });

interface Front {
  /** Painted wood round the glass, and what the panels below it are picked out in. */
  wood: Paint;
  picked: Paint;
  /** What lies in the windows. */
  goods?: Drawing;
  /** Where the door is. */
  at?: number;
  /** How far back the house goes. */
  deep?: number;
}

/** The ground floor of a shop from wall to wall: show windows over low panels, small lights above, and the door between them, set back from the street. */
function storefront(b: Site, wall: Paint, half: number, { wood, picked, goods, at = 0, deep = DEEP }: Front): void {
  const [into, head] = [3.2, 17.6];
  b.block(wall, -half, half, KERB, head, -deep, -into);
  for (const s of [-1, 1]) {
    b.block(wall, s * (half - 0.9) - 0.9, s * (half - 0.9) + 0.9, KERB, head, -into, 0);
    const [a, c] = s < 0 ? [1.8 - half, at - 3.6] : [at + 3.6, half - 1.8];
    b.block(wood, a, c, KERB, head, -into, 0).rect(P.glass, a + 0.5, c - 0.5, 5, 13.8, 0.1).rect(P.dim, a + 0.5, c - 0.5, 14.5, 17, 0.1);
    for (let u = a + 0.5; u < c - 3; u += (c - a - 1) / 4) if (u > a + 1) b.rect(wood, u - 0.12, u + 0.12, 14.5, 17, 0.2);
    b.rect(picked, a + 0.8, (a + c) / 2 - 0.4, 2, 4.2, 0.1).rect(picked, (a + c) / 2 + 0.4, c - 0.8, 2, 4.2, 0.1);
    if (goods) b.drawn(goods, (a + c) / 2, 5, 0.2, Math.min(9.6, c - a - 1.6), 4.6);
    b.at(s < 0 ? c : a, 0, -into / 2, () => b.rect(P.glass, -1.2, 1.2, 5, 13.8, 0.1), (-s * Math.PI) / 2);
  }
  b.at(at, KERB, -into, () => {
    door(b, 0, 0, wood, { frame: picked, glass: 'full', wide: 5.6, high: 12.4 });
    b.rect(P.dim, -2.8, 2.8, 13.3, 15.8, 0.1);
  });
}

/** Nails, paint and ploughshares, under a cornice from the catalogue of a foundry. */
function hardware(b: Site, half: number): void {
  const [green, dark, stone, top] = [paint('#55796a'), paint('#3d5a4c'), paint('#cbbd9f'), 47];
  storefront(b, BRICK, half, { wood: green, picked: dark, goods: tools() });
  b.block(BRICK, -half, half, 17.6, top, -DEEP, 0);
  b.at(0, 0, -DEEP / 2, () => parapet(b, BRICK, 2 * half, DEEP, top, 0, 2.6, stone));
  b.block(dark, 0.9 - half, half - 0.9, 17.6, 18.6, 0, 0.9, false);
  b.board(sign('hardware', 32, 3.6, (pen) => pen.ground('#2f4f42').frame(0.2, 31.8, 0.2, 3.4, 0.16, gold).text('HARDWARE', 11.6, 1.8, 2.7, '#f0d27a', { type: 'slab', apart: 0.1, max: 20 }).text('Paints & Tools', 27, 1.8, 1.6, cream, { type: 'script', max: 7.4 })), dark, 0, 18.9, 0, 0.7);
  for (const u of [-half * 0.6, 0, half * 0.6]) {
    hung(b, u, 28, 5, 10.4, { frame: WHITE, plain: true, inside: u ? 'lace' : 'blind' });
    b.block(stone, u - 3.6, u + 3.6, 39.4, 41.2, 0, 0.8, false).block(stone, u - 0.8, u + 0.8, 39.1, 41.9, 0, 1.1, false);
  }
  b.block(stone, -half, half, 25.2, 26, 0, 0.6, false);
  cornice(b, green, 0.8 - half, half - 0.8, top - 2.4, { high: 6.4, out: 3.6, shade: dark });
  b.prism(green, [[-7, top + 4], [7, top + 4], [0, top + 8.4]], 0.2, 2.2, false).prism(dark, [[-4.6, top + 4.4], [4.6, top + 4.4], [0, top + 7.2]], 2.2, 2.4, false);
  for (const s of [-1, 1]) b.ball(green, s * (half - 1.4), top + 5.6, 1.6, 1.1, 1.8, 1.1, { round: 7, rows: 4 });
  awning(b, ['#4f7a62', '#e9dfc4'], 1.4 - half, half - 1.4, 17.4, 7, 4.4);
}

/** What stands on the pavement before it, for whoever has forgotten what they came for. */
function forSale(b: Site): void {
  const [wood, blade, straw] = [paint('#a9713f'), paint('#7f8a8c'), paint('#d8b761')];
  barrel(b, paint('#96683f'), -11.6, KERB, 3.4, 1.7, 4.2);
  for (const [x, z, k] of [[-0.9, 0.4, 0], [0.2, -0.7, 1], [0.8, 0.6, 2]]) {
    b.rod(wood, [-11.6 + x * 0.6, KERB + 1, 3.4 + z * 0.6], [-11.6 + x * 1.8, KERB + 10.6 - k, 3.4 + z * 1.2], 0.2, { sides: 4 });
    b.block(k === 1 ? straw : blade, -12.5 + x * 1.8, -10.7 + x * 1.8, KERB + 9.6 - k, KERB + 12 - k, 3.2 + z * 1.2, 3.5 + z * 1.2, false);
  }
  // a wheelbarrow, on its nose against the wall, and tubs one in the other
  b.at(8.8, KERB, 3.4, () => {
    b.rod(P.dark, [-0.4, 1.2, 4], [0.4, 1.2, 4], 1.2, { sides: 9 });
    b.prism(paint('#b9432f'), [[-2.4, 2.2], [2.4, 2.2], [3, 5], [-3, 5]], -1.8, 2.4, false);
    for (const s of [-1, 1]) b.rod(wood, [s * 0.5, 1.4, 4], [s * 2, 3, -4], 0.22, { sides: 4 }).rod(IRON, [s * 1.7, 2.6, -1.4], [s * 1.7, 0, -1.6], 0.2, { sides: 3 });
  }, -0.35);
  for (let i = 0; i < 3; i++) b.rod(ZINC, [13.4, KERB + i * 0.9, 2.6], [13.4, KERB + 2.4 + i * 0.9, 2.6], 1.7, { to: 2.1, sides: 10, open: i < 2 });
}

const stripes = (): Drawing =>
  sign('barber:pole', 5, 6, (pen) => {
    pen.ground('#efe7d4');
    for (let i = -2; i < 4; i++) for (const [from, colour] of [[0, '#c5372a'], [1.25, '#2f5a8a']] as const) pen.poly([[0, i * 2.5 + from], [5, (i + 1) * 2.5 + from], [5, (i + 1) * 2.5 + from + 0.62], [0, i * 2.5 + from + 0.62]], colour);
  });

/** One floor of boards that would like to be taken for two: a tall square front on a small house. */
function barber(b: Site, half: number): void {
  const [boards, trim, deep] = [paint('#a9bda6', 'boards'), paint('#e6dcc2'), DEEP - 6];
  storefront(b, boards, half, { wood: trim, picked: paint('#8c4a3a'), at: 4.6, deep });
  b.at(0, 0, -deep / 2, () => gable(b, SHINGLES, { width: deep - 2, depth: 2 * half - 0.6, eave: 17.6, rise: 9, over: 0.2, wall: boards }), Math.PI / 2);
  b.block(boards, -half, half, 17.6, 34, -1.4, 0).block(boards, -half * 0.62, half * 0.62, 34, 39, -1.4, 0);
  for (const s of [-1, 1]) b.block(trim, Math.min(s * half * 0.62, s * half), Math.max(s * half * 0.62, s * half), 34, 35.2, -1.8, 1.4, false).block(trim, s * (half - 0.7) - 0.7, s * (half - 0.7) + 0.7, 17.6, 34, 0, 0.35, false);
  b.block(trim, -half * 0.62 - 0.7, half * 0.62 + 0.7, 39, 40.4, -1.8, 1.6, false).block(trim, -half, half, 17.6, 18.8, 0, 1, false);
  b.drawn(sign('barber', 21, 8.4, (pen) => {
    pen.ground('#a9bda6').text('BARBER', 10.5, 5.7, 4.6, '#8c2f26', { type: 'slab', apart: 0.08, max: 19.6, edge: ['#f0e3c4', 0.05] });
    pen.text('Haircut 50¢ · Shave 35¢', 10.5, 1.7, 1.7, brown, { type: 'roman', max: 18 });
  }), 0, 23.4, 0.12);
  // braces hold the front up from behind
  for (const s of [-1, 1]) b.rod(P.timber, [s * half * 0.5, 34, -1.4], [s * half * 0.5, 22, -7], 0.4, { sides: 4 });
  b.rod(BRASS, [-half + 2, KERB + 4.6, 1.8], [-half + 2, KERB + 5.4, 1.8], 1.1, { sides: 9 }).rod(WHITE, [-half + 2, KERB + 5.4, 1.8], [-half + 2, KERB + 12, 1.8], 0.85, { sides: 9, on: stripes(), open: true }).rod(BRASS, [-half + 2, KERB + 12, 1.8], [-half + 2, KERB + 12.6, 1.8], 1.1, { sides: 9 }).ball(BRASS, -half + 2, KERB + 13.5, 1.8, 1, 1, 1, { round: 9, rows: 5 });
  for (const v of [5, 12.3]) b.block(BRASS, -half + 1.7, -half + 2.3, KERB + v - 0.2, KERB + v + 0.2, 0, 1.2, false);
  // one waits his turn and reads what was in the paper last week
  b.block(P.timber, -9.6, -1.6, KERB + 2.8, KERB + 3.4, 1, 3.4, false).block(P.timber, -9.6, -1.6, KERB + 4.4, KERB + 6.4, 0.7, 1.1, false);
  for (const u of [-9, -2.6]) b.block(IRON, u, u + 0.4, KERB, KERB + 6, 0.8, 3.2, false);
  figure(b, -5, 2.4, { top: '#8a7a5c', bottom: '#55606c', hat: { kind: 'brim', colour: '#7a5a3f' }, sits: true }, 0.15, KERB + 3.4);
  newspaper(b, -4.6, 5, 3.1, 0.15);
}

/** Pills on one side, ice cream on the other, and the dentist upstairs. */
function drugstore(b: Site, half: number): void {
  const [buff, tin, wine, top] = [paint('#cfab7a', 'bricks'), paint('#ddd0b0'), paint('#8c3f36'), 50];
  storefront(b, buff, half, { wood: wine, picked: tin, goods: remedies() });
  b.block(buff, -half, half, 17.6, top, -DEEP, 0);
  b.at(0, 0, -DEEP / 2, () => parapet(b, buff, 2 * half, DEEP, top, 0, 2.6, tin));
  b.board(sign('drugs', 34, 3.6, (pen) => pen.ground('#9c3329').frame(0.2, 33.8, 0.2, 3.4, 0.16, cream).text('DRUGS', 17, 1.8, 2.8, cream, { type: 'poster', apart: 0.2 }).text('Soda Fountain', 6, 1.8, 1.7, '#f0d27a', { type: 'script', max: 9 }).text('Ice Cream', 28, 1.8, 1.7, '#f0d27a', { type: 'script', max: 9 })), wine, 0, 18.7, 0, 0.7);
  // a window of tin stands out over the street
  bay(b, tin, 0, 27, 41.4, 18, 11.4, 3.2, (width, side) => {
    b.rect(wine, -width + 0.3, width - 0.3, 0.6, 2.4, 0.1);
    if (side) hung(b, 0, 4, 2.8, 8.6, { frame: wine, plain: true });
    else for (const u of [-2.7, 2.7]) hung(b, u, 4, 3.8, 8.6, { frame: wine, plain: true, inside: 'blind' });
    b.rect(wine, -width, width, 13.4, 14.4, 0.1);
  }, { roof: [wine, 2.4], foot: [tin, 2] });
  for (const s of [-1, 1]) {
    hung(b, s * (half - 5.4), 30, 4.4, 9.6, { frame: wine, inside: 'lace', plain: true });
    b.block(tin, s * (half - 5.4) - 3.2, s * (half - 5.4) + 3.2, 40.6, 42, 0, 0.8, false);
  }
  b.drawn(sign('dentist', 4, 1.6, (pen) => pen.ground('#7f9297').text('Dentist', 2, 0.8, 1.2, '#e8c568', { type: 'script', max: 3.6 })), half - 5.4, 31.4, 0.6);
  cornice(b, tin, 0.8 - half, half - 0.8, top - 2, { high: 5.6, out: 3.2, shade: wine });
  // a round gable with what the chemist pounds his powders in
  const arch = Array.from({ length: 11 }, (_, i): [number, number] => [8 * Math.cos((i * Math.PI) / 10), top + 3.6 + 7.6 * Math.sin((i * Math.PI) / 10)]);
  b.prism(tin, arch, 0.2, 2, false).shape(wine, arch.map(([u, v]): [number, number] => [u * 0.82, top + 3.8 + (v - top - 3.6) * 0.82]), 2.1);
  b.shape(paint(gold), [[-2, top + 4.8], [2, top + 4.8], [2.9, top + 7.8], [-2.9, top + 7.8]], 2.2).rect(paint(gold), -1.6, 1.6, top + 4, top + 4.8, 2.2).shape(paint(gold), [[0.4, top + 7.8], [1.2, top + 7.8], [2.8, top + 10], [2, top + 10.4]], 2.2);
  awning(b, ['#c04a3a', '#efe6cf'], 1.4 - half, half - 1.4, 17.4, 7, 4.4);
  b.flag(sign('drugs:flag', 4, 14, (pen) => pen.ground('#23456f').frame(0.15, 3.85, 0.15, 13.85, 0.2, cream).down('DRUGS', 2, 13.2, 2.7, cream, { type: 'poster', max: 12.4 })), paint(navy), 1.8 - half, 25.6, 1.4, 1.2);
  for (const s of [-1, 1]) b.rod(NEON_RED, [1.8 - half + s * 0.72, 26, 5.6], [1.8 - half + s * 0.72, 39.2, 5.6], 0.14, { sides: 4 });
}

/** The backs, where the deliveries come and somebody lives upstairs. Given from behind, for a house of brick with two floors, which is `top` high. */
function backOf(b: Site, half: number, frame: Paint, escape: boolean, top = 47): void {
  const stone = paint('#b9ab90');
  for (const u of [-half * 0.55, half * 0.1, half * 0.62]) {
    hung(b, u, 28, 4.6, 9, { frame, plain: true, inside: u < 0 ? 'blind' : u > 5 ? 'lace' : undefined });
    b.block(stone, u - 3, u + 3, 38, 39, 0, 0.5, false);
  }
  door(b, half * 0.1, 0.5, paint('#6f7f74'), { frame, glass: 'none', high: 12.6 });
  hung(b, -half * 0.55, 8, 5, 6.6, { frame, plain: true, glass: P.dim });
  b.block(P.iron, half - 1.6, half - 0.8, 0.5, top - 1, 0, 0.8, false);
  if (escape) fireEscape(b, -half * 0.8, half * 0.4, [26]);
}

const [X, Z] = [52, 23];

/** What is the same under every row: a yard at the back, and the pavement with its kerb. */
function ground(b: Site): void {
  b.facing(0).block(paint('#c3b08d', 'ground'), -X, X, 0, 0.5, -Z, Z, false);
  b.facing(Math.PI, 0, 0, FRONT).block(P.pavement, -X, X, 0.5, KERB, -4, 9, false).block(P.concrete, -X, X, 0, KERB + 0.1, 8, 9, false);
}

/** On a flat roof, which is `top` high: a stack with a pot, and a small roof of glass. */
function chimney(b: Site, x: number, top: number): void {
  b.block(BRICK, x - 1.7, x + 1.7, top, top + 9, 6, 9.4).block(P.concrete, x - 2.2, x + 2.2, top + 9, top + 9.8, 5.5, 9.9, false).rod(P.pot, [x, top + 9.8, 7.7], [x, top + 12, 7.7], 0.9, { to: 0.75, sides: 8 });
}
function skylight(b: Site, x: number, top: number): void {
  b.prism(P.steel, [[x - 4, top], [x + 4, top], [x + 4, top + 1.2], [x, top + 4], [x - 4, top + 1.2]], -4, 5, false);
  for (const s of [-1, 1]) b.at(x + s * 2, top + 2.65, 0.5, () => b.at(0, 0, 0, () => b.rect(P.dim, -3.9, 3.9, -2, 1.9, 0.05), 0, 0.97), (s * Math.PI) / 2);
}

/** Nails, a haircut and pills: all that a town needs. */
function trades(): Site {
  const b = new Site();
  ground(b);
  const [left, middle, right] = [19, 13, 20];
  b.at(-X + left, 0, 0, () => { hardware(b, left); forSale(b); });
  b.at(-X + 2 * left + middle, 0, 0, () => barber(b, middle));
  b.at(X - right, 0, 0, () => drugstore(b, right));
  // the pavement
  hydrant(b, -15.4, KERB, 7);
  figure(b, -39, 5.6, { ...FOLK.farmer, top: '#e4dcc6', bottom: '#4f6a5c', hat: undefined, held: '#c9a45c' }, 0.5, KERB);
  const shopper: Figure = { ...FOLK.mother, top: '#5f86a0', bottom: '#5f86a0', hair: 'brown', held: '#c9705a' };
  figure(b, 21, 6, shopper, 2.6, KERB);
  figure(b, 43.6, 5.4, { ...FOLK.boy, holds: undefined, hair: 'brown' }, 0.3, KERB);
  b.ball(paint('#e9c9b4'), 45, KERB + 5.6, 6, 0.5, 0.5, 0.5, { round: 6, rows: 4 }).rod(paint('#d3a35c'), [45, KERB + 4.4, 6], [45, KERB + 5.3, 6], 0.1, { to: 0.42, sides: 6 });
  for (const u of [2, 33]) b.rod(P.iron, [u, KERB, 8], [u, KERB + 7, 8], 0.25, { sides: 4, open: true }).ball(ZINC, u, KERB + 7.8, 8, 0.7, 1.1, 0.5, { round: 6, rows: 4 });

  // on the wall at the end of the row an advertisement that has nearly faded away
  b.facing(Math.PI / 2, X, 0, FRONT + DEEP / 2);
  b.drawn(sign('wall:flour', 20, 14, (pen) => {
    pen.ground('#a8604a').fill(0.6, 19.4, 0.8, 13.2, '#5f6f72').frame(1, 19, 1.2, 12.8, 0.22, '#d9c39a');
    pen.text(ROMAN, 10, 10.2, 3.4, '#e3cfa4', { type: 'slab', max: 16 }).text('FLOUR', 10, 6.3, 3.6, '#d9b05c', { type: 'poster', apart: 0.2, max: 16 }).text('Lighter than you think', 10, 3, 1.7, '#e3cfa4', { type: 'script', max: 15.6 });
  }, 10), 1, 25, 0.12);
  b.facing(-Math.PI / 2, -X, 0, FRONT + DEEP / 2);
  b.drawn(sign('wall:soda', 15, 18, (pen) => {
    pen.ground('#c9a576').round(0.5, 14.5, 0.5, 17.5, 1.4, '#a8503f').round(0.9, 14.1, 0.9, 17.1, 1.1, '#e3cfa4').round(1.2, 13.8, 1.2, 16.8, 0.9, '#a8503f');
    pen.poly([[5.3, 4.6], [9.7, 4.6], [10.6, 11], [4.4, 11]], '#e3cfa4').poly([[5.6, 5], [9.4, 5], [10, 9.4], [5, 9.4]], '#7a4a33').line([[8.4, 9], [10.4, 13]], 0.3, '#e3cfa4').disc(7.5, 9.8, 2.4, '#efe3c8', 0.8);
    pen.text('ROOT BEER', 7.5, 14.4, 2.3, '#e8c568', { type: 'slab', max: 11.8 }).text('5¢ at the Fountain', 7.5, 2.9, 1.5, '#e3cfa4', { type: 'script', max: 11 });
  }, 10), -2, 24, 0.12);

  // --- the back
  b.facing(0, 0, 0, FRONT + DEEP);
  b.at(X - left, 0, 0, () => backOf(b, left, WHITE, true));
  b.at(right - X, 0, 0, () => backOf(b, right, paint('#8c3f36'), false));
  b.at(X - 2 * left - middle, 0, -6, () => {
    hung(b, -5, 8, 4.6, 6, { plain: true, inside: 'lace' });
    door(b, 4, 0.5, paint('#8c4a3a'), { glass: 'none', high: 12 });
    washing(b, -10, 10, 14.6, 4, 1);
  });
  for (const u of [28, 31.4]) trashCan(b, u, 0.5, 3);
  for (const [u, w, s, v] of [[-34, 3, 4, 0.5], [-29.8, 3.4, 3.4, 0.5], [-33.4, 3, 3, 4.5]]) b.block(P.crate, u - s / 2, u + s / 2, v, v + s, w - s / 2, w + s / 2, false);
  bush(b, -49, 0.5, 5, 2.4);

  // --- the roofs
  b.facing(0);
  for (const [x, top] of [[33, 47.4], [-32, 50.4]]) {
    chimney(b, x - 11.3, top);
    skylight(b, x + 3, top);
  }
  return b;
}

// ---------------------------------------------------------------------------
// The picture house, with a five-and-dime on one side of it and the bank on the other

const [RED, BULB] = ['#a8382c', '#f3e2b0'];
const PLASTER = paint('#e6d8b6');
const TEAL = paint('#4f8580');

const toys = (): Drawing =>
  shown('toys', (pen) => {
    pen.fill(0, 9.6, 0, 0.4, '#a5683c').fill(0.3, 5.9, 0.4, 0.55, '#4a4641');
    // an engine with its tender, of tin
    pen.fill(0.8, 2.8, 1, 1.9, RED).fill(2.2, 3.2, 1, 2.6, RED).fill(1, 1.3, 1.9, 2.5, '#4a4641').fill(3.5, 5.2, 1, 1.8, '#2c7440');
    for (const x of [1.1, 1.8, 2.7, 3.9, 4.8]) pen.disc(x, 0.85, 0.34, gold);
    pen.disc(7.2, 1.1, 0.75, '#5f86a0').fill(6.45, 7.95, 1, 1.2, cream).disc(8.7, 1.1, 0.62, '#a5683c').disc(8.7, 2.1, 0.45, '#a5683c').disc(8.35, 2.5, 0.18, '#a5683c').disc(9.05, 2.5, 0.18, '#a5683c');
    pen.poly([[6.4, 4.2], [7, 3.2], [7.6, 4.2], [7, 4.5]], gold).text('TOYS', 3, 3.7, 1.3, cream, { type: 'poster', max: 3.6 });
  });

/** A pony that gallops for three minutes and stays where it is. */
function pony(b: Site, u: number, w: number, turn: number): void {
  const [hide, mane] = [paint('#c58a52'), paint('#ece0c4')];
  b.at(u, KERB, w, () => {
    b.block(paint(RED), -1.3, 1.3, 0, 1.8, -2, 2, false).rod(ZINC, [0, 1.8, 0], [0, 4, 0], 0.32, { sides: 6 });
    b.ball(hide, 0, 4.6, 0, 0.95, 0.95, 1.9, { round: 8, rows: 5 }).rod(hide, [0, 5, 1.2], [0, 6.9, 2.1], 0.62, { to: 0.45, sides: 6 }).ball(hide, 0, 7, 2.5, 0.45, 0.5, 0.95, { round: 7, rows: 4 }).rod(mane, [0, 5.4, 0.9], [0, 7.4, 1.8], 0.28, { sides: 4 }).rod(mane, [0, 4.8, -1.7], [0, 3.4, -2.6], 0.3, { to: 0.12, sides: 4 });
    for (const s of [-1, 1]) b.rod(hide, [s * 0.55, 4.2, 1.2], [s * 0.55, 3.4, 2.5], 0.28, { sides: 4 }).rod(hide, [s * 0.55, 4.2, -1.2], [s * 0.55, 2.8, -2.3], 0.28, { sides: 4 });
    figure(b, 0, -0.4, { ...FOLK.girl, top: '#5f86a0', bottom: '#b9803f', skirt: false, tall: 0.55, hat: { kind: 'brim', colour: '#d9b978' }, sits: true }, 0, 5.4);
  }, turn);
}

/** Everything costs five cents or ten, or at the most twenty-five. */
function fiveAndDime(b: Site, half: number): void {
  const [wall, red, gilt, stone, top] = [paint('#c6ad82', 'bricks'), paint(RED), paint('#dcb65a'), paint('#ddd0b0'), 40];
  storefront(b, wall, half, { wood: red, picked: gilt, goods: toys() });
  b.block(wall, -half, half, 17.6, top, -DEEP, 0).at(0, 0, -DEEP / 2, () => parapet(b, wall, 2 * half, DEEP, top, 0, 2.6, stone));
  b.board(sign('dime', 31, 5, (pen) => pen.ground(RED).frame(0.25, 30.75, 0.25, 4.75, 0.2, gold).text('Bell & Finch', 9.6, 2.5, 3, '#f0d27a', { type: 'script', max: 14 }).text('5·10·25¢', 23.6, 2.5, 3.1, cream, { type: 'poster', max: 12 })), red, 0, 18.6, 0, 0.9);
  for (const [i, u] of [-11.4, -3.8, 3.8, 11.4].entries()) {
    hung(b, u, 27.4, 4.4, 8, { frame: WHITE, plain: true, inside: i === 1 ? 'lace' : i === 3 ? 'blind' : undefined });
    b.block(stone, u - 3, u + 3, 36, 37.4, 0, 0.7, false);
  }
  b.drawn(sign('piano', 4, 2.4, (pen) => pen.ground('#7f9297').text('Piano', 2, 1.7, 1.1, '#e8c568', { type: 'script', max: 3.6 }).text('Lessons', 2, 0.7, 1.1, '#e8c568', { type: 'script', max: 3.6 })), 3.8, 28, 0.44);
  cornice(b, stone, 0.6 - half, half - 0.6, top - 1.6, { high: 4.6, out: 2.6, shade: red });
}

/** What is on, and what comes next week. */
const posters = {
  train: (): Drawing => sign('poster:train', 4.4, 7.2, (pen) => {
    pen.ground('#2b3a52').poly([[2.4, 3.7], [0, 6], [0, 1.6]], '#d9c98a').disc(2.7, 3.6, 1.5, '#3b3632').disc(2.7, 3.6, 1.15, '#5a544d').disc(2.7, 4, 0.5, BULB).fill(1.1, 4.3, 1.5, 2.2, '#8c3f36').poly([[1.1, 1.5], [4.3, 1.5], [4, 0.9], [1.4, 0.9]], '#5a544d');
    pen.text('LAST', 2.2, 6.4, 1, '#e6b23f', { type: 'poster', max: 3.8 }).text('NIGHT TRAIN', 2.2, 5.5, 0.8, cream, { type: 'poster', max: 4 });
  }),
  goblins: (): Drawing => sign('poster:goblins', 4.4, 7.2, (pen) => {
    pen.ground('#c4553f').disc(3.5, 5.3, 0.5, '#e6b23f').poly([[0.1, 3.8], [1.2, 3.4], [1.2, 2.4]], '#6f8f5a').poly([[4.3, 3.8], [3.2, 3.4], [3.2, 2.4]], '#6f8f5a').disc(2.2, 2.7, 1.25, '#6f8f5a', 1.4);
    for (const x of [1.7, 2.7]) pen.disc(x, 3, 0.36, '#f0d27a').disc(x, 3, 0.14, '#3b332a');
    pen.fill(1.5, 2.9, 1.9, 2.15, '#3b332a').text('GOBLINS', 2.2, 6.4, 1, cream, { type: 'poster', max: 4 }).text('FROM MARS', 2.2, 0.6, 0.8, cream, { type: 'poster', max: 4 });
  }),
};

/** Lettering between two rows of bulbs. */
const marquee = (name: string, width: number, draw: (pen: SignPen) => void): Drawing =>
  sign(`marquee:${name}`, width, 6.4, (pen) => {
    pen.ground('#3f736e').fill(0.3, width - 0.3, 1.2, 5.2, '#efe6cf');
    for (let x = 0.7; x < width - 0.3; x += 1.1) for (const y of [0.6, 5.8]) pen.disc(x, y, 0.32, BULB);
    draw(pen);
  });

/** Two shows a night, and one more on Saturday for the children. */
function cinema(b: Site, half: number): void {
  const [brick, coral, into, hall, top] = [paint('#a2664e', 'bricks'), paint('#c9604a'), 4, 44, 47];
  // the hall, which nobody looks at, and the front before it, which rises in steps
  b.block(brick, -half, half, 0.5, hall, -DEEP, -into).at(0, 0, -(DEEP + into) / 2, () => parapet(b, brick, 2 * half, DEEP - into, hall, 0, 2.2));
  b.block(PLASTER, -half, half, 17.6, top, -into, 0).block(PLASTER, -10.6, 10.6, top, 51, -into, 0).block(PLASTER, -5.6, 5.6, 24, 55, -into, 1.4).block(coral, -6, 6, 55, 56, -into - 0.2, 1.8, false);
  for (const s of [-1, 1]) {
    b.block(coral, s * 8.1 - 2.5, s * 8.1 + 2.5, 51, 52, -into - 0.2, 0.4, false).block(coral, s * 14.8 - 4.2, s * 14.8 + 4.2, top, top + 1, -into - 0.2, 0.4, false);
    for (const u of [7.2, 8.6, 10]) b.block(TEAL, s * u - 0.35, s * u + 0.35, 26, 49.6 - (u - 7.2) * 1.4, 0, 0.8, false);
    for (const v of [34, 36, 38]) b.rect(coral, s * 14.8 - 4.2, s * 14.8 + 4.2, v, v + 0.8, 0.1);
    b.at(s * 14.8, 41.6, 0, () => b.disc(TEAL, 0, 0, 2.2, 0.1, 16).disc(PLASTER, 0, 0, 1.5, 0.18, 14).disc(coral, 0, 0, 0.8, 0.26, 10));
  }
  // its name, to be read from both ends of the street, and a comet over it with its tail
  b.flag(sign('comet', 5.4, 25, (pen) => pen.ground('#b04434').frame(0.2, 5.2, 0.2, 24.8, 0.24, gold).down('COMET', 2.7, 23.6, 4.4, cream, { type: 'poster', max: 22.4 })), coral, 0, 27, 1.4, 1.8, true);
  b.shine([0, 30, 7], 40, { to: [0, 49, 7], hue: REDDISH, strong: 0.7, air: 0.3 });
  for (const s of [-1, 1]) for (const w of [2, 6.2]) b.rod(NEON_RED, [s * 1.05, 27.8, w], [s * 1.05, 51.2, w], 0.15, { sides: 4 });
  b.ball(BRASS, 0, 54, 5.6, 1.9, 1.9, 1.9, { round: 10, rows: 6 });
  for (const [v, w] of [[56.4, 3.4], [55, 2.6], [53.4, 2.2]]) b.rod(BRASS, [0, 54, 5.6], [0, v + 1.2, w - 2], 0.9, { to: 0.12, sides: 5 });
  // the marquee stands out over the pavement like the bow of a ship
  const [wide, near, out, v0, v1] = [15.4, 8.4, 8.3, 17.8, 24.2];
  const plan: [number, number][] = [[-wide, 0], [-near, out], [near, out], [wide, 0]];
  const panels = [
    marquee('left', 10.8, (pen) => pen.text('NIGHT TRAIN', 5.4, 4, 1.6, brown, { type: 'poster', max: 9.6 }).text('AIR COOLED', 5.4, 2.2, 1.3, RED, { type: 'poster', max: 9 })),
    marquee('front', 16.8, (pen) => pen.text('LAST NIGHT TRAIN', 8.4, 4, 1.8, brown, { type: 'poster', max: 15.4 }).text('AND A CARTOON', 8.4, 2.1, 1.3, RED, { type: 'poster', max: 13 })),
    marquee('right', 10.8, (pen) => pen.text('TWICE NIGHTLY', 5.4, 4, 1.6, brown, { type: 'poster', max: 9.6 }).text('CHILDREN 15¢', 5.4, 2.2, 1.3, RED, { type: 'poster', max: 9 })),
  ];
  panels.forEach((panel, i) => {
    const [[a, p], [c, q]] = [plan[i], plan[i + 1]];
    b.facet(TEAL, [[a, v0, p], [c, v0, q], [c, v1, q], [a, v1, p]], true, panel);
  });
  b.facet(P.roofing, plan.map(([u, w]) => [u, v1, w] as const)).facet(LAMP, plan.map(([u, w]) => [u, v0, w] as const).reverse(), false);
  for (const i of [0, 1, 2]) for (const v of [v0, v1]) b.rod(LAMP, [plan[i][0], v, plan[i][1]], [plan[i + 1][0], v, plan[i + 1][1]], 0.24, { sides: 4 });
  b.shine([-9, v0 - 1.5, 4], 46, { to: [9, v0 - 1.5, 4], strong: 1.1, air: 0.15 });
  // below it one buys a ticket, and has a look at what is on
  b.block(coral, -2.4, 2.4, KERB, KERB + 4.8, -into, 1.2, false).block(P.glass, -2.1, 2.1, KERB + 4.8, KERB + 10.4, -into, 0.9, false).block(TEAL, -2.7, 2.7, KERB + 10.4, KERB + 11.8, -into, 1.5, false).drawn(sign('tickets', 4, 1.1, (pen) => pen.ground('#3f736e').text('TICKETS', 2, 0.55, 0.85, BULB, { type: 'poster', max: 3.7 })), 0, KERB + 10.55, 1.55);
  b.at(0, 0, -into, () => { for (const u of [-10.2, -5.4, 5.4, 10.2]) door(b, u, KERB, paint(RED), { frame: P.bronze, glass: 'full', wide: 4, high: 12 }); });
  for (const s of [-1, 1]) b.block(PLASTER, s * 15.8 - 3.2, s * 15.8 + 3.2, KERB, 17.6, -into, 0).block(TEAL, s * 15.8 - 2.6, s * 15.8 + 2.6, 5, 13.2, 0, 0.3, false).drawn(posters[s < 0 ? 'train' : 'goblins'](), s * 15.8, 5.5, 0.36);
  // over the roof of the bank there is room to say it again
  b.at(half, 0, -(DEEP + into) / 2, () => b.drawn(sign('wall:comet', 20, 8, (pen) => pen.ground('#8f5743').frame(0.3, 19.7, 0.3, 7.7, 0.24, '#d9b98a').text('COMET THEATRE', 10, 5.1, 3, '#e6d3a8', { type: 'poster', max: 17.4 }).text('Always Cool Inside', 10, 2, 1.7, '#d9b05c', { type: 'script', max: 16 }), 10), 0, 35, 0.12), Math.PI / 2);
}

/** The bank has columns, so that people believe in it. */
function bank(b: Site, half: number): void {
  const [stone, shade, bronze, into, top] = [paint('#dccfb2'), paint('#c6b896'), paint('#8a7146'), 4, 29];
  b.block(stone, -half, half, 0.5, top, -DEEP + 2, -into);
  for (const i of [0, 1]) b.block(shade, -11.8, 11.8, KERB, KERB + 1.4 - i * 0.7, -into, i * 1.2, false);
  for (const s of [-1, 1]) {
    b.block(stone, s * (half - 2) - 2, s * (half - 2) + 2, KERB, 23.4, -into, 0).rect(P.glass, s * 6.9 - 1.3, s * 6.9 + 1.3, 7, 18, 0.12 - into);
    b.at(0, 0, 0.1 - into, () => bars(b, bronze, s * 6.9 - 1.3, s * 6.9 + 1.3, 7, 18, 0.2, 4, 0.24));
    for (const u of [4.4, 9.5]) b.rod(stone, [s * u, 3.4, -1.5], [s * u, 22.4, -1.5], 1.3, { to: 1.1, sides: 12, open: true, casts: true }).block(shade, s * u - 1.6, s * u + 1.6, 2.6, 3.4, -3.1, 0.1, false).block(shade, s * u - 1.6, s * u + 1.6, 22.4, 23.4, -3.1, 0.1, false);
  }
  b.at(0, 2.6, -into, () => door(b, 0, 0, bronze, { frame: shade, glass: 'none', wide: 5, high: 14 }));
  b.block(stone, -half, half, 23.4, top, -into, 0.4).drawn(sign('bank', 27, 2.6, (pen) => pen.ground('#dccfb2').text(`${ROMAN} SAVINGS BANK`, 13.5, 1.3, 2.1, '#7a684c', { type: 'roman', apart: 0.12, max: 26 })), 0, 24.8, 0.46);
  b.block(shade, -half, half, top, top + 1, -into, 1.4, false).prism(stone, [[-13.4, top + 1], [13.4, top + 1], [0, top + 7.4]], -3, 0.6).prism(shade, [[-10.6, top + 1.6], [10.6, top + 1.6], [0, top + 6.4]], 0.6, 0.75, false);
  b.roundel(sign('bank:clock', 3.6, 3.6, (pen) => {
    pen.ground('#efe6cf').ring(1.8, 1.8, 1.65, 0.2, '#7a684c').line([[1.8, 1.8], [1.8, 3.1]], 0.16, brown).line([[1.8, 1.8], [0.9, 1.4]], 0.2, brown);
    for (let i = 0; i < 12; i++) pen.disc(1.8 + 1.3 * Math.sin(i * 0.5236), 1.8 + 1.3 * Math.cos(i * 0.5236), 0.09, brown);
  }, 14), 0, top + 3.5, 1.7, 0.82);
  b.at(0, 0, -(DEEP - 2 + into) / 2, () => parapet(b, stone, 2 * half, DEEP - 2 - into, top, 0, 2.2, shade));
  for (const [u, to] of [[-8.4, 1], [6.2, -1]] as const) pigeon(b, u, top + 7.4 - Math.abs(u) * 0.478, -1, to);
}

/** A row with the picture house in the middle. */
function pictures(): Site {
  const b = new Site();
  const [dime, middle, right] = [17, 19, 16];
  ground(b);
  b.at(-X + dime, 0, 0, () => fiveAndDime(b, dime));
  b.at(-X + 2 * dime + middle, 0, 0, () => cinema(b, middle));
  b.at(X - right, 0, 0, () => bank(b, right));
  pony(b, -47.4, 4.2, 0.7);
  // two who are in good time, and the paper of tonight
  figure(b, 1.2, 4.4, { ...FOLK.father, top: '#6d7f92', bottom: '#5a5f66', hat: { kind: 'brim', colour: '#8a7a62' } }, Math.PI - 0.1, KERB);
  figure(b, 4.4, 4.8, { ...FOLK.parasol, holds: 'bag', held: '#8c3f36', top: '#d98a5f', bottom: '#d98a5f' }, Math.PI + 0.3, KERB);
  figure(b, 45.4, 5.6, { ...FOLK.boy, holds: undefined, top: '#8f9a6a', hat: { kind: 'cap', colour: '#7a6a55' } }, 0.1, KERB);
  newspaper(b, 45.4, KERB + 3.3, 6.3, 0.1);
  for (let i = 0; i < 4; i++) b.block(P.ivory, 47.4, 50.2, KERB + i * 0.4, KERB + i * 0.4 + 0.34, 4.6, 6.6, false);
  hydrant(b, -21, KERB, 7);

  // on the wall towards the fields somebody has painted what everybody is waiting for
  b.facing(Math.PI / 2, X, 0, FRONT + DEEP / 2).drawn(sign('wall:fair', 20, 15, (pen) => {
    pen.ground('#c6ad82').fill(0.5, 19.5, 0.5, 14.5, '#4f7f86').frame(0.9, 19.1, 0.9, 14.1, 0.24, '#e6d3a8').ring(15, 5.6, 2.9, 0.3, '#e6d3a8').poly([[15, 5.6], [13.4, 1.4], [16.6, 1.4]], '#e6d3a8');
    for (let i = 0; i < 8; i++) pen.line([[15, 5.6], [15 + 2.8 * Math.cos(i * 0.785), 5.6 + 2.8 * Math.sin(i * 0.785)]], 0.14, '#e6d3a8').disc(15 + 2.9 * Math.cos(i * 0.785), 5.2 + 2.9 * Math.sin(i * 0.785), 0.5, i % 2 ? '#d9b05c' : '#c4604a');
    pen.text('COUNTY FAIR', 10, 11.6, 3.1, '#ecd9a6', { type: 'slab', max: 17 }).text(ROMAN, 6.6, 7.2, 2.3, '#d9b05c', { type: 'poster', max: 9.6 }).text('September 4 to 8', 6.6, 4.4, 1.7, '#e6d3a8', { type: 'script', max: 10 });
  }, 10), -1, 20, 0.12);

  // --- the back
  b.facing(0, 0, 0, FRONT + DEEP);
  b.at(X - dime, 0, 0, () => backOf(b, dime, paint(RED), true, 40));
  for (const [u, w, size, v] of [[29.4, 3, 3.6, 0.5], [32.8, 3.2, 3, 0.5], [30.4, 3, 2.6, 4.1]]) b.block(P.crate, u - size / 2, u + size / 2, v, v + size, w - size / 2, w + size / 2, false);
  bush(b, 49, 0.5, 5, 2.2);
  b.at(X - 2 * dime - middle, 0, 0, () => {
    for (const u of [-9, 9]) {
      door(b, u, 0.5, paint('#6f7f74'), { frame: P.concrete, glass: 'none', wide: 6.4, high: 12.6 });
      b.block(P.dark, u - 1.2, u + 1.2, 15.6, 16.6, 0, 1.4, false).rect(paint('#8d5743', 'bricks'), u - 3.2, u + 3.2, 23.6, 33.4, 0.08).block(P.concrete, u - 4, u + 4, 33.4, 34.6, 0, 0.5, false).block(P.concrete, u - 3.8, u + 3.8, 22.8, 23.6, 0, 0.6, false);
    }
    ladder(b, IRON, 15.6, 6, 46, 0.45);
    // tins with the pictures of last week, and one who waits for the fish that somebody eats in there
    for (const [u, v, r] of [[-1.8, 0.5, 1.7], [-1.7, 1.2, 1.7], [-1.9, 1.9, 1.6], [2.2, 0.5, 1.7]]) b.rod(ZINC, [u, v, 3], [u, v + 0.6, 3], r, { sides: 12 });
    cat(b, 2.2, 1.1, 3, '#5a544d', 0.4);
  });
  b.at(right - X, 0, -2, () => {
    for (const u of [-9, 1]) b.rect(P.dim, u - 1.8, u + 1.8, 12, 17, 0.1).block(paint('#c6b896'), u - 2.4, u + 2.4, 11, 12, 0, 0.6, false).at(u, 0, 0, () => bars(b, IRON, -1.8, 1.8, 12, 17, 0.3, 4, 0.24));
    door(b, 9.4, 0.5, paint('#5f6f72'), { frame: paint('#c6b896'), glass: 'none', high: 12.6 });
    trashCan(b, 4.6, 0.5, 2.2);
  });

  // --- the roofs
  b.facing(0);
  chimney(b, 23, 40.4);
  skylight(b, 36, 40.4);
  roofTank(b, 8, 44.4, 4, 3.6, 3.4);
  b.block(P.steel, -10, -2, 44.4, 48.8, 1, 8).at(-6, 48.85, 4.5, () => b.disc(P.dark, 0, 0, 2.6, 0, 14), 0, Math.PI / 2);
  skylight(b, -40, 29.4);
  return b;
}

export const MAIN_STREET: Looks = { trades, pictures };
