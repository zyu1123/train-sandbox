import type { Lamp, Lamps } from './model';
import { STUFF, type Soup, boundsOf, pickedFrom, pieces, places } from './soup';

/**
 * Where the lamps are at the ends of a vehicle. Some models have lamps that are
 * made of something that shines. Most have them only painted on, or not at all,
 * and then there are two where most trains have them, wherever the front is there.
 */

/** Lamps of a model are no further than this from its end, as a part of its length. */
const NEAR_END = 0.2;
/** Where they are if nobody knows: so far to either side, as a part of the width, and at one of these heights. */
const [ASIDE, HEIGHTS, SIZE] = [0.29, [0.36, 0.31, 0.42, 0.26, 0.5], 0.75];
const MOST = 6;

/** What a model has that shines at one end of it. */
function shining(soup: Soup, half: number, way: 1 | -1): Lamp[] {
  const faces: number[] = [];
  for (let i = 0; i < soup.order.length; i += 3) if (soup.paint[4 * soup.order[i] + 3] === STUFF.lamp) faces.push(i / 3);
  if (!faces.length) return [];
  const own = pickedFrom(soup, faces);
  return pieces(own, places(own, 0.05))
    .map((piece) => boundsOf(own, piece))
    .map(({ min, max }) => ({ x: way > 0 ? max[0] : min[0], y: (min[1] + max[1]) / 2, z: (min[2] + max[2]) / 2, r: Math.max(max[1] - min[1], max[2] - min[2]) / 2 }))
    .filter(({ x, r }) => way * x > half * (1 - 2 * NEAR_END) && r < 4)
    .sort((a, b) => b.r - a.r)
    .slice(0, MOST)
    .map(({ x, y, z, r }): Lamp => [x, y, z, Math.min(Math.max(r, 0.35), 1.1)]);
}

/** How far out the surface is that somebody meets who comes along the track at this spot, if they meet any that is turned towards them and is no window. With `isAny` it may be whatever they meet. */
function surface({ position, order, paint }: Soup, way: 1 | -1, y: number, z: number, isAny = false): number | null {
  let [best, isGood] = [-Infinity, false];
  for (let i = 0; i < order.length; i += 3) {
    const [a, b, c] = [3 * order[i], 3 * order[i + 1], 3 * order[i + 2]];
    const [y1, z1, y2, z2] = [position[b + 1] - position[a + 1], position[b + 2] - position[a + 2], position[c + 1] - position[a + 1], position[c + 2] - position[a + 2]];
    const area = y1 * z2 - y2 * z1;
    if (Math.abs(area) < 1e-9) continue;
    const [py, pz] = [y - position[a + 1], z - position[a + 2]];
    const [u, v] = [(py * z2 - y2 * pz) / area, (y1 * pz - py * z1) / area];
    if (u < 0 || v < 0 || u + v > 1) continue;
    const [x1, x2] = [position[b] - position[a], position[c] - position[a]];
    const x = position[a] + u * x1 + v * x2;
    if (way * x <= best) continue;
    best = way * x;
    // how much of it is to be seen from the front
    const long = Math.hypot(area, z1 * x2 - z2 * x1, x1 * y2 - x2 * y1);
    isGood = isAny || (Math.abs(area) / long > 0.35 && paint[4 * order[i] + 3] !== STUFF.glass);
  }
  return isGood ? way * best : null;
}

function usual(soup: Soup, half: number, wide: number, high: number, way: 1 | -1): Lamp[] {
  for (const height of HEIGHTS) {
    const [y, z] = [height * high, ASIDE * wide];
    const [left, right] = [surface(soup, way, y, -z), surface(soup, way, y, z)];
    if (left === null || right === null || Math.abs(left - right) > 1 || way * left < half * 0.4) continue;
    return [[left, y, -z, SIZE], [right, y, z, SIZE]];
  }
  return [];
}

/** Where somebody has said that they are: so high above the rails, and so far from each other. One that is not is in the middle. */
export interface Spots {
  high: number;
  apart: number;
}
const placedAt = (soup: Soup, { high, apart }: Spots, way: 1 | -1): Lamp[] =>
  (apart < 2 * SIZE ? [0] : [-apart / 2, apart / 2]).flatMap((z) => {
    const x = surface(soup, way, high, z, true);
    return x === null ? [] : [[x, high, z, SIZE] as const];
  });

/** The lamps of a vehicle that stands on the rails with its middle at nought. */
export function lampsOf(soup: Soup, spots?: Spots): Lamps {
  const { min, max } = boundsOf(soup);
  const [half, wide, high] = [(max[0] - min[0]) / 2, max[2] - min[2], max[1]];
  const at = (way: 1 | -1): Lamp[] => {
    if (spots) return placedAt(soup, spots, way);
    const own = shining(soup, half, way);
    return own.length ? own : usual(soup, half, wide, high, way);
  };
  return { front: at(1), rear: at(-1) };
}
