import type * as THREE from 'three';
import { box } from '../../../drawing/build';
import { paint } from '../../../drawing/ink';
import { IRON, type Point, SIDES, type Side } from '../../china/engines';
import { papered as drawnOn } from '../../china/modern';
import { type Car, FacePen, SidePen, loft, slabUp } from '../../kit';
import { patch } from '../kit/nose';
import { type Paper, type Spot, papered } from '../kit/papered';
import { at } from './gresley';

/**
 * The casing of an A4. Over boiler and firebox lies a smooth skin, which a wedge with round edges cuts off in front,
 * and beside them hang long plates that hide the motion and close round the buffers. Measured with cameras fitted to
 * five photographs of 4468 at once: `d` is how far something is behind the leading axle, `a` how far from the middle
 * and `h` how high above the rails.
 */

export const BLUE = '#1f61ab';
export const INK = '#4b4741'; // the black of what is drawn
const WHITE = '#f1eee5';
const RED = '#b8463a';
const SEAM = '#1b4672'; // where two sheets of the casing meet
const JOINT = '#26231f'; // the same on the black in front

/** A curve through some points that never runs past them. Before the first and behind the last it goes on level. */
function through(...points: Point[]): (x: number) => number {
  const last = points.length - 1;
  const steep = points.slice(1).map(([x, y], i) => (y - points[i][1]) / (x - points[i][0]));
  const lean = points.map((_, i) => {
    if (i === 0 || i === last) return steep[Math.min(i, last - 1)];
    const [a, b] = [steep[i - 1], steep[i]];
    return a * b <= 0 ? 0 : (2 * a * b) / (a + b);
  });
  return (x) => {
    if (x <= points[0][0]) return points[0][1];
    if (x >= points[last][0]) return points[last][1];
    const i = points.findIndex(([p]) => p > x) - 1;
    const [[x0, y0], [x1, y1]] = [points[i], points[i + 1]];
    const [long, t] = [x1 - x0, (x - x0) / (x1 - x0)];
    const s = 1 - t;
    return s * s * (1 + 2 * t) * y0 + t * t * (3 - 2 * t) * y1 + s * t * long * (s * lean[i] - t * lean[i + 1]);
  };
}

// ---------------------------------------------------------------------------
// Its sections across, by their distance behind the leading axle

/** Where it is widest. Above that it is half an oval. */
const LEVEL = 19.2;
const WIDE = through([0, 6.5], [8, 6.5], [16, 6.75], [25.3, 6.98], [34.8, 7.05], [43.4, 7.3], [53, 7.4], [62, 7.55], [67, 7.8]);
const CROWN = through([16, 25.9], [22, 26.2], [25.3, 26.4], [35, 26.75], [43.4, 26.6], [53, 26.42], [65, 26.35]);
/** Low down it is a little narrower, until the firebox makes it wider there. */
const WAIST = through([0, 6.42], [16, 6.62], [35, 6.68], [43.4, 6.88], [53, 7], [58, 7.75], [62, 8.5], [67, 9.12]);
/** The board that it stands on, and how far out from the middle the hollow ends in which it meets that. */
const SHELF = through([-2.7, 11.48], [-1.2, 11.75], [0.85, 12], [3.6, 12.36], [6.5, 12.65], [9.1, 12.88], [11.7, 13.04], [14.3, 13.14], [19.8, 13.2], [25.5, 13.1], [31.6, 12.9], [38, 12.5], [44.9, 12], [52.2, 11.3], [60, 10.45], [68, 9.65], [72.6, 9], [77, 8.34], [81.2, 8.24]);
const FOOT = through([-2.7, 6.6], [0, 7], [4, 7.5], [10, 7.8], [25, 8], [45, 8.3], [53, 8.6], [60, 9.05], [68, 9.12]);

/** Half its width at a height below the widest. At the cab it comes as far out as the plates below it, and no further. */
const flank = (d: number, h: number): number => Math.min(WIDE(d) + (WAIST(d) - WIDE(d)) * Math.max((LEVEL - h) / 4.8, 0) ** 0.85, 9.14);

/** The lines along it, from the board up to the crown: each says how far out it is and how high. */
const LINES: ((d: number) => Point)[] = [
  (d) => [FOOT(d), SHELF(d)],
  ...[[0.17, 0.42], [0.55, 0.12], [1.25, 0]].map(([up, out]) => (d: number): Point => {
    const side = flank(d, SHELF(d) + up);
    return [side + (FOOT(d) - side) * out, SHELF(d) + up];
  }),
  ...[1 / 3, 2 / 3, 1].map((k) => (d: number): Point => {
    const h = LEVEL * k + (SHELF(d) + 1.25) * (1 - k);
    return [flank(d, h), h];
  }),
  ...[15, 29, 42, 54, 65, 75, 84, 90].map((degrees) => (d: number): Point => {
    const angle = (degrees * Math.PI) / 180;
    return [degrees === 90 ? 0 : WIDE(d) * Math.cos(angle), LEVEL + (CROWN(d) - LEVEL) * Math.sin(angle)];
  }),
];

/** Where it meets the front of the cab, which is not flat, and where the lines along it leave the flank for the wedge: both by their height. */
const CAB = through([9.9, 68], [12, 67.5], [14.3, 67], [15.1, 66.7], [16.9, 66.4], [18.4, 66.4], [19.5, 66.7], [20.5, 67.2], [21.4, 67.4], [22.3, 67.3], [23.2, 66.8], [24.3, 65.8], [25.5, 64.8], [26.35, 64.5]);
const TURN = through([11.48, -2.7], [11.75, -2.1], [12.2, -1.4], [12.9, -0.8], [14.9, 0.2], [17.1, 1.7], [19.2, 3.5], [20.93, 5], [22.45, 7.3], [23.68, 10.3], [24.62, 12.8], [25.27, 14.5], [25.67, 15.5], [25.9, 16]);

// ---------------------------------------------------------------------------
// The wedge, by its height

/** How far back its middle is, how far back the edges of the door in it, and how far out these. */
const MIDDLE = through([4.9, -5.9], [5.4, -6.75], [6, -7.35], [7, -7.68], [8.2, -7.72], [9.2, -7.6], [10.57, -7.2], [11.48, -6.87], [13, -6.3], [14.48, -5.66], [16.3, -4.1], [18.2, -1.75], [19.65, 0.1], [21.2, 2], [22.1, 3.7], [23, 6.6], [24, 9.8], [25, 13], [25.9, 16]);
const EDGE = through([4.9, -5.8], [5.4, -6.6], [6, -7.2], [7, -7.55], [8.2, -7.6], [9.2, -7.5], [10.57, -7.1], [11.48, -6.72], [12.3, -6.33], [13.4, -5.5], [14.48, -4.83], [16.3, -3.32], [18.2, -1.55], [19.65, 0.2], [21.2, 1.8], [22.1, 4], [23, 6.9], [24, 10.1], [25, 13.2], [25.9, 16]);
const DOOR = through([4.9, 3.6], [6, 3.75], [8.2, 3.88], [10, 3.96], [11.48, 4.05], [12.3, 4.18], [13.4, 4.33], [14.48, 4.55], [16.3, 4.87], [18.2, 5.2], [19.65, 5.5], [21.2, 5.6], [22.1, 4.9], [23, 4.2], [24, 3.3], [25, 2.1], [25.9, 0]);

/** The edge along which its black ends at the blue round the buffers, from the board downwards. */
const RIM: Spot[] = [
  [-2.7, 6.6, 11.48], [-3.5, 6.4, 11.38], [-4.4, 6.34, 11.13], [-5.2, 6.07, 10.57], [-5.85, 5.62, 9.78], [-6.35, 5.42, 9.2], [-6.75, 5.18, 8.63],
  [-7, 4.95, 8.23], [-7, 4.55, 7.7], [-6.97, 4.42, 7.37], [-6.95, 4.3, 7.05], [-6.75, 4.2, 6.4], [-6.4, 4.1, 5.85], [-5.85, 4, 5.4], [-5.3, 3.95, 4.9],
];

/** What a level line of the wedge looks like from above: from where it leaves the flank, along the cheek and round the edge of the door to the middle. */
function round(h: number, [d, a]: Point, [ahead, inwards]: Point): Spot[] {
  const [m, e, half] = [MIDDLE(h), EDGE(h), DOOR(h)];
  const size = Math.min(0.55, half * 0.3);
  const [before, behind]: Point[] = [[e + size * 0.9, half + size * 0.44], [m + (e - m) * ((half - size) / (half || 1)) ** 2, half - size]];
  const long = Math.hypot(before[0] - d, before[1] - a);
  const cheek = [0.3, 0.6, 0.85].map((t): Point => {
    const [p, q, r, s] = [(1 + 2 * t) * (1 - t) ** 2, t * (1 - t) ** 2 * long, t * t * (3 - 2 * t), t * t * (t - 1) * long];
    return [p * d - q * ahead + r * before[0] - s * 0.9, p * a - q * inwards + r * before[1] - s * 0.44];
  });
  const corner: Point = [(before[0] + behind[0]) / 4 + (e - 0.06) / 2, (before[1] + behind[1]) / 4 + (half + 0.04) / 2];
  const bow = [0.55, 0.28, 0].map((k): Point => [m + (e - m) * k * k, half * k]);
  return [...cheek, before, corner, behind, ...bow].map(([back, out]): Spot => [back, out, h]);
}

/** Which way the lines leave the flank. */
const AHEAD: Point = [0.99, 0.12];
const STATIONS = [62.1, 57.5, 53.1, 48, 43.4, 39, 34.8, 30, 25.3, 20.5, 16];

/** One line of the skin from the cab to the middle in front. */
function line(place: (d: number) => Point): Spot[] {
  let [end, turn] = [66, 0];
  for (let i = 0; i < 20; i++) [end, turn] = [CAB(place(end)[1]), TURN(place(turn)[1])];
  const stations = [end, ...STATIONS, 16 + (turn - 16) / 3, 16 + ((turn - 16) * 2) / 3, turn];
  const along = stations.map((d): Spot => [d, ...place(d)]);
  const [, a, h] = along[along.length - 1];
  return [...along, ...round(h, [turn, a], AHEAD)];
}

/** The black part under those lines: from the rim of the blue on one side to the middle. */
function apron([d, a, h]: Spot, i: number): Spot[] {
  const [e, half] = [EDGE(h), DOOR(h)];
  const long = Math.hypot(d - e, a - half);
  const [ahead, inwards] = [(d - e) / long, (a - half) / long];
  // it begins as a hollow
  const [cos, sin] = h > 8.5 ? [0.97, 0.24] : [1, 0];
  return [[d, a, h], ...round(h, [d, a], i ? [ahead * cos - inwards * sin, inwards * cos + ahead * sin] : AHEAD)];
}

/** From the right side round the front to the left, in the frame of the engine. */
const both = (half: Spot[]): Spot[] => [...half.map(([d, a, h]): Spot => [at(d), h, a]), ...half.slice(0, -1).reverse().map(([d, a, h]): Spot => [at(d), h, -a])];

// ---------------------------------------------------------------------------
// What is painted on it

/** The white line round the blue: far back over the crown, and then down and along the foot of the flank. */
const LINED: Point[] = [
  [16.3, 25.9], [15.95, 25.82], [15.28, 25.61], [13.81, 25.2], [12.81, 24.83], [11.56, 24.32], [10.06, 23.77], [8.63, 23.18], [7.36, 22.61], [5.6, 21.75],
  [3.7, 20.4], [2.25, 19], [1.1, 17.6], [0.5, 16.6], [0.15, 15.65], [0.18, 15], [0.5, 14.5], [1.1, 14.05], [2, 13.8], [4.7, 13.62], [8, 13.57], [16.2, 13.55],
];
/** How many of these points are high enough to be seen from above. */
const ABOVE = 13;
/** Where sheets of it meet. */
const SEAMS = [16.1, 25.3, 34.8, 43.4, 53.1, 62.1];

/** A line beside another one, to the left of whoever walks along it. */
const beside = (points: Point[], off: number): Point[] => points.map(([x, y], i) => {
  const [[x0, y0], [x1, y1]] = [points[Math.max(i - 1, 0)], points[Math.min(i + 1, points.length - 1)]];
  const by = off / Math.hypot(x1 - x0, y1 - y0);
  return [x - (y1 - y0) * by, y + (x1 - x0) * by];
});

const REAR = 68.6;
const LONG = REAR + 8.2;
const along = (d: number): number => REAR - d;

/** Blue with its two lines, black in front of them: `line` is the white one, seen from the side or from above. */
function bordered(pen: SidePen, line: Point[], corners: Point[]): void {
  const red = beside(line, 0.45);
  pen.fill(0, pen.width, pen.low, pen.high, BLUE);
  pen.poly([...red, ...corners], INK);
  for (const d of SEAMS) pen.line([[along(d), pen.low], [along(d), pen.high]], 0.13, SEAM);
  pen.line(red, 0.16, RED);
  pen.line(line, 0.18, WHITE);
}

function flankDrawing(): HTMLCanvasElement {
  const pen = new SidePen(LONG, 9, 26.9, false, 16);
  bordered(pen, LINED.map(([d, h]) => [along(d), h]), [[along(16.2), 9], [LONG, 9], [LONG, 26.9], [along(16.3), 26.9]]);
  // lids over what has to be reached from outside hang on long hinges, and have a handle each
  for (const [d, h, grip] of [[16.5, 16.6, 1.9], [30.5, 16.2, 1.8], [44.4, 15.5, 1.7]]) {
    pen.line([[along(d), h], [along(d + 4.5), h]], 0.17, SEAM);
    for (const off of [0.25, 0.75, 1.25, 3.2, 3.7, 4.2]) pen.disc(along(d + off), h - 0.32, 0.11, SEAM);
    pen.line([[along(d + grip), h - 1.2], [along(d + grip + 1.1), h - 1.2], [along(d + grip + 1.2), h - 2]], 0.17, SEAM);
  }
  return pen.canvas;
}

/** How far out the skin made of these lines is at a place that is given by its distance and its height. */
function skinAt(lines: Spot[][], d: number, h: number): number {
  const spots = lines.map((points): Point => {
    const i = Math.min(Math.max(points.findIndex(([far]) => far <= d), 1), points.length - 1);
    const [[d0, a0, h0], [d1, a1, h1]] = [points[i - 1], points[i]];
    const k = (d - d0) / (d1 - d0);
    return [a0 + (a1 - a0) * k, h0 + (h1 - h0) * k];
  });
  const i = Math.min(Math.max(spots.findIndex(([, y]) => y >= h), 1), spots.length - 1);
  const [[a0, h0], [a1, h1]] = [spots[i - 1], spots[i]];
  return a0 + ((a1 - a0) * Math.min(h - h0, h1 - h0)) / (h1 - h0);
}

function crownDrawing(lines: Spot[][]): HTMLCanvasElement {
  const pen = new SidePen(LONG, -7.6, 7.6, false, 14);
  const right = LINED.slice(0, ABOVE).map(([d, h]): Point => [along(d), skinAt(lines, d, h)]);
  bordered(pen, [...[...right].reverse(), ...right.slice(1).map(([x, a]): Point => [x, -a])], [[LONG, -7.6], [LONG, 7.6]]);
  // further forwards the lines are on the drawing of the flank
  pen.fill(along(4.6), LONG, -7.6, 7.6, INK);
  // the hollow along the foot of the flank faces upwards too
  for (const side of SIDES) pen.fill(along(16.2), LONG, Math.min(side * 6.6, side * 7.6), Math.max(side * 6.6, side * 7.6), INK);
  // the upper edge of the door in the nose
  pen.line([[along(1.9), -5.5], [along(2.05), 0], [along(1.9), 5.5]], 0.13, JOINT);
  for (let a = -5; a < 5.1; a += 1) for (const d of [1.5, 2.45]) pen.disc(along(d), a, 0.1, JOINT);
  return pen.canvas;
}

/** What is seen from in front: the door in two parts, and the number. */
function frontDrawing(label: (pen: FacePen) => void): HTMLCanvasElement {
  const pen = new FacePen(6.8, 4.8, 22.4, 26);
  pen.fill(-6.8, 6.8, 4.8, 22.4, INK);
  for (const s of SIDES) {
    pen.line([21.2, 19.6, 18, 16.3, 14.5, 13, 11.65, 10, 8.4].map((h): Point => [s * (DOOR(h) - 0.1), h]), 0.13, JOINT);
    for (let h = 11; h > 7.6; h -= 0.72) for (const off of [-0.4, 0.22]) pen.disc(s * (DOOR(h) + off), h, 0.1, JOINT);
  }
  for (const [h, half] of [[21.2, 5.4], [14.48, 4.45], [11.65, 3.95]]) pen.line([[-half, h], [half, h]], 0.13, JOINT);
  for (const a of [-3, 0, 3]) pen.fill(a - 0.42, a + 0.42, 11.55, 11.8, '#8b867c');
  for (let a = -3.5; a < 3.6; a += 1) pen.disc(a, 11.3, 0.1, JOINT);
  label(pen);
  return pen.canvas;
}

// ---------------------------------------------------------------------------
// The plates beside it

/** How far out these are, and their lower edge. */
const PLATE = through([-2.7, 8.42], [-2.05, 8.6], [-0.9, 8.85], [0.65, 8.95], [3.3, 9.05], [10, 9.13], [17, 9.18], [60, 9.2]);
const HEM = through([-3, 4.9], [0, 4.97], [3.7, 5.1], [8.9, 5.2], [9.7, 5.36], [10.3, 5.73], [11, 6.22], [11.7, 6.59], [12.5, 7.09], [13.4, 7.53], [14.3, 7.84], [15.3, 7.95], [17, 7.93], [40, 7.8], [81.2, 7.7]);
/** From the rear forwards: there are most of them where the edges bend. */
const PLACES = [81.2, 77, 72.6, 68, 60, 52.2, 44.9, 38, 31.6, 25.5, 19.8, 16.3, 15.3, 14.3, 13.4, 12.5, 11.7, 11, 10.3, 9.7, 8.9, 6.5, 3.7, 0.85, -1.2, -2.7];
/** In front they turn round the buffers: how far back and out they are there, and how high they stand upright and where the slope from the rim would reach them. */
const BOWED: [d: number, a: number, top: number, slope: number][] = [
  [-3.3, 8.24, 10.9, 11.35], [-4.1, 8.1, 10.1, 10.95], [-4.85, 7.92, 9.2, 10.3], [-5.6, 7.55, 8.5, 9.5], [-6.2, 7.1, 8, 8.95], [-6.65, 6.5, 7.7, 8.5], [-6.95, 5.75, 7.6, 8.2], [-7.03, 5, 7.4, 7.8],
];

/** One place along them, from the casing over the board, down the plate and in under it. */
function rib(d: number): Spot[] {
  const [high, low, out] = [SHELF(d), HEM(d), PLATE(d)];
  // towards the front the lower edge is drawn in
  const tuck = Math.max((5 - d) / 7.7, 0) ** 1.5;
  const lip = d > -2 ? 0.02 : 0.12;
  return [[d, FOOT(d) - (d > -2 ? 0.2 : 0), high], [d, (FOOT(d) + out) / 2, high + 0.01], [d, out - 0.01, high + lip], [d, out, high - 0.05], [d, out, low + (high - low) * 0.35], [d, out - tuck * 0.35, low + (high - low) * 0.12], [d, out - tuck * 1.3, low]];
}

function bowed([d, a, top, slope]: (typeof BOWED)[number], i: number): Spot[] {
  const [d0, a0, h0] = RIM[i + 1];
  const [[db, ab], [da, aa]] = [BOWED[i - 1] ?? [-2.7, 8.42], BOWED[i + 1] ?? [-7.03, 4.3]];
  const long = Math.hypot(da - db, aa - ab);
  const [back, inwards] = [(ab - aa) / long, (db - da) / long];
  const over = [0, 0.35, 0.68, 1].map((t): Spot => {
    const [p, q, r] = [(1 - t) ** 2, 2 * t * (1 - t), t * t];
    return [p * d0 + (q + r) * d, p * a0 + (q + r) * a, p * h0 + q * slope + r * top];
  });
  const under = ([[0, 6.9], [0.35, 5.7], [1.3, 4.95]] as const).map(([by, h]): Spot => [d + back * by, a - inwards * by, h]);
  return [...over, ...under];
}

/** The outside of the plate on one side as rows for a loft, from the casing outwards and down. */
function shell(side: Side): Spot[][] {
  const ribs = [...PLACES.map(rib), ...BOWED.map(bowed), RIM.slice(-7)];
  const ordered = side > 0 ? ribs : ribs.reverse();
  return ordered[0].map((_, r) => ordered.map((one): Spot => [at(one[r][0]), one[r][2], side * one[r][1]]));
}

const HIGH = 13.3;
function plateDrawing(): HTMLCanvasElement {
  const pen = new SidePen(LONG + 13, 4.8, HIGH, false, 14);
  const p = (d: number): number => 81.6 - d;
  pen.fill(0, pen.width, 4.8, HIGH, BLUE);
  for (const d of [61.8, 61.2, 47.6, 33.4, 17.6, 17, 10.2, 5, -3.3]) {
    for (let h = HEM(d) + 0.6; h < SHELF(d) - 0.7; h += 0.95) pen.disc(p(d), h, 0.1, SEAM);
  }
  for (let d = -2; d < 66; d += 1.35) pen.disc(p(d), SHELF(d) - 0.38, 0.09, SEAM);
  for (const [d0, d1, h0, h1] of [[12.2, 15.2, 9.9, 11.3], [26.7, 29.2, 8.6, 10.4]]) {
    pen.round(p(d1), p(d0), h0, h1, 0.5, SEAM);
    pen.round(p(d1) + 0.12, p(d0) - 0.12, h0 + 0.12, h1 - 0.12, 0.4, BLUE);
  }
  pen.line([[p(27.7), 8.7], [p(27.7), 10.3]], 0.17, SEAM);
  pen.line([[p(16.9), 9.15], [p(18.4), 9.15], [p(18.6), 8.7]], 0.17, SEAM);
  pen.disc(p(2.3), 8.3, 0.3, INK);
  // its upper edge stands out from the casing where there is no board any more
  pen.line(PLACES.filter((d) => d > 50).map((d): Point => [p(d), SHELF(d) - 0.05]), 0.2, JOINT);
  return pen.canvas;
}

/** The board in front is black, with ribs for the feet of whoever climbs up there. */
function boardDrawing(): HTMLCanvasElement {
  const pen = new SidePen(20, 6, 9.4, false, 24);
  pen.fill(0, 20, 6, 9.4, INK);
  for (let a = 7.5; a < 8.9; a += 0.26) pen.fill(4.5, 19.6, a, a + 0.1, JOINT);
  return pen.canvas;
}

// ---------------------------------------------------------------------------

/** All of it, with something written on its front. */
export function casing(kit: Car, label: (pen: FacePen) => void): void {
  const lines = LINES.map(line);
  const [flank, crown, front] = [flankDrawing(), crownDrawing(lines), frontDrawing(label)];
  const sideways = (x: number): number => (x - at(REAR)) / LONG;
  const papers = (nose: number): Paper[] => [
    { canvas: front, at: ([, h, z]) => [0.5 - z / 13.6, (h - 4.8) / 17.6], shows: (way) => way.x > nose },
    { canvas: crown, at: ([x, , z]) => [sideways(x), (z + 7.6) / 15.2], shows: (way) => way.y > 0.74 },
    { canvas: flank, at: ([x, h]) => [sideways(x), (h - 9) / 17.9], shows: () => true },
  ];
  papered(kit, lines.map(both), papers(0.55));
  papered(kit, RIM.map((spot, i) => both(apron(spot, i))).reverse(), papers(-2));

  const [plates, boards] = [plateDrawing(), boardDrawing()];
  for (const side of SIDES) {
    const rows = shell(side);
    const across = rows[0].length - 1;
    const whole = loft(rows, 0.5);
    /** Some of its rows, between two of the places along it. */
    const cut = (r0: number, r1: number, c0: number, c1: number): THREE.BufferGeometry => patch(whole, across, [r0, r1], side > 0 ? [c0, c1] : [across - c1, across - c0]);
    const [black, turn] = [PLACES.indexOf(16.3), PLACES.length - 1];
    kit.add(paint(BLUE), cut(0, 2, 0, black));
    kit.paste(boards, drawnOn(cut(0, 2, black, turn), (x, _y, z) => [(x - at(17)) / 20, (side * z - 6) / 3.4]));
    // its lower edge is folded in under the cylinders
    const folded = rows[rows.length - 1].filter(([x]) => x > at(9.8));
    kit.add(IRON, loft([folded, folded.map(([x, h, z]): Spot => [x, h + 0.02, side * Math.min(Math.abs(z), 5.75)])]));
    for (const part of [cut(2, rows.length - 1, 0, across), cut(0, 2, turn, across)]) kit.paste(plates, drawnOn(part, (x, h) => [(x - at(81.6)) / (LONG + 13), (h - 4.8) / (HIGH - 4.8)]));
  }
}

/** What closes it from below: the undersides of the boards, the inner sides of the plates, and a floor over the wheels. */
export function lining(kit: Car): void {
  const own = PLACES.filter((d) => d > 6);
  const low = (d: number, h: number): Point => [at(d), h];
  for (const side of SIDES) {
    const under = PLACES.filter((d) => d > 0.5 && d < 70);
    kit.add(IRON, slabUp([...under.map((d) => low(d, SHELF(d) - 0.45)), ...under.reverse().map((d) => low(d, SHELF(d) - 0.25))], 1.05, side * 7.7));
    kit.add(IRON, slabUp([...own.map((d) => low(d, HEM(d) + 0.2)), ...[...own].reverse().map((d) => low(d, SHELF(d) - 0.25))], 0.05, side * 8.8));
  }
  kit.add(IRON, box(66, 0.3, 12.2, at(33), 14, 0), box(6, 0.3, 7.6, at(-2.6), 7, 0));
}

/** A point on the flank of the casing or on its arc at a height: how far from the middle it is. */
export const outAt = (d: number, h: number): number => (h < LEVEL ? flank(d, h) : WIDE(d) * Math.sqrt(Math.max(1 - ((h - LEVEL) / (CROWN(d) - LEVEL)) ** 2, 0)));

/** The end of the casing at the cab, from the board up to the crown. */
export const casingEnd = (): Spot[] => LINES.map((place) => line(place)[0]);
