import type * as THREE from 'three';
import { type Livery, isOpen, plainModel } from '../../../data/trains';
import { type Assembly, box, rod, shade } from '../../drawing/build';
import { paint } from '../../drawing/ink';
import { clover } from '../bullet';
import {
  type Car,
  FacePen,
  GASKET,
  M,
  SASH,
  type Shape,
  type SidePen,
  buildCar,
  buildStreamliner,
  coupler,
  diamond,
  dome,
  halfSection,
  hung,
  mirrored,
  oval,
  plainEnd,
  prism,
  roofAt,
  rounded,
  singleArm,
  slab,
  slabUp,
  tank,
  tapered,
} from '../kit';
import { type Corner, type Surface, bowl, curtain, draped, eased, facet, loft, net, panel, pill, ruled, scroll, seen, sided, st, stripe, table, tubing } from './relief';

/** Limited expresses of JNR and the JR companies. */

const DARK_GLASS = paint('#46545a');
const PALE_GLASS = paint('#8698a0'); // in a black surround

// ---------------------------------------------------------------------------
// JNR 583 series: sleepers by night, seats by day. The sides after scale
// drawings of クハネ581 and サハネ581, the front after クハネ583-17.

const S583: Shape = { half: 9.83, bottom: 6.5, gutter: 22.3, rise: 4, flat: 2.7, tuck: 0.6, waist: 11 };
/** Where the pantographs stand the roof is lower, and there are no berths on the top level. */
const LOW_583: Shape = { ...S583, rise: 1.5, flat: 3 };
const CREAM_1 = '#e6d3ab';
const ROOF_583 = '#8f9190';

const NOSE_583 = [
  // the flat doors in the middle, and the corners curving away from them, up to the sill of the windscreen
  st(0, 21.1, 6.5, 4.7, 14, 14, 0),
  st(0.3, 21.4, 6.5, 5.7, 14, 14, 0),
  st(0.8, 21.6, 6.5, 6.9, 14, 14, 0.1),
  st(1.6, 21.7, 6.5, 7.95, 14, 14, 0.2),
  st(3, 21.7, 6.5, 8.95, 14, 14, 0.4),
  st(4.6, 21.7, 6.5, 9.45, 14, 14, 0.5),
  st(6.6, 21.6, 6.5, 9.72, 14, 14, 0.6),
  st(8.3, 21.5, 6.5, 9.8, 14, 14, 0.6),
  st(8.5, 25.75, 6.5, 9.83, 21.3, 2.7, 0.6),
  st(15, 26.1, 6.5, 9.83, 21.5, 2.7, 0.6),
  st(27, 26.3, 6.5, 9.83, 22.3, 2.7, 0.6),
];

/** Windows for the berths: a big one below and two small ones over each other above its corner. */
function berths(pen: SidePen, x: number, small: number, levels = [19, 21.05]): void {
  pen.pane(x, x + 9.2, 13.4, 17.75, 1.1);
  for (const y of levels) pen.pane(small, small + 2.3, y, y + 0.72, 0.3, SASH, 0.16);
}

function side583(pen: SidePen, livery: Livery, kind: string): void {
  const L = pen.width;
  const blue = livery.body;
  const cab = kind === 'cab';
  const at = (d: number): number => L - d;
  const seam = '#a8926a';
  const [y0, y1] = [11.2, 20.3]; // the blue band
  pen.fill(0, L, pen.low, pen.high, CREAM_1);
  pen.fill(0, L, pen.low, 7.4, blue);
  pen.fill(0, cab ? at(27) : L, 22.1, 22.7, shade(blue, 0.75)); // gutter
  pen.fill(0, cab ? at(27) : L, 22.7, pen.high, ROOF_583);
  const door = (d: number): void => {
    // two folding leaves, blue from top to bottom
    pen.fill(at(d + 5), at(d), 6.5, 20.1, blue);
    pen.seam(at(d + 5), at(d), 6.5, 20.1, shade(blue, 0.5), 0.18);
    pen.line([[at(d + 2.5), 6.5], [at(d + 2.5), 20.1]], 0.16, shade(blue, 0.5));
    for (const side of [0.55, 3.05]) pen.pane(at(d + side + 1.4), at(d + side), 12.9, 19.1, 0.7);
  };
  const board = (d: number): void => {
    pen.pane(at(d + 2.1), at(d), 17.8, 20.6, 0.3, '#3f474b', 0.14);
    pen.fill(at(d + 1.95), at(d + 0.15), 17.95, 20.45, '#eceade');
    pen.text(livery.blind ?? '', at(d + 1.05), 19.2, 0.85, '#2d3a4a', 1.7);
  };
  if (cab) {
    pen.poly([[at(14.7), y1], [at(9.9), y0], [0, y0], [0, y1]], blue);
    pen.poly([[at(1.5), 13.9], [at(11.35), 13.9], [at(8.5), 8.9], [at(1.5), 8.9]], blue);
    for (const [y, d] of [[12.66, 10.7], [11.3, 9.95], [10, 9.2]]) pen.line([[at(2.7), y], [at(d), y]], 0.2, CREAM_1);
    pen.louvre(at(8.8), at(5.6), 12.95, 13.75, 3, shade(blue, 0.5), shade(blue, 1.2));
    pen.seam(at(11.8), at(4.4), 8, 15, seam, 0.12);
    // the grey roof comes down behind the cab in the shape of a fin
    pen.poly([[at(3), 25.1], [at(20), 25.1], [at(23.3), 24.5], [at(25.8), 23.8], [at(27.4), 22.7], [0, 22.7], [0, pen.high + 1], [at(3), pen.high + 1]], ROOF_583);
    pen.poly([[at(15.7), 21.3], [at(16.7), 25.1], [at(20), 25.1], [at(23.3), 24.5], [at(25.8), 23.8], [at(27.4), 22.7], [at(25.4), 21.9], [at(21), 21.3]], shade(blue, 1.25));
    pen.poly([[at(8.4), 21.3], [at(9.1), 25.1], [at(16.7), 25.1], [at(15.7), 21.3]], SASH);
    for (const [a, b, c, e] of [[8.7, 9.3, 9.7, 9.1], [9.6, 10.3, 13.2, 12.3], [12.8, 13.7, 16.4, 15.4]]) {
      pen.poly([[at(a), 21.55], [at(b), 24.85], [at(c), 24.85], [at(e), 21.55]], '#66757b');
    }
    // the crew door, half of it blue
    pen.seam(at(19.1), at(14.9), 8.2, 19.9, seam, 0.18);
    pen.pane(at(18.4), at(15.8), 13.6, 18.6, 0.5, SASH, 0.16);
    for (const d of [14.4, 19.5]) pen.fill(at(d) - 0.12, at(d) + 0.12, 8.2, 17.2, SASH);
    door(20.3);
    board(11.3);
    for (let i = 0; i < 7; i++) berths(pen, at(29.7 + 9.2 + i * 13.17), at(29.7 + 9.2 + i * 13.17) + (i % 2 ? 0.4 : 6.4));
    pen.text(`クハネ583-${livery.number}`, L * 0.52, 9.6, 0.95, '#3f4a55');
  } else {
    pen.fill(0, L, y0, y1, blue);
    if (kind === 'motor') {
      door(0.4);
      board(6.9);
      pen.pane(at(15.4), at(11.4), 13.4, 18.3, 0.6, SASH, 0.14);
      for (let i = 0; i < 7; i++) {
        const d = 18.8 + i * 13.17;
        berths(pen, at(d + 9.2), at(d + ([0, 1, 3, 5].includes(i) ? 8.9 : 3)), i > 0 && i < 5 ? undefined : [19]);
      }
      pen.louvre(at(114.4), at(110.1), 13.4, 16.4, 9, shade(blue, 0.5), shade(blue, 1.25));
      pen.louvre(at(114.4), at(110.1), 8.4, 11, 8, shade(CREAM_1, 0.6), CREAM_1);
      pen.pane(at(118.9), at(116.6), 17.4, 20.4, 0.6, SASH, 0.14);
    } else {
      door(0.9);
      board(8.6);
      pen.seam(at(16.4), at(12.4), 8.8, 19.2, shade(blue, 0.5), 0.16);
      pen.pane(at(15.9), at(12.9), 14.2, 18.2, 0.5, SASH, 0.14);
      for (let i = 0; i < 7; i++) berths(pen, at(35.3 + i * 13.17), at(35.3 + i * 13.17) + (i % 2 ? 6.4 : 0.4));
      for (const d of [117.9, 126.3]) pen.pane(at(d + 4.5), at(d), 18, 19.8, 0.5, SASH, 0.14);
    }
    pen.text(`${kind === 'motor' ? 'モハネ582' : 'サハネ581'}-${livery.number}`, L * 0.5, 9.6, 0.95, '#3f4a55');
  }
}

/** Coolers in a row on the roof, each with a lower air intake behind it. */
function coolers583(kit: Assembly, L: number, from: number, count: number): void {
  for (let i = 0; i < count; i++) {
    const x = L / 2 - from - i * 13.3;
    kit.add(M.light, slabUp([[x - 3.75, 26], [x + 3.75, 26], [x + 3.2, 28.3], [x - 3.2, 28.3]], 4.2));
    for (const z of [-4.22, 4.22]) kit.add(M.grille, box(3.4, 1, 0.1, x - 0.2, 27.3, z));
    kit.add(M.light, box(4, 1.5, 5.4, x - 6.7, 26.9, 0));
  }
}

export function jnr583(kind: string, livery: Livery): Car {
  const cab = kind === 'cab';
  const L = cab ? 137 : 133.3;
  const blue = paint(livery.body);
  const under = (kit: Assembly): void => {
    kit.add(M.dark, box(L - (cab ? 26 : 14), 0.8, 5, cab ? -5 : 0, 7.2, 0), tank(cab ? -20 : -4, 13, 0, 2.3, 4.2));
    for (const z of [-5.2, 5.2]) {
      kit.add(M.dark, hung(8, 6.6, z, 4.4, 4.8, 6.8), hung(16, 6.6, z, 4.4, 5, 6.8), hung(-34, 10, z, 4.4, 4.8, 6.8), hung(27, 7, z, 4, 3.6, 6.8));
    }
    coupler(kit, -L / 2, -1);
  };
  if (!cab) {
    return buildCar({
      length: L,
      shape: kind === 'motor' ? LOW_583 : S583,
      roof: paint(ROOF_583),
      side: (pen) => side583(pen, livery, kind),
      end: (pen) => plainEnd(pen, CREAM_1),
      fit: (kit) => {
        under(kit);
        coupler(kit, L / 2, 1);
        if (kind !== 'motor') {
          coolers583(kit, L, 10, 9);
          return;
        }
        // the roof is at its full height only in the middle, between two pantographs
        const arch = (s: Shape): [number, number][] => Array.from({ length: 25 }, (_, i) => s.half * Math.cos((Math.PI * i) / 24)).map((z) => [z, roofAt(s, z)]);
        const [front, back] = [L / 2 - 26.5, L / 2 - 82.5];
        const [high, low] = [arch(S583), arch(LOW_583)];
        kit.add(paint(ROOF_583), prism(high, back, front), ruled(low, high, () => front + 5.5, front), ruled(low, high, () => 5.5 - back, -back).rotateY(Math.PI));
        coolers583(kit, L, 31.5, 4);
        for (const d of [11.5, 95]) diamond(kit, L / 2 - d, 23.6, 8.6, 7.4);
        for (const [from, to] of [[1.5, 21.5], [87, 131.5]]) {
          for (const z of [-7.2, 7.2]) kit.add(M.dark, box(to - from, 0.25, 1, L / 2 - (from + to) / 2, 24.1, z));
        }
        // the breaker and its insulators
        for (const [d, z] of [[104, 0], [109, 2.4], [109, -2.4], [114, 0], [119, 1.6], [122, 1.6], [125, 1.6], [128, 1.6], [2, 2], [4, 2]]) kit.add(M.insulator, rod(0.62, 2, 'y', L / 2 - d, 24.7, z, 10, 0.5));
        kit.add(M.steel, rod(0.3, 10, 'x', L / 2 - 123.5, 26, 1.6, 8), rod(0.3, 12, 'x', L / 2 - 109, 25.9, 0, 8));
        kit.add(M.light, box(4.6, 1.2, 3.4, L / 2 - 118, 24.4, -3.4), rod(0.85, 3, 'x', L / 2 - 26, 27, 2.6, 12), rod(0.85, 3, 'x', L / 2 - 81, 27, 2.6, 12));
      },
    });
  }
  return buildStreamliner({
    length: L,
    px: 14,
    endWall: CREAM_1,
    stations: NOSE_583,
    side: (pen) => side583(pen, livery, kind),
    fit: (kit, hull) => {
      const x = L / 2;
      coolers583(kit, L, 31.6, 8);
      under(kit);
      // the windscreen: two flat panes that meet at the middle and lean back to the corners of the cab
      const sill: Corner[] = [[1.8, 0, 21.7], [7.6, 9.45, 21.35], [8.6, 7.65, 25.1], [5.2, 0, 25.55]];
      for (const side of [-1, 1] as const) {
        kit.add(M.light, facet(L, sill, side));
        kit.add(DARK_GLASS, facet(L, sill, side, 0.32, 0.06));
        // the roof between the panes and the cab behind them
        kit.add(paint(ROOF_583), facet(L, [[5, 0, 25.55], [8.6, 7.75, 25.05], [8.7, 5.4, 25.65]], side), facet(L, [[5, 0, 25.55], [8.7, 5.4, 25.65], [8.7, 0, 25.85]], side));
      }
      kit.add(M.light, rod(1, 1.7, 'x', x - 6.6, 27.2, 0, 18), rod(0.3, 2, 'x', x - 8.4, 27.2, 0, 16, 0.95), box(1.6, 1.4, 1, x - 7, 26, 0));
      kit.lamp('head', 0.82, x - 5.7, 27.2, 0);
      kit.add(M.light, rod(0.62, 2.6, 'y', x - 11.6, 27.2, 0, 12, 0.5), rod(0.3, 1.9, 'y', x - 21, 27, 2.2, 8));

      // the doors for walking through, with the emblem and the name of the train on them
      const line = paint('#a8926a');
      for (const a of [-5.05, 0, 5.05]) kit.add(line, hull.onFront([[a - 0.07, 6.6], [a + 0.07, 6.6], [a + 0.07, a ? 20.9 : 13.2], [a - 0.07, a ? 20.9 : 13.2]]));
      kit.add(M.brass, hull.onFront(mirrored([[0, 17.3], [3.3, 19.2], [0, 18.5]])));
      kit.add(M.bright, hull.onFront(mirrored([[0.12, 17], [2.7, 18.7], [0.9, 18.05]])));
      const mark = (pen: FacePen): void => {
        pen.round(-2.5, 2.5, 0, 3.2, 0.6, '#30363a');
        pen.round(-2.25, 2.25, 0.25, 2.95, 0.45, '#f4f1e6');
        pen.text(livery.blind ?? '', 0, 1.75, 1.5, '#24407c', 4);
        pen.text(livery.id.toUpperCase(), 0, 0.62, 0.42, '#24407c');
      };
      kit.sign(5, 3.2, mark, (board) => board.translate(x + 0.1, 14.3, 0));
      for (const side of [-1, 1] as const) {
        kit.add(blue, hull.onFront([[5.35, 8.9], [8.6, 8.9], [8.6, 13.9], [5.35, 13.9]].map(([a, y]) => [side * a, y] as const)));
        const spot = (a: number, y: number, r: number, hole?: number) => hull.onFront(oval(side * a, y, r), hole ? oval(side * a, y, hole) : undefined);
        kit.add(paint(shade(CREAM_1, 0.86)), spot(7.75, 15.6, 1.25, 0.95));
        kit.add(M.light, rod(1.34, 1, 'x', x - 1, 12.66, side * 7.75, 22), rod(1.12, 1, 'x', x - 1, 10.15, side * 7.75, 22));
        kit.lamp('head', 1.06, x - 0.55, 12.66, side * 7.75);
        kit.lamp('tail', 0.78, x - 0.65, 10.15, side * 7.75);
        // steps to stand on
        for (const y of [7.9, 19.5]) {
          const [a, b] = [side * 5.3, side * 9];
          kit.add(M.light, hull.onFront([[Math.min(a, b), y], [Math.max(a, b), y], [Math.max(a, b), y + 0.42], [Math.min(a, b), y + 0.42]]).translate(0.2, 0, 0));
        }
      }
      // plough and coupler
      const bow = (tip: number, half: number): [number, number][] => {
        const right: [number, number][] = [[x - tip, 0], [x - tip - 0.5, half * 0.6], [x - tip - 1.9, half * 0.9], [x - tip - 4.4, half], [x - 8.4, half]];
        return [...right, ...right.slice(1).reverse().map(([a, z]): [number, number] => [a, -z])];
      };
      kit.add(M.light, tapered(bow(0.2, 8.4), bow(1.4, 7.8), 1.3, 4.4));
      kit.add(M.dark, box(4, 1.6, 12, x - 3.4, 5.4, 0), box(2.6, 2.2, 2.4, x + 0.5, 5.2, 0));
      kit.add(blue, box(1.2, 0.5, 9, x - 0.5, 6.4, 0));
    },
  });
}

// ---------------------------------------------------------------------------
// 285 series "Sunrise Express", a double-deck sleeping train. Every window of
// the two-storey part has the same width and pitch; between the bogies the
// body hangs down almost to the rail.

const FULL_285 = st(21, 27.27, 5.5, 9.78, 15, 3.2, 1.1);
const NOSE_285 = [
  // the lamps bulge out under an upright face, over which the windscreen leans back into a domed roof
  st(0, 10.6, 5.6, 5.3, 8, 5, 0),
  st(0.25, 13.5, 5.5, 6, 8.4, 6, 0),
  st(0.55, 20.4, 5.5, 6.7, 9.5, 9, 0.1),
  st(1.1, 21.3, 5.5, 7.6, 10.5, 9, 0.1),
  st(2, 21.9, 5.5, 8.6, 14, 7, 0.1),
  st(2.9, 22.7, 5.5, 9.2, 18.5, 3.2, 0.1),
  st(4.1, 23.8, 5.5, 9.55, 20.4, 2.2, 0.1),
  st(6.3, 25.4, 5.5, 9.73, 20.2, 2.2, 0.2),
  st(10, 26.6, 5.5, 9.78, 18.5, 2.5, 0.5),
  st(15, 27.2, 5.5, 9.78, 16.5, 2.9, 0.8),
  FULL_285,
];
const MIST = '#ead8b2';
const SUNRISE_GOLD = '#c08e2a';
const ROOF_285 = '#8d8c84';

/** The rising sun behind strips of mist, with the name under it. */
function sunrise(pen: Pick<FacePen, 'poly' | 'fill' | 'text'>, x: number, y: number, r: number, words: number): void {
  for (let i = 0; i < 10; i++) {
    const up = 0.92 - i * 0.2;
    const wide = r * Math.sqrt(1 - Math.min(Math.abs(up), 0.96) ** 2);
    pen.fill(x - wide, x + wide, y + up * r * 0.56 - 0.13 + i * 0.006, y + up * r * 0.56 + 0.1 - i * 0.006, '#9c2d43');
  }
  pen.text('SUNRISE EXPRESS', x, y - r * 0.86, words, '#8a5a3c', r * 3.1);
}

function side285(pen: SidePen, livery: Livery, kind: string): void {
  const L = pen.width;
  const red = livery.body;
  const cab = kind === 'cab';
  const at = (d: number): number => L - d;
  const seam = '#8f8058';
  pen.fill(0, L, pen.low, pen.high, MIST);
  pen.poly([[0, 15.4], [cab ? at(42.4) : L, 15.4], [cab ? at(40.2) : L, 26], [0, 26]], red);
  pen.fill(0, cab ? at(42.4) : L, 15.2, 15.65, SUNRISE_GOLD);
  pen.fill(0, cab ? at(24) : L, 25.9, pen.high, ROOF_285);
  const window = (d: number, y0: number, y1: number, wide = 7.75): void => pen.pane(at(d + wide), at(d), y0, y1, 0.7, '#3a3f42', 0.12);
  const upper = (d: number): void => window(d, 19.3, 24.9);
  const lower = (d: number): void => window(d, 6.6, 11.6);
  const middle = (d: number): void => window(d, 11.5, 15.9);
  const door = (d: number): void => {
    pen.seam(at(d + 5), at(d), 6.2, 20.4, shade(red, 0.6), 0.16);
    pen.pane(at(d + 3.4), at(d + 1.5), 12.4, 19.5, 0.4, '#3a3f42', 0.12);
    pen.fill(at(d + 5), at(d), 5.9, 6.25, '#d6a52c');
  };
  const board = (d: number): void => {
    pen.pane(at(d + 4), at(d), 17.6, 21.2, 0.4, '#3a3f42', 0.12);
    pen.fill(at(d + 3.8), at(d + 0.2), 17.8, 21, '#2a2624');
    pen.text(livery.blind ?? '', at(d + 2), 18.7, 1.1, '#e9e6da', 3.2);
    pen.text('サンライズ', at(d + 2), 20.2, 0.7, '#e0803a', 3.2);
  };
  if (cab) {
    pen.fill(at(35.7), L, pen.low, 6.6, red);
    // the windscreen wraps round the corners; behind it there is a leaf-shaped quarter window
    pen.poly([[at(0.75), 21.35], [at(3), 21.4], [at(7.1), 21.9], [at(5.8), 24.7], [at(6.5), 25.6], [at(6.5), 30], [at(0.75), 30]], '#39464c');
    pen.poly([[at(8), 22.2], [at(10.8), 22.6], [at(11.8), 23.1], [at(11.2), 23.8], [at(9.5), 24.6], [at(7.7), 25.1], [at(6.8), 25.15]], '#4b5a61');
    pen.seam(at(23), at(18.4), 6.6, 20, seam, 0.18);
    pen.pane(at(21.6), at(19.6), 13, 18.9, 0.4, '#3a3f42', 0.12);
    for (const d of [18, 23.5]) pen.fill(at(d) - 0.1, at(d) + 0.1, 8.4, 17, SASH);
    window(30.1, 11.8, 17.5, 8.5);
    pen.quiet(at(39.5), at(29.5), 18, 22.6);
    sunrise(pen, at(34.4), 20.4, 2.5, 1.3);
    for (let i = 0; i < 6; i++) upper(45.7 + i * 13.5);
    for (let i = 0; i < 5; i++) lower(45.7 + i * 13.5);
    middle(113.2);
    door(123.9);
    board(136.8);
    pen.text(`クハネ285-${livery.number}`, at(33), 8.2, 0.9, '#4a4438');
  } else if (kind === 'motor') {
    pen.pane(at(40), at(24.3), 14, 20.9, 0.5, '#3a3f42', 0.14);
    pen.fill(at(32.4), at(32), 14, 20.9, '#3a3f42');
    for (let i = 0; i < 5; i++) upper(44.2 + i * 13.5);
    for (let i = 0; i < 5; i++) middle(44.2 + i * 13.5);
    door(112.2);
    board(133.9);
    pen.text(`モハネ285-${livery.number}`, at(28), 7.6, 0.9, '#4a4438');
  } else {
    window(3.7, 11.4, 17, 8.2);
    for (const d of [17.2, 38.1, 51.6, 65.1, 78.6, 92.1, 105.6]) upper(d);
    for (const d of [17.2, 105.6]) middle(d);
    for (let i = 0; i < 5; i++) lower(38.1 + i * 13.5);
    door(118.8);
    board(133.8);
    pen.text(`サハネ285-${livery.number}`, at(27), 8, 0.9, '#4a4438');
  }
}

/** The low floor between the bogies, from `d0` to `d1` behind the front end, its ends cut away for the wheels. */
function belly285(kit: Assembly, L: number, d0: number, d1: number): void {
  const plan = (grow: number, half: number): [number, number][] => [
    [L / 2 - d0 - 3.4 + grow, half],
    [L / 2 - d0 - 3.4 + grow, -half],
    [L / 2 - d1 + 3.4 - grow, -half],
    [L / 2 - d1 + 3.4 - grow, half],
  ];
  kit.add(paint(MIST), tapered(plan(-1.4, 6), plan(0, 7.9), 1.3, 2.7), tapered(plan(0, 7.9), plan(3.4, 8.72), 2.7, 5.55));
}

export function sunrise285(kind: string, livery: Livery): Car {
  const cab = kind === 'cab';
  const L = cab ? 141.6 : 138.7;
  const red = paint(livery.body);
  return buildStreamliner({
    length: L,
    px: 14,
    endWall: MIST,
    stations: cab ? NOSE_285 : [{ ...FULL_285, d: 0 }],
    side: (pen) => side285(pen, livery, kind),
    fit: (kit, hull) => {
      const x = L / 2;
      // the machines sit in low covers over the bogies
      const cover = (d0: number, d1: number): void => {
        kit.add(paint(ROOF_285), slabUp([[x - d0, 26.4], [x - d0 - 2.6, 27.9], [x - d1 + 2.6, 27.9], [x - d1, 26.4]], 5.6));
        for (const z of [-5.65, 5.65]) for (let i = 0; i < 6; i++) kit.add(M.grille, box(2, 0.6, 0.1, x - d0 - 4.6 - i * ((d1 - d0 - 9.2) / 5), 27.2, z));
      };
      if (cab) cover(24, 46);
      else cover(1.5, 26);
      cover(L - 25, L - 1.5);
      if (kind === 'motor') singleArm(kit, x - 102, 27.2, -1, 6.6);
      for (const z of [-0.9, 0.9]) kit.add(M.roof, box(cab ? 62 : 70, 0.35, 0.5, cab ? -9 : 0, 27.35, z));

      if (kind === 'motor') {
        kit.add(M.dark, box(L - 60, 0.8, 5, 0, 6, 0));
        for (const z of [-5.3, 5.3]) {
          for (const [middle, long, tall] of [[20, 9, 4.2], [8.6, 9.6, 4], [-3, 8, 4], [-14, 9, 3.8], [-25, 7, 4.2]] as const) kit.add(M.dark, hung(middle, long, z, 4.6, tall, 5.7));
        }
      } else if (cab) belly285(kit, L, 35.7, 110.6);
      else belly285(kit, L, 29.1, 105.4);
      coupler(kit, -x, -1, 5.2);
      if (!cab) {
        coupler(kit, x, 1, 5.2);
        return;
      }

      const strip = (a0: number, y0: number, a1: number, y1: number): THREE.BufferGeometry => hull.onFront([[a0, y0], [a1, y0], [a1, y1], [a0, y1]]);
      // the double door, and the emblem across both its leaves
      const leaf = (grow: number): [number, number][] => rounded(-5 - grow, 5 + grow, 6.65 - grow, 20.6 + grow, 0.7);
      kit.add(paint('#8f8058'), hull.onFront(leaf(0.06), leaf(-0.06)), strip(-0.06, 6.65, 0.06, 20.6));
      kit.sign(9.2, 5.6, (pen) => {
        pen.fill(-4.6, 4.6, 0, 5.6, MIST);
        pen.fill(-0.06, 0.06, 0, 5.6, '#8f8058');
        pen.quiet(-4.6, 4.6, 0, 5.6);
        sunrise(pen, 0, 3.6, 2.9, 1.3);
      }, (board) => board.rotateZ(0.0435).translate(x - 0.3, 16.9, 0));
      kit.add(M.black, strip(-0.14, 21.6, 0.14, 25.2), hull.onFront(oval(0, 26.3, 0.95, 0.26)), strip(-2.6, 5.62, 2.6, 6.2));
      for (const side of [-1, 1] as const) {
        const spot = (a: number, y: number, rx: number, ry: number): THREE.BufferGeometry => hull.onFront(oval(side * a, y, rx, ry));
        kit.add(M.black, spot(6.3, 8.8, 0.95, 0.95), spot(8.45, 8.95, 0.87, 0.95));
        kit.add(paint('#d9b83c', 'bare'), spot(6.3, 8.8, 0.6, 0.62).translate(0.06, 0, 0));
        kit.lens('head', spot(8.45, 8.95, 0.56, 0.64).translate(0.08, 0, 0));
        const lamps = (a0: number, a1: number, y0: number, y1: number): THREE.BufferGeometry => strip(Math.min(side * a0, side * a1), y0, Math.max(side * a0, side * a1), y1);
        kit.add(M.black, lamps(5.6, 9.1, 6.9, 7.65));
        kit.lens('tail', lamps(5.9, 8.8, 7.07, 7.48).translate(0.07, 0, 0));
        // half of the plough, with a lip along its foot: the coupler looks out between the two
        const half = (points: [number, number][]): [number, number][] => points.map(([d, a]) => [x - d, side * a]);
        const [top, waist, foot] = [
          half([[0.9, 4], [1.7, 7.4], [3.1, 8.9], [9.6, 9.3], [9.6, 7.8], [3.4, 4]]),
          half([[0.8, 3.8], [1.5, 7.2], [2.9, 8.7], [7.9, 9], [7.9, 7.6], [2.8, 3.8]]),
          half([[-0.5, 3.1], [0.2, 6.6], [1.8, 8.2], [6.2, 8.6], [6.2, 7.4], [2.2, 3.1]]),
        ];
        kit.add(red, tapered(waist, top, 2.7, 5), tapered(foot, waist, 1.5, 2.7));
        // a wiper at rest
        kit.add(M.steel, hull.onFront([[side * 2.6, 22.1], [side * 2.75, 22.1], [side * 5.1, 23.3], [side * 5.05, 23.45]]), hull.onFront([[side * 3.3, 22.9], [side * 6.6, 23.2], [side * 6.6, 23.36], [side * 3.3, 23.06]]));
      }
      kit.add(M.dark, box(2.4, 1.4, 12, x - 4, 4.9, 0));
      kit.add(M.light, box(2.6, 2.7, 2.8, x + 0.3, 5, 0), box(2, 2.7, 3.7, x + 0.1, 2.4, 0));
      for (const y of [1.8, 3]) kit.add(M.light, rod(0.52, 2.6, 'z', x + 1.1, y, 0, 12));
    },
  });
}

// ---------------------------------------------------------------------------
// E353 series "Azusa". The front was measured from three photographs at once.
// Its black mask is set back between two white cowls, whose violet edges lean
// from the shoulders of the roof down and forwards to the foot of the plough.

const FULL_353 = st(15.4, 23.75, 5.95, 9.73, 19, 5, 0.8);
const STREAM_BLACK = '#4b4f5c';
const ALPINE_WHITE = '#f4f3ee';
const ROOF_353 = '#a3a7ab';
const side353 = table(...halfSection(FULL_353).map(([z, y]): [number, number] => [y, z]));

/** The edge between mask and cowl, and the one between violet and white on the cowl, from the foot of the plough to the roof. */
const EDGE_353: Corner[] = [
  [0.15, 4.65, 1.27], [0.3, 5, 3], [0.95, 5.5, 5.95], [1.5, 5.85, 7.8], [2.25, 6.25, 9.8], [3.1, 6.65, 11.8], [3.95, 7.05, 13.8], [4.9, 7.4, 15.7],
  [6, 7.74, 17.7], [7.4, 7.92, 19.7], [8.25, 7.98, 20.7], [9.3, 8.05, 21.6], [11.05, 8.11, 22.55], [12.7, 8.05, 23.05], [15.4, 7.9, 23.36],
];
const VIOLET_353: Corner[] = [
  [0.3, 4.85, 1.27], [0.65, 5.45, 3], [1.25, 6.1, 5.95], [1.95, 6.75, 7.8], [2.75, 7.3, 9.8], [3.7, 7.81, 11.7], [4.65, 8.36, 13.6], [5.7, 8.8, 15.4],
  [6.95, 9.1, 17.2], [8.8, 9.33, 19], [10.1, 9.42, 20], [11.9, 9.5, 20.9], [13.6, 9.58, 21.35], [14.6, 9.62, 21.5], [15.4, 9.64, 21.55],
];
const edge353 = [0, 1].map((k) => table(...EDGE_353.map((p): [number, number] => [p[2], p[k]])));

/** The mask as seen from in front: a door that is slightly bowed, a rounded post beside it, and the cheek that runs back to the cowl. */
const mask353 = (a: number, y: number): number => {
  const middle = table([5.9, 0], [7.4, 0.05], [11.2, 0.3], [15.9, 0.6], [21.8, 0.9])(y);
  const door = table([5.9, 0.42], [21.8, 1.5])(y);
  if (a <= 4.45) return middle + (door - middle) * (a / 4.45) ** 2;
  const [d1, a1] = [edge353[0](y), edge353[1](y)];
  const [post, at] = [table([5.9, 0.95], [8, 1], [20, 1.42], [21.8, 1.55])(y), Math.min(5.65, a1 - 0.03)];
  return a <= at ? door + ((post - door) * (a - 4.45)) / (at - 4.45) : post + ((d1 - post) * (a - at)) / (a1 - at);
};
const front353: Surface = (a, y) => [mask353(a, y), a, y];

const MASK_353 = net([
  ...[5.95, 7.8, 9.8, 11.8, 13.8, 15.7, 17.7, 19.7, 20.8, 21.35].map((y): Corner[] => {
    const outer = edge353[1](y);
    const post = Math.min(5.65, outer - 0.03);
    return [0, 1.6, 3.2, 4.45, 5.1, post, ...[1, 2, 3].map((k) => post + ((outer - post) * k) / 3)].map((a) => [mask353(a, y), a, y]);
  }),
  [[0.9, 0, 21.6], [0.95, 1.6, 21.6], [1.15, 3.2, 21.62], [1.47, 4.45, 21.66], [1.68, 5.1, 21.7], [2, 5.65, 21.78], [4.2, 6.9, 22.15], [7.8, 7.8, 22.45], [11.05, 8.11, 22.55]],
  [[0.9, 0, 21.85], [0.95, 1.6, 21.87], [1.2, 3.2, 21.9], [1.6, 4.45, 21.97], [1.9, 5.1, 22.03], [2.4, 5.75, 22.18], [4.9, 6.95, 22.85], [9.5, 7.72, 23.36], [15.4, 7.9, 23.36]],
]);

/** The cab on top, from the windscreen back to where it sinks into the roof: across it from the centre line outwards. */
const DOME_353 = net([
  [[0.9, 0, 21.85], [0.95, 1.6, 21.87], [1.2, 3.2, 21.9], [1.6, 4.45, 21.97], [2.2, 5.5, 22.1]],
  [[3, 0, 23.55], [3.05, 1.6, 23.53], [3.3, 3.2, 23.45], [3.8, 4.6, 23.2], [3.6, 6.4, 22.55]],
  [[5, 0, 24.95], [5.05, 1.6, 24.9], [5.3, 3.2, 24.75], [5.7, 4.7, 24.4], [6.3, 7.25, 23.05]],
  [[6.9, 0, 25.9], [6.9, 1.6, 25.85], [7, 3.2, 25.65], [7.3, 4.7, 25.2], [10, 7.75, 23.38]],
  [[10, 0, 26.5], [10, 1.6, 26.42], [10, 3.3, 26.15], [10.3, 5.2, 25.3], [12.5, 7.86, 23.38]],
  // behind V-shaped tails at either side the middle sinks sooner
  ...([[15, 26.85, 26.8, 26.55, 25.6], [20, 26.85, 26.8, 26.65, 26.05], [25, 26.3, 26.4, 26.5, 26.05], [30, 25.3, 25.5, 25.9, 25.7], [34, 24.4, 24.6, 25.1, 25.05], [38.5, 23.75, 23.75, 23.8, 23.7]] as const).map(
    ([d, ...tops]): Corner[] => [...tops.map((y, i): Corner => [d, [0, 1.6, 3.4, 5.4][i], y]), [d, 7.9, 23.34]],
  ),
]);

/** Down the side from the cowl's white edge: at height y, a share `s` of the way back to where the body is at its full width. */
const cowl353 = (from: Corner, s: number, y: number, back = 15.4): Corner => {
  const full = y < 5.95 ? side353(5.95) - (5.95 - y) * 0.12 : side353(y);
  const d = from[0] + (back - from[0]) * s;
  return [d, from[1] + (full - from[1]) * (1 - (1 - (d - from[0]) / Math.max(15.4 - from[0], 0.01)) ** 4), y];
};

/** "E353" in strokes, with a point at either end. */
function emblem353(pen: Pick<FacePen, 'line'>, x: number, y: number, wide: number, color: string): void {
  const k = wide / 6.7;
  const strokes: [number, number][][] = [
    [[-1.8, 0.45], [-2.8, 0.45], [-3.3, 0], [-2.8, -0.45], [-1.8, -0.45]], [[-3.2, 0], [-2, 0]],
    [[-1.6, 0.45], [-0.25, 0.45], [-0.25, -0.45], [-1.6, -0.45]], [[-1.45, 0], [-0.25, 0]],
    [[1.5, 0.45], [0.15, 0.45], [0.15, 0.05], [1.4, 0.05], [1.4, -0.45], [0.05, -0.45]],
    [[1.75, 0.45], [2.8, 0.45], [3.3, 0], [2.8, -0.45], [1.75, -0.45]], [[1.95, 0], [3.2, 0]],
  ];
  for (const stroke of strokes) pen.line(stroke.map(([a, b]) => [x + a * k, y + b * k]), 0.19 * k, color);
}

function paint353(pen: SidePen, livery: Livery, kind: string): void {
  const L = pen.width;
  const cab = kind === 'cab';
  const at = (d: number): number => L - d;
  const seam = '#a9acb4';
  pen.fill(0, L, pen.low, pen.high, ALPINE_WHITE);
  pen.fill(0, L, 21.55, pen.high, livery.body);
  pen.fill(0, L, 23.36, pen.high, ROOF_353);
  /** The black band round the windows, pointed at both ends. */
  const frame = (nose: number, end: number): void =>
    pen.poly([[at(nose), 14.9], [at(nose + 1.5), 17.65], [at(end - 0.5), 17.65], [at(end), 14.9], [at(end - 0.5), 12.05], [at(nose + 1.9), 12.05]], '#30343a');
  /** The windows of second class: a single one at one end of the band, pairs in the rest. */
  const band = (nose: number, single: number, first: number, count: number, end: number): void => {
    frame(nose, end);
    pen.pane(at(single + 5.3), at(single), 12.55, 17.25, 0.2, GASKET, 0);
    for (let i = 0; i < count; i++) pen.pane(at(first + 10.5 + i * 12.8), at(first + i * 12.8), 12.55, 17.25, 0.2, GASKET, 0);
  };
  const door = (d: number, wide: number, glass: [number, number, number, number]): void => {
    pen.seam(at(d + wide), at(d), 7.65, 19.9, seam, 0.18);
    pen.round(at(glass[1]), at(glass[0]), glass[2], glass[3], 0.25, '#30343a');
  };
  const board = (d: number): void => {
    pen.round(at(d + 3.7), at(d), 19.4, 20.4, 0.15, '#30343a');
    pen.text(livery.blind ?? '', at(d + 1.85), 19.9, 0.75, '#f0a04a', 3.3);
  };
  if (cab) {
    pen.fill(at(15.5), at(15.38), pen.low, 21.55, seam); // where the front is joined on
    pen.fill(at(15.5), at(15.38), 21.55, 23.36, shade(livery.body, 0.7));
    door(15.6, 4.1, [16.7, 19.2, 14.55, 18.6]);
    for (const d of [15.1, 20.2]) pen.fill(at(d) - 0.12, at(d) + 0.12, 9, 16.2, '#8d9096');
    door(21.7, 5.6, [22.4, 25.1, 11.1, 18.85]);
    emblem353(pen, at(33.2), 14.75, 4.8, '#3b3f4a');
    pen.quiet(at(36), at(30.5), 13.8, 15.7);
    board(42.1);
    band(38.5, 40.5, 48.2, 7, 136.3);
  } else if (kind === 'green') {
    // first class in one half of the car, with four wide pairs of windows, and hardly a window in the other
    pen.fill(0, L, 14.5, 15.3, '#30343a');
    frame(2.5, 66.4);
    for (const d of [4.3, 19.8, 35.3, 50.8]) {
      pen.pane(at(d + 13.4), at(d), 12.55, 17.25, 0.2, GASKET, 0);
      pen.fill(at(d + 6.85), at(d + 6.6), 12.55, 17.25, '#30343a');
    }
    pen.round(at(97.6), at(94.3), 13.1, 17.7, 0.25, '#30343a');
    clover(pen, at(101.3), 20, 1.6, 1.8);
    door(103.2, 6.1, [105.7, 108.8, 11.1, 18.85]);
    board(119);
    pen.text(`サロE353-${livery.number}`, at(65.8), 8.1, 0.8, '#55585f');
    return;
  } else {
    pen.fill(0, L, 14.5, 15.3, '#30343a');
    band(3.4, 108.3, 5.8, 8, 116);
    door(122.6, 5.6, [124.2, 125.8, 11.1, 18.85]);
    board(107.5);
  }
  pen.text(kind === 'cab' ? `クハE352-${livery.number}` : `モハE353-${livery.number}`, L * 0.42, 8.3, 0.8, '#55585f');
}

/** The cooler: a long hood with a rounded top, sloping up at its front end. */
function hood353(kit: Assembly, x0: number, x1: number): void {
  const [half, base, rise] = [5.7, 23.5, 2.45];
  kit.add(M.light, dome(x0, x0 - 8.5, half, base, rise, 2), prism([[half, base], [half, 24.6], [4.7, 25.3], [2.7, 25.8], [0, 25.95], [-2.7, 25.8], [-4.7, 25.3], [-half, 24.6], [-half, base]], x1, x0 - 8.4));
  for (const z of [-5.75, 5.75]) for (const dx of [3, 6.6, 26, 29, 32]) kit.add(M.grille, box(2.3, 0.7, 0.1, x0 - 9.5 - dx, 24.1, z));
}

export function e353(model: string, livery: Livery): Car {
  const kind = plainModel(model);
  const cab = kind === 'cab';
  const L = cab ? 139.5 : 133.3;
  const white = paint(ALPINE_WHITE);
  return buildStreamliner({
    length: L,
    px: 14,
    endWall: ALPINE_WHITE,
    // the front is made of measured pieces: here the body only keeps out of their way
    stations: cab ? [st(0, 7.2, 7, 0.05, 7.1, 3, 0), st(4, 20, 7, 3.6, 12, 3, 0), st(15.3, 22, 7, 5.5, 12, 3, 0), FULL_353] : [{ ...FULL_353, d: 0 }],
    side: (pen) => paint353(pen, livery, kind),
    fit: (kit) => {
      const x = L / 2;
      const along = (d: number): number => x - d;
      const roof = paint(ROOF_353);
      kit.add(roof, prism([[7.9, 23.2], [7.85, 23.46], [6.4, 23.74], [0, 23.92], [-6.4, 23.74], [-7.85, 23.46], [-7.9, 23.2]], -x + 0.05, cab ? along(38) : x - 0.05));
      if (cab) hood353(kit, along(49.5), along(92));
      else hood353(kit, along(kind === 'green' ? 24 : 28), along(kind === 'green' ? 69.5 : 74));
      if (kind === 'motor') singleArm(kit, along(9), 23.6, 1, 8.8);
      for (const [d, z] of cab ? [[48.6, 4], [48.6, -4], [115, 4], [115, -4]] : [[90, 4], [90, -4], [126, 0]]) kit.add(M.light, rod(0.55, 1.9, 'y', along(d), 24.4, z, 10, 0.42));
      kit.add(M.dark, box(L - (cab ? 40 : 12), 0.8, 5, cab ? -14 : 0, 6.4, 0));
      for (const z of [-5.2, 5.2]) {
        for (const [middle, long, tall] of [[17, 13, 4], [2, 12, 4.2], [-12, 12, 4], [-25, 9, 3.6]] as const) kit.add(M.dark, hung(middle, long, z, 4.6, tall, 6.2));
      }
      coupler(kit, -x, -1, 5.2);
      if (!cab) {
        coupler(kit, x, 1, 5.2);
        return;
      }

      const [black, violet] = [paint(STREAM_BLACK), paint(livery.body)];
      const lip = net(EDGE_353.map((p, i): Corner[] => {
        const w = VIOLET_353[i];
        const swell = Math.max(0, (i - 8) / 6);
        return [p, [(p[0] + w[0]) / 2 - 0.12 * (1 - swell), (p[1] + w[1]) / 2 + 0.12 + swell * 0.11, (p[2] + w[2]) / 2 + swell * 0.34], w];
      }));
      const shares = [0, 0.1, 0.25, 0.45, 0.7, 1];
      const cowl = net(VIOLET_353.slice(2).map((p) => shares.map((s) => cowl353(p, s, p[2]))));
      kit.add(violet, ...loft(L, lip, [0, 14], [0, 2]));
      kit.add(white, ...loft(L, cowl, [0, 12], [0, 5]));
      kit.add(black, ...loft(L, MASK_353, [0, 11], [0, 8]), ...loft(L, DOME_353, [0, 10], [0, 4]));

      // the plough: its lower edge sweeps up to the bogie
      const foot = [[5.95, 12], [4.6, 11], [3.2, 9.7], [2.3, 8.7], [1.7, 7.4], [1.27, 5.6]].map(([y, back]): Corner[] => {
        const from: Corner = [table([1.27, 0.3], [3, 0.65], [5.95, 1.25])(y), table([1.27, 4.85], [3, 5.45], [5.95, 6.1])(y), y];
        return shares.map((s) => cowl353(from, s, y, back));
      });
      kit.add(white, ...loft(L, net(foot), [0, 5], [0, 5]));
      const slit = [5.72, 5.98].map((y): Corner[] => [[0.93, 5.49, y], ...shares.map((s) => cowl353([1.25, 6.1, y], s, y, 12))]);
      kit.add(M.black, ...loft(L, net(slit), [0, 1], [0, 6], 0.06));
      const inside: [number, number][] = [[0.95, 4.9], [1.8, 5.6], [3.5, 6.5], [6, 7.6], [9.5, 8.1]].map(([d, a]) => [along(d), a]);
      const plan = [...inside, ...[...inside].reverse().map(([px, z]): [number, number] => [px, -z])];
      kit.add(M.black, slab(plan.map(([px, z]) => [px, -z]), 2.9, 5.9));
      kit.add(black, tapered([[along(0.4), 4.7], [along(0.4), -4.7], [along(2), -4.7], [along(2), 4.7]], [[along(0.7), 4.7], [along(0.7), -4.7], [along(2), -4.7], [along(2), 4.7]], 1.35, 3.1));
      kit.add(M.dark, box(2.6, 2.4, 2.6, along(0.6), 5.7, 0), box(2.2, 1.6, 3.8, along(0.7), 3.75, 0));

      // the double door with the emblem, and the opening for the coupler
      const face = new FacePen(4.5, 5.95, 21.5, 24);
      face.fill(-4.5, 4.5, 5.95, 21.5, STREAM_BLACK);
      face.round(-2.8, 2.8, 5, 7.05, 0.4, '#26282d');
      if (isOpen(model)) {
        // both leaves are swung right round, and stand in front of the cheeks
        face.round(-4.3, 4.3, 7.6, 20.4, 0.4, '#2b2d33');
        const leaf = (side: number, y: number): [number, number][] => {
          const [hinge, edge] = [mask353(4.45, y), mask353(4.45, y) - 0.65];
          return [[along(hinge + 0.25), side * 4.35], [along(edge), side * 8.2], [along(edge - 0.3), side * 8.2], [along(hinge - 0.3), side * 4.35]];
        };
        for (const side of [-1, 1]) kit.add(black, tapered(leaf(side, 6), leaf(side, 19.6), 6, 19.6));
      } else {
        for (const a of [-4.4, 0, 4.4]) face.fill(a - 0.05, a + 0.05, 5.95, 21.5, '#22242a');
        emblem353(face, 0, 17.95, 6.7, '#eceef0');
        face.text('EAST JAPAN RAILWAY COMPANY', 1.7, 16.65, 0.42, '#c9ccd2', 3.2);
        face.quiet(-3.6, 3.6, 16.3, 19);
      }
      kit.paste(face.canvas, panel(L, mask353, 4.5, 5.95, 21.5));

      // lamps: a strip under the brow of the cheek, and an upright one beside the post
      const dark = paint('#2c2e35', 'bare');
      kit.add(dark, ...draped(L, front353, [[5.64, 8.1], [6.2, 10.6], [6.4, 19.4], [7.72, 20.5], [7.88, 21.3], [5.66, 20.5]], 0.03));
      for (const lens of draped(L, front353, [[5.72, 9], [6.1, 10.7], [6.24, 19], [5.76, 18.9]], 0.08)) kit.lens('head', lens);
      for (const lens of draped(L, front353, [[5.82, 19.7], [7.62, 20.85], [7.64, 21.15], [5.82, 20.3]], 0.08)) kit.lens('head', lens);
      for (const lens of draped(L, front353, [[5.82, 19.35], [7.6, 20.6], [7.62, 20.8], [5.82, 19.65]], 0.08)) kit.lens('tail', lens, true);

      // windows of the cab, each in a pale frame
      const glass = (outline: [number, number][], frame: [number, number][]): void => {
        kit.add(M.light, ...draped(L, DOME_353, frame, 0.04, 0.25));
        kit.add(PALE_GLASS, ...draped(L, DOME_353, outline, 0.09, 0.25));
      };
      glass([[0.15, 0], [0.15, 3.35], [1, 3], [2, 2.88], [2.85, 2.76], [2.9, 0]], [[0.08, 0], [0.08, 3.43], [1, 3.08], [2, 2.95], [2.92, 2.83], [2.97, 0]]);
      glass([[0.55, 3.93], [1, 3.52], [1.6, 3.27], [2.4, 3.17], [3.85, 3.1], [3.05, 3.9], [2, 3.9]], [[0.45, 3.98], [1, 3.44], [1.6, 3.18], [2.4, 3.08], [3.97, 3.02], [3.1, 3.97], [2, 3.97]]);
      kit.add(M.steel, ...draped(L, DOME_353, [[0.12, 0.9], [0.12, 1.02], [1.9, 0.5], [1.9, 0.38]], 0.16, 0.3), ...draped(L, DOME_353, [[0.75, 0.55], [0.75, 0.63], [2.55, 0.42], [2.55, 0.34]], 0.18, 0.3));
      kit.add(PALE_GLASS, ...draped(L, DOME_353, [[3.35, 3.86], [4.12, 3.12], [4.85, 3.14], [5.05, 3.86]], 0.07, 0.25));
      // the roof comes in from behind between the two tails of the cab
      kit.add(roof, ...draped(L, DOME_353, [[6.2, 0], [7.4, 1.27], [8.1, 2.3], [8.8, 3.3], [9.45, 4], [10, 4], [10, 0]], 0.05, 0.4));
    },
  });
}

// ---------------------------------------------------------------------------
// JR Kyushu 885 series "Kamome". The round white nose was measured from three
// photographs at once, the middle car from a fourth.

const FULL_885 = st(36, 22.9, 6.5, 9.7, 12.4, 6, 0.9);
const KAMOME_WHITE = '#f3f3ef';
const LINE_BLACK = '#33363a';
const side885 = table(...halfSection(FULL_885).map(([z, y]): [number, number] => [y, z]));

/** Above the seam at coupler height: from the lower edge out to the belt, up the flank to the line where the top begins, and over it to the crown. */
const RINGS_885 = ((): Corner[][] => {
  const nose: [number, number][] = [[5.35, 7.14], [5.5, 8.47], [5.42, 9.11], [5.2, 9.7], [4.78, 10.29], [4.24, 10.76], [3.46, 11.16], [2.55, 11.52], [1.3, 11.97], [0, 12.14]];
  const tip = ([d, wide, tall]: readonly [number, number, number]): Corner[] => nose.map(([a, y]) => [d, a * wide, 6.8 + (y - 6.8) * tall]);
  const row = (d: number, ...points: [number, number][]): Corner[] => points.map(([a, y]) => [d, a, y]);
  const rows = [
    tip([0.12, -0.2, -0.19]), tip([0, 0, 0]), tip([0.12, 0.2, 0.19]), tip([0.5, 0.4, 0.37]), tip([1.2, 0.62, 0.57]), tip([2.1, 0.82, 0.8]), tip([3.1, 1, 1]),
    row(5.5, [6.15, 7.04], [6.8, 9.5], [6.72, 10.44], [6.43, 11.23], [5.9, 11.97], [5.2, 12.56], [4.42, 13.15], [3.25, 13.54], [1.7, 13.92], [0, 14.05]),
    row(8, [6.88, 6.99], [7.9, 10.49], [7.82, 11.62], [7.5, 12.66], [6.93, 13.64], [6.12, 14.43], [5.2, 15.17], [3.65, 15.91], [1.9, 16.45], [0, 16.62]),
    row(12, [7.85, 6.94], [8.95, 11.72], [8.78, 13.3], [8.45, 14.73], [7.8, 15.86], [6.83, 16.74], [5.8, 17.68], [4.15, 18.62], [2.1, 19.31], [0, 19.5]),
    row(15, [8.35, 6.94], [9.4, 12.31], [9.25, 14.38], [8.95, 16.15], [8.3, 17.48], [7.22, 18.32], [6.1, 19.45], [4.35, 20.59], [2.2, 21.37], [0, 21.6]),
    row(17.7, [8.55, 6.8], [9.6, 12.5], [9.45, 15.37], [9.2, 17.73], [8.6, 19.16], [7.5, 19.66], [6.5, 20.88], [4.85, 21.72], [2.5, 22.41], [0, 22.65]),
    row(22.7, [8.75, 6.6], [9.7, 12.5], [9.57, 16.25], [9.38, 19.9], [8.75, 21.37], [7.5, 21.62], [6.85, 22.8], [5.1, 23.74], [2.65, 24.23], [0, 24.4]),
    row(28, [8.8, 6.5], [9.7, 12.41], [9.5, 16.45], [9.3, 20.78], [8.75, 22.06], [7.6, 22.41], [7.05, 23.69], [5.45, 24.62], [2.85, 25.17], [0, 25.33]),
    ...[36, 40].map((d) => row(d, ...[6.5, 12.4, 16.5, 20.6, 21.9].map((y): [number, number] => [side885(y), y]), [7.6, 22.5], [7.15, 23.8], [5.55, 24.72], [2.85, 25.31], [0, 25.5])),
  ];
  // one more on the far side of the centre line keeps the crown round
  return rows.map((line) => [...line, [line[8][0], -line[8][1], line[8][2]]]);
})();
const UPPER_885 = net(RINGS_885);
const [TIP_885, REAR_885] = [1, RINGS_885.length - 2];

/** Below that seam: the bowl under the nose and the panel ahead of the bogie, from the seam in to the centre line. */
const LOWER_885 = ((): Surface => {
  const nose: [number, number][] = [[5.35, 7.14], [4.98, 6.11], [4.2, 4.97], [3.1, 4.19], [1.6, 3.5], [0, 3.1]];
  const tip = ([d, wide, up, down]: readonly [number, number, number, number]): Corner[] => nose.map(([a, y], i) => [d, a * wide, 6.8 + (y - 6.8) * (i ? down : up)]);
  const row = (...points: [number, number, number][]): Corner[] => points;
  const rows = [
    tip([0.12, -0.2, -0.19, -0.2]), tip([0, 0, 0, 0]), tip([0.12, 0.2, 0.19, 0.2]), tip([0.5, 0.4, 0.37, 0.45]), tip([1.2, 0.62, 0.57, 0.69]), tip([2.1, 0.82, 0.8, 0.86]), tip([3.1, 1, 1, 1]),
    row([5.5, 6.15, 7.04], [5.5, 5.85, 6], [5.5, 5.2, 4.83], [5.5, 4.35, 3.84], [5.5, 3.4, 3.3], [5.5, 0, 3.15]),
    row([8, 6.88, 6.99], [8, 6.6, 5.91], [8, 5.9, 4.58], [8, 5, 3.5], [8, 4.1, 2.86], [8, 0, 2.75]),
    row([11.8, 7.8, 6.94], [11.8, 7.3, 5.76], [11.8, 6.5, 4.33], [11.8, 5.5, 3.15], [11.8, 4.55, 2.46], [11.8, 0, 2.4]),
    row([17.3, 8.5, 6.8], [17.25, 7.65, 5.66], [16, 6.9, 4.33], [15.55, 5.97, 3.25], [15.4, 4.95, 2.41], [15.4, 0, 2.36]),
  ];
  return net(rows.map((line) => [...line, [line[4][0], -line[4][1], line[4][2]]]));
})();

/** The scoop on each side of the coupler: its rim as seen from the side, and how far out its floor lies at each height. */
const RIM_885: [number, number][] = [[2.85, 5.75], [3, 6.05], [3.29, 6.14], [3.72, 6.12], [4.26, 5.96], [4.85, 5.72], [5.43, 5.5], [6.02, 5.24], [6.7, 4.95], [7.3, 4.65], [7.45, 4.5], [7.13, 4.33], [6.29, 4.12], [5.73, 4.12], [5.15, 4.22], [4.56, 4.41], [3.97, 4.64], [3.38, 4.95], [2.99, 5.31]];
const floor885 = table([4.1, 4.9], [4.5, 4.5], [4.95, 4.1], [5.4, 3.98], [5.85, 4.15], [6.18, 4.7]);
const inRim = (d: number, y: number): boolean => {
  let within = false;
  RIM_885.forEach(([d1, y1], i) => {
    const [d0, y0] = RIM_885[(i + RIM_885.length - 1) % RIM_885.length];
    if (y1 > y !== y0 > y && d < d0 + ((d1 - d0) * (y - y0)) / (y1 - y0)) within = !within;
  });
  return within;
};
const SCOOPED_885: Surface = (p, q) => {
  const [d, a, y] = LOWER_885(p, q);
  return [d, inRim(d, y) ? Math.min(a, floor885(y)) : a, y];
};

/** The gull in a ring, and the name under it. */
function gull(pen: Pick<FacePen, 'line'>, x: number, y: number, r: number, color: string): void {
  pen.line(oval(x, y, r, r, 24), r * 0.12, color);
  pen.line([[x - r * 1.35, y + r * 0.42], [x - r * 0.7, y + r * 0.38], [x - r * 0.25, y + r * 0.05], [x, y - r * 0.4], [x + r * 0.25, y + r * 0.05], [x + r * 0.7, y + r * 0.38], [x + r * 1.35, y + r * 0.42]], r * 0.2, color);
}

function paint885(pen: SidePen, livery: Livery, kind: string): void {
  const L = pen.width;
  const at = (d: number): number => L - d;
  const grey = '#8a8d90';
  const seam = '#b9bbba';
  const line = (from: number, to: number): void => {
    pen.fill(at(from), at(to), pen.low, 8, LINE_BLACK);
    pen.fill(at(from), at(to), 7.42, 7.74, livery.body);
  };
  const row = (from: number, count: number, pitch: number, wide: number): void => {
    for (let i = 0; i < count; i++) pen.pane(at(from + i * pitch + wide), at(from + i * pitch), 12.8, 16.95, 0.6);
  };
  /** The door with its long oval window; the white of it comes down over the line. */
  const door = (d: number): void => {
    pen.fill(at(d + 6.6), at(d - 0.4), 7.15, 8.1, KAMOME_WHITE);
    pen.line([[at(d + 6.2), 7.6], [at(d + 6.2), 18.7], [at(d + 5.5), 19.4], [at(d + 0.5), 19.4], [at(d), 18.7], [at(d), 7.6], [at(d + 6.2), 7.6]], 0.2, seam);
    pen.pane(at(d + 5.6), at(d + 3.3), 9.8, 18.3, 1.15, GASKET, 0.1);
  };
  const display = (d: number): void => {
    pen.round(at(d + 2.7), at(d), 16.75, 19.4, 0.15, LINE_BLACK);
    pen.text(livery.blind ?? '', at(d + 1.35), 18.1, 0.8, '#f0a04a', 2.3);
  };
  const mark = (d: number, y: number, size: number): void => {
    gull(pen, at(d), y, size, grey);
    pen.text('KAMOME', at(d), y - size * 1.9, size * 0.85, grey, size * 4.4);
    pen.quiet(at(d + size * 2.4), at(d - size * 2.4), y - size * 2.5, y + size * 1.2);
  };
  const company = (d: number): void => {
    pen.text('KYUSHU RAILWAY COMPANY', at(d), 8.9, 0.72, grey, 11);
    pen.quiet(at(d + 6), at(d - 6), 8.4, 9.4);
  };
  pen.fill(0, L, pen.low, pen.high, KAMOME_WHITE);
  if (kind === 'cab') {
    line(16, L);
    // black glass from a point at the front back over the crew's door
    pen.poly([[at(11.6), 13.92], [at(12), 14.12], [at(12.7), 14.36], [at(13.4), 14.74], [at(15.1), 15.62], [at(16.7), 16.38], [at(18.4), 17.1], [at(20), 17.76], [at(21.7), 18.32], [at(23.4), 18.79], [at(25), 19.22], [at(26.3), 19.42], [at(31.6), 19.47], [at(31.9), 19.2], [at(31.9), 14.4], [at(31.65), 14.17], [at(12), 13.9]], LINE_BLACK);
    pen.poly([[at(13.3), 14.2], [at(15.1), 15.2], [at(18.4), 16.72], [at(21.9), 17.9], [at(21.9), 14.2]], '#55616a');
    pen.round(at(28.35), at(25.4), 14.85, 18.65, 0.5, '#8d9499');
    pen.round(at(28.22), at(25.53), 14.98, 18.52, 0.42, '#46525a');
    gull(pen, at(30.3), 17.6, 0.62, '#c9b27a');
    pen.text('KAMOME', at(30.3), 16.6, 0.42, '#8b8573', 2);
    pen.quiet(at(31.5), at(29), 16, 18.6);
    pen.fill(at(29.85), at(24.35), 7.15, 8.1, KAMOME_WHITE);
    pen.line([[at(24.97), 14.1], [at(24.97), 8], [at(25.3), 7.75], [at(28.4), 7.75], [at(28.81), 8.1], [at(28.81), 14.1]], 0.16, '#55585c');
    pen.fill(at(28.3), at(25.4), 7.2, 7.42, grey);
    for (const d of [24.1, 29.45]) pen.round(at(d) - 0.25, at(d) + 0.25, 8.2, 14.2, 0.2, '#a6a8a8');
    pen.poly([[at(28.7), 10.5], [at(27.6), 11.3], [at(27.8), 11.6], [at(28.7), 12.1]], '#a6a8a8');
    // a crease from the nose to the door, with the name of the train along it
    const crease: [number, number][] = [[2.5, 8.17], [3.3, 8.5], [5.35, 9.45], [7.4, 10.24], [9.8, 11.03], [12.7, 11.82], [15.6, 12.42], [18.8, 12.92], [21.6, 13.2], [23.6, 13.3]];
    pen.line(crease.map(([d, y]) => [at(d), y]), 0.14, '#9a9c9c');
    pen.text('JR', at(22.9), 8.45, 0.85, '#a32638', 1.3);
    company(55.3);
    pen.text('1', at(34.3), 8.4, 1.75, livery.body);
    row(33.9, 4, 7.667, 6.15);
    pen.pane(at(72.75), at(67.3), 14.65, 19, 0.45);
    mark(78, 16.1, 0.85);
    door(79.6);
    display(87.8);
    row(93.8, 7, 6.5, 4.9);
    company(114);
  } else {
    line(0, L);
    pen.pane(at(10), at(3.9), 13.3, 18.6, 0.6);
    mark(14, 15.9, 0.85);
    door(17.8);
    display(28.1);
    mark(39.5, 15.7, 1.2);
    for (const y of [18.4, 19.3, 20.2]) pen.disc(at(49.7), y, 0.16, LINE_BLACK);
    pen.text('2', at(32), 8.45, 1.7, livery.body);
    row(51.3, 12, 6.6, 5);
    company(89);
  }
}

/** A cooler: a ribbed hood, and a dark hump against the wind at one end of it. */
function hood885(kit: Assembly, back: number, step: number, front: number): void {
  const [half, base, rise] = [6.2, 22.3, 2.35];
  const across: [number, number][] = [[half, base], [half, 23.2], [5.5, 24.1], [3.8, 24.55], [0, 24.68], [-3.8, 24.55], [-5.5, 24.1], [-half, 23.2], [-half, base]];
  kit.add(M.hood, prism(across, back + 1.2, step), dome(back + 3, back, half, base, rise - 0.1, 1));
  for (const z of [-6.05, 6.05]) for (let x = back + 3; x < step - 3; x += 4.2) kit.add(M.grille, box(3.4, 1.1, 0.5, x + 1.4, 23.1, z));
  kit.add(M.dark, dome(step - 0.5, front, half + 0.1, base, rise + 0.1, 3));
}

export function k885(kind: string, livery: Livery): Car {
  const cab = kind === 'cab';
  const L = cab ? 142.3 : 132.7;
  const white = paint(KAMOME_WHITE);
  const sheets: HTMLCanvasElement[] = [];
  // the body starts a little ahead of the nose's last ring, so that no slit is left between the two
  const stations = cab ? [st(0, 7.2, 7, 0.05, 7.1, 3, 0), st(4, 10, 7, 3.6, 9, 3, 0), st(15.3, 19, 7, 6.5, 12, 3, 0), st(30, 22, 7, 8, 12, 3, 0), { ...FULL_885, d: 35.2 }] : [{ ...FULL_885, d: 0 }];
  return buildStreamliner({
    length: L,
    px: 22,
    endWall: KAMOME_WHITE,
    stations,
    side: (pen) => {
      paint885(pen, livery, kind);
      sheets.push(pen.canvas);
    },
    fit: (kit) => {
      const x = L / 2;
      const along = (d: number): number => x - d;
      const roof = prism([[8.6, 22], [7.9, 22.55], [6, 22.8], [0, 22.95], [-6, 22.8], [-7.9, 22.55], [-8.6, 22]], -x + 0.05, cab ? along(74) : x - 0.05);
      kit.add(paint('#dcdcd6'), roof);
      if (cab) hood885(kit, along(112.5), along(95.6), along(81));
      else {
        hood885(kit, along(74), along(56.2), along(43.5));
        hood885(kit, along(111.8), along(93.6), along(74.5));
      }
      if (kind === 'motor') {
        singleArm(kit, along(12), 23.2, -1, 8.8);
        for (const [d, z] of [[22.5, 3], [22.5, -3], [27, 0], [31, 3], [31, -3], [36, 0], [3.5, 3], [3.5, -3]]) kit.add(M.insulator, rod(0.6, 2.2, 'y', along(d), 23.8, z, 10, 0.45));
        kit.add(M.dark, box(5, 2.2, 5, along(39.5), 23.6, 0));
        kit.add(M.steel, rod(0.22, 14, 'x', along(29), 25.1, 0, 8));
        for (const z of [-6.8, 6.8]) kit.add(M.dark, box(41, 0.25, 0.7, along(22), 23, z));
      }
      kit.add(M.dark, box(L - (cab ? 40 : 12), 0.8, 5, cab ? -14 : 0, 6.4, 0));
      for (const z of [-5.2, 5.2]) {
        for (const [middle, long, tall] of [[19, 13, 4.2], [4, 12, 4], [-10, 12, 4.3], [-24, 9, 3.6]] as const) kit.add(M.dark, hung(middle - (cab ? 4 : 0), long, z, 4.6, tall, 6.4));
      }
      coupler(kit, -x, -1, 5.2);
      if (!cab) {
        coupler(kit, x, 1, 5.2);
        return;
      }

      // the flanks carry the drawing of the side, the top is plain
      const [low, high] = [Math.min(...stations.map((s) => s.bottom)), Math.max(...stations.map((s) => s.top))];
      loft(L, UPPER_885, [TIP_885, REAR_885], [0, 5]).forEach((skin, i) => kit.paste(sheets[i], sided(L, skin, i ? -1 : 1, low, high)));
      kit.add(white, ...loft(L, UPPER_885, [TIP_885, REAR_885], [5, 9]));

      // the raised roof comes out from under the end of the nose and runs on to a spoon-shaped end
      const across = [[7.6, 22.5], [7.15, 23.8], [5.55, 24.72], [2.85, 25.31], [0, 25.5], [-2.85, 25.31]] as const;
      const raised = net([35.2, 36, 60, ...[0, 0.25, 0.5, 0.75, 1, 1.2]].map((v): Corner[] => across.map(([a, y]) => {
        if (v === 35.2) return [v, a * 0.97, y - 0.2];
        if (v > 2) return [v, a, y];
        const end = 74 + 12 * (1 - (a / 7.6) ** 2);
        return [end + v * 8.5, a * (1 - v * 0.04), Math.min(y, y + (22.4 - y) * (v * v * (3 - 2 * Math.min(v, 1))))];
      })));
      kit.add(white, ...loft(L, raised, [0, 8], [0, 4]));
      const slots = [22.6, 25.55, 28.55, ...Array.from({ length: 8 }, (_, i) => 31.6 + i * 3.06)];
      const shoulder = seen(UPPER_885, [0, 2], [REAR_885 - 4, REAR_885], [5, 6.4]);
      for (const d of slots) {
        const y = (at: number): number => table([22.6, 21.83], [25.2, 22.42], [28.2, 22.88], [31.2, 23.05])(at);
        if (d < 33) kit.add(M.black, ...draped(L, shoulder, stripe([d, d + 0.85, d + 1.7, d + 2.55].map((at) => [at, y(at)]), 0.3)));
        else kit.add(M.black, ...[-1, 1].map((side) => box(2.55, 0.32, 0.12, along(d + 1.27), 23.05, side * 7.46)));
      }

      // windscreen: glass in a coloured surround, which is widest along its foot
      const top = seen(UPPER_885, [0, 1], [TIP_885, REAR_885], [4.6, 9]);
      const lay = (color: typeof white, outline: [number, number][], lift: number): void => void kit.add(color, ...draped(L, top, outline, lift, 0.7));
      lay(paint(livery.body), [[5.45, 0], [5.6, 2], [6.05, 3.8], [6.6, 4.95], [7, 5.4], [7.5, 5.72], [8.41, 5.95], [9.45, 6.2], [10.48, 6.41], [11.51, 6.6], [13.7, 6.94], [14.9, 7.1], [16.15, 7.27], [17.6, 7.46], [17.47, 7.11], [17.38, 6.5], [17.3, 5.4], [17.2, 3.5], [17.05, 0]], 0.05);
      lay(M.black, [[6.28, 0], [6.42, 1.5], [6.72, 3], [7.1, 4.1], [7.48, 4.75], [7.95, 5.15], [8.5, 5.42], [9.3, 5.65], [10.3, 5.87], [11.6, 6.11], [13, 6.34], [14.3, 6.55], [15.5, 6.74], [16.3, 6.9], [16.75, 6.85], [16.95, 6.4], [16.97, 5.3], [16.9, 3.4], [16.75, 0]], 0.1);
      lay(PALE_GLASS, [[6.53, 0], [6.67, 1.5], [6.98, 3], [7.36, 4.02], [7.76, 4.72], [8.3, 5.13], [9.2, 5.4], [10.3, 5.66], [11.6, 5.92], [13, 6.16], [14.3, 6.37], [15.45, 6.56], [16.2, 6.68], [16.55, 6.58], [16.72, 6], [16.74, 5], [16.68, 3.3], [16.55, 0]], 0.15);
      lay(M.steel, rounded(-0.75, 0.75, 18.8, 21.4, 0.25).filter(([a]) => a >= 0).map(([a, d]): [number, number] => [d, a]).concat([[18.8, 0], [21.4, 0]]).sort((p, q) => Math.atan2(p[1] - 0.3, p[0] - 20.1) - Math.atan2(q[1] - 0.3, q[0] - 20.1)), 0.06);
      // the grille the wipers stand on, and the wipers
      lay(M.black, [[5.03, 0], [5.2, 2], [5.6, 3.5], [5.86, 3.75], [6.1, 3.6], [5.7, 2], [5.52, 0]], 0.12);
      for (const side of [0, 1] as const) {
        const wiper = (line: [number, number][], wide: number): void => void kit.add(M.steel, draped(L, top, stripe(line, wide), 0.24, 0.5)[side]);
        if (side) {
          wiper([[5.85, 3], [8.4, 1.9], [10.6, 0.5]], 0.16);
          wiper([[8.2, 0.42], [12.4, 0.34]], 0.12);
          wiper([[5.5, 0.2], [8, 0.15]], 0.14);
        } else {
          wiper([[5.85, 3], [7.2, 4.4], [9.4, 5.3]], 0.16);
          wiper([[5.5, 0.05], [8.3, 0.45], [10.6, 0.62]], 0.16);
          wiper([[8.2, 0.88], [12.4, 0.84]], 0.12);
        }
      }

      // lamps in square glasses on the slope of the nose
      const face = seen(UPPER_885, [1, 2], [TIP_885, TIP_885 + 8], [0, 9]);
      const glass: [number, number][] = [[3.25, 12.98], [3.42, 13.2], [4.1, 13.18], [4.85, 13.1], [5.02, 12.88], [4.85, 12.3], [4.5, 11.5], [4.25, 11.28], [3.6, 11.34], [2.8, 11.45], [2.65, 11.66], [2.85, 12.2]];
      const lamp = (grow: number): [number, number][] => eased(glass, 3, true).map(([a, y]) => [3.85 + (a - 3.85) * grow, 12.25 + (y - 12.25) * grow]);
      kit.add(M.black, ...draped(L, face, lamp(1), 0.06, 0.4));
      kit.add(paint('#6d777e'), ...draped(L, face, lamp(0.86), 0.1, 0.4));
      for (const lens of draped(L, face, oval(3.92, 12.5, 0.66, 0.58, 24), 0.14, 0.3)) kit.lens('head', lens);
      for (const lens of draped(L, face, [[2.98, 11.75], [4.28, 11.62], [4.4, 11.88], [3.08, 12]], 0.14, 0.4)) kit.lens('tail', lens, true);

      // the cover over the coupler: a seam round it and one down the middle
      const chin = seen(LOWER_885, [1, 2], [1, 7.4], [0, 5]);
      const thin = paint('#5d6063');
      const round: [number, number][] = [[0, 11.23], [1.25, 11.22], [2.29, 11.14], [3.32, 11], [4.25, 10.73], [4.92, 10.27], [5.29, 9.66], [5.5, 8.84], [5.52, 8.22], [5.45, 7.62], [5.36, 7.16]];
      const under: [number, number][] = [[5.36, 7.12], [4.95, 6.24], [4.12, 4.97], [3.49, 4.5], [2.87, 4.18], [2.25, 3.94], [1.39, 3.63], [0, 3.5]];
      kit.add(thin, ...draped(L, face, stripe(eased(round), 0.08), 0.05, 0.4), ...draped(L, chin, stripe(eased(under), 0.08), 0.05, 0.4));
      const cover = new FacePen(2.6, 7.2, 11.15, 32);
      cover.fill(-2.6, 2.6, 7.2, 11.15, KAMOME_WHITE);
      gull(cover, -0.55, 8.15, 0.3, '#8a8d90');
      cover.text('KAMOME', 1.25, 8.12, 0.36, '#8a8d90', 1.9);
      cover.quiet(-2.5, 2.5, 7.75, 8.6);
      cover.fill(-0.04, 0.04, 7.2, 11.15, '#5d6063');
      for (const a of [-0.44, 0.44]) cover.round(a - 0.1, a + 0.1, 7.22, 7.68, 0.1, '#33363a');
      const depth = (of: Surface) => (a: number, y: number): number => of(a, y)[0];
      kit.paste(cover.canvas, panel(L, depth(face), 2.6, 7.2, 11.15, 0.04, 20));
      const badge = new FacePen(1.4, 11.35, 13.75, 48);
      badge.fill(-1.4, 1.4, 11.35, 13.75, KAMOME_WHITE);
      gull(badge, 0, 12.15, 0.32, '#7d8083');
      badge.disc(0, 11.56, 0.11, '#33363a');
      badge.text('KAMOME', 0, 13.42, 0.28, '#8a8d90', 1.8);
      badge.quiet(-1.3, 1.3, 11.4, 13.7);
      kit.paste(badge.canvas, panel(L, depth(face), 1.4, 11.35, 13.75, 0.04, 14));
      kit.add(thin, draped(L, chin, [[-0.04, 3.5], [0.04, 3.5], [0.04, 6.75], [-0.04, 6.75]], 0.05, 0.4)[0]);
      kit.add(thin, ...draped(L, seen(UPPER_885, [0, 2], [TIP_885 + 4, REAR_885], [0, 1]), stripe([[3.3, 7.13], [5.5, 7.08], [8, 7.03], [11.4, 6.98]], 0.08), 0.05, 0.6));
      const motto = eased([[5.35, 9.62], [7.4, 10.42], [9.8, 11.21], [12.7, 12], [14.9, 12.48]], 8);
      const words = new FacePen(5.2, 0, 0.72, 48);
      words.fill(-5.2, 5.2, 0, 0.72, KAMOME_WHITE);
      words.text('INTERCITY KYUSHU KAMOME EXPRESS 885 SINCE 2000', 0, 0.36, 0.52, '#6f7275', 10);
      words.quiet(-5.2, 5.2, 0, 0.72);
      for (const side of [1, -1] as const) kit.paste(words.canvas, scroll(L, seen(UPPER_885, [0, 2], [TIP_885 + 4, REAR_885], [0.5, 4]), motto, 0.72, side));
      const line885 = seen(UPPER_885, [0, 1], [TIP_885 + 4, REAR_885], [4.4, 6]);
      kit.add(paint('#9a9c9c'), ...draped(L, line885, stripe([[3.15, 4.28], [5.5, 5.26], [7.7, 6.1]], 0.08), 0.05, 0.5));
      
      // the bowl beneath it, with the scoops cut into its sides
      const [from, to] = [5.5, 8];
      kit.add(
        white,
        ...loft(L, LOWER_885, [1, from], [0, 5], 0, 6),
        ...loft(L, LOWER_885, [from, to], [0, 0.8], 0, 6),
        ...loft(L, SCOOPED_885, [from, to], [0.8, 3], 0, 16),
        ...loft(L, LOWER_885, [from, to], [3, 5], 0, 6),
        ...loft(L, LOWER_885, [to, 10], [0, 5], 0, 6),
      );
      // the dark opening of a scoop looks forwards: it reaches from the rim in to the floor
      const flank = seen(LOWER_885, [0, 2], [from, to], [0.8, 3]);
      const rim = [...RIM_885, RIM_885[0]].map(([d, y]) => flank(d, y));
      kit.add(M.black, ...[1, -1].flatMap((side) => {
        const edges = [rim, rim.map(([d, , y]): Corner => [d - 0.1, floor885(y) - 0.3, y - 0.06])].map((edge) => edge.map(([d, a, y]): [number, number, number] => [along(d - 0.2), y, side * a]));
        return [curtain(edges[0], edges[1]), curtain(edges[1], edges[0])];
      }));
      kit.add(M.black, ...draped(L, flank, [[4.32, 3.87], [4.55, 3.91], [5.11, 3.73], [5.39, 3.5], [5.27, 3.4], [4.71, 3.58]], 0.05, 0.4));
      kit.add(M.black, slab([[along(8), 4], [along(15), 4.6], [along(15), -4.6], [along(8), -4]], 3.2, 6), slab([[along(10), 6], [along(16), 7], [along(16), -7], [along(10), -6]], 5.4, 6.6));

      // below the bowl a skirt, the tubes of the bumper and the fins that carry it
      const plan: [number, number][] = [[2.9, 0], [3.3, 1.6], [4.6, 3], [6.5, 3.75], [9, 4.1], [11.8, 4.25], [15.4, 4.9]];
      kit.add(white, slab([...plan, ...plan.slice(1).reverse().map(([d, a]): [number, number] => [d, -a])].map(([d, a]) => [along(d), a]), 1.5, 2.5));
      for (const z of [-4.1, 4.1]) kit.add(white, slabUp([[along(4.8), 3.12], [along(4.8), 2.1], [along(9.7), 2.42]], 0.5, z));
      const bar: [number, number, number][] = [];
      for (const [y, way] of [[3.08, 1], [2.42, -1]]) for (let i = -6; i <= 6; i++) bar.push([along(2.5 + (i / 6) ** 2 * 1.9), y, (way * i * 4.4) / 6]);
      kit.add(white, tubing(bar, 0.22));

      // a bulge over the gap to the bogie, and half a ball in front of the bogie itself
      for (const side of [1, -1]) {
        kit.add(white, pill([along(12), 6.83, side * 7.75], [along(15.75), 6.83, side * 8.2], 0.84));
        kit.add(white, bowl(along(18.5), 2.8, side * 6.8, 1.75, 1.68, 1.3)).add(M.dark, tubing([[along(15.6), 5.8, side * 6.2], [along(18), 3.2, side * 6.8]], 0.45));
      }
    },
  });
}
