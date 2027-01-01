import { type Point, type Spot, spline } from '../../kit/papered';
import { corner, edge, leaving } from '../../kit/rounded';

/**
 * The shape of a GG1, whose ends are alike, as are its sides. It is fitted to five photographs of 4935, the cameras of which were found at once with the
 * shape, and to the drawing of the works. Distances `d` run backwards from the face of the coupler, `a` from the middle to the right, heights from the
 * rail; what lies behind the middle is the same, turned round.
 */

/** Half the length over the couplers, half the width, and the lower edge of the skin. */
export const MIDDLE = 75.725;
export const HALF = 9.86;
export const FOOT = 8;

/** The plan of the lower body: how far it is from a point that stands so far behind the coupler, by ways round from straight ahead in degrees. */
const CENTRE = 20;
const plan = spline([[0, 16.83], [12, 16.5], [25, 15.05], [38, 12.89], [52, 11.23], [66, 10.43], [78, 10.05], [90, HALF], [102, 10.05]], true);
/** How much further back than its foot the front is at a height. */
const lean = (h: number): number => 0.0775 * (h - 13) + 0.0605 * Math.hypot(h - 13, 2) + 0.055;
/** The hood on it has the same front, which goes round to its sides on so short a way. */
const HOOD = { half: 5.98, round: 6.77, bend: 2.3, top: 24.74 };
const height = spline([[5, 18.85], [10.5, 19.02], [23, 20.16], [40, 21.28]]);
/** How high the shoulders are where they meet the hood; from there they fall outwards. They end within the cab. */
const shoulder = (d: number): number => height(Math.min(d, 44));

const share = (x: number): number => Math.min(Math.max(x, 0), 1);

function lower(d: number, a: number, h: number): number {
  const ahead = Math.max(CENTRE + lean(h) - d, 0);
  const wall = Math.hypot(a, ahead) - plan((Math.atan2(a, ahead) * 180) / Math.PI);
  // their edge is far rounder in front
  return edge(wall, (h - shoulder(d) + 0.382 * (a - 6.2)) / 1.07, 1.15 + 2.48 * share((18 - d) / 8));
}

function hood(d: number, a: number, h: number): number {
  const half = HOOD.half + 0.043 * (h - 20);
  const ahead = CENTRE - plan(0) + lean(h) + HOOD.round - d;
  const wall = ahead > 0 ? Math.hypot(ahead, a) * (1 - ((ahead / HOOD.round) ** HOOD.bend + (a / half) ** HOOD.bend) ** (-1 / HOOD.bend)) : a - half;
  return edge(wall, h - HOOD.top + 0.013 * a * a, 1.86);
}

/** The cab, whose front leans back and is drawn back towards its sides. */
function cab(d: number, a: number, h: number): number {
  const screen = (43.71 + 0.6 * (h - 24) + 0.435 * (Math.hypot(a, 2) - 7.76) - d) / 1.245;
  return edge(edge(a - HALF, h - 27.23 + 0.018 * a * a, 2.25), screen, 0.92);
}

/** How far outside the engine a point is. */
function outside([d, side, h]: Spot): number {
  const a = Math.abs(side);
  // the corner before the cab gets sharp on the outside, where its wall and the one below are one
  const round = (1.52 - 0.92 * share((a - 5) / 2)) * share((HALF - a) / 0.6);
  return corner(corner(lower(d, a, h), hood(d, a, h), 0.6), cab(d, a, h), round);
}

/** Points of the skin: on the front as seen from ahead, on the side as seen from there, on the top as seen from above. */
export const ahead = (a: number, h: number): Spot => leaving(outside, [60, a, h], [-1, 0, 0], 60);
export const beside = (d: number, h: number): Spot => leaving(outside, [d, 0, h], [0, 1, 0]);
export const above = (d: number, a: number): Spot => leaving(outside, [d, a, 12], [0, 0, 1]);
/** The point at a height that lies that way round from straight ahead, in degrees, as one sees it from the middle of the round front. */
export const round = (way: number, h: number): Spot => leaving(outside, [CENTRE, 0, h], [-Math.cos((way * Math.PI) / 180), Math.sin((way * Math.PI) / 180), 0]);

/** How much the skin looks up to the sky at one of its points, from 0 to 1. */
export function upward([d, a, h]: Spot): number {
  const here = outside([d, a, h]);
  const [back, out, up] = [outside([d + 0.02, a, h]) - here, outside([d, a + 0.02, h]) - here, outside([d, a, h + 0.02]) - here];
  return share((up / Math.hypot(back, out, up) - 0.12) / 0.75);
}

/** Heights of the lines round its foot; from the last of them one looks up by these degrees, near the front and at the cab, to where the skin bends. */
const LINES = [FOOT, 10, 12];
const LOOKS: Point[] = [[8, 11], [16, 22], [22, 33.4], [28, 36], [34, 38.7], [39, 41.5], [44, 44], [47.5, 50], [50.5, 56], [54, 58], [57.5, 59.5], [61, 61], [65.2, 65], [71.4, 71], [80, 80], [90, 90]];
/** Distances of its sections, close to each other in the front of the cab, and from the last of them on ways round the front. */
const SECTIONS = [MIDDLE, 47, 45.6, 44.8, 44.2, 43.6, 43, 42.4, 41.8, 41.2, 40.5, 39.5, 37.5, 33, 28, 23, 19, 16, 14, 12.2];
const WAYS = [80, 70, 61, 53, 45, 37, 29, 21, 13, 6, 0];

/** The right side of the skin from the middle to the front, as lines that follow each other upwards. */
export function skin(): Spot[][] {
  const along = (h: number, look: Point | null): Spot[] => {
    const from = (d: number, way: number): Spot => {
      const up = look ? ((look[0] + (look[1] - look[0]) * share((d - 12) / 27)) * Math.PI) / 180 : 0;
      return leaving(outside, [d, 0, h], [-Math.cos(way) * Math.cos(up), Math.sin(way) * Math.cos(up), Math.sin(up)]);
    };
    return [...SECTIONS.map((d) => from(d, Math.PI / 2)), ...WAYS.map((way) => from(SECTIONS[SECTIONS.length - 1], (way * Math.PI) / 180))];
  };
  return [...LINES.map((h) => along(h, null)), ...LOOKS.map((look) => along(LINES[LINES.length - 1], look))];
}
