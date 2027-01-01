import type { Lit } from '../../../../data/trains/kinds';
import { type Assembly, bar, box, rod, shade } from '../../../drawing/build';
import { paint } from '../../../drawing/ink';
import { papered, wallOf } from '../../china/modern';
import { Car, SidePen, loft } from '../../kit';
import { type Row, checked } from './br103';
import { CREAM, HALF, HOLLOW, RED, SILVER, SKIN, arch, cut, hollow, opening, roof, shell, side, valves, window } from './tee';

/**
 * The dining car, whose kitchen is electric. While the train stands without an engine the current comes from a pantograph
 * of its own, for which the roof is lower at one end. The guests sit there; the kitchen is at the other end, which
 * leads and has no doors. d runs from the end with the doors. After a photograph of a coach from 1969 on in its old colours.
 */

export const DINER = 170;
/** Where the low part of the roof begins and ends, and how high it is. */
const DECK = [3.2, 39.7, 23] as const;

const SLATE = paint('#59626a');
const BLACK = paint('#3f4447');
const BROWN = paint('#654a3f');
const COVER = paint('#b9bcb7');
const RAIL = paint('#c9cac3', 'bare');
const ARM = paint('#6f2b36', 'bare');
const SHOE = paint('#5b5c58', 'bare');

const NUMBER = checked('61 80 88-80 135');
const GLASS = [12.95, 18.5] as const;

/** The seven windows of the guests, and in the skirt below them what the kitchen needs. */
function saloon(pen: SidePen, at: (d: number) => number): void {
  for (let i = 0; i < 7; i++) window(pen, at(12.42 + i * 11.1), { half: 4.15, y: GLASS, ring: 0.26 });
  const span = (d0: number, d1: number): [number, number] => [Math.min(at(d0), at(d1)), Math.max(at(d0), at(d1))];
  hollow(pen, span(34.3, 37.2)[0]);
  pen.louvre(...span(45.5, 51.2), 3.75, 5.3, 5, HOLLOW, '#43484a');
  pen.quiet(...span(45.5, 51.2), 3.75, 5.3);
  opening(pen, ...span(62.9, 64.7), 4, 5.5);
}

const near = (): HTMLCanvasElement =>
  side(DINER, [true, false], NUMBER, (pen) => {
    saloon(pen, (d) => d);
    for (const [c, bar] of [[93.79, true], [104.9, false], [116, false], [147.2, false]] as const) window(pen, c, { half: 4.15, y: GLASS, ring: 0.26, bar });
    // the cold store breathes through the red below the windows, and is filled through a hatch
    pen.fill(52.8, 61.1, 7.72, 9.25, shade(RED, 0.62));
    for (let x = 53; x < 61; x += 0.42) pen.fill(x, x + 0.2, 7.8, 9.17, shade(RED, 0.94));
    pen.quiet(52.9, 61, 7.75, 9.2);
    pen.seam(128.7, 134.2, 12.25, 19.4, shade(CREAM, 0.78), 0.1);
    pen.stripe(130.6, 132.6, 11, 11.9, '#a9826f');
    opening(pen, 96.5, 97.5, 4, 5.5);
    valves(pen, 109.3, 115.2);
  });

const far = (): HTMLCanvasElement =>
  side(DINER, [false, true], NUMBER, (pen) => {
    saloon(pen, (d) => DINER - d);
    window(pen, 5.27, { half: 2.7, y: [13, 18.4], bar: true, blind: true });
    for (const c of [26.07, 53.8]) window(pen, c, { half: 4.15, y: [13.75, 18.4], bar: true, blind: true });
    pen.fill(41.6, 41.7, 12.2, 19.4, shade(CREAM, 0.8));
    pen.stripe(45, 47, 10.4, 11.3, '#a9826f');
    hollow(pen, 36);
    pen.seam(41, 52, 3.6, 5.95, '#4a4f51', 0.1);
    valves(pen, 56, 61.6);
  });

/** Half as wide as the low part of the roof is at a height, where the roof has so much of its lift. */
const outAt = (y: number, d: number): number => {
  const line = arch(0, d);
  const i = line.findIndex(([, up]) => up >= y);
  const [[, y0, z0], [, y1, z1]] = [line[i - 1], line[i]];
  return z0 + ((z1 - z0) * (y - y0)) / (y1 - y0);
};

/** The low part, with what is left of the round shoulders on either side of it. */
function deck(kit: Car, at: (d: number) => number): void {
  const [from, to, top] = DECK;
  const rows = [from, 4.2, 7.2, to].map((d): Row => {
    const half = [19.9, 21.1, 22.2, top].map((y): [number, number] => [y, y < 20 ? HALF : outAt(y, d)]);
    half[0][0] = 19.86;
    return [...half.map(([y, z]): Row[number] => [at(d), y, z]), ...half.reverse().map(([y, z]): Row[number] => [at(d), y, -z])];
  });
  kit.add(SILVER, loft(rows), roof(DINER, -1, from), roof(DINER, 1, DINER - to));
  kit.add(SLATE, cut(DINER, -1, from), cut(DINER, 1, DINER - to));
  // a railing with a pipe behind it runs along either side
  for (const s of [-1, 1]) {
    const z = s * 7.05;
    kit.add(RAIL, box(35.2, 0.17, 0.17, at(21.3), 23.66, z), box(35.2, 0.2, 0.2, at(21.3), 23.2, z), ...[4.2, 12.6, 21.2, 29.8, 38.4].map((d) => box(0.2, 0.62, 0.2, at(d), 23.32, z)));
  }
}

/** The transformer in its cooler, and behind it the pantograph, which is folded as long as an engine is there. */
function current(kit: Assembly, at: (d: number) => number): void {
  const [x0, x1] = [at(5.3), at(15.3)];
  const pen = new SidePen(10, 0, 3, false, 14);
  pen.fill(0, 10, 0, 3, '#33383b');
  for (let i = 0; i < 20; i++) pen.fill(0.12 + i * 0.5, 0.36 + i * 0.5, 0.15, 2.85, '#6c7271');
  pen.quiet(0, 10, 0, 3);
  kit.add(BLACK, box(10, 3, 7, (x0 + x1) / 2, 24.5, 0));
  for (const s of [1, -1] as const) kit.paste(pen.canvas, papered(wallOf([[x0, 23], [x1, 23], [x1, 26], [x0, 26]], 3.54, s), (x, y) => [(x - x0) / (x1 - x0), (y - 23) / 3]));
  kit.add(COVER, box(10.4, 0.34, 7.6, (x0 + x1) / 2, 26.17, 0), box(1.6, 2.5, 5.4, at(4.35), 24.2, 0)).add(BLACK, box(2.2, 0.8, 6.2, at(4.4), 25.85, 0));

  for (const d of [20.4, 31.6]) for (const z of [-3.9, 3.9]) kit.add(BROWN, rod(0.62, 1.9, 'y', at(d), 23.9, z, 8, 0.45));
  for (const s of [-1, 1]) {
    kit.add(ARM, box(12.6, 0.34, 0.34, at(26), 24.98, s * 3.9));
    kit.add(ARM, bar([at(33), 25.2, s * 2.2], [at(20.6), 26.1, s * 2.7], 0.44), bar([at(20.6), 26.15, s * 2.6], [at(27.6), 26.62, s * 1.7], 0.32));
    kit.add(SHOE, bar([at(25.2), 26.75, s * 3.4], [at(25.2), 26.1, s * 5.3], 0.3), bar([at(27.4), 26.75, s * 3.4], [at(27.4), 26.1, s * 5.3], 0.3));
  }
  for (const d of [20.4, 33]) kit.add(ARM, box(0.4, 0.34, 7.8, at(d), 25.1, 0));
  for (const d of [25.2, 27.4]) kit.add(SHOE, box(0.42, 0.26, 7, at(d), 26.78, 0));
  // the cylinder that raises it
  kit.add(COVER, rod(0.62, 4.6, 'x', at(35), 24.1, 1.2, 10), box(0.7, 1.4, 1.5, at(33.4), 23.6, 1.2));
}

export function diner(lit: Lit): Car {
  const kit = new Car();
  const at = (d: number): number => d - DINER / 2;
  shell(kit, { length: DINER, sides: [near(), far()], doors: [true, false], skirt: 32.4, lit });
  deck(kit, at);
  current(kit, at);
  for (const d of [99.5, 103.3]) kit.add(SILVER, rod(1.3, 0.5, 'y', at(d), 25.4, 0, 14, 1));
  for (const d of [136.2, 157.2, 163]) kit.add(SILVER, box(3.2, 0.8, 2.4, at(d), 25.35, 0));
  for (const [d, s] of [[167, 1], [165.4, -1]]) kit.add(SKIN, box(0.24, 4.87, 0.34, at(d), 10.53, s * 8.98));
  return kit;
}
