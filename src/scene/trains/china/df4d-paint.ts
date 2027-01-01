import { shade } from '../../drawing/build';
import { FacePen, GASKET, type SidePen } from '../kit';
import { crest, eased, warning } from './gear';
import { HALF, LENGTH, type Look, SHELL, SLOPE, WHITE } from './df4d-shape';
import type { Point } from './shell';

/** What is drawn on the walls and on the slopes of the roof of a DF4D: windows, slats, doors, lettering. */

const X = (x: number): number => HALF + x;
const METAL = '#c2c6c4';
const THIN = 'rgba(36, 38, 42, 0.55)';

/** The class and the number, from the viewer's left to the right, `tall` high round the height y. */
function plate(pen: FacePen | SidePen, { parts: [df, small, end, digits], isNew }: Look, number: number, from: number, to: number, y: number, tall: number): void {
  const size = tall * 1.44;
  const write = (words: string, a: number, b: number, high = y, large = size): void => pen.text(words, from + ((to - from) * (a + b)) / 2, high, large, WHITE, Math.abs(to - from) * (b - a), isNew ? 'latin' : 'hei');
  write('DF', 0, df);
  write('4D', small, end, y - tall * 0.17, size * 0.7);
  const each = (1 - digits) / 4;
  for (const [i, digit] of [...String(number).padStart(4, '0')].entries()) write(digit, digits + i * each, digits + (i + 1) * each);
}

/** Slats that stand upright in an opening with rounded corners; `deep` is how dark it is between them. */
function upright(pen: SidePen, x0: number, x1: number, y0: number, y1: number, coat: string, slats: number, deep: number, r = 0.5): void {
  pen.round(X(x0), X(x1), y0, y1, r, shade(coat, 1.1 + (1 - deep) * 0.45));
  pen.round(X(x0 + 0.24), X(x1 - 0.24), y0 + 0.24, y1 - 0.24, r * 0.7, shade(coat, deep));
  const step = (x1 - x0 - 0.6) / slats;
  for (let i = 0; i < slats; i++) pen.fill(X(x0 + 0.3 + (i + 0.15) * step), X(x0 + 0.3 + (i + 0.8) * step), y0 + 0.3, y1 - 0.3, shade(coat, 1.05));
}

/** Slats that lie across an opening in a frame, with `gap` of each step open. */
function level(pen: SidePen, x0: number, x1: number, y0: number, y1: number, coat: string, slats: number, gap: number): void {
  pen.round(X(x0 - 0.3), X(x1 + 0.3), y0 - 0.3, y1 + 0.3, 0.25, shade(coat, 1.36));
  pen.fill(X(x0), X(x1), y0, y1, shade(coat, 1.18));
  const step = (y1 - y0) / slats;
  for (let i = 0; i < slats; i++) pen.fill(X(x0), X(x1), y0 + i * step, y0 + (i + gap) * step, shade(coat, 0.3));
}

/** A window in its rubber. */
const pane = (pen: SidePen, x0: number, x1: number): void => pen.pane(X(x0 + 0.26), X(x1 - 0.26), 18.56, 21.56, 0.6, GASKET, 0.26);

/** One of the two openings behind a wire mesh, through which the engine draws its air. */
function mesh(pen: SidePen, x0: number, x1: number, coat: string, behind: string): void {
  pen.round(X(x0), X(x1), 13, 16.5, 0.15, shade(coat, 1.18));
  pen.seam(X(x0), X(x1), 13, 16.5, shade(coat, 0.5), 0.1);
  pen.fill(X(x0 + 0.62), X(x1 - 0.62), 13.4, 16.06, behind);
}

/** The outline of a door with a round top, between two places on the sheet. */
function leaf(pen: SidePen, a: number, b: number): void {
  const [x0, x1] = [Math.min(a, b), Math.max(a, b)];
  pen.line([[x0, 11.75], [x0, 21.25], [x0 + 0.22, 21.8], [x0 + 0.75, 22.1], [x1 - 0.75, 22.1], [x1 - 0.22, 21.8], [x1, 21.25], [x1, 11.75], [x0, 11.75]], 0.17, 'rgba(38, 30, 30, 0.72)');
}

/** What is on the wall of a cab: its window, its door, and the number. */
function cabSide(pen: SidePen, p: Look, end: 1 | -1, number: number): void {
  const at = (y: number, d: number): number => HALF + end * SHELL.onSheet(y, d);
  const on = (corners: Point[]): Point[] => corners.map(([d, y]) => [at(y, d), y]);
  const between = (y: number, d0: number, d1: number): [number, number] => [Math.min(at(y, d0), at(y, d1)), Math.max(at(y, d0), at(y, d1))];
  if (p.isFast) {
    // the slanting edge behind the cab, and three lines that run on from it to the front
    const slant = (y: number): number => HALF - 47.15 - ((16.85 - y) * 4.35) / 6.8;
    const nose = HALF + end * (HALF + 1);
    pen.poly([...on([[slant(16.85), 16.85], [slant(10.05), 10.05]]), [nose, 10.05], [nose, 16.85]], p.deep);
    for (const [y0, y1, d] of [[15.7, 16.1, 3.5], [13.8, 14.1, 2.85], [11.8, 12.2, 2.3]]) pen.poly(on([[slant(y0), y0], [d, y0], [d + 0.35, y1], [slant(y1), y1]]), p.light);
  }
  if (p.isNew) {
    pen.glazed(eased(on([[3.75, 17.2], [3.79, 21.15], [3.42, 21.15], [2.41, 17.2]]), 0.14), GASKET, 0.2);
    pen.pane(...between(19, 4.5, 6.95), 17.45, 20.9, 0.6, GASKET, 0.3);
    pen.line([[at(18, 4.55), 18.12], [at(18, 6.9), 18.12]], 0.16, METAL);
  } else {
    pen.glazed(on([[7.72, 17.12], [7.86, 21.42], [3.12, 21.42], [1.86, 17.12]]), METAL, 0.42);
    pen.line(on([[5.5, 21.4], [4.35, 17.2]]), 0.2, METAL);
    pen.line(on([[5.85, 21.4], [5.78, 17.2]]), 0.16, METAL);
  }
  const [d0, d1] = between(20, 8.65, 12.15);
  leaf(pen, d0, d1);
  if (!p.isNew) pen.pane(...between(20, 9.42, 11.42), 18.86, 21.42, 0.55, GASKET, 0.26);
  pen.fill(...between(9, 9.45, 11.4), 8.65, 9.45, '#3a3a3a');
  pen.text(end > 0 ? 'I' : 'II', at(21, 8.1), 21, 0.8, '#b04038', undefined, 'song');
  const [n0, n1] = between(12, p.isFast ? 2.7 : 2, p.isFast ? 7.9 : 7.6);
  plate(pen, p, number, pen.far ? n1 : n0, pen.far ? n0 : n1, p.flank, p.isFast ? 0.9 : 0.94);
  pen.text('救援吊座', at(7.9, 7.4), 7.95, 0.38, WHITE, 1.6, 'hei');
}

/** The windows and slats between the cabs that the DF4D has from the DF4B. */
function engineRoom(pen: SidePen, p: Look): void {
  const { light, deep } = p;
  const bays = pen.far ? [[37.7, 43.8], [25.8, 32], [-9.1, -3], [-19.1, -13]] : [[37.4, 43.7], [25.7, 32], [12.8, 19.2], [2.7, 9.1]];
  for (const [a, b] of bays) {
    pane(pen, a, b);
    upright(pen, a + 0.1, b - 0.1, 12.8, 16.3, deep, 9, 0.5);
  }
  pane(pen, -51.1, -45.1);
  for (const [a, b] of [[-29.2, -23.1], [-36.6, -30.5], [-44.1, -38]]) {
    upright(pen, a, b, 18.3, 21.75, light, 11, 0.72, 0.7);
    pen.seam(X(a), X(b), 11.3, 17.1, shade(deep, 0.38), 0.2);
    const step = (b - a - 0.5) / 15;
    for (let i = 0; i < 15; i++) pen.fill(X(a + 0.25 + (i + 0.1) * step), X(a + 0.25 + (i + 0.5) * step), 11.55, 16.85, shade(deep, 0.55));
  }
}

/** The big field on the sides of the fast one, and the slats in it, of which those over the coolers stand open. */
function field(pen: SidePen, p: Look): void {
  const { deep } = p;
  pen.poly([[44.1, 21.95], [47.15, 16.85], [44, 11.88], [-44, 11.88], [-47.15, 16.85], [-44.1, 21.95]].map(([x, y]): Point => [X(x), y]), deep);
  pen.fill(0, LENGTH, pen.low, 8.42, deep);
  if (pen.far) {
    level(pen, 38.65, 43.3, 18.55, 21.35, deep, 9, 0.8);
    for (const [a, b] of [[38.05, 43.75], [-8.8, -3.05], [-18.85, -12.95]]) level(pen, a, b, 13.1, 15.95, deep, 7, 0.32);
  } else {
    level(pen, 25.1, 31.2, 18.55, 21.35, deep, 9, 0.62);
    level(pen, 25.1, 31.2, 13.1, 15.95, deep, 9, 0.62);
    for (const [a, b] of [[37.8, 44], [13, 19.1], [2.8, 9]]) level(pen, a, b, 13.1, 15.95, deep, 7, 0.32);
  }
  for (const [a, b] of [[-28.75, -23.05], [-36.2, -30.4], [-43.7, -37.85]]) {
    level(pen, a, b, 18.45, 21.6, deep, 7, 0.55);
    level(pen, a, b, 11.65, 17.1, deep, 12, 0.28);
  }
}

/** Where a side may be lifted, what it says there, and the plates of the works. */
function signs(pen: SidePen, p: Look): void {
  const s = pen.far ? -1 : 1;
  pen.text(p.depot, X(5.75 * s), p.isFast ? 11.1 : 11.1, 0.92, p.isFast ? '#a8483c' : WHITE, 3.9, 'song');
  for (const e of [1, -1]) {
    pen.text('架车处', X(e * 41), 7.98, 0.36, WHITE, 1.2, 'hei');
    pen.fill(X(e * 37.5 - 0.09), X(e * 37.5 + 0.09), 7.75, 8.25, WHITE);
    pen.quiet(X(e * 37.5 - 0.4), X(e * 37.5 + 0.4), 7.6, 8.35);
  }
  if (p.isNew) {
    for (const x of [-48.7, 48.7]) {
      pen.fill(X(x - 1), X(x + 1), 7.95, 9.1, '#84504a');
      pen.text('大连机车车辆厂', X(x), 8.75, 0.28, WHITE, 1.7, 'hei');
      pen.text('DF4D', X(x), 8.26, 0.42, WHITE, 1.7, 'hei');
    }
    pen.text('最高速度100km/h', X(-45.2 * s), 7.98, 0.36, WHITE, 3.4, 'hei');
    return;
  }
  const x = X(p.isFast ? 49 * -s : 50 * -s);
  const [rim, ground] = p.isFast ? ['#8a8f93', '#5f6569'] : ['#d8d3c4', '#a5352d'];
  pen.round(x - 1, x + 1, 7.85, 9.4, 0.72, rim);
  pen.round(x - 0.86, x + 0.86, 7.99, 9.26, 0.6, ground);
  pen.text('大连', x, 8.85, 0.46, WHITE, 1.3, 'hei');
  pen.text(p.isFast ? '1999' : '1997', x, 8.36, 0.36, WHITE, 1.2, 'hei');
}

export function side(pen: SidePen, p: Look, number: number): void {
  pen.fill(0, LENGTH, pen.low, pen.high, p.light);
  if (p.isFast) field(pen, p);
  else {
    pen.fill(X(-HALF + 8.4), X(HALF - 8.4), pen.low, 17.35, p.deep);
    // round the cabs the edge comes down to where it is on the front
    const [[, low]] = p.edge;
    for (const e of [1, -1]) {
      const at = (d: number, y: number): Point => [HALF + e * SHELL.onSheet(y, d), y];
      const nose = HALF + e * (HALF + 1);
      pen.poly([at(8.9, pen.low), at(8.9, 17.35), at(8.5, 17.28), at(3.5, low + 0.04), [nose, low], [nose, pen.low]], p.deep);
    }
  }
  pen.modelling(0.1);
  if (!p.isFast) engineRoom(pen, p);
  // the mesh is next to the door, and the door is not quite in the middle
  const s = pen.far ? 1 : -1;
  for (const [a, b] of [[12, 18.1], [4.7, 10.8]]) mesh(pen, s > 0 ? a : -b, s > 0 ? b : -a, p.deep, p.isNew ? shade(p.deep, 0.5) : '#35302f');
  pen.fill(8.4, LENGTH - 8.4, 10.08, 10.16, THIN);
  pen.quiet(8.4, LENGTH - 8.4, 9.9, 10.3);
  const on = (x: number): number => X(s * x);
  leaf(pen, on(-1.7), on(1.8));
  if (!p.isNew) pen.pane(Math.min(on(-0.72), on(1.08)), Math.max(on(-0.72), on(1.08)), 18.98, 21.54, 0.6, GASKET, 0.26);
  pen.fill(on(-0.85), on(1), 8.75, 9.5, '#3a3a3a');
  for (const e of [1, -1] as const) cabSide(pen, p, e, number);
  signs(pen, p);
}

/** The badge as it is on the later engines: cut from pieces, with gaps between them. */
function gaps(pen: FacePen, y: number, r: number, color: string): void {
  for (const s of [1, -1]) {
    const at = (d: number): Point => [s * d * Math.cos(0.8) * r, y + d * Math.sin(0.8) * r];
    pen.line([at(0.8), at(1.2)], 0.09 * r, color);
    pen.line([[s * 0.37 * r, y - 1.13 * r], [s * 0.33 * r, y - 1.44 * r]], 0.05 * r, color);
  }
  pen.line([[-0.3 * r, y - 0.22 * r], [0.3 * r, y - 0.22 * r]], 0.05 * r, color);
}

export function face(pen: FacePen, p: Look, number: number): void {
  const w = SHELL.edge;
  const [from, to, y] = p.plate;
  const foot = p.isFast ? 9.92 : pen.low;
  pen.fill(-w, w, pen.low, pen.high, p.light);
  pen.poly([[-w, foot], ...p.edge.map(([a, y]): Point => [-a, y]), ...[...p.edge].reverse(), [w, foot]], p.deep);
  if (p.isFast) pen.fill(-w, w, pen.low, 8.45, p.deep);
  pen.modelling(0.08);
  for (const s of [1, -1]) {
    // the outer edge of the rubber was measured
    const corners: Point[] = p.isNew ? [[0.62, 17.43], [7.51, 17.43], [7.42, 22.24], [0.52, 22.24]] : [[1.07, 17.47], [7.57, 17.47], [7.52, 22], [0.95, 22]];
    pen.glazed(eased(corners.map(([a, y]): Point => [s * a, y]), p.isNew ? 0.2 : 1), GASKET, 0.36);
    const high = p.isNew || p.isFast ? 12.02 : 11.78;
    warning(pen, s * 6.3, 10.72, high, 0.48, 2.2, WHITE, 1.1);
    pen.quiet(s * 6.3 - 0.32, s * 6.3 + 0.32, 11.05, high - 0.33);
  }
  crest(pen, 0, 14.5, 1.62, p.badge);
  if (p.isNew) gaps(pen, 14.5, 1.62, p.light);
  plate(pen, p, number, from, to, y, 1.2);
  if (p.isNew) pen.text('重联插座', 4.05, 7.85, 0.32, WHITE, 1.4, 'hei');
  if (p.isFast) for (const [t, a, y] of [['重联插座', 4, 7.62], ['电控插座', 6.8, 7.95]] as const) pen.text(t, a, y, 0.32, WHITE, 1.4, 'hei');
}

/** The four slots in either side of a hood. */
export function vent(coat: string): HTMLCanvasElement {
  const pen = new FacePen(1.3, 0, 0.98, 20);
  pen.fill(-1.3, 1.3, 0, 0.98, coat);
  for (let i = 0; i < 4; i++) pen.fill(-1.2, 1.2, 0.05 + i * 0.24, 0.2 + i * 0.24, shade(coat, 0.32));
  return pen.canvas;
}

/** How long the slope of the roof is, from the gutter up to the deck. */
export const RISE = Math.hypot(SLOPE[1][0] - SLOPE[0][0], SLOPE[1][1] - SLOPE[0][1]);

/** The slope of the roof on one side: the ladder up to the deck beside the number, and the windows over the engine room of the fast one. */
export function slope(pen: SidePen, p: Look, number: number): void {
  const long = pen.width / 2;
  const s = pen.far ? 1 : -1;
  const up = (h: number): number => ((h - SLOPE[0][1]) * RISE) / (SLOPE[1][1] - SLOPE[0][1]);
  const at = (x: number): number => long + s * x;
  const span = (a: number, b: number): [number, number] => [Math.min(at(a), at(b)), Math.max(at(a), at(b))];
  const dark = shade(p.roof, 0.32);
  pen.fill(0, pen.width, 0, RISE, p.roof);
  // soot from the exhausts comes down over the edge of the deck
  for (const [h, soot] of [[25.9, 0.05], [26.4, 0.07], [26.8, 0.1]]) pen.fill(0, pen.width, up(h), RISE, `rgba(44, 42, 40, ${soot})`);
  for (const x of [-44.7, -21.9, 10.5, 22, 45.4]) pen.fill(at(x) - 0.05, at(x) + 0.05, 0, RISE, shade(p.roof, 0.72));
  if (p.isFast) {
    for (const x of [48.6, 30.9, -12.75, -31.9, -48]) {
      pen.seam(...span(x - 2.75, x + 2.75), up(23.5), up(26.3), shade(p.roof, 0.72), 0.1);
      pen.pane(...span(x - 2.2, x + 2.2), up(24.05), up(25.75), 0.8, shade(p.roof, 0.6), 0.2);
    }
  }
  const [l0, l1] = span(-6.4, -9.9);
  pen.fill(l0, l1, up(23.3), up(26.5), dark);
  for (let i = 0; i < 9; i++) pen.fill(l0 + 0.25, l1 - 0.25, up(23.45 + i * 0.34), up(23.45 + i * 0.34 + (p.isNew ? 0.13 : 0.2)), shade(p.roof, p.isNew ? 1.1 : 0.85));
  if (p.isNew) return;
  const [n0, n1] = p.isFast ? span(-5, 3.4) : span(-3.4, 4.6);
  pen.text(String(number).padStart(4, '0').split('').join(' '), (n0 + n1) / 2, up(25.1), 3.1, WHITE, 8, 'hei');
}
