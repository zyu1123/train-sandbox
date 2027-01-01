import type { Lit } from '../../../../data/trains/kinds';
import { bar, box, facePolygon, rod, shade } from '../../../drawing/build';
import { paint } from '../../../drawing/ink';
import { type Point, type Side, type Spot, drawn, pipe, turned } from '../../china/engines';
import { atEnd, onFace, onSide, papered } from '../../china/modern';
import { Car, FacePen, M, SidePen, bothSides, loft, mirrored } from '../../kit';
import { tailLamp } from './teak';
import { EDGE, LINING, TEAK, gilded, lined } from './teak-sides';

/**
 * The car behind the engine that measures what it does, and draws that on a strip of paper. It was built in 1906, of
 * teak, with a second roof along the middle of the first one, and is read off photographs of it as it is kept at York.
 * Distances along it are from its rear end; the engine is at the other one, where the two small lookouts are.
 */

const SIDES = [1, -1] as const;
const LONG = 98.1;
const END = LONG / 2;
/** The foot of its walls, the moulding along the middle of them, and the edge of the roof. */
const [FOOT, WAIST, EAVES] = [8.05, 12.25, 21.55];
/** Half its width at a height. */
const WALL: Point[] = [[7.9, FOOT], [8.16, 9.6], [8.36, 11], [8.44, WAIST], [8.46, 14.1], [8.42, EAVES]];

const WOOD = shade(TEAK, 0.88);
const RED = shade('#b05a2e', 0.92); // the wood of the ends
const MOULD = shade(TEAK, 0.5);
const SOLE = paint('#8a5a4c');

/** Glass from the waist up, and the doors, the first of which has two leaves. */
const WINDOWS: Point[] = [[2, 5.5], [6.9, 12.3], [13.8, 18.9], [21.05, 26.6], [32.2, 35.3], [38.6, 41.9], [44.3, 53.4], [65.2, 67.7], [68.9, 71.4], [72.9, 77.9], [83.7, 88.4], [90, 92.7]];
const DOORS: Point[] = [[64.7, 72], [1.7, 6.1], [89.3, 93.4]];
/** What stands out from the walls so that somebody inside can look along the train: from where to where, and how far at a height. */
const BAY = { from: 38.07, to: 55.85, out: [[8.42, 9.2], [9.09, 10.9], [9.63, 12.2], [9.82, 13.5], [9.84, 15.5], [9.74, 19.1], [9.46, 20.2], [9, 20.95], [8.38, 21.3]] as Point[] };
const LOOKOUT = { from: 93.9, to: 97.7, out: [[8.34, 10.9], [9.25, 12], [10.06, 14.9], [10.3, 18.4], [9.65, 18.9], [8.38, 19.6]] as Point[] };
/** Boards to step on. */
const STEPS: Point[] = [[0.2, 7.4], [62.5, 74], [88, 97.9]];

function drawSide(pen: SidePen): void {
  pen.fill(0, LONG, FOOT, EAVES, WOOD);
  for (let i = 0; i < 50; i++) {
    const [x, y] = [(i * 37.7) % (LONG - 14), FOOT + ((i * 2.93) % 12.6)];
    pen.fill(x, x + 6 + (i % 7), y, y + 0.08, shade(WOOD, i % 2 ? 0.9 : 1.1));
  }
  pen.fill(0, LONG, WAIST + 1.6, WAIST + 1.95, MOULD); // the rail under the windows
  pen.fill(0, LONG, 19.55, 19.7, MOULD);
  pen.fill(0, LONG, 21.2, EAVES, MOULD);
  pen.quiet(0, LONG, FOOT, EAVES);
  // the panels under the windows end at the doors and at the bays
  const posts = [0, ...DOORS.flat(), BAY.from, BAY.to, LOOKOUT.from, LONG].sort((a, b) => a - b);
  posts.slice(1).forEach((to, i) => {
    const [x0, x1, y0, y1] = [posts[i] + 0.25, to - 0.25, WAIST, WAIST + 1.55];
    if (x1 - x0 > 1) lined(pen, [[x0, y0], [x0, y1], [x1, y1], [x1, y0], [x0, y0], [x0, y0 + 0.1]]);
  });
  for (const [x0, x1] of DOORS) {
    pen.seam(x0, x1, FOOT, 21.1, EDGE, 0.16);
    pen.louvre(x0 + 0.5, x1 - 0.5, 19.9, 20.9, 4, MOULD, shade(WOOD, 1.1));
    pen.disc(pen.far ? x0 + 0.4 : x1 - 0.4, 13, 0.26, LINING); // handles are on the right for those who want to get in
  }
  pen.fill(68.24, 68.38, FOOT, 21.1, EDGE);
  for (const [x0, x1] of WINDOWS) pen.pane(x0 + 0.25, x1 - 0.25, 14.45, 18.95, 0.35, MOULD, 0.32);
  // bars in front of the panes of the wide door
  for (const x of [65.9, 66.45, 67, 69.6, 70.15, 70.7]) pen.fill(x - 0.06, x + 0.06, 14.45, 18.95, MOULD);
  // what it is, forwards on either side
  const words: [string, number][] = pen.far ? [['DYNAMOMETER', 26.5], ['CAR', 11.4]] : [['DYNAMOMETER', 16.7], ['CAR', 33.9]];
  for (const [text, x] of words) gilded(pen, text, x, WAIST + 0.78, 1.5, 1.45);
  pen.quiet(0, LONG, WAIST + 0.2, WAIST + 1.4);
}

const REACH = 8.8;
/** How high the lower roof is, `a` from its middle. */
const arch = (a: number): number => EAVES + 2.3 * (1 - (a / REACH) ** 2);
const ACROSS = Array.from({ length: 13 }, (_, i) => REACH * (1 - i / 6));
/** The roof on top of the roof: half its width between the windows, their foot, and its eaves. */
const [LIGHT, LIGHT_FOOT, LIGHT_TOP] = [3.55, 22.8, 25.75];
const PANES: Point[] = [[10.2, 14.9], [16, 20.6], [22.3, 26.9], [38.1, 42.5], [44, 48.5], [55.8, 60.4], [66.6, 70.9], [72.6, 77], [78.5, 82.5], [90.6, 94.2]];
const VENTILATORS = [6.95, 19.1, 41, 59, 76.7, 91.7];

function roof(kit: Car): void {
  const slate = paint('#75665d');
  const under = (a: number): number => arch(a) - 0.34;
  kit.add(slate, drawn([...ACROSS.map((a): Point => [a, arch(a)]), ...ACROSS.map((a): Point => [-a, under(a)])], -END - 0.35, END + 0.35));
  const lid = [3.92, 2.6, 1.3, 0, -1.3, -2.6, -3.92].map((a): Point => [a, 26.12 - 0.02 * a * a]);
  kit.add(slate, drawn([...lid, [-3.92, LIGHT_TOP - 0.05], [3.92, LIGHT_TOP - 0.05]], -END - 0.1, END + 0.1));
  // both sides of it have the same windows, so one drawing does for them
  const panes = new SidePen(LONG, LIGHT_FOOT, LIGHT_TOP, false, 11);
  panes.fill(0, LONG, LIGHT_FOOT, LIGHT_TOP, shade(WOOD, 0.86));
  for (const [x0, x1] of PANES) panes.pane(x0, x1, 24.25, 25.4, 0.1, MOULD, 0.16);
  const face = new FacePen(LIGHT, LIGHT_FOOT, LIGHT_TOP, 14);
  face.fill(-LIGHT, LIGHT, LIGHT_FOOT, LIGHT_TOP, shade(RED, 0.9));
  for (const side of SIDES) face.seam(side * 0.25, side * 3.2, 24, 25.5, MOULD, 0.14);
  const back = END - 0.3;
  for (const side of SIDES) {
    kit.paste(panes.canvas, papered(loft([[-side * back, LIGHT_TOP, side * LIGHT], [-side * back, LIGHT_FOOT, side * LIGHT]].map(([x, y, z]): Spot[] => [[x, y, z], [-x, y, z]])), onSide(LONG, LIGHT_FOOT, LIGHT_TOP, 1)));
    kit.paste(face.canvas, papered(atEnd(side, loft([LIGHT_TOP, LIGHT_FOOT].map((y): Spot[] => [[back, y, LIGHT], [back, y, -LIGHT]]))), onFace(LIGHT, LIGHT_FOOT, LIGHT_TOP, side)));
    for (const d of VENTILATORS) {
      const [x, z] = [d - END, side * 5.6];
      kit.add(M.dark, rod(0.4, 1.3, 'y', x, 23.35, z, 6), turned([[0, x + 1.5], [0.68, x], [0, x - 1.5]], 24.3, z, 7));
    }
  }
}

/** Half the breadth of an end, and the heights between which it is drawn. */
const FACE = [8.46, FOOT, 23.6] as const;
/** The way through: a frame of iron, the opening in it, and the folds behind it. */
const GATE = mirrored([[3.1, 7.75], [3.6, 8.3], [3.6, 17.9], [3.95, 18.3], [3.95, 19.7], [3.6, 21.2], [2.8, 22.3], [1.6, 22.95], [0, 23.1]]);
const HOLE = mirrored([[2.75, 8.7], [2.75, 19.6], [2.5, 20.6], [1.9, 21.35], [1, 21.7], [0, 21.8]]);
const FOLDS = mirrored([[2.95, 8.1], [2.95, 20.2], [2.3, 21.6], [1.2, 22.2], [0, 22.3]]);

function face(): HTMLCanvasElement {
  const [half, low, high] = FACE;
  const pen = new FacePen(half, low, high, 15);
  pen.fill(-half, half, low, high, RED);
  for (const side of SIDES) {
    for (const [a0, a1, y0, y1] of [[2.5, 6.9, 12.3, 13.7], [2.5, 7.9, 8.5, 11.95], [7.05, 8.05, 14, 19.4], [2.5, 7.9, 19.8, 21.2]]) pen.seam(side * a0, side * a1, y0, y1, MOULD, 0.16);
    // a window behind a grille of wire
    pen.pane(side > 0 ? 3 : -6.35, side > 0 ? 6.35 : -3, 14.3, 19, 0.2, MOULD, 0.34);
    for (let i = 1; i < 12; i++) {
      pen.line([[side * 3, 14.3 + i * 0.39], [side * 6.35, 14.3 + i * 0.39]], 0.05, '#4b443f');
      if (i < 9) pen.line([[side * (3 + i * 0.37), 14.3], [side * (3 + i * 0.37), 19]], 0.05, '#4b443f');
    }
  }
  pen.quiet(-half, half, low, high);
  pen.fill(-2.95, 2.95, low, 22.2, shade(RED, 0.72));
  pen.fill(-1.7, 1.7, 8.6, 20.6, RED); // the door, between two curtains
  for (const [y0, y1] of [[9.2, 13.4], [14.6, 19.8]]) pen.seam(-1.3, 1.3, y0, y1, MOULD, 0.16);
  for (const side of SIDES) pen.fill(side * 2, side * 2.9, 8.4, 22, '#bd8a3a');
  return pen.canvas;
}

function ends(kit: Car): void {
  const sheet = face();
  // counter-clockwise from the foot on the right, up the wall and over under the roof
  const right = WALL.map(([a, y]): Point => [a - 0.01, Math.min(y, arch(a) - 0.3)]);
  const outline = mirrored([...right, ...ACROSS.filter((a) => a >= 0 && a < 8).map((a): Point => [a, arch(a) - 0.3])]);
  for (const end of SIDES) {
    kit.paste(sheet, papered(atEnd(end, facePolygon(outline, END)), onFace(...FACE, end)));
    const add = (...[coating, ...solids]: Parameters<Car['add']>): unknown => kit.add(coating, ...solids.map((solid) => atEnd(end, solid)));
    add(paint('#6e5a4e'), drawn(FOLDS, END - 0.1, END + 2.7, [HOLE]));
    add(M.black, drawn(GATE, END + 2.7, END + 3.25, [HOLE]), box(0.35, 0.3, 15.4, END + 0.05, 20.8, 0));
    add(SOLE, box(0.8, 1.85, 16.1, END - 0.25, 7.05, 0));
    for (const side of SIDES) {
      const z = side * 5.83;
      add(SOLE, rod(0.95, 2.1, 'x', END + 1.1, 7.1, z, 12));
      add(M.bright, rod(0.6, 1.1, 'x', END + 2.55, 7.1, z, 10), turned([[0, END + 3.4], [1.52, END + 3.12], [0.5, END + 2.7]], 7.1, z, 14));
      add(M.black, rod(0.5, 0.8, 'x', END + 0.4, 20.8, side * 7.8, 10), bar([END + 0.22, 12.6, side * 8.2], [END + 0.22, 20.3, side * 8.2], 0.2));
      add(M.black, box(1.1, 0.22, 1.8, END + 0.5, 10.9, side * 6.9), box(0.3, 0.9, 0.5, END + 0.14, 10.4, side * 6.9));
    }
    for (const y of [14.6, 18.2]) add(M.black, box(1.1, 0.22, 1.6, END + 0.5, y, 7.5));
    // a hook with a link, and the pipe of the brake
    add(M.dark, box(1.6, 0.9, 0.5, END + 0.8, 6.9, 0), bar([END + 1.4, 6.9, 0], [END + 1.5, 3.6, 0], 0.5));
    add(M.black, ...pipe(0.36, [END + 0.1, 7.1, -2.4], [END + 1.3, 6.8, -2.4], [END + 1.5, 4.2, -2.1], [END + 1.1, 3.5, -1.5]));
  }
}

/** What stands out from a side: its face, for which there is room on the drawing of the wall behind it, and its two ends. */
function bay(kit: Car, side: Side, sheet: HTMLCanvasElement, { from, to, out }: typeof BAY): void {
  const [x0, x1] = [from - END, to - END];
  const skin = loft([...out].reverse().map(([a, y]): Spot[] => [[side > 0 ? x0 : x1, y, side * a], [side > 0 ? x1 : x0, y, side * a]]), 0.9);
  kit.paste(sheet, papered(skin, onSide(LONG, FOOT, EAVES, side)));
  const plate = out.map(([a, y], i): Point => [side * (i % (out.length - 1) ? a - 0.05 : a), y]);
  for (const [x, way] of [[x0, 1], [x1, -1]]) {
    kit.add(paint(WOOD), drawn(plate, Math.min(x, x + way * 0.2), Math.max(x, x + way * 0.2)));
    kit.add(M.grille, box(0.1, 4.1, 0.75, x, 16.6, side * 9.05));
  }
}

function underframe(kit: Car): void {
  kit.add(M.dark, box(LONG - 1, 0.5, 15, 0, 7.75, 0));
  for (const side of SIDES) {
    kit.add(SOLE, box(LONG - 1.4, 1.75, 0.5, 0, 7.1, side * 7.6));
    for (const [d0, d1] of STEPS) kit.add(M.steel, box(d1 - d0, 0.24, 1.3, (d0 + d1) / 2 - END, 6.6, side * 8.3));
    const z = side * 6.9;
    kit.add(M.dark, bar([-17.6, 7.4, z], [-9, 2.2, z], 0.45), bar([-9.2, 2.2, z], [9.2, 2.2, z], 0.45), bar([9, 2.2, z], [17.6, 7.4, z], 0.45), box(0.5, 4.8, 0.4, -9, 4.5, z), box(0.5, 4.8, 0.4, 9, 4.5, z));
    kit.add(M.black, box(13.6, 2.6, 1.1, 44.8 - END, 6.2, side * 8.3));
  }
  // the wheel that measures the way: here it has been wound up a little from the rail
  kit.add(M.tyre, rod(2.7, 0.8, 'z', 3, 3.05, 4.95, 24)).add(M.bogie, rod(2.15, 0.2, 'z', 3, 3.05, 5.4, 20), rod(0.6, 2.2, 'z', 3, 3.05, 4.9, 10));
  kit.add(M.dark, box(1.4, 4.6, 0.4, 3, 5.3, 6), box(1.4, 4.6, 0.4, 3, 5.3, 3.8), box(7, 2.6, 4, -4.5, 6.2, -4.4), rod(1.3, 9, 'x', 12, 4.6, -4.6, 12), box(1, 2.4, 1.8, 12, 6.4, -4.6));
}

/** The whole car. If there is nothing behind it, an oil lamp hangs on its rear end. */
export function dynamometer(lit: Lit): Car {
  const kit = new Car();
  bothSides(LONG, FOOT, EAVES, 15, drawSide).forEach((sheet, i) => {
    const side = SIDES[i];
    const wall = loft([...WALL].reverse().map(([a, y]): Spot[] => [[-side * END, y, side * a], [side * END, y, side * a]]), 1.2);
    kit.paste(sheet, papered(wall, onSide(LONG, FOOT, EAVES, side)));
    bay(kit, side, sheet, BAY);
    bay(kit, side, sheet, LOOKOUT);
    // hand rails beside the outer doors, bent like the wall
    for (const d of side > 0 ? [6.55, 93.65] : [1.2, 88.95]) {
      const at = (y: number, out: number): Spot => [d - END, y, side * out];
      kit.add(M.brass, ...pipe(0.2, at(13.6, 8.4), at(13.5, 8.85), at(11, 8.75), at(8.6, 8.35), at(8.5, 7.95)));
    }
  });
  ends(kit);
  roof(kit);
  underframe(kit);
  if (lit) tailLamp(kit, END, lit, 9);
  return kit;
}
