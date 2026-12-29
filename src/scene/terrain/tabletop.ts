import * as THREE from 'three';
import type { Board } from '../../core/board';
import { CELL, TILE, WATER, keyOf, tileAt } from '../../core/terrain/field';
import type { Ground } from '../../core/terrain/ground';
import { paint } from '../drawing/ink';
import { PAINT } from '../drawing/look';
import { RIM } from '../ground';
import { mesher } from './mesher';

/**
 * The table that somebody has shaped the ground on: whatever of its top is
 * level still, and the board, whose sides are cut along the hills and the
 * hollows that reach them.
 */

/** The rectangles run on under what lies beside them, so that nothing shows through where the two meet. */
const UNDER = 0.5;
/** The ground is looked at so near to where something ends, on this side of it. */
const HAIR = 1e-3;
/** The board shows through any gap there is still from so far below the ground. */
const BELOW = 0.6;
/** Water as one sees it from the side, where the table ends. */
const DEEP = paint('#86a5a9', 'bare');

interface Rectangle {
  west: number;
  east: number;
  south: number;
  north: number;
}

/** What of a table is not drawn tile by tile, in rectangles as large as they come. */
function levelParts({ west, east, south, north }: Board, drawn: ReadonlySet<number>): Rectangle[] {
  const [w, e, s, n] = [west + RIM, east - RIM, south + RIM, north - RIM];
  const parts: Rectangle[] = [];
  let above: Rectangle[] = [];
  for (let row = tileAt(s); row * TILE < n; row++) {
    const [from, to] = [Math.max(row * TILE, s), Math.min((row + 1) * TILE, n)];
    const runs: Rectangle[] = [];
    for (let column = tileAt(w); column * TILE < e; column++) {
      if (drawn.has(keyOf(column, row))) continue;
      const [begins, ends] = [Math.max(column * TILE, w), Math.min((column + 1) * TILE, e)];
      const last = runs[runs.length - 1];
      if (last?.east === begins) last.east = ends;
      else runs.push({ west: begins, east: ends, south: from, north: to });
    }
    above = runs.map((run) => {
      const same = above.find((one) => one.west === run.west && one.east === run.east);
      if (!same) {
        parts.push(run);
        return run;
      }
      same.north = run.north;
      return same;
    });
  }
  return parts;
}

/** Where the ground is looked at along a side of the table: at every corner of the grid as long as it is not level, at the ends of what is, and on both sides of a `step`. */
function stopsOn(from: number, to: number, isDrawn: (mm: number) => boolean, steps: readonly number[]): number[] {
  const stops = [from, from + RIM];
  for (let mm = Math.ceil((from + RIM + 1e-6) / CELL) * CELL; mm < to - RIM - 1e-6; mm += CELL) if (isDrawn(mm - 1) || isDrawn(mm + 1)) stops.push(mm);
  for (const step of steps) for (const mm of [step - HAIR, step + HAIR]) if (mm > from + RIM && mm < to - RIM) stops.push(mm);
  return [...stops, to - RIM, to].sort((a, b) => a - b);
}

/** Where along a side the portals stand that reach it: there the ground goes up all at once. `on` says where the places on that side are. */
function stepsOn(ground: Ground, on: (along: number) => readonly [number, number]): number[] {
  const [x0, y0] = on(0);
  const [dx, dy] = on(1).map((v, axis) => v - [x0, y0][axis]);
  return ground.tunnels.gates.flatMap((gate) => {
    const [c, s] = [Math.cos(gate.h), Math.sin(gate.h)];
    const across = dx * c + dy * s;
    if (Math.abs(across) < 1e-3) return [];
    const along = ((gate.x - x0) * c + (gate.y - y0) * s) / across;
    const reaches = [along - HAIR, along + HAIR].map(on).some(([x, y]) => ground.cutIn(Math.floor(x / CELL), Math.floor(y / CELL))?.gate === gate);
    return reaches ? [along] : [];
  });
}

/** The board and what of its top is level. */
export function tabletop(ground: Ground, board: Board, drawn: ReadonlySet<number>, thickness: number): THREE.BufferGeometry {
  const { west, east, south, north } = board;
  const flat = ({ west, east, south, north }: Rectangle, z: number, up: 1 | -1 = 1): void => {
    const [a, b, c, d] = [[west, south], [east, south], [east, north], [west, north]].map(([x, y]) => mesher.corner(x, y, z, 0, 0, up));
    if (up > 0) mesher.quad(a, b, c, d);
    else mesher.quad(d, c, b, a);
  };
  const parts = levelParts(board, drawn).map((part) => ({ west: part.west - UNDER, east: part.east + UNDER, south: part.south - UNDER, north: part.north + UNDER }));
  mesher.paint(PAINT.turf);
  for (const part of parts) flat({ west: Math.max(part.west, west + RIM), east: Math.min(part.east, east - RIM), south: Math.max(part.south, south + RIM), north: Math.min(part.north, north - RIM) }, 0);
  mesher.paint(PAINT.boardEdge);
  for (const part of parts) flat(part, -BELOW);
  flat(board, -thickness, -1);

  /** One side: along it from `from` to `to`, `on` saying where that is, and so far inwards. */
  const side = (from: number, to: number, on: (along: number, inwards: number) => [number, number], out: readonly [number, number]): void => {
    const isDrawn = (mm: number): boolean => drawn.has(keyOf(...(on(mm, 1).map(tileAt) as [number, number])));
    const [least, most] = [Math.min(from, to), Math.max(from, to)];
    const stops = stopsOn(least, most, isDrawn, [HAIR, RIM].flatMap((inwards) => stepsOn(ground, (along) => on(along, inwards))));
    if (to < from) stops.reverse();
    const at = stops.map((along) => {
      const [outer, inner] = [on(along, 0), on(along, RIM)];
      // what lies beyond the edge has no say in it
      return { along, outer, inner, z: ground.at(...on(along, HAIR)), z1: ground.at(...inner) };
    });
    // the rim on top of it: the longer sides have the corners
    const across = out[0] === 0;
    const rim = across ? at : at.slice(1, -1);
    mesher.paint(PAINT.rim);
    const corners = rim.map(({ outer, inner, z, z1 }, i) => {
      const [p, q] = [rim[Math.max(i - 1, 0)], rim[Math.min(i + 1, rim.length - 1)]];
      const run = Math.max(Math.hypot(q.outer[0] - p.outer[0], q.outer[1] - p.outer[1]), 1);
      const [rise, fall] = [(q.z - p.z) / run, (z1 - z) / RIM];
      // to the right along the side is a quarter turn from the way out of it
      const facing = [out[0] * fall + out[1] * rise, out[1] * fall - out[0] * rise, 1] as const;
      return [mesher.corner(...outer, z, ...facing), mesher.corner(...inner, z1, ...facing)];
    });
    for (let i = 1; i < corners.length; i++) mesher.quad(corners[i - 1][0], corners[i][0], corners[i][1], corners[i - 1][1]);

    // the side itself, which ends at the water where there is any
    const profile = at.flatMap((here, i) => {
      const next = at[i + 1];
      if (!next || here.z < WATER === next.z < WATER) return [here];
      const part = (WATER - here.z) / (next.z - here.z);
      return [here, { ...here, outer: here.outer.map((v, axis) => v + (next.outer[axis] - v) * part) as [number, number], z: WATER }];
    });
    const strip = (low: (z: number) => number, high: (z: number) => number): void => {
      const ends = profile.map(({ outer, z }) => [mesher.corner(...outer, low(z), ...out, 0), mesher.corner(...outer, high(z), ...out, 0)]);
      for (let i = 1; i < ends.length; i++) {
        if (high(profile[i - 1].z) - low(profile[i - 1].z) + high(profile[i].z) - low(profile[i].z) > 1e-3) mesher.quad(ends[i - 1][0], ends[i][0], ends[i][1], ends[i - 1][1]);
      }
    };
    mesher.paint(PAINT.boardEdge);
    strip(() => -thickness, (z) => z);
    if (profile.some(({ z }) => z < WATER)) {
      mesher.paint(DEEP);
      strip((z) => Math.min(z, WATER), () => WATER);
    }
  };
  side(west, east, (x, inwards) => [x, south + inwards], [0, -1]);
  side(south, north, (y, inwards) => [east - inwards, y], [1, 0]);
  side(east, west, (x, inwards) => [x, north - inwards], [0, 1]);
  side(north, south, (y, inwards) => [west + inwards, y], [-1, 0]);
  return mesher.solid()!;
}
