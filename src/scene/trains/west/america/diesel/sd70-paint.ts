import { shade } from '../../../../drawing/build';
import type { FacePen, Outline, SidePen } from '../../../kit';
import { BACK, CAB, COOLER, END, FLOOR, FOLD, Flank, GOLD, type Look, NIGHT, RED, SILL, TAIL, brow, facePen, tailPen } from './sd70-shape';

/** The drawings of an SD70ACe: its two sides, which differ, its front and its rear. */

type Pen = FacePen | SidePen;

const FRAME = '#c6cac7';
const PAPER = '#ddd6bd';

/** Upright slats before something dark. */
function slats(pen: Pen, x0: number, x1: number, y0: number, y1: number, pitch: number, lit: string, dark = '#383a39'): void {
  pen.fill(x0, x1, y0, y1, dark);
  const count = Math.round((x1 - x0) / pitch);
  const step = (x1 - x0) / count;
  for (let i = 0; i < count; i++) pen.fill(x0 + (i + 0.3) * step, x0 + (i + 0.62) * step, y0, y1, lit);
  pen.quiet(x0, x1, y0, y1);
}

/** Rows of short slots punched into a sheet. */
function slots(pen: Pen, x0: number, x1: number, y0: number, y1: number, rows: number, color: string): void {
  const step = (y1 - y0) / rows;
  for (let i = 0; i < rows; i++) {
    pen.stripe(x0, x1, y0 + (i + 0.2) * step, y0 + (i + 0.55) * step, shade(color, 0.42));
    pen.stripe(x0, x1, y0 + (i + 0.55) * step, y0 + (i + 0.75) * step, shade(color, 1.18));
  }
}

const slip = (pen: Pen, x: number, y: number, wide: number, tall: number, top?: string): void => {
  pen.stripe(x - wide / 2, x + wide / 2, y - tall / 2, y + tall / 2, PAPER);
  if (top) pen.stripe(x - wide / 2, x + wide / 2, y + tall * 0.2, y + tall / 2, top);
};

/** A number in figures that stand apart, a fixed way from one to the next, but less beside a 1. */
function spaced(pen: SidePen, number: string, x: number, y: number, size: number, color: string): void {
  const wide = (figure: string): number => (figure === '1' ? 1.35 : 2.87);
  const way = pen.far ? -1 : 1;
  let at = x - (way * [...number].reduce((sum, figure) => sum + wide(figure), 0)) / 2;
  for (const figure of number) {
    pen.text(figure, at + (way * wide(figure)) / 2, y, size, color, undefined, 'gill');
    at += way * wide(figure);
  }
}

const LINES = [[22.08, 22.22], [21.58, 21.72], [20.74, 21]];

/** The broad band along the hood of an orange engine, from one end to the other. */
export function band(pen: Pen, x0: number, x1: number): void {
  pen.fill(x0, x1, 20.74, 22.86, GOLD);
  for (const [y0, y1] of LINES) pen.fill(x0, x1, y0, y1, NIGHT);
}

/** The narrow one at its foot, which runs round the nose as well. */
function hem(pen: Pen, x0: number, x1: number): void {
  pen.fill(x0, x1, FLOOR, 12.76, NIGHT);
  pen.fill(x0, x1, 12.17, 12.56, GOLD);
  pen.fill(x0, x1, 11.66, 12.09, GOLD);
}

/** What is painted before anything else is drawn. */
function ground(pen: SidePen, p: Look): void {
  pen.fill(-END, FOLD, SILL, 29.2, p.body);
  if (p.low) {
    pen.fill(-END, BACK, 22.86, 29.2, p.upper);
    band(pen, -END, BACK);
    hem(pen, -END, FOLD);
  } else {
    // the red line is lower along the cab than behind it, and leans back in between
    const line: Outline = [[-END, 25.17], [13.98, 25.17], [11.65, 22.68], [brow(CAB), 22.68]];
    pen.poly([...line, [brow(CAB), 29.2], [-END, 29.2]], p.upper);
    pen.fill(BACK, brow(CAB), 22.68, 29.2, p.cab);
    pen.poly([...line, [brow(CAB), 22.2], [10.46, 22.2], [12.4, 24.7], [-END, 24.7]], RED);
  }
  pen.fill(COOLER.to, COOLER.from, 21, 28.3, p.cooler);
}

/** The edge of the frame. */
function sill(pen: SidePen, p: Look): void {
  pen.fill(-END, FOLD, SILL - 0.1, FLOOR, p.sill);
  if (p.low) {
    for (const x of [-52.1, -39.3, -27.5, -14.4, -1.9, 8.8, 22.7, 34.9, 47.2, 58.6]) pen.fill(x - 1.3, x + 1.3, 10.72, 11.28, GOLD);
    pen.text('SD70ACe', 53.8, 10.95, 0.62, shade(GOLD, 0.8), 3.4, 'latin');
  } else {
    pen.fill(-END, FOLD, FLOOR - 0.2, FLOOR, '#8b8f8c');
    pen.fill(-END, FOLD, SILL - 0.1, SILL + 0.1, '#8b8f8c');
  }
  pen.fill(60.3, FOLD, SILL, FLOOR, '#8b8f8c');
  pen.text('F', 60.85, 11.05, 0.7, '#ece7d8', undefined, 'latin');
}

/** The side of the cab and of the nose. */
function cab(pen: SidePen, p: Look, number: string): void {
  const dark = shade(p.body, 0.72);
  // two fixed windows, and two between them that slide
  pen.fill(44.2, 50.5, 22.45, 26.5, '#5b605f');
  for (const [x0, x1] of [[44.75, 47.2], [47.9, 50.1]]) pen.pane(x0, x1, 22.75, 26.3, 0.15, FRAME, 0.22);
  for (const [x0, x1] of [[41.3, 43.95], [50.65, 53.15]]) {
    pen.fill(x0, x1, 22.34, 26.6, FRAME);
    pen.pane(x0 + 0.42, x1 - 0.42, 22.62, 26.34, 0.1, '#8f9493', 0.1);
  }
  pen.line([[40.9, 21.1], [53.1, 21.1]], 0.14, dark);
  if (p.rim) {
    const y = pen.far ? 19.05 : 18.7;
    for (const [dx, dy] of [[-0.16, 0], [0.16, 0], [0, -0.16], [0, 0.16]]) spaced(pen, number, 47.3 + dx, y + dy, 4.45, p.rim);
    spaced(pen, number, 47.3, y, 4.45, p.digits);
  } else pen.text(number, 47.35, 18.85, 4.1, p.digits, 7.9, 'latin');

  // the box of the batteries behind a hatch
  if (p.low) {
    pen.line([[BACK, 15.8], [50.05, 15.86], [53.3, 11.6]], 0.2, NIGHT);
    pen.line([[42.6, 15.7], [42.6, 11.7]], 0.12, dark);
  } else {
    if (pen.far) pen.seam(40.05, 53.4, 11.68, 16.3, dark, 0.12);
    pen.fill(42.78, 50.73, 11.68, 16.17, shade(p.body, pen.far ? 1.32 : 1.08));
    pen.seam(42.78, 50.73, 11.68, 16.17, dark, 0.14);
    pen.stripe(42.78, 50.73, 15.94, 16.1, shade(p.body, 1.5));
  }
  if (pen.far) slots(pen, p.low ? 45.1 : 45.55, p.low ? 47.5 : 48.17, p.low ? 13 : 12.08, p.low ? 14.8 : 14.72, p.low ? 4 : 10, p.body);
  for (const x of p.low ? [43.6, 49] : [44.1, 49.6]) {
    pen.fill(x - 0.3, x + 0.3, 14.3, 15.4, dark);
    pen.fill(x - 0.16, x + 0.16, 14.5, 15, NIGHT);
  }
  // a notice, the vent of the sand box, and a joint of the nose
  slip(pen, 58.5, 13.6, 1.6, 1.4);
  if (!pen.far) for (let i = 0; i < 4; i++) pen.fill(57.05 + i * 0.52, 57.4 + i * 0.52, 19.02, 19.46, shade(p.body, 0.5));
  slip(pen, 60.6, 20.4, 0.9, 0.42, RED);
}

/** A row of doors with their hinges and catches, before the engine or below the radiators. */
function doors(pen: SidePen, seams: readonly number[], top: number): void {
  // see-through, as they run across more than one colour
  const [line, iron] = ['rgba(46, 38, 30, 0.42)', 'rgba(40, 34, 28, 0.6)'];
  pen.line([[seams[0], top], [seams[seams.length - 1], top]], 0.12, line);
  pen.line([[seams[0], 12.15], [seams[seams.length - 1], 12.15]], 0.12, line);
  seams.forEach((x, i) => {
    pen.line([[x, 12.15], [x, top]], 0.12, line);
    if (i % 2) return;
    for (const y of [12.9, 15.6, 18.2]) pen.stripe(x - 0.22, x - 0.1, y - 0.45, y + 0.45, iron);
    for (const y of [12.75, top - 0.75]) pen.stripe(x + 0.5, x + 0.82, y - 0.36, y + 0.36, iron);
  });
}

/** The hood over the engine, and what is at its foot behind the cab. */
function hood(pen: SidePen, p: Look): void {
  const [line, high] = [shade(p.body, 0.66), shade(p.upper, 0.62)];
  doors(pen, [-19.35, -16.46, -13.55, -10.64, -7.73, -7.02, -4.13, -1.21, 1.71, 4.6, 5.33, 8.22, 11.13, 13.5], 24.4);
  for (const x of [-20.55, 4.45, 14.5]) pen.line([[x, FLOOR], [x, 28.2]], 0.16, line);
  for (const x of [-15.8, -11.6, -5.8, -0.6]) slip(pen, x, p.low ? 23.6 : 23.4, 0.55, 0.7, p.low ? GOLD : RED);
  if (pen.far) {
    // two grilles behind each other, and beside them a third with a louvred door below
    for (const [y0, y1] of [[17.6, 19.6], [12.6, 14.72]]) slats(pen, 23.75, 36.85, y0, y1, 0.32, shade(p.body, 0.62));
    pen.fill(23.2, 37.4, 16.68, 16.9, NIGHT);
    pen.seam(23.2, 37.4, 11.9, 21.4, line, 0.14);
    if (p.low) pen.louvre(20.2, 22.9, 12.1, 20.2, 15, shade(p.body, 0.45), shade(p.body, 1.02));
    else {
      slats(pen, 15.1, 22.4, 17.5, 21.2, 0.4, '#6e6a62');
      pen.fill(15, 22.6, 16.75, 17.4, shade(p.body, 0.55));
      pen.seam(19.7, 22.3, 13.7, 16.3, line, 0.12);
    }
    for (const x of [28.6, 24.7]) slip(pen, x, 15.7, 1.1, 0.75, RED);
  } else {
    pen.seam(32, 35.1, 17.1, 28.2, high, 0.16);
    pen.seam(23.4, 26.4, 24.5, 28.1, high, 0.14);
    pen.stripe(24.34, 25.4, 23.55, 24.1, NIGHT);
    pen.seam(19.3, 22.5, 12.28, 22, line, 0.12);
    // the lower box: louvres, and two steps let into it
    pen.line([[25.2, 16.5], [23.07, 14.5], [23.07, FLOOR]], 0.14, line);
    for (const x of [26.46, 32.18, 37.7]) pen.line([[x, 12.2], [x, 16.4]], 0.12, line);
    for (const x of [28.05, 29.55, 33.6, 35.1]) slots(pen, x, x + 1.05, 14.68, 15.9, 3, p.body);
    for (const [x, y] of [[25.45, 14.65], [24.1, 12.98]]) pen.stripe(x - 0.85, x + 0.85, y - 0.12, y + 0.12, NIGHT);
    for (const x of [29.3, 34.8]) slip(pen, x, 14.2, 1.1, 0.5, GOLD);
  }
}

/** The radiators with their dark screens, the doors below, and the end of the hood behind them. */
function rear(pen: SidePen, p: Look): void {
  const line = shade(p.body, 0.66);
  for (const [x0, x1] of [[-51.7, -36.95], [-36.4, -21.2]]) slats(pen, x0, x1, 21.75, 25.25, 0.42, '#474b4b', '#2f3232');
  for (let x = -51.2; x < -21; x += 2.5) pen.disc(x, 21.45, 0.13, shade(p.cooler, 0.6));
  pen.fill(COOLER.to, COOLER.from, FLOOR, 21.5, p.body);
  if (p.low) hem(pen, COOLER.to, COOLER.from);
  doors(pen, pen.far ? [-41.54, -38.36, -35.15, -34.6, -31.41, -28.21, -25.15, -24.13, -20.9] : [-44.72, -42.29, -38.64, -35.59, -31.8, -28.61, -26.64, -25.53, -20.9], 20.35);
  if (pen.far) slats(pen, -46.71, -42.23, 12.3, 20.4, 0.3, '#5d5a54');
  else {
    // the wheel of the hand brake stands in a niche, which gets deeper towards the front
    pen.poly([[-52.2, 14.3], [-52.2, 19.9], [-51.2, 20.6], [-48.3, 20.6], [-47.3, 19.9], [-47.3, 14.3], [-48.4, 13.2], [-51.2, 13.2]], shade(p.body, 0.86));
    pen.poly([[-48.3, 20.6], [-47.3, 19.9], [-47.3, 14.3], [-48.4, 13.2], [-48.4, 19.4], [-51.6, 19.9], [-51.2, 20.6]], shade(p.body, 0.48));
    pen.stripe(-50.9, -49.1, 14.6, 16, '#4b4842');
  }
  // a grating of deep upright bars, which show one of their sides
  pen.fill(-61.5, -53.1, 12.3, 20.15, '#302e2b');
  for (let x = -60.57; x < -53.5; x += 0.94) {
    pen.fill(x - 0.34, x, 12.3, 20.15, shade(p.body, 0.42));
    pen.fill(x - 0.06, x + 0.08, 12.3, 20.15, shade(p.body, 0.92));
  }
  for (const y of [14.86, 17.49]) pen.fill(-61.5, -53.1, y - 0.1, y + 0.1, shade(p.body, 0.8));
  pen.quiet(-61.4, -53.2, 12.4, 20.05);
  pen.seam(-61.5, -53.1, 12.3, 20.15, line, 0.16);
  // rows of slots, in two doors on the one, right across the red line on the other
  if (p.low) {
    pen.seam(-61.8, -53, 23.35, 27.75, shade(p.upper, 0.62), 0.14);
    pen.line([[-57.25, 23.35], [-57.25, 27.75]], 0.12, shade(p.upper, 0.62));
    for (let i = 0; i < 6; i++) slots(pen, -61.4 + i * 1.43, -60.45 + i * 1.43, 25.5, 27.4, 6, '#5a6267');
  } else {
    for (let i = 0; i < 7; i++) {
      slots(pen, -61.75 + i * 1.19, -60.7 + i * 1.19, 25.35, 27.5, 5, p.upper);
      slots(pen, -61.75 + i * 1.19, -60.7 + i * 1.19, 23.35, 24.6, 3, p.body);
    }
  }
}

/** Both sides, the right one first. */
export function sides(p: Look, number: string): HTMLCanvasElement[] {
  return [false, true].map((isLeft) => {
    const pen = new Flank(isLeft);
    ground(pen, p);
    sill(pen, p);
    cab(pen, p, number);
    hood(pen, p);
    rear(pen, p);
    return pen.canvas;
  });
}

/** The nose with its door, and the windscreens over it. Places are told from the middle, to the viewer's right. */
export function face(p: Look): HTMLCanvasElement {
  const pen = facePen();
  const line = shade(p.body, 0.66);
  pen.fill(-9.8, 9.8, 10.5, 29.2, p.body);
  pen.poly([[-9.8, 21.6], [-5.5, 23.5], [5.5, 23.5], [9.8, 21.6], [9.8, 29.2], [-9.8, 29.2]], p.cab);
  if (p.low) hem(pen, -9.8, 9.8);
  else for (const s of [1, -1]) pen.fill(s * 7.6, s * 9.8, 22.2, 22.68, RED);
  pen.fill(-9.8, 9.8, 10.5, FLOOR, p.sill);
  for (const s of [1, -1]) {
    pen.pane(s > 0 ? 0.78 : -8.74, s > 0 ? 8.74 : -0.78, 24.05, 26.82, 0.5, '#33373a', 0.2);
    pen.disc(s * 7.4, 15.62, 0.55, line);
    pen.disc(s * 7.4, 15.62, 0.47, p.body);
  }
  // the wipers all hang towards the same side
  for (const x of [-6.55, -2.55, 2.26, 6.49]) {
    pen.line([[x, 28], [x + 1.08, 25.35]], 0.16, NIGHT);
    pen.line([[x + 1.05, 26.1], [x + 1.12, 24.5]], 0.11, NIGHT);
  }
  // the door is on the left, and beside it are the covers of the brake valves
  pen.seam(-5.15, -0.75, 11.98, 23.45, line, 0.16);
  for (const y of [21.2, 18.1, 13.4]) pen.fill(-5.45, -5.1, y - 0.5, y + 0.5, shade(p.body, 0.8));
  pen.seam(-8.1, -5.4, 11.8, 13.8, line, 0.12);
  pen.seam(6.3, 7.95, 11.8, 13.8, line, 0.12);
  for (const x of [-6.6, 7.1]) pen.fill(x - 0.24, x + 0.24, 12.5, 13.3, shade(p.body, 0.45));
  slip(pen, -3, 15.7, 1.9, 0.22);
  slip(pen, -3.3, 13.4, 1, 0.42, GOLD);
  if (p.low) pen.round(-0.78, 0.78, 19.6, 22.75, 0.3, NIGHT);
  return pen.canvas;
}

/** The rear end of the hood: a narrow door between two slanting walls, which carry the number. */
export function tail(p: Look, number: string): HTMLCanvasElement {
  const pen = tailPen();
  const line = shade(p.body, 0.66);
  const top = p.low ? 22.86 : 25.17;
  pen.fill(-6, 6, 10.5, 29.2, p.body);
  pen.fill(-6, 6, top, 29.2, p.upper);
  if (p.low) {
    band(pen, -6, 6);
    hem(pen, -6, 6);
  } else pen.fill(-6, 6, 24.7, 25.17, RED);
  for (const s of [1, -1]) {
    // the walls lean away, so that everything on them is drawn too narrow
    pen.text(number, s * 3.72, p.low ? 19.8 : 22.2, 1.5, p.low ? p.digits : RED, 1.8, p.low ? 'latin' : 'gill');
    pen.line([[s * TAIL.half, FLOOR], [s * TAIL.half, 28.2]], 0.1, line);
  }
  pen.seam(-1.7, 1.7, 11.9, 22.2, line, 0.14);
  for (const [y0, y1] of [[17, 21.6], [12.4, 16.4]]) slats(pen, -1.35, 1.35, y0, y1, 0.3, '#4c4a45', '#2f2f2d');
  pen.round(-1.5, 1.5, 23.75, 25.35, 0.5, NIGHT);
  return pen.canvas;
}
