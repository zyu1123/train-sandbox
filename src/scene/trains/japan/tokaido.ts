import type { Livery } from '../../../data/trains';
import { box, rod } from '../../drawing/build';
import { paint } from '../../drawing/ink';
import { GLASS, GREEN_CARS, GREEN_PITCH, MIDDLE, PANE, belly, clover, door, over, plate, prow, row, skirted, st, walled } from '../bullet';
import { type Car, M, type SidePen, type Station, buildStreamliner, oval, slabUp, tapered, twin } from '../kit';

/**
 * Trains of the Tokaido and Sanyo Shinkansen. The N700 is measured from
 * line-scan photographs of a whole train, which show it square on; the others
 * are shaped after photographs taken from in front.
 */

// ---------------------------------------------------------------------------
// N700 series

const N700_GREY = '#a4a8aa';
const N700_FULL = st(68, 21.9, 4.9, 10.5, 9.5, 3.7, 0.7);
const N700_SHAPE: Station[] = [
  st(0, 7.9, 6.2, 1.2, 7.1, 2, 0.4),
  st(0.5, 9.1, 4.9, 3.9, 7, 2.2, 1.2),
  st(2, 10.3, 3.8, 6.3, 7, 2.3, 1.8),
  st(5, 11.3, 2.9, 8.3, 7.2, 2.5, 1.6),
  st(10, 12.55, 2.3, 9.5, 7.6, 2.5, 1.1),
  st(17, 13.95, 2.3, 10.1, 8, 2.2),
  st(21, 14.55, 4.9, 10.2, 8.3, 2),
  st(26, 15.35, 4.9, 10.3, 8.5, 1.75),
  st(31, 17.4, 4.9, 10.4, 8.8, 1.45),
  st(38, 19.55, 4.9, 10.5, 9.1, 1.5),
  st(46, 20.1, 4.9, 10.5, 9.4, 2),
  st(54, 20.9, 4.9, 10.5, 9.5, 2.8),
  st(61, 21.7, 4.9, 10.5, 9.5, 3.4),
  N700_FULL,
];
/** The skirts of the nose reach back over the first bogie, and leave the lower part of its wheels to be seen. */
const N700_NOSE = skirted(N700_SHAPE, [
  [10, 2.3], [17, 1.8], [27, 1.8], [28.6, 2.8], [47.6, 2.8], [49.2, 1.8], [50.3, 1.8], [50.5, 4.9],
]);

/** Where the body colour ends and the grey of the under side begins, along the nose. */
const N700_CHIN = [[0, 2.9], [6, 3], [16, 4.2], [25, 5.4], [30, 5.7]] as const;

function sideN700(pen: SidePen, livery: Livery, kind: string): void {
  const L = pen.width;
  const cab = kind === 'cab';
  const green = GREEN_CARS[kind];
  const kyushu = livery.id === 'sakura';
  const blue = livery.body;
  const seam = '#9aa0a6';
  const at = (d: number): number => L - d;
  pen.fill(0, L, pen.low, pen.high, kyushu ? '#dfe9e9' : '#f4f3ee');
  pen.fill(0, cab ? at(30) : L, pen.low, 5.7, N700_GREY);
  if (cab) pen.poly([...N700_CHIN.map(([d, y]) => [at(d), y] as const), [at(30), pen.low], [L, pen.low]], N700_GREY);
  pen.fill(0, cab ? at(62) : L, 21.2, pen.high, kyushu ? '#cbd5d5' : '#dddcd6');

  const entry = (x0: number, x1: number): void => door(pen, x0, x1, 8.6, 20.2, [15.8, 19.2], seam);
  const number = (x: number): void => pen.fill(x - 0.9, x + 0.9, 18.6, 20.2, blue);

  if (kyushu) {
    // one line edged in gold, which begins behind the first door
    pen.fill(0, cab ? at(61.6) : L, 10.9, 12.3, '#b99d5c');
    pen.fill(0, cab ? at(61.8) : L, 11.1, 12.1, blue);
  } else if (!cab) {
    pen.fill(0, L, 11.8, 13.4, blue);
    pen.fill(0, L, 10.7, 11.2, blue);
  }
  if (cab) {
    if (!kyushu) {
      pen.fill(0, at(48.5), 11.8, 13.4, blue);
      pen.poly([[at(35), 13], [at(41), 13.2], [at(48.6), 13.4], [at(48.6), 11.8], [at(44), 12.4]], blue);
      pen.fill(0, at(60), 10.7, 11.2, blue);
      pen.poly([[at(56), 11.05], [at(60.1), 11.2], [at(60.1), 10.7]], blue);
    }
    // the windscreen wraps over the top of the canopy, so it is drawn past the outline
    pen.poly([[at(26.3), 15.6], [at(26.3), 17], [at(33), 20.5], [at(37), 21], [at(38), 18.2], [at(37.4), 16.9], [at(35.4), 16.4], [at(32), 15.95], [at(28.5), 15.55]], '#262b30');
    pen.poly([[at(28.6), 16], [at(33.4), 18.1], [at(36.6), 18.3], [at(36.8), 17.4], [at(34.6), 16.9], [at(31.5), 16.4]], '#5c6a70');
    pen.seenThrough([[at(26.3), 15.6], [at(26.3), 17], [at(33), 20.5], [at(37), 21], [at(38), 18.2], [at(37.4), 16.9], [at(35.4), 16.4], [at(32), 15.95], [at(28.5), 15.55]]);
    pen.poly([[at(4.7), 8.55], [at(5.4), 9.15], [at(10.1), 9.75], [at(10.2), 9.35], [at(8.4), 8.75], [at(5.6), 8.4]], '#3b4046');
    pen.line([[at(4.3), 6.2], [at(3.8), 8.6], [at(4.2), 11]], 0.14, seam); // the cover over the coupler
    pen.seam(at(53), at(49.8), 8.9, 19.2, seam, 0.16);
    pen.pane(at(52), at(50.3), 14.6, 18.1, 0.7, '#30343a', 0.12);
    entry(at(59.6), at(55));
    number(at(62.4));
    pen.fill(at(68.2), at(65.8), 19.1, 19.9, '#24282c');
    row(pen, at(65.4 + 12 * 6.39 + 3.3), 13, 6.39, 3.3, 13.7, 17.1, 1.15);
    entry(at(154.5), at(149.7));
    number(at(147.6));
    pen.fill(at(146), at(141.4), 18.9, 20.3, '#24282c');
    if (kyushu) {
      pen.text('KYUSHU', at(48), 15, 0.75, '#3b4046', 2);
      pen.text('WEST JAPAN', at(45.2), 15.2, 0.75, '#3b4046', 2.8);
    } else {
      pen.poly([[at(157), 10.9], [at(169.6), 19], [at(167), 10.7], [at(165.2), 10.7], [at(165.8), 12.6], [at(162.6), 12.6], [at(160.6), 10.9]], '#4a7fc0');
      pen.text('N700', at(161.2), 12.9, 2.1, '#16244e');
    }
    pen.text(kyushu ? `781-70${livery.number}` : `783-10${livery.number}`, at(143.6), 9, 0.75, '#5a5f64');
  } else if (green) {
    const { door: gate, mark, first, sign, crew } = green;
    entry(gate - 2.4, gate + 2.4);
    if (kind === 'green-mid') plate(pen, mark, 19.4, '9', blue, 0.8);
    else pen.fill(mark - 0.8, mark + 0.8, 18.6, 20.2, blue);
    clover(pen, mark, 17.2);
    row(pen, first - 1.8, green.rows, GREEN_PITCH, 3.6, 13.7, 17.1, 1.2);
    pen.fill(sign - 2.3, sign + 2.3, 18.9, 20.3, '#24282c');
    if (crew) pen.pane(crew - 1.5, crew + 1.5, 13.9, 17.6, 1.2, '#30343a', 0.14);
    pen.text(`${crew ? 777 : 776}-10${livery.number}`, first - 0.5, 9, 0.75, '#5a5f64');
  } else {
    entry(1, 5.8);
    entry(L - 5.8, L - 1);
    number(7.8);
    number(L - 7.8);
    row(pen, 15.6, 20, 6.62, 3.3, 13.7, 17.1, 1.15);
    pen.fill(L - 17.2, L - 12.4, 18.9, 20.3, '#24282c');
    pen.fill(16, 18.4, 19.1, 19.9, '#24282c');
    pen.text(kyushu ? `788-70${livery.number}` : `787-10${livery.number}`, L - 14.8, 9, 0.75, '#5a5f64');
  }
}

export function n700(kind: string, livery: Livery): Car {
  const cab = kind === 'cab';
  const L = cab ? 170.9 : MIDDLE;
  return buildStreamliner({
    length: L,
    stations: cab ? N700_NOSE : [{ ...N700_FULL, d: 0 }],
    side: (pen) => sideN700(pen, livery, kind),
    fit: (kit, hull) => {
      belly(kit, { colour: N700_GREY, length: L, half: 10.5, front: cab ? 38.1 : undefined, low: 1.7, over: 3.3 });
      if (kind === 'motor') {
        // the pantograph sits between low walls that keep its noise in
        walled(kit, livery.id === 'sakura' ? '#cbd5d5' : '#dddcd6', -38, 21.5, [[-17, 21], [-13, 23.9], [13, 23.9], [17, 21]], 6.6);
      }
      if (!cab) return;
      for (const side of [-1, 1] as const) {
        kit.lens('head', hull.onSide([[5.6, 8.65], [8, 8.95], [8.2, 9.4], [5.9, 9.05]], side));
        kit.lens('tail', hull.onSide([[8.5, 9.02], [9.7, 9.3], [9.8, 9.6], [8.7, 9.46]], side));
      }
    },
  });
}

// ---------------------------------------------------------------------------
// 500 series

const S500_FULL = st(88, 23.06, 4.2, 10.56, 11.4, 2.15, 2.4);
const S500_SHAPE: Station[] = [
  st(0, 7.4, 6.5, 0.7, 6.95, 2, 0.3),
  st(1.5, 8.3, 5.4, 2, 6.95, 2, 0.9),
  st(5, 9.6, 4.2, 3.9, 7.1, 2, 1.5),
  st(12, 12, 3.2, 6.1, 7.8, 2, 1.7),
  st(20, 14.4, 2.8, 7.7, 8.6, 2, 1.5),
  st(26, 16.1, 4.2, 8.5, 9.2, 2, 1.8),
  st(36, 18.7, 4.2, 9.5, 10.1, 2, 2),
  st(48, 21, 4.2, 10.2, 10.8, 2.05, 2.2),
  st(62, 22.4, 4.2, 10.5, 11.2, 2.1, 2.4),
  S500_FULL,
];
const S500_NOSE = skirted(S500_SHAPE, [
  [5, 4.2], [12, 3], [20, 2.1], [25.4, 2], [27, 3.2], [45, 3.2], [46.6, 2], [48, 2], [48.2, 4.2],
]);

function side500(pen: SidePen, livery: Livery, kind: string): void {
  const L = pen.width;
  const cab = kind === 'cab';
  const green = GREEN_CARS[kind];
  const at = (d: number): number => L - d;
  const seam = '#8f949a';
  const lilac = livery.body;
  pen.fill(0, L, pen.low, pen.high, '#c6cacd');
  pen.fill(0, cab ? at(60) : L, 19.6, pen.high, '#a9afc3');
  const from = cab ? at(74) : L;
  pen.fill(0, from, 12.8, 17, '#5a6066');
  pen.fill(0, from, 10.8, 12.8, '#5f79c4');
  if (cab) {
    pen.poly([[at(76), 17], [at(72.4), 17], [at(75), 10.8], [at(76), 10.8]], '#5a6066');
    pen.poly([[at(0), 7], [at(6), 8.5], [at(14), 10.8], [at(24), 13.4], [at(40), 16.8], [at(56), 19.2], [at(62), 19.6], [at(62), 26], [at(0), 26]], lilac);
    pen.poly([[at(23), 13.8], [at(23), 17], [at(36), 21], [at(50), 24], [at(53), 21.4], [at(52), 19.8], [at(46), 17.6], [at(37), 15.5], [at(29), 13.9], [at(25), 13.3]], '#23282d');
    pen.poly([[at(31), 15.2], [at(40), 18], [at(49), 20.4], [at(50.4), 20], [at(46), 18.3], [at(37.6), 16.3], [at(32), 15]], '#55636a');
    pen.seenThrough([[at(23), 13.8], [at(23), 17], [at(36), 21], [at(50), 24], [at(53), 21.4], [at(52), 19.8], [at(46), 17.6], [at(37), 15.5], [at(29), 13.9], [at(25), 13.3]]);
    pen.line([[at(12.4), 4], [at(11.2), 8], [at(12.6), 11.8]], 0.14, seam);
    pen.seam(at(71.4), at(68), 8, 19.4, seam, 0.16);
    pen.pane(at(70.6), at(68.9), 14, 17.6, 0.6);
    pen.text('JR500', at(63.5), 13.6, 1.6, '#4b62ae');
    pen.text('WEST JAPAN', at(63.5), 12, 0.6, '#4b62ae');
    pen.seam(at(82.5), at(77.8), 8, 19.4, '#3b4046', 0.16);
    pen.pane(at(81.4), at(78.9), 13.8, 16.6, 0.8);
    row(pen, at(87 + 10 * 6.4 + 2.8), 11, 6.4, 2.8, 13.4, 16.4, 0.8);
    pen.seam(at(163), at(158.2), 8, 19.4, '#3b4046', 0.16);
    pen.text(`521-${livery.number}`, at(150), 8.8, 0.75, '#5a5f64');
    return;
  }
  for (const x of green ? [green.door - 2.4] : [1.2, L - 6]) {
    pen.seam(x, x + 4.8, 8, 19.4, '#3b4046', 0.16);
    pen.pane(x + 1.2, x + 3.6, 13.8, 16.6, 0.8);
  }
  if (green) {
    clover(pen, green.mark, 18.5);
    row(pen, green.first - 1.6, green.rows, GREEN_PITCH, 3.2, 13.4, 16.4, 0.8);
    if (green.crew) pen.pane(green.crew - 1.3, green.crew + 1.3, 13.4, 16.4, 0.8);
    pen.text(`${green.crew ? 516 : 518}-${livery.number}`, green.first, 8.8, 0.75, '#5a5f64');
    return;
  }
  row(pen, 13.6, 20, 6.4, 2.8, 13.4, 16.4, 0.8);
  pen.text(`526-${livery.number}`, L - 13, 8.8, 0.75, '#5a5f64');
}

export function s500(kind: string, livery: Livery): Car {
  const cab = kind === 'cab';
  const L = cab ? 168.7 : MIDDLE;
  return buildStreamliner({
    length: L,
    stations: cab ? S500_NOSE : [{ ...S500_FULL, d: 0 }],
    side: (pen) => side500(pen, livery, kind),
    fit: (kit, hull) => {
      belly(kit, { colour: '#b9bec4', length: L, half: 9.9, front: cab ? 35.9 : undefined });
      if (kind === 'motor') {
        // the T-shaped, wing-like collector that only this train ever had, between its big fairings
        for (const z of [-5.8, 5.8]) kit.add(paint('#c3c7ca'), box(22, 3, 0.6, -40, 22.6, z));
        kit.add(M.light, rod(1.1, 5.6, 'y', -40, 24.8, 0, 14, 0.8));
        kit.add(M.steel, box(1.5, 0.4, 9.6, -40, 27.8, 0));
      }
      if (!cab) return;
      // slanting lamps in the lower corners of the visor
      for (const s of [-1, 1]) {
        const lens = (points: [number, number][]) => hull.onFront(points.map(([a, y]): [number, number] => [s * a, y])).translate(0.04, 0.04, 0);
        kit.lens('head', lens([[2.5, 15.1], [5, 14.15], [5.5, 14.8], [2.9, 15.8]]));
        kit.lens('tail', lens([[5.15, 14.1], [5.75, 13.95], [6.1, 14.5], [5.65, 14.75]]), true);
      }
    },
  });
}

// ---------------------------------------------------------------------------
// 100 series. The nose is measured from a photograph of the side.

const S100_FULL = st(44, 25, 4.8, 10.56, 10, 3, 0.6);
const S100_NOSE: Station[] = [
  st(0, 8.6, 7.4, 0.9, 8, 2, 0.3),
  st(0.5, 9.8, 6.9, 1.9, 8, 2, 0.6),
  st(1.4, 11, 6.1, 2.8, 8.1, 2.05, 1),
  st(3, 12.45, 5.2, 3.8, 8.3, 2.1, 1.3),
  st(5.7, 14.1, 4.8, 5.7, 8.6, 2.2, 1.3),
  st(8.6, 15.7, 4.8, 7.6, 9, 2.3, 1.1),
  st(11, 16.9, 4.8, 8.7, 9.3, 2.4, 0.9),
  st(15.7, 18.9, 4.8, 9.8, 9.7, 2.5, 0.7),
  st(20.7, 20.6, 4.8, 10.25, 10, 2.5, 0.6),
  st(22.9, 22.2, 4.8, 10.4, 10, 2.3, 0.6),
  st(24.8, 23.6, 4.8, 10.45, 10, 2.15, 0.6),
  st(27.7, 24.6, 4.8, 10.5, 10, 2.15, 0.6),
  st(30.5, 25, 4.8, 10.55, 10, 2.3, 0.6),
  st(36, 25, 4.8, 10.56, 10, 2.7, 0.6),
  S100_FULL,
];
/** The two cars with an upper deck, whose roof is higher than that of the rest. */
const S100_DOUBLE = st(0, 28, 4.8, 10.56, 10, 3.4, 0.6);

function side100(pen: SidePen, livery: Livery, kind: string): void {
  const L = pen.width;
  const at = (d: number): number => L - d;
  const cab = kind === 'cab';
  const blue = livery.body;
  const [frame, seam] = ['#c9ccc8', '#8d938f'];
  pen.fill(0, L, pen.low, pen.high, '#f1f0e9');
  pen.fill(0, cab ? at(3) : L, pen.low, 7, blue);
  pen.fill(0, cab ? at(33) : L, 13.7, 18.4, blue);
  pen.fill(0, cab ? at(27) : L, 12.6, 13.1, blue);
  if (cab) {
    pen.poly([[at(33.1), 18.4], [at(32.4), 18.2], [at(31.7), 17.8], [at(27.5), 13.7], [at(33.1), 13.7]], blue);
    pen.poly([[at(27.1), 13.1], [at(26.9), 13.1], [at(26.4), 12.6], [at(27.1), 12.6]], blue);
    // the slit of the lamps, the side window of the cab, and in front of it the windscreen
    pen.poly([[at(25.9), 20.75], [at(29.7), 24.1], [at(34.4), 24.2], [at(34.5), 21.3]], '#2d3338');
    pen.poly([[at(27.1), 21.3], [at(30), 23.6], [at(33.8), 23.7], [at(33.8), 21.8]], '#66757b');
    pen.seenThrough([[at(25.9), 20.75], [at(29.7), 24.1], [at(34.4), 24.2], [at(34.5), 21.3]], 0.85);
    door(pen, at(40.6), at(37), 9.1, 20.2, [14.6, 18.6], seam, 2);
    door(pen, at(46.8), at(41.7), 8.6, 20.4, [15.6, 19]);
    pen.fill(at(49.4), at(48.4), 19.2, 20.2, '#3b4a5e');
    for (let i = 0; i < 7; i++) pen.pane(at(53 + i * 13 + 9.6), at(53 + i * 13), 14.3, 17.9, 0.7, frame, 0.25);
    door(pen, at(152.6), at(147.6), 8.6, 20.4, [15.6, 19]);
    pen.text(`123-${livery.number}`, at(25), 9.4, 0.9, '#2b4a86');
    return;
  }
  for (const x of [1.6, L - 6.6]) door(pen, x, x + 5, 8.6, 20.4, [15.6, 19]);
  if (kind === 'diner') {
    // big panes for the restaurant upstairs, and next to nothing below
    for (let i = 0; i < 9; i++) pen.pane(24 + i * 11.4 + (i > 1 ? 3 : 0), 32.6 + i * 11.4 + (i > 1 ? 3 : 0), 19.7, 24.7, 0.7, '#5b6064', 0.2);
    for (const x of [60, 84]) pen.pane(x, x + 2, 9.6, 11.4, 0.2, '#5b6064', 0.15);
    pen.text('JR', L - 17, 16, 3.4, '#f1f0e9');
  } else if (kind === 'green') {
    for (let i = 0; i < 12; i++) {
      pen.pane(20.6 + i * 9.8, 28 + i * 9.8, 20, 23.9, 0.7, '#5b6064', 0.2);
      pen.pane(21.8 + i * 9.8, 26.8 + i * 9.8, 8.7, 11.7, 0.5, '#5b6064', 0.2);
    }
    pen.fill(9, 11, 14.8, 16.8, '#3f8f5a');
  } else {
    for (let i = 0; i < 10; i++) pen.pane(15.4 + i * 12.8, 25 + i * 12.8, 14.3, 17.9, 0.7, frame, 0.25);
  }
  pen.text(`${{ diner: 168, green: 149, motor: 126 }[kind] ?? 125}-${livery.number}`, L / 2, 9.2, 0.9, '#2b4a86');
}

export function s100(kind: string, livery: Livery): Car {
  const cab = kind === 'cab';
  const L = cab ? 162.8 : MIDDLE;
  const double = kind === 'diner' || kind === 'green';
  const top = double ? 28 : 25;
  return buildStreamliner({
    length: L,
    stations: cab ? S100_NOSE : [double ? S100_DOUBLE : { ...S100_FULL, d: 0 }],
    side: (pen) => side100(pen, livery, kind),
    fit: (kit, hull) => {
      belly(kit, { colour: livery.body, length: L, half: 10.56, front: cab ? 30 : undefined });
      if (double) for (const x of [-52, 52]) kit.add(paint('#e2e1da'), box(30, 1, 13, x, top - 0.2, 0));
      else for (let x = cab ? -62 : -58; x < (cab ? 34 : 62); x += 23) kit.add(paint('#e2e1da'), box(17, 0.9, 12, x, top - 0.1, 0));
      if (kind === 'motor') {
        walled(kit, '#e2e1da', -44, top, [[-15, top - 1.2], [-12, top + 1.9], [12, top + 1.9], [15, top - 1.2]], 6.4, 5.6);
      }
      if (!cab) return;
      const x = L / 2;
      const plough = paint(livery.body);
      kit.add(plough, tapered(prow(x - 2.4, 9, 9.3, 17), prow(x - 3.6, 8.6, 9.7, 19), 1.2, 5.4));
      kit.add(paint('#dcdbd3'), slabUp([[x - 37.5, 24.9], [x - 39.6, 27.6], [x - 38, 27.6], [x - 34, 24.9]], 0.3)); // the fin of the aerial
      kit.add(GLASS, hull.onTop(twin([[20.9, 0], [21.3, 3], [22.6, 5.6], [24.8, 7.6], [28.7, 7.4], [28.3, 4], [28.1, 0]])));
      kit.add(PANE, over(hull.onTop([[22, 0.25], [22.4, 3], [23.5, 5.1], [25, 6.5], [27.5, 6.4], [27.2, 3.4], [27.1, 0.25]])));
      kit.add(PANE, over(hull.onTop([[22, -0.25], [22.4, -3], [23.5, -5.1], [25, -6.5], [27.5, -6.4], [27.2, -3.4], [27.1, -0.25]])));
      const ring = oval(0, 9.6, 3.6, 3.4, 60);
      kit.add(paint('#8d938f', 'bare'), hull.seam([...ring, ring[0]]));
      for (const side of [-1, 1] as const) {
        kit.add(GLASS, hull.onSide([[6, 10.2], [6.5, 11.2], [11, 11.45], [11.7, 10.9], [11.3, 10.3], [6.6, 10]], side));
        kit.lens('head', over(hull.onSide([[6.6, 10.35], [6.9, 11], [9, 11.15], [9, 10.4]], side), 0.06));
        kit.lens('tail', over(hull.onSide([[9.3, 10.4], [9.3, 11.15], [10.9, 11.15], [11.1, 10.7], [10.8, 10.5]], side), 0.06));
      }
    },
  });
}
