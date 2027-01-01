import type * as THREE from 'three';
import type { Place } from './modern';
import type { Spot } from './shaoshan';

/**
 * The shape of the HXD1D, above all of its nose, which was measured level by level from the photographs.
 * `d` is a distance back from the tip of the nose, and both ends have one;
 * z is across, y is up from the rail head.
 */
export const L = 136.3;
export const HALF = 9.68;
/** Heights: the top of the grey sill, the edge between the walls and the white slope, and the upper edge of that. */
export const SILL = 9.42;
export const EAVES = 21.95;
export const TOP = 24.93;
/** Half the width of the roof, and how far back it is from the tips that the nose has gone over into the plain section. */
export const FLAT = 8.05;
export const PLAIN = 17;

/**
 * A level of the nose: how far back its middle lies and half its width there; how much further
 * back its bowed front would be at the sides; and how wide and long its round corners are.
 */
type Level = readonly [y: number, back: number, half: number, bow: number, across: number, along: number];
const NOSE: readonly Level[] = [
  [3, 1.5, 9.3, 1.1, 2, 6],
  [4.26, 1.27, 9.36, 1.1, 2.05, 6],
  [5.6, 1.02, 9.5, 1.1, 2.15, 6.8],
  [7, 0.74, HALF, 1.1, 2.35, 8],
  [8.6, 0.17, HALF, 1.1, 2.75, 10],
  [9.6, 0, HALF, 1.1, 2.8, 10.1],
  [10.6, 0.02, HALF, 1.09, 2.76, 9.9],
  [12, 0.05, HALF, 1.08, 2.75, 9.3],
  [13.2, 0.35, HALF, 1.1, 2.72, 8.4],
  [14.4, 0.82, HALF, 1.13, 2.7, 7.4],
  [16.7, 2.03, HALF, 1.18, 2.87, 5.02],
  [19.3, 3.69, HALF, 1.15, 3.3, 4.23],
  [EAVES, 6.17, HALF, 1.14, 3.16, 4.5],
  [22.8, 7.14, 9.216, 1.18, 2.89, 4.75],
  [23.6, 7.93, 8.779, 1.39, 2.36, 3.88],
  [24.3, 9.27, 8.397, 1.79, 1.76, 3.52],
  [24.68, 10.2, 8.2, 2, 1.45, 3.7],
  [TOP, 11.26, FLAT, 2.21, 1.2, 3.9],
];

export type Line = readonly (readonly [number, number])[];

/** The line through points, read at the first of their two numbers. */
export function read(line: Line, at: number): number {
  const i = Math.min(Math.max(line.findIndex(([x]) => x >= at), 1), line.length - 1);
  const [[x0, y0], [x1, y1]] = at > line[line.length - 1][0] ? line.slice(-2) : [line[i - 1], line[i]];
  return y0 + ((y1 - y0) * Math.min(Math.max((at - x0) / (x1 - x0), 0), 1));
}

/** Where the drawing of the front ends and that of the side begins, as (y, d): just behind the white band. */
const CUT: Line = [[18, 6.4], [19.3, 6.75], [20.5, 7.75], [21.1, 9], [21.6, 9.75], [EAVES, 10.6]];

interface Plan {
  back: number;
  half: number;
  across: number;
  along: number;
  bow: number;
  /** Where the bowed front goes over into a round corner, off the middle, and where that ends at the side, as d. */
  edge: number;
  end: number;
  /** From the middle out and back: 4 points along the front, 8 round the corner up to the cut, 4 from there to the flat side. */
  line: [a: number, d: number][];
}

const plans = new Map<number, Plan>();

/** What the nose looks like from above at a height. */
export function planAt(y: number): Plan {
  const known = plans.get(y);
  if (known) return known;
  const i = Math.min(Math.max(NOSE.findIndex(([top]) => top >= y), 1), NOSE.length - 1);
  const t = (y - NOSE[i - 1][0]) / (NOSE[i][0] - NOSE[i - 1][0]);
  const [, back, half, depth, across, along] = NOSE[i - 1].map((v, k) => v + (NOSE[i][k] - v) * t);
  const bow = depth / half ** 2;
  let turn = 0;
  for (let k = 0; k < 8; k++) turn = Math.atan((2 * bow * (half - across + across * Math.sin(turn)) * across) / along);
  const edge = half - across + across * Math.sin(turn);
  const end = back + bow * edge ** 2 + along * Math.cos(turn);
  const cut = Math.acos(Math.min(Math.max((end - read(CUT, y)) / along, 0), 1));
  const round = (from: number, to: number, count: number) => Array.from({ length: count }, (_, k): [number, number] => {
    const angle = from + ((to - from) * k) / (count - 1);
    return [half - across + across * Math.sin(angle), end - along * Math.cos(angle)];
  });
  const line = [
    ...[0, 0.3, 0.6, 0.85].map((q): [number, number] => [q * edge, back + bow * (q * edge) ** 2]),
    ...round(turn, cut, 8),
    ...round(cut, Math.PI / 2, 5).slice(1),
  ];
  const plan = { back, half, across, along, bow, edge, end, line };
  plans.set(y, plan);
  return plan;
}

/** How far back the nose is at a height, a off the middle. */
export function backAt(y: number, a: number): number {
  const { back, half, across, along, bow, edge, end } = planAt(y);
  const off = Math.abs(a);
  if (off <= edge) return back + bow * off ** 2;
  return end - along * Math.sqrt(Math.max(1 - ((off - half + across) / across) ** 2, 0));
}

/** And how far off the middle its skin is, d back. */
export function outAt(y: number, d: number): number {
  const { back, half, across, along, bow, edge, end } = planAt(y);
  if (d >= end) return half;
  if (d < backAt(y, edge)) return Math.sqrt(Math.max(d - back, 0) / bow);
  return half - across + across * Math.sqrt(1 - ((end - d) / along) ** 2);
}

/** How deep a place near the skin lies under it, and which way the skin looks there: outwards and forwards. */
export function under(y: number, a: number, d: number): [deep: number, out: number, ahead: number] {
  const { back, half, across, along, bow, edge, end } = planAt(y);
  if (a <= edge) {
    const size = Math.hypot(2 * bow * a, 1);
    return [(d - back - bow * a ** 2) / size, (2 * bow * a) / size, 1 / size];
  }
  if (d >= end) return [half - a, 1, 0];
  const [u, v] = [(a - half + across) / across, (end - d) / along];
  const size = Math.hypot(u / across, v / along);
  const q = Math.hypot(u, v);
  return [((1 - q) * q) / size, u / across / size, v / along / size];
}

/** Shade a sheet of the nose as the skin is bent, so that no seam shows between two of them. Further back the walls get an edge at the eaves: is the sheet above or below that? */
export function bent(sheet: THREE.BufferGeometry, side: 1 | -1): THREE.BufferGeometry {
  const { position, normal } = sheet.attributes;
  const step = 0.3;
  for (let i = 0; i < position.count; i++) {
    const [d, y, z] = [L / 2 - position.getX(i), position.getY(i), position.getZ(i)];
    if (y > TOP - 0.01) continue;
    const at = Math.abs(y - EAVES) < 0.01 ? y + side * step * Math.min(Math.max((d - 10) / (STRAIGHT - 10), 0), 1) : y;
    const [, out, ahead] = under(at, Math.abs(z), d);
    const [low, high] = [at - step, Math.min(at + step, TOP)];
    const up = (under(low, Math.abs(z), d)[0] - under(high, Math.abs(z), d)[0]) / (high - low);
    const size = Math.hypot(out, ahead, up);
    normal.setXYZ(i, ahead / size, up / size, (Math.sign(z) * out) / size);
  }
  return sheet;
}

/** How long the way is along the skin at a height, from the middle to a off it. */
function wayTo(y: number, a: number): number {
  const { line } = planAt(y);
  const off = Math.abs(a);
  let way = 0;
  for (let i = 1; i < line.length; i++) {
    const [[a0, d0], [a1, d1]] = [line[i - 1], line[i]];
    const part = Math.min((off - a0) / Math.max(a1 - a0, 1e-6), 1);
    way += Math.hypot(a1 - a0, d1 - d0) * part;
    if (part < 1) break;
  }
  return Math.sign(a) * way;
}

/** The way up the middle of the front from the seam over the plough, by the levels. */
export const CLIMB: Line = (() => {
  let way = 0;
  const levels = NOSE.slice(1);
  return levels.map(([y, d], i): [number, number] => [y, (way += i ? Math.hypot(y - levels[i - 1][0], d - levels[i - 1][1]) : 0)]);
})();

/** The drawing of the front is unrolled, so that it keeps its size where the front leans back and at the corners. How far it reaches to either side, and up. */
export const REACH = 14.4;
export const TALL = read(CLIMB, EAVES);
export const unrolled = (a: number, y: number): [number, number] => [wayTo(y, a), read(CLIMB, y)];

/** A row of a surface that is alike on both sides, from the +z side over to the other. */
export const across = (y: number, line: Line): Spot[] => [
  ...[...line].reverse().map(([a, d]): Spot => [L / 2 - d, y, a]),
  ...line.slice(1).map(([a, d]): Spot => [L / 2 - d, y, -a]),
];
type Rows = [number, number, number][][];
/** The rows of a surface on one side, from the back forwards on the right-hand one, and the other way on the left. */
export const sided = (rows: readonly (readonly Spot[])[], s: number): Rows =>
  rows.map((row) => { const there = row.map(([x, y, z]): [number, number, number] => [x, y, s * z]); return s > 0 ? there : there.reverse(); });

/** The levels at which the skin is bent, from the eaves down: over the pocket of the coupler, and beside it. */
export const UPPER = [EAVES, 21.3, 20.5, 19.3, 18, 16.7, 14.4, 13.2, 12, 10.6, 9.6, 8.6];
export const LOWER = [8.6, 8.35, 8, 7, 5.6, 4.26];
/** Half the width of that pocket, whose upper corners are round. */
export const POCKET: Line = [[4.26, 3.75], [7, 3.72], [8, 3.68], [8.35, 3.52], [8.6, 3.15]];
/** The lower edge of the sides near the ends, as (d, y): the skirt sweeps down to the foot of the nose. */
export const SWEEP: Line = [[4.9, 2.95], [6.18, 3.54], [7.24, 4.3], [8.75, 5.2], [10.16, 6.07], [11.24, 6.7], [12.34, 7.05], [13.44, 7.27], [15, 7.45], [18.99, 7.47]];
/** Where the drawing of the sides begins, and from where on they are flat. */
export const LOW = 7;
export const STRAIGHT = 11.4;

/** What is behind the cut at a height, from the flat side forwards. */
export const behind = (y: number): Spot[] => [[outAt(y, STRAIGHT), STRAIGHT], ...planAt(y).line.slice(11).reverse()].map(([a, d]): Spot => [L / 2 - d, y, a]);

export const SPAN = L - 2 * PLAIN;

/** The height of the roof, z off the middle. */
export const camber = (z: number): number => 25.25 - (0.32 * Math.abs(z / FLAT) ** 2.2);

/** A place at one end: d back from the tip, y up, and x to the right of whoever looks at that end. */
export const facing = (end: 1 | -1): Place => (d, y, x) => [end * (L / 2 - d), y, -end * x];
/** A place on the skin of the nose there, or `out` before it. */
export const skin = (at: Place, x: number, y: number, out = 0): Spot => at(backAt(y, x) - out, y, x);

/** From the middle of the engine to the pivot of a bogie. */
export const PIVOT = 37.27;
