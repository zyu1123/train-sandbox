import { type Point, type Spot, spline } from '../../kit/papered';

/**
 * The shape of the power car of the first Acela, where six cameras fitted at once to photographs of 2001, 2005, 2022, 2030, 2034 and 2037 agree.
 * Distances `d` run backwards from an upright line 2 mm behind the tip of the nose, `a` from the middle to the right, heights from the rail.
 */

/** The nose is known by how far its skin is from another upright line, which stands this far back. */
const AXIS = 27;
/** Ways round from straight ahead, in degrees. */
const WAYS = [0, 4, 8, 12, 16, 21, 28, 40, 60, 75, 90];
/** Those distances at some heights. The last ones of a row lie on the sides of the body, which lean inwards. */
const NOSE: [height: number, ...number[]][] = [
  [2, 26.98, 26.57, 25.1, 23.03, 20.81, 18.18, 15.18, 11.74, 9.1, 8.57, 8.6],
  [3, 27.83, 27.75, 27.22, 25.34, 22.48, 19.3, 15.8, 12, 9.3, 8.8, 8.85],
  [4.5, 28.5, 28.51, 28.33, 26.76, 23.5, 20.03, 16.25, 12.26, 9.6, 9.08, 9.05],
  [6.2, 28.81, 29.06, 28.9, 27.71, 24.98, 21.61, 18.03, 13.76, 10.5, 9.63, 9.27],
  [8, 28.1, 28.35, 28.43, 27.39, 25.43, 22.31, 18.81, 14.36, 10.8, 9.86, 9.5],
  [10, 27.39, 27.5, 27.31, 26.83, 24.99, 22.26, 18.77, 14.51, 11.02, 10.07, 9.73],
  [12, 25.24, 25.28, 25.23, 25.1, 23.96, 21.75, 18.57, 14.62, 11.18, 10.2, 9.86],
  [13.8, 23.34, 23.38, 23.45, 23.28, 22.88, 21.17, 18.19, 14.19, 10.9, 10.04, 9.76],
  [15.2, 21.61, 21.65, 21.8, 21.77, 21.59, 20.49, 17.71, 13.77, 10.68, 9.9, 9.67],
  [16.4, 20.46, 20.48, 20.56, 20.63, 20.53, 19.78, 17.36, 13.49, 10.55, 9.84, 9.59],
  [18, 17.58, 17.58, 17.63, 17.73, 17.71, 17.74, 16.41, 13.51, 10.56, 9.73, 9.49],
  [19.6, 15.06, 15.04, 15.08, 15.16, 15.24, 15.26, 14.65, 12.86, 10.66, 9.84, 9.39],
  [21.2, 13.11, 13.09, 13.13, 13.21, 13.33, 13.38, 13.56, 12.12, 10.1, 9.51, 9.28],
  [22.6, 10.24, 10.23, 10.26, 10.33, 10.47, 10.62, 11.07, 10.8, 9.07, 8.54, 8.59],
  [23.7, 8.12, 8.12, 8.16, 8.22, 8.3, 8.49, 8.85, 9.57, 8.66, 8.2, 8.04],
  [24.15, 7.14, 7.15, 7.19, 7.24, 7.3, 7.47, 7.77, 8.62, 8.35, 7.99, 7.82],
  [24.6, 6.19, 6.21, 6.25, 6.3, 6.36, 6.51, 6.76, 7.61, 7.94, 7.68, 7.6],
  [24.9, 5.6, 5.64, 5.69, 5.74, 5.8, 5.94, 6.19, 6.99, 7.6, 7.43, 7.45],
  [25.2, 4.86, 4.9, 4.96, 5.02, 5.08, 5.2, 5.42, 6.11, 7.17, 7.09, 7.25],
  [25.55, 3.6, 3.62, 3.68, 3.74, 3.8, 3.9, 4.1, 4.7, 5.8, 6.2, 6.7],
  [25.8, 2, 2.02, 2.05, 2.1, 2.15, 2.25, 2.45, 3, 4.1, 4.65, 5],
  [25.95, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
];
const FOOT = 2;
export const TOP = 25.95;

/** The table made fine enough to be read along straight lines. */
const FINE = { ways: 60, heights: 120 };
let fine: number[][] | undefined;
function table(): number[][] {
  const lines = NOSE.map(([, ...row]) => spline(row.map((r, i): Point => [WAYS[i], r]), true));
  return Array.from({ length: FINE.ways + 1 }, (_, i) => {
    const up = spline(NOSE.map(([h], k): Point => [h, lines[k]((90 * i) / FINE.ways)]));
    return Array.from({ length: FINE.heights + 1 }, (_, k) => Math.max(up(FOOT + ((TOP - FOOT) * k) / FINE.heights), 0));
  });
}

function reach(way: number, h: number): number {
  fine ??= table();
  const [u, v] = [(way / 90) * FINE.ways, Math.min(Math.max((h - FOOT) / (TOP - FOOT), 0), 1) * FINE.heights];
  const [i, k] = [Math.min(Math.floor(u), FINE.ways - 1), Math.min(Math.floor(v), FINE.heights - 1)];
  const at = (row: number[]): number => row[k] + (row[k + 1] - row[k]) * (v - k);
  return at(fine[i]) + (at(fine[i + 1]) - at(fine[i])) * (u - i);
}

const RADIANS = Math.PI / 180;
/** The point of the skin on the right side that lies `way` degrees round from straight ahead. */
const round = (way: number, h: number): Spot => [AXIS - reach(way, h) * Math.cos(way * RADIANS), reach(way, h) * Math.sin(way * RADIANS), h];

/** Where a value that grows with `t` is zero. */
function zero(value: (t: number) => number, from: number, to: number): number {
  let [low, high] = [from, to];
  for (let i = 0; i < 22; i++) {
    const t = (low + high) / 2;
    if (value(t) < 0) low = t;
    else high = t;
  }
  return (low + high) / 2;
}

/** Half the width of the body so high up, behind the cab. */
export const wide = (h: number): number => reach(90, h);

/** Points of the skin, as seen from ahead, from either side and from above. */
export function ahead(a: number, h: number): Spot {
  const [d] = round(zero((way) => reach(way, h) * Math.sin(way * RADIANS) - Math.abs(a), 0, 75), h);
  return [d, a, h];
}
export function beside(d: number, h: number, s: 1 | -1 = 1): Spot {
  return [d, s * (d < AXIS ? round(zero((way) => round(way, h)[0] - d, 0, 90), h)[1] : wide(h)), h];
}
export function above(d: number, a: number): Spot {
  const [out, way] = [Math.hypot(Math.max(AXIS - d, 0), a), Math.atan2(Math.abs(a), Math.max(AXIS - d, 0)) / RADIANS];
  return [d, a, zero((h) => out - reach(way, h), 12, TOP)];
}

/** A measured point brought exactly onto the skin: along the train where that faces forwards, and across it where it faces sideways. */
export function snapped([d, a, h]: Spot): Spot {
  return Math.abs(a) < 0.3 * (AXIS - d) ? ahead(a, h) : beside(d, h, a < 0 ? -1 : 1);
}

/** Which way the skin faces at a point of it, as an arrow (backwards, to the right, up). */
export function facing([d, a, h]: Spot): Spot {
  const [out, way] = [Math.hypot(AXIS - d, a), Math.atan2(Math.abs(a), AXIS - d) / RADIANS];
  const turn = (reach(Math.min(way + 1, 90), h) - reach(Math.max(way - 1, 0), h)) / (Math.min(way + 1, 90) - Math.max(way - 1, 0)) / RADIANS / out;
  const [cos, sin] = [Math.cos(way * RADIANS), Math.sin(way * RADIANS)];
  const n: Spot = [-(cos + turn * sin), Math.sign(a || 1) * (sin - turn * cos), -(reach(way, h + 0.15) - reach(way, h - 0.15)) / 0.3];
  const long = Math.hypot(...n);
  return n.map((v) => v / long) as Spot;
}

/** Halfway along the body, from which `x` is counted forwards. */
export const X = (d: number): number => 63.2 - d;
/** Where the cab ends on the roof, and the wall at the rear end. */
export const [CAB_END, REAR] = [28, 128.3];
/** The gutter, above which the side leans over into the roof. */
export const GUTTER = 21.1;
/** Lower edges of the skin as (d, height): under the nose, over the two trucks and between them. */
const EDGE: Point[] = [[-3, 2.4], [10.5, 2.4], [18.2, 3.75], [20.3, 6.5], [41.8, 6.5], [43.6, 2.8], [86, 2.8], [89, 6.5], [107.9, 6.5], [110.2, 3.3], [REAR, 3.3]];

export function low(d: number): number {
  const i = Math.max(EDGE.findIndex(([at]) => at >= d), 1);
  const [[d0, h0], [d1, h1]] = [EDGE[i - 1], EDGE[i]];
  return h0 + ((h1 - h0) * (d - d0)) / (d1 - d0);
}

const HEIGHTS = [2.4, 2.9, 3.5, 4.1, 4.6, 5.2, 5.8, 6.5, 7.3, 8.2, 9.2, 10.2, 11, 11.7, 12.4, 13.2, 14.2, 15.2, 16, 16.7, 17.5, 18.4, 19.3, 20.2, GUTTER];
const OVER = [21.7, 22.3, 22.9, 23.4, 23.9, 24.4, 24.8, 25.2, 25.4, 25.55, 25.7, 25.8, 25.88, TOP];
const AROUND = [0, 3, 6, 9, 11, 13, 15, 17.5, 20, 23, 26, 30, 34, 38, 42, 46, 50, 54, 60, 67, 74, 82, 90];

/** A row of points round the nose, from its rear on the right side to that on the left. */
const whole = (right: Spot[]): Spot[] => [...[...right].reverse(), ...right.slice(1).map(([d, a, h]): Spot => [d, -a, h])];

/** Where the skin is cut off higher up than under the nose, the rows below this height come closer together. */
const KNEE = 8.2;
const lifted = (h: number, d: number): number => (h < KNEE ? KNEE - ((KNEE - h) * (KNEE - low(d))) / (KNEE - HEIGHTS[0]) : h);

/** The skin of the nose and the cab up to its crown, as rows that follow each other upwards. */
export const cab = (): Spot[][] =>
  [...HEIGHTS, ...OVER].map((h) => whole([
    ...AROUND.map((way) => {
      let up = h;
      for (let i = 0; i < 8; i++) up = lifted(h, round(way, up)[0]);
      return round(way, up);
    }),
    [CAB_END, wide(lifted(h, CAB_END)), lifted(h, CAB_END)],
  ]));

/** The wall behind it on one side, up to the gutter. On the right it begins at the rear, on the left at the cab. */
export function wall(s: 1 | -1): Spot[][] {
  const along = [CAB_END, ...EDGE.slice(4).map(([d]) => d)];
  if (s > 0) along.reverse();
  return HEIGHTS.map((h) => along.map((d): Spot => [d, s * wide(lifted(h, d)), lifted(h, d)]));
}

/** Half of the plan of the skin so high up and so far inside it, as (d, a) from the tip to where it is cut off. Its points are as many whatever the height. */
export function plan(h: number, inside: number, to: number): Point[] {
  const side: Point = [to, beside(to, h)[1] - inside];
  return AROUND.slice(0, -1).map((way): Point => {
    const [out, turn] = [reach(way, h) - inside, way * RADIANS];
    return AXIS - out * Math.cos(turn) < to ? [AXIS - out * Math.cos(turn), out * Math.sin(turn)] : side;
  });
}
