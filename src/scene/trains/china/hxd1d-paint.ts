import { shade } from '../../drawing/build';
import { paint } from '../../drawing/ink';
import { FacePen, GASKET, type SidePen, mirrored } from '../kit';
import { type Plate, emblem, hexie, numbered } from './hexie';
import { CLIMB, EAVES, HALF, L, LOW, REACH, SILL, SPAN, TALL, type Line, outAt, read, unrolled } from './hxd1d-shape';

/** Colours of the HXD1D, and the drawings on its nose and its sides. */
export const RED = '#ac2834';
const WHITE = '#eeebe1';
export const GREY = '#5d636c';
const SLATE = '#56667a';
const STEEL = '#c3c7c8';
export const DECK = '#8d5f60';
export const SLATES = paint('#6d7987');
export const HOLLOW = paint('#3f4852');
export const DARK = paint('#55585c');
export const IRON = paint('#565b61');
export const CAST = paint('#7f746a');
export const HOOD = paint('#b03a38');
export const PALE = paint(WHITE);
export const HOSE = paint('#3b3f43', 'bare');
export const BRASS = paint('#a98d66');
export const CREAM = paint('#c9bb98', 'bare');
export const CASTING = paint('#716f6b');

/** An outline that is alike on both sides of the middle, given as (a, y) for one of them, from the bottom up. */
const both = (right: Line): [number, number][] => mirrored(right.map(([a, y]) => unrolled(a, y)));
/** The same on one side only. */
const onlyOn = (s: number, right: Line): [number, number][] => right.map(([a, y]) => unrolled(s * a, y));

/** The white band between the red of the sides and the front: its outer edge, and its inner one, as (a, y). */
const OUTER: Line = [
  [0, 9.9], [6, 9.9], [6.4, 10.2], [6.6, 10.6], [6.8, 11.3], [7.1, 12.1], [7.3, 12.8], [7.5, 13.6], [7.75, 14.4], [7.95, 15.2], [8.25, 16.3], [8.45, 17.4], [8.7, 18.3], [9, 19.4], [9.2, 20.5], [9.29, 21.1], [9.4, 21.5], [9.47, 21.72], [9.55, 21.86], [9.62, EAVES], [0, EAVES],
];
const INNER: Line = [
  [0, 10.15], [2.5, 10.15], [4.65, 10.3], [5.3, 10.5], [5.75, 10.8], [6.1, 11.2], [6.5, 11.9], [6.65, 12.6], [6.75, 13.5], [6.9, 14.2], [7, 15.1], [7.15, 16], [7.22, 16.68], [7.3, 17], [7.4, 17.8], [7.45, 18.5], [7.55, 19.3], [7.6, 20.2], [7.75, 21.5], [7.8, EAVES], [0, EAVES],
];
/** The upper edge of the slate field in which the lamps are, from the band to the middle. */
const BROWS: Line = [[7.22, 16.68], [6.83, 16.16], [6.17, 15.45], [5.17, 14.8], [4.06, 14.43], [2.87, 14.18], [1.49, 14.1], [0, 14.09]];
/** The upper edge of the grey apron at the corners, as (d, y). */
const HEM: Line = [[2.4, 7.02], [3.3, 7.23], [3.96, 7.4], [4.75, 7.72], [5.67, 8.21], [6.6, 8.75], [7.2, 9.08], [7.9, SILL]];
/** The housing of the lamps: its rubber, and the white shell inside. */
const HOUSING: Line = [
  [6.2, 14.93], [6.6, 14.74], [6.77, 14.41], [6.74, 13.76], [6.62, 12.93], [6.51, 12.1], [6.18, 11.42], [5.9, 11.05], [5.5, 10.89], [4.06, 10.89], [3.72, 11.06], [3.59, 11.38], [3.64, 11.71], [3.99, 12.24], [4.48, 12.98], [4.97, 13.72], [5.47, 14.41], [5.78, 14.77],
];
const INSIDE: Line = [
  [6.25, 14.66], [6.5, 14.49], [6.54, 14.04], [6.4, 13.3], [6.26, 12.57], [6.08, 11.79], [5.88, 11.31], [5.65, 11.13], [4.14, 11.11], [3.84, 11.43], [3.89, 11.7], [4.37, 12.39], [4.91, 13.18], [5.48, 14.08], [5.91, 14.6],
];

/** The front up to the eaves. Distances are to the viewer's right. */
export function face(pen: FacePen, number: string): void {
  pen.fill(-REACH, REACH, 0, TALL, RED);
  const hem = [...HEM].reverse().map(([d, y]): [number, number] => [outAt(y, d), y]);
  pen.poly(both([[0, 4.26], [9.36, 4.26], [HALF, 7], ...hem, [0, 7.04]]), GREY);
  pen.poly(both(OUTER), WHITE);
  pen.poly(both(INNER), RED);
  pen.poly(both([...INNER.filter(([, y]) => y < 16.7), ...BROWS.slice(1)]), SLATE);
  // the windscreen: two panes in one black border
  pen.poly(both([[0, 16.72], [6.3, 16.75], [6.53, 21.9], [0, 21.87]]), '#2b3033');
  for (const s of [-1, 1]) {
    pen.glazed(onlyOn(s, [[0.5, 17.12], [5.45, 17.1], [5.98, 17.5], [6.16, 21.47], [0.5, 21.46]]), '#2b3033', 0.1);
    pen.line(onlyOn(s, [[2.5, 14.99], [4.6, 14.95], [4.68, 16.3], [2.52, 16.37], [2.5, 14.99]]), 0.09, shade(RED, 0.72));
    pen.poly(onlyOn(s, HOUSING), '#2c3135');
    pen.poly(onlyOn(s, INSIDE), '#dfe1dd');
    // what is plugged in where
    for (const [text, a, y] of [['电空制动', 4.05, 9.54], ['供电插座', 6.4, 6.62], ['总风管', 4.6, 6.62]] as const) pen.text(text, ...unrolled(s * a, y), 0.3, WHITE, 1.1, 'hei');
  }
  const up = (y: number): number => read(CLIMB, y);
  emblem(pen, up(14.39) + 0.94, 0.8, '#c5d0d8');
  hexie(pen, '和', -1.5, -0.15, up(12.53), up(13.4), WHITE);
  hexie(pen, '谐', 0.05, 1.7, up(12.5), up(13.38), WHITE);
  numbered(pen, { digits: `1D${number}`, letters: [-1.88, -0.72, 0.7], d: [-0.74, -0.28, 0.42], number: [-0.2, 2.8, 0.7] }, up(11.17), WHITE);
  pen.quiet(-2.2, 3, up(11), up(13.6));
}

/** The red crown over the front, seen from above: the band runs out into the white of the slopes. Half its width, and from where to where it is drawn. */
export const CROWNED = 9.75;
export const [NEAR, FAR] = [6, 17.2];
export function crown(pen: FacePen): void {
  pen.fill(-CROWNED, CROWNED, NEAR, FAR, WHITE);
  const edge: Line = [[0, NEAR], [7.75, NEAR], [7.85, 8], [7.85, 9.1], [7.8, 11.1], [7.75, 13], [7.72, 14.5], [7.85, 15.8], [8.02, 16.7], [8.02, FAR], [0, FAR]];
  pen.poly(mirrored(edge), RED);
  for (const s of [-1, 1]) {
    pen.line([[s * 5.7, 6.5], [s * 6.5, 8.3], [s * 6.5, 12], [s * 6.05, 14.9]], 0.07, shade(RED, 0.72));
    pen.line([[s * 3.4, 6.3], [s * 4, 8.6], [s * 4.17, 14.5]], 0.07, shade(RED, 0.72));
  }
  const seam: Line = [[0, 14.45], [2.5, 14.6], [5, 15], [7, 15.5], [7.86, 15.85]];
  pen.poly(mirrored([...seam, [8.02, 16.7], [8.02, FAR], [0, FAR]]), DECK);
  pen.line([...seam.map(([a, d]) => [-a, d] as const).reverse(), ...seam], 0.1, shade(DECK, 0.68));
  // the headlamps look through a window of their own
  const window: Line = [[0, 6.62], [2.05, 6.86], [1.92, 7.6], [1.72, 8.65], [1.1, 9.3], [0.6, 9.55], [0, 9.6]];
  pen.poly(mirrored(window), '#2b3033');
  pen.glazed(mirrored([[0, 6.9], [1.72, 7.1], [1.6, 7.7], [1.42, 8.5], [0.95, 9], [0.5, 9.22], [0, 9.26]]), '#2b3033', 0.08);
}

/** Louvres in the slope between a wall and the roof, from left to right for whoever stands beside it, and y along the slope. The left side has two plain lids among them. */
export function louvres(pen: FacePen, isLeft: boolean): void {
  pen.fill(-SPAN / 2, SPAN / 2, 0, pen.high, WHITE);
  pen.fill(-SPAN / 2, SPAN / 2, pen.high - 0.1, pen.high, '#8f9294');
  const rim = '#a3a5a3';
  const panel = (x0: number, x1: number, isPlain = false): void => {
    if (isPlain) pen.fill(x0, x1, 0.15, 2.76, '#dfddd4');
    pen.seam(x0, x1, 0.15, 2.76, rim, 0.09);
    if (isPlain) return;
    pen.fill(x0 + 0.5, x1 - 0.35, 0.62, 2.55, '#d4d3cc');
    for (let x = x0 + 0.6; x < x1 - 0.5; x += 0.33) pen.fill(x, x + 0.13, 0.64, 2.52, '#8b8c8a');
    pen.quiet(x0 + 0.4, x1 - 0.3, 0.56, 2.6);
    for (const x of [x0 + 0.24, x1 - 0.18]) pen.disc(x, 0.42, 0.07, '#7a7c7b');
  };
  const pair = (x0: number, x1: number, x2: number): void => {
    panel(x0, x1);
    panel(x1, x2);
    pen.fill(x1 - 0.07, x1 + 0.07, 0.1, 2.8, '#50555a');
  };
  pair(-48.76, -43.04, -37.26);
  pair(11.85, 17.64, 23.5);
  pair(24.06, 29.58, 35.4);
  pair(36.48, 42.24, 48.08);
  panel(-14.48, -8.77, isLeft);
  if (isLeft) panel(1.05, 6.95, true);
}

/** The number of the engine as it stands beside the cabs, with its middle at x. */
const small = (number: string, x: number): Plate => ({ digits: `1D${number}`, letters: [x - 2.5, x - 1.4, 0.77], d: [x - 1.36, x - 1, 0.48], number: [x - 0.98, x + 2, 0.77] });

export function side(pen: SidePen, number: string): void {
  const view = pen.far ? (x: number): number => L - x : (x: number): number => x;
  pen.fill(0, L, LOW, EAVES, RED);
  pen.modelling(0.08);
  pen.fill(0, L, LOW, SILL, GREY);
  for (const end of [1, -1] as const) {
    const X = (d: number): number => (end > 0 ? L - d : d);
    pen.poly([...HEM.map(([d, y]): [number, number] => [X(d), y]), [X(7.9), SILL + 0.3], [X(2.4), SILL + 0.3]], RED);
    cabSide(pen, number, end, X);
    sill(pen, X);
  }
  // 和谐, and the number after it, start from the same place for whoever stands beside the engine
  hexie(pen, '和', 50.6, 57.75, 12.7, 17.5, WHITE);
  hexie(pen, '谐', 59.55, 67.25, 12.5, 17.42, WHITE);
  pen.quiet(view(50.2), view(67.2), 12.3, 17.6);
  numbered(pen, { digits: `1D${number}`, letters: [67.35, 70.8, 1.77], d: [70.95, 71.85, 1.05], number: [72.45, 84.1, 2.7] }, 12.42, WHITE);
  for (const x of [56.1, 81.85]) {
    pen.disc(view(x), 10.67, 0.52, shade(RED, 0.5));
    pen.disc(view(x), 10.7, 0.3, '#5b4a48');
    pen.fill(view(x + 1), view(x + 1.4), 10.5, 10.85, '#c9a24a');
  }
  pen.text('160 km/h', view(50.85), 8.46, 0.77, WHITE, 3.4, 'hei');
  pen.text('7200 kW', view(85.4), 8.43, 0.82, WHITE, 3.5, 'hei');
  for (const x of [66.5, 69.35]) {
    pen.fill(view(x), view(x + 2.7), 8, 8.82, '#8d7a62');
    for (const y of [8.22, 8.42, 8.62]) pen.stripe(view(x + 0.3), view(x + 2.4), y - 0.05, y + 0.05, '#c6b591');
  }
}

/** The door of a cab, the window before it, and what is written there. */
function cabSide(pen: SidePen, number: string, end: 1 | -1, X: (d: number) => number): void {
  const dark = shade(RED, 0.62);
  const span = (d0: number, d1: number): [number, number] => [Math.min(X(d0), X(d1)), Math.max(X(d0), X(d1))];
  pen.round(...span(7.53, 10.97), 16.27, 20.21, 0.55, GASKET);
  pen.pane(...span(7.88, 10.62), 16.62, 19.86, 0.4, GASKET, 0);
  const door: Line = [[13.1, 10.95], [13.1, 20.6], [13.25, 20.95], [13.6, 21.1], [16.28, 21.1], [16.63, 20.95], [16.78, 20.6], [16.78, 10.95], [13.1, 10.95]];
  pen.line(door.map(([d, y]) => [X(d), y] as const), 0.12, dark);
  for (const [d, y0, y1] of [[13.42, 16.25, 18.2], [13.3, 12.35, 14.4]]) {
    pen.fill(...span(d, d + 0.24), y0, y1, STEEL);
    pen.fill(...span(d - 0.12, d + 0.36), y0, y0 + 1.1, STEEL);
  }
  pen.fill(...span(13.71, 16.21), 10.05, 10.75, '#7d6044');
  pen.stripe(...span(14, 15.9), 10.32, 10.48, '#a98a5c');
  // the same from left to right on both sides, with the number of the cab after that of the engine
  const middle = (pen.far ? L - X(9.45) : X(9.45)) + 0.3 * end * (pen.far ? -1 : 1);
  const from = (x: number): number => (pen.far ? L - middle - x : middle + x);
  numbered(pen, small(number, middle), 15.02, WHITE);
  pen.text(end > 0 ? 'I' : 'II', from(2.3), 15.32, 0.72, WHITE, 0.4, 'song');
  pen.text('上局沪段', from(-0.1), 14.13, 1, WHITE, 4.1, 'hei');
  // keep off, live wires
  for (const [text, x, y] of [['电化', -0.52, 13.15], ['区段', 0.52, 13.15], ['严禁', -0.52, 12.62], ['攀登', 0.52, 12.62]] as const) pen.text(text, X(9.2) + (pen.far ? -x : x), y, 0.36, WHITE, 0.62, 'hei');
  pen.poly(([[0.12, 0.31], [-0.2, -0.08], [-0.02, -0.07], [-0.12, -0.31], [0.2, 0.1], [0.03, 0.09]] as const).map(([x, y]): [number, number] => [X(9.2) + x, 12.89 + y]), WHITE);
  pen.quiet(X(9.2) - 1, X(9.2) + 1, 12.35, 13.4);
}

/** The grey sill: a step let into it, the socket beside the cab, marks for the jacks. */
function sill(pen: SidePen, X: (d: number) => number): void {
  const [x0, x1] = [Math.min(X(13.57), X(16.3)), Math.max(X(13.57), X(16.3))];
  pen.round(x0, x1, 8.1, 9, 0.32, '#30353a');
  pen.fill(X(6.82) - 0.21, X(6.82) + 0.21, 8.5, 8.86, '#c9a24a');
  for (const d of [26.2, 34.85]) pen.poly([[X(d) - 0.22, 7.75], [X(d) + 0.22, 7.75], [X(d) + 0.1, 8.32], [X(d) - 0.1, 8.32]], WHITE);
  pen.fill(X(38.1) - 0.06, X(38.1) + 0.06, 8.25, 9, WHITE);
}
