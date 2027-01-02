import * as THREE from 'three';
import type { Livery } from '../../../data/trains';
import { bar, box, facePolygon, rod, shade, skin } from '../../drawing/build';
import { type Paint, paint } from '../../drawing/ink';
import { type BogieStyle, Car, FacePen, GASKET, M, type Shape, SidePen, buildCar, loft, prism, roofAt, slab, slabUp, tapered } from '../kit';
import { HOKUTOSEI, hang } from './signs';

/**
 * DD51 diesel locomotive, measured with cameras fitted to DD51 1137, 1093, 849
 * and 1805: a cab in the middle, a bonnet with an engine in it at either end.
 * Turned half way round it looks the same, so only its right side and its front
 * are put together here, and then used twice.
 */

/** From the middle to the front of the bonnets. Distances `d` are from there backwards. */
const HALF = 55.16;
/** Where the cab begins, and its length. */
const CAB = { from: 42.71, length: 24.9, half: 9 };

/** The bonnets, which run right through under the cab. */
const S51: Shape = { half: 7, bottom: 7.9, gutter: 18, rise: 1.61, flat: 4 };
const S_CAB: Shape = { half: CAB.half, bottom: 7.9, gutter: 22.3, rise: 2.8, flat: 1.85 };

interface Paint51 {
  body: string;
  /** The bonnets above the band, their tops, and the roof of the cab. */
  shoulder: string;
  roof: string;
  band: string;
  /** The lower and upper edges of its lines. */
  lines: [number, number][];
  /** The pipe in front of the cab, the strips along the doors, and the beam at the end. */
  pipe: string;
  strip: string;
  beam: string;
  /** The number, on the front and on the cab. */
  digits: [string, string];
  /** What shows through the wire mesh of the grilles. */
  mesh: string;
  /** The colours of the sleeping-car trains that ran to Sapporo: a star on the cab, clear-view screens, hoods against the smoke. */
  star?: boolean;
}

const ORANGE: Paint51 = {
  body: '#dd5528', shoulder: '#8d99a6', roof: '#8d99a6', band: '#f0eee6', lines: [[15.99, 17.05]],
  pipe: '#c3cad0', strip: '#aab3bb', beam: '#8292a6', digits: ['#2f3133', '#f2f0ea'], mesh: '#6d3a28',
};
const BLUE: Paint51 = {
  body: '#2a5ca6', shoulder: '#2a5ca6', roof: '#4a4c4f', band: '#cf9049', lines: [[16.36, 17.13], [16.08, 16.29]],
  pipe: '#2a5ca6', strip: '#3f70b8', beam: '#5a5a58', digits: ['#e8ebee', '#e8ebee'], mesh: '#49423c', star: true,
};

const WHITE = paint('#f0eee6');
const RAIL = paint('#efede4', 'bare');

type Point = [number, number];
type Spot = [number, number, number];

/** A pipe bent at each of the points that it runs through. */
const pipe = (thick: number, ...points: Spot[]): THREE.BufferGeometry[] => points.slice(1).map((to, i) => bar(points[i], to, thick));

/** The colour of the bonnets at a height. */
const tint = (p: Paint51, y: number): string => {
  if (p.lines.some(([y0, y1]) => y >= y0 && y <= y1)) return p.band;
  return y > 17.05 ? p.shoulder : p.body;
};

/** Slats as wide as the opening, in the colours that the band gives them. */
function slats(pen: SidePen, [x0, x1]: Point, y0: number, y1: number, count: number, p: Paint51, dark: string): void {
  pen.fill(x0, x1, y0, y1, dark);
  const step = (y1 - y0) / count;
  for (let i = 0; i < count; i++) {
    const y = y0 + (i + 0.45) * step;
    pen.fill(x0 + 0.1, x1 - 0.1, y, y + step * 0.5, tint(p, y));
  }
}

/** The sides of both bonnets. */
function bonnets(pen: SidePen, p: Paint51): void {
  const L = pen.width;
  const dark = shade(p.body, 0.42);
  pen.fill(0, L, pen.low, pen.high, p.body);
  if (p.shoulder !== p.body) pen.fill(0, L, 17.05, pen.high, p.shoulder);
  for (const [y0, y1] of p.lines) pen.fill(0, L, y0, y1, p.band);
  pen.modelling(0.1);
  for (const flip of [false, true]) {
    const span = (d0: number, d1: number): Point => (flip ? [d0, d1] : [L - d1, L - d0]);
    const upright = (d: number, wide: number, color: string): void => pen.fill(...span(d - wide / 2, d + wide / 2), pen.low, pen.high, color);
    // the radiators, behind two grilles that reach from the deck to the shoulder
    for (const [d0, d1] of [[2.15, 6.45], [7.05, 11.35]]) {
      pen.fill(...span(d0 - 0.14, d1 + 0.14), 8.95, 17.9, dark);
      pen.louvre(...span(d0, d1), 9.1, 17.75, 26, p.mesh, shade(p.mesh, 1.7));
    }
    upright(11.95, 0.42, p.strip);
    upright(30.5, 0.42, p.strip);
    for (const d of [18.4, 24.5, 37.8]) upright(d, 0.14, dark);
    // rows of slits near the top of each door, and its handle
    for (const [d0, d1] of [[13.3, 14.6], [16, 17.3], [19.3, 20.6], [22, 23.3], [25.3, 26.6], [28, 29.4]]) {
      const [x0, x1] = span(d0, d1);
      for (let i = 0; i < 7; i++) pen.fill(x0, x1, 15.4 + i * 0.29, 15.53 + i * 0.29, dark);
      pen.quiet(x0 - 0.1, x1 + 0.1, 15.3, 17.35);
    }
    for (const [d, y] of [[17.3, 13.4], [20.2, 13], [26.4, 13.4], [35.6, 12.8], [39.4, 13.4]]) {
      const [x0, x1] = span(d, d + 0.62);
      pen.line([[x0, y - 1.05], [x0, y], [x1, y], [x1, y - 1.05]], 0.16, shade(p.body, 0.3));
    }
    slats(pen, span(33, 40.4), 15.2, 17.6, 9, p, '#33312f');
  }
}

/** The front of a bonnet. */
function brow(pen: FacePen, p: Paint51, number: number): void {
  const dark = shade(p.body, 0.45);
  pen.fill(-7.1, 7.1, pen.low, pen.high, p.body);
  if (p.shoulder !== p.body) pen.fill(-7.1, 7.1, 17.05, pen.high, p.shoulder);
  if (p.shoulder !== p.body) pen.fill(-3.2, 3.2, 17, 17.6, p.body);
  // the band widens round the lamps and passes behind the number
  pen.fill(-3.4, 3.4, 17.5, 18.62, p.band);
  for (const s of [-1, 1]) {
    for (const [y0, y1] of p.lines) pen.fill(s * 5, s * 7.1, y0, y1, p.band);
    pen.round(s < 0 ? -5.68 : 2.98, s < 0 ? -2.98 : 5.68, 16, 18.62, 0.4, p.band);
  }
  pen.text(`DD51 ${number}`, 0, 18.07, 1.08, p.digits[0], 5.2);
  // the doors below, with a hatch full of slits in each
  for (const a of [-2.75, 0, 2.75]) pen.line([[a, pen.low], [a, 17.45]], 0.12, dark);
  for (const a of [-2.4, -0.9, 0.9, 2.4]) for (const y of [9.3, 14.9]) pen.fill(a - 0.11, a + 0.11, y, y + 0.7, dark);
  for (const a of [-2, 1.4]) {
    for (let i = 0; i < 7; i++) pen.fill(a, a + 0.6, 9 + i * 0.31, 9.15 + i * 0.31, dark);
    pen.quiet(a - 0.1, a + 0.7, 8.9, 11.1);
  }
}

/** A side of the cab. The door is on the right as one looks at it, whichever side that is. */
function cabSide(pen: SidePen, p: Paint51, number: number): void {
  const W = pen.width;
  const dark = shade(p.body, 0.42);
  const X = (d: number): number => (pen.far ? d - CAB.from : W - (d - CAB.from));
  const span = (d0: number, d1: number): Point => [Math.min(X(d0), X(d1)), Math.max(X(d0), X(d1))];
  pen.fill(0, W, pen.low, pen.high, p.body);
  pen.modelling(0.08);
  for (const [y0, y1] of p.lines) pen.fill(...span(CAB.from, p.star ? 68 : 57.8), y0, y1, p.band);
  // the door, and the step below it that is let into the side
  pen.seam(...span(45.34, 49.58), 11.34, 22.24, dark, 0.2);
  pen.pane(...span(46.15, 48.3), 17.2, 21.4, 0.25, shade(p.body, 0.6), 0.2);
  pen.fill(...span(45.3, 49.5), pen.low, 10.7, '#4a4743');
  pen.fill(...span(45.3, 49.5), 9.2, 9.5, '#a7a298');
  for (let i = 0; i < 11; i++) pen.fill(...span(46.5, 47.6), 11.9 + i * 0.36, 12.06 + i * 0.36, dark);
  // a window that is fixed and one that slides
  pen.pane(...span(52.6, 57.57), 18.1, 22.2, 0.4, SILVER, 0.22);
  pen.pane(...span(58.6, 65.34), 18.2, 22.2, 0.25, SILVER, 0.25);
  pen.fill(...span(61.8, 62.1), 18.2, 22.2, SILVER);
  pen.text(`DD51 ${number}`, X(61.5), 16.62, 1.12, p.digits[1], 5.5);
  for (const [d0, d1] of [[54, 56], [57, 59]]) {
    const [x0, x1] = span(d0, d1);
    for (let i = 0; i < 10; i++) pen.fill(x0, x1, 12 + i * 0.28, 12.14 + i * 0.28, dark);
    pen.quiet(x0 - 0.1, x1 + 0.1, 11.9, 14.9);
  }
  if (!p.star) return;
  // a star with a long upright ray, crossed by the trails of two others
  const at = (points: Point[]): Point[] => points.map(([d, y]) => [X(d), y]);
  pen.poly(at([[63.6, 15.85], [63.32, 14], [62.2, 13.5], [63.32, 13], [63.6, 11.2], [63.88, 13], [65, 13.5], [63.88, 14]]), '#eef1f4');
  pen.poly(at([[64.3, 15.1], [64, 15.1], [60, 10.7], [60.6, 10.7]]), p.band);
  pen.poly(at([[62.75, 15.4], [62.95, 15.4], [64.7, 11.5], [64.45, 11.5]]), p.band);
  pen.quiet(...span(59.9, 65.2), 10.7, 15.9);
}

const SILVER = '#ccd1d3';

/** The front wall of the cab, of which the bonnet hides the lower part and the pipe the middle. */
function cabFront(pen: FacePen, p: Paint51): void {
  const dark = shade(p.body, 0.42);
  pen.fill(-9.1, 9.1, pen.low, pen.high, p.body);
  for (const [y0, y1] of p.lines) pen.fill(-9.1, 9.1, y0, y1, p.band);
  for (const s of [-1, 1]) {
    pen.pane(s < 0 ? -7.9 : 1.8, s < 0 ? -1.8 : 7.9, 19.64, 22.88, 0.5, p.star ? GASKET : '#aeb4b8', 0.22);
    if (p.star) {
      pen.disc(s * 6.02, 21.38, 1.34, '#dfe3e2');
      pen.disc(s * 6.02, 21.38, 1.12, '#75827f');
      pen.fill(s * 6.02 - 0.08, s * 6.02 + 0.08, 20.3, 22.5, '#dfe3e2');
      pen.disc(s * 6.02, 21.38, 0.27, '#3a4040');
    } else {
      pen.line([[s * 4.1, 23.1], [s * 4.9, 20.6]], 0.16, '#2f3436');
    }
    pen.seam(s < 0 ? -8.7 : 7.25, s < 0 ? -7.25 : 8.7, 17.95, 19.05, dark, 0.14);
  }
}

/** A headlamp in a square frame, whose sides slope inwards to the glass. */
function lampFrame(): HTMLCanvasElement {
  const pen = new FacePen(1.05, 0, 2.06, 40);
  pen.fill(-1.05, 1.05, 0, 2.06, '#eceeed');
  const [o, i, y] = [0.9, 0.5, 1.03];
  const sides: [Point[], string][] = [
    [[[-o, y - o], [o, y - o], [i, y - i], [-i, y - i]], '#d3d7d6'],
    [[[-o, y + o], [o, y + o], [i, y + i], [-i, y + i]], '#7f8686'],
    [[[-o, y - o], [-o, y + o], [-i, y + i], [-i, y - i]], '#a9afae'],
    [[[o, y - o], [o, y + o], [i, y + i], [i, y - i]], '#a9afae'],
  ];
  for (const [points, color] of sides) pen.poly(points, color);
  pen.fill(-i, i, y - i, y + i, '#c3c8c7');
  return pen.canvas;
}

/** The fan that draws the air through the radiators, seen through its guard. */
function fan(): HTMLCanvasElement {
  const pen = new FacePen(1, -1, 1, 160);
  pen.fill(-1, 1, -1, 1, '#4b4c4d');
  for (let r = 0.94; r > 0.4; r -= 0.085) {
    pen.disc(0, 0, r, '#77797a');
    pen.disc(0, 0, r - 0.03, '#45474a');
  }
  pen.disc(0, 0, 0.36, '#9a9fa1');
  pen.disc(0, 0, 0.3, '#7d8284');
  return pen.canvas;
}

/** The end of the frame: lamps, sockets and cocks round the hole for the coupler. */
function beam(p: Paint51): HTMLCanvasElement {
  const pen = new FacePen(8.42, 3.88, 7.83, 28);
  pen.fill(-8.5, 8.5, pen.low, pen.high, p.beam);
  pen.fill(-2, 2, 4.5, 7, '#3f3c38');
  for (const s of [-1, 1]) {
    pen.fill(s * 8.42, s * 8.2, pen.low, pen.high, '#eceae2');
    pen.disc(s * 3.95, 6.8, 0.74, '#a3a8a7');
    pen.disc(s * 3.95, 6.8, 0.5, '#7e8382');
    pen.fill(s * 3.95 - 0.26, s * 3.95 + 0.26, 5.6, 6.1, '#969b9a');
    for (const [a, y] of [[5.2, 5.1], [3.5, 5]]) pen.disc(s * a, y, 0.24, '#d9d3bd');
  }
  return pen.canvas;
}

/** What the roof of the cab is like from side to side, as (z, y), and how far from the middle of the engine it ends. */
const ROOF: Point[] = (() => {
  const near: Point[] = [[9.42, 22.42], [8.9, 22.62], [8.55, 22.86], [8.1, 23.44], [7.54, 24], [6.98, 24.28], [5.86, 24.52], [4.74, 24.74], [3.06, 25.02], [1.71, 25.23]];
  return [...near, [0, 25.35], ...near.map(([z, y]): Point => [-z, y]).reverse()];
})();

function reach(z: number): number {
  const along: Point[] = [[0, 41.65], [5, 41.7], [7, 41.9], [8.4, 42.6], [9.42, 43.7]];
  const a = Math.min(Math.abs(z), 9.42);
  const i = Math.max(along.findIndex(([at]) => at >= a), 1);
  const [[a0, d0], [a1, d1]] = [along[i - 1], along[i]];
  return HALF - (d0 + ((d1 - d0) * (a - a0)) / (a1 - a0));
}

/** A roof of sheet metal that ends at `to(z)` on either side of the middle, so that it can stand out over the walls. */
function canopy(section: Point[], thick: number, to: (z: number) => number): THREE.BufferGeometry {
  const under = section.map(([z, y], i): Point => (i && i < section.length - 1 ? [z * 0.985, y - thick] : [z, y]));
  const row = (line: Point[], s: 1 | -1): Spot[] => line.map(([z, y]) => [s * to(z), y, z]);
  return loft([row(under, -1), row(section, -1), row(section, 1), row(under, 1), row(under, -1)]);
}

/** A plough with a ridge down the middle: each half leans back from it. */
function plough(x: number): THREE.BufferGeometry[] {
  return [-1, 1].map((s) => {
    const outline: Point[] = [[0, 0.3], [6.2, 0.3], [7.6, 0.9], [9.2, 2.5], [9.2, 3.75], [0, 3.75]];
    const g = facePolygon(s > 0 ? outline : outline.map(([a, y]): Point => [-a, y]).reverse(), x);
    const at = g.attributes.position;
    for (let i = 0; i < at.count; i++) at.setX(i, x - Math.abs(at.getZ(i)) * 0.24);
    g.computeVertexNormals();
    return g;
  });
}

/** A row of lockers along the foot of the right side, between two distances from the front, with wire mesh in their doors. */
function lockers(half: Car, p: Paint51, d0: number, d1: number, top: number, doors: Point[]): void {
  const pen = new SidePen(d1 - d0, 7.9, top, false, 18);
  const frame = shade(p.body, 1.08);
  pen.fill(0, pen.width, pen.low, pen.high, p.body);
  for (const [a, b] of doors) {
    const [x0, x1] = [d1 - b, d1 - a];
    pen.fill(x0, x1, 8.2, top - 0.3, frame);
    pen.fill(x0 + 0.22, x1 - 0.22, 8.42, top - 0.5, p.star ? '#76808c' : '#8d4a33');
    pen.seam(x0, x1, 8.2, top - 0.3, shade(p.body, 0.42), 0.12);
  }
  const [x, long, tall] = [HALF - (d0 + d1) / 2, d1 - d0, top - 7.9];
  half.paste(pen.canvas, new THREE.PlaneGeometry(long, tall).translate(x, 7.9 + tall / 2, 9.66));
  half.add(paint(p.body), box(long, tall, 2.7, x, 7.9 + tall / 2, 8.3));
  half.add(paint(p.star ? '#5b5c5c' : '#7c5a4c'), box(long + 0.2, 0.18, 2.84, x, top + 0.05, 8.3));
}

/** The right side of the engine and its front half, without what is turned on the lathe for both ends at once. */
function rightAndFront(p: Paint51): Car {
  const half = new Car();
  const X = (d: number): number => HALF - d;
  const body = paint(p.body);
  const roof = paint(p.roof);

  // the radiators stand a little proud of the bonnet, with square corners
  const corner: Point[] = [[7.12, 17.92], [7.12, 18.98], [6.6, 19.16], [5.8, 19.42], [3.83, 19.6]];
  half.add(paint(p.shoulder), prism([...corner, [0, 19.66], ...corner.map(([z, y]): Point => [-z, y]).reverse()], X(11.95), X(1.75)));
  const lid = (wide: number, rise: number): Point[] => Array.from({ length: 13 }, (_, i): Point => [wide * Math.cos((Math.PI * i) / 12), 0]).map(([z]) => [z, roofAt(S51, z) + rise]);
  if (p.star) half.add(roof, skin(lid(6.5, 0.12), X(11.95), X(1.75)), skin(lid(5.4, 0.07), X(CAB.from), X(11.95)));
  half.add(M.dark, rod(4.45, 0.4, 'y', X(6.8), 19.62, 0, 40));
  half.paste(fan(), new THREE.CircleGeometry(4.3, 40).rotateX(-Math.PI / 2).translate(X(6.8), 19.85, 0));
  half.add(roof, box(1.7, 0.8, 2, X(13.2), 19.9, 0), rod(0.6, 1.5, 'y', X(13.2), 20.6, 0, 14, 0.42));
  half.add(roof, box(9, 0.22, 7.4, X(20.5), 19.72, 0), box(9, 0.22, 7.4, X(31), 19.72, 0));
  for (const d of [2.6, 12.6, 26, 37]) for (const z of [-5.7, 5.7]) half.add(M.steel, box(0.12, 0.6, 0.42, X(d), 19.5, z));

  // what the engine breathes out goes up a pipe in front of the cab
  const round = (tip: number, wide: number): Point[] => {
    const bend = Array.from({ length: 9 }, (_, i): Point => {
      const a = (Math.PI / 2) * (1 - i / 4);
      return [X(tip) - 1.3 + 1.3 * Math.cos(a), wide * Math.sin(a)];
    });
    return [[X(43.2), wide], ...bend, [X(43.2), -wide]];
  };
  half.add(paint(p.pipe), tapered(round(39.2, p.star ? 1.45 : 1.62), round(39.8, 1.45), 19.3, p.star ? 25.05 : 25.35));
  if (p.star) {
    half.add(roof, box(6.4, 0.3, 5.4, X(43.3), 24.98, 0), prism([[1.85, 24.9], [1.85, 25.5], [1.1, 26.3], [-1.1, 26.3], [-1.85, 25.5], [-1.85, 24.9]], X(46.8), X(41)));
    half.add(M.grille, box(0.1, 0.7, 1.9, X(40.95), 25.65, 0));
  } else {
    half.add(M.grille, box(1.7, 0.08, 1.9, X(41.3), 25.38, 0));
  }
  half.add(roof, rod(0.52, 1.6, 'x', X(42.7), 25.6, -2.6, 14), box(1, 0.6, 0.4, X(42.8), 25.1, -2.6));

  // white rails along the shoulders, round the cab and beside its door
  const rail = (d0: number, d1: number, y: number, z: number): THREE.BufferGeometry => bar([X(d0), y, z], [X(d1), y, z], 0.27);
  half.add(RAIL, rail(2.2, 11.8, 18.62, 7.4), rail(12.6, 30.2, 18.4, 7.25), rail(30.9, 39.9, 18.4, 7.25));
  half.add(RAIL, rail(52.4, 67.1, 17.55, 9.4), ...pipe(0.27, [X(45.1), 17.7, 9.4], [X(42), 17.7, 9.2], [X(42), 17.7, 7.1]));
  for (const d of [45.2, 49.75]) half.add(RAIL, bar([X(d), 11.3, 9.45], [X(d), 19.8, 9.45], 0.27));
  for (const d of [44.46, 49.85]) half.add(RAIL, ...pipe(0.26, [X(d), 7.85, 9.75], [X(d), 8, 10], [X(d), 10, 10], [X(d), 10.2, 9.75]));
  half.add(RAIL, ...pipe(0.32, [X(2.5), 7.9, 9.2], [X(3.4), 9.3, 9.2], [X(3.4), 14.3, 9.2], [X(3.8), 14.65, 9.2], [X(5), 14.65, 9.2], [X(5.4), 14.3, 9.2], [X(5.4), 9.3, 9.2], [X(4.5), 7.9, 9.2]));

  const even = (from: number, to: number, count: number): Point[] => Array.from({ length: count }, (_, i): Point => [from + ((to - from) * i) / count, from + ((to - from) * (i + 1)) / count]);
  lockers(half, p, 18.5, 43.8, 10.87, even(18.6, 41.5, 6));
  lockers(half, p, 49.5, 67.2, 10.67, [[50.2, 55.6], [55.6, 61.2], [61.2, 66.8]]);
  lockers(half, p, 67.2, 91.8, 10.87, even(67.4, 90, 6));
  half.add(M.grille, box(0.1, 2.2, 2.1, X(18.42), 9.4, 8.3));

  // under the deck: tanks in straps, and the boxes with the sand, each below the pipe that fills it
  for (const [a, b] of [[35.3, 30.1], [63.2, 59.1]]) half.add(M.dark, slabUp([[X(b), 2.1], [X(a), 5.6], [X(a + 10.5), 5.6], [X(a + 10.5), 2.1]].reverse() as Point[], 0.9, 7.5), ...[2, 8.5].map((d) => box(0.7, 1.8, 1.8, X(a + d), 6.4, 7.5)));
  for (const d of [5, 10.2, 19.5, 24.7]) {
    half.add(M.dark, box(2.1, 2, 1.1, X(d), 3.5, 8), box(2.1, 2, 1.1, X(2 * HALF - d), 3.5, 8));
    half.add(M.bogie, box(2.5, 0.2, 1.5, X(d), 4.6, 8), box(2.5, 0.2, 1.5, X(2 * HALF - d), 4.6, 8));
    half.add(M.bogie, rod(0.4, 2.7, 'y', X(d), 5.9, 8, 10), rod(0.4, 2.7, 'y', X(2 * HALF - d), 5.9, 8, 10));
  }

  // the front: beam, coupler, hoses, plough, steps and the bars that shunters hold on to
  const tip = HALF + 2.05;
  half.add(paint(p.beam), box(1.6, 3.9, 16.5, tip - 0.85, 5.86, 0));
  half.paste(beam(p), facePolygon([[-7.7, 3.88], [7.7, 3.88], [8.42, 4.6], [8.42, 7.83], [-8.42, 7.83], [-8.42, 4.6]], tip));
  half.add(M.bogie, box(2.8, 1.7, 1.5, tip + 1.2, 5.87, 0), box(1.3, 2.3, 2.3, tip + 2.1, 5.87, 0));
  half.add(M.dark, ...plough(tip + 0.9));
  for (const s of [-1, 1]) {
    half.add(M.black, ...pipe(0.36, [tip + 0.1, 5.1, s * 5.2], [tip + 0.9, 4, s * 5.4], [tip + 1.2, 2.6, s * 6.2]));
    half.add(M.black, ...pipe(0.36, [tip + 0.1, 5, s * 3.5], [tip + 0.9, 3.6, s * 3.4], [tip + 1.2, 2.3, s * 4.4]));
    half.add(M.light, rod(0.72, 0.5, 'x', tip + 0.2, 6.72, s * 6.56, 20));
    for (const y of [6.06, 4.2, 2.3]) half.add(WHITE, box(2.9, 0.26, 1.2, HALF + 0.55, y, s * 8.5));
    for (const x of [-0.8, 1.9]) half.add(RAIL, bar([HALF + x, 2.3, s * 9.05], [HALF + x, 7.2, s * 9.05], 0.2));
    const at = tip + 0.55;
    half.add(RAIL, ...pipe(0.3, [tip, 5.6, s * 8.2], [at, 5.76, s * 9], [at, 8.17, s * 9], [at, 14.2, s * 6.5], [at, 14.6, s * 6.1], [at, 14.6, s * 2.75], [at, 14.1, s * 2.36], [at, 10.25, s * 2.36], [at, 9.33, s * 2.57], [at, 7.14, s * 2.57], [tip, 7.1, s * 2.57]));
    half.add(RAIL, ...pipe(0.3, [at, 14.6, s * 5.6], [at, 7.14, s * 5.62], [tip, 7.1, s * 5.62]));
    half.add(body, box(0.2, 0.95, 3.3, at, 11.7, s * 4), box(0.2, 0.36, 4.4, at, 9.9, s * 4.2));
  }
  const frame = lampFrame();
  for (const z of [-4.34, 4.34]) {
    half.add(M.light, box(1.2, 2.06, 2.1, HALF - 0.52, 17.33, z));
    half.paste(frame, new THREE.PlaneGeometry(2.1, 2.06).rotateY(Math.PI / 2).translate(HALF + 0.1, 17.33, z));
  }
  return half;
}

/** The deck that everything stands on, with a white edge, narrower where the steps are. */
const deck = (inset: number): Point[] => {
  const [x, end, wide] = [HALF - 0.6 - inset, HALF + 2 - inset, 9.7 - inset];
  return [[end, 8.3], [end, -8.3], [x + 0.3, -8.3], [x, -wide], [-x, -wide], [-x - 0.3, -8.3], [-end, -8.3], [-end, 8.3], [-x - 0.3, 8.3], [-x, wide], [x, wide], [x + 0.3, 8.3]];
};

/** `engine` leads and carries the board of its train, if that has a name; `second` helps it. */
export function dd51(kind: string, livery: Livery): Car {
  const p = livery.id === 'hokutosei' ? BLUE : ORANGE;
  const number = kind === 'second' ? 1093 : (livery.number ?? 0);
  const roof: Paint = paint(p.roof);
  const cab = buildCar({
    length: CAB.length,
    shape: S_CAB,
    bothEnds: true,
    cab: true,
    roof,
    side: (pen) => cabSide(pen, p, number),
    face: (pen) => cabFront(pen, p),
    front: { bow: 1.3, flat: 10, soft: true },
    end: () => undefined,
  });
  return buildCar({
    length: HALF * 2,
    shape: S51,
    bothEnds: true,
    cab: true,
    roof: paint(p.shoulder),
    side: (pen) => bonnets(pen, p),
    face: (pen) => brow(pen, p, number),
    front: { bow: 2.4, flat: 3.4, brow: 18.5, over: 0.9, soft: true },
    end: () => undefined,
    fit: (kit) => {
      const same = new THREE.Matrix4();
      const turned = new THREE.Matrix4().makeRotationY(Math.PI);
      const half = rightAndFront(p);
      kit.include(cab, same).include(half, same).include(half, turned);
      kit.add(roof, canopy(ROOF, 0.34, reach));
      if (p.star) {
        // a second skin above the first, against the sun, and a ventilator on top of it
        kit.add(roof, canopy(ROOF.filter(([z]) => Math.abs(z) < 7).map(([z, y]): Point => [z * 0.95, y + 0.35]), 0.2, () => 9.4), box(4.6, 0.6, 3.2, 0, 25.8, 0));
      } else {
        kit.add(roof, box(4.6, 0.7, 3.2, 0, 25.5, 0));
      }
      kit.add(WHITE, slab(deck(0), 7.15, 7.84));
      kit.add(M.dark, slab(deck(0.25), 7.8, 7.93), box(100, 2.4, 9, 0, 6.2, 0));
      for (const s of [-1, 1]) {
        const end = s > 0 ? '' : 'rear-';
        for (const z of [-1, 1]) {
          kit.lamp(`${end}head`, 0.58, s * (HALF + 0.2), 17.34, z * 4.34);
          kit.lamp(`${end}tail`, 0.52, s * (HALF + 2.4), 6.72, z * 6.56);
        }
      }
      if (p.star && kind === 'engine') hang(kit, HOKUTOSEI, HALF + 2.75, 12.17, 2.2);
    },
  });
}

/** Two trucks with a motor each, and one in the middle that only carries. */
export const TRUCKS51: BogieStyle[] = [
  { base: 14.67, wheel: 2.87, frame: 'cast' },
  { base: 14.67, wheel: 2.87, frame: 'cast' },
  { base: 10.67, wheel: 2.87, frame: 'cast' },
];

/** Where its two engines breathe out: through the hoods on the roof, or out of the pipes themselves. */
export const stacks51 = (hooded: boolean): Spot[] => {
  const [x, y] = hooded ? [HALF - 43, 26.4] : [HALF - 41.2, 25.5];
  return [[x, y, 0], [-x, y, 0]];
};
