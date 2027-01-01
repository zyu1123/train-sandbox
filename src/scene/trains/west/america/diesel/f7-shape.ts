import { type Point, type Spot, spline } from '../../kit/papered';
import { corner, edge, leaving } from '../../kit/rounded';

/**
 * The shape of an F7, measured with three cameras fitted at once to photographs of 347C, which stands in a museum in California; a fourth one
 * looks down on 300 from a viaduct. Distances `d` run backwards from the face of the front coupler, `a` from the middle to the right, heights from the rail.
 */

/** The nose is known by how far its skin is from an upright line that stands `d` behind the coupler, and above the height `h` from that point of it. */
const AXIS = { d: 11.5, h: 13 };
/** Ways round from straight ahead, in degrees. */
const WAYS = [0, 15, 30, 45, 60, 75, 90];
/** Those distances for each of the ways, first at heights below that point and then for degrees that one looks up from it. */
const NOSE: [rise: number, ...number[]][] = [
  [-5.4, 10.3, 10.44, 10.57, 10.6, 10.41, 9.78, 9.36],
  [-2.7, 10.02, 10.08, 10.23, 10.42, 10.39, 9.77, 9.38],
  [0, 9.64, 9.61, 9.76, 10.14, 10.29, 9.72, 9.38],
  [15, 9.64, 9.6, 9.94, 10.38, 10.6, 10.1, 9.72],
  [30, 10.11, 10.21, 10.54, 10.95, 11.48, 10.85, 10.65],
  [45, 10.57, 11.11, 11.16, 11.3, 11.37, 10.84, 10.69],
  [60, 10.69, 10.86, 10.69, 10.6, 10.4, 10.25, 10.43],
  [75, 10.29, 10.12, 10.06, 10.05, 9.91, 9.9, 10.03],
  [90, 9.62, 9.62, 9.62, 9.62, 9.62, 9.62, 9.62],
];
/** So many millimetres of the skin are one degree. */
const DEGREE = (Math.PI * 9.3) / 180;
/** The table made fine enough to be read along straight lines: `ways` by `rises` steps. */
const FINE = { ways: 30, rises: 40 };
const [FOOT, TOP] = [NOSE[0][0], 90 * DEGREE];

let fine: number[][] | undefined;
function table(): number[][] {
  const lines = NOSE.map(([, ...row]) => spline(row.map((r, i): Point => [WAYS[i], r]), true));
  const rises = NOSE.map(([rise]) => (rise > 0 ? rise * DEGREE : rise));
  return Array.from({ length: FINE.ways + 1 }, (_, i) => {
    const up = spline(rises.map((rise, k): Point => [rise, lines[k]((90 * i) / FINE.ways)]));
    return Array.from({ length: FINE.rises + 1 }, (_, k) => up(FOOT + ((TOP - FOOT) * k) / FINE.rises));
  });
}

function reach(way: number, rise: number): number {
  fine ??= table();
  const [u, v] = [(way / 90) * FINE.ways, Math.min(Math.max((rise - FOOT) / (TOP - FOOT), 0), 1) * FINE.rises];
  const [i, k] = [Math.min(Math.floor(u), FINE.ways - 1), Math.min(Math.floor(v), FINE.rises - 1)];
  const at = (row: number[]): number => row[k] + (row[k + 1] - row[k]) * (v - k);
  return at(fine[i]) + (at(fine[i + 1]) - at(fine[i])) * (u - i);
}

/** Half the width over the sides, and the arc that the roof is a part of: its middle and its radius. */
export const HALF = 9.37;
const ROOF = { h: 9.75, r: 17 };

/** How far outside the body behind the cab a point is. */
const fromBody = (a: number, h: number): number => edge(Math.abs(a) - HALF, h > ROOF.h ? Math.hypot(a, h - ROOF.h) - ROOF.r : -ROOF.r, 0.9);

/** Where the plane of the windscreens stands: they lean back, and meet in a blunt edge in the middle. */
export const screen = (a: number, h: number): number => -3.2 + 0.345 * Math.hypot(a, 0.3) + 0.604 * h;

function fromNose(d: number, a: number, h: number): number {
  const [ahead, up] = [Math.max(AXIS.d - d, 0), h - AXIS.h];
  const [flat, way] = [Math.hypot(a, ahead), (Math.atan2(Math.abs(a), ahead) * 180) / Math.PI];
  if (up <= 0) return flat - reach(way, up);
  return Math.hypot(flat, up) - reach(way, ((Math.atan2(up, flat) * 180) / Math.PI) * DEGREE);
}

/** How far outside the engine a point is. The windscreens stand on the nose with hardly a round, which grows where they pass into the sides. */
function outside([d, a, h]: Spot): number {
  const cab = Math.max(edge(fromBody(a, h), (screen(a, h) - d) / 1.218, 1.3), 18 - h);
  const round = 0.5 + 1.2 * Math.min(Math.max((Math.abs(a) - 5) / 3, 0), 1);
  return Math.max(corner(fromNose(d, a, h), cab, round), Math.abs(a) - HALF - 0.02);
}

/** Behind this distance the body is the same all along. */
export const STRAIGHT = 17;

/** Points of the skin, `off` it: on the front as seen from ahead, and on the top as seen from above. */
export const ahead = (a: number, h: number, off = 0): Spot => leaving(outside, [STRAIGHT, a, h], [-1, 0, 0]).map((v, i) => v - (i ? 0 : off)) as Spot;
export const above = (d: number, a: number, off = 0): Spot => leaving(outside, [d, a, 12], [0, 0, 1]).map((v, i) => v + (i === 2 ? off : 0)) as Spot;

/** Lower edge of the skin. */
export const SKIRT = 7.6;
/** Heights of lines round the front, and then degrees that one looks up from the end of the straight body to further ones. */
const LINES = [SKIRT, 8.4, 9.2, 10.2, 11.2, 12.2];
const LOOKS = [0, 6, 12, 18, 24, 29, 34, 38, 41.5, 44.5, 46.5, 48, 49.5, 51, 52.5, 54.5, 57, 59.5, 62, 64.5, 67, 69.5, 72, 74, 76, 78.5, 82, 86, 90];
/** Ways round the front, where they are most needed on the nose and on the corners of the cab. */
const LOW = [0, 3, 6, 9, 12, 15, 18, 21, 24, 27, 30, 33, 36, 39, 42, 45, 49, 55, 66, 90];
const HIGH = [0, 3.5, 8, 13, 18, 23, 28, 33, 38, 43, 48, 53, 57, 61, 65, 69, 73, 78, 84, 90];

let half: Spot[][] | undefined;
/** The skin of the front as lines that follow each other upwards, each from the middle to the right side. */
export function front(): Spot[][] {
  const round = (h: number, look: number): Spot[] => LOW.map((low, i) => {
    const share = Math.min(Math.max((look - 18) / 26, 0), 1);
    const [way, up] = [low + (HIGH[i] - low) * share, look].map((v) => (v * Math.PI) / 180);
    return leaving(outside, [STRAIGHT, 0, h], [-Math.cos(way) * Math.cos(up), Math.sin(way) * Math.cos(up), Math.sin(up)]);
  });
  half ??= [...LINES.map((h) => round(h, 0)), ...LOOKS.map((look) => round(AXIS.h, look))];
  return half;
}
