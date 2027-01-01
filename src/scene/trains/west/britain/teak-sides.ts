import { shade } from '../../../drawing/build';
import { SidePen } from '../../kit';

/**
 * What the sides of Nigel Gresley's teak coaches look like, each as somebody sees it who stands before it: distances
 * are from the left end of the body. Read off photographs of 24068, 43600 and 643 in a train on the Severn Valley
 * Railway, taken from both sides, with cameras fitted to all of them at once.
 */

/** Length of the body from bow to bow, the foot of its sides, and where the moulding under the roof begins. */
export const LONG = 126.66;
export const FOOT = 8.05;
export const EAVES = 21.17;

export const TEAK = '#b9692f';
const PANEL = '#a5552e'; // the wood below the windows is redder
export const DEEP = '#7d4229'; // frames, and what lies in shadow
export const EDGE = '#51301f';
export const LINING = '#e6c56f';
const GOLD = '#dcb354';
const BLIND = '#e6e7df';

/** Heights of the lining on the lower half, and the foot and the top of the windows. */
const [LOW, MIDDLE, WAIST] = [8.5, 11.62, 14.05];
const [SILL, HEAD] = [14.55, 20.58];
/** Where the glass of a window ends that has ventilators over it. */
const BAR = 18.86;
const DOOR = 4.02;

/** Glass from the waist up: `air` has sliding ventilators at the top, `rail` a bar across it on the inside, nobody can look through a `blind` one, and `top` is only a small one under the roof. */
type Window = readonly [x0: number, x1: number, kind?: 'air' | 'rail' | 'blind' | 'top'];

export interface Side {
  /** Doors by their left edge, with the figure of the class on them, and the lower panels between them. */
  doors: readonly (readonly [x0: number, figure?: string])[];
  panels: readonly (readonly [x0: number, x1: number])[];
  windows: readonly Window[];
  /** The mouldings that stand between the panels of the upper half. Every window has one on either side besides. */
  beads: readonly number[];
  /** Flaps of wood over panels, as they are over the windows of the doors. */
  flaps?: readonly (readonly [x0: number, x1: number])[];
  number: readonly [text: string, x: number];
  tone?: number;
}

/** A yellow line with a dark edge beside it. */
export function lined(pen: SidePen, points: readonly (readonly [number, number])[]): void {
  pen.line(points.map(([x, y]) => [x + 0.09, y - 0.07] as const), 0.32, EDGE);
  pen.line(points, 0.2, LINING);
}

/** A number in golden figures that stand well apart, whose shadows fall to the right and down. */
export function gilded(pen: SidePen, text: string, x: number, y: number, size = 1.5, pitch = 1.42): void {
  const way = pen.far ? -1 : 1; // they follow each other to the right on a side that is drawn mirrored, too
  [...text].forEach((sign, i) => {
    const at = x + way * (i - (text.length - 1) / 2) * pitch;
    pen.text(sign, at + way * 0.14, y - 0.12, size, '#6b2620', undefined, 'slab');
    pen.text(sign, at, y, size, GOLD, undefined, 'slab');
  });
}

/** The figures of the two classes, which are as wide as they are high: strokes about the middle of each. */
const CLASS: Record<string, readonly (readonly (readonly [number, number])[])[]> = {
  1: [[[-0.36, 0.42], [0.02, 0.62], [0.02, -0.6]], [[-0.4, -0.62], [0.44, -0.62]]],
  3: [[[-0.6, 0.34], [-0.4, 0.58], [0.04, 0.66], [0.46, 0.54], [0.56, 0.34], [0.4, 0.12], [0, 0.04], [0.5, -0.06], [0.68, -0.34], [0.5, -0.6], [0, -0.7], [-0.5, -0.6], [-0.68, -0.32]]],
};
function figured(pen: SidePen, sign: string, x: number, y: number): void {
  for (const [dx, dy, color] of [[0.17, -0.14, '#6b2620'], [0, 0, GOLD]] as const) for (const stroke of CLASS[sign]) pen.line(stroke.map(([a, b]) => [x + dx + a, y + dy + b] as const), 0.36, color);
  pen.quiet(x - 1, x + 1.1, y - 1, y + 0.9);
}

function door(pen: SidePen, x0: number, figure: string | undefined, wood: string): void {
  const x1 = x0 + DOOR;
  for (const x of [x0 - 0.27, x1 + 0.27]) pen.fill(x - 0.06, x + 0.06, FOOT, 20.8, EDGE);
  flap(pen, x0 + 0.15, x1 - 0.15, wood);
  pen.pane(x0 + 0.5, x1 - 0.4, 14.75, 19.1, 0.12, DEEP, 0.2);
  pen.disc(x1 - 0.15, 12.95, 0.24, LINING);
  pen.fill(x1 + 0.55, x1 + 0.7, 11.65, 14, EDGE);
  if (figure) figured(pen, figure, x0 + DOOR / 2, 10);
}

function flap(pen: SidePen, x0: number, x1: number, wood: string): void {
  pen.fill(x0, x1, 19.68, HEAD, shade(wood, 0.86));
  pen.seam(x0, x1, 19.68, HEAD, EDGE, 0.1);
}

function window(pen: SidePen, [x0, x1, kind]: Window, wood: string): void {
  if (kind === 'top') {
    pen.pane(x0 + 0.15, x1 - 0.15, 19.75, 20.5, 0.05, DEEP, 0.16);
    return;
  }
  const [a, b] = [x0 + 0.3, x1 - 0.3];
  if (!kind) pen.pane(a, b, SILL, HEAD, 0.05, DEEP, 0.16);
  if (kind === 'rail') {
    pen.pane(a, b, SILL, HEAD, 0.05, DEEP, 0.16);
    pen.stripe(a, b, 17.1, 17.24, LINING);
  }
  if (kind === 'blind') {
    pen.pane(a, b, SILL, 19, 0.05, DEEP, 0.16);
    pen.fill(a, b, SILL, 19, 'rgba(208, 222, 220, 0.8)');
    pen.fill(a, b, 19.5, 20.5, BLIND);
  }
  if (kind !== 'air') return;
  pen.pane(a, b, SILL, BAR, 0.05, DEEP, 0.16);
  // four small panes, two of which slide
  pen.fill(a - 0.12, b + 0.12, BAR + 0.08, HEAD + 0.05, shade(wood, 0.92));
  const each = (b - a) / 4;
  for (let i = 0; i < 4; i++) pen.pane(a + i * each + 0.14, a + (i + 1) * each - 0.14, BAR + 0.34, HEAD - 0.12, 0.02, DEEP, 0.06);
}

/** Draw a side. The wood of every panel is from another tree. */
export function drawSide({ doors, panels, windows, beads, flaps = [], number: [text, at], tone = 1 }: Side): SidePen {
  const pen = new SidePen(LONG, FOOT, EAVES, false, 15);
  const wood = shade(TEAK, tone);
  pen.fill(0, LONG, FOOT, EAVES, wood);
  pen.fill(0, LONG, FOOT, WAIST, shade(PANEL, tone));
  const uprights = [...beads, ...windows.filter(([, , kind]) => kind !== 'top').flatMap(([x0, x1]) => [x0, x1])].sort((a, b) => a - b);
  uprights.forEach((x, i) => pen.fill(x, uprights[i + 1] ?? x + 2, SILL - 0.1, HEAD, shade(wood, [1.06, 0.94, 1.01, 0.9][i % 4])));
  panels.forEach(([x0, x1], i) => {
    pen.fill(x0, x1, LOW, MIDDLE, shade(PANEL, tone * [1.04, 0.96, 1.08][i % 3]));
    pen.fill(x0, x1, MIDDLE, WAIST, shade(PANEL, tone * [0.95, 1.03, 0.92][i % 3]));
  });
  // the grain
  for (let i = 0; i < 60; i++) {
    const [x, y] = [((i * 37.7) % (LONG - 14)) + 1, LOW + ((i * 1.73) % 5.2)];
    pen.fill(x, x + 6 + (i % 7), y, y + 0.07, shade(PANEL, tone * (i % 2 ? 0.86 : 1.14)));
  }
  pen.fill(0, LONG, 14.18, 14.42, DEEP); // the rail under the windows
  pen.quiet(0, LONG, FOOT, 14.3);
  const frame = (x0: number, x1: number): void => {
    lined(pen, [[x0, LOW], [x0, WAIST], [x1, WAIST], [x1, LOW], [x0, LOW], [x0, LOW + 0.1]]);
    lined(pen, [[x0, MIDDLE], [x1, MIDDLE]]);
  };
  for (const [x0, x1] of panels) frame(x0, x1);
  for (const [x0] of doors) frame(x0, x0 + DOOR);
  gilded(pen, text, at, 12.8);
  pen.quiet(0, LONG, FOOT, 14.3);
  for (const [x0, figure] of doors) door(pen, x0, figure, wood);
  for (const [x0, x1] of flaps) flap(pen, x0, x1, wood);
  for (const one of windows) window(pen, one, wood);
  for (const x of uprights) {
    lined(pen, [[x, SILL - 0.1], [x, HEAD]]);
    pen.quiet(x - 0.12, x + 0.28, SILL - 0.1, HEAD + 0.05);
  }
  return pen;
}

/** The same from the other side, if that has everything in the same places along the coach. */
const across = (side: Side, text: number): Side => ({
  ...side,
  doors: side.doors.map(([x0, figure]) => [LONG - x0 - DOOR, figure] as const),
  panels: side.panels.map(([x0, x1]) => [LONG - x1, LONG - x0] as const),
  windows: side.windows.map(([x0, x1, kind]) => [LONG - x1, LONG - x0, kind] as const),
  beads: side.beads.map((x) => LONG - x),
  number: [side.number[0], text],
});

/** One saloon with eight wide windows, and a washroom at one end. */
const BAY = 12.79;
const wide = Array.from({ length: 8 }, (_, i) => 19.05 + i * BAY);
const OPEN: Side = {
  doors: [[1.92, '3'], [119.86, '3']],
  panels: [[6.46, 42.33], [42.33, 80.89], [80.89, 119.36]],
  windows: [[10.56, 14.92, 'blind'], ...wide.map((x): Window => [x, x + 8.65, 'air'])],
  beads: [8.33, 16.97, ...wide.slice(0, -1).map((x) => x + 8.65 + 2.07)],
  number: ['43600', 112.9],
};

/** Rooms for the guard and the luggage, two compartments of first class and four of third. */
const COMPARTMENTS: Side = {
  doors: [[8.07], [39.18, '1'], [54.38, '1'], [68.48, '3'], [81.65, '3'], [94.7, '3'], [107.62, '3']],
  panels: [[2.2, 7.61], [12.5, 17.73], [18.23, 21.65], [22.25, 25.97], [26.42, 38.62], [43.74, 53.8], [58.95, 67.9], [73.05, 81.1], [86.2, 94.15], [99.25, 107.1], [112.2, 124.3]],
  windows: [
    [2.2, 7.4, 'top'], [12.6, 17.3, 'top'], [27.75, 32.2, 'blind'], [35.6, 38.7], [43.95, 46.85], [50.7, 53.9], [58.95, 62.2], [65.15, 68.1], [73.1, 76.05], [78.25, 81.2],
    [86.2, 89.2], [91.3, 94.25], [99.2, 102.15], [104.25, 107.3], [112.05, 115.05], [120, 124.4, 'blind'],
  ],
  beads: [4.84, 14.99, 19.97, 24.09, 33.9, 48.77, 117.52],
  flaps: [[18.09, 21.32], [22.05, 25.69]],
  number: ['24068', 118.2],
};

/** Past all of these there is a corridor, with a room for looking out along the train at the end of it. */
const CORRIDOR: Side = {
  doors: [[15.43, '3'], [44.55, '3'], [84.53, '1'], [114.6]],
  panels: [[2.24, 14.91], [20, 44.07], [49.2, 84], [89.15, 100.1], [100.69, 104.41], [105.01, 108.43], [108.93, 114.1], [119.1, 124.46]],
  windows: [[3.55, 13.2, 'rail'], [21.3, 31.05, 'rail'], [32.75, 42.45, 'rail'], [50.5, 60.05, 'rail'], [61.9, 71.45, 'rail'], [72.85, 82.3, 'rail'], [89.95, 99.3, 'rail'], [109, 113.9, 'top']],
  beads: [102.6, 106.7, 111.5],
  flaps: [[100.9, 104.2], [105.2, 108.3]],
  number: ['24068', 94.6],
};

/** The kitchen, the counter and the saloon, and what is over there on the side of the passage. */
const KITCHEN: Side = {
  doors: [[24.48], [120.03]],
  panels: [[1.9, 24], [29.1, 57.93], [57.93, 92.09], [92.09, 119.57]],
  windows: [[12.8, 21.25, 'air'], [37.4, 41.3, 'rail'], [49.25, 57.95, 'air'], [62.4, 66.6, 'rail'], [70.7, 79.3, 'air'], [83.2, 91.95, 'air'], [95.85, 104.7, 'air'], [108.55, 117.35, 'air']],
  beads: [4.37, 7.13, 9.91, 30.74, 32.71, 34.71, 43.17, 45.17, 47.2, 59.9, 68.48, 81.2, 93.88, 106.6],
  number: ['643', 113],
  tone: 0.82,
};
const PASSAGE: Side = {
  doors: [[2.6], [99.24]],
  panels: [[7.35, 35.75], [35.75, 70.24], [70.24, 98.8], [103.9, 124.7]],
  windows: [[9.5, 18.6, 'air'], [22.6, 31.7, 'air'], [35.75, 44.8, 'air'], [48.4, 57.4, 'air'], [61.2, 70, 'rail'], [72.4, 81, 'rail'], [83.1, 92, 'rail'], [105, 113.6, 'rail'], [114.85, 123.5, 'rail']],
  beads: [20.6, 33.7, 46.6, 59.3, 94, 96.7],
  number: ['643', 119.5],
  tone: 0.82,
};

/** Both sides of a coach: the one on its right-hand side, and the one on its left. */
export const SIDES_OF: Record<string, readonly [Side, Side]> = {
  open: [OPEN, across(OPEN, 113.7)],
  brake: [CORRIDOR, COMPARTMENTS],
  buffet: [KITCHEN, PASSAGE],
};
