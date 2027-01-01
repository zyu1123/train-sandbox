import type { Livery } from '../../../../data/trains';
import { bar, box, pipe, rod } from '../../../drawing/build';
import { paint } from '../../../drawing/ink';
import { GLASS, over } from '../../bullet';
import { type Car, M, type Outline, RAISED, type SidePen, loft, oval, prism, rounded, slabUp } from '../../kit';
import type { Stock } from '../../stock';
import { type Rib, type Shell, buildShell, grown, strip } from '../kit/shell';
import { trailer, trailerTrucks } from './tgvcoaches';
import { BAND, BELLOWS, BELT, DARK, EAVES, FAINT, FINE, GRILLE, LINE, LOW, MOTOR, ORANGE, ROOF, SEAM, SILL, WHITE, at, bands, full, grille, leaning, open, placed, slant } from './tgvparts';

/**
 * TGV Sud-Est, the first of its kind, as delivered. The nose of its power car is where nine photographs of the sets 4,
 * 16, 23, 25, 47, 52 and 57 agree, its sides follow two of them taken square on and a drawing of the whole train, and
 * its roof a photograph of 1982. `d` is a distance back from the tip of the nose.
 */

const CAB = 136.34;
const HALF = 8.79;
const FRAME = '#9aa0a3';

/**
 * Half sections of the power car: the middle of the floor, the foot of the skirt, its fold, the widest part of the
 * flank, its upper fold, the two edges of the hood or the roof, three spots on that, and its crown.
 */
const NOSE: Rib[] = [
  [[0, 3.42, 4], [0, 3.42, 4], [0, 5.12, 0.62], [0, 6.5, 0.35], [0, 7.5, 0.12], [0, 7.85, 0], [0, 7.85, 0], [0, 7.85, 0], [0, 7.85, 0], [0, 7.85, 0], [0, 7.85, 0]],
  [[0, 3.4, 4.3], [1.3, 3.39, 4.3], [2.4, 5.14, 0.86], [2.45, 6.5, 0.56], [2.5, 7.5, 0.33], [2.5, 7.86, 0.24], [2.5, 7.86, 0.24], [2.5, 7.86, 0.24], [2.4, 7.86, 0.24], [1.3, 7.86, 0.06], [0, 7.85, 0]],
  [[0, 3.35, 4.85], [2.5, 3.35, 4.85], [4.3, 5.16, 1.55], [4.38, 6.5, 1.35], [4.42, 7.5, 1.25], [4.42, 7.92, 1.2], [4.42, 7.92, 1.2], [4.28, 7.92, 1.1], [2.8, 7.87, 0.32], [1.4, 7.86, 0.07], [0, 7.85, 0]],
  [[0, 3.25, 5.6], [3.4, 3.25, 5.6], [5.2, 5.15, 2.5], [5.36, 6.5, 2.25], [5.36, 7.4, 2.1], [5.34, 7.9, 2.05], [5.12, 8.15, 1.95], [4.45, 8.2, 1.45], [3, 8.25, 0.75], [1.5, 8.25, 0.42], [0, 8.25, 0.32]],
  [[0, 3.17, 6.4], [4, 3.17, 6.4], [5.6, 5.08, 3.9], [5.86, 6.55, 3.7], [5.98, 7.6, 3.45], [5.95, 8.1, 3.15], [5.58, 8.85, 2.8], [4.85, 9.05, 2.2], [3.3, 9.2, 1.75], [1.65, 9.24, 1.55], [0, 9.25, 1.5]],
  [[0, 3.1, 7.4], [4.5, 3.1, 7.4], [5.97, 5, 4.9], [6.5, 7.5, 4.8], [6.48, 8.8, 4.65], [6.4, 9.65, 4.5], [5.97, 10.25, 4.45], [5.05, 10.75, 4.4], [3.5, 11.03, 4.4], [1.75, 11.06, 4.4], [0, 11.08, 4.4]],
  [[0, 2.97, 8.6], [4.99, 2.97, 8.6], [6.72, 4.96, 6.5], [7.18, 7.8, 6.3], [6.93, 9.88, 6.3], [6.85, 10.28, 6.3], [6.4, 10.8, 6.3], [5.5, 11.35, 6.3], [3.74, 11.91, 6.3], [1.87, 12.11, 6.3], [0, 12.13, 6.3]],
  [[0, 2.79, 10], [5.44, 2.79, 10], [7.38, 4.89, 8.4], [7.84, 7.8, 8.2], [7.29, 10.84, 8.2], [7.17, 11.24, 8.2], [6.79, 11.7, 8.2], [5.72, 12.31, 8.2], [3.86, 12.89, 8.2], [1.93, 13.1, 8.2], [0, 13.12, 8.2]],
  [[0, 2.55, 11.8], [5.96, 2.55, 11.8], [7.68, 4.8, 10.5], [8.17, 7.8, 10.3], [7.7, 11.86, 10.3], [7.58, 12.26, 10.3], [7.29, 12.62, 10.3], [6.05, 13.31, 10.3], [4.09, 13.88, 10.3], [2.04, 14.09, 10.3], [0, 14.11, 10.3]],
  [[0, 2.29, 13.8], [6.47, 2.29, 13.8], [7.9, 4.76, 12.8], [8.4, 7.8, 12.6], [8.08, 12.98, 12.6], [7.99, 13.38, 12.6], [7.82, 13.63, 12.6], [6.37, 14.4, 12.6], [4.3, 14.98, 12.6], [2.15, 15.18, 12.6], [0, 15.21, 12.6]],
  [[0, 1.95, 16], [6.66, 1.95, 16], [8.05, 4.72, 15.2], [8.55, 8.4, 15], [8.42, 13.5, 15], [8.18, 14.3, 15], [7.95, 14.6, 15.1], [6, 15.65, 15.1], [4, 15.98, 14.6], [2, 15.97, 14.1], [0, 15.95, 13.9]],
  [[0, 1.8, 16.9], [6.72, 1.8, 16.9], [8.2, 4.68, 17.4], [8.71, 8.8, 18.3], [8.66, 13.5, 18.3], [8.36, 15.2, 18.3], [8.2, 15.4, 18.2], [6.3, 16.15, 16.9], [4.1, 16.3, 15.7], [2.05, 16.3, 14.9], [0, 16.28, 14.7]],
  [[0, 6, 19.6], [8.33, 4.7, 19.6], [8.33, 4.7, 19.6], [8.75, 9, 20.2], [8.73, 13.5, 20.2], [8.41, 15.57, 20.2], [8.33, 15.67, 20.2], [6.2, 16.3, 17.3], [4.1, 16.41, 16.1], [2.05, 16.42, 15.35], [0, 16.42, 15.1]],
  // the foot of the windscreen, its top, and the roof rising behind it
  [[0, 7.4, 20.6], [8.4, 5.4, 20.3], [8.4, 5.4, 20.3], [8.79, 9, 22.2], [8.79, 13.5, 22.2], [8.46, 15.93, 22.2], [8.46, 15.93, 22.2], [6.13, 16.45, 17.75], [4.1, 16.52, 16.55], [2.05, 16.55, 15.8], [0, 16.55, 15.55]],
  [[0, 7.4, 24.6], [8.4, 5.4, 24.6], [8.4, 5.4, 24.6], [8.79, 9, 24.6], [8.79, 13.5, 24.6], [8.46, 15.92, 24.6], [7.73, 19.15, 24.6], [6.15, 18.95, 21.35], [4.1, 18.97, 20.1], [2.05, 18.97, 19.45], [0, 18.97, 19.2]],
  [[0, 7.4, 26], [8.4, 5.4, 26], [8.4, 5.4, 26], [8.79, 9, 26], [8.79, 13.5, 26], [8.46, 15.92, 26], [7.74, 19.15, 26], [6.9, 19.85, 24], [4.6, 19.97, 21.9], [2.3, 20, 20.6], [0, 20, 20.15]],
  [[0, 7.4, 28.2], [8.4, 5.4, 28.2], [8.4, 5.4, 28.2], [8.79, 9, 28.2], [8.79, 13.5, 28.2], [8.46, 15.92, 28.2], [7.75, 19.15, 28.2], [7.42, 19.88, 26.6], [5.2, 20.8, 24.6], [2.6, 20.9, 22.9], [0, 20.85, 22.2]],
  [[0, 7.4, 31], [8.4, 5.4, 31], [8.4, 5.4, 31], [8.79, 9, 31], [8.79, 13.5, 31], [8.52, 16.2, 31], [7.9, 19.3, 31], [7.55, 20, 31], [5.3, 20.95, 29], [2.7, 21.25, 27.5], [0, 21.3, 27]],
];

/** What a section looks like behind the cab, from the widest part of the flank up, and where the block of the resistors stands on the roof. */
const PLAIN: Outline = [[HALF, 9], [HALF, 13.5], [8.6, 16.8], [8.05, 19.8], [7.75, 20.5], [5.4, 21.1], [2.7, 21.4], [0, 21.45]];
const BLOCK: Outline = [...PLAIN.slice(0, 5), [7.1, 23.95], [4.7, 24.02], [0, 24.05]];
/** The slope behind the cab that leads up to that block: its foot and its top, both bent forwards. */
const FOOT: Rib = [...at(34.9, open(HALF), PLAIN.slice(0, 5)), [7.75, 20.5, 34.9], [5, 21, 33], [0, 21.3, 30.3]];
const TOP: Rib = [...at(40.6, open(HALF), PLAIN.slice(0, 5)), [7.1, 23.95, 40.2], [4.7, 24.02, 38.5], [0, 24.05, 37.7]];

const POWER_CAR: Rib[] = [
  ...NOSE,
  FOOT,
  TOP,
  at(43.5, open(HALF), BLOCK),
  at(44.1, slant(HALF), BLOCK),
  ...[46.3, 81.8].map((d) => at(d, full(HALF), BLOCK)),
  ...[81.8, 105.2].map((d) => at(d, full(HALF), PLAIN)),
  at(106.3, slant(HALF), PLAIN),
  ...[106.6, 129.9].map((d) => at(d, open(HALF), PLAIN)),
  at(130.6, slant(HALF), PLAIN),
  ...[133.4, CAB].map((d) => at(d, full(HALF), PLAIN)),
];

function cabSide(pen: SidePen, { number }: Livery): void {
  const seam = (color: string, line: Outline, width = FINE): void => pen.line(placed(pen, line), width, color);
  const patch = (color: string, line: Outline): void => pen.poly(placed(pen, line), color);
  const [L, high] = [pen.width, pen.high];
  bands(pen, 35);
  patch(ORANGE, [[0, pen.low], [35.1, pen.low], [35.1, high], [0, high]]);
  patch(ROOF, [[0, 19.87], [34.6, 19.87], [35.6, EAVES], [35.6, high], [0, high]]);
  patch(FRAME, [[28.25, 15.85], [22.2, 15.92], [17.75, 16.45], [14.5, 16.5], [14.5, 19.05], [28.1, 19.15]]);
  patch(WHITE, [[3.42, 7.98], [7.2, 8.36], [9.9, 8.7], [12.7, 9], [15.4, 9.2], [18.1, 9.3], [24, BELT], [36, BELT], [36, LOW], [18, LOW], [14.5, 6.33], [10.8, 6.37], [7.2, 6.42], [3.72, 6.46]]);
  // the white line comes down in front of the grey band
  patch(ORANGE, [[33, BELT], [37, BELT], [37, LINE], [35.7, LINE]]);
  patch(WHITE, [[33.2, BELT - 0.1], [38, BELT - 0.1], [38, LINE], [35.9, LINE]]);
  patch(BAND, [[33.75, BELT], [38, BELT], [38, SILL], [36.25, SILL]]);
  grille(pen, 45.5, 103, 9.9, 15.85);
  grille(pen, 124.4, 128.9, 9.9, 15.85);
  // the louvres of the block on the roof, in ten fields
  patch(GRILLE, [[41.5, 20.62], [81.6, 20.62], [81.6, 23.72], [40.85, 23.72]]);
  for (const d of [45.1, 49.6, 53.9, 58.5, 63.4, 67.7, 72.3, 77.1]) seam('#6d7374', [[d, 20.7], [d - 0.3, 23.65]], 0.24);
  pen.quiet(L - 81.3, L - 41.6, 20.9, 23.5);

  // the windows of the cab, with a slot over the last of them
  for (const pane of [
    [[23.45, 18.8], [22.4, 18.8], [19.05, 16.4], [21.65, 16.4]],
    [[27.3, 18.55], [25.4, 18.6], [25.5, 16.3], [27.4, 16.4]],
    [[24.95, 18.5], [23.3, 16.25], [25.2, 16.2]],
  ] as const) pen.glazed(placed(pen, pane), '#c3c6c4', 0.2);
  seam(DARK, [[24.7, 18.93], [27.9, 18.93]], 0.12);

  // the door, its gutter, the rails on either side of it and the step under it
  seam(SEAM, [[33.75, BELT], [35.7, 18.6], [33.4, 18.6], [32.9, BELT]]);
  seam(SEAM, [[32, 19.1], [37.3, 19.1]], 0.2);
  seam(FAINT, [[36.2, BELT], [36.2, 7.9], [32.9, 7.9], [32.9, BELT]]);
  for (const d of [32.3, 36.6]) {
    pen.fill(L - d - 0.24, L - d + 0.24, 7.65, 15.6, DARK);
    pen.fill(L - d - 0.1, L - d + 0.1, 7.9, 15.35, '#cfcdc4');
    pen.quiet(L - d - 0.3, L - d + 0.3, 7.6, 15.7);
  }
  pen.fill(L - 35.3, L - 34.2, 8.05, 9.35, '#8d9190');
  patch(DARK, [[33.6, 6.45], [35.4, 6.45], [35.8, 5.65], [34, 5.65]]);

  // hatches: one with the number of the set, one with a handle, the large one in front
  seam(SEAM, [[24.1, BELT], [24.1, 14.8], [27.7, 14.8], [27.7, BELT]]);
  seam(FAINT, [[24.1, BELT], [24.1, 8.2], [27.7, 8.2], [27.7, BELT]]);
  leaning(pen, String(number), L - 25.75, 12.15, 1.62, WHITE);
  seam(SEAM, [[22.1, 5.6], [22.1, 15.9]], 0.18);
  seam(SEAM, [[13.1, 9.05], [13.2, 13.35], [8.4, 11.35], [8.4, 8.5]]);
  seam(FAINT, [[8.4, 8.5], [8.4, 7.6], [13.1, 7.55], [13.1, 9.05]]);
  pen.seam(L - 17.6, L - 15.75, 8, 9.8, FAINT, FINE);
  pen.fill(L - 16.8, L - 16.5, 8.9, 9.4, DARK);
  pen.round(L - 14.56, L - 14.05, 9.3, 11.1, 0.2, SEAM);
  pen.seam(L - 7.5, L - 6.9, 9.1, 10.4, SEAM, 0.1);
  for (const d of [23.8, 125.7]) pen.disc(L - d, 6.47, 0.26, DARK);

  // small lettering, and a box that has lost its words
  pen.text(`230${2 * number! - 1}`, L - 13.3, 6.1, 0.55, WHITE, 2.4, 'latin');
  pen.seam(L - 14.5, L - 11.9, 5.15, 5.6, WHITE, 0.08);
  pen.text(String(number), L - 11.2, 5.37, 0.55, WHITE, 1, 'latin');
  // what the plates of the skirt are parted by
  seam(SEAM, [[22, 5.95], [15, 5.9], [14.55, 2.25]]);
  seam(SEAM, [[44.2, 5.4], [106, 5.4]]);
  for (const d of [50, 57.8, 66.8, 75.9, 84.5, 93.5, 102.6]) seam(SEAM, [[d, 5.4], [d + 0.3, 1.7]]);
  pen.fill(L - 76.8, L - 73.2, 7.5, 8.35, '#c9c4b7');
}

// ---------------------------------------------------------------------------
// The front

/** The glass over the two lamps to the viewer's right, anticlockwise, and the lamps behind it: where each of them is, and how large. */
const COVER: Outline = [[1.78, 9.78], [5.75, 9.76], [6.12, 9.95], [6.42, 10.85], [6.22, 11.12], [5.6, 11.3], [1.78, 11.3], [1.6, 11.12], [1.6, 9.96]];
const LAMPS = [['tail', 3.2, 0.49], ['head', 4.95, 0.6]] as const;
/** Points (d, a) of the joint behind the lamps, and of the one round the cover of the coupler, and points (d, y) where they go on down the flanks. */
const HOOD_SEAM: Outline = [[7.9, 7.1], [7.8, 6.4], [7.7, 5], [7.5, 3.3], [7.35, 1.6], [7.3, 0]];
const HOOD_SIDE: Outline = [[7.95, 11.45], [8, 9.6], [8, 7.6], [7.95, 5.9], [7.9, 4.8]];
const COVER_SEAM: Outline = [[3.1, 5.72], [2.95, 5.6], [2.6, 5.3], [2.3, 4.9], [2, 4.3], [1.75, 3.3], [1.58, 1.7], [1.5, 0]];
const COVER_SIDE: Outline = [[3, 8.9], [3.2, 8.55], [3.38, 8.1], [3.55, 7.5], [3.75, 6.3], [3.95, 5.06]];

/** A line from one side over the middle to the other. */
const across = (half: Outline): [number, number][] => [...half.map(([d, a]): [number, number] => [d, a]), ...[...half].reverse().slice(1).map(([d, a]): [number, number] => [d, -a])];
/** The same outline on the viewer's left, still anticlockwise. */
const flipped = (outline: Outline): [number, number][] => [...outline].reverse().map(([a, y]) => [-a, y]);

function nose(kit: Car, shell: Shell): void {
  const [seam, dark, frame] = [paint(SEAM, 'bare'), paint(DARK, 'bare'), paint('#c2c5c1')];
  for (const s of [1, -1] as const) {
    const cover = s > 0 ? COVER : flipped(COVER);
    kit.add(frame, shell.onFront(grown(cover, 0.15)));
    kit.add(GLASS, over(shell.onFront(cover)));
    for (const [name, a, r] of LAMPS) {
      kit.add(paint('#a9afae', 'bare'), over(shell.onFront(oval(a * s, 10.52, r + 0.13, r + 0.13, 20)), 0.09));
      kit.lens(name, over(shell.onFront(oval(a * s, 10.52, r, r, 20)), 0.14));
    }
    for (const line of [COVER_SIDE, HOOD_SIDE]) kit.add(seam, shell.seam('side', line, s));
  }
  kit.add(seam, shell.seam('top', across(HOOD_SEAM)), shell.seam('top', across(COVER_SEAM), 1, 0.17));
  // slots for the horns between the lamps
  kit.add(paint('#d8571c', 'bare'), shell.onTop([[5.08, -1.2], [5.08, 1.2], [2.37, 1.05], [2.37, -1.05]]));
  for (let i = 0; i < 7; i++) kit.add(seam, over(shell.onTop(strip([[4.65, i * 0.3 - 0.9], [2.75, i * 0.29 - 0.87]], 0.16))));

  // a grille with a plate of four slats before it, parted in the middle like the cover that it is on
  const half = (y: number): number => 4.43 + (y - 5.42) * 0.133;
  const slat = (y0: number, y1: number, wide = 0): Outline => [[-half(y0) - wide, y0], [half(y0) + wide, y0], [half(y1) + wide, y1], [-half(y1) - wide, y1]];
  kit.add(dark, shell.onFront(slat(5.36, 7.5, 0.08)));
  for (let i = 0; i < 4; i++) kit.add(paint('#565c5e'), over(shell.onFront(slat(5.44 + i * 0.5, 5.86 + i * 0.5)), 0.1));
  kit.add(dark, over(shell.onFront([[-0.07, 5.1], [0.07, 5.1], [0.07, 7.85], [-0.07, 7.85]]), 0.2), shell.onTop([[0.05, -0.07], [0.05, 0.07], [1.5, 0.07], [1.5, -0.07]]));
  // the cock of the brake pipe
  kit.add(M.bright, ...pipe([[CAB / 2 - 1.2, 5.3, 0], [CAB / 2 + 0.25, 5.05, -0.15], [CAB / 2 + 0.7, 4.4, -0.65]], 0.26));
}

/** Rows of a surface that is the same on both sides: from what lies furthest out on the right over the middle to the left. */
type Row = ReadonlyArray<readonly [d: number, a: number, y: number]>;
const row = (half: Row): [number, number, number][] => [
  ...half.map(([d, a, y]): [number, number, number] => [CAB / 2 - d, y, a]),
  ...[...half].reverse().slice(1).map(([d, a, y]): [number, number, number] => [CAB / 2 - d, y, -a]),
];

/** What is under the lip of the nose, and the thin blade along the foot of the windscreen. */
function plough(kit: Car): void {
  const lip = [[14.6, 6.55, 2.3], [10.8, 5.6, 2.75], [8, 4.7, 3.12], [6.2, 3.8, 3.25], [4.95, 2.3, 3.42], [4.4, 1.1, 3.47], [4.2, 0, 3.49]] as const;
  const edge = [[14.6, 6.95, 1.78], [12.8, 6.8, 1.82], [9.2, 5.6, 1.92], [4.9, 4, 2.02], [2.2, 2, 2.1], [1.6, 1, 2.1], [1.3, 0, 2.1]] as const;
  const under = (by: number, y: number): Row => edge.map(([d, a]) => [d + by, Math.max(a - by * 0.6, 0), y] as const);
  kit.add(paint('#a9adac'), loft([row(lip), row(edge)], 0.4));
  kit.add(M.black, loft([row(edge), row(under(0.25, 1.15)), row(under(2, 1.15))], 0.4));
  const foot = [[22.2, 8.4, 15.95], [19.6, 7.2, 16.3], [17.9, 6.1, 16.46], [16.7, 4.1, 16.54], [15.95, 2.05, 16.58], [15.7, 0, 16.58]] as const;
  const front = [[21.8, 8.62, 16.02], [19.3, 8, 16.09], [17.2, 6.95, 16.14], [15.45, 5.2, 16.18], [14.3, 2.9, 16.21], [13.85, 0, 16.22]] as const;
  const moved = (by: number, wide: number, down: number): Row => front.map(([d, a, y]) => [d + by, a * wide, y - down] as const);
  kit.add(paint(ORANGE), loft([row(foot), row(front), row(moved(0.05, 0.995, 0.16)), row(moved(1.4, 0.93, 0.24))], 0.4));
}

function windscreen(kit: Car, shell: Shell): void {
  const pane: Outline = [[0.92, 16.48], [6.2, 16.48], [6.1, 18.89], [0.92, 18.89]];
  for (const s of [1, -1]) {
    kit.add(GLASS, shell.onFront(s > 0 ? pane : flipped(pane)));
    // a wiper at the outer edge of each, with its foot on the frame
    const [foot, elbow, low, high] = ([[16.5, 4.5, 0.12], [18.9, 5.72, 0.32], [17.3, 6, 0.22], [19.9, 5.7, 0.22]] as const).map(([d, a, out]) => shell.spot('top', d, a, 1, out));
    for (const [from, to] of [[foot, elbow], [low, high]]) kit.add(M.steel, bar([from.x, from.y, from.z * s], [to.x, to.y, to.z * s], 0.15));
  }
}

// ---------------------------------------------------------------------------
// The roof

function roof(kit: Car, shell: Shell): void {
  // the third lamp, behind a pane in the slope, and the joint of the roof of the cab in front of that
  const pane = rounded(-2.1, 2.1, 22.3, 23.5, 0.4);
  kit.add(paint('#b4b9b9'), shell.onFront(grown(pane, 0.13)));
  kit.add(GLASS, over(shell.onFront(pane)));
  kit.lens('head', over(shell.onFront(oval(0, 22.9, 0.5, 0.42, 18)), 0.14));
  kit.add(paint(DARK, 'bare'), shell.seam('top', across([[34.2, 7.5], [31.7, 5], [29.3, 2.5], [28.7, 0]])));
  kit.add(M.steel, rod(0.22, 0.9, 'y', CAB / 2 - 39.4, 24.4, 0, 8));

  // an arched hood over the fans, open at its rear
  const arch = (d: number, high: number, slope = 0): Row => [[6.1, 23.7], [5.75, 24.8], [4.6, 25.6], [2.6, 26], [0, 26.1]].map(([a, y], i) => [d - slope * i, a, 23.7 + (y - 23.7) * high] as const);
  kit.add(paint(ROOF), loft([row(arch(99.2, 1)), row(arch(70, 1)), row(arch(67.4, 0.72, 0.25)), row(arch(65.3, 0.12, 0.3))], 0.35));
  kit.add(M.grille, prism([[5.6, 23], [5.65, 24.6], [4.5, 25.4], [-4.5, 25.4], [-5.65, 24.6], [-5.6, 23]], CAB / 2 - 98.8, CAB / 2 - 70));

  // behind it a well between two walls, with a seam along them
  for (const s of [1, -1]) {
    const wall = [[7.76, 20.4], [7.1, 23.1], [6.75, 23.1], [6.9, 20.4]].map(([z, y]): [number, number] => [z * s, y]);
    kit.add(paint(ROOF), prism(s > 0 ? wall : wall.reverse(), 0.3 - CAB / 2, CAB / 2 - 81.8));
    kit.add(paint('#7c8182', 'bare'), box(54.2, 0.09, 0.12, CAB / 2 - 108.9, 21.25, s * 7.58));
  }
}

const GEAR = paint('#4b4743');
const THIN = paint('#45413d', 'bare');

/** One bow of the head of a pantograph, whose horns turn down beside it. */
const bow = (x: number, y: number): ReturnType<typeof pipe> => pipe([[-5.85, -2.5], [-5.35, -1.4], [-4.4, -0.45], [-3, 0], [3, 0], [4.4, -0.45], [5.35, -1.4], [5.85, -2.5]].map(([z, up]) => [x, y + up, z] as const), 0.32);

/** What a pantograph stands on. Its head is over `x`. */
function footing(kit: Car, x: number): void {
  for (const z of [-2.7, 2.7]) {
    kit.add(GEAR, box(9.4, 0.45, 0.45, x, 22.7, z));
    for (const dx of [-4, 4]) kit.add(M.insulator, rod(0.5, 1.4, 'y', x + dx, 21.8, z, 8));
  }
  for (const dx of [-4, 4]) kit.add(GEAR, box(0.5, 0.5, 5.8, x + dx, 22.8, 0));
}

/** A pantograph lying folded, with its knee in front. */
function folded(kit: Car, d: number): void {
  const x = CAB / 2 - d;
  footing(kit, x);
  kit.add(GEAR, bar([x - 4, 23, 0], [x + 5.6, 24.4, 0], 0.9), bar([x - 3, 22.9, 1.1], [x + 5, 23.7, 0.6], 0.4), box(2.2, 1.2, 1.9, x + 5.6, 24.7, 0));
  for (const z of [-1, 1]) kit.add(GEAR, bar([x + 5.2, 25, z * 0.7], [x, 26.2, z * 1.9], 0.34));
  kit.add(GEAR, box(1.3, 0.34, 6, x, 26.3, 0));
  for (const dx of [-0.45, 0.45]) kit.add(THIN, ...bow(x + dx, 26.75));
}

/** The one that is up: a thick arm, and on its end a small one that follows the wire by itself. */
function raised(kit: Car, d: number): void {
  const x = CAB / 2 - d;
  const [elbow, head] = [x + 5.7, 32.4];
  footing(kit, x);
  kit.dear(RAISED, () => {
    kit.add(GEAR, bar([x - 4, 23, 0], [elbow, 28.2, 0], 0.75), bar([x - 2.6, 22.9, 0.9], [elbow - 0.4, 27.5, 0.5], 0.28));
    kit.add(paint('#a5a9a4'), box(2.1, 1.2, 1.8, elbow, 28.4, 0));
    for (const z of [-1, 1]) kit.add(THIN, bar([elbow - 0.3, 28.8, z * 0.65], [x, head - 0.55, z * 1.85], 0.28), bar([x + 2.6, 30.7, z * 1.2], [x, head - 0.55, z * -0.2], 0.2));
    kit.add(THIN, box(1.3, 0.3, 4.6, x, head - 0.45, 0));
    for (const dx of [-0.45, 0.45]) kit.add(THIN, ...bow(x + dx, head));
  });
}

/** What stands in the well: two pantographs, one for each current, the switches between them, and the lead to the next car, which passes under a black cover. */
function current(kit: Car, isUp: boolean): void {
  if (isUp) raised(kit, 111.7);
  else folded(kit, 109.5);
  folded(kit, 122);
  kit.add(M.insulator, rod(0.42, 9, 'x', CAB / 2 - 116, 24.1, 3.9, 10), rod(0.42, 9, 'x', CAB / 2 - 116, 24.1, -3.9, 10));
  for (const [d, z] of [[111.6, 3.9], [111.6, -3.9], [120.4, 3.9], [120.4, -3.9]]) kit.add(M.insulator, rod(0.75, 2.8, 'y', CAB / 2 - d, 22.5, z, 12, 0.6));
  const cover: Outline = [[128, 21.2], [128.5, 23.6], [130, 25.2], [133, 25.8], [136, 25.2], [137.2, 24], [137.2, 21.2]];
  kit.add(BELLOWS, slabUp(cover.map(([d, y]) => [CAB / 2 - d, y] as const), 5.4));
}

function cab(kind: string, livery: Livery): Car {
  return buildShell({
    length: CAB,
    ribs: POWER_CAR,
    folds: [2, 4],
    creases: [FOOT, TOP].map((rib) => POWER_CAR.indexOf(rib)),
    side: (pen) => cabSide(pen, livery),
    floor: '#5b5853',
    end: DARK,
    fit(kit, shell) {
      nose(kit, shell);
      plough(kit);
      windscreen(kit, shell);
      roof(kit, shell);
      current(kit, kind === 'cab-up');
      kit.add(BELLOWS, box(1.9, 17.4, 11.6, -CAB / 2 - 0.95, 11.2, 0), box(3.6, 15, 6.6, -CAB / 2 - 1.8, 11.2, 0));
    },
  });
}

export const TGV_PSE: Stock = {
  body: (kind, livery) => (kind.startsWith('cab') ? cab(kind, livery) : trailer(kind)).body(),
  alike: { 'cab-up': 'cab' },
  trucks: (kind) => (kind.startsWith('cab') ? [MOTOR, MOTOR] : trailerTrucks(kind)),
};
