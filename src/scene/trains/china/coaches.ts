import type * as THREE from 'three';
import { bar, box, facePolygon, rod, shade, skin } from '../../drawing/build';
import { type Paint, paint } from '../../drawing/ink';
import { type Livery, latin, litEnd, plainModel } from '../../../data/trains';
import { type Layout, board, furnish, lampsIn, placesIn } from './insides';
import { type BogieStyle, type Car, type FacePen, GASKET, M, type Shape, type SidePen, buildCar, crown, hung, prism, roofAt, slabUp, tank } from '../kit';

/**
 * The coaches of China: class 22 in the green that everybody knew, and class
 * 25 in its four liveries. Their sizes are where photographs of them from the
 * side agree; those of class 25 share one shell. Distances along the sides
 * are from the end that leads.
 */

/** A stretch of the side, from and to. */
type Span = readonly [d0: number, d1: number];

const row = (from: number, count: number, each: number, pitch: number): Span[] =>
  Array.from({ length: count }, (_, i) => [from + i * pitch, from + i * pitch + each]);

/** What a coach is for, and so where its windows are. */
interface Kind {
  /** What is written on it: its use, its letters and its number. */
  name: string;
  code: string;
  number: string;
  /** Written on the end: how many it takes, or what it weighs and carries. */
  load: string[];
  length?: number;
  windows: Span[];
  /** Which of the windows have a pane that opens above a bar, and which slide down by half. */
  hoppers?: number[];
  sashes?: number[];
  /** Washrooms, with white glass. */
  frosted?: Span[];
  /** The panels of colour that windows and doors lie in, where a livery has them. */
  panels?: Span[];
  /** Where the doors begin. */
  doors: number[];
  /** Where the air conditioners stand on the roof. */
  coolers?: Span[];
  /** Whatever else is painted on the sides, or stands on the roof. */
  more?(pen: SidePen, at: (d: number) => number, look: Look): void;
  roof?(kit: Car, x: (d: number) => number): void;
  under?(kit: Car, x: (d: number) => number): void;
}

/** How a class is built and painted. */
interface Look {
  class: string;
  shape: Shape;
  length: number;
  /** The livery without windows or doors. The doors take up the first `front` and the last `rear` of the side. */
  livery(pen: SidePen, front: number, rear: number, kind: Kind): void;
  letters: string;
  /** Height of the lettering, and how far from the doors it keeps. */
  line: number;
  clear: number;
  speed: string;
  /** Outer edges of the windows, how thick their frames are, and their colour. */
  glass: readonly [number, number];
  rim: number;
  frame: string;
  /** Doors that stand flush in the side and close the steps in, or that open inwards above open ones. */
  door: 'plug' | 'steps';
  /** Lower and upper edge of the doors, and of the glass in them. */
  leaf: readonly [number, number];
  pane: readonly [number, number];
  roof: string;
  /** The strip along the edge of the roof. */
  trim?: string;
  end: string;
  sole: string;
  cooler: string;
  gangway: 'bellows' | 'tubes' | 'steel';
  under(kit: Car, x: (d: number) => number): void;
}

// ---------------------------------------------------------------------------
// Class 25: 25.5 m long, with a roof whose top sheet lies on the arcs of the sides

const LENGTH = 159.4;
/** The sides, with the roof as low as it is under the air conditioners. */
const S25: Shape = { half: 9.7, bottom: 6.2, gutter: 22.25, rise: 2.9, flat: 6, tuck: 0.25, waist: 7.4 };
const SEAM = 9.2;
/** Height of the top sheet, z off the middle. */
const sheetAt = (z: number): number => 27.7 - 0.02513 * z * z - 1.36e-4 * z ** 4;

const OLIVE = '#3d4a39';
const YELLOW = '#e3bd35';
const GREY = '#c0c6bf';
const RED = '#cb3d2e';
const ORANGE = '#dd7a3a';
const WHITE = '#ece9de';
const BLUE = '#27478c';
const STEEL_BLUE = '#2a4a74';

/** Where a thin line gives way to a broad band, in slanting blocks that grow towards it: distances from the end of the coach, or from a door further in. */
const BLOCKS: Span[] = [[0.65, 1.2], [1.6, 2.35], [2.8, 3.7], [4.05, 5.2], [5.6, 7]];
const FIRST = 16.2;

function broken(pen: SidePen, colour: string, [low, high]: Span, thin: number, [x0, x1]: Span, front: number, rear: number): void {
  const L = pen.width;
  const lean = (high - low) * 0.74;
  const [near, far] = [Math.max(front, FIRST), Math.max(rear, FIRST)];
  pen.fill(far + 7.3 + lean, L - near - 7.3 - lean, low, high, colour);
  for (const s of [-1, 1]) {
    const x = (d: number): number => (s < 0 ? far + d : L - near - d);
    pen.fill(s < 0 ? x0 : x1, x(0.3), thin, high, colour);
    for (const [d0, d1] of [...BLOCKS, [7.3, 8.3]]) pen.poly([[x(d0), high], [x(d1), high], [x(d1 + lean), low], [x(d0 + lean), low]], colour);
  }
}

const boxes = (kit: Car, x: (d: number) => number, list: [d0: number, d1: number, low: number][], colour: string, floor = 6.2): void => {
  for (const [d0, d1, low] of list) for (const z of [-7, 7]) kit.add(paint(colour), hung(x((d0 + d1) / 2), d1 - d0, z, 3.6, floor - low, floor));
};

const GREEN25: Look = {
  class: '25G',
  shape: S25,
  length: LENGTH,
  livery: (pen, front, rear) => {
    const [x0, x1] = [rear + 0.4, pen.width - front - 0.4];
    pen.fill(0, pen.width, pen.low, pen.high, OLIVE);
    pen.modelling(0.1);
    pen.stripe(x0, x1, 19.75, 20.35, YELLOW);
    broken(pen, YELLOW, [11.2, 12.2], 11.82, [x0, x1], front, rear);
    pen.quiet(x0, x1, 11, 12.4);
  },
  letters: YELLOW,
  line: 9.4,
  clear: 2.6,
  speed: '120km/h',
  glass: [12.85, 19.25],
  rim: 0.45,
  frame: '#d5d6cd',
  door: 'plug',
  leaf: [4.1, 19.95],
  pane: [13.7, 19.1],
  roof: '#a8afab',
  end: OLIVE,
  sole: OLIVE,
  cooler: '#c2beb2',
  gangway: 'bellows',
  under: (kit, x) => {
    boxes(kit, x, [[47.3, 58.3, 1.7], [97.2, 103.9, 1.8]], '#75746b');
    for (const z of [-6.4, 6.4]) kit.add(M.dark, tank(x(68), 9, z, 1.5, 4.4), tank(x(83), 12, z, 1.7, 4.2), hung(x(112), 8, z, 3.4, 2.8, 6.2));
  },
};

const RED25: Look = {
  ...GREEN25,
  livery: (pen) => {
    const L = pen.width;
    pen.fill(0, L, pen.low, pen.high, GREY);
    pen.fill(0, L, 12.15, 19.95, RED);
    pen.stripe(0, L, 11.5, 11.92, ORANGE);
    pen.fill(0, L, pen.low, 7.75, RED);
    pen.modelling(0.1);
  },
  letters: '#b5392c',
  frame: '#dcdcd4',
  door: 'steps',
  leaf: [8.05, 19.95],
  roof: '#b6bbb6',
  trim: '#c98a5e',
  end: '#b4bab4',
  sole: RED,
};

const BLUE25: Look = {
  ...GREEN25,
  class: '25K',
  livery: (pen, front, rear) => {
    const L = pen.width;
    pen.fill(0, L, pen.low, pen.high, WHITE);
    pen.fill(0, L, 12.5, 20, BLUE);
    pen.fill(0, L, pen.low, 7.25, BLUE);
    pen.modelling(0.1);
    broken(pen, '#c4362c', [11.07, 12.09], 11.64, [0, L], front, rear);
    pen.quiet(0, L, 10.9, 12.2);
  },
  letters: '#2f3f66',
  line: 9.55,
  speed: '140km/h',
  leaf: [4.6, 20],
  pane: [13.4, 19.1],
  roof: '#c0c6c1',
  trim: '#36538f',
  end: BLUE,
  sole: BLUE,
  cooler: '#a19c92',
  under: (kit, x) => {
    for (const z of [-6.2, 6.2]) kit.add(M.dark, tank(x(61), 7, z, 1.9, 4.1), tank(x(72.7), 7.6, z, 1.9, 4.1), tank(x(86), 4.4, z, 1.2, 4.7));
    boxes(kit, x, [[90, 99, 2.8], [103, 109, 3]], '#6f6c66');
  },
};

/** The skirt between the bogies, whose ends are rounded off upwards. */
const SKIRT: [d: number, y: number][] = [[38, 6.3], [38.6, 5], [39.8, 3.8], [41.4, 3.1], [43, 2.9]];

const WHITE25: Look = {
  ...GREEN25,
  class: '25T',
  livery: (pen, _front, _rear, kind) => {
    const L = pen.width;
    pen.fill(0, L, pen.low, pen.high, WHITE);
    pen.modelling(0.1);
    for (const [d0, d1] of kind.panels ?? []) pen.round(L - d1, L - d0, 12.45, 19.5, 0.9, STEEL_BLUE);
    pen.stripe(0, L, pen.low, 6.6, '#b8392f');
  },
  letters: '#33383a',
  line: 9.1,
  clear: 5.6,
  speed: '160km/h',
  glass: [13.1, 18.95],
  rim: 0.14,
  frame: '#1f3854',
  leaf: [4.2, 20.6],
  pane: [13.3, 18.9],
  roof: '#b9b6ac',
  end: '#dedacd',
  sole: '#6d6f6c',
  cooler: '#8b8780',
  gangway: 'tubes',
  under: (kit, x) => {
    const near = SKIRT.map(([d, y]): [number, number] => [x(d), y]).reverse();
    const far = SKIRT.map(([d, y]): [number, number] => [x(LENGTH - d), y]);
    for (const z of [-9.2, 9.2]) kit.add(paint('#6d6f6c'), slabUp([...far, ...near], 0.25, z));
    kit.add(M.dark, box(74, 2.4, 15, 0, 4.6, 0));
  },
};

/** An air conditioner in its case, with slats in the sides and in the top. */
function cooler(kit: Car, colour: string, x0: number, x1: number, outward: 1 | -1): void {
  const [half, low, edge, top] = [6.9, 24.7, 27.2, 28.7];
  const r = (half * half + (top - edge) ** 2) / 2 / (top - edge);
  const arch = (z: number, lift = 0): [number, number] => [z, top - r + Math.sqrt(r * r - z * z) + lift];
  const over = Array.from({ length: 15 }, (_, i) => arch(half - (i * half) / 7));
  kit.add(paint(colour), prism([[half, low], ...over, [-half, low]], x0, x1));
  const long = x1 - x0;
  const slats = outward > 0 ? x1 - long * 0.5 : x0 + long * 0.04;
  for (const s of [-1, 1]) {
    const strip = Array.from({ length: 5 }, (_, i) => arch(s > 0 ? 5.9 - i * 1.1 : -1.5 - i * 1.1, 0.06));
    for (let i = 0; i < 3; i++) kit.add(M.grille, skin(strip, slats + i * long * 0.155, slats + (i * 0.155 + 0.13) * long));
    kit.add(M.grille, box(long * 0.42, 1.05, 0.12, slats + long * 0.23, 26.1, s * half));
    kit.add(M.black, box(long - 1, 0.6, 0.6, (x0 + x1) / 2, 24.7, s * 6.2));
  }
}

/** The top sheet of the roof wherever there is no air conditioner, with the seams across it, and the units themselves. */
function roof25(kit: Car, look: Look, kind: Kind, L: number): void {
  const [coat, seam] = [paint(look.roof), paint(shade(look.roof, 0.72), 'bare')];
  const line = Array.from({ length: 21 }, (_, i): [number, number] => {
    const z = SEAM * Math.cos((Math.PI * i) / 20);
    return [z, sheetAt(z)];
  });
  const over = line.map(([z, y]): [number, number] => [z, y + 0.05]);
  const x = (d: number): number => L / 2 - d;
  let from = 0;
  for (const [d0, d1] of [...(kind.coolers ?? []), [L, L]]) {
    if (d0 - from > 2) {
      const [a, b] = [Math.max(from - 0.05, 0), Math.min(d0, L)];
      kit.add(coat, skin(line, x(b), x(a)));
      const wall: [number, number][] = [[SEAM, 24], ...line, [-SEAM, 24]];
      kit.add(a ? coat : paint(look.end), facePolygon(wall, x(a)));
      kit.add(b < L ? coat : paint(look.end), facePolygon(wall, -x(b)).rotateY(Math.PI));
      for (let d = Math.ceil((a + 2) / 7.66) * 7.66; d < b - 1.5; d += 7.66) kit.add(seam, skin(over, x(d) - 0.06, x(d) + 0.06));
    }
    from = d1;
  }
  for (const [d0, d1] of kind.coolers ?? []) cooler(kit, look.cooler, x(d1 - 0.7), x(d0 + 0.7), d0 < L / 2 ? 1 : -1);
  for (const z of [-9.72, 9.72]) if (look.trim) kit.add(paint(look.trim), box(L, 0.8, 0.12, 0, 22.75, z));
}

const washrooms = (first: number, second: number): Span[] => [[first, first + 4], [second, second + 4]];
/** Slats in a wide frame, in front of the radiators of a power car. */
const intake = (pen: SidePen, x0: number, x1: number, y0: number, y1: number): void => {
  pen.round(x0, x1, y0, y1, 0.4, '#8d8778');
  pen.louvre(x0 + 0.5, x1 - 0.5, y0 + 0.5, y1 - 0.4, Math.round((y1 - y0) / 0.55), '#4a463e', '#a29c8b');
};

/** Power cars are shorter: 23.1 m over the couplers. */
const GUARD = 137.6;
/** Boards along the edges of the roof, with a dark gap below them, and the pipes behind. */
const boards = (kit: Car, x: (d: number) => number, list: Span[], coat: Paint): void => {
  for (const z of [-7.1, 7.1]) {
    for (const [d0, d1] of list) kit.add(coat, box(d1 - d0, 0.6, 0.45, x((d0 + d1) / 2), 26.35, z)).add(M.black, box(d1 - d0 - 0.4, 0.9, 0.3, x((d0 + d1) / 2), 25.75, z * 0.985));
    kit.add(M.black, box(list[list.length - 1][1] - list[0][0], 0.5, 0.6, x((list[0][0] + list[list.length - 1][1]) / 2), 26.8, z * 0.9));
  }
};
/** The bars across the lower half of a window that slides down. */
const barred = (pen: SidePen, x0: number, x1: number, colour: string): void => {
  for (let i = 1; i < 6; i++) pen.fill(x0 + ((x1 - x0) * i) / 6 - 0.06, x0 + ((x1 - x0) * i) / 6 + 0.06, 13.3, 15.9, colour);
};

const KINDS: Record<string, Kind> = {
  // YZ25G 352470
  seat: { name: '硬座车', code: 'YZ', number: '352470', load: ['定员 118'], windows: row(18.7, 12, 6.8, 10.16), hoppers: [0, 5, 11, 12], frosted: washrooms(140.6, 147.3), doors: [1.1, 153.4], coolers: [[0, 14.3], [145.1, LENGTH]] },
  // YW25G 681567, and its other half after 674351
  sleeper: { name: '硬卧车', code: 'YW', number: '681567', load: ['定员 66'], windows: [[17.5, 21.5], ...row(23.9, 11, 6.8, 10.75)], hoppers: [2, 5, 9], frosted: washrooms(141, 147.3), doors: [1.1, 153.4], coolers: [[0, 17.8]] },
  // RW25G 556093
  soft: { name: '软卧车', code: 'RW', number: '556093', load: ['定员 36'], windows: row(16.5, 9, 8.1, 12.42), hoppers: [0, 4, 8], frosted: washrooms(129.4, 137.6), doors: [1.1, 153.4], coolers: [[0, 17.8], [145.1, LENGTH]] },
  // CA25G 893611: the kitchen has the only door
  diner: { name: '餐车', code: 'CA', number: '893611', load: ['定员 48'], windows: [[3.3, 7.3], ...row(17.8, 11, 8.1, 11.27)], hoppers: [1, 3, 5, 7, 9, 11], doors: [149.8], coolers: [[0, 14.3], [128, 142]] },
  // KD25G 998130: three engines that light and cool the whole train
  power: {
    name: '空调发电车',
    code: 'KD',
    number: '998130',
    load: ['自重 61t', '载重 6.9t'],
    length: GUARD,
    windows: [[1.4, 6.1], [8.8, 16.2], [19.7, 27.1], [28.6, 35.9], [57.3, 64.6], [79.2, 86.5], [98.2, 105.5]],
    sashes: [0, 1, 2, 3, 4, 5, 6],
    doors: [131.4],
    more: (pen, at, look) => {
      for (const d of [48.3, 70.2, 92]) {
        pen.round(at(d + 4.1), at(d), 15.2, 19.4, 0.4, '#8b8678');
        for (let i = 0; i < 16; i++) pen.disc(at(d + 0.7 + (i % 4) * 0.9), 15.85 + Math.floor(i / 4) * 0.93, 0.33, '#4c483f');
      }
      for (const d of [57.3, 79.2, 98.2]) barred(pen, at(d + 6.9), at(d + 0.4), look.frame);
      intake(pen, at(119.4), at(112.4), 12.95, 19.65);
      intake(pen, at(128.2), at(121.1), 12.95, 19.65);
    },
    roof: (kit, x) => {
      const grey = paint('#86867e');
      boards(kit, x, [[19.5, 35.9], [40.8, 61], [62.6, 83], [84.6, 104.8], [107.3, 129.7]], grey);
      // fans that draw the heat off the engines
      for (const d of [55.3, 76.8, 98.4]) {
        kit.add(M.dark, box(3.8, 2, 4.3, x(d), 28.8, -1.45)).add(M.black, rod(1.4, 0.2, 'x', x(d + 1.95), 28.6, -1.3, 20));
        for (let i = 0; i < 4; i++) kit.add(M.light, box(3, 0.16, 0.12, x(d), 28.2 + i * 0.38, -3.64));
      }
      // the radiators, under a long hood
      kit.add(grey, prism([[4.2, 26.6], [4.2, 27.95], [-4.2, 27.95], [-4.2, 26.6]], x(129.6), x(109.3))).add(M.black, box(20, 0.2, 7, x(119.4), 28, 0));
    },
    under: (kit, x) => {
      boxes(kit, x, [[41, 64.8, 2.6], [90.7, 98.7, 1.9]], '#8a7a55');
      kit.add(M.dark, hung(x(76), 14, 0, 11, 3, 6.2));
    },
  },
  // YZ25K 345917
  'k-seat': { name: '硬座车', code: 'YZ', number: '345917', load: ['定员 118'], windows: [...row(20.9, 12, 6.8, 10.2), [147.4, 151.4]], hoppers: [0, 6, 11], frosted: washrooms(8.2, 14.3), doors: [0.8, 153], coolers: [[13.9, 29.3], [143.4, LENGTH]] },
  // YW25K 674333
  'k-sleeper': { name: '硬卧车', code: 'YW', number: '674333', load: ['定员 66'], windows: [...row(23.4, 11, 6.8, 10.735), [141.4, 145.4]], hoppers: [3, 7], frosted: [...washrooms(8.4, 15.6), [148.3, 152.3]], doors: [0.8, 153], coolers: [[143.4, LENGTH]] },
  // KD25K 998707
  'k-power': {
    name: '空调发电车',
    code: 'KD',
    number: '998707',
    load: ['自重 61t', '载重 5.9t'],
    length: GUARD,
    windows: [[30.3, 37.3], [49.3, 56.3], [71.4, 78.4], [88.9, 95.9], [100.5, 107.6], [109.6, 116.8]],
    hoppers: [4, 5],
    sashes: [0, 1, 2, 3],
    doors: [0.7, 120.4],
    coolers: [[126.7, GUARD]],
    more: (pen, at, look) => {
      intake(pen, at(16.3), at(7.7), 13.1, 19.2);
      intake(pen, at(26.3), at(17.7), 13.1, 19.2);
      for (const d of [9, 18.9]) pen.pane(at(d + 5.4), at(d + 0.4), 20.45, 21.65, 0.5, look.frame, 0.4);
      for (const d of [30.3, 49.3, 71.4, 88.9]) barred(pen, at(d + 6.6), at(d + 0.4), look.frame);
    },
    roof: (kit, x) => {
      boards(kit, x, [[5.1, 26.3], [29.4, 49.9], [51.8, 72.3], [74, 94.5], [99, 115.5]], paint('#8f9695'));
      // exhausts of the engines, under wide caps
      for (const d of [38.6, 60.7, 83]) kit.add(M.black, rod(2.5, 1.4, 'y', x(d), 28.2, 0, 22), rod(3.4, 1.1, 'y', x(d), 29.4, 0, 22), rod(3.4, 0.7, 'y', x(d), 30.3, 0, 22, 0.4));
      kit.add(M.black, box(16, 0.7, 9, x(24), 27.9, 0));
      kit.add(M.light, rod(1.25, 2.6, 'z', x(115.7), 28.1, -3, 16));
      for (const [d, y] of [[121.5, 0.8], [122.8, 2]]) kit.add(M.steel, rod(0.3, y, 'y', x(d), 27.6 + y / 2, 0, 8), rod(0.6, 0.35, 'y', x(d), 27.7 + y, 0, 12));
    },
    under: (kit, x) => {
      boxes(kit, x, [[42.3, 50.7, 2.6], [71.7, 99.4, 2.8], [101.1, 104.4, 3.4]], '#857a62');
      for (const z of [-6.2, 6.2]) for (const d of [54.5, 63.7]) kit.add(M.dark, tank(x(d), 7.4, z, 1.25, 4.55));
    },
  },
  // YW25T 677028
  't-sleeper': { name: '硬卧车', code: 'YW', number: '677028', load: ['定员 66', '自重 53.8t'], windows: row(21.35, 11, 6.2, 10.73), frosted: [[140.2, 143.6], [147.2, 150.6]], panels: [[-2, 12], [15.2, 144.25], [146.6, 162]], doors: [0.3, 152.4], coolers: [[140.2, LENGTH]] },
  // RW25T 553745
  't-soft': { name: '软卧车', code: 'RW', number: '553745', load: ['定员 36'], windows: [[19.3, 22.3], ...row(25.55, 9, 8.8, 12.49), [137.5, 140.7]], hoppers: [1, 9], frosted: [[8.9, 11.7], [146.9, 149.5]], panels: [[-2, 13.7], [18.5, 141.4], [146.1, 162]], doors: [1.2, 152.9], coolers: [[0, 14.4]] },
};

// ---------------------------------------------------------------------------
// Class 22: 23.6 m long, with sash windows, ribs pressed into the sides and ventilators along the roof

const S22: Shape = { half: 9.7, bottom: 7.1, gutter: 22.25, rise: 4.53, flat: 2.35, tuck: 0.7, waist: 7.95 };
const GREEN = '#3f6a4b';
const L22 = 147.5;
const BAND = '#e2b83a';

const OLD: Look = {
  class: '22',
  shape: S22,
  length: L22,
  livery: (pen, front, rear) => {
    const L = pen.width;
    const [x0, x1] = [rear + 0.4, L - front - 0.4];
    pen.fill(0, L, pen.low, pen.high, GREEN);
    pen.modelling(0.12);
    pen.stripe(x0, x1, 18.9, 19.5, BAND);
    pen.stripe(x0, x1, 12.05, 13.1, BAND);
    const rib = (a: number, b: number, y: number): void => {
      pen.fill(a, b, y, y + 0.24, '#6b9473');
      pen.fill(a, b, y - 0.16, y, '#2c4a35');
      pen.quiet(a, b, y - 0.3, y + 0.4);
    };
    for (const y of [9.5, 11.05, 20.75]) rib(x0 + 0.4, x1 - 0.4, y);
    const edges = [0, ...OLD22.flatMap(([d0, d1]) => [d0, d1]), L22];
    for (let i = 0; i < edges.length; i += 2) {
      const [a, b] = [Math.max(edges[i] + 0.4, front + 0.7), Math.min(edges[i + 1] - 0.4, L - rear - 0.7)];
      for (const y of [14.8, 17.25]) if (b > a) rib(L - b, L - a, y);
    }
    pen.line([[0, 7.95], [L, 7.95]], 0.14, '#2c4a35');
  },
  letters: BAND,
  line: 10.25,
  clear: 3,
  speed: '120km/h',
  glass: [13.15, 18.75],
  rim: 0.3,
  frame: '#a9aca4',
  door: 'steps',
  leaf: [8.2, 20.1],
  pane: [14.25, 19.45],
  roof: '#a9a596',
  end: '#3a6246',
  sole: GREEN,
  cooler: '',
  gangway: 'steel',
  under: (kit, x) => {
    boxes(kit, x, [[101, 119, 2.4]], '#6f6a62', 7.2);
    for (const z of [-6, 6]) kit.add(M.dark, tank(x(56), 11, z, 1.9, 4.4), hung(x(72), 6, z, 3.4, 3, 7));
    kit.add(M.dark, box(2.4, 3.4, 3, x(38), 5.4, 0));
  },
};

const OLD22: Span[] = [[9, 13.1], [16.1, 20.2], ...row(23.45, 12, 6.05, 9.396), [136.2, 140.2]];
const VENTILATORS = [11.5, 22.6, 35.4, 48.2, 61, 73.8, 86.6, 99.4, 112.2, 125, 137];

const KINDS22: Record<string, Kind> = {
  // YZ22 337445
  seat: { name: '硬座车', code: 'YZ', number: '337445', load: ['定员 118'], windows: OLD22.slice(1, 14), frosted: [OLD22[0], OLD22[14]], doors: [1, 142.6] },
  sleeper: { name: '硬卧车', code: 'YW', number: '662518', load: ['定员 60'], windows: OLD22.slice(1, 14), frosted: [OLD22[0], OLD22[14]], doors: [1, 142.6] },
};

function roof22(kit: Car, L: number): void {
  const top = crown(S22);
  const grey = paint('#8f8f88');
  for (const d of VENTILATORS) kit.add(grey, rod(1.15, 1.2, 'y', L / 2 - d, top + 0.2, 0, 14), rod(2.15, 1.15, 'y', L / 2 - d, top + 1.3, 0, 18));
  // the chimney of the stove
  kit.add(M.dark, rod(0.75, 2.4, 'y', L / 2 - 16.6, top - 0.2, 4.2, 12), rod(1.1, 0.7, 'y', L / 2 - 16.6, top + 1.2, 4.2, 12));
  const seam = paint('#8b8778', 'bare');
  const line = Array.from({ length: 21 }, (_, i): [number, number] => {
    const z = S22.half * Math.cos((Math.PI * i) / 20);
    return [z, roofAt(S22, z) + 0.05];
  });
  for (let d = 9.4; d < L - 4; d += 12.8) kit.add(seam, skin(line, L / 2 - d - 0.07, L / 2 - d + 0.07));
}

// ---------------------------------------------------------------------------

/** By the names that the trains use for them. */
const LOOKS: Record<string, Look> = { green22: OLD, green25: GREEN25, red25: RED25, blue25: BLUE25, white25: WHITE25 };
const kindOf = (look: Look, kind: string): Kind => (look === OLD ? KINDS22[kind] : KINDS[`${{ '25K': 'k-', '25T': 't-' }[look.class] ?? ''}${kind}`]);

/** The doors of the power cars open inwards above a ladder, whatever the livery. */
const LADDER = { door: 'ladder', leaf: [8.55, 20.35], pane: [14.4, 19.7] } as const;
const doorOf = (look: Look, kind: Kind): { door: 'plug' | 'steps' | 'ladder'; leaf: Span; pane: Span } => (kind.length ? LADDER : look);

/** The number of a coach that has so many of its kind in front of it. */
const numbered = ({ number }: Kind, nth = 0): string => String(Number(number) + nth).padStart(number.length, '0');

function side(pen: SidePen, look: Look, kind: Kind, { from = '', to = '', service, nth }: Route): void {
  const L = pen.width;
  const at = (d: number): number => L - d;
  const { door, leaf, pane } = doorOf(look, kind);
  const wide = door === 'plug' ? 5.7 : 5;
  const { doors } = kind;
  const [front, rear] = [doors[0] < 30 ? doors[0] + wide : 0, L - doors[doors.length - 1]];
  look.livery(pen, front, rear, kind);

  const [low, high] = look.glass;
  /** `bar` is how far down there is a bar across the window, from 0 to 1. */
  const window = ([d0, d1]: Span, bar: number, frosted: boolean): void => {
    const { rim, frame } = look;
    const [x0, x1] = [at(d1) + rim, at(d0) - rim];
    const foot = look === OLD ? low + 0.8 : low + rim;
    if (look === OLD) pen.fill(x0 - rim, x1 + rim, low, foot + 0.6, frame);
    pen.pane(x0, x1, foot, high - rim, Math.max(0.55, rim), frame, rim);
    if (frosted) pen.milky(x0, x1, foot, high - rim, 0.5, '#a3b0aa');
    else if (!bar && kind !== KINDS.seat) // its curtains are inside, even where the rest is only drawn
      for (const x of [x0, x1 - 0.8]) {
        pen.fill(x, x + 0.8, foot + 0.2, high - rim - 0.2, '#949b92');
        pen.quiet(x + 0.15, x + 0.65, foot + 0.2, high - rim - 0.2);
      }
    const y = high - (high - low) * bar;
    if (bar) pen.fill(x0 - 0.05, x1 + 0.05, y - 0.17, y + 0.17, look.rim > 0.2 ? frame : '#2c3a48');
  };
  kind.windows.forEach((w, i) => window(w, look === OLD ? 0.37 : kind.sashes?.includes(i) ? 0.5 : kind.hoppers?.includes(i) ? 0.37 : 0, false));
  for (const w of kind.frosted ?? []) window(w, look === OLD ? 0 : 0.37, true);
  kind.more?.(pen, at, look);

  const dark = shade(look.sole, 0.5);
  for (const d of doors) {
    const [y0, y1] = leaf;
    const [x0, x1] = [at(d + wide), at(d)];
    if (door === 'plug') {
      for (const x of [x0, x1]) pen.line([[x, pen.low], [x, y1]], 0.2, '#3d4143');
      pen.line([[x0, y1], [x1, y1]], 0.14, dark);
      pen.pane((x0 + x1) / 2 - 1.4, (x0 + x1) / 2 + 1.4, pane[0], pane[1], 0.7, '#3f4546', 0.16);
      for (const y of [8.6, 11.6]) pen.round((x0 + x1) / 2 + 0.4, (x0 + x1) / 2 + 0.9, y, y + 1, 0.1, '#8c8d86');
    } else {
      if (door === 'steps') pen.fill(x0, x1, pen.low, y0, '#3f3b36');
      pen.seam(x0 + 0.15, x1 - 0.15, y0, y1, dark, 0.2);
      pen.pane(x0 + 0.95, x1 - 0.55, pane[0], pane[1], 0.45, GASKET, 0.16);
      pen.fill(x0 + 0.35, x0 + 0.6, 12.3, 13.4, '#c9c8bd');
    }
    pen.line([[x0 - 0.9, y1 + 0.55], [x1 + 0.4, y1 + 0.55]], 0.22, shade(look.sole, 0.7));
    pen.quiet(x0 - 1, x1 + 0.5, y1 + 0.3, y1 + 0.8);
  }

  // the number, as it is read from either side: on the left after what the coach is, on the right before it
  const across = (v: number): number => (pen.far ? L - v : v);
  const write = (v: number, y: number, first: boolean): void => {
    const part = (text: string, from: number, size: number, max: number): void => pen.text(text, across(v + from), y - (size < 0.7 ? 0.25 : 0), size, look.letters, max, 'hei');
    const word = kind.name.length > 3 ? 3.2 : 2.6;
    const code = first ? word + 0.5 : 0;
    part(kind.name, first ? word / 2 : 7.6 + word / 2, 0.92, word);
    part(kind.code, code + 0.8, 1.25, 1.6);
    part(look.class, code + 2.2, 0.6, 1.1);
    pen.number(numbered(kind, nth), across(v + code + 4.95), y, 1.25, look.letters, 4);
  };
  write((front || 7.5) + look.clear, look.line, true);
  write(L - (rear > 40 ? 7.5 : rear) - look.clear - 10.4, look.line, false);
  const slow = across(L - (kind.length ? 20.5 : 24.5));
  pen.text(look.speed, slow, look === OLD ? 8.75 : 6.95, 0.72, look.sole === look.letters ? WHITE : look === BLUE25 || look === RED25 ? '#eceade' : look.letters, 3, 'hei');
  // where the train goes, on a plate in the middle
  const [d, y1] = plateAt(look, kind);
  plate(pen, at(d), y1, { from, to, service });
}

/** Where the middle of the plate is, from the end of the coach and above the rails; half of how long and of how high it is; and how far it stands out. */
const plateAt = (look: Look, kind: Kind): readonly [d: number, y: number] => (look === OLD ? [98, 11.4] : [kind.length ? 61 : 83.3, 11.55]);
const PLATE = [3.1, 0.78] as const;
const STANDS = 0.24;
const ENAMEL = paint('#a3a6a2');

/** The trains that have a word of their own on the plate, one half of it to either side of the sign. */
const SORTS: Readonly<Record<string, string>> = { Z: '直特', T: '特快', K: '快速' };

/**
 * The plate that says where a train goes: both of its ends, with their names
 * in Latin letters on a band below, and between them the sign of the railways
 * in a wreath, over the number of the train. Measured on photographs of those
 * of K192 and K8351, and of trains from Beijing to Ürümqi and to Nantong. It is
 * a board of enamelled iron that hangs on the wall, like that of K192.
 */
function plate(pen: SidePen, x: number, y: number, { from = '', to = '', service = '' }: Route): void {
  const [half, high] = PLATE;
  const INK = '#26282a';
  // white enamel, with a rim of bare metal round it that can be seen on a pale coach too
  pen.fill(x - half, x + half, y - high, y + high, '#8f938f');
  pen.fill(x - half + 0.06, x + half - 0.06, y - high + 0.06, y + high - 0.06, '#fbfaf5');
  const band = service.startsWith('Z') ? '#1f6fae' : '#c0332c';
  const across = pen.far ? -1 : 1;
  for (const [s, name] of [[-across, from], [across, to]] as const) {
    pen.text(name, x + s * 1.95, y + 0.28, 0.8, INK, 1.95, 'song');
    pen.fill(x + s * 0.72, x + s * (half - 0.06), y - 0.56, y - 0.12, band);
    pen.text(latin(name), x + s * 1.91, y - 0.34, 0.36, WHITE, 2.1, 'song');
  }
  const word = SORTS[service[0]];
  if (word) for (const [i, s] of [-across, across].entries()) pen.text(word[i], x + s * 0.76, y + 0.58, 0.28, INK, undefined, 'hei');
  const middle = y + (service ? 0.16 : 0);
  for (const [r, colour] of [[0.58, '#25282f'], [0.53, '#c9a04a'], [0.44, '#25282f'], [0.41, '#c8322b']] as const) pen.disc(x, middle, r, colour);
  emblem(pen, x, middle + 0.01, 0.23, WHITE);
  if (service) pen.text(service, x, y - 0.6, 0.3, INK, 1.3, 'hei');
  pen.raised(x - half, x + half, y - high, y + high, STANDS);
  // it is printed, and has no edges for the pen to follow
  pen.quiet(x - half, x + half, y - high, y + high);
}

/** The sign of the railways: a ring that is open below, and in it a rail in section, whose foot lies underneath. */
export function emblem(pen: FacePen | SidePen, x: number, y: number, r: number, colour: string): void {
  const ring = Array.from({ length: 17 }, (_, i): [number, number] => {
    const a = ((-58 + i * (296 / 16)) * Math.PI) / 180;
    return [x + r * Math.cos(a), y + r * (0.3 + Math.sin(a))];
  });
  pen.line(ring, r * 0.24, colour);
  pen.fill(x - r * 0.13, x + r * 0.13, y - r * 1.2, y + r * 0.3, colour);
  pen.fill(x - r * 0.42, x + r * 0.42, y + r * 0.12, y + r * 0.42, colour);
  pen.fill(x - r * 0.72, x + r * 0.72, y - r * 1.38, y - r * 1.12, colour);
  pen.quiet(x - r * 1.3, x + r * 1.3, y - r * 1.5, y + r * 1.5);
}

function endWall(pen: FacePen, look: Look, kind: Kind, home: string): void {
  const { end } = look;
  const letters = look === RED25 ? '#b5392c' : look === GREEN25 || look === OLD ? YELLOW : look === BLUE25 ? '#dfe2dc' : '#4a4f50';
  const dark = shade(end, 0.6);
  pen.fill(-10, 10, pen.low, pen.high, end);
  pen.modelling(0.1);
  // the door to the next coach, inside the gangway
  pen.fill(-4.4, 4.4, pen.low, 21.6, shade(end, 0.55));
  pen.fill(-2.6, 2.6, 7.6, 20.6, shade(end, 0.82));
  pen.seam(-2.6, 2.6, 7.6, 20.6, dark, 0.2);
  pen.pane(-1.5, 1.5, 13.8, 18.8, 0.4, dark, 0.2);
  // a hatch with the warning that the wires are live, and what the coach weighs and carries
  pen.fill(5.8, 8.9, 17.9, 22.1, shade(end, 0.9));
  pen.seam(5.8, 8.9, 17.9, 22.1, dark, 0.16);
  [...'电化区段'].forEach((c, i) => pen.text(c, 6.75, 21.45 - i * 0.97, 0.8, letters, undefined, 'hei'));
  [...'严禁攀登'].forEach((c, i) => pen.text(c, 7.95, 21.45 - i * 0.97, 0.8, letters, undefined, 'hei'));
  emblem(pen, -7.2, 15, 0.75, letters);
  const long = kind.length ? 23.1 : look === OLD ? 24.5 : 26.6;
  [home, ...kind.load, `全长 ${long}m`, `换长 ${(long / 11).toFixed(1)}`].forEach((text, i) => pen.text(text, -7, 13.5 - i * 0.85, 0.68, letters, 3, 'hei'));
  for (const y of [9.4, 11.3, 13.2, 15]) pen.line([[5.9, y], [8.6, y]], 0.2, '#a7a79d');
  // sockets for the cables to the next coach
  for (const [a, y] of [[-6.4, 9.4], [-8, 8.2], [6.6, 8.1]]) pen.disc(a, y, 0.62, look.gangway === 'tubes' ? '#b8392f' : '#57544d');
}

/** What people walk through to the next coach: half of what fills the gap between them. */
function gangway(kit: Car, look: Look, x: number, s: 1 | -1, reach: number): void {
  const mid = x + (s * reach) / 2;
  if (look.gangway === 'tubes') {
    for (const z of [-3.7, 3.7]) kit.add(M.black, rod(1.25, 14.6, 'y', x + s * 2, 13.7, z, 14), box(1.2, 14.4, 0.5, x + s * 0.6, 13.7, z));
    kit.add(M.black, rod(1.25, 10.2, 'z', x + s * 2, 21.2, 0, 14), box(3, 0.5, 6.4, x + s * 1.5, 6.6, 0));
    return;
  }
  const coat = look.gangway === 'steel' ? paint(shade(look.end, 0.75)) : M.black;
  const half = look.gangway === 'steel' ? 4.9 : 4.1;
  const top = look.gangway === 'steel' ? 21.4 : 22.4;
  for (const z of [-half, half]) kit.add(coat, box(reach, top - 6.8, 1.1, mid, top / 2 + 3.4, z));
  kit.add(coat, box(reach, 1.1, half * 2 + 1.1, mid, top, 0), box(reach, look.gangway === 'steel' ? 0.5 : 2, half * 2, mid, look.gangway === 'steel' ? 6.7 : 7.7, 0));
  if (look.gangway === 'steel') kit.add(coat, box(0.5, 1, half * 2 + 2.4, x + s * 0.4, 22.6, 0));
  else for (const at of [0.25, 0.55, 0.85]) for (const z of [-half, half]) kit.add(M.dark, box(0.35, 15.2, 1.5, x + s * reach * at, 14.6, z));
}

/** What hangs under the doors: steps, or the lower edge of a side that closes them in. */
function entrance(kit: Car, look: Look, plan: Kind, x: (d: number) => number, d: number, L: number): void {
  const coat = paint(look.sole);
  const { door, leaf } = doorOf(look, plan);
  if (door === 'ladder') {
    for (const s of [-1, 1]) {
      for (const at of [d + 1.7, d + 4.7]) kit.add(M.dark, box(0.35, 4, 0.35, x(at), 4.3, s * 9.1));
      for (const y of [2.5, 3.7, 4.9]) kit.add(M.dark, box(3, 0.25, 0.5, x(d + 3.2), y, s * 9.1));
      for (const at of [d - 0.6, d + 5.4]) kit.add(M.steel, bar([x(at), leaf[0] - 0.5, s * 10.05], [x(at), 15.6, s * 10.05], 0.26));
    }
    return;
  }
  if (door === 'steps') {
    const mid = x(d + 2.5);
    const below = look.shape.bottom;
    const steps = [below - 0.1, below * 0.5 + 1.7, 3.2];
    for (const s of [-1, 1]) {
      steps.forEach((y, i) => kit.add(coat, box(4.6, 0.3, 2, mid, y, s * (8 + i * 0.45))));
      for (const dx of [-2.45, 2.45]) kit.add(coat, box(0.25, below - 2.6, 3, mid + dx, (below + 3) / 2, s * 7.9));
      // rails to hold on to
      for (const at of [Math.max(d - 0.35, 0.4), Math.min(d + 5.5, L - 0.4)]) kit.add(M.steel, bar([x(at), leaf[0] + 0.4, s * 10.05], [x(at), 15.8, s * 10.05], 0.26), ...[leaf[0] + 0.6, 15.6].map((y) => box(0.22, 0.22, 0.6, x(at), y, s * 9.8)));
    }
    return;
  }
  // the outer end of the body goes down, then slants up to the sole
  const [low, sole] = [leaf[0], look.shape.bottom + 0.05];
  const lead = d < L / 2;
  const edge = (n: number): number => x(lead ? d + n : d + 5.7 - n);
  const foot: [number, number][] = [[lead ? x(0) : x(L), sole], [lead ? x(0) : x(L), low], [edge(6.4), low], [edge(look.class === '25K' ? 9.3 : 7.5), sole]];
  if (!lead) foot.reverse();
  for (const z of [-9.2, 9.2]) {
    kit.add(coat, slabUp(foot, 0.25, z));
    for (const n of [0, 5.7]) kit.add(M.black, box(0.2, sole - low, 0.06, edge(n), (sole + low) / 2, Math.sign(z) * 9.47));
  }
  kit.add(M.dark, box(5, 0.4, 18.2, edge(3), low + 0.4, 0));
}

/** Under the older coaches, with coil springs; under those for 160 km/h, with air springs and no bolster. */
export const COACH_BOGIE: BogieStyle = { base: 15, wheel: 2.86, frame: 'coil' };
export const AIR_BOGIE: BogieStyle = { base: 15.6, wheel: 2.86, frame: 'slim' };
export const coachBogie = (model: string): BogieStyle => (model.startsWith('white25') ? AIR_BOGIE : COACH_BOGIE);

/** An opening with round corners, in distances from the rear. */
const rounded = ([x0, x1]: Span, [y0, y1]: Span, r: number): [number, number][] =>
  [[x1 - r, y1 - r, 0], [x0 + r, y1 - r, 90], [x0 + r, y0 + r, 180], [x1 - r, y0 + r, 270]].flatMap(([x, y, from]) =>
    [0, 30, 60, 90].map((more): [number, number] => {
      const a = ((from + more) * Math.PI) / 180;
      return [x + r * Math.cos(a), y + r * Math.sin(a)];
    }));

/** From where to where the glass of a window is, upwards, and how far down the bar is in one that opens. */
const glassOf = (look: Look): Span => [look.glass[0] + (look === OLD ? 0.8 : look.rim), look.glass[1] - look.rim];
const barOf = ({ glass: [low, high] }: Look): number => high - (high - low) * 0.37;

const USES = { seat: 'seat', sleeper: 'sleeper', soft: 'soft', diner: 'diner' } as const;
const isUse = (name: string): name is keyof typeof USES => name in USES;

/** Where everything is in a coach that one can look into. */
function layoutOf(look: Look, kind: Kind, what: Layout['what']): Layout {
  const L = kind.length ?? look.length;
  const x = ([d0, d1]: Span, in0 = 0, in1 = in0): Span => [L / 2 - d1 + in0, L / 2 - d0 - in1];
  const { rim } = look;
  const { windows, frosted = [], doors } = kind;
  // the large ones are all the same, and there may be a small one at either end
  const large = windows.filter(([d0, d1]) => Math.abs(d1 - d0 - (windows[1][1] - windows[1][0])) < 0.01);
  const high = glassOf(look);
  const isPlug = look.door === 'plug';
  const wide = isPlug ? 5.7 : 5;
  const door = (d: number): Layout['holes'][number] => ({ across: isPlug ? x([d + wide / 2 - 1.4, d + wide / 2 + 1.4]) : x([d, d + wide], 0.95, 0.55), high: look.pane });
  return {
    what,
    long: L,
    old: look === OLD,
    bays: large.map(([d0, d1]) => L / 2 - (d0 + d1) / 2),
    pitch: (large[large.length - 1][0] - large[0][0]) / (large.length - 1),
    holes: [...windows.map((w) => ({ across: x(w, rim), high })), ...frosted.map((w) => ({ across: x(w, rim), high, milky: true })), ...doors.map(door)],
    halls: doors.map((d): Span => (d < 30 ? [L / 2 - d - wide - 0.4, L / 2 - 0.5] : [0.5 - L / 2, L / 2 - d + 0.4])),
  };
}

const roomOf = (look: Look, kind: string): string => `china-${look.class}-${kind}`;

/** The panes, the bars across those that open, and all that is behind them. */
function behindWindows(kit: Car, look: Look, kind: Kind, plan: Layout, x: (d: number) => number): void {
  const { rim, frame, shape: { half } } = look;
  for (const { across: [x0, x1], high: [y0, y1], milky } of plan.holes) for (const s of [-1, 1]) {
    kit.lens(milky ? 'milk' : 'glass', box(x1 - x0, y1 - y0, 0.04, (x0 + x1) / 2, (y0 + y1) / 2, s * (half - 0.15)));
  }
  const opens = [...kind.windows.filter((_, i) => look === OLD || kind.hoppers?.includes(i)), ...(look === OLD ? [] : kind.frosted ?? [])];
  for (const [d0, d1] of opens) for (const s of [-1, 1]) kit.add(paint(rim > 0.2 ? frame : '#2c3a48'), box(d1 - d0 - 2 * rim + 0.1, 0.34, 0.3, x((d0 + d1) / 2), barOf(look), s * (half - 0.15)));
  const name = roomOf(look, plan.what);
  kit.room(name, (room) => furnish(room, plan)).folk((room) => board(room, plan), name);
}

/** The rooms that there are in all of them, by their names, and where the lamps are in each. */
export const ROOMS = [OLD, GREEN25, BLUE25, WHITE25].flatMap((look) => Object.keys(USES).filter(isUse).flatMap((what) => {
  const kind = kindOf(look, what);
  if (!kind) return [];
  const plan = layoutOf(look, kind, what);
  return [{ name: roomOf(look, what), lamps: lampsIn(plan), old: plan.old, places: placesIn(plan) }];
}));

/** Where one can sit in a coach by the name of its model, if it is one of these. */
export function seatsBehind(model: string): (typeof ROOMS)[number]['places'] | null {
  const [which, kind] = model.split('-');
  if (!(which in LOOKS)) return null;
  const name = roomOf(LOOKS[which], kind);
  return ROOMS.find((room) => room.name === name)?.places ?? null;
}

/**
 * The side lamps, at two corners of a coach that lie across from each other,
 * red towards the rear of the train. Real ones are white towards its front as
 * well, but that was too much. Every coach has the boxes for them, and only in
 * the last one of a train are they on.
 */
function sideLamps(kit: Car, { shape: { half } }: Look, L: number, lit: 1 | -1 | 0 | null): void {
  for (const s of [-1, 1] as const) {
    const [x, y, z] = [s * (L / 2 - 1.1), 20.6, s * (half + 0.42)];
    kit.add(M.dark, box(1.1, 1.3, 0.84, x, y, z), box(1.3, 0.16, 0.95, x, y + 0.7, z));
    if (!lit) {
      for (const way of [-1, 1]) kit.add(M.grille, rod(0.34, 0.12, 'x', x + way * 0.6, y, z, 14));
      continue;
    }
    // behind is where nothing is coupled to it
    kit.add(M.grille, rod(0.34, 0.12, 'x', x - lit * 0.6, y, z, 14));
    kit.lamp(lit > 0 ? 'tail' : 'rear-tail', 0.36, x + lit * 0.61, y, z);
  }
}

/** Where its train goes, and what that is called. */
type Route = Pick<Livery, 'from' | 'to' | 'service' | 'home' | 'nth'>;

/** A coach by the name of its model: its colours, and what is in it. The last of a train has lamps at the end that nothing is coupled to. What is behind its windows may be no more than `drawn` on them. */
export function coach(model: string, drawn = false, route: Route = { from: '北京', to: '哈尔滨' }): Car {
  const [which, kind] = plainModel(model).split('-');
  const lit = litEnd(model);
  const look = LOOKS[which];
  const plan = kindOf(look, kind);
  const inside = isUse(kind) && !drawn ? layoutOf(look, plan, kind) : null;
  const L = plan.length ?? look.length;
  const x = (d: number): number => L / 2 - d;
  const wall = (pen: FacePen): void => endWall(pen, look, plan, route.home ?? '京局京段');
  return buildCar({
    length: L,
    shape: look.shape,
    ...(inside && { openings: inside.holes.map(({ across: [x0, x1], high }) => rounded([x0 + L / 2, x1 + L / 2], high, 0.5)), through: rounded([-1.4, 1.4], [13.9, 18.7], 0.35) }),
    roof: paint(look.roof),
    side: (pen) => side(pen, look, plan, route),
    end: wall,
    gangways: { front: false, rear: false },
    fit: (kit) => {
      if (look === OLD) roof22(kit, L);
      else roof25(kit, look, plan, L);
      plan.roof?.(kit, x);
      const [d, y] = plateAt(look, plan);
      for (const s of [-1, 1]) kit.add(ENAMEL, box(2 * PLATE[0], 2 * PLATE[1], 0.5, x(d), y, s * (look.shape.half + STANDS - 0.27)));
      const reach = look === OLD ? 2.9 : 3.3;
      const solids: THREE.BufferGeometry[] = [];
      for (const s of [-1, 1] as const) {
        gangway(kit, look, (s * L) / 2, s, reach);
        solids.push(box(3.4, 1.7, 1.9, s * (L / 2 + 1.5), 5.5, 0));
      }
      kit.add(M.dark, ...solids, box(L - 16, 0.9, 6, 0, look.shape.bottom - 0.2, 0));
      for (const d of plan.doors) entrance(kit, look, plan, x, d, L);
      (plan.under ?? look.under)(kit, x);
      if (inside) behindWindows(kit, look, plan, inside, x);
      sideLamps(kit, look, L, lit);
    },
  });
}
