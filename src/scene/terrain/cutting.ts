import type { Board } from '../../core/board';
import { CELL } from '../../core/terrain/field';
import { type Cut, heightIn } from '../../core/terrain/ground';
import { seenFromGate } from '../../core/terrain/shape';
import { RIM } from '../ground';
import { mesher } from './mesher';
import { slantOf } from './portals';

/** The squares of the ground that a portal stands in: one half of each is before it, and the other behind. */

/** Within a bore the earth over a portal begins at this height above the track, where the arch is closed. */
const OVER_BORE = 47;
/** The earth stands so far behind the plane of the portal. */
const SET_BACK = 0.8;
/** The opening in the wall of a portal reaches a little less far down than this below the track. */
const SILL = 1.5;

type Corner = readonly [x: number, y: number, z: number];

/** What is left of a flat polygon where this is not less than nothing. */
function clipped(polygon: readonly Corner[], off: (corner: Corner) => number): Corner[] {
  return polygon.flatMap((here, i) => {
    const next = polygon[(i + 1) % polygon.length];
    const [a, b] = [off(here), off(next)];
    const kept = a >= 0 ? [here] : [];
    if (a >= 0 === b >= 0) return kept;
    const part = a / (a - b);
    return [...kept, here.map((v, axis) => v + (next[axis] - v) * part) as unknown as Corner];
  });
}

/** A square that a portal stands in: the ground before it, the one behind it, and the earth that shows between the two. */
export function divide(cut: Cut, { west, east, south, north }: Board): void {
  const { a, b, gate, front, back } = cut;
  const [x0, y0] = [a * CELL, b * CELL];
  const before = ([x, y]: Corner): number => seenFromGate(gate, x, y)[0];
  const sides = [([x]: Corner) => x - west - RIM, ([x]: Corner) => east - RIM - x, ([, y]: Corner) => y - south - RIM, ([, y]: Corner) => north - RIM - y];
  for (const [heights, out] of [[front, 1], [back, -1]] as const) {
    const [sw, se, nw, ne] = heights.map((z, i): Corner => [x0 + (i & 1) * CELL, y0 + (i >> 1) * CELL, z]);
    const halves = Math.abs(sw[2] - ne[2]) <= Math.abs(se[2] - nw[2]) ? [[sw, se, ne], [sw, ne, nw]] : [[sw, se, nw], [se, ne, nw]];
    for (const half of halves) {
      const [p, q, r] = half;
      const [ux, uy, uz, vx, vy, vz] = [q[0] - p[0], q[1] - p[1], q[2] - p[2], r[0] - p[0], r[1] - p[1], r[2] - p[2]];
      const facing = [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx] as const;
      const left = [(corner: Corner) => before(corner) * out, ...sides].reduce<Corner[]>(clipped, half);
      const numbers = left.map((corner) => mesher.corner(...corner, ...facing));
      for (let i = 2; i < numbers.length; i++) mesher.triangle(numbers[0], numbers[i - 1], numbers[i]);
    }
  }
  skirt(cut, { west, east, south, north });
}

/** The earth above and beside a portal, from the ground before it up to that behind it, and in its opening from the floor of the tunnel to the ground before it. */
function skirt({ a, b, gate, front, back }: Cut, { west, east, south, north }: Board): void {
  const { x, y, h, mouths } = gate;
  const [c, s] = [Math.cos(h), Math.sin(h)];
  // where the plane of the portal comes into what there is of the square on the table, and goes out of it
  let [from, to] = [-Infinity, Infinity];
  for (const [at, way, least, most] of [[x, -s, Math.max(a * CELL, west), Math.min((a + 1) * CELL, east)], [y, c, Math.max(b * CELL, south), Math.min((b + 1) * CELL, north)]]) {
    if (most <= least) return;
    if (Math.abs(way) < 1e-9) continue;
    const ends = [(least - at) / way, (most - at) / way];
    from = Math.max(from, Math.min(...ends));
    to = Math.min(to, Math.max(...ends));
  }
  if (to - from < 1e-3) return;
  const openings = mouths.map((mouth) => ({ z: mouth.z, begins: mouth.t - mouth.right * slantOf(gate, mouth), ends: mouth.t + mouth.left * slantOf(gate, mouth) }));
  const stops = [from, to, ...[0.25, 0.5, 0.75].map((part) => from + (to - from) * part), ...openings.flatMap(({ begins, ends }) => [begins, ends])].filter((t) => t >= from && t <= to).sort((p, q) => p - q);
  const at = (heights: readonly number[], t: number): number => heightIn(heights[0], heights[1], heights[2], heights[3], (x - s * t) / CELL - a, (y + c * t) / CELL - b);
  for (let i = 1; i < stops.length; i++) {
    const [t0, t1] = [stops[i - 1], stops[i]];
    if (t1 - t0 < 1e-3) continue;
    const mouth = openings.find(({ begins, ends }) => (t0 + t1) / 2 > begins && (t0 + t1) / 2 < ends);
    const [f0, f1, b0, b1] = [at(front, t0), at(front, t1), at(back, t0), at(back, t1)];
    /** A piece of earth that looks out of the mountain (1) or into it (-1), so far behind the plane of the portal. */
    const wall = (facing: 1 | -1, behind: number, low0: number, low1: number, high0: number, high1: number): void => {
      const corner = (t: number, z: number): number => mesher.corner(x - s * t - c * behind, y + c * t - s * behind, z, c * facing, s * facing, 0);
      const [p, q, r, o] = [corner(t0, low0), corner(t1, low1), corner(t1, high1), corner(t0, high0)];
      // seen from before it, t runs to the right
      if (facing > 0) mesher.quad(p, q, r, o);
      else mesher.quad(o, r, q, p);
    };
    if (mouth) {
      const { z } = mouth;
      if (Math.max(f0, f1) > z + 1e-3) wall(-1, 0, z, z, Math.max(f0, z), Math.max(f1, z));
      else if (Math.min(f0, f1) < z - 1e-3) wall(1, 0, Math.max(f0, z - SILL), Math.max(f1, z - SILL), z, z);
    }
    const facing = f0 + f1 > b0 + b1 ? -1 : 1;
    // a little further down than the ground, so that no light comes through where they meet
    const foot = (one: number, other: number): number => (mouth ? Math.max(Math.min(one, other), mouth.z + OVER_BORE) : Math.min(one, other) - 3);
    const [low0, low1] = [foot(f0, b0), foot(f1, b1)];
    wall(facing, SET_BACK, low0, low1, Math.max(f0, b0, low0), Math.max(f1, b1, low1));
  }
}
