import { HEADROOM } from '../conflict';
import { type Trace, pieceTrace } from '../layout';
import { LEVEL, getDef } from '../pieces';
import { ABOVE, type Bedding, STEP, type Wanted, isOnGround, onStep } from './bedding';
import { type Web, beyond } from './web';

/**
 * How high each joint comes to lie: no lower than it wants to be, and no higher
 * than it has to be for its neighbours, as plain track climbs only so steeply
 * and a line needs room above the one that it passes over.
 */

/** Another joint that is no lower than this one less so much. If that is less than nothing, it lies so much higher. */
interface Hold {
  joint: number;
  less: number;
}

export type Holds = readonly (readonly Hold[])[];

/** Lines that are nearer to each other than this, seen from above, and at least so far from each other in height, pass one over the other. */
const [NEAR, OVER] = [20, HEADROOM - 0.5];

/**
 * All that the joints ask of each other as long as nobody lays the track anew.
 * Plain track may climb and fall by `grade` for every millimetre, or as steeply
 * as it has been laid.
 */
export function holdsOf(web: Web, { joints, hung }: Pick<Bedding, 'joints' | 'hung'>, grade: number): Holds {
  const { heights, spans } = web;
  const holds: Hold[][] = Array.from(heights, () => []);
  const hold = (by: number, joint: number, less: number): void => void holds[by].push({ joint, less });
  for (const { from, to, len } of spans) {
    const [low, high] = heights[from] <= heights[to] ? [from, to] : [to, from];
    const own = heights[high] - heights[low];
    const most = Math.max(Math.min(Math.floor((grade * len) / STEP + 1e-6) * STEP, LEVEL), own);
    const isInAir = own > 0.01 && (joints[low] === ABOVE || joints[high] === ABOVE);
    hold(high, low, isInAir ? own : most);
    // what climbs to where it stands on piers stays as steep as it is, and does not dip
    hold(low, high, isInAir && joints[high] === ABOVE && !hung.has(high) ? 0 : most);
  }
  passing(web, hold);
  return holds;
}

/** A line keeps clear of the one that it passes over, if it did so until now. */
function passing(web: Web, hold: (by: number, joint: number, less: number) => void): void {
  const { pieces, heights } = web;
  const traces = pieces.map(pieceTrace);
  const [low, top] = [Math.min, Math.max].map((most) => traces.map(({ heights: all }) => most(...all)));
  const ends = pieces.map(({ def }, i) => [...new Set(getDef(def).ports.map((_, port) => web.jointAt(i, port)))]);
  for (let i = 0; i < pieces.length; i++) {
    for (let j = 0; j < i; j++) {
      // most of them are as high as each other
      if (top[i] - low[j] < OVER && top[j] - low[i] < OVER) continue;
      const [a, b] = [traces[i], traces[j]];
      if ((a.cx - b.cx) ** 2 + (a.cy - b.cy) ** 2 > (a.radius + b.radius + NEAR) ** 2) continue;
      const apart = heightBetween(a, b);
      if (!Number.isFinite(apart) || Math.abs(apart) < OVER) continue;
      const [upper, lower] = apart > 0 ? [i, j] : [j, i];
      const room = HEADROOM + (getDef(pieces[upper].def).depth ?? 0);
      const gaps = ends[upper].flatMap((high) => ends[lower].map((low) => ({ high, low, gap: heights[high] - heights[low] })));
      // where both of them climb, some of their ends are nearer to each other than they are where they pass
      const isClear = gaps.every(({ gap }) => gap >= room);
      const spare = Math.max(Math.abs(apart) - room, 0);
      for (const { high, low, gap } of gaps) hold(low, high, -(isClear ? room : gap - spare));
    }
  }
}

/** How much higher one line is than another where they come near to each other, at least. Infinity if they do not. Every other spot of a trace is near enough to the next. */
function heightBetween(a: Trace, b: Trace): number {
  let least = Infinity;
  for (let i = 0; i < a.heights.length; i += 2) {
    for (let j = 0; j < b.heights.length; j += 2) {
      const apart = a.heights[i] - b.heights[j];
      if (Math.abs(apart) >= Math.abs(least)) continue;
      const [dx, dy] = [a.points[2 * i] - b.points[2 * j], a.points[2 * i + 1] - b.points[2 * j + 1]];
      if (dx * dx + dy * dy < NEAR * NEAR) least = apart;
    }
  }
  return least;
}

/** So much more or less does not count: ground that somebody has levelled is hardly ever quite level. */
const AS_GOOD = 0.5;

/** The same wishes, but for joints on such ground that are as good as level with each other: they want to be quite level. They go by what stays as high as it is, and otherwise by the highest of them. */
export function evened({ heights, leading }: Web, { wishes, levelled }: Pick<Wanted, 'wishes' | 'levelled'>): Float64Array {
  const even = wishes.slice();
  const stays = Array.from(wishes, (z, joint) => Math.abs(z - heights[joint]) < 1e-6);
  const seen = Uint8Array.from(stays, Number);
  const order = Array.from(wishes, (_, joint) => joint).filter((joint) => stays[joint] || levelled[joint]);
  for (const first of order.sort((a, b) => Number(stays[b]) - Number(stays[a]) || wishes[b] - wishes[a])) {
    if (seen[first] && !stays[first]) continue;
    seen[first] = 1;
    const run = [first];
    for (const joint of run) {
      for (const span of leading[joint]) {
        const next = beyond(span, joint);
        if (seen[next] || !levelled[next] || Math.abs(wishes[next] - wishes[first]) > AS_GOOD) continue;
        seen[next] = 1;
        even[next] = wishes[first];
        run.push(next);
      }
    }
  }
  return even;
}

/** Nothing on a table is ever as high as this. */
const TOO_HIGH = 600;

/** The least heights that are no lower than the wishes, and with which all holds. Null if there are none. */
export function least(wishes: Float64Array, holds: Holds): Float64Array | null {
  const heights = wishes.slice();
  // the highest first: most of the others have to follow those only once
  const waiting = Array.from(heights, (_, joint) => joint).sort((a, b) => heights[b] - heights[a]);
  const waits = new Uint8Array(heights.length).fill(1);
  for (const by of waiting) {
    waits[by] = 0;
    for (const { joint, less } of holds[by]) {
      const z = heights[by] - less;
      if (z <= heights[joint] + 1e-6) continue;
      if (z > TOO_HIGH) return null;
      heights[joint] = z;
      if (!waits[joint]) waiting.push(joint);
      waits[joint] = 1;
    }
  }
  return heights;
}

/** The last piece of a slope may be so much steeper than the others. */
const STEEPER = 1.1;

/** A slope that would come to its end a hair above the table comes down to it, or a whole station might stand that little bit too high. */
export const settled = ({ leading }: Web, { wishes }: Pick<Wanted, 'wishes'>, heights: Float64Array, grade: number): Float64Array =>
  heights.map((z, joint) => (z > AS_GOOD || wishes[joint] > 0 || leading[joint].some((span) => heights[beyond(span, joint)] > grade * STEEPER * span.len) ? z : 0));

/** How deep a dip may come down towards the ground, as a part of all the way there, and still go straight across, and from where on it is left as it is. */
const [SHALLOW, DEEP] = [0.4, 2 / 3];

/**
 * Where a line comes down between two hills, and is still far up in the air
 * where it begins to climb again, it had better go straight across.
 */
export function across({ heights: was, leading }: Web, { floor }: Pick<Wanted, 'floor'>, heights: Float64Array): Float64Array {
  // as with water: how high it would stand in every dip that it cannot run out of
  const filled = new Float64Array(heights.length).fill(Infinity);
  const waiting: number[] = [];
  heights.forEach((z, joint) => {
    const isOpen = isOnGround(z, floor[joint]) || Math.abs(z - was[joint]) < 0.01 || leading[joint].length < 2;
    if (!isOpen) return;
    filled[joint] = z;
    waiting.push(joint);
  });
  for (const joint of waiting) {
    for (const span of leading[joint]) {
      const next = beyond(span, joint);
      const z = Math.max(filled[joint], heights[next]);
      if (z >= filled[next] - 1e-6) continue;
      filled[next] = z;
      waiting.push(next);
    }
  }
  const isUnder = (joint: number): boolean => Number.isFinite(filled[joint]) && filled[joint] > heights[joint] + 0.01;
  const level = heights.slice();
  const seen = new Set<number>();
  heights.forEach((_, first) => {
    if (seen.has(first) || !isUnder(first)) return;
    const dip = [first];
    seen.add(first);
    for (const joint of dip) {
      for (const span of leading[joint]) {
        const next = beyond(span, joint);
        if (seen.has(next) || !isUnder(next)) continue;
        seen.add(next);
        dip.push(next);
      }
    }
    // the deepest spot of it, and how much of the way down to the ground that is
    const deepest = dip.reduce((a, b) => (heights[b] < heights[a] ? b : a));
    const part = (filled[deepest] - heights[deepest]) / (filled[deepest] - floor[deepest]);
    const share = Math.min(Math.max((DEEP - part) / (DEEP - SHALLOW), 0), 1);
    for (const joint of dip) level[joint] = onStep(heights[joint] + (filled[joint] - heights[joint]) * share);
  });
  return level;
}
