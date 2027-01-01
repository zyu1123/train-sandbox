import * as THREE from 'three';
import { shade } from '../../../../drawing/build';
import { FacePen, SidePen } from '../../../kit';
import type { Point, Spot } from '../../kit/papered';
import { MIDDLE, above, ahead, beside, round, upward } from './gg1-shape';

/**
 * What is painted on a GG1 and set into its skin, measured on 4935: five stripes that run together at the foot of either end, windows, doors and
 * grilles. Both sides are alike, as the engine is the same turned round; of the names there are only the numbers.
 */

export const GOLD = '#e2b443';
const RED = '#b5402f';
const [DARK, BROWN] = ['#1f2726', '#675d55'];
/** A joint in the skin, and the crease at the foot of the hood. The paint is so dark that the lines on it are light. */
const [SEAM, CREASE] = ['rgba(216, 224, 210, 0.3)', 'rgba(12, 16, 15, 0.7)'];
/** How far behind the coupler the drawing of a side begins, how far the others reach to either side, and the heights that the drawings have. */
export const SHEET = { first: 2.6, broad: 10, low: 7.9, side: 26.4, high: 27.3 };
const LONG = 2 * (MIDDLE - SHEET.first);

/** The light on one of the drawings: what it covers there, in how many columns and rows, and which point of the skin is seen at a place of it. */
interface Light {
  x: Point;
  y: Point;
  fine: Point;
  spot(x: number, y: number): Spot;
}
/** Behind this distance the light on the sides and on the top does not change any more. */
const EVEN = 47.6;
const LIGHTS = {
  side: { x: [SHEET.first, EVEN], y: [13.4, SHEET.side], fine: [45, 26], spot: beside },
  face: { x: [0, SHEET.broad], y: [13.4, SHEET.high], fine: [20, 28], spot: ahead },
  top: { x: [SHEET.first, EVEN], y: [0, SHEET.broad], fine: [45, 20], spot: above },
} satisfies Record<string, Light>;

const lit = new Map<Light, HTMLCanvasElement>();
/** The skin is paler the more it looks up to the sky. That is reckoned at some points only, for a small picture of it, so that the drawings agree where they meet. */
function light(one: Light): HTMLCanvasElement {
  const known = lit.get(one);
  if (known) return known;
  const { x, y, fine, spot } = one;
  const canvas = document.createElement('canvas');
  [canvas.width, canvas.height] = fine;
  const on = canvas.getContext('2d')!;
  for (let i = 0; i < fine[0]; i++) {
    for (let k = 0; k < fine[1]; k++) {
      on.fillStyle = `rgba(216, 226, 212, ${0.17 * upward(spot(x[0] + ((i + 0.5) * (x[1] - x[0])) / fine[0], y[0] + ((k + 0.5) * (y[1] - y[0])) / fine[1]))})`;
      on.fillRect(i, k, 1, 1);
    }
  }
  lit.set(one, canvas);
  return canvas;
}

/** Lays it over a drawing, from one corner to the other, which may be turned over; and beyond that, up to `further`, more of its last column. */
function lay(pen: FacePen | SidePen, one: Light, [x0, x1]: Point, [y0, y1]: Point, further = x1): void {
  const picture = light(one);
  const on = pen.canvas.getContext('2d')!;
  const part = (from: number, columns: number, left: number, right: number): void => {
    on.save();
    on.translate(left, y0 - pen.low);
    on.scale(right - left, y1 - y0);
    on.drawImage(picture, from, 0, columns, one.fine[1], 0, 0, 1, 1);
    on.restore();
  };
  part(0, one.fine[0], x0, x1);
  if (further !== x1) part(one.fine[0] - 1, 1, x1, further);
}

/** The highest, the middle and the lowest of the five stripes, by ways round the front in degrees and heights, until they are level. */
const STRIPES: Point[][] = [
  [[7.2, 7.9], [7.4, 8.95], [7.9, 9.38], [8.8, 10.21], [9.7, 10.84], [10.7, 11.48], [11.8, 12.13], [13.3, 12.82], [15.1, 13.53], [17.4, 14.29], [19.7, 14.9], [26.9, 16.32], [31.8, 16.92], [38.7, 17.39], [47.8, 17.56], [60, 17.59]],
  [[7.5, 7.9], [7.9, 8.95], [8.4, 9.38], [9.7, 10.2], [10.8, 10.84], [12.1, 11.48], [13.7, 12.15], [15.7, 12.85], [18.1, 13.6], [21.2, 14.41], [26.9, 15.44], [32.5, 16.03], [41.2, 16.45], [50.5, 16.52], [60, 16.52]],
  [[7.8, 7.9], [8.3, 8.95], [9, 9.38], [10.7, 10.2], [12.2, 10.83], [13.8, 11.49], [15.9, 12.17], [18.5, 12.9], [21.9, 13.68], [27.6, 14.59], [33.3, 15.12], [42.6, 15.42], [49.3, 15.44], [60, 15.44]],
];
/** Behind this distance they are level. */
const LEVEL = 14.55;

let drawn: Spot[][] | undefined;
/** The edges of the five on the skin, from the foot to where they are level. Each of them is as wide as the gap between two. */
function edges(): Spot[][] {
  if (drawn) return drawn;
  const lines = STRIPES.map((points) => new THREE.CatmullRomCurve3(points.map(([way, h]) => new THREE.Vector3(way / 5, h, 0)), false, 'centripetal').getSpacedPoints(40));
  return (drawn = Array.from({ length: 10 }, (_, i) => {
    const u = (Math.floor(i / 2) + (i % 2 ? 0.25 : -0.25)) / 4;
    const shares = [2 * (u - 0.5) * (u - 1), 4 * u * (1 - u), 2 * u * (u - 0.5)];
    return lines[0].map((_, k): Spot => {
      const { x, y } = lines.reduce((sum, line, n) => sum.addScaledVector(line[k], shares[n]), new THREE.Vector3());
      return round(5 * x, y);
    });
  }));
}

/** Draws them as they are seen from some way; `flat` tells where on that drawing a point of the skin is. */
function stripes(pen: FacePen | SidePen, flat: (spot: Spot) => Point): void {
  const lines = edges();
  for (let i = 0; i < 10; i += 2) pen.poly([...lines[i].map(flat), ...lines[i + 1].map(flat).reverse()], GOLD);
}

// ---------------------------------------------------------------------------
// A side, as (d, height)

/** The window of the cab in its red frame, and the first of its three panes, which follows the slope of the front. */
const WINDOW: Point[] = [[42.8, 19.7], [42.95, 19.1], [43.5, 18.72], [50.6, 18.72], [51.55, 19], [51.9, 19.8], [51.9, 22.6], [51.5, 23.35], [50.7, 23.65], [46, 23.6], [45.2, 23.25], [44.7, 22.6]];
const PANE: Point[] = [[43.2, 19.8], [43.3, 19.35], [43.65, 19.15], [45.35, 19.15], [45.35, 22.85], [45.05, 22.6]];
/** The long grille below the shoulder, which each side has at its right end only: between its upper edge in steps and its round end. */
const GRILLE: Point[] = [[39.55, 17.8], [38.35, 15.4], [37.1, 13.85], [35.65, 13.42], [14.2, 13.4], [12.9, 13.7], [12.25, 14.75], [12.9, 15.75], [14.4, 16.2], [19.8, 16.25], [20.1, 16.6], [26.1, 16.65], [26.4, 17.2], [32.3, 17.25], [32.6, 17.8]];
const POSTS = [[32.45, 33.3], [26.25, 27.15], [18.95, 19.95]];

/** The crease at the foot of the hood. */
const CORNER: Point[] = [[17, 19.75], [23, 20.35], [32, 21.05], [40.4, 21.55]];

/** What either half of a side has, with distances from the coupler that is nearer. */
function half(pen: SidePen, body: string, at: (d: number) => number): void {
  const place = (points: readonly Point[]): Point[] => points.map(([d, h]) => [at(d), h]);
  const span = (d0: number, d1: number): [number, number] => [Math.min(at(d0), at(d1)), Math.max(at(d0), at(d1))];
  lay(pen, LIGHTS.side, [at(SHEET.first), at(EVEN)], LIGHTS.side.y as Point, at(MIDDLE));
  pen.line(place(CORNER), 0.2, CREASE);
  // the windscreen reaches round to here
  pen.glazed(place(SCREEN.map(([a, h]): Point => [ahead(a, h)[0], h])), DARK, 0.2);
  pen.poly(place(WINDOW), DARK);
  pen.line(place([...WINDOW, WINDOW[0]]), 0.17, RED);
  pen.glazed(place(PANE), DARK, 0.08);
  for (const [d0, d1] of [[45.95, 48.45], [48.8, 51.4]]) pen.pane(...span(d0, d1), 19.15, 23.15, 0.35, DARK, 0.08);
  pen.line(place([[42.9, 19.95], [51.8, 19.95]]), 0.09, '#8d948f');
  // the door, and below it the steps let into the body
  pen.fill(...span(55.4, 59.3), 13.5, 23.95, shade(body, 0.9));
  pen.pane(...span(56.05, 58.3), 18.95, 23.1, 0.25, DARK, 0.12);
  pen.round(...span(55.8, 58.95), 7, 13.55, 0.35, DARK);
  for (const h of [9.7, 11.6]) pen.fill(...span(55.85, 58.9), h, h + 0.2, shade(body, 1.5));
  pen.line(place([[55.4, 7.9], [55.4, 23.4], [55.8, 23.95], [58.9, 23.95], [59.3, 23.4], [59.3, 7.9]]), 0.12, SEAM);
  pen.louvre(...span(60.6, 64.8), 18.95, 23, 12, DARK, shade(body, 1.28));
  pen.seam(...span(60.45, 64.95), 18.8, 23.15, SEAM, 0.1);
  pen.seam(...span(68.2, 69.7), 21.1, 23.1, SEAM, 0.1);
  // the moulding under the edge of the roof
  pen.line(place([[44.1, 23.85], [44.5, 24.15], [45.3, 24.28], [MIDDLE, 24.28]]), 0.13, SEAM);
}

function grille(pen: SidePen, body: string, at: (d: number) => number): void {
  const place = (points: readonly Point[]): Point[] => points.map(([d, h]) => [at(d), h]);
  pen.poly(place(GRILLE), '#7d817c');
  for (let d = 13; d < 39; d += 0.5) pen.fill(at(d) - 0.08, at(d) + 0.08, 13.5, 17.7, '#5f6561');
  for (const [d0, d1] of POSTS) pen.fill(at(d1), at(d0), 13.4, 17.9, body);
  // what stands out over its edges is painted over again
  for (const [d0, d1, h] of [[12, 20, 16.3], [20, 26.3, 16.7], [26.3, 32.5, 17.3], [32.5, 39.8, 17.85]]) pen.fill(at(d1), at(d0), h, 17.95, body);
  pen.poly(place([[39.8, 17.9], [39.55, 17.8], [38.35, 15.4], [37.1, 13.85], [35.65, 13.42], [35.6, 13.2], [40, 13.2]]), body);
  pen.poly(place([[14.2, 13.4], [12.9, 13.7], [12.25, 14.75], [12.9, 15.75], [14.4, 16.2], [14.4, 16.4], [11.5, 16.4], [11.5, 13.2], [14.2, 13.2]]), body);
  pen.line(place([...GRILLE, GRILLE[0]]), 0.13, SEAM);
  pen.seam(at(46.75), at(42.7), 12.85, 15.3, SEAM, 0.09);
}

export function side(body: string, number: string): HTMLCanvasElement {
  const { first, low, side: high } = SHEET;
  const pen = new SidePen(LONG, low, high, false, 15);
  const [left, right] = [(d: number): number => d - first, (d: number): number => LONG - d + first];
  pen.fill(0, LONG, low, high, body);
  grille(pen, body, right);
  for (const at of [left, right]) {
    half(pen, body, at);
    stripes(pen, ([d, , h]) => [at(d), h]);
  }
  for (let i = 0; i < 5; i++) pen.fill(left(LEVEL) - 0.05, right(LEVEL) + 0.05, 17.456 - i * 0.5375, 17.724 - i * 0.5375, GOLD);
  pen.fill(0, LONG, 8.3, 8.42, GOLD);
  pen.quiet(0, LONG, 15.2, 17.85);
  pen.quiet(0, LONG, 8.1, 8.62);
  for (const at of [left, right]) pen.quiet(Math.min(at(first), at(12)), Math.max(at(first), at(12)), 8.62, 15.2);
  // the number once near either end
  const places = [[22.85, 25.25, 27.55, 29.95], [122, 124.2, 126.5, 128.8]];
  for (const row of places) row.forEach((d, i) => pen.text(number[i], left(d), 11.8, 1.8, GOLD, undefined, 'slab'));
  return pen.canvas;
}

// ---------------------------------------------------------------------------
// The front, as (a, height)

/** The windscreen on one side of the hood. */
const SCREEN: Point[] = [[6.42, 22.8], [6.28, 24.1], [6.45, 24.55], [6.85, 24.74], [7.85, 24.66], [8.4, 24.4], [8.75, 23.85], [8.93, 22.4], [8.86, 21.25], [8.62, 20.88], [8.2, 20.75], [7.05, 20.86], [6.68, 21.06], [6.53, 21.45]];
/** Half the width of the door in the nose, which ends in an arch over the lamp. */
const DOOR = 1.6;

export function face(body: string, number: string): HTMLCanvasElement {
  const { broad, low, high } = SHEET;
  const pen = new FacePen(broad, low, high, 24);
  pen.fill(-broad, broad, low, high, body);
  for (const end of [0, 2 * broad]) lay(pen, LIGHTS.face, [broad, end], LIGHTS.face.y as Point);
  for (const s of [1, -1]) {
    stripes(pen, ([, a, h]) => [s * a, h]);
    const outer = s > 0 ? [2.3, broad] : [-broad, -2.3];
    pen.fill(outer[0], outer[1], 8.3, 8.42, GOLD);
    pen.quiet(s > 0 ? 1.95 : -broad, s > 0 ? broad : -1.95, low, 17.9);
    pen.glazed(SCREEN.map(([a, h]): Point => [s * a, h]), DARK, 0.2);
  }
  const arch = Array.from({ length: 13 }, (_, i): Point => [DOOR * Math.cos((i * Math.PI) / 12), 21.1 + 1.25 * Math.sin((i * Math.PI) / 12)]);
  pen.line([[DOOR, 11.2], ...arch, [-DOOR, 11.2], [DOOR, 11.2]], 0.13, SEAM);
  pen.text(number, 0, 17.45, 0.92, GOLD, 2.4, 'slab');
  pen.quiet(-1.3, 1.3, 17, 17.9);
  // the handle of the door, and three cocks below the step
  pen.round(2, 2.2, 17.2, 18.2, 0.08, shade(body, 0.6));
  for (const a of [-0.6, 0, 0.6]) pen.disc(a, 10.45, 0.12, '#a5a79f');
  return pen.canvas;
}

// ---------------------------------------------------------------------------
// The top of one half, from the middle to the front

export function top(body: string): HTMLCanvasElement {
  const { broad } = SHEET;
  const pen = new SidePen(MIDDLE, -broad, broad, false, 10);
  const at = (d: number): number => MIDDLE - d;
  pen.fill(0, MIDDLE, -broad, broad, body);
  for (const edge of [-broad, broad]) lay(pen, LIGHTS.top, [at(SHEET.first), at(EVEN)], [0, edge], 0);
  // cloth laid on the hood and on the roof of the cab, in lengths
  pen.round(at(41.4), at(11.9), -4.1, 4.1, 0.7, BROWN);
  pen.round(-2, at(45.6), -6.3, 6.3, 0.9, BROWN);
  for (const d of [18.4, 23.9, 29.6, 35.4]) pen.line([[at(d), -4.1], [at(d), 4.1]], 0.1, shade(BROWN, 0.7));
  // the lid over the sand in front of it
  pen.round(at(11.4), at(8.3), -2.3, 2.3, 0.2, '#5a645d');
  for (const a of [-1.3, 1.3]) pen.fill(at(8.7), at(8.3), a - 0.25, a + 0.25, shade(body, 0.7));
  return pen.canvas;
}

// ---------------------------------------------------------------------------
// The housings of the lamps beside the hood

/** The outer face of such a housing: how far behind the coupler it begins, how long it is, and its lower and upper edge. */
export const BOARD = { first: 6.65, long: 10.55, low: 20.92, high: 22.24 };

/** One of them with the number and a tapering dash of gold; `s` tells the side of the engine. */
export function board(body: string, number: string, s: 1 | -1): HTMLCanvasElement {
  const { first, long, low, high } = BOARD;
  const pen = new SidePen(long, low, high, false, 24);
  const at = (d: number): number => (s > 0 ? first + long - d : d - first);
  pen.fill(0, long, low, high, body);
  const blunt = Array.from({ length: 9 }, (_, i): Point => [10.62 - 0.4 * Math.sin((i * Math.PI) / 8), 21.55 + 0.4 * Math.cos((i * Math.PI) / 8)]);
  pen.poly([...blunt, [16.86, 21.35]].map(([d, h]): Point => [at(d), h]), GOLD);
  pen.round(Math.min(at(8.05), at(9.95)), Math.max(at(8.05), at(9.95)), 21.08, 22.08, 0.12, DARK);
  pen.text(number, at(9), 21.56, 0.86, '#dcdcd2', 1.7, 'slab');
  pen.quiet(0, long, low, high);
  return pen.canvas;
}
