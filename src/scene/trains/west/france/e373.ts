import type { Livery } from '../../../../data/trains';
import { bar, box, pipe, rod } from '../../../drawing/build';
import { paint } from '../../../drawing/ink';
import { GLASS, over } from '../../bullet';
import { type Car, M, type Outline, RAISED, type SidePen, loft, oval, prism } from '../../kit';
import type { Stock } from '../../stock';
import { type Rib, type Shell, buildShell, grown } from '../kit/shell';
import { coach, coachTrucks } from './e373coaches';
import { AMBER, BAND, BLUE, BODY, EAVES, HEM, INK, POWERED, ROOF, SKIRT, WHITE, YELLOW, bands, brackets, cut, plates, rounding, slatted } from './e373parts';
import { BELLOWS, DARK, FAINT, FINE, placed } from './tgvparts';

/**
 * The class 373, which goes from London under the sea to Paris and Brussels, as delivered. The nose of its power car is
 * where eleven photographs of the sets 3001, 3206, 3207, 3224 and 3308 agree, and so are its sides and its roof.
 * `d` is a distance back from the tip of the nose.
 */

const CAB = 136.34;
const LIP = '#171c30';

/**
 * Half sections of the nose: the middle of the floor and its edge, three spots on the belly, the fold over that, the
 * flank, the line where the yellow begins, the shoulder, four spots on the hood or the cap from its edge up, and its crown.
 */
const NOSE: Rib[] = [
  [[0, 4.3, 1.4], [0, 4.3, 1.4], [0, 4.62, 0.28], [0, 5.1, 0.03], [0, 5.75, 0.02], [0, 6.5, 0.25], [0, 7.2, 0.55], [0, 7.95, 0.97], [0, 8.6, 1.55], [0, 8.93, 1.87], [0, 8.93, 1.87], [0, 8.93, 1.87], [0, 8.93, 1.87], [0, 8.93, 1.87]],
  [[0, 4.25, 1.96], [1.3, 4.36, 1.47], [1.5, 4.68, 0.38], [1.54, 5.17, 0.13], [1.52, 5.8, 0.1], [1.48, 6.51, 0.29], [1.39, 7.2, 0.57], [1.27, 7.95, 0.98], [1.19, 8.57, 1.56], [1.09, 8.92, 2.01], [0.82, 8.93, 1.96], [0.55, 8.93, 1.92], [0.28, 8.93, 1.89], [0, 8.93, 1.87]],
  [[0, 4.21, 2.52], [2.6, 4.42, 1.85], [3, 4.73, 0.89], [3.08, 5.25, 0.66], [3.05, 5.85, 0.56], [2.95, 6.53, 0.63], [2.77, 7.2, 0.78], [2.55, 7.96, 1.13], [2.37, 8.55, 1.66], [2.17, 8.91, 2.27], [1.65, 8.94, 2.14], [1.1, 8.94, 2.01], [0.55, 8.93, 1.92], [0, 8.93, 1.87]],
  [[0, 4.17, 3.01], [3.74, 4.48, 2.55], [4.32, 4.79, 1.84], [4.44, 5.32, 1.66], [4.39, 5.89, 1.53], [4.25, 6.54, 1.46], [4, 7.2, 1.45], [3.67, 7.96, 1.64], [3.41, 8.53, 2.01], [3.13, 8.91, 2.56], [2.38, 8.94, 2.33], [1.58, 8.94, 2.12], [0.79, 8.94, 1.95], [0, 8.93, 1.87]],
  [[0, 4.14, 3.37], [4.58, 4.52, 3.34], [5.28, 4.82, 2.91], [5.42, 5.36, 2.77], [5.37, 5.93, 2.66], [5.19, 6.54, 2.56], [4.88, 7.2, 2.45], [4.49, 7.96, 2.46], [4.17, 8.51, 2.57], [3.83, 8.9, 2.8], [2.9, 8.95, 2.49], [1.94, 8.95, 2.21], [0.97, 8.94, 1.98], [0, 8.93, 1.87]],
  [[0, 4.12, 3.64], [5.2, 4.55, 4.1], [6, 4.85, 3.95], [6.16, 5.4, 3.85], [6.1, 5.95, 3.8], [5.9, 6.55, 3.72], [5.55, 7.2, 3.6], [5.1, 7.96, 3.45], [4.74, 8.5, 3.25], [4.35, 8.9, 3], [3.3, 8.95, 2.62], [2.2, 8.95, 2.28], [1.1, 8.94, 2], [0, 8.93, 1.87]],
  [[0, 4.2, 5], [5.3, 4.45, 5], [6.2, 4.8, 5], [6.45, 5.5, 5], [6.25, 6.5, 4.9], [5.95, 7.35, 4.9], [5.75, 8.2, 4.9], [5.55, 9.2, 4.9], [5.35, 9.6, 4.8], [4.9, 9.62, 4.35], [3.8, 9.6, 3.6], [2.6, 9.6, 3.1], [1.33, 9.58, 2.8], [0, 9.58, 2.75]],
  [[0, 4.2, 7], [5.5, 4.35, 7], [6.65, 4.75, 7], [7, 5.5, 7], [6.75, 6.6, 7], [6.35, 7.9, 7], [6.25, 9.4, 7], [6, 10.6, 7.05], [5.75, 11.15, 6.95], [5.2, 11.12, 6.5], [4.1, 11.13, 5.8], [2.9, 11.13, 5.25], [1.4, 11.13, 4.9], [0, 11.13, 4.85]],
  [[0, 4.2, 8.01], [5.6, 4.3, 8.01], [6.85, 4.75, 8.01], [7.2, 5.5, 8.01], [7.12, 6.2, 8.01], [6.66, 7.9, 8.01], [6.6, 9.6, 8.01], [6.28, 11.22, 8.01], [5.85, 11.8, 8.01], [5.1, 12.32, 8.01], [4, 12.71, 8.01], [2.7, 13, 8.01], [1.35, 13.19, 8.01], [0, 13.28, 8.01]],
  [[0, 4.2, 10.5], [6.5, 4.27, 10.5], [7.13, 4.72, 10.5], [7.36, 5.5, 10.5], [7.36, 6.25, 10.5], [7.05, 7.95, 10.5], [7.08, 9.75, 10.5], [6.78, 12.62, 10.6], [6.28, 13.36, 10.65], [5.12, 14, 10.55], [4.05, 13.8, 9.75], [2.8, 13.82, 9.24], [1.42, 13.8, 8.87], [0, 13.8, 8.8]],
  [[0, 4.2, 13.4], [7.1, 4.25, 13.4], [7.4, 4.7, 13.4], [7.5, 5.5, 13.4], [7.6, 6.3, 13.4], [7.6, 8, 13.4], [7.6, 10, 13.4], [7.33, 14.19, 13.4], [6.75, 15.05, 13.5], [5.15, 15.8, 13.2], [4.1, 15.05, 11.5], [2.9, 14.6, 10.47], [1.5, 14.32, 9.7], [0, 14.26, 9.55]],
  [[0, 4.2, 14], [7.15, 4.25, 14], [7.42, 4.7, 14], [7.52, 5.5, 14], [7.6, 6.3, 14], [7.65, 8, 14], [7.68, 10, 14], [7.42, 14.53, 14], [6.83, 15.33, 14], [5.15, 16.08, 13.65], [4.15, 15.76, 12.3], [2.9, 15.5, 10.85], [1.5, 15.36, 9.85], [0, 15.34, 9.65]],
  [[0, 4.2, 15.6], [7.25, 4.2, 15.6], [7.5, 4.7, 15.6], [7.56, 5.5, 15.6], [7.62, 6.3, 15.6], [7.78, 8, 15.6], [7.9, 10, 15.6], [7.65, 15.41, 15.6], [7.1, 16.2, 15.6], [5.95, 16.88, 15.6], [4.64, 16.88, 14.37], [3.27, 16.89, 13.36], [1.67, 16.85, 12.54], [0, 16.78, 12.2]],
  [[0, 4.15, 17.6], [7.35, 4.15, 17.6], [7.52, 4.7, 17.7], [7.6, 5.5, 17.8], [7.64, 6.3, 17.85], [7.96, 8, 17.85], [8.16, 10, 17.85], [7.97, 16.62, 17.85], [7.46, 17.36, 17.85], [6.58, 17.91, 17.85], [5.13, 18.26, 16.82], [3.62, 18.4, 15.97], [1.84, 18.4, 15.29], [0, 18.33, 15]],
  [[0, 5.2, 18.05], [7.37, 4.1, 18.05], [7.55, 4.7, 18.25], [7.6, 5.5, 18.4], [7.64, 6.3, 18.4], [8, 8, 18.4], [8.22, 10, 18.4], [8.04, 16.91, 18.4], [7.55, 17.62, 18.4], [6.68, 18.16, 18.4], [5.21, 18.99, 17.97], [3.67, 19.45, 17.61], [1.87, 19.69, 17.32], [0, 19.72, 17.2]],
  [[0, 6.4, 18.6], [7.6, 5.05, 18.55], [7.63, 5.35, 18.75], [7.65, 5.6, 19], [7.65, 6.3, 19.2], [8.04, 8, 19.2], [8.3, 10, 19.2], [8.13, 17.32, 19.2], [7.67, 18.01, 19.2], [6.82, 18.52, 19.2], [5.32, 19.69, 19.13], [3.75, 20.42, 19.07], [1.91, 20.86, 19.02], [0, 20.97, 19]],
  [[0, 7.4, 19.8], [7.68, 6.12, 19.6], [7.68, 6.16, 19.75], [7.68, 6.2, 19.9], [7.68, 6.3, 20.6], [8.12, 8, 20.6], [8.45, 10, 20.6], [8.25, 17.99, 20.6], [7.84, 18.64, 20.6], [7.01, 19.13, 20.6], [5.47, 20.36, 20.6], [3.86, 21.22, 20.6], [1.96, 21.76, 20.6], [0, 21.9, 20.6]],
  [[0, 7.4, 22.5], [7.72, 6.2, 22.5], [7.72, 6.2, 22.5], [7.72, 6.2, 22.5], [7.72, 6.3, 22.5], [8.2, 8, 22.5], [8.6, 10, 22.5], [8.34, 18.7, 22.5], [7.95, 19.4, 22.5], [7.23, 19.9, 22.5], [5.64, 21.17, 22.5], [3.98, 22.07, 22.5], [2.02, 22.64, 22.5], [0, 22.78, 22.5]],
  [[0, 7.4, 25], [7.72, 6.2, 25], [7.72, 6.2, 25], [7.72, 6.2, 25], [7.73, 6.3, 25], [8.28, 8, 25], [8.72, 10, 25], [8.42, 19.43, 25], [8.06, 20.2, 25], [7.47, 20.7, 25], [5.83, 21.89, 25], [4.11, 22.75, 25], [2.09, 23.29, 25], [0, 23.43, 25]],
  [[0, 7.4, 27.3], [7.72, 6.2, 27.3], [7.72, 6.2, 27.3], [7.72, 6.2, 27.3], [7.75, 6.3, 27.3], [8.33, 8, 27.3], [8.77, 10, 27.3], [8.43, 19.75, 27.3], [8.14, 20.61, 27.3], [7.64, 21.09, 27.3], [5.96, 22.21, 27.3], [4.2, 23.03, 27.3], [2.14, 23.54, 27.3], [0, 23.67, 27.3]],
  [[0, 7.4, 29.4], [7.72, 6.2, 29.4], [7.72, 6.2, 29.4], [7.72, 6.2, 29.4], [7.76, 6.3, 29.4], [8.37, 8, 29.4], [8.78, 10, 29.4], [8.45, 19.82, 29.4], [8.2, 20.75, 29.4], [7.72, 21.25, 29.4], [6.02, 22.3, 29.4], [4.25, 23.11, 29.4], [2.16, 23.62, 29.4], [0, 23.75, 29.4]],
];
/** The joint round the cover of the coupler is the sixth of these ribs, and the lip under the windscreen is between the eleventh and the twelfth. */
const [JOINT, FOOT, RIM] = [5, 10, 11];

/** The roof where there is a well in it for a pantograph: a narrow one and a wide one. */
const well = (half: number, edge: number): Outline => [...BODY.slice(0, 5), [half + 1, edge - 0.45], [half, edge], [half, 21.4], [0, 21.4]];
const [NARROW, WIDE] = [well(2.7, 23.5), well(4.6, 22.95)];

const POWER_CAR: Rib[] = [
  ...NOSE,
  ...rounding(42.5, 1),
  cut(86, 2.31),
  ...[86, 98].map((d) => cut(d, 2.31, NARROW)),
  cut(98, 2.31),
  ...rounding(107.96, -1).reverse(),
  cut(110, HEM),
  ...[110, 127].map((d) => cut(d, HEM, WIDE)),
  cut(129.5, HEM),
  ...rounding(130.4, 1),
  cut(CAB, 2.31),
];

/** Where the yellow begins on the white, and where the blue does on the yellow. Points are (d, y). */
const LOWER: Outline = [[1.5, 9.3], [4.6, 9.33], [5.22, 9.47], [6.2, 10.05], [7.42, 10.81], [8.05, 11.25], [9.2, 11.86], [10.2, 12.4], [13.05, 14], [15, 15.08], [16.4, 15.85], [18.7, 17.07], [20.3, 17.88], [23.3, 19], [25.1, 19.45], [27.1, 19.74], [29.4, 19.82], [41, 19.85]];
const UPPER: Outline = [[9.52, 14.24], [9.7, 14.32], [10.47, 14.6], [11.5, 15.05], [13.2, 15.8], [15.6, 16.88], [16.5, 17.3], [17.95, 17.95], [19.8, 18.8], [22.2, 19.8], [24.5, 20.6], [26.8, 21.05], [29.4, 21.22], [31.5, 21.08], [33.2, 20.87], [34.8, 20.57], [36.9, 20.27], [39.2, 20.06], [40.9, EAVES]];

function cabSide(pen: SidePen, number: number): void {
  const seam = (line: Outline, colour = FAINT, width = FINE): void => pen.line(placed(pen, line), width, colour);
  const hatch = (d0: number, d1: number, y0: number, y1: number): void => pen.seam(L - d1, L - d0, y0, y1, FAINT, FINE);
  const patch = (colour: string, line: Outline): void => pen.poly(placed(pen, line), colour);
  const [L, high] = [pen.width, pen.high];
  bands(pen, 41);
  patch(WHITE, [[0, pen.low], [41.1, pen.low], [41.1, high], [0, high]]);
  patch(YELLOW, [...LOWER, [41, high], [1.5, high]]);
  patch(BLUE, [...UPPER, [41.1, EAVES], [41.1, high], [9.52, high]]);
  // the lip that stands up along the foot of the windscreen
  patch(LIP, [...UPPER.slice(0, 6), [13.65, 16.08], [12.3, 15.76], [10.85, 15.5], [9.85, 15.36], [9.52, 15.34]]);
  patch(ROOF, [[29.4, 21.22], ...UPPER.slice(13), [41.4, EAVES], [41.4, high], [29.4, high]]);
  patch(YELLOW, [[20.7, HEM], [21.6, 6.42], [23.25, 6.95], [24.9, 7.38], [26.6, 7.68], [28.3, 7.85], [29.9, BAND], [41.4, BAND], [41.4, HEM - 0.2], [20.7, HEM - 0.2]]);
  seam([[29.4, 20.7], [CAB, 20.7]], INK, 0.16);

  // behind the frame of the grilles a light panel, which is not in the same place on both sides
  hatch(42.8, 135.2, 9.73, 19.03);
  const [fields, light] = pen.far
    ? [[[43.1, 96.7], [97.4, 105.4], [105.8, 112.5], [112.9, 119.9], [120.6, 127.8]], [127.8, 135]]
    : [[[43.1, 96.7], [97.4, 105.5], [112.6, 120], [120.7, 135]], [105.5, 112.6]];
  for (const [from, to] of fields) slatted(pen, from, to, 9.92, 18.83);
  pen.fill(L - light[1], L - light[0], 9.92, 18.83, '#c4c5c1');
  plates(pen, 44.5, 106, 8);

  // the door, which is round at its top, the step in its foot, and the rails on either side of it
  const arch = Array.from({ length: 11 }, (_, i): [number, number] => [39.79 - 1.71 * Math.cos((i * Math.PI) / 10), 16.76 + 1.71 * Math.sin((i * Math.PI) / 10)]);
  seam([[38.08, 8.04], ...arch, [41.5, 8.04], [38.08, 8.04]]);
  pen.round(L - 41.2, L - 38.4, 8.35, 9.65, 0.2, '#b3b3ad');
  pen.fill(L - 40.6, L - 39, 9.2, 9.4, DARK);
  for (const [from, to, low] of [[37.06, 37.7, 8.14], [41.83, 42.47, 7.4]]) {
    pen.round(L - to, L - from, low, 15.9, 0.25, DARK);
    pen.fill(L - (from + to) / 2 - 0.1, L - (from + to) / 2 + 0.1, low + 0.4, 15.5, '#cfcdc4');
    pen.quiet(L - to, L - from, low, 15.9);
  }
  pen.round(L - 45.3, L - 43.9, 19.25, 19.65, 0.15, DARK);

  // the window of the cab in its frame, the field behind it, and a plate that has lost its words
  seam([[29.2, 9.74], [29.2, 21.2]]);
  hatch(29.2, 36.65, 9.74, 19.05);
  hatch(25.4, 28.6, 15.5, 19.1);
  pen.pane(L - 28.08, L - 26.02, 16.09, 18.61, 0.85, DARK, 0.17);
  pen.seam(L - 34.8, L - 31, 16.5, 17.4, '#8d8d87', 0.08);
  patch(YELLOW, [[30.25, 18.05], [30.95, 18.05], [30.6, 18.65]]);

  // hatches, and the plate over the bogie
  seam([[21.88, 15.13], [22.34, 15.43], [23.58, 15.49], [24.26, 15.06], [26.48, 11.47], [26.63, 7.82], [21.91, 7.84], [21.88, 15.13]]);
  seam([[26.6, 7.83], [19.42, 7.83], [17.76, 7.79], [16.93, 7.63], [16.31, 7.33], [15.69, 6.71], [15.28, 6.04], [15.02, 5.32], [14.92, 4.2]]);
  seam([[9.07, 11.73], [9.38, 11.95], [12.96, 14.02], [13.29, 13.7], [13.32, 8.22], [13.09, 8.01], [9.24, 8.01], [9.01, 8.27], [9.07, 11.73]]);
  seam([[14.31, 9.17], [16.49, 9.17], [16.58, 8.81], [16.57, 7.47], [15.98, 7.01], [14.53, 7.01], [14.3, 7.37], [14.31, 9.17]]);
  pen.round(L - 14.54, L - 14.03, 9.62, 11.29, 0.2, FAINT);
  pen.round(L - 14.45, L - 14.12, 9.71, 11.2, 0.14, WHITE);
  pen.fill(L - 14.36, L - 14.21, 10.1, 10.85, DARK);
  pen.seam(L - 7.65, L - 7.1, 9.1, 10.4, FAINT, 0.08);
  for (const y of [9.4, 10.1]) pen.disc(L - 7.38, y, 0.1, DARK);

  // the number, which each half of a train has for itself, and small lettering
  pen.text(String(number), L - 11.6, 10.65, 0.9, '#33373a', 2.3, 'latin');
  for (const [d, y] of [[9.58, 10.65], [9.6, 8.8], [15.7, 7.9]]) pen.fill(L - d - 0.3, L - d + 0.3, y - 0.09, y + 0.09, '#8d8d87');
  pen.disc(L - 41, 6.81, 0.24, DARK);
}

// ---------------------------------------------------------------------------
// The front

/** The glass over the two lamps to the viewer's right, anticlockwise, the dark part of it next to the middle, and the lamps: where each of them is, and how large. */
const COVER: Outline = [[1.33, 9.58], [4.85, 9.61], [5.08, 9.67], [5.31, 10], [5.52, 10.5], [5.76, 11.1], [1.33, 11.12]];
const SHADE: Outline = [[1.4, 9.65], [2.53, 9.65], [2.22, 11.05], [1.4, 11.05]];
const LAMPS = [['tail', 3.04, 0.5], ['head', 4.72, 0.58]] as const;
/** Half of the windscreen, and of the seam round its frame, as points (d, a). It has so many of them along its edge that it follows the bend of the cap. */
const SCREEN: Outline = [[10.4, 0], [10.7, 1.6], [11.7, 3.2], [12.6, 3.19], [13.6, 3.19], [14.6, 3.18], [15.6, 3.18], [16.6, 3.17], [17.6, 3.17], [18.65, 3.16], [18.45, 1.6], [18.35, 0]];
const SURROUND: Outline = [[11.6, 3.55], [19, 3.51], [18.8, 1.7], [18.75, 0]];

/** The same outline on the viewer's left, still anticlockwise. */
const flipped = (outline: Outline): [number, number][] => [...outline].reverse().map(([a, y]) => [-a, y]);
/** A line of points (d, a) from one side over the middle to the other. */
const across = (half: Outline): [number, number][] => [...half.map(([d, a]): [number, number] => [d, a]), ...[...half].reverse().slice(half[half.length - 1][1] ? 0 : 1).map(([d, a]): [number, number] => [d, -a])];

/** Rows of a surface that is the same on both sides: from what lies furthest out on the right over the middle to the left. */
type Row = ReadonlyArray<readonly [d: number, a: number, y: number]>;
const row = (half: Row): [number, number, number][] => [
  ...half.map(([d, a, y]): [number, number, number] => [CAB / 2 - d, y, a]),
  ...[...half].reverse().slice(1).map(([d, a, y]): [number, number, number] => [CAB / 2 - d, y, -a]),
];

function lamps(kit: Car, shell: Shell): void {
  for (const s of [1, -1] as const) {
    const [cover, shade] = s > 0 ? [COVER, SHADE] : [flipped(COVER), flipped(SHADE)];
    kit.add(paint('#33352f', 'bare'), shell.onFront(grown(cover, 0.1)));
    kit.add(paint('#878d8d', 'bare'), over(shell.onFront(cover)));
    kit.add(paint('#474d50', 'bare'), over(shell.onFront(shade), 0.11));
    for (const [name, a, r] of LAMPS) {
      kit.add(paint('#54595a', 'bare'), over(shell.onFront(oval(a * s, 10.28, r + 0.1, r + 0.1, 18)), 0.16));
      kit.lens(name, over(shell.onFront(oval(a * s, 10.28, r, r, 18)), 0.21));
    }
  }
  // holes between them, for the horns
  kit.add(paint(AMBER, 'bare'), shell.onFront([[-1.2, 9.55], [1.2, 9.55], [1.2, 11.14], [-1.2, 11.14]]));
  kit.add(paint(YELLOW, 'bare'), over(shell.onFront([[-1.12, 9.62], [1.12, 9.62], [1.12, 11.07], [-1.12, 11.07]])));
  for (const y of [9.8, 10.13, 10.46, 10.79]) {
    for (const a of [0.17, 0.51, 0.86]) for (const s of [1, -1]) kit.add(paint(INK, 'bare'), over(shell.onFront(oval(a * s, y, 0.125, 0.125, 8)), 0.1));
  }
}

function nose(kit: Car, shell: Shell): void {
  const [seam, amber, dot] = [paint(FAINT, 'bare'), paint(AMBER, 'bare'), paint('#4a4640', 'bare')];
  const joint = NOSE[JOINT];
  const round = (from: number, to: number): Outline => joint.slice(from, to).map(([, y, d]) => [d, y] as const);
  for (const s of [1, -1] as const) {
    kit.add(seam, shell.seam('side', round(2, 10), s, 0.15));
    kit.add(seam, shell.seam('side', [[8.01, 4.4], [8.01, 11.2]], s, FINE));
    kit.add(amber, shell.seam('side', [[8.01, 11.2], [8.01, 11.9]], s, FINE));
    for (const [a, y] of [[5.05, 7.25], [2.52, 7.26], [5.21, 5.51], [2.74, 5.5]]) kit.add(dot, shell.onFront(oval(a * s, y, 0.13, 0.13, 8)));
    for (const a of [0.96, 2.83, 4.65]) kit.add(amber, shell.onTop(oval(7.7, a * s, 0.12, 0.12, 8)));
  }
  // the cover is open a little along its top, and the lip under the windscreen has a dark foot
  const piped = (spots: Rib, up: number, thick: number): ReturnType<typeof pipe> => pipe(row(spots.map(([a, y, d]) => [d, a, y + up] as const)), thick);
  kit.add(seam, ...piped(joint.slice(9), 0.03, 0.17));
  kit.add(paint(LIP, 'bare'), ...piped([NOSE[RIM + 1][9], ...NOSE[FOOT].slice(9)], 0, 0.2));
  kit.add(seam, shell.seam('front', [[0, 4.7], [0, 8.93]], 1, 0.11));
  kit.add(amber, shell.seam('top', across([[8.01, 5.9], [8.01, 0]]), 1, FINE));
}

/** The strip under the nose, and the blade under that, which juts out further than the nose does. */
function plough(kit: Car): void {
  const top: Row = [[17.7, 7.42, 4.35], [14.1, 7.2, 4.45], [12.2, 6.8, 4.45], [10.4, 6.2, 4.45], [8.5, 5.4, 4.45], [7, 4.6, 4.45], [5.7, 3.6, 4.45], [4.7, 2.6, 4.45], [3.95, 1.5, 4.4], [3.6, 0, 4.4]];
  const foot: Row = [[17.7, 7.5, 3.6], [14.31, 7.25, 3.6], [12.45, 6.8, 3.6], [10.63, 6.13, 3.6], [8.74, 5.3, 3.6], [7.3, 4.5, 3.6], [6, 3.5, 3.6], [5.1, 2.6, 3.6], [4.3, 1.4, 3.6], [3.93, 0, 3.6]];
  const rim: Row = [[17.7, 7, 2.75], [14.3, 6.88, 2.75], [11.84, 6.6, 2.7], [9.5, 6, 2.58], [7.2, 5.45, 2.3], [5.1, 4.65, 2], [3.6, 4, 1.77], [2.7, 3, 1.6], [2.1, 1.4, 1.5], [1.72, 0, 1.48]];
  // from the one down to the other it sweeps out in a hollow curve
  const between = (out: number, down: number): Row => foot.map((p, i) => [p[0] + (rim[i][0] - p[0]) * out, p[1] + (rim[i][1] - p[1]) * out, p[2] + (rim[i][2] - p[2]) * down] as const);
  const under = (by: number, y: number): Row => rim.map(([d, a, up]) => [d + by, Math.max(a - by * 0.6, 0), up - y] as const);
  kit.add(paint(WHITE), loft([row(top), row(foot)], 0.5));
  kit.add(paint(SKIRT), loft([[0, 0], [0.04, 0.3], [0.163, 0.51], [0.367, 0.717], [0.566, 0.844], [1, 1]].map(([out, down]) => row(between(out, down))), 0.7));
  kit.add(M.black, loft([row(rim), row(under(0.15, 0.3)), row(under(3, 0.35))], 0.4));
  kit.add(M.black, prism([[6.9, 2.6], [7.35, 3.6], [7.3, 4.35], [-7.3, 4.35], [-7.35, 3.6], [-6.9, 2.6]], CAB / 2 - 17.65, CAB / 2 - 17.3));
}

function windscreen(kit: Car, shell: Shell): void {
  const screen = across(SCREEN);
  const around: Outline = [[10.28, 0], [10.6, 1.68], [11.62, 3.34], ...SCREEN.slice(3, -3).map(([d, a]) => [d, a + 0.14] as const), [18.8, 3.3], [18.58, 1.65], [18.48, 0]];
  kit.add(paint('#8a93a3', 'bare'), shell.onTop(across(around)));
  kit.add(GLASS, over(shell.onTop(screen), 0.12));
  kit.add(paint(INK, 'bare'), shell.seam('top', across(SURROUND), 1, FINE));
  for (const s of [1, -1]) {
    // a wiper that is held at the middle of the foot and lies along the edge
    const at = (d: number, a: number, out: number): [number, number, number] => {
      const p = shell.spot('top', d, a, 1, out);
      return [p.x, p.y, p.z * s];
    };
    kit.add(M.steel, ...pipe([at(10.45, 1.1, 0.12), at(11.6, 2.7, 0.28), at(13.4, 3.15, 0.34), at(15.2, 2.95, 0.3)], 0.17), bar(at(12.9, 2.95, 0.2), at(17.6, 2.55, 0.2), 0.14));
  }
  // the opening in the lip under it, and a round plate over it
  const [lower, upper]: Outline[] = [[[0, 14.62], [1.5, 14.68], [2.72, 14.92]], [[2.72, 15.42], [1.5, 15.3], [0, 15.28]]];
  kit.add(paint('#0d0f13', 'bare'), shell.onFront([...flipped(lower), ...lower.slice(1), ...upper, ...flipped(upper).slice(1)]));
  for (const [r, colour] of [[1.65, '#59637f'], [1.42, BLUE]] as const) kit.add(paint(colour, 'bare'), over(shell.onTop(oval(21.43, 0, r * 0.9, r, 24)), r > 1.5 ? 0 : 0.05));
}

// ---------------------------------------------------------------------------
// The roof

const GEAR = paint('#4b4743');
const THIN = paint('#45413d', 'bare');

/** A pantograph turning about `d`: where its knee is and the end of its upper arm, as distances back from there and heights. A plunger on that carries the head. */
function pantograph(kit: Car, d: number, knee: readonly [number, number], hand: readonly [number, number]): void {
  const [x, x1, x2, head] = [CAB / 2 - d, CAB / 2 - d - knee[0], CAB / 2 - d - hand[0], hand[1] + 2.3];
  for (const z of [1.3, -1.3]) kit.add(paint('#6b6864'), bar([x, 22.5, z], [x1, knee[1], z * 0.9], 0.44));
  kit.add(GEAR, box(0.6, 0.6, 3.2, x1, knee[1], 0), bar([x1, knee[1], 0], [x2, hand[1], 0], 0.5), bar([x1 + 1, knee[1] - 0.5, 0.45], [x2, hand[1] - 0.4, 0.3], 0.2));
  kit.add(paint('#a5a9a4'), rod(0.42, 2.1, 'y', x2, hand[1] + 1.05, 0, 10));
  // two strips side by side, whose horns turn down
  for (const dx of [-0.5, 0.5]) kit.add(THIN, ...pipe([[-5.1, -1.7], [-4.6, -0.9], [-3.8, -0.3], [-2.7, 0], [2.7, 0], [3.8, -0.3], [4.6, -0.9], [5.1, -1.7]].map(([z, up]) => [x2 + dx, head + up, z] as const), 0.3));
  kit.add(THIN, box(1.3, 0.3, 0.8, x2, head - 0.15, 0));
}

/** The insulators that a pantograph stands on, and its frame. */
function footing(kit: Car, d: number, half: number): void {
  for (const dd of [0, 5.5]) {
    kit.add(GEAR, box(0.5, 0.45, half * 2 + 0.6, CAB / 2 - d - dd, 22.55, 0));
    for (const z of [half, -half]) kit.add(M.insulator, rod(0.45, 1.1, 'y', CAB / 2 - d - dd, 21.9, z, 8));
  }
  for (const z of [half, -half]) kit.add(GEAR, box(6, 0.4, 0.4, CAB / 2 - d - 2.75, 22.55, z));
}

function roof(kit: Car, shell: Shell): void {
  const [dark, black] = [paint(INK, 'bare'), paint('#25272d', 'bare')];
  const field = (d0: number, d1: number, a0: number, a1: number): Outline => [[d0, a0], [d1, a0], [d1, a1], [d0, a1]];
  kit.add(dark, shell.seam('top', across([[29.4, 7.7], [29.6, 6], [30, 3.5], [30.2, 0]]), 1, 0.14));
  for (const s of [1, -1]) {
    // slats that run along it in two fields, with a groove and a dark hatch beside them
    for (const a of [4.4, 5.25, 6.05, 6.75]) kit.add(dark, shell.onTop(field(30.5, 42.4, (a - 0.1) * s, (a + 0.1) * s)));
    for (const a of [1.3, 2.65, 3.75, 4.85, 5.9, 6.9]) kit.add(dark, shell.onTop(field(54.5, 85, (a - 0.1) * s, (a + 0.1) * s)));
    kit.add(black, shell.onTop(field(30.6, 43.4, 3.3 * s, 3.7 * s)), shell.onTop(field(44.4, 52.5, 3.2 * s, 5.6 * s)), shell.onTop(field(53.2, 53.7, 5.9 * s, 7.1 * s)));
    // seams between its modules
    for (const d of [43.9, 91, 106.6]) kit.add(dark, shell.seam('top', [[d, 7.7 * s], [d, 2.9 * s]], 1, FINE));
  }
  kit.add(dark, shell.seam('top', [[43.9, 3], [43.9, -3]], 1, FINE));

  // one pantograph for each kind of current, with a dark lid between the wells that they stand in
  footing(kit, 87, 2);
  pantograph(kit, 87, [10.4, 23.9], [0.9, 22.8]);
  kit.add(paint('#4a4541'), prism([[4.9, 22.6], [4.8, 23.05], [0.7, 24.6], [-0.7, 24.6], [-4.8, 23.05], [-4.9, 22.6]], CAB / 2 - 108.6, CAB / 2 - 102));
  footing(kit, 121.2, 2.6);
  for (const z of [3.6, -3.6]) kit.add(M.insulator, rod(0.55, 2.2, 'y', CAB / 2 - 114, 22.4, z, 10, 0.4));
  kit.add(GEAR, box(3.4, 1.7, 3, CAB / 2 - 113.6, 22.2, 0), rod(0.2, 7.2, 'z', CAB / 2 - 114, 23.6, 0, 6));
  kit.dear(RAISED, () => pantograph(kit, 121.7, [10.6, 27.4], [0.8, 30.2]));
}

function cab(kind: string, { number = 0 }: Livery): Car {
  return buildShell({
    length: CAB,
    ribs: POWER_CAR,
    creases: [FOOT, RIM],
    side: (pen) => cabSide(pen, number + (kind === 'cab' ? 0 : 1)),
    floor: '#5b5853',
    end: DARK,
    fit(kit, shell) {
      lamps(kit, shell);
      nose(kit, shell);
      plough(kit);
      windscreen(kit, shell);
      roof(kit, shell);
      brackets(kit, CAB / 2 - 27.3, CAB / 2 - 115.4);
      kit.add(BELLOWS, box(1.9, 16, 11.6, -CAB / 2 - 0.95, 12, 0), box(3.6, 14, 6.6, -CAB / 2 - 1.8, 12, 0));
    },
  });
}

export const CLASS_373: Stock = {
  body: (kind, livery) => (kind.startsWith('cab') ? cab(kind, livery) : coach(kind)).body(),
  alike: { last: 'first', ten: 'nine' },
  trucks: (kind) => (kind.startsWith('cab') ? [POWERED, POWERED] : coachTrucks(kind)),
};
