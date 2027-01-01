import { AS_IT_IS, QUARTER, type Soup, type Turn, both, boundsOf } from './soup';

/** Files do not agree on which way is up, and none of them says where the front of a train is. This has a guess, which somebody can put right afterwards. */

export type Axis = 0 | 1 | 2;

/** How the area of a model lies along an axis, slice by slice from the lower end to the upper one: all of it, and what faces that way or the other. */
function slices({ position, order }: Soup, axis: Axis, count: number): { all: Float64Array; facing: Float64Array } {
  const [all, facing] = [new Float64Array(count), new Float64Array(count)];
  let [low, high] = [Infinity, -Infinity];
  for (const corner of order) {
    low = Math.min(low, position[3 * corner + axis]);
    high = Math.max(high, position[3 * corner + axis]);
  }
  for (let i = 0; i < order.length; i += 3) {
    const [a, b, c] = [3 * order[i], 3 * order[i + 1], 3 * order[i + 2]];
    const [u, v] = [[0, 1, 2].map((k) => position[b + k] - position[a + k]), [0, 1, 2].map((k) => position[c + k] - position[a + k])];
    const across = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
    const middle = (position[a + axis] + position[b + axis] + position[c + axis]) / 3;
    const slice = Math.min(Math.floor(((middle - low) / (high - low || 1)) * count), count - 1);
    all[slice] += Math.hypot(...across);
    facing[slice] += Math.abs(across[axis]);
  }
  return { all, facing };
}

/** How much one half of a model is unlike the other along an axis: nothing at all from the left of a train to its right, and a lot from its wheels to its roof. */
function unlike(soup: Soup, axis: Axis): number {
  const { all } = slices(soup, axis, 40);
  const sum = all.reduce((a, b) => a + b, 0);
  return all.reduce((off, area, i) => off + Math.abs(area - all[all.length - 1 - i]), 0) / (sum || 1);
}

/** What takes an axis to where up is. */
const TO_UP: Record<Axis, Turn> = { 0: QUARTER.over, 1: AS_IT_IS, 2: both(QUARTER.aside, both(QUARTER.aside, QUARTER.aside)) };
const UPSIDE_DOWN = both(QUARTER.aside, QUARTER.aside);

/** How long it is along each of its axes. */
function sizes(soup: Soup): [number, number, number] {
  const { min, max } = boundsOf(soup);
  return [max[0] - min[0], max[1] - min[1], max[2] - min[2]];
}

/** A turn to lay the longer of the two sides that it stands on along the track. */
const along = ([x, , z]: readonly number[]): Turn => (z > x ? QUARTER.round : AS_IT_IS);

const turned = (size: readonly number[], turn: Turn): number[] => [0, 1, 2].map((k) => Math.abs([0, 1, 2].reduce((sum, i) => sum + turn[3 * k + i] * size[i], 0)));

/** From its left to its right a vehicle is so much more alike than from its floor to its roof. */
const ALIKE = 0.4;
/** The ways in which a vehicle may have to be turned to stand on the track, the likeliest first. `up` is the axis that points up in files of its kind: always if that is `sure`, and else as a rule. */
export function waysUp(soup: Soup, up: Axis, sure: boolean): Turn[] {
  const size = sizes(soup);
  const longest = size.indexOf(Math.max(...size));
  const [a, b] = ([0, 1, 2] as Axis[]).filter((axis) => axis !== longest);
  const [first, second] = unlike(soup, a) > unlike(soup, b) ? [a, b] : [b, a];
  const isUp = up !== longest && (sure || up === first || unlike(soup, up) > ALIKE * unlike(soup, first));
  // there is no doubt about it if its file says so, and it looks like that as well
  const axes = sure && up === first ? [first] : isUp && up === second ? [second, first] : [first, second];
  const all = axes.flatMap((axis) => {
    const ways = [TO_UP[axis], both(TO_UP[axis], UPSIDE_DOWN)];
    if (axis === up) return ways;
    // a roof is wide, and the lowest that there is of a train is where its wheels touch the rails
    const { facing } = slices(soup, axis, 12);
    return facing[0] > facing[11] ? ways.reverse() : ways;
  });
  return all.map((way) => both(way, along(turned(size, way))));
}

/** How a thing has to be turned whose file has this axis for up. */
export const standing = (up: Axis): Turn => TO_UP[up];

/** How many millimetres of the real thing a unit of its file is likely to be, if the longest side of it is so many units long. Files are in metres, in millimetres, in centimetres, or have been made for a printer. */
export function unitOf(longest: number, isTrain: boolean, scale: number): number {
  // a vehicle is as long as this in metres, and what stands beside the track may be anything from a dog to a tower
  const [least, most] = isTrain ? [3, 42] : [0.3, 160];
  for (const unit of [1000, 1, 10, scale, 25.4, 304.8]) {
    const metres = (longest * unit) / 1000;
    if (metres >= least && metres <= most) return unit;
  }
  return ((isTrain ? 20 : 12) * 1000) / longest;
}
