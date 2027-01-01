import type { Livery } from '../../../../../data/trains';
import type { Outline, SidePen } from '../../../kit';
import { placed } from '../../france/tgvparts';

/**
 * What is painted on a P42. `d` is a distance back from the tip of its nose. The roof, the slope with the windscreens and both end walls take their
 * colours from the drawings of the sides, too.
 */

export const LENGTH = 130.2;

const SEAM = 'rgba(38, 42, 46, 0.32)';
const [HOLE, SLAT] = ['#3f4341', '#666a64'];

interface Coat {
  body: string;
  /** Above the fold that runs along the flanks. */
  upper: string;
  roof: string;
  /** What is below the red line. */
  low: string;
  letters: string;
}
const COATS: Record<string, Coat> = {
  wave: { body: '#bdc0bd', upper: '#c9ccc8', roof: '#30608f', low: '#666b6b', letters: '#2d4366' },
  stripes: { body: '#b3b7b5', upper: '#b8bcba', roof: '#a3a7a5', low: '#3d4142', letters: '#33383a' },
};
export const coatOf = ({ id }: Livery): Coat => COATS[id] ?? COATS.wave;

/** The lower edge of the blue: along the foot of the windscreens, up to the roof behind the cab, down again to the radiators and up at the rear. */
const WAVE: Outline = [
  [0.1, 13.38], [1.75, 14.73], [2.6, 15.05], [9.8, 18.05], [12, 18.95], [14.45, 19.84], [18.14, 21.01], [22.8, 22.39], [27.1, 23.76], [39.5, 24.52], [60, 24.5], [64.8, 24.42], [69, 24.3], [71.9, 24.1],
  [78.9, 23.45], [83.6, 22.99], [89.4, 22.42], [95.3, 21.8], [99.5, 21.36], [102.4, 21.22], [107, 21.22], [110.5, 21.42], [113.3, 21.75], [116.4, 22.36], [121, 23.44], [126.5, 25.07], [128, 26.1], [130.2, 28.4],
];
const RED = '#c03d37';

function wave(pen: SidePen, { body, upper, roof, low }: Coat): void {
  const L = pen.width;
  pen.fill(0, L, pen.low, pen.high, body);
  pen.fill(0, L - 9.8, 20.84, pen.high, upper);
  pen.poly(placed(pen, [...WAVE, [L, pen.high], [0, pen.high]]), roof);
  pen.fill(0, L, pen.low, 7.52, low);
  pen.stripe(0, L, 7.52, 7.86, RED);
}

/** Three stripes round the whole engine, by the height of their edges at distances from the tip. */
const STRIPES: readonly (readonly [d: number, ...edges: [number, number, number, number]])[] = [
  [0.1, 13.38, 12.62, 11.8, 10.94], [1.06, 14.16, 13.33, 12.42, 11.57], [1.75, 14.73, 13.95, 12.82, 11.92], [2.66, 15.31, 14.47, 13.21, 12.28],
  [4.9, 16.04, 14.94, 13.64, 12.58], [7.47, 16.39, 15.18, 13.92, 12.74], [9.8, 16.55, 15.27, 13.96, 12.76], [13, 16.6, 15.3, 13.95, 12.75], [LENGTH, 16.6, 15.3, 13.95, 12.75],
];
const NIGHT = '#2f3437';

function stripes(pen: SidePen, { body, roof, low }: Coat): void {
  const L = pen.width;
  pen.fill(0, L, pen.low, pen.high, body);
  pen.fill(0, L - 26, 25.2, pen.high, roof);
  // the slope in front, the facets beside it, and black round the windows of the cab
  pen.poly(placed(pen, [[0, 13.38], [1.75, 14.73], [2.6, 15.6], [9.8, 26], [27, 26], [27, pen.high], [0, pen.high]]), '#3f4448');
  pen.poly(placed(pen, [[2.6, 15.72], [9.26, 25.47], [10.7, 25.3], [10.2, 21.4], [2.6, 15.3]]), '#777c7d');
  pen.poly(placed(pen, [[2.5, 15.16], [3.93, 16.57], [5.43, 17.71], [6.93, 18.89], [8.43, 20.16], [9.8, 21.2], [10.7, 25.3], [25.2, 25.3], [24.9, 21.06], [18.9, 21.26], [16.5, 20.83], [13.1, 20.05], [8.84, 18.38], [6.13, 17.13], [3.68, 15.82]]), NIGHT);
  for (const [band, colour] of [RED, '#e4e2d9', '#3577a8'].entries()) {
    const edge = (i: number): [number, number][] => STRIPES.map((row) => [row[0], row[i + 1]]);
    pen.poly(placed(pen, [...edge(band), ...edge(band + 1).reverse()]), colour);
  }
  pen.fill(0, L, pen.low, 9.6, low);
  pen.stripe(0, L, 9.6, 9.95, '#e4e2d9');
}

/** An opening with slats across it, parted by posts. */
function grille(pen: SidePen, d0: number, d1: number, y0: number, y1: number, posts: readonly number[] = [], frame = SLAT, slats = 11): void {
  const at = (d: number): number => pen.width - d;
  pen.louvre(at(d1), at(d0), y0, y1, slats, HOLE, SLAT);
  pen.quiet(at(d1) + 0.2, at(d0) - 0.2, y0 + 0.2, y1 - 0.2);
  for (const d of posts) pen.fill(at(d) - 0.16, at(d) + 0.16, y0, y1, frame);
}

/** What the engine breathes through: behind the cab, where the two sides are not alike, before the radiators and low down at the rear. */
function openings(pen: SidePen, { body, upper }: Coat): void {
  const at = (d: number): number => pen.width - d;
  const [bright, dull] = ['#cdd0cc', '#9da19f'];
  if (pen.far) {
    pen.fill(at(39.45), at(27.15), 20.86, 24.5, bright);
    pen.seam(at(39.45), at(27.15), 20.86, 24.5, SEAM, 0.12);
    for (const [d0, d1] of [[28.27, 32.48], [34.07, 38.27]]) {
      pen.fill(at(d1), at(d0), 20.98, 24.4, HOLE);
      for (const h of [21.7, 22.4, 23.1, 23.8]) pen.fill(at(d1), at(d0), h, h + 0.14, dull);
    }
  } else {
    pen.louvre(at(39.7), at(27.45), 20.9, 24.45, 10, HOLE, bright);
    pen.seam(at(39.7), at(27.45), 20.9, 24.45, SEAM, 0.12);
  }
  pen.quiet(at(39.4), at(27.5), 21.1, 24.3);
  grille(pen, 40.28, 49.06, 20.9, 24.44, [44.7], upper);
  grille(pen, 49.93, 56.01, 20.9, 24.44);
  grille(pen, 89.35, 95.25, 20.9, 24.44);
  grille(pen, 96.19, 107.09, 9.4, 14.6, pen.far ? [101.69] : [], body, 15);
  grille(pen, 107.96, 118.95, 9.4, 14.6, pen.far ? [113.5] : [], body, 15);
}

/** The window of the cab, the doors with a deep slot for the rail on either side of each, and what can be opened between them. */
function doors(pen: SidePen, { body }: Coat): void {
  const at = (d: number): number => pen.width - d;
  const seam = (line: Outline, wide = 0.1): void => pen.line(placed(pen, line), wide, SEAM);
  const box = (d0: number, d1: number, y0: number, y1: number): void => pen.seam(at(d1), at(d0), y0, y1, SEAM, 0.1);
  const hole = (d0: number, d1: number, y0: number, y1: number): void => pen.fill(at(d1), at(d0), y0, y1, HOLE);

  seam([[10.6, 24.78], [25.35, 24.78]], 0.12);
  pen.pane(at(17.5), at(14.35), 21.5, 24.15, 0.2);
  pen.pane(at(13.95), at(10.8), 21.5, 24.15, 0.2);
  seam([[20.1, 24.5], [19.23, 21.38], [19.41, 14.6], [22.8, 14.6], [22.8, 24.5], [20.1, 24.5]]);
  for (const [d0, d1, y0, y1] of [[18.2, 19.2, 9.85, 22.3], [22.9, 24, 9.85, 22.3], [119.04, 119.97, 9.8, 18.3], [124.46, 125.5, 9.8, 18.3]]) hole(d0, d1, y0, y1);
  // the steps in the flank, with their treads
  hole(19.75, 22.5, 9.86, 13.42);
  for (const y of [10.05, 12.5]) pen.fill(at(22.4), at(19.85), y, y + 0.36, body);
  for (const [d0, d1] of [[20.09, 22.16], [121.4, 123.6]]) {
    hole(d0, d1, 7.95, 8.95);
    pen.fill(at(d1 - 0.1), at(d0 + 0.1), 8.02, 8.25, body);
  }
  for (const y of [15.81, 20.28]) hole(21.75, 22.6, y - 0.55, y + 0.55);
  box(120.41, 123.91, 9.7, 20.4);
  pen.pane(at(123.7), at(120.72), 16.7, 20.08, 0.5);
  hole(120.6, 121.8, 15.4, 16.3);

  box(9.8, 18.12, 9.54, 14.05);
  for (const d of [10.8, 17.2]) pen.disc(at(d), 13.42, 0.27, HOLE);
  if (pen.far) {
    grille(pen, 13.36, 17.54, 10.15, 13.46);
    pen.fill(at(17.6), at(16.37), 12.7, 13.5, body);
    pen.disc(at(17.2), 13.42, 0.27, HOLE);
    for (const d of [32.31, 45.52]) box(d, d + 1.6, 10.9, 12.2);
  }
  box(4.4, 6.6, 9.6, 12.35);
  pen.disc(at(5.74), 11.05, 0.26, HOLE);
  box(81.6, 85.05, 9.59, 20.2);
  // where it is filled up, and the gauge beside that
  const filler = pen.far ? 63.08 : 63.6;
  pen.round(at(filler + 2.2), at(filler), 9.45, 11.45, 0.25, HOLE);
  pen.disc(at(filler + 1), 10.15, 0.42, '#b8564c');
  hole(filler + 2.5, filler + 3.4, 9.95, 10.3);
  seam([[2.6, 9.42], [18.1, 9.42]]);
  seam([[24.1, 9.42], [119, 9.42]], 0.08);
}

/** Joints across the roof, which bend forwards towards the gutter, and the well between its two hatches. */
function roofSeams(pen: SidePen): void {
  const line = (d: number, lean: number): void => pen.line(placed(pen, [[d, pen.high], [d - lean * 0.4, 26.6], [d - lean, 25.45]]), 0.12, SEAM);
  for (const [d, lean] of [[27.7, 1.3], [40.9, 1.6], [60.1, 1.8], [70.9, 1.5], [81.7, 1.6], [96.7, 1.2], [125.5, 0.8]]) line(d, lean);
  pen.line(placed(pen, [[25.3, 25.45], [125, 25.45]]), 0.12, SEAM);
  pen.poly(placed(pen, [[48, pen.high], [47.7, 26.95], [53, 26.95], [52.7, pen.high]]), HOLE);
}

export function flank(pen: SidePen, livery: Livery): void {
  const [coat, number] = [coatOf(livery), `${livery.number ?? ''}`];
  const isStriped = livery.id === 'stripes';
  (isStriped ? stripes : wave)(pen, coat);
  roofSeams(pen);
  openings(pen, coat);
  doors(pen, coat);
  if (isStriped) pen.text(number, pen.width - 65.5, 14.65, 3.3, coat.letters, undefined, 'latin');
  else pen.text(number, pen.width - 90.3, 12.75, 6.4, coat.letters, undefined, 'latin');
  // which end is the front
  pen.text('F', pen.width - 10.7, 8.65, 0.85, coat.letters, undefined, 'latin');
}
