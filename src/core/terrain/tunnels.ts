import { type Board, holds } from '../board';
import { pieceTrace } from '../layout';
import type { Pose } from '../math';
import { getDef } from '../pieces';
import { CELL, type Terrain, type Tile, keyOf, madeOn, tileAt, tilesRound } from './field';
import { type Line, type Points, STEP, type Stretch, along, pointsOf } from './lines';
import { BESIDE, type Beside, type Net, ROOF, wayOf } from './net';
import type { Way } from './ways';

/**
 * Where a mountain stands over plain track there is a tunnel through it, with
 * a portal at either end, and nobody has to build it.
 */

/** Once there is enough ground above the track for a tunnel, it goes on as far as there is at least so much. */
export const THIN = 48;
/** What is shorter than this stays a cutting. */
const SHORTEST = 60;
/** Two portals that face each other are no nearer than this. Where the ground above the track dips only for a shorter stretch than that, and no lower than so much, both are left out and it is one tunnel. */
const FACING = 70;
const SADDLE = 36;
/** Half the width of a bore, and what is left standing between it and the one beside it. */
export const BORE = 18.6;
const PARTITION = 3;
/** Mouths share a portal that are no further apart than this, nor further ahead of each other, and that face the same way but for so much. */
const [ACROSS, AHEAD, TURNED] = [80, 16, 0.26];

/** Where a track goes into the mountain. */
export interface Mouth {
  way: Way;
  /** How far along the way that is, and how far to the left of the middle of the gate, for whoever comes out. */
  s: number;
  t: number;
  z: number;
  /** How far the bore reaches to the left and to the right, for the same. */
  left: number;
  right: number;
  /** The track before and behind it. */
  near: readonly Way[];
}

/** A portal, facing out of the mountain. */
export interface Gate extends Pose {
  /** From the one furthest to the right to the one furthest to the left. */
  mouths: readonly Mouth[];
  /** It is at a tunnel that has a hill of its own, and nothing has to be built there. */
  bare: boolean;
}

/** Part of a way that is in a tunnel. The tunnel leads along it, or back. */
export interface Part {
  way: Way;
  from: number;
  to: number;
}

/** A tunnel, from one end to the other. */
export interface Bore {
  parts: readonly Part[];
  /** How far it reaches to the left and to the right of its track, for whoever goes the way of its parts. */
  left: number;
  right: number;
  /** Null where the track ends inside the mountain. */
  gates: readonly [Gate | null, Gate | null];
}

export interface Tunnels {
  bores: readonly Bore[];
  gates: readonly Gate[];
}

const NONE: Tunnels = { bores: [], gates: [] };

/** How much ground there is above a point of a track, or beside it if it is less there. None if it is not even enough for a saddle between two tunnels. */
function above(terrain: Terrain, board: Board, { x, y, z, h }: Points, at: number): number {
  const tile = terrain.get(keyOf(tileAt(x[at]), tileAt(y[at])));
  if (!tile || tile.top < z[at] + SADDLE) return 0;
  let least = Infinity;
  for (const off of [0, BESIDE, -BESIDE, BESIDE / 2, -BESIDE / 2]) {
    const [px, py] = [x[at] - Math.sin(h[at]) * off, y[at] + Math.cos(h[at]) * off];
    least = Math.min(least, holds(board, px, py) ? madeOn(terrain, px, py) - z[at] : 0);
    if (least < SADDLE) return 0;
  }
  return least;
}

/** What there is above the points of a way, null if that is nothing, and the ground it was found on: the tiles round about. */
interface Roof {
  keys: readonly number[];
  tiles: readonly (Tile | undefined)[];
  board: Board;
  over: Float32Array | null;
}

const roofs = new WeakMap<Way, Roof>();

/** The same for all points of a way, looked for again only when the ground there is another one. */
function roofOver(way: Way, terrain: Terrain, board: Board): Float32Array | null {
  const known = roofs.get(way);
  if (known?.board === board && known.keys.every((key, i) => known.tiles[i] === terrain.get(key))) return known.over;
  const { cx, cy, radius } = pieceTrace(way.piece);
  const keys = known?.keys ?? tilesRound(cx, cy, radius + BESIDE + CELL);
  const tiles = keys.map((key) => terrain.get(key));
  let over: Float32Array | null = null;
  if (tiles.some(Boolean)) {
    const points = pointsOf(way.piece, way.path);
    over = points.x.map((_, at) => above(terrain, board, points, at));
    if (!over.some((one) => one > 0)) over = null;
  }
  roofs.set(way, { keys, tiles, board, over });
  return over;
}

/** The same for all points of a line. */
function roofOf(line: Line, terrain: Terrain, board: Board): Float32Array | null {
  let all: Float32Array | null = null;
  for (const stretch of line.stretches) {
    const over = roofOver(wayOf(stretch), terrain, board);
    if (!over) continue;
    all ??= new Float32Array(line.x.length);
    const { back, first, steps } = stretch;
    for (let i = 0; i <= steps; i++) {
      const at = first + i;
      // where two pieces meet there is one point for both of them
      if (at < all.length) all[at] = Math.max(all[at], over[back ? steps - i : i]);
    }
  }
  return all;
}

/** Calls for every run of points that are in a tunnel. On a ring `to` is more than the number of its last point if the run goes on past the first one. */
function runs({ ring }: Line, on: Uint8Array, act: (from: number, to: number) => void): void {
  const count = on.length;
  let first = 0;
  // on a ring that begins inside a tunnel that tunnel comes last
  if (ring && on[0]) while (first < count && on[first]) first++;
  if (first === count) return act(0, count); // all of it
  for (let at = first; at < count + first; ) {
    if (!on[at % count]) at++;
    else {
      const from = at;
      while (at < count + first && on[at % count]) at++;
      act(from, at - 1);
    }
  }
}

/** How far a point is from the beginning of its line, or from there once round and on. */
const farOf = ({ far, long }: Line, at: number): number => (at < far.length ? far[at] : long + far[at - far.length]);

/** The same for every run of points that lies between two tunnels which are nearer to each other than two portals can be, with how much is missing. */
function gaps(line: Line, on: Uint8Array, act: (from: number, to: number, missing: number) => void): void {
  runs(line, on.map((one) => 1 - one), (from, to) => {
    if (!line.ring && (from === 0 || to === on.length - 1)) return;
    const missing = FACING - farOf(line, to) + farOf(line, from);
    if (missing > 0) act(from, to, missing);
  });
}

/** Which points of all lines are in a tunnel. Null if there are none. `cut` says whether something on the ground takes away what is above a track there. */
function covered(net: Net, terrain: Terrain, board: Board, cut: (x: number, y: number, z: number) => boolean): Uint8Array[] | null {
  let any = false;
  const clear = (line: Line, on: Uint8Array, unless: (from: number, to: number) => boolean): boolean => {
    let changed = false;
    runs(line, on, (from, to) => {
      if (unless(from, to)) return;
      for (let at = from; at <= to; at++) on[at % on.length] = 0;
      changed = true;
    });
    return changed;
  };
  const all = net.lines.map((line, n) => {
    const on = new Uint8Array(line.x.length);
    const roof = roofOf(line, terrain, board);
    if (!roof) return on;
    const deep = new Uint8Array(line.x.length);
    let some = false;
    const roofed = (at: number, enough: number): boolean => roof[at] >= enough && !!net.beside(n, at) && !cut(line.x[at], line.y[at], line.z[at]);
    for (let at = 0; at < on.length; at++) {
      if (!roofed(at, THIN)) continue;
      some = true;
      on[at] = 1;
      if (roof[at] >= ROOF) deep[at] = 1;
    }
    if (some) {
      gaps(line, on, (from, to) => {
        for (let at = from; at <= to; at++) if (!roofed(at % on.length, SADDLE)) return;
        for (let at = from; at <= to; at++) on[at % on.length] = 1;
      });
      clear(line, on, (from, to) => {
        for (let at = from; at <= to; at++) if (deep[at % on.length]) return true;
        return false;
      });
      any = true;
    }
    return on;
  });
  if (!any) return null;

  // a track beside another goes into the mountain where that does, and what is left of a tunnel may be too short to be one, or too near to the next
  for (let changed = true; changed; ) {
    changed = false;
    all.forEach((on, n) => {
      for (let at = 0; at < on.length; at++) {
        if (!on[at] || net.beside(n, at)!.every(({ line, point }) => all[line][point])) continue;
        on[at] = 0;
        changed = true;
      }
    });
    if (!changed) changed = all.map((on, n) => clear(net.lines[n], on, (from, to) => farOf(net.lines[n], to) - farOf(net.lines[n], from) >= SHORTEST)).includes(true);
    if (!changed) {
      all.forEach((on, n) => gaps(net.lines[n], on, (from, to, missing) => {
        const { ring } = net.lines[n];
        for (let more = Math.ceil(missing / 2 / STEP); more > 0; more--) {
          for (const at of [from - more, to + more]) if (ring || (at >= 0 && at < on.length)) on[(at + on.length) % on.length] = 0;
        }
        changed = true;
      }));
    }
  }
  return all;
}

/** The spot of a line that is so far from where it begins. */
function spotOn({ stretches, far, long, ring }: Line, off: number): { stretch: Stretch; s: number } {
  const on = ring ? ((off % long) + long) % long : Math.min(Math.max(off, 0), long);
  let i = stretches.length - 1;
  while (i && far[stretches[i].first] > on) i--;
  const stretch = stretches[i];
  return { stretch, s: along(stretch, stretch.first + ((on - far[stretch.first]) / stretch.path.len) * stretch.steps) };
}

/** How far a bore can reach to either side for all that runs beside it. */
function widths(besides: Iterable<readonly Beside[]>): [left: number, right: number] {
  let [left, right] = [BORE, BORE];
  for (const list of besides) {
    for (const { off } of list) {
      if (off > 0) left = Math.min(left, (off - PARTITION) / 2);
      else right = Math.min(right, (-off - PARTITION) / 2);
    }
  }
  return [left, right];
}

/** The parts of the ways that a line leads along from one place to another. */
function partsOf(line: Line, from: number, to: number): Part[] {
  const parts: Part[] = [];
  for (const round of line.ring ? [-line.long, 0, line.long] : [0]) {
    for (const stretch of line.stretches) {
      const begins = line.far[stretch.first] + round;
      const { len } = stretch.path;
      const [a, b] = [Math.max(from - begins, 0), Math.min(to - begins, len)];
      if (b - a > 1e-3) parts.push(stretch.back ? { way: wayOf(stretch), from: len - a, to: len - b } : { way: wayOf(stretch), from: a, to: b });
    }
  }
  return parts;
}

/** How far a line is looked at to either side of a mouth. */
const NEAR = 160;

/** The ways of a line that lie near one of its places. */
const waysNear = (line: Line, off: number): Way[] => [
  ...new Set(line.stretches.filter(({ first, path }) => {
    const begins = line.far[first];
    return (line.ring ? [0, line.long, -line.long] : [0]).some((round) => begins + round < off + NEAR && begins + round + path.len > off - NEAR);
  }).map(wayOf)),
];

/** A mouth before it is known which portal it belongs to. */
interface Opening extends Pose {
  line: Line;
  /** How far along the line, and whether the line leads out of the mountain there (1) or into it (-1). */
  off: number;
  out: 1 | -1;
  left: number;
  right: number;
  bare: boolean;
  gate?: Gate;
}

const isSameMouth = (a: Mouth, b: Mouth): boolean => a.way === b.way && a.s === b.s && a.t === b.t && a.left === b.left && a.right === b.right && a.near.length === b.near.length && a.near.every((way, i) => way === b.near[i]);
const isSameGate = (a: Gate, b: Gate): boolean => a.x === b.x && a.y === b.y && a.h === b.h && a.bare === b.bare && a.mouths.length === b.mouths.length && a.mouths.every((mouth, i) => isSameMouth(mouth, b.mouths[i]));

/** Give a portal to each of these mouths, and the same one to those that lie side by side. One that has been there `before` is the same still. */
function share(openings: readonly Opening[], before: readonly Gate[]): Gate[] {
  const gates: Gate[] = [];
  for (const first of openings) {
    if (first.gate) continue;
    const [c, s] = [Math.cos(first.h), Math.sin(first.h)];
    const beside = openings.flatMap((other) => {
      const [dx, dy] = [other.x - first.x, other.y - first.y];
      const ahead = (dx * c + dy * s) / Math.cos(other.h - first.h);
      if (other.gate || other.bare !== first.bare || Math.cos(other.h - first.h) < Math.cos(TURNED) || Math.abs(ahead) > AHEAD || Math.abs(other.z - first.z) > 20) return [];
      return [{ other, ahead, t: dy * c - dx * s - ahead * Math.sin(other.h - first.h) }];
    });
    beside.sort((a, b) => a.t - b.t);
    const mine = beside.findIndex(({ other }) => other === first);
    let [lo, hi] = [mine, mine + 1];
    while (lo && beside[lo].t - beside[lo - 1].t < ACROSS) lo--;
    while (hi < beside.length && beside[hi].t - beside[hi - 1].t < ACROSS) hi++;
    const those = beside.slice(lo, hi);
    const middle = (those[0].t + those[those.length - 1].t) / 2;
    const mouths = those.map(({ other, ahead, t }): Mouth => {
      // all of them come out in one plane
      other.off -= other.out * ahead;
      const { stretch, s: at } = spotOn(other.line, other.off);
      return { way: wayOf(stretch), s: at, t: t - middle, z: other.z, left: other.left, right: other.right, near: waysNear(other.line, other.off) };
    });
    const made: Gate = { x: first.x - s * middle, y: first.y + c * middle, z: Math.min(...mouths.map(({ z }) => z)), h: first.h, mouths, bare: first.bare };
    const gate = before.find((one) => isSameGate(one, made)) ?? made;
    for (const { other } of those) other.gate = gate;
    gates.push(gate);
  }
  return gates;
}

const hasHill = ({ stretch: { piece } }: { stretch: Stretch }): boolean => getDef(piece.def).frame === 'tunnel';

const isSameBore = (a: Bore, b: Bore): boolean =>
  a.left === b.left && a.right === b.right && a.gates[0] === b.gates[0] && a.gates[1] === b.gates[1] && a.parts.length === b.parts.length &&
  a.parts.every(({ way, from, to }, i) => way === b.parts[i].way && from === b.parts[i].from && to === b.parts[i].to);

/** All the tunnels on a table. Those that are as they were `before` are the same objects. */
export function tunnelsOf(net: Net, terrain: Terrain, board: Board, cut: (x: number, y: number, z: number) => boolean, before: Tunnels = NONE): Tunnels {
  const all = covered(net, terrain, board, cut);
  if (!all) return NONE;
  const openings: Opening[] = [];
  const found: { line: Line; ends: [number | Opening, number | Opening]; left: number; right: number }[] = [];
  net.lines.forEach((line, n) => {
    const count = line.x.length;
    runs(line, all[n], (from, to) => {
      const [left, right] = widths(Array.from({ length: to - from }, (_, i) => net.beside(n, (from + i) % count)!));
      const mouth = (at: number, out: 1 | -1): number | Opening => {
        const off = farOf(line, at);
        // inside a ring there is no end, and none where the track ends as well
        if (line.ring ? to - from >= count : at === 0 || at === count - 1) return off;
        const p = at % count;
        const bare = [-1, 1].some((beside) => hasHill(spotOn(line, off + beside)));
        const opening: Opening = {
          x: line.x[p], y: line.y[p], z: line.z[p], h: line.h[p] + (out > 0 ? 0 : Math.PI), line, off, out, bare,
          ...(out > 0 ? { left, right } : { left: right, right: left }),
        };
        openings.push(opening);
        return opening;
      };
      found.push({ line, ends: [mouth(from, -1), mouth(to, 1)], left, right });
    });
  });
  const gates = share(openings, before.gates);
  const offOf = (end: number | Opening): number => (typeof end === 'number' ? end : end.off);
  const gateOf = (end: number | Opening): Gate | null => (typeof end === 'number' ? null : end.gate!);
  const bores = found.map(({ line, ends: [a, b], left, right }): Bore => {
    const bore: Bore = { parts: partsOf(line, offOf(a), offOf(b)), left, right, gates: [gateOf(a), gateOf(b)] };
    return before.bores.find((one) => isSameBore(one, bore)) ?? bore;
  });
  const same = bores.length === before.bores.length && bores.every((bore, i) => bore === before.bores[i]) && gates.length === before.gates.length && gates.every((gate, i) => gate === before.gates[i]);
  return same ? before : { bores, gates };
}
