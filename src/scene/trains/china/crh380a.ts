import { type Livery, isLong, plainModel } from '../../../data/trains';
import { bar, box, rod } from '../../drawing/build';
import { paint } from '../../drawing/ink';
import { curve, cutaway, openAt, over, st } from '../bullet';
import { type Car, type Hull, M, type SidePen, type Station, buildStreamliner, loft, oval, singleArm, slabUp, twin } from '../kit';
import { cableEnd, drawnOut, emblem, fin, folded, post, railSign } from './crh';
import { onNose } from './sifang';

/**
 * CRH380A. Its nose and everything on its sides is where seven photographs,
 * from platforms on either side, from beside the line and from above, agree
 * that it is.
 */

const HALF = 10.5;
/** The number of a CRH380AL, which has sixteen cars. */
const LONG = 2541;
const WHITE = '#f1eee5';
const SILVER = '#b9c2c7';
const BAND = '#3b4046';
const BLUE = '#2f57ab';
const SKIRT = '#85847e';
const PLOUGH = '#8f8d85';
const SEAM = '#8f9294';
const FRAME = '#747a7e';
const DARK = '#2c3034';

const FULL = st(70, 23.05, 1.4, HALF, 10.4, 3.3, 0.7);
/** Under the nose the body ends at the edge of its paintwork; from the back of the plough on it reaches down to the rails. */
const SHAPE: Station[] = [
  st(0, 6.25, 5.75, 1.78, 6.18, 1.95, 1),
  st(0.3, 6.62, 5.15, 2.2, 6.2, 1.97, 1.3),
  st(0.8, 7.2, 4.25, 2.86, 6.23, 2, 1.6),
  st(2.2, 8.43, 3.35, 4.13, 6.29, 2.08, 2.1),
  st(3.9, 9.45, 2.83, 4.9, 6.32, 2.14, 2.2),
  st(4.6, 9.78, 2.8, 5.14, 6.32, 2.15, 1.5),
  st(5.6, 10.2, 3.05, 5.47, 6.3, 2.15, 0.9),
  st(8, 10.99, 3.48, 6.11, 6.23, 2.13, 0.6),
  st(13, 12.4, 3.95, 7.21, 6.09, 2.06, 0.2),
  st(14.7, 12.85, 4.05, 7.61, 6.09, 2.05, 0.15),
  st(15, 12.92, 0.65, 7.68, 6.09, 2.05, 2),
  st(19, 13.96, 0.65, 8.59, 6.15, 2.04, 2),
  st(26, 16.01, 1, 9.8, 6.52, 2.04, 1.5),
  st(34, 18.95, 1.3, 10.3, 7.18, 2.04, 1),
  st(43, 21.34, 1.4, 10.36, 8.07, 2.15, 0.7),
  st(54, 22.49, 1.4, HALF, 9.16, 2.7, 0.7),
  FULL,
];

const CAB = 164.1;
const MIDDLE = 153.1;
const PIVOT = 21.875;
/** The skirts are open over the wheels: heights at distances from a pivot. */
const past = (pivot: number) => ([[-11.2, 1.4], [-10.3, 2.3], [-8.6, 3], [9.2, 3], [10.7, 2.3], [11.5, 1.4]] as const).map(([d, y]) => [pivot + d, y] as const);
const NOSE = cutaway([...SHAPE, { ...FULL, d: 162 }], [[21.4, 0.75], [21.8, 2.1], [23, 2.9], [24.2, 3.05], [42, 3.05], [43.4, 2.2], [44.2, 1.4], ...past(CAB - PIVOT)]);
const BODY = cutaway([{ ...FULL, d: 0 }, { ...FULL, d: MIDDLE }], [...past(PIVOT), ...past(MIDDLE - PIVOT)]);

/** On the flank, as distances from the tip and heights: where the silver of the nose and the roof gives way to white. */
const EDGE = [
  ...curve([[4.4, 3], [4.7, 3.8], [5.1, 4.7], [6, 5.8], [7.2, 6.8], [8.6, 7.4], [11.3, 8.35], [14.2, 9.2], [18.4, 10.55], [22.4, 11.7], [27.5, 13.25], [32.4, 14.6], [37.5, 15.85], [42.6, 17.1], [47.5, 18.3], [53, 19.6], [59.3, 20.75], [66, 21.6], [74, 22.1], [84, 22.35]], 3),
] as const;
/** The lower edge of the paintwork, from the rear forwards. */
const SILL = [[30, 4.4], [23, 4.42], [17, 4.3], [13, 4.07], [10, 3.83], [7, 3.48], [4.6, 3.05]] as const;
/** The dark of the windows and the blue line below it both come to a point in front. */
const BAND_TOP = [...curve([[29, 11.8], [31, 12.35], [33, 12.9], [36, 13.55], [39.5, 14.3], [42.4, 14.95], [47.4, 15.95], [50, 16.35], [52.5, 16.57], [55.5, 16.7], [60, 16.75]], 3)] as const;
const LINE_TOP = [...curve([[20.5, 9.33], [22.7, 9.95], [24.5, 10.37], [26.5, 10.75], [28.9, 10.93], [32, 10.98], [36, 10.98]], 3)] as const;
const LINE_LOW = [...curve([[36, 10.25], [32, 10.28], [28.7, 10.25], [27, 10.15], [25.3, 9.98], [23.9, 9.75], [20.5, 9.33]], 3)] as const;
/** The driver's side window, whose upper edge follows the band. */
const SIDE_WINDOW = [
  [40.2, 12.75], [40.2, 13.5], [40.5, 13.95], [41, 14.2], [43.5, 14.85], [45.5, 15.2], [46.2, 15.15], [46.4, 14.8], [46.4, 12.7], [46.2, 12.42], [45.8, 12.35], [40.8, 12.35], [40.4, 12.45],
] as const;

function side(pen: SidePen, livery: Livery, kind: string, long: boolean): void {
  const L = pen.width;
  const cab = kind === 'cab';
  const at = (d: number): number => L - d;
  const line = (points: ReadonlyArray<readonly [number, number]>) => points.map(([d, y]) => [at(d), y] as const);
  pen.fill(0, L, pen.low, pen.high, WHITE);
  if (cab) {
    pen.poly([[0, 4.4], ...line(SILL), [L, pen.low], [0, pen.low]], SKIRT);
    pen.poly([[0, 22.4], ...line([...EDGE].reverse()), [at(3.6), pen.low], [L, pen.low], [L, pen.high], [0, pen.high]], SILVER);
    pen.poly([[0, 11.8], ...line(BAND_TOP), [0, 16.75]], BAND);
    pen.poly([[0, 10.25], ...line(LINE_LOW), ...line(LINE_TOP), [0, 10.98]], BLUE);
  } else {
    pen.fill(0, L, pen.low, 4.4, SKIRT);
    pen.fill(0, L, 22.4, pen.high, SILVER);
    pen.fill(0, L, 11.8, 16.75, BAND);
    pen.fill(0, L, 10.25, 10.98, BLUE);
  }
  // the light edge of the sill, under which the skirts are hung
  pen.fill(0, cab ? at(31) : L, 4.2, 4.38, '#b9b6ac');

  const window = (d0: number, d1: number): void => pen.pane(at(d1), at(d0), 12.25, 16.3, 0.8, FRAME, 0.14);
  const entry = (d0: number): void => {
    pen.seam(at(d0 + 5), at(d0), 7.8, 19.4, SEAM, 0.18);
    pen.pane(at(d0 + 3.6), at(d0 + 1.35), 14.5, 18.1, 0.6, FRAME, 0.14);
    pen.fill(at(d0 + 5.9), at(d0 - 0.7), 19.95, 20.1, SEAM);
  };
  /** Where the train is going, and beside it the number of the car. */
  const display = (d0: number, d1: number, d2: number): void => {
    pen.fill(at(d1), at(d0), 17.9, 18.75, '#41474b');
    pen.fill(at(d2 + 0.6), at(d2), 17.9, 18.75, '#41474b');
  };
  const socket = (d: number, slot: number): void => {
    pen.fill(at(d + 0.9), at(d), 4.9, 5.75, DARK);
    pen.fill(at(slot + 1.8), at(slot), 5.4, 5.72, DARK);
  };
  const grilles = (spans: ReadonlyArray<readonly [number, number]>): void => spans.forEach(([d0, d1]) => pen.louvre(at(d1), at(d0), 1.95, 3.25, 6, '#5d5c57', '#a5a39a'));
  const hatch = (d0: number, d1: number): void => pen.seam(at(d1), at(d0), 7.9, 9.7, '#a9aaa6', 0.1);
  const code = `${long ? LONG : livery.number}`;

  if (cab) {
    pen.glazed(line(SIDE_WINDOW), FRAME, 0.14);
    window(55.3, 62.7);
    window(66.5, 73.9);
    for (const [d0, d1] of [[103.8, 112.3], [117.8, 126.3], [132.2, 141], [146, 150.9]]) window(d0, d1);
    entry(80.1);
    emblem(pen, [at(100.1), at(93.4), at(92.6), at(88.6)], 12.95, 2.45, 0.72, ['#eeeae0', '#eeeae0']);
    [123, 119.3, 115.6].forEach((d, i) => drawnOut(pen, '和谐号'[pen.far ? 2 - i : i], at(d), 18.05, 2.55, 1.24, '#2b3140', 'li'));
    railSign(pen, at(112), 17.05, 1.95, 1.6, '#3a4a78');
    display(106, 109.3, 104.2);
    pen.disc(at(132.4), 19, 0.22, DARK);
    pen.text(`CRH380A${long ? 'L' : ''}-${code}`, at(51.3), 8.55, 1.15, '#33383c', 6.2, 'hei');
    pen.text(`一等座车 ZYS ${code}0${long ? 0 : 1}`, at(144.6), 8.5, 0.85, '#45494c', undefined, 'hei');
    pen.text(`380km/h  ${long ? 403 : 203}m`, at(107.4), 5.6, 0.55, '#6b6e70', undefined, 'hei');
    socket(35.7, 32);
    socket(CAB - 26.4, CAB - 23.6);
    hatch(87.4, 90.4);
    grilles([[47, 54.2], [57, 65], [67, 74], [95, 99.2], [100.4, 105], [111.8, 119], [121.4, 129]]);
    return;
  }
  // a door at either end, a small window beside the front one and a window to every two rows of seats
  entry(21.35);
  entry(138.65);
  window(30, 35.2);
  for (let i = 0; i < 8; i++) window(37.7 + 12.42 * i, 46.4 + 12.42 * i);
  display(31.9, 35.1, 30);
  pen.fill(at(134.4), at(133.9), 17.95, 18.7, '#41474b');
  pen.disc(at(77), 19.1, 0.22, DARK);
  const number = `${code}0${{ mid: 2, pan: 4, feed: 5, both: 5, down: 6 }[kind]}`;
  pen.text(`ZE ${number}`, at(36.8), 8.5, 0.9, '#45494c', undefined, 'hei');
  pen.text('二等座车', at(32), 8.5, 0.8, '#45494c', undefined, 'hei');
  pen.text(`二等座车 ZE ${number}`, at(129.8), 8.5, 0.85, '#45494c', undefined, 'hei');
  socket(27, 23.2);
  socket(133.6, 130.2);
  hatch(16, 19);
  hatch(145.2, 148.2);
  grilles([[36, 43.6], [46.4, 53.8], [62.6, 70.2], [77.4, 84.2], [88, 94.6], [104.6, 112], [114.4, 118.2]]);
}

/** Seen from above, half of each: the dark round the windscreen, that glass, the window beside it, and the lamps. */
const HOOD = [...curve([[24.5, 0], [24.75, 1.2], [25.3, 2.3], [26.2, 3.2], [27.1, 3.8], [29, 4.75], [31, 5.4], [33, 5.8], [36.3, 6.1], [39.7, 6], [43, 5.45], [45.9, 4.35], [47.8, 3.15], [49.6, 1.45], [50.2, 0]], 3)] as const;
const GLASS = [[26.4, 0], [26.65, 1.3], [27.5, 2.5], [28.8, 3.5], [30.2, 4.25], [31.2, 4.65], [31.8, 4.75], [32.2, 4.6], [34.4, 4], [36.4, 3.35], [37.9, 2.3], [38.9, 1.3], [39.5, 0]] as const;
const QUARTER = [[33.3, 5.05], [34, 5.35], [36, 5.45], [38, 5.4], [39.6, 5.25], [41.2, 4.9], [42.4, 4.45], [42.3, 4.2], [41.2, 3.8], [39.6, 3.4], [38.6, 3.4], [37.4, 3.75], [35.4, 4.4]] as const;
const LAMP = [
  ...curve([[16.6, 2.35], [19.2, 2.45], [21.2, 2.85], [23, 3.25], [25.1, 4.3], [27.3, 5.25], [29.7, 6.05], [30.7, 6.35]], 2),
  ...curve([[30.8, 6.6], [30, 6.72], [28.2, 6.65], [26.2, 6.45], [24.9, 6.05], [23, 5.6], [21.4, 5.1], [19.7, 4.5], [17.4, 3.3], [16.6, 2.6]], 2),
] as const;
const INNER = LAMP.map(([d, a]) => [23.7 + (d - 23.7) * 0.94, 4.75 + (a - 4.75) * 0.8 + (d - 23.7) * 0.045] as const);
/** The part of a lamp that is red at the rear of a train. */
const REAR_LAMP = [[26.3, 5.35], [28.2, 5.92], [29.9, 6.36], [29.8, 6.5], [28.2, 6.42], [26.6, 6.2]] as const;
/** Half the plough from above: at its foot, at its neck, and where it goes up into the nose. */
const PLOUGH_FOOT = [[5, 0], [5.2, 0.9], [5.75, 1.6], [6.55, 2.2], [7.6, 2.8], [9, 3.5], [11, 4.35], [13, 5.12], [15.4, 5.8]] as const;
const PLOUGH_NECK = [[6.1, 0], [6.25, 0.9], [6.6, 1.5], [7.2, 2.05], [8.1, 2.6], [9.4, 3.3], [11.2, 4.5], [13.1, 5.75], [15.4, 6.79]] as const;
const PLOUGH_TOP = [[6.6, 0], [6.75, 1], [7.1, 1.8], [7.7, 2.5], [8.6, 3.25], [9.8, 4.3], [11.4, 5.75], [13.2, 7], [15.4, 7.53]] as const;
/** Half the edge of the cover over the coupler, seen from in front, from the top down. */
const COVER = curve([[0, 9.42], [1.1, 9.36], [2, 9.18], [3, 8.8], [4, 8.05], [4.6, 7.1], [4.83, 6.1], [4.72, 5.2], [4.4, 4.45], [4, 3.9], [3.4, 3.4], [2.6, 3.06], [1.4, 2.92], [0, 2.88]], 3);

function face(kit: Car, hull: Hull, open: boolean): void {
  const dark = paint('#33383d');
  const glass = paint('#5b6d74');
  kit.add(dark, hull.onTop(twin(HOOD)));
  kit.add(glass, over(hull.onTop(twin(GLASS)), 0.08));
  const [frame, lens, rubber, fine] = [paint('#8f999e'), paint('#d9dfdc'), paint('#23272a', 'bare'), paint('#7d878c', 'bare')];
  for (const s of [1, -1] as const) {
    const on = (half: ReadonlyArray<readonly [number, number]>) => half.map(([d, a]) => [d, s * a] as const);
    kit.add(glass, over(hull.onTop(on(QUARTER)), 0.08));
    kit.add(frame, hull.onTop(on(LAMP)));
    kit.add(lens, over(hull.onTop(on(INNER)), 0.06));
    kit.lens('head', over(hull.onTop(oval(23.7, s * 4.95, 0.62, 0.5, 18)), 0.12));
    kit.lens('head', over(hull.onTop(oval(20.9, s * 3.95, 0.55, 0.42, 18)), 0.12));
    kit.lens('tail', over(hull.onTop(on(REAR_LAMP)), 0.1), true);
    if (!open) kit.add(rubber, hull.seam(COVER.map(([a, y]) => [s * a, y] as const), 0.15));
    onNose(kit, hull, { text: s > 0 ? '和' : '号', d: 14.75, a: s * 3.2, size: 2.35, wide: 1.25, turn: -s * 0.42 }, '#2b2e31', SILVER);
  }
  onNose(kit, hull, { text: '谐', d: 13.25, a: 0, size: 2.35, wide: 1.25 }, '#2b2e31', SILVER);
  // the cover opens down the middle
  if (!open) kit.add(fine, hull.seam([[0, 9.35], [0, 8.8], [0, 8.2], [0, 7.5], [0, 6.8], [0, 6.2], [0, 5.6], [0, 5], [0, 4.3], [0, 3.7], [0, 3.2]], 0.09));
  // two arms side by side hold the wiper's blade along the glass
  const black = paint('#171b1f');
  const above = (d: number, a: number, by: number): [number, number, number] => hull.crown(d, a, by).toArray();
  const thin = (points: ReadonlyArray<readonly [number, number, number]>, wide: number): void => {
    points.slice(1).forEach((q, i) => kit.add(black, bar(above(...points[i]), above(...q), wide)));
  };
  thin([[24.3, 0.25, 0.1], [25.4, 0.3, 0.3], [29.3, -1.25, 0.28], [31.9, -1.95, 0.22]], 0.11);
  thin([[24.5, -0.2, 0.1], [25.6, -0.15, 0.3], [29.3, -1.65, 0.28], [31.7, -2.35, 0.22]], 0.11);
  thin([[27.4, -2.5, 0.12], [30.4, -2.4, 0.22], [33.8, -2.1, 0.12]], 0.14);
  // the plough, drawn in under the nose and out again at its foot, runs on into the skirts
  const x = (d: number): number => CAB / 2 - d;
  const slice = (y: number): [number, number, number][] => {
    const t = (y - 0.65) / 3.35;
    const [f, n, u] = [(t - 0.463) * (t - 1) / 0.463, (t * (t - 1)) / (0.463 * -0.537), (t * (t - 0.463)) / 0.537];
    const half = PLOUGH_FOOT.map(([d, a], i) => [d * f + PLOUGH_NECK[i][0] * n + PLOUGH_TOP[i][0] * u, a * f + PLOUGH_NECK[i][1] * n + PLOUGH_TOP[i][1] * u] as const);
    return [...[...half].reverse().map(([d, a]): [number, number, number] => [x(d), y, a]), ...half.slice(1).map(([d, a]): [number, number, number] => [x(d), y, -a])];
  };
  kit.add(paint(SKIRT), loft([4.1, 3.6, 3, 2.4, 1.9, 1.5].map(slice), 0.9));
  kit.add(paint(PLOUGH), loft([1.5, 1.05, 0.65].map(slice), 0.9));
}

/** The upright walls beside a pantograph, thick where they stand on the edge of the roof and thin on top, sloping down to it in front. `way` is the end of the car they are at. */
function walls(kit: Car, x: (d: number) => number, way: 1 | -1): void {
  for (const s of [1, -1] as const) {
    const row = (d: number, top: number, thin: number): [number, number, number][] =>
      [[9, 20.1], [8.85, 22.4], [8.5, top], [8.5 - thin, top], [6.6, 22.9], [6.2, 22.2], [9, 20.1]].map(([a, y]) => [x(d), Math.min(y, top), s * a]);
    const end = [[8.87, 20.1], [8.62, 20.6], [8.2, 21.05], [7.9, 21.2], [6.6, 21.2], [6.2, 21.2], [8.87, 20.1]].map(([a, y]): [number, number, number] => [x(114.6), y, s * a]);
    const rows = [...([[MIDDLE - 0.3, 20.4, 0.7], [MIDDLE - 1, 21.4, 0.7], [143.9, 27.1, 0.7], [143, 27.35, 0.65], [126.2, 27.35, 0.65], [125, 27, 0.7], [122.3, 25.9, 0.7], [116.4, 21.9, 0.7]] as const).map(([d, top, thin]) => row(d, top, thin)), end];
    kit.add(paint(WHITE), loft(s * way < 0 ? rows : rows.map((r) => [...r].reverse()), 0.5));
  }
}

/** A pantograph between its walls at the rear end of a car, or at the front one if `way` is 1, with what the current passes through beside it. */
function current(kit: Car, way: 1 | -1, up: boolean, onwards: boolean): void {
  const roof = FULL.top;
  const x = (d: number): number => way * (d - MIDDLE / 2);
  walls(kit, x, way);
  kit.add(paint('#a9aca9'), box(30, 0.5, 11, x(134), roof + 0.15, 0));
  const seat = x(132);
  if (up) singleArm(kit, seat, roof + 0.4, -way as 1 | -1, 8.3);
  else folded(kit, seat, roof + 0.4, -way as 1 | -1);
  for (const [d, z] of [[141.4, -2.6], [141.4, 2.2], [146, -2.6]] as const) post(kit, x(d), roof + 0.4, z, 2.2);
  kit.add(M.grille, box(3, 1.1, 2.6, x(145.6), roof + 0.9, 2.4), box(2.4, 0.9, 3.2, x(121), roof + 0.8, 1.6));
  kit.add(M.steel, bar([x(141.4), roof + 2.9, -2.6], [x(146), roof + 2.9, -2.6], 0.24), bar([x(141.4), roof + 2.9, 2.2], [x(136), roof + 1.6, 1.4], 0.24));
  if (onwards) kit.add(M.steel, bar([x(146), roof + 2.9, -2.6], [x(MIDDLE - 0.4), roof + 0.9, -3.8], 0.3));
}

/** The cable that joins two pantographs along the roof. */
function cable(kit: Car, half: number): void {
  const roof = FULL.top;
  kit.add(M.light, rod(0.42, 2 * half, 'x', 0, roof + 0.25, -4, 10));
  for (let x = half - 5; x > 1 - half; x -= 12) kit.add(M.grille, box(0.7, 0.5, 1.5, x, roof - 0.1, -4));
}

export function crh380a(model: string, livery: Livery): Car {
  const kind = plainModel(model);
  const cab = kind === 'cab';
  const open = openAt('crh380a', model);
  const L = cab ? CAB : MIDDLE;
  return buildStreamliner({
    length: L,
    stations: cab ? NOSE : BODY,
    wells: true,
    hood: '#cfcabd',
    px: cab ? 16 : 12,
    open,
    side: (pen) => side(pen, livery, kind, isLong(model)),
    fit: (kit, hull) => {
      const x = (d: number): number => L / 2 - d;
      const roof = FULL.top;
      // gear between the cars, at the height of the sill
      for (const end of cab ? [-1] : [-1, 1]) for (const z of [-9.1, 9.1]) kit.add(M.dark, rod(0.85, 2.8, 'x', end * (L / 2 + 0.3), 4.9, z, 12));
      if (cab) {
        for (const d of [61.7, 76.7, 92.8, 112.5, 129, 146.3]) fin(kit, x(d), hull.crown(d, 0).y);
        face(kit, hull, !!open);
        return;
      }
      if (kind === 'mid') {
        for (const d of [22, 58, 96, 131]) fin(kit, x(d), roof);
        return;
      }
      if (kind === 'feed') {
        // the cable that joins the two pantographs runs along the roof of the car between them
        cable(kit, L / 2 - 11);
        cableEnd(kit, x(6.5), roof, 1, 6.5);
        cableEnd(kit, x(L - 6.5), roof, -1, 6.5);
        kit.add(M.grille, box(4.4, 0.9, 3.4, x(9), roof + 0.1, 4.2));
        kit.add(paint(WHITE), slabUp([[x(9) - 1.6, roof + 0.5], [x(9) + 1.6, roof + 0.5], [x(9) + 1, roof + 2.5], [x(9) - 1, roof + 2.5]], 1.1, 4.2));
        return;
      }
      if (kind !== 'both') return current(kit, -1, kind === 'pan', true);
      // in a train of sixteen two of the cars have a pantograph at either end, of which one is up
      current(kit, -1, true, false);
      current(kit, 1, false, false);
      cable(kit, 42.6);
      for (const x of [44.4, -44.4]) {
        post(kit, x, roof + 0.4, -4, 2.2);
        kit.add(M.steel, bar([x, roof + 2.9, -4], [x, roof + 1.2, 1], 0.24));
      }
    },
  });
}
