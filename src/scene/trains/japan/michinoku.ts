import * as THREE from 'three';
import { type Livery, plainModel } from '../../../data/trains';
import { bar, box, rod } from '../../drawing/build';
import { paint } from '../../drawing/ink';
import { MIDDLE, belly, curve, door, openAt, over, row, skirted, st } from '../bullet';
import { type Car, M, type SidePen, type Station, buildStreamliner, diamond, oval, singleArm, slabUp, twin } from '../kit';

/**
 * Trains to the north of Tokyo that are not in tohoku.ts. Everything on their
 * noses is where several photographs taken from different sides agree that it is.
 */

// ---------------------------------------------------------------------------
// E8 series, for the line to Yamagata and Shinjo: as narrow and as short as an E6

const E8_HALF = 9.22;
const E8_WHITE = '#f1eee5';
const E8_FULL = st(60, 22.8, 4.7, E8_HALF, 11.6, 3.4, 0.9);
const E8_SHAPE: Station[] = [
  st(0, 7.1, 4.6, 1.6, 6.2, 2, 0.6),
  st(0.5, 7.6, 3.6, 3.1, 6.25, 2, 1.2),
  st(2, 8.95, 2.6, 5, 6.45, 2.05, 1.6),
  st(5, 10.5, 1.8, 6.4, 6.8, 1.95, 1.6),
  st(9, 11.8, 1.8, 7.6, 7.4, 1.7, 1.3),
  st(13, 13.2, 1.8, 8.05, 8.15, 1.5, 1.2),
  st(17, 15.05, 1.8, 8.2, 8.95, 1.46, 1.1),
  st(22, 17.75, 1.8, 8.5, 9.9, 1.46, 1),
  st(28, 19.45, 4.7, 8.98, 10.7, 1.6, 0.9),
  st(34, 20, 4.7, 9.15, 11.2, 1.95, 0.9),
  st(42, 20.9, 4.7, 9.2, 11.55, 2.65, 0.9),
  st(50, 22, 4.7, E8_HALF, 11.6, 3.2, 0.9),
  E8_FULL,
];
const E8_NOSE = skirted(E8_SHAPE, [[22, 1.8], [24.4, 1.8], [26, 2.5], [45.8, 2.5], [47.4, 1.8], [48, 1.8], [48.2, 4.7]]);

/** A colour part of the way from one to another. */
const between = (from: string, to: string, t: number): string => `#${new THREE.Color(from).lerp(new THREE.Color(to), t).getHexString()}`;

/** The yellow that parts the purple from the white: its upper and its lower edge, from the tip back. */
const E8_HIGH = curve([[0, 7], [1, 7.05], [5.2, 7.25], [7.7, 7.45], [10.9, 7.85], [14.2, 8.25], [18.5, 9.05], [22.6, 10.3], [27, 11.9], [32, 13.9], [37.3, 15.7], [43, 17.35], [48, 18.7], [52.5, 19.35], [57, 19.6], [62, 19.65]], 4);
const E8_LOW = curve([[0, 6.35], [1, 6.45], [5.1, 6.6], [9.5, 6.85], [13.2, 7.2], [18.5, 7.95], [23, 9.35], [28, 11.4], [32.5, 13], [38, 14.65], [43.5, 15.95], [49, 16.9], [54, 17.2], [62, 17.3]], 4);

function sideE8(pen: SidePen, livery: Livery, cab: boolean): void {
  const L = pen.width;
  const at = (d: number): number => L - d;
  const purple = livery.body;
  const [yellow, orange] = ['#eda53c', '#e88f43'];
  const seam = '#8f8d86';
  pen.fill(0, L, pen.low, pen.high, E8_WHITE);
  pen.fill(0, cab ? at(62) : L, 19.65, pen.high, purple);
  pen.fill(0, cab ? at(62) : L, 17.3, 19.65, orange);
  if (cab) for (let i = 0; i < 12; i++) pen.fill(at(64 + i * 2), at(62 + i * 2), 17.3, 19.65, between(yellow, orange, (i + 0.5) / 12));
  pen.line([[0, 5.45], [cab ? at(24.5) : L, 5.45]], 0.14, seam);
  const entry = (x0: number, x1: number): void => {
    door(pen, x0, x1, 8, 19.6, [14.8, 18.5], seam);
    pen.fill(x0 - 1.8, x1 + 1.4, 5.85, 7.75, '#3b3f42'); // the step that folds out to low platforms
  };
  if (cab) {
    const line = (points: [number, number][]) => points.map(([d, y]) => [at(d), y] as const);
    pen.poly([...line(E8_HIGH), [at(62), pen.high + 1], [at(-1), pen.high + 1], [at(-1), 7]], purple);
    pen.poly([...line(E8_HIGH), ...line(E8_LOW).reverse()], yellow);
    pen.seam(at(54.1), at(50.8), 8.1, 19, seam, 0.14);
    pen.pane(at(53.7), at(51.7), 14.7, 18, 0.7, '#30343a', 0.12);
    for (const d of [50.2, 55.6]) pen.line([[at(d), 9.1], [at(d), 16]], 0.22, '#4a4e50');
    pen.fill(at(54.2), at(50.7), 5.9, 7.75, '#3b3f42');
    entry(at(68.6), at(63.3));
    pen.fill(at(84.7), at(80.4), 18.1, 19.4, '#24282c');
    row(pen, at(75.17 + 10 * 6.125 + 1.75), 11, 6.125, 3.5, 12.95, 16, 1.05);
    pen.text(`E821-${livery.number}`, at(76), 7.9, 0.8, '#6a6a64');
    return;
  }
  // a door at one end only
  entry(5, 10.3);
  row(pen, L - 20.8 - 15 * 6.125 - 1.75, 16, 6.125, 3.5, 12.95, 16, 1.05);
  pen.fill(L - 24, L - 19.7, 18.1, 19.4, '#24282c');
  pen.text(`E825-${livery.number}`, 17, 7.9, 0.8, '#6a6a64');
}

/** Seen from above: the whole of the glazing, the windscreen, the pane over it that the red lamps shine through, and a side pane. */
const E8_GLASS = [[14.7, 0], [15.3, 1.8], [16.4, 2.9], [17.6, 3.6], [20.8, 4.6], [25.6, 5.25], [28, 5.3], [29.3, 4.9], [29.8, 4.3], [29.2, 3.7], [28.3, 3.2], [27.4, 2], [26.2, 0]] as const;
const E8_SCREEN = [[15.3, 0], [16, 1.7], [17.1, 2.75], [23.4, 2.9], [22.4, 1.5], [21.8, 0]] as const;
const E8_BROW = [[22.6, 0], [23.2, 1.6], [24.1, 2.95], [27.6, 2.75], [26.6, 1.4], [25.7, 0]] as const;
const E8_PANE = [[19.2, 3.75], [22.9, 3.7], [28, 3.55], [28.6, 4.1], [28.5, 4.8], [26.4, 5.05], [22.2, 4.5]] as const;
const E8_LAMP = [[29.4, 14.7], [27.8, 13.8], [25.3, 12.1], [28.2, 12.55], [31.2, 13.8], [35, 15.5], [32.2, 15.25]] as const;
/** Half the cover over the coupler, seen from in front, from the top down. */
const E8_COVER = curve([[0, 10.1], [1.7, 9.85], [3.6, 9.05], [5, 8.05], [6, 6.8], [5.8, 5.8], [4.9, 4.4], [3.4, 3.25]], 4);

export function e8(kind: string, livery: Livery): Car {
  const cab = plainModel(kind) === 'cab';
  const L = cab ? 144.2 : 128.1;
  const open = openAt('e8', kind);
  return buildStreamliner({
    length: L,
    open,
    stations: cab ? E8_NOSE : [{ ...E8_FULL, d: 0 }],
    side: (pen) => sideE8(pen, livery, cab),
    fit: (kit, hull) => {
      belly(kit, { colour: '#e7e3d8', length: L, half: E8_HALF, front: cab ? 36 : undefined, rear: 19.8, over: 2.5 });
      // slats in the skirts, where the gear behind them is cooled
      const slats = cab ? [[69.6, 76.2], [62.8, 69.2], [87, 93.4], [80.8, 86.4]] : [[34, 44.6], [46.6, 56], [57, 66], [78, 87]];
      for (const [d0, d1] of slats) {
        for (const z of [-1, 1]) kit.add(paint('#aaa79c'), box(d1 - d0, 1.7, 0.16, L / 2 - (d0 + d1) / 2, 3.3, z * (E8_HALF - 0.85)));
      }
      if (kind === 'motor') {
        // no walls beside this pantograph, but a fairing at either end of it
        kit.add(paint('#8e9196'), slabUp([[-46, 22.4], [-43, 24.6], [-17, 24.6], [-13, 22.4]], 2.6), rod(0.5, 2, 'z', -30, 24.8, 0));
        singleArm(kit, -30, 24, 1, 4.8);
        for (const x of [-50, -8]) kit.add(paint('#55585e'), slabUp([[x - 3.6, 22.4], [x - 0.8, 25.4], [x + 1.4, 25.4], [x + 3.6, 22.4]], 0.9));
      }
      if (!cab) return;
      const black = paint('#1f2326');
      kit.add(paint('#2c3137'), hull.onTop(twin(E8_GLASS)));
      kit.add(paint('#4e6a74'), over(hull.onTop(twin(E8_SCREEN))));
      kit.add(paint('#3d4d56'), over(hull.onTop(twin(E8_BROW))));
      for (const s of [-1, 1] as const) {
        kit.add(paint('#3a464c'), over(hull.onTop(E8_PANE.map(([d, a]) => [d, s * a] as const))));
        kit.add(black, over(hull.onTop([[15.6, s * 2.3], [15.6, s * 2.55], [20.9, s * 2.55], [20.9, s * 2.35]]), 0.1)); // wiper
        kit.lens('tail', over(hull.onTop([[23.9, s * 0.4], [23.9, s * 1.8], [24.5, s * 1.8], [24.5, s * 0.4]]), 0.1), true);
        kit.add(paint('#c9d2d2'), hull.onSide(E8_LAMP, s));
        kit.lens('head', over(hull.onSide([[26.4, 12.65], [28.1, 12.95], [30.2, 13.85], [28.9, 14], [27.8, 13.5]], s), 0.06));
        kit.lens('head', over(hull.onSide([[29.6, 14.25], [31, 14.15], [33.5, 15.05], [32.2, 15.05], [30.2, 14.65]], s), 0.06));
        if (!open) kit.add(paint('#24252a', 'bare'), hull.seam(E8_COVER.map(([a, y]) => [s * a, y] as const), 0.24));
      }
      if (open) return;
      kit.add(paint('#24252a', 'bare'), hull.seam([[-3.4, 3.25], [3.4, 3.25]], 0.24));
      kit.add(paint('#6b6a70', 'bare'), hull.seam([[0.001, 3.25], [0.001, 6.35]], 0.12));
    },
  });
}

// ---------------------------------------------------------------------------
// E2 series: the sets for Nagano, with a red band and a window to every row of
// seats, and the later ones for the north, with a pink band and wide windows

const E2_HALF = 10.56;
const [E2_WHITE, E2_BLUE, E2_ROOF] = ['#f1efe9', '#36417c', '#dcd9d0'];
const E2_FULL = st(60, 23.1, 3.8, E2_HALF, 11.8, 3.2, 0.9);
const E2_SHAPE: Station[] = [
  st(0, 6.01, 4.2, 1.39, 5.67, 2, 0.8),
  st(0.5, 6.99, 3.4, 1.62, 5.77, 2.02, 1),
  st(2, 9.03, 2.8, 4.28, 6.01, 2.04, 1.2),
  st(4.5, 10.23, 2, 6.74, 6.39, 2.01, 1.2),
  st(8, 11.65, 1.2, 7.78, 7.02, 1.97, 1.2),
  st(12, 13.64, 1.2, 8.43, 7.82, 1.94, 1.2),
  st(17, 15.88, 1.2, 9, 8.78, 1.82, 1.1),
  st(22, 18.64, 3.8, 9.52, 9.61, 1.71, 1),
  st(27, 21.55, 3.8, 10.32, 10.33, 1.61, 0.9),
  st(33, 21.72, 3.8, 10.4, 10.98, 1.72, 0.9),
  st(41, 22.29, 3.8, 10.52, 11.66, 2.8, 0.9),
  st(50, 22.64, 3.8, E2_HALF, 11.81, 3.09, 0.9),
  E2_FULL,
];
const E2_NOSE = skirted(E2_SHAPE, [[17, 1.2], [18.8, 1.4], [20.7, 2.2], [23, 2.6], [36.6, 2.7], [38, 2.3], [39.2, 1.3], [40.1, 1.3], [40.3, 3.8]]);
const E2_CAB = 160.6;

/** The coloured band that swoops from the doors down to the tip: its upper and its lower edge. */
const E2_HIGH = curve([[0, 6.1], [1, 6.2], [2.2, 6.42], [4, 6.75], [8, 7.45], [12, 8.25], [16, 9.05], [20, 9.75], [24, 10.45], [28, 10.95], [32, 11.3], [36, 11.55], [40, 11.68], [46, 11.75], [60, 11.75]], 3);
const E2_LOW = curve([[0, 5.6], [1, 5.65], [2.2, 5.9], [4, 6.25], [8, 6.95], [12, 7.65], [16, 8.45], [20, 9.1], [24, 9.75], [28, 10.25], [32, 10.5], [36, 10.65], [40, 10.7], [46, 10.72], [60, 10.72]], 3);

/** The five feathers of the wind on the trains for Nagano: points behind the foremost of them, and above the rail. */
const FEATHERS: [string, [number, number][]][] = [
  ['#5a56b0', [[0.2, 20.3], [2.3, 18], [3.8, 16.9], [1.8, 18.7]]],
  ['#6f5cb2', [[0, 19], [2.2, 17.4], [5, 16.2], [1.9, 18]]],
  ['#9f559c', [[0, 17.3], [2.6, 16.1], [6.6, 15.4], [2.5, 16.8]]],
  ['#cc4466', [[0.7, 15.4], [3, 15.15], [5.9, 14.75], [9, 14.6], [5.4, 15.5], [2.5, 15.75]]],
  ['#e36a55', [[1.4, 13.3], [3.4, 13.5], [5.9, 13.8], [9.8, 13.8], [12.7, 14.2], [6.6, 14.75], [4.6, 14.45], [2.9, 13.95]]],
];

function feathers(pen: SidePen, x: number): void {
  for (const [colour, blade] of FEATHERS) pen.poly(blade.map(([d, y]) => [x - d, y] as const), colour);
  pen.text('JR EAST JAPAN RAILWAY COMPANY', x - 4.8, 12.35, 0.5, '#77749c');
  pen.quiet(x - 13.2, x + 0.5, 12.05, 20.6);
}

const APPLE = ['#cc3a78', '#d23b4e', '#df7038', '#efb535', '#e6d840', '#aecb48', '#74b256'];

/** The apple of the north on the others: strokes that run from red over yellow to green, and a leaf below them. */
function apple(pen: SidePen, x: number): void {
  const stroke = (y: number, from: number, to: number, thick: number): void => {
    const steps = 14;
    for (let i = 0; i < steps; i++) {
      const [a, b] = [i, i + 1].map((k) => from + ((to - from) * k) / steps);
      const t = Math.min(Math.max(((a + b) / 2 + 4.6) / 9.2, 0), 0.999) * (APPLE.length - 1);
      const half = (thick * (1.25 - (a + b + 9.2) / 18.4)) / 2;
      pen.fill(x + a, x + b + 0.03, y - half, y + half, between(APPLE[Math.floor(t)], APPLE[Math.floor(t) + 1], t % 1));
    }
  };
  for (let i = 0; i < 11; i++) {
    const bulge = Math.sqrt(1 - ((i - 5.6) / 7.6) ** 2);
    stroke(18.65 - i * 0.42, -4.6 * bulge, 4.6 * bulge, i ? 0.3 : 0.45);
  }
  stroke(14.02, -3.9, -2.1, 0.3);
  stroke(13.62, -3.7, -2.7, 0.3);
  stroke(13.05, -3.7, 3.1, 0.55);
  pen.quiet(x - 4.9, x + 4.9, 12.6, 19);
}

function sideE2(pen: SidePen, livery: Livery, kind: string): void {
  const L = pen.width;
  const cab = kind === 'cab';
  const nagano = livery.id === 'asama';
  const at = (d: number): number => L - d;
  const seam = '#8b90a0';
  const back = cab ? at(59) : L;
  pen.fill(0, L, pen.low, pen.high, E2_WHITE);
  pen.fill(0, cab ? at(52) : L, 21.7, pen.high, E2_ROOF);
  pen.fill(0, back, pen.low, 10.72, E2_BLUE);
  pen.fill(0, back, 10.72, 11.75, livery.body);

  const entry = (x0: number, x1: number): void => {
    door(pen, x0, x1, 7.6, 19.5, [14.5, 18.2], seam, 2.1);
    pen.fill(x0 - 0.3, x1 + 0.3, 19.75, 19.95, '#aeb0ae');
  };
  const plate = (x0: number, x1: number): void => pen.fill(x0, x1, 18.1, 19.4, '#2b3034');
  const small = (x0: number, count: number, pitch = 6.125): void => row(pen, x0, count, pitch, 4.2, 11.95, 16.05);
  const wide = (x0: number, count: number): void => {
    for (let i = 0; i < count; i++) {
      const x = x0 + i * 12.25;
      pen.pane(x, x + 9.1, 12.05, 16.1, 0.9, '#30343a', 0.18);
      pen.fill(x + 4.45, x + 4.65, 12.05, 16.1, '#30343a');
    }
  };
  /** The number of the car on a plate beside a door. */
  const plaque = (x: number, n: number): void => {
    pen.fill(x - 0.65, x + 0.65, 17.9, 19.2, '#8796ad');
    pen.text(String(n), x, 18.55, 1, '#f3f2ee');
  };
  const code = (text: string, x: number): void => pen.text(text, x, 7.8, 0.8, '#aab0cc');

  if (cab) {
    const line = (points: [number, number][]) => points.map(([d, y]) => [at(d), y] as const);
    pen.poly([...line(E2_LOW), [at(60), pen.low], [at(-1), pen.low], [at(-1), 5.6]], E2_BLUE);
    pen.poly([...line(E2_HIGH), ...line(E2_LOW).reverse()], livery.body);
    pen.line([[at(40.3), 3.9], [at(26.4), 3.95], [at(20.8), 3.75], [at(10), 3.35]], 0.13, '#1c2349');
    // the crew's door with a rail on either side of it
    pen.seam(at(48.4), at(45.1), 7.6, 18.9, seam, 0.14);
    pen.pane(at(47.7), at(45.9), 14.3, 17.3, 0.7, '#30343a', 0.12);
    for (const d of [44.5, 49]) pen.line([[at(d), 8.3], [at(d), 15.7]], 0.2, '#5c6064');
    entry(at(58.6), at(54.2));
    pen.fill(at(32.9), at(32.1), 4.4, 5.3, '#171b33');
    pen.fill(at(29.8), at(28.2), 4.95, 5.35, '#171b33');
    pen.fill(at(48), at(46.9), 4.7, 5.3, '#171b33');
    plaque(at(60.4), nagano ? 1 : 10);
    if (nagano) {
      small(at(61.8 + 10 * 6.17 + 4.2), 11, 6.17);
      plate(at(128), at(124.8));
      plate(at(65), at(63.6));
      entry(at(140), at(135.7));
      feathers(pen, at(141));
      code(`E223-${livery.number}`, at(64.1));
      return;
    }
    wide(at(63.2 + 5 * 12.25 + 9.1), 6);
    pen.pane(at(142.4), at(136.7), 12.05, 16.1, 0.9, '#30343a', 0.18);
    plate(at(71.2), at(67.2));
    entry(at(151.2), at(146.9));
    code(`E224-11${livery.number}`, at(66));
    return;
  }

  if (kind === 'green') {
    // first class: a small window to every row, and one door only, behind the emblem
    entry(L - 33.4, L - 29);
    small(L - 44.5 - 12 * 7.25 - 4.2, 13, 7.25);
    pen.pane(L - 148.6, L - 145.4, 12.2, 16.4, 0.9, '#30343a', 0.14);
    plate(L - 48.7, L - 44.7);
    pen.disc(L - 39.6, 18.7, 0.75, '#6cb070');
    plaque(L - 35.2, nagano ? 7 : 9);
    if (nagano) feathers(pen, L - 13.5);
    else apple(pen, L - 20.4);
    code(nagano ? `E215-${livery.number}` : `E215-10${livery.number}`, L - 52);
    return;
  }

  entry(L - 7.9, L - 3.5);
  plaque(L - 9.8, kind === 'motor' ? (nagano ? 4 : 6) : 3);
  plate(L - 23.4, L - 19.4);
  const maker = kind === 'motor' ? (nagano ? 'E226-20' : 'E226-13') : nagano ? 'E225-' : 'E225-10';
  code(`${maker}${livery.number}`, L - 24);
  if (kind === 'mate') {
    // washrooms at the rear end
    entry(22, 26.4);
    if (nagano) small(33, 17);
    else {
      wide(33, 8);
      pen.pane(131, 135.2, 12.05, 16.1, 0.9, '#30343a', 0.18);
    }
    return;
  }
  entry(3.5, 7.9);
  if (nagano) small((L - 19 * 6.125 - 4.2) / 2, 20);
  else wide((L - 9 * 12.25 - 9.1) / 2, 10);
}

/** Seen from above: the whole of the glazing, the windscreen, the pane over it with the lamps behind, and the two side panes. */
const E2_GLASS = [[17.1, 0], [17.4, 1.2], [17.9, 2.4], [18.9, 3.6], [20.3, 4.7], [21.7, 5.4], [23.5, 6.1], [25.8, 6.75], [27.6, 6.9], [29.1, 6.8], [30.1, 6.5], [30.7, 6], [30.9, 5.4], [30.5, 4.7], [29.5, 4.1], [28.2, 3.8], [27, 3.4], [25.9, 2.5], [25.2, 1.3], [24.9, 0]] as const;
const E2_SCREEN = [[17.4, 0], [17.7, 1.2], [18.3, 2.5], [19.2, 3.5], [19.9, 3.95], [24, 3.65], [22.9, 1.9], [22.3, 0]] as const;
const E2_BROW = [[23, 0], [23.4, 1.8], [24.8, 3.6], [27.1, 3.35], [26, 2.4], [25.3, 1.3], [24.9, 0]] as const;
const E2_PANE = [[20.9, 4.85], [22.2, 5.4], [24.2, 6.05], [26.2, 6.5], [27.8, 6.6], [29.2, 6.45], [30.1, 6.05], [30.3, 5.75], [28, 5.5], [26.5, 5.15], [25, 4.55]] as const;
const E2_QUARTER = [[25.8, 4.5], [27.2, 5], [30.2, 5.3], [30.5, 5], [30.1, 4.65], [29.3, 4.25], [28.4, 4.05]] as const;
/** Half the cover over the coupler, seen from in front, from the top down. */
const E2_COVER = curve([[0, 9.75], [1.6, 9.7], [3.4, 9.25], [4.75, 8.55], [5.9, 7.65], [6.3, 6.9], [6.3, 5.9], [6.1, 4.95], [5.75, 4.3], [4.9, 3.8], [3.1, 3.5], [0, 3.5]], 3);

/** The later pantograph: one arm on a wing across the roof, which stands on two posts. */
function winged(kit: Car, x: number): void {
  const wing = paint('#e6e2d8');
  for (const s of [-1, 1]) {
    kit.add(paint('#4a4742'), rod(0.75, 3.4, 'y', x, 24.5, s * 4.5, 10));
    kit.add(wing, slabUp(oval(x, 26.8, 1.9, 0.75, 18), 2.1, s * 3.4));
  }
  kit.add(M.steel, box(2, 0.8, 2.6, x, 26.8, 0), bar([x, 27.1, 0], [x + 4.9, 27.9, 0], 0.5), bar([x + 4.9, 27.9, 0], [x, 29.7, 0], 0.36), box(1.7, 0.24, 0.5, x, 29.74, 0));
  for (const dx of [-0.7, 0.7]) {
    kit.add(M.steel, box(0.32, 0.28, 8.2, x + dx, 29.8, 0));
    for (const z of [-1, 1]) kit.add(M.steel, bar([x + dx, 29.8, z * 4.1], [x + dx, 28.7, z * 5.6], 0.24));
  }
}

/** On the older sets walls keep the noise in, and reach over the gap to the next car: points from the end of the car, and above the rail. */
const [WALL, WALL_ON] = [
  [[0.3, 21.8], [0.3, 27.9], [1, 28.4], [20.5, 28.4], [22.6, 26.4], [24.8, 25.3], [30, 24.2], [38.5, 22.2], [38.5, 21.8]],
  [[0.3, 21.8], [0.3, 27.6], [1, 28.1], [9.4, 28.6], [10.6, 28.3], [14, 25.8], [16, 25.3], [24, 24.4], [34.5, 22.2], [34.5, 21.8]],
] as const;

function roofE2(kit: Car, kind: string, nagano: boolean): void {
  const [L, grey] = [MIDDLE, '#b3b2ac'];
  const walls = (line: ReadonlyArray<readonly [number, number]>, end: 1 | -1): void => {
    for (const z of [-6.3, 6.3]) kit.add(paint(grey), slabUp(line.map(([d, y]) => [end * (L / 2 - d), y] as const), 0.5, z));
  };
  if (nagano && kind === 'motor') {
    walls(WALL, 1);
    diamond(kit, L / 2 - 8, 22.9, 6.6, 5);
  }
  if (nagano && kind === 'mate') {
    walls(WALL_ON, -1);
    kit.add(paint('#d0c9bb'), slabUp([[10.5, 22.6], [10.5, 25.1], [16, 24.9], [24, 24.1], [34, 22.7]].map(([d, y]) => [d - L / 2, y] as const), 5.8));
  }
  if (!nagano && kind === 'motor') {
    winged(kit, 35 - L / 2);
    // the cable from there to the next car
    kit.add(paint('#cfcabd'), box(L - 40, 0.5, 1.6, 19.6, 23.4, 0));
    kit.add(paint('#d8d0c0'), slabUp([[L / 2 - 9, 23], [L / 2 - 7.6, 24.9], [L / 2 - 6, 25.3], [L / 2 - 0.3, 25.3], [L / 2 - 0.3, 23]], 1.9));
  }
  if (!nagano && kind === 'mate') kit.add(paint('#d8d0c0'), slabUp([[0.3, 23], [0.3, 25.3], [3.6, 25.3], [5, 24.9], [9.5, 23]].map(([d, y]) => [d - L / 2, y] as const), 1.9));
}

export function e2(kind: string, livery: Livery): Car {
  const cab = kind === 'cab';
  const L = cab ? E2_CAB : MIDDLE;
  return buildStreamliner({
    length: L,
    stations: cab ? E2_NOSE : [{ ...E2_FULL, d: 0 }],
    side: (pen) => sideE2(pen, livery, kind),
    fit: (kit, hull) => {
      belly(kit, { colour: '#434c78', length: L, half: E2_HALF, front: cab ? 27.8 : undefined, low: 1.3, over: 2.7 });
      // where the gear behind the skirts is cooled
      for (const d of cab ? [55, 120] : [39, 62, 75, 86, 117]) {
        for (const z of [-1, 1]) for (let i = 0; i < 4; i++) kit.add(paint('#9aa3c0'), box(6.4, 0.2, 0.16, L / 2 - d, 1.7 + i * 0.5, z * (E2_HALF - 0.78)));
      }
      if (!cab) return roofE2(kit, kind, livery.id === 'asama');
      const black = paint('#1f2326');
      kit.add(paint('#2a3038'), hull.onTop(twin(E2_GLASS)));
      kit.add(paint('#3f5560'), over(hull.onTop(twin(E2_SCREEN))));
      kit.add(paint('#9c9791'), over(hull.onTop(twin(E2_BROW))));
      for (const s of [-1, 1] as const) {
        kit.add(paint('#56707c'), over(hull.onTop(E2_PANE.map(([d, a]) => [d, s * a] as const))));
        kit.add(paint('#6d8794'), over(hull.onTop(E2_QUARTER.map(([d, a]) => [d, s * a] as const))));
        // two lamps to a side behind the pane over the windscreen, and the red ones between them
        for (const a of [0.75, 2.2]) kit.lens('head', over(hull.onTop(oval(24.1 + (a > 1 ? 0.45 : 0), s * a, 0.55, 0.55, 16)), 0.1));
        kit.lens('tail', over(hull.onTop([[23.9, s * 1.2], [24, s * 1.75], [24.7, s * 1.75], [24.6, s * 1.2]]), 0.11), true);
        // wiper and hose
        kit.add(black, over(hull.onTop([[18, s * 3.85], [18, s * 4.2], [20.4, s * 3.95], [22.9, s * 3.4], [22.9, s * 3.2], [20.3, s * 3.65]]), 0.12));
        kit.add(black, over(hull.onTop([[17.3, s * 3], [17.3, s * 3.2], [17.9, s * 4.5], [18.2, s * 4.5], [17.7, s * 3.05]]), 0.1));
        kit.add(paint('#1d2234', 'bare'), hull.seam(E2_COVER.map(([a, y]) => [s * a, y] as const), 0.22));
      }
    },
  });
}
