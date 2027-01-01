import { STUFF, type Soup, boundsOf } from './soup';

/** Which end of a vehicle is its front. No file says it, so this has a guess, which somebody can put right afterwards. */

/** Whoever looks along the track at one end of it does so through so many holes from side to side, and as many from its floor to its roof. */
const HOLES = 28;
/** Those are at these parts of its height: below there are wheels, and above whatever stands on the roof. */
const [FLOOR, ROOF] = [0.3, 0.82];
/** Nobody looks further along it than so many millimetres. */
const FAR = 60;
/** A nose, or a boiler with a cab behind it, goes back by so much more than the wall at the other end. */
const NOSE = 3;
/** Where people walk from one vehicle to the next, something as wide as this part of the wall stands out in the middle by so much, and the wall is as good as flat. */
const [NARROW, GANGWAY, FLAT] = [0.18, 0.7, 0.4];
/** Where all of that is the same at both ends, the driver sits where there is so many times the glass, no further from the end than this part of the half. */
const [GLASS, NEAR] = [1.6, 0.7];
/** Glass is counted if this much of it is turned that way. */
const FACING = 0.35;

/** What an end looks like, by how far back whatever lies behind each of the holes is: how far on the average, and whether people walk through there. */
function endBy(depths: Float64Array): { back: number; hasGangway: boolean } {
  /** Those from here to there as seen from the middle, in parts of the whole width, the nearest first. */
  const seen = (from: number, to: number): Float64Array =>
    depths
      .filter((depth, hole) => {
        const aside = Math.abs(((hole % HOLES) + 0.5) / HOLES - 0.5);
        return depth < Infinity && aside >= from && aside < to;
      })
      .sort();
  const at = (list: Float64Array, part: number): number => list[Math.floor(list.length * part)] ?? 0;
  const [all, inner, outer] = [seen(0, 1), seen(0, NARROW / 2), seen(0.25, 0.42)];
  return {
    // a few things may stick out of it, which do not count
    back: all.reduce((sum, depth) => sum + Math.min(depth, FAR), 0) / (all.length || 1) - at(all, 0.1),
    hasGangway: at(outer, 0.5) - at(inner, 0.5) > GANGWAY && at(outer, 0.8) - at(outer, 0.2) < FLAT,
  };
}

/** 1 if the front of a vehicle that stands on the track is where x is greater, -1 if it is at the other end, and 0 if they are much the same. */
export function frontOf(soup: Soup): 1 | -1 | 0 {
  const { position, order, paint } = soup;
  const { min, max } = boundsOf(soup);
  const [middle, long] = [(min[0] + max[0]) / 2, (max[0] - min[0]) / 2];
  const [bottom, high] = [min[1] + FLOOR * (max[1] - min[1]), ((ROOF - FLOOR) * (max[1] - min[1])) / HOLES];
  const wide = (max[2] - min[2]) / HOLES;
  const [ahead, behind] = [new Float64Array(HOLES * HOLES).fill(Infinity), new Float64Array(HOLES * HOLES).fill(Infinity)];
  let [glassAhead, glassBehind] = [0, 0];
  /** The first and the last of the holes that something can be seen through that reaches so far from here, one way and the other. */
  const reach = (at: number, one: number, two: number, size: number): [number, number] => [
    Math.max(Math.ceil((at + Math.min(0, one, two)) / size - 0.5), 0),
    Math.min(Math.floor((at + Math.max(0, one, two)) / size - 0.5), HOLES - 1),
  ];
  for (let i = 0; i < order.length; i += 3) {
    const [a, b, c] = [3 * order[i], 3 * order[i + 1], 3 * order[i + 2]];
    const [x, y, z] = [position[a], position[a + 1], position[a + 2]];
    const [x1, y1, z1] = [position[b] - x, position[b + 1] - y, position[b + 2] - z];
    const [x2, y2, z2] = [position[c] - x, position[c + 1] - y, position[c + 2] - z];
    const area = y1 * z2 - y2 * z1;
    if (Math.abs(area) < 1e-9) continue;
    if (paint[4 * order[i] + 3] === STUFF.glass && Math.abs(area) > FACING * Math.hypot(area, z1 * x2 - z2 * x1, x1 * y2 - x2 * y1)) {
      const out = x + (x1 + x2) / 3 - middle;
      if (out > NEAR * long) glassAhead += Math.abs(area);
      else if (out < -NEAR * long) glassBehind += Math.abs(area);
    }
    const [low, left] = [y - bottom, z - min[2]];
    const [lowest, highest] = reach(low, y1, y2, high);
    const [first, last] = reach(left, z1, z2, wide);
    for (let j = lowest; j <= highest; j++) {
      for (let k = first; k <= last; k++) {
        const [py, pz] = [(j + 0.5) * high - low, (k + 0.5) * wide - left];
        const [u, v] = [(py * z2 - y2 * pz) / area, (y1 * pz - py * z1) / area];
        if (u < 0 || v < 0 || u + v > 1) continue;
        const at = x + u * x1 + v * x2;
        const hole = j * HOLES + k;
        ahead[hole] = Math.min(ahead[hole], max[0] - at);
        behind[hole] = Math.min(behind[hole], at - min[0]);
      }
    }
  }
  const [one, other] = [endBy(ahead), endBy(behind)];
  if (Math.abs(one.back - other.back) > NOSE) return one.back > other.back ? 1 : -1;
  if (one.hasGangway !== other.hasGangway) return one.hasGangway ? -1 : 1;
  if (glassAhead > GLASS * glassBehind) return 1;
  return glassBehind > GLASS * glassAhead ? -1 : 0;
}
