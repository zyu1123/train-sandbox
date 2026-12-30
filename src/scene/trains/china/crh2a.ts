import { type Livery, isLong, plainModel } from '../../../data/trains';
import { bar, box, rod } from '../../drawing/build';
import { type Paint, paint } from '../../drawing/ink';
import { curve, cutaway, openAt, over, st } from '../bullet';
import { type Car, type Hull, M, type SidePen, type Station, buildStreamliner, loft, oval, singleArm, slabUp, tapered, twin } from '../kit';
import { SILICONE, drawnOut, emblem, fin, folded, hood, post, railSign } from './crh';
import { onNose } from './sifang';

/**
 * CRH2A of the first batches, the E2 series of Japan in the colours of China.
 * Its nose and everything on its sides and roof is where photographs of cars 1
 * and 8 from either side, from in front and from above agree that it is; the
 * middle cars are from one photograph of a whole train. The first class at the
 * rear of the CRH2B, which is the same with sixteen cars, is from another.
 */

const HALF = 10.56;
/** The number of a CRH2B. */
const LONG = 2115;
const WHITE = '#f1eee5';
const BLUE = '#2b5cab';
const INKED = '#262a2f';
const SKIRT = '#e4e1d7';
const REVEAL = '#aeaba2';
const FRAME = '#30353a';
const DARK = '#2c3034';
const GRIP = '#8f9397';

const FULL = st(60, 23.1, 1.4, HALF, 11.8, 3.2, 1.3);
/** Under the nose the body ends at the seam of the plough; behind that it reaches down to the rails. The glazing stands on shoulders, with a hollow between. */
const SHAPE: Station[] = [
  st(0, 6.51, 4.3, 1.41, 5.85, 2.02, 0.7),
  st(0.5, 7.32, 3.85, 1.9, 5.9, 2.03, 0.75),
  st(2, 8.69, 3.62, 3.9, 6.04, 1.99, 0.7),
  st(4.5, 9.94, 3.42, 6.78, 6.31, 1.93, 0.55),
  st(8, 11.6, 3.4, 7.86, 6.96, 1.92, 0.45),
  st(12, 13.41, 3.5, 8.37, 7.77, 1.92, 0.5),
  st(14.9, 14.7, 3.6, 8.64, 8.32, 1.85, 0.52),
  st(15.2, 14.85, 0.45, 8.67, 8.38, 1.84, 0.97),
  st(17, 15.67, 0.45, 8.83, 8.72, 1.8, 0.95),
  { ...st(22, 18.68, 1, 9.38, 9.55, 1.65, 1), hollow: 0.6 },
  { ...st(27, 21.14, 1.2, 9.97, 10.27, 1.63, 1.1), hollow: 0.9 },
  { ...st(33, 22.09, 1.3, 10.3, 11, 1.79, 1.2), hollow: 1 },
  st(41, 22.32, 1.4, 10.52, 11.76, 2.84, 1.3),
  st(50, 23, 1.4, HALF, 12.1, 3.47, 1.3),
  FULL,
];

const CAB = 159.06;
const MIDDLE = 153.1;
const PIVOT = 21.875;
/** The skirts slope up in front of a bogie and end in a round corner behind it: heights at distances from its pivot. */
const past = (pivot: number) => ([[-14.4, 1.4], [-11.2, 2.6], [-8.7, 2.85], [8.3, 2.8], [9.3, 2.1], [10.1, 1.4]] as const).map(([d, y]) => [pivot + d, y] as const);
const NOSE = cutaway([...SHAPE, { ...FULL, d: 157 }], [[15.6, 0.45], [16.4, 1.3], [17.6, 1.9], [19.4, 2.35], [22, 2.5], [25, 2.75], [36, 2.95], [37.6, 2.5], [38.9, 1.4], ...past(CAB - PIVOT)]);
const BODY = cutaway([{ ...FULL, d: 0 }, { ...FULL, d: MIDDLE }], [...past(PIVOT), ...past(MIDDLE - PIVOT)]);

/** The blue line comes to a point under the windscreen: its edges as distances from the tip and heights. */
const LINE_TOP = [...curve([[26, 10.4], [28.3, 10.88], [31.1, 11.28], [34.2, 11.58], [38, 11.72], [44, 11.75], [60, 11.75]], 3)] as const;
const LINE_LOW = [...curve([[60, 10.75], [44, 10.7], [38, 10.6], [34.2, 10.5], [31.2, 10.45], [28.2, 10.38], [26, 10.4]], 3)] as const;
/** The seam between the nose and the plough, up to where the skirts are bolted on. */
const SEAM = [[4.6, 3.48], [7, 3.42], [10, 3.47], [15, 3.62], [20, 3.8], [25.3, 4.05]] as const;

/** Which car the drawings of a middle one are of, for the number on it. */
const CARS_OF_8: Record<string, number> = { green: 7, pan: 6, feed: 5, down: 4, mid: 3, even: 2 };
const CARS_OF_16: Record<string, number> = { 'green-even': 2, green: 3, both: 4, odd: 5, even: 6, buffet: 8 };

function side(pen: SidePen, livery: Livery, kind: string, long: boolean): void {
  const L = pen.width;
  const cab = kind === 'cab' || kind === 'tail';
  const at = (d: number): number => L - d;
  const line = (points: ReadonlyArray<readonly [number, number]>) => points.map(([d, y]) => [at(d), y] as const);
  pen.fill(0, L, pen.low, pen.high, WHITE);

  // the skirts hang from a row of bolts, which runs higher at the ends of a car
  const ends = cab ? [[L - 9, L]] : [[0, 9], [L - 9, L]];
  const from = cab ? 25.3 : 0;
  pen.fill(0, at(from), pen.low, 4.2, SKIRT);
  for (const [d0, d1] of ends) pen.fill(at(d1), at(d0), pen.low, 5.5, SKIRT);
  const bolts = (d0: number, d1: number, y: number): void => {
    pen.fill(at(d1), at(d0), y, y + 0.16, '#b1aea4');
    for (let d = d0 + 1; d < d1; d += 2.4) pen.fill(at(d + 0.22), at(d), y + 0.04, y + 0.3, '#77756e');
    pen.quiet(at(d1), at(d0), y - 0.15, y + 0.4);
  };
  bolts(cab ? from : 9, L - 9, 4.2);
  for (const [d0, d1] of ends) bolts(d0, d1, 5.5);
  const joints = (...at0: number[]): void => at0.forEach((d) => pen.fill(at(d + 0.1), at(d), 1.4, 4.2, '#a9a69c'));

  if (cab) {
    pen.poly([[0, 10.75], ...line(LINE_LOW), ...[...line(LINE_TOP)], [0, 11.75]], BLUE);
    pen.line(line(SEAM), 0.15, '#7b7a74');
    SEAM.slice(1).forEach(([d1, y1], i) => pen.quiet(at(d1), at(SEAM[i][0]), Math.min(y1, SEAM[i][1]) - 0.15, Math.max(y1, SEAM[i][1]) + 0.15));
  } else pen.fill(0, L, 10.75, 11.75, BLUE);

  const window = (d0: number, wide: number, r = 0.9): void => pen.pane(at(d0 + wide), at(d0), 12.3, 16.35, r, FRAME, 0.16);
  /** A door stands a little back in its opening, under a gutter and over a step. */
  const entry = (d0: number, wide = 5.3, low = 7.7, high = 19.4, glass: readonly [number, number, number, number] = [1.35, 3.85, 14.4, 18.05]): void => {
    const [x0, x1] = [at(d0 + wide), at(d0)];
    pen.round(x0 - 0.35, x1 + 0.35, low - 0.3, high + 0.3, 0.95, REVEAL);
    pen.round(x0, x1, low, high, 0.7, WHITE);
    pen.fill(x0, x1, 10.75, 11.75, BLUE);
    // one line round the opening is enough
    for (const [a, b, c, d] of [[x0 - 0.14, x0 + 0.24, low, high], [x1 - 0.24, x1 + 0.14, low, high], [x0, x1, low - 0.1, low + 0.24], [x0, x1, high - 0.24, high + 0.1]]) pen.quiet(a, b, c, d);
    pen.pane(at(d0 + glass[1]), at(d0 + glass[0]), glass[2], glass[3], 0.72, FRAME, 0.12);
    pen.fill(x0 - 0.3, x1 + 0.6, high + 0.52, high + 0.68, '#a5a49e');
    pen.fill(x0 + 0.5, x1 - 0.5, low - 0.42, low - 0.08, '#6f7173');
  };
  /** Where the train is going, and beside it the number of the car. */
  const display = (d0: number, wide: number, y = 18): void => pen.fill(at(d0 + wide), at(d0), y, y + 1, '#41474b');
  const hatch = (d0: number, wide = 2.3): void => pen.seam(at(d0 + wide), at(d0), 8.1, 9.5, '#b3b1a9', 0.1);
  const socket = (d: number, slot: number): void => {
    pen.fill(at(d + 0.9), at(d), 4.6, 5.35, DARK);
    pen.fill(at(slot + 1.7), at(slot), 5, 5.38, DARK);
  };
  const grilles = (...spans: [number, number][]): void => spans.forEach(([d0, d1]) => pen.louvre(at(d1), at(d0), 1.75, 3.45, 7, '#8d897e', '#dcd9ce'));
  const code = `${long ? LONG : livery.number}`;

  if (cab) {
    // car 8 in front, car 1 behind: they do not have the same windows
    const first = kind === 'cab';
    emblem(pen, [at(42.9), at(36), at(35.7), at(31.5)], 12.55, 2.25, 0.55, [INKED, BLUE]);
    pen.text(`CRH2${long ? 'B' : 'A'}-${code}`, at(38.2), 8.15, 1.15, '#33383c', 5.6, 'hei');
    // the crew's door between two rails
    entry(44.2, 3.4, 7.9, 18.7, [0.75, 2.75, 14.2, 17.2]);
    pen.fill(at(46.9), at(45.9), 12, 13.4, '#a3a29a');
    for (const d of [43.65, 48.05]) pen.line([[at(d), 8.5], [at(d), 15.6]], 0.2, '#4d5154');
    entry(52.6);
    if (first) for (let i = 0; i < 6; i++) window(61.7 + 12.26 * i, 9.9);
    else if (long) for (let i = 0; i < 8; i++) window(63.2 + 7.25 * i, 5);
    else for (let i = 0; i < 5; i++) window(60.9 + 12.15 * i, 9.7);
    if (first || !long) window(first ? 135.6 : 121.5, 5);
    if (first) {
      entry(143.3, 6.7, 7.7, 19.6, [2.5, 5, 14.7, 18.3]);
      display(61.3, 0.8);
      display(62.8, 3.5);
      display(139.8, 0.8, 18.4);
    } else {
      entry(131.7);
      display(61.1, 0.8);
      display(121.2, 3.5, 18.4);
      display(125.5, 0.8, 18.4);
    }
    [100.2, 95.3, 90.4].forEach((d, i) => drawnOut(pen, '和谐号'[pen.far ? 2 - i : i], at(d), 18.35, 3, 1.26, INKED, 'li'));
    railSign(pen, at(85.9), 17.1, 2.4, 1.9, BLUE);
    pen.disc(at(82.4), 18.2, 0.24, DARK);
    pen.text(long && !first ? `ZY ${code}01  一等座车` : `ZE ${code}0${first ? 0 : 1}  二等座车`, at(first ? 135.2 : 123.6), 8.2, 0.85, '#45494c', undefined, 'hei');
    pen.text(`250km/h  ${long ? 401.4 : 201.4}m`, at(78.4), 5.95, 0.5, '#6b6e70', undefined, 'hei');
    socket(31, 27.3);
    pen.fill(at(47.2), at(46.2), 4.85, 5.35, DARK);
    pen.fill(at(46.7), at(45.5), 1.95, 2.5, DARK);
    socket(CAB - 25, CAB - 28.4);
    hatch(48.7);
    hatch(CAB - 5.2, 2);
    hatch(CAB - 2.6, 2);
    joints(25.3, 40, 49.9, 59.3, 72, 84, 97, 110, 121);
    grilles([50.7, 58.6], first ? [91.2, 96.3] : [82.6, 88], first ? [112, 116.4] : [113.7, 117.4], [118, 121.6]);
    return;
  }

  // whose number it is: in a train of sixteen the dining car has no seats, and cars 2 and 3 are first class
  const green = kind === 'green' || kind === 'green-even';
  const kitchen = kind === 'feed' || kind === 'buffet';
  const car = (long ? CARS_OF_16 : CARS_OF_8)[kind];
  const [far, words] = kind === 'green' ? [41.4, 36.9] : kind === 'green-even' ? [130.8, 125.6] : [11.6, kitchen ? 17.8 : 16.6];
  pen.text(`${green ? 'ZY' : kitchen ? (long ? 'CA' : 'ZEC') : 'ZE'} ${code}0${car}`, at(far), 8.4, 0.85, '#45494c', undefined, 'hei');
  pen.text(green ? '一等座车' : kitchen ? (long ? '餐车' : '二等座车/餐车') : '二等座车', at(words), 8.4, 0.75, '#45494c', undefined, 'hei');
  joints(30.6, 43, 56, 69, 82, 95, 108);
  // the net in front of the fan, and the slats beyond it
  pen.louvre(at(41.6), at(31.4), 1.75, 3.45, 5, '#6d6a62', '#b9b5a9');
  grilles([52.6, 58.6], [61.5, 67], [70.6, 76.4], [80.4, 86.6], [93, 98.6], [110.4, 115.8]);
  socket(26.2, 22.6);
  socket(129, 125.4);
  hatch(L - 14.2, 2.8);
  if (kind === 'green') {
    // first class: a small window to every row of seats, and one door only
    window(12.6, 5.1);
    entry(29.1);
    for (let i = 0; i < 13; i++) window(42.2 + 7.25 * i, 5.1);
    window(140.4, 3.8);
    display(41.2, 0.8);
    display(42.8, 3.4);
    hatch(21.4, 2);
    hatch(24, 2);
    return;
  }
  // the rear door of the car with the buffet stands further from the end
  entry(kitchen ? 124.4 : 138.6);
  if (kind === 'green-even') {
    entry(0.6);
    for (let i = 0; i < 17; i++) window(12.65 + 7.25 * i, 5.1);
    display(13.6, 5.5);
    display(133.2, 0.9);
    return;
  }
  display(kitchen ? 120 : 131.8, 0.8, 18.2);
  if (kitchen || kind === 'mid' || kind === 'odd') {
    entry(20.4);
    window(31.2, 4.3);
    for (let i = 0; i < (kitchen ? 5 : 8); i++) window(38.2 + 12.25 * i, 9.7);
    if (kitchen) {
      window(103.6, 6.9);
      window(115.5, 7.5);
    }
    display(30.2, 0.7);
    display(31.7, 3.4);
    return;
  }
  // seats from end to end, and a wide window to every two rows
  entry(0.6);
  for (let i = 0; i < 10; i++) window(13.6 + 12.24 * i, 9.9);
  display(12.8, 0.8);
  display(14.4, 3.4);
}

/** Seen from above, half of each: the blue under the glazing, its dark frame, the windscreen, the pane over it with the lamps behind, and the two panes to the side. */
const PATCH = [
  ...curve([[14.7, 0], [14.8, 1.3], [15.1, 2.3], [15.6, 3.2], [16.2, 4], [17, 4.7], [17.8, 5.2], [18.8, 5.55], [20, 5.82], [21.3, 6.02], [22.8, 6.22], [24.2, 6.43], [25.6, 6.6], [27, 6.7], [28.2, 6.71], [29.3, 6.64], [30.3, 6.55], [31, 6.42]], 3),
  [31.2, 5.9], [30.6, 5.4], [29.2, 4.6], [27.7, 3.7], [26.2, 2.2], [25.4, 0.9], [25.3, 0],
] as [number, number][];
const GLAZING = curve([
  [17.1, 0], [17.2, 1], [17.5, 2], [17.95, 2.85], [18.7, 3.8], [19.5, 4.45], [20.5, 4.97], [21.8, 5.33], [23.4, 5.64], [25, 5.93], [26.8, 6.2], [28.3, 6.35], [29.7, 6.44], [30.9, 6.45],
  [31.4, 6.35], [31.67, 6.15], [31.75, 5.9], [31.6, 5.6], [31.1, 5.25], [30.4, 4.8], [29.6, 4.3], [28.7, 3.75], [27.9, 3.2], [27, 2.45], [26.2, 1.5], [25.85, 0.7], [25.75, 0],
], 2);
const SCREEN = [[17.5, 0], [17.7, 1.2], [18.2, 2.4], [18.9, 3.4], [19.6, 4.2], [23.95, 3.75], [23.1, 2.85], [22.4, 1.9], [21.8, 0.9], [21.6, 0]] as const;
const BROW = [[22.45, 0], [22.65, 0.9], [23.35, 2], [24.2, 2.95], [25.05, 3.65], [27.55, 3.2], [26.7, 2.25], [26, 1.25], [25.6, 0.5], [25.5, 0]] as const;
const PANE = [[20.4, 4.7], [21.8, 5.1], [23.5, 5.42], [25.3, 5.74], [27.2, 6], [28.8, 6.13], [30.4, 6.2], [31, 6.14], [31.3, 5.92], [31.05, 5.62], [29.4, 5.35], [27.4, 5.02], [25, 4.2]] as const;
const QUARTER = [[25.85, 4.05], [28.15, 3.65], [29.3, 4.25], [30.1, 4.72], [30.85, 5.27], [29.5, 5.08], [28.1, 4.8], [26.9, 4.45]] as const;
const RED = [[24.1, 2.05], [24.85, 3], [26.35, 3], [25.55, 2.05]] as const;
/** The lamps beside the nose that the first ten CRH2B were given, like eyes that slant. */
const EYE = [...curve([[6.55, 3.1], [7.9, 3.4], [9.8, 3.78]], 3), ...curve([[10.5, 4.45], [11.2, 4.95], [12.25, 5.36]], 3), ...curve([[12.25, 5.36], [11, 5.23], [9.9, 4.97], [8.65, 4.64], [7.7, 4.2], [6.95, 3.6], [6.55, 3.1]], 3).slice(1, -1)] as const;
/** Half the edge of the cover over the coupler, seen from in front, from the top down. */
const COVER = curve([[0, 9.55], [1.4, 9.5], [2.6, 9.28], [3.6, 8.95], [4.75, 8.3], [5.5, 7.65], [5.85, 6.9], [5.95, 6.1], [5.9, 5.3], [5.7, 4.65], [5.1, 4.15], [4.1, 3.9], [2.2, 3.75], [0, 3.7]], 3);
/** Half the plough from above at a row of heights: drawn in under the nose, and out again to an upright lip with a ridge in the middle. */
const PLOUGH = [
  [3.75, [[4.9, 0], [6, 2], [7.8, 3.8], [10, 5.7], [11.9, 7], [13.2, 7.72], [14.3, 8.15], [15.3, 8.41]]],
  [2.8, [[4.6, 0], [5.7, 1.7], [7.6, 3.3], [10, 5.1], [11.9, 6.5], [13.2, 7.38], [14.3, 7.94], [15.3, 8.25]]],
  [2, [[4.5, 0], [5.6, 1.6], [7.5, 3.1], [10, 4.8], [11.9, 6.25], [13.2, 7.18], [14.3, 7.74], [15.3, 8.06]]],
  [1.3, [[4, 0], [5.5, 2], [7.7, 3.7], [10.3, 5.5], [12, 6.7], [13.3, 7.36], [14.3, 7.7], [15.3, 7.9]]],
  [0.45, [[3.2, 0], [5.4, 1.85], [7.7, 3.6], [10.4, 5.35], [12, 6.55], [13.3, 7.2], [14.3, 7.52], [15.3, 7.71]]],
] as const;

function face(kit: Car, hull: Hull, open: boolean, eyes: boolean): void {
  const glass = paint('#5b6d74');
  kit.add(paint(BLUE), hull.onTop(twin(PATCH)));
  kit.add(paint('#2a2f34'), over(hull.onTop(twin(GLAZING)), 0.05));
  kit.add(glass, over(hull.onTop(twin(SCREEN)), 0.11));
  kit.add(paint('#8d9a9c'), over(hull.onTop(twin(BROW)), 0.11));
  const [rubber, fine, black] = [paint('#23272a', 'bare'), paint('#7d878c', 'bare'), paint('#171b1f')];
  const above = (d: number, a: number, by: number): [number, number, number] => hull.crown(d, a, by).toArray();
  const thin = (points: ReadonlyArray<readonly [number, number, number]>, wide: number): void => {
    points.slice(1).forEach((q, i) => kit.add(black, bar(above(...points[i]), above(...q), wide)));
  };
  for (const s of [1, -1] as const) {
    const on = (half: ReadonlyArray<readonly [number, number]>) => half.map(([d, a]) => [d, s * a] as const);
    kit.add(glass, over(hull.onTop(on(PANE)), 0.11));
    kit.add(paint('#66787e'), over(hull.onTop(on(QUARTER)), 0.11));
    // two lamps to a side behind the upper pane, and a red one beside them
    for (const [d, a] of [[23.95, 0.5], [24.4, 1.45]]) kit.lens('head', over(hull.onTop(oval(d, s * a, 0.72, 0.4, 16)), 0.16));
    kit.lens('tail', over(hull.onTop(on(RED)), 0.16), true);
    if (!open) kit.add(rubber, hull.seam(COVER.map(([a, y]) => [s * a, y] as const), 0.16));
    if (eyes) {
      kit.add(paint('#4b5054'), hull.onTop(on(EYE)));
      kit.add(paint('#c9d2d2'), over(hull.onTop(on(EYE.map(([d, a]) => [9.2 + (d - 9.2) * 0.88, 4.25 + (a - 4.25) * 0.74 + (d - 9.2) * 0.04] as const))), 0.06));
      kit.lens('head', over(hull.onTop(oval(8.7, s * 4.2, 0.62, 0.4, 16)), 0.12));
    }
    // the wipers rest upright along the posts
    thin([[18.35, s * 3.9, 0.1], [19.4, s * 3.75, 0.32], [21.3, s * 3.65, 0.3]], 0.13);
    thin([[19.7, s * 3.9, 0.2], [21.4, s * 3.65, 0.22], [23, s * 3.4, 0.18]], 0.15);
    thin([[18.35, s * 3.9, 0.12], [17.8, s * 3.75, 0.2], [17.75, s * 3.25, 0.1]], 0.08);
    onNose(kit, hull, { text: s > 0 ? '和' : '号', d: 12.85, a: s * 3.1, size: 1.9, wide: 1.45, turn: -s * 0.5 }, '#2b2e31', WHITE);
  }
  onNose(kit, hull, { text: '谐', d: 12.3, a: 0, size: 1.9, wide: 1.45 }, '#2b2e31', WHITE);
  // the cover opens down the middle
  if (!open) kit.add(fine, hull.seam([[0, 9.5], [0, 8.8], [0, 8], [0, 7.2], [0, 6.4], [0, 5.6], [0, 4.8], [0, 4]], 0.08));
  const x = (d: number): number => CAB / 2 - d;
  // more heights between those, on curves from the top to the bottom
  const down = PLOUGH[0][1].map((_, i) => ([0, 1] as const).map((k) => curve(PLOUGH.map(([y, half]) => [y, half[i][k]] as const), 3)));
  const slices = down[0][0].map(([y], r) => {
    const half = down.map(([d, a]) => [d[r][1], a[r][1]] as const);
    return [
      ...[...half].reverse().map(([d, a]): [number, number, number] => [x(d), y, a]),
      ...half.slice(1).map(([d, a]): [number, number, number] => [x(d), y, -a]),
    ];
  });
  kit.add(paint(SKIRT), loft(slices, 0.6));
}

/** Two dark strips along the roof on which one can walk, through a row of distances from the front. */
function strips(kit: Car, hull: Hull, ...along: number[]): void {
  const across = [5.6, 5, 4.4, 3.8, 3.25];
  for (const s of [1, -1] as const) {
    const row = (d: number): [number, number, number][] => (s > 0 ? across : [...across].reverse()).map((a) => hull.crown(d, s * a, 0.07).toArray());
    kit.add(paint(GRIP), loft([...along].reverse().map(row), 0.6));
  }
}

/** The box along the roof of a driving car, with a row of pedestals for the aerials. */
function aerials(kit: Car, hull: Hull, x: (d: number) => number): void {
  const cream = paint('#e9e5d8');
  const top = (d: number): number => hull.crown(d, 0).y + 0.88;
  const slice = (d: number, out = 0) => ({ x: x(d), half: 2.33 + out, foot: hull.crown(d, 2.3).y - 0.35, flat: 1.95 + out, top: top(d) + out });
  kit.add(cream, hood([slice(157.6), slice(100), slice(70), slice(60), slice(49.6), { x: x(44.3), half: 2.1, foot: hull.crown(44.3, 2.1).y - 0.35, flat: 2, top: hull.crown(44.3, 0).y + 0.08 }]));
  for (const d of [50.5, 54.6, 62.6, 71.2, 89.3, 107.1, 125, 141.4]) kit.add(paint('#8a877d', 'bare'), hood([slice(d + 0.14, 0.05), slice(d, 0.05)]));
  // two small windows in the slope
  for (const z of [-1.15, 1.15]) kit.add(paint('#4b4d4e'), box(0.5, 0.1, 0.55, x(46.6), (hull.crown(44.3, 0).y + top(49.6)) / 2 - 0.02, z));
  [51.9, 58, 65.05, 73.9, 90, 106.4, 122.9, 139.5, 155.6].forEach((d, i) => {
    const y = top(d);
    kit.add(cream, tapered([[x(d + 1.15), 1.6], [x(d - 1.15), 1.6], [x(d - 1.15), -1.6], [x(d + 1.15), -1.6]], [[x(d + 0.85), 1.2], [x(d - 0.85), 1.2], [x(d - 0.85), -1.2], [x(d + 0.85), -1.2]], y - 0.05, y + 0.72));
    kit.add(paint('#7d7b73'), box(1.9, 0.12, 2.6, x(d), y + 0.77, 0));
    if (i === 2 || i === 3) kit.add(M.grille, rod(0.22, 1.5, 'y', x(d), y + 1.55, 0, 10, 0.14));
    else if (i === 1) kit.add(M.grille, rod(0.62, 0.3, 'y', x(d), y + 0.95, 0, 14, 0.4));
    else fin(kit, x(d), y + 0.9);
  });
}

/** The half-open cover over the end of the cable: low at one end, and tall and open at the end of the car, towards which it faces. */
function cowl(kit: Car, end: number, towards: 1 | -1, roof: number, long: number, tall: number): void {
  const at = (back: number): number => end - towards * back;
  const slices = [[0.4, 1.7, tall], [long * 0.55, 1.75, tall], [long * 0.72, 1.75, tall * 0.86], [long, 1.5, 0.12]] as const;
  const rows = slices.map(([back, half, high]) => ({ x: at(back), half, foot: roof - 0.3, flat: half * 0.62, top: roof + high }));
  kit.add(paint(WHITE), hood(towards > 0 ? [...rows].reverse() : rows));
  kit.add(paint('#4a4d4e'), slabUp([[at(0.36) - 0.06, roof], [at(0.36) + 0.06, roof], [at(0.36) + 0.06, roof + tall * 0.86], [at(0.36) - 0.06, roof + tall * 0.86]], 1.2));
}

/** The white tube of the cable along the roof, on small brackets. */
function cable(kit: Car, x: (d: number) => number, roof: number, from: number, to: number): void {
  kit.add(paint('#e2dfd4'), rod(0.42, to - from, 'x', x((from + to) / 2), roof + 0.5, 0, 10));
  for (let d = from + 3; d < to - 1; d += 8.2) kit.add(M.grille, box(0.6, 0.62, 1.7, x(d), roof + 0.16, 0));
}

/** The cover where the cable comes up: a white cap with round holes on a grey foot. */
function cap(kit: Car, x: number, roof: number): void {
  kit.add(paint('#a9a59a'), box(2.6, 1.3, 2.6, x, roof + 0.5, 0));
  kit.add(paint(WHITE), tapered([[x - 1.4, 1.4], [x + 1.4, 1.4], [x + 1.4, -1.4], [x - 1.4, -1.4]], [[x - 0.8, 0.8], [x + 0.8, 0.8], [x + 0.8, -0.8], [x - 0.8, -0.8]], roof + 1.1, roof + 2.9));
}

/** The pantograph at the rear end of a car, or at the front one if `way` is 1, on its red insulators, which stand on pedestals, with the arrester and the ends of the cable beside it. */
function current(kit: Car, way: 1 | -1, roof: number, up: boolean): void {
  const x = (d: number): number => way * (d - MIDDLE / 2);
  const [seat, foot] = [133.4, roof + 1.6];
  const grey = paint('#aaa79d');
  kit.add(paint('#c6c3b9'), box(18, 0.24, 9.4, x(seat), roof - 0.02, 0));
  for (const dx of [-3.4, 3.4]) {
    for (const z of [-2.6, 2.6]) {
      kit.add(grey, box(1.5, 1.7, 1.5, x(seat) + dx, roof + 0.75, z));
      kit.add(SILICONE, rod(0.42, 1.9, 'y', x(seat) + dx, foot + 0.95, z, 10));
      for (let i = 0; i < 4; i++) kit.add(SILICONE, rod(0.7, 0.16, 'y', x(seat) + dx, foot + 0.3 + i * 0.44, z, 12));
    }
  }
  const top = foot + 1.7;
  if (up) singleArm(kit, x(seat), top, -way as 1 | -1, 5.6);
  else folded(kit, x(seat), top, -way as 1 | -1);
  // an arrester of its own in front, a white one with ribs beside the arm, and bows of white cable
  kit.add(grey, box(1.4, 1.2, 1.4, x(125), roof + 0.5, 2.6));
  post(kit, x(125), roof + 1.1, 2.6, 2);
  const white = paint('#efece2');
  kit.add(white, rod(0.95, 2, 'y', x(139.6), roof + 2.6, -2.9, 14, 0.8));
  for (let i = 0; i < 3; i++) kit.add(paint('#b5b2a8'), rod(1.05, 0.14, 'y', x(139.6), roof + 2 + i * 0.6, -2.9, 14));
  kit.add(grey, box(1.6, 1.6, 1.6, x(139.6), roof + 0.7, -2.9));
  for (const [d, z] of [[125, 2.6], [130, 2.6]] as const) {
    const bow = [[0, 3.2], [1.1, 3], [1.5, 2], [1.2, 1], [0.4, 0.3]].map(([a, y]): [number, number, number] => [x(d - a), roof + y, z + 1.1]);
    bow.slice(1).forEach((q, i) => kit.add(white, bar(bow[i], q, 0.22)));
  }
  // where the cable leaves for the car behind
  for (const [z, d] of [[-2.6, 147.6], [0.7, 148.6]] as const) {
    kit.add(white, rod(way > 0 ? 0.62 : 0.85, 4.6, 'x', x(d), roof + 1.1, z, 14, way > 0 ? 0.85 : 0.62), rod(0.4, 4, 'x', x(d + 3.2), roof + 1, z, 10));
    kit.add(grey, box(2, 0.9, 1.5, x(d), roof + 0.25, z));
  }
  kit.add(M.steel, bar([x(136.8), foot + 1.9, 2.6], [x(146), roof + 1.3, 0.7], 0.26), bar([x(139.6), roof + 3.5, -2.9], [x(145.2), roof + 1.3, -2.6], 0.24));
}

export function crh2a(model: string, livery: Livery): Car {
  const [kind, long] = [plainModel(model), isLong(model)];
  const cab = kind === 'cab' || kind === 'tail';
  const open = openAt('crh2a', model);
  const L = cab ? CAB : MIDDLE;
  return buildStreamliner({
    length: L,
    stations: cab ? NOSE : BODY,
    wells: true,
    hood: '#b3a384',
    px: cab ? 16 : 12,
    open,
    side: (pen) => side(pen, livery, kind, long),
    fit: (kit, hull) => {
      const x = (d: number): number => L / 2 - d;
      const roof = FULL.top;
      const grip: Paint = paint(GRIP);
      // gear between the cars, at the height of the sill
      for (const end of cab ? [-1] : [-1, 1]) for (const z of [-9.1, 9.1]) kit.add(M.dark, rod(0.75, 2.6, 'x', end * (L / 2 + 0.3), 5.3, z, 12));
      if (cab) {
        const front = [[42.3, 0], [42.15, 2.3], [41.7, 4.2], [41, 5.5], [42.8, 5.75], [45.2, 5.68], [45.2, 3.25], [44.4, 2.9], [43.95, 2.5], [43.9, 0]] as const;
        kit.add(grip, over(hull.onTop(twin(front)), 0.05));
        strips(kit, hull, 45, 46, 47, 48, 49, 50, 51.5, 53, 55, 57.5, 60, 158.9);
        aerials(kit, hull, x);
        face(kit, hull, !!open, long);
        return;
      }
      strips(kit, hull, 0.2, L - 0.2);
      if (kind === 'green') {
        kit.add(paint('#8a877d'), box(3.2, 0.6, 3.4, x(144), roof + 0.2, 0));
        kit.add(paint('#d5d1c5'), tapered([[x(145.5), 1.7], [x(142.5), 1.7], [x(142.5), -1.7], [x(145.5), -1.7]], [[x(145), 1.2], [x(143), 1.2], [x(143), -1.2], [x(145), -1.2]], roof + 0.5, roof + 1.8));
        kit.add(M.grille, rod(0.3, 0.9, 'y', x(149), roof + 0.4, 0, 10));
        return;
      }
      if (kind === 'both') {
        // one at either end, joined by the cable along the roof
        for (const way of [1, -1] as const) {
          current(kit, way, roof, way < 0);
          cap(kit, way * 44.05, roof);
        }
        return cable(kit, x, roof, 32.6, L - 32.6);
      }
      if (kind === 'pan') return current(kit, -1, roof, true);
      if (kind === 'feed') {
        cap(kit, x(21.5), roof);
        cable(kit, x, roof, 23, 135);
        cowl(kit, x(L), -1, roof, 19, 3.6);
        return;
      }
      if (kind === 'down') {
        cowl(kit, x(0), 1, roof, 19, 3.6);
        cable(kit, x, roof, 18, 120.5);
        cap(kit, x(120.6), roof);
        return current(kit, -1, roof, false);
      }
      if (long) return;
      // the cable goes on to the cars behind, and dips under low covers between two of them
      cable(kit, x, roof, 12, L - 12);
      cowl(kit, x(0), 1, roof, 13, 2);
      cowl(kit, x(L), -1, roof, 13, 2);
    },
  });
}
