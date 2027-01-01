import { BOARD } from '../board';
import { type Layout, type PlacedPiece, type SceneryItem, pieceTrace } from '../layout';
import { isAlike } from '../math';
import { type Drawn, courseFor, isDrawn } from '../roads/drawn';
import { getSceneryDef } from '../scenery';
import { Cells } from './cells';
import { CELL, DEEPEST, FINE, HIGHEST, SPAN, type Terrain, type Tile, WATER, keyOf, madeOn, tileAt, tilesRound } from './field';
import { netOf } from './net';
import { type Setting, settingOf } from './setting';
import { AROUND_GATE, type AskedOfTile, type Extent, type Known, type Open, type Roofed, SHOULDER, type Terrace, type Tracks, askedAt, forTerraces, forTracks, knownNow, levelTile, nearestFoot, seenFromGate, tileForTracks } from './shape';
import { type Plan, type Stand, isLifted, isSlim, mostRound, offStand, planOf, standOf } from './stands';
import { type Gate, THIN, type Tunnels, tunnelsOf } from './tunnels';
import { CUTTING, FALL, LOW, MARGIN, REACH, type Way, isRaised, waysOf } from './ways';

/**
 * The ground as it lies: what somebody has made of it, cut through and banked
 * up for the tracks, and levelled for all that stands on it. It is worked out
 * again whenever anything on the table changes, but only where that is near.
 */

type Table = Pick<Layout, 'pieces' | 'scenery' | 'board' | 'terrain'>;

/** A place on the ground, in millimetres. */
export interface Spot {
  x: number;
  y: number;
  z: number;
}

const LEVEL: Terrain = new Map();
const NO_TUNNELS: Tunnels = { bores: [], gates: [] };

/** A tile of it, and all that it was worked out from. Without heights it is level. */
interface Shaped {
  heights: Float32Array | null;
  from: readonly unknown[];
}

/** A square of the grid that a portal stands in, to the north-east of the corner (a, b): how high its corners would be for the ground before the portal and for the one behind. South-west, south-east, north-west, north-east. */
export interface Cut {
  a: number;
  b: number;
  gate: Gate;
  front: readonly number[];
  back: readonly number[];
}

/** What the tunnels leave of a way through a piece of track, and what they take of it. */
interface Divided {
  open: readonly Open[];
  roofed: readonly Roofed[];
}

/** How high the four corners of a square make the ground at a place in it. It is folded along the diagonal whose ends are more alike. */
export function heightIn(sw: number, se: number, nw: number, ne: number, u: number, v: number): number {
  if (Math.abs(sw - ne) <= Math.abs(se - nw)) return u > v ? sw + (se - sw) * u + (ne - se) * v : sw + (ne - nw) * u + (nw - sw) * v;
  return u + v < 1 ? sw + (se - sw) * u + (nw - sw) * v : ne + (nw - ne) * (1 - u) + (se - ne) * (1 - v);
}

/** Whatever is no deeper in the ground than this shows still. */
const SHOWS = 5;

/** The number of a square of the grid. */
const squareOf = (a: number, b: number): number => (a + 4096) * 8192 + b + 4096;

export class Ground {
  readonly tunnels: Tunnels = NO_TUNNELS;
  private readonly terrain: Terrain;
  private readonly setting: Setting;
  private readonly plan: Plan;
  private readonly tiles = new Map<number, Shaped>();
  private readonly cuts = new Map<number, Cut>();
  /** How high the ground is on which each thing stands, by itself, and with its neighbours and the tracks having had their say. */
  private readonly wanted: Float64Array;
  private readonly fixed: readonly (number | null)[];
  private readonly levels: readonly Terrace[];
  /** Where there are tunnels: the tracks they lead along, by the tiles that these have to do with. */
  private readonly divided: ReadonlyMap<Way, Divided> = new Map();
  private readonly tunnelled = new Cells<Way>();
  private readonly gates = new Cells<Gate>();
  private readonly asked = new Map<number, Known>();

  constructor(readonly table: Table, before: Ground | null = null) {
    const { terrain = LEVEL, pieces, scenery, board } = table;
    this.terrain = terrain;
    this.setting = settingOf(pieces, before?.setting);
    this.plan = planOf(scenery);
    this.wanted = this.want(before);
    this.fixed = this.plan.fixed(this.wanted);
    if ([...terrain.values()].some(({ top }) => top >= THIN)) {
      const levels = this.settle((i) => this.setting.limit(this.plan.stands[i], 'always'));
      const cut = (x: number, y: number, z: number): boolean => this.plan.round.at(x, y).some((i) => {
        const stand = this.plan.stands[i];
        return stand.cuts && mostRound(levels[i], offStand(stand, x, y) - MARGIN) < z + THIN;
      });
      this.tunnels = tunnelsOf(netOf(pieces), terrain, board, cut, before?.tunnels);
      this.divided = this.divide(before);
    }
    const levels = this.settle((i) => this.limit(i));
    this.levels = Array.from(levels, (z, i) => {
      const stand = this.plan.stands[i];
      const was = before?.plan.numbers.get(stand.item);
      const known = was === undefined ? undefined : before!.levels[was];
      return known?.z === z ? known : { stand, z };
    });
    for (const key of this.concerned()) this.work(key, before);
    for (const gate of this.tunnels.gates) if (!before || !this.keepCuts(gate, before)) this.cutAt(gate);
  }

  // -------------------------------------------------------------------------
  // How high it is

  /** At a corner of the grid. */
  corner(a: number, b: number): number {
    const heights = this.tiles.get(keyOf(a >> 4, b >> 4))?.heights;
    return heights ? heights[(b & 15) * SPAN + (a & 15)] : 0;
  }

  /** Anywhere on the table. */
  at(x: number, y: number): number {
    const [a, b] = [Math.floor(x / CELL), Math.floor(y / CELL)];
    const [u, v] = [x / CELL - a, y / CELL - b];
    const cut = this.cutIn(a, b);
    if (cut) {
      const [sw, se, nw, ne] = seenFromGate(cut.gate, x, y)[0] >= 0 ? cut.front : cut.back;
      return heightIn(sw, se, nw, ne, u, v);
    }
    // most squares lie within one tile
    const [i, j] = [a & 15, b & 15];
    if (i < 15 && j < 15) {
      const heights = this.tiles.get(keyOf(a >> 4, b >> 4))?.heights;
      const at = j * SPAN + i;
      return heights ? heightIn(heights[at], heights[at + 1], heights[at + SPAN], heights[at + SPAN + 1], u, v) : 0;
    }
    return heightIn(this.corner(a, b), this.corner(a + 1, b), this.corner(a, b + 1), this.corner(a + 1, b + 1), u, v);
  }

  /** The square of the grid to the north-east of a corner, if a portal stands in it. */
  cutIn(a: number, b: number): Cut | undefined {
    return this.cuts.size ? this.cuts.get(squareOf(a, b)) : undefined;
  }

  /** All squares of the grid that a portal stands in. */
  cutSquares(): Iterable<Cut> {
    return this.cuts.values();
  }

  /** The heights of a tile, which are others as soon as anything about it has changed. Null if it is as level as the table. */
  tile(key: number): Float32Array | null {
    return this.tiles.get(key)?.heights ?? null;
  }

  /** The tiles that are not. */
  *uneven(): Iterable<number> {
    for (const [key, { heights }] of this.tiles) if (heights) yield key;
  }

  /** All of the ground is as level as the table. */
  get isLevel(): boolean {
    return !this.tiles.size;
  }

  /**
   * Where a line of sight meets the ground, or the water on it. Without any
   * ground in its way it would meet the table at (x, y), and `lean` is how far
   * from there it passes for every millimetre above the table.
   */
  seenAt(x: number, y: number, lean: Readonly<{ x: number; y: number }>): Spot {
    if (this.isLevel) return { x, y, z: 0 };
    const on = (z: number): Spot => ({ x: x + lean.x * z, y: y + lean.y * z, z });
    const isUnder = (spot: Spot): boolean => Math.max(this.at(spot.x, spot.y), WATER) >= spot.z;
    const step = Math.min(4, 6 / Math.max(Math.hypot(lean.x, lean.y), 1e-3));
    let above = HIGHEST;
    let below = above;
    while (!isUnder(on(below)) && below > DEEPEST) {
      above = below;
      below -= step;
    }
    for (let i = 0; i < 8; i++) {
      const middle = (above + below) / 2;
      if (isUnder(on(middle))) below = middle;
      else above = middle;
    }
    return on(below);
  }

  /** How much air there is under something at such a height above the table. */
  under({ x, y, z }: Spot): number {
    return this.isLevel ? z : z - this.at(x, y);
  }

  /** Is a spot so high above the table under the ground? */
  hides(x: number, y: number, z: number): boolean {
    return !this.isLevel && this.at(x, y) > z + SHOWS;
  }

  /** The same for a piece of track, or any part of it. */
  hidesPiece(piece: PlacedPiece): boolean {
    if (this.isLevel) return false;
    const { points, heights } = pieceTrace(piece);
    return heights.some((z, i) => this.hides(points[2 * i], points[2 * i + 1], z));
  }

  // -------------------------------------------------------------------------
  // What stands on it

  /** How high above the table a thing stands. */
  standing(item: SceneryItem): number {
    if (this.isLevel) return item.pose.z;
    const number = this.plan.numbers.get(item);
    if (number !== undefined) return this.levels[number].z + (this.plan.stands[number].bound ? 0 : item.pose.z);
    const holder = this.plan.holderOf(item);
    return holder ? this.upOn(holder, item) : this.loose(item);
  }

  /** How high it stands on something else. A drawn road is as high at every spot as the ground there. */
  private upOn(holder: SceneryItem, { pose: { x, y, z } }: SceneryItem): number {
    return (isDrawn(holder) ? this.at(x, y) : this.standing(holder)) + z;
  }

  /** Does a drawn road lead through water anywhere? */
  floods(road: Drawn): boolean {
    if (this.isLevel) return false;
    const { x, y } = courseFor(road);
    return x.some((at, i) => this.at(at, y[i]) < WATER);
  }

  /** Is something that belongs beside the track inside the mountain, where the track is in a tunnel? */
  covers({ kind, pose: { x, y, z } }: SceneryItem): boolean {
    const { trackside, level = 0 } = getSceneryDef(kind);
    return this.tunnels.bores.length > 0 && !!trackside && this.at(x, y) > z + level + THIN - 4;
  }

  /** Is there a tunnel under a spot, or near it? */
  isTunnelled(x: number, y: number): boolean {
    return this.tunnelled.at(x, y).length > 0;
  }

  /** How high it would stand if it were put where it is held. */
  wouldStand(item: SceneryItem): number {
    if (this.isLevel) return item.pose.z;
    const holder = this.plan.holderOf(item);
    if (holder) return this.upOn(holder, item);
    const stand = standOf(item);
    if (!stand) return this.loose(item);
    if (stand.bound) return item.pose.z;
    let z = wantedBy(stand, this.terrain);
    if (z < 0) z = Math.min(Math.max(...stand.spots.map(([x, y]) => this.at(x, y))), 0);
    else if (z > 0 && stand.cuts) {
      for (const [x, y] of stand.round) {
        z = Math.min(z, this.mostAt(x, y), ...this.plan.round.at(x, y).map((i) => this.levels[i]).map((other) => (other.stand.cuts ? mostRound(other.z, offStand(other.stand, x, y)) : HIGHEST)));
      }
    }
    return z + item.pose.z;
  }

  /** A tree is let into a slope, so that no side of its foot is in the air. What floats does so where there is water. */
  private loose({ kind, pose: { x, y, z } }: SceneryItem): number {
    if (z !== 0) return z;
    const def = getSceneryDef(kind);
    const r = isSlim(def) && def.footprint.shape === 'circle' ? Math.min(def.footprint.r, 3) : 0;
    const least = Math.min(this.at(x, y), this.at(x + r, y), this.at(x - r, y), this.at(x, y + r), this.at(x, y - r));
    return def.on?.includes('water') ? Math.max(least, WATER) : least;
  }

  // -------------------------------------------------------------------------
  // Terraces

  /** As high as the ground has been made where each thing stands. Only those are looked at again that are new, or stand where it has changed. */
  private want(before: Ground | null): Float64Array {
    const { stands, over } = this.plan;
    const again = new Set<number>();
    const wanted = Float64Array.from(stands, ({ item }, i) => {
      const was = before?.plan.numbers.get(item);
      if (was !== undefined) return before!.wanted[was];
      if (before) again.add(i);
      return 0;
    });
    const look = (key: number, tile: Tile | undefined): void => {
      if (tile !== before?.terrain.get(key)) for (const i of over.in(key)) again.add(i);
    };
    for (const [key, tile] of this.terrain) look(key, tile);
    if (before) for (const key of before.terrain.keys()) look(key, this.terrain.get(key));
    for (const i of again) wanted[i] = wantedBy(stands[i], this.terrain);
    return wanted;
  }

  /** How high each thing stands: as high as the ground is there, but no higher than the tracks and its neighbours allow, and in a hollow no deeper than in the banks of these. */
  private settle(limit: (number: number) => number): Float64Array {
    const { plan: { stands }, fixed } = this;
    const levels = this.wanted.slice();
    const [high, low]: number[][] = [[], []];
    for (let i = 0; i < stands.length; i++) {
      const held = fixed[i];
      if (held !== null) levels[i] = held;
      else if (levels[i] > 0 && stands[i].cuts) {
        levels[i] = Math.min(levels[i], limit(i));
        high.push(i);
      } else if (levels[i] < 0 && levels[i] > WATER) {
        levels[i] = Math.max(levels[i], ...stands[i].spots.map(([x, y]) => askedAt(this.setting.tracksIn(keyOf(tileAt(x), tileAt(y))), x, y).least));
        low.push(i);
      }
    }
    for (let again = true; again; ) {
      again = false;
      for (const i of high) {
        for (const { other, gap } of this.plan.beside(i)) {
          const highest = Math.max(levels[other], 0) + Math.max(gap - 2 * MARGIN, 0) * CUTTING;
          if (levels[i] <= highest + 1e-3) continue;
          levels[i] = highest;
          again = true;
        }
      }
      for (const i of low) {
        for (const { other, gap } of this.plan.beside(i)) {
          const lowest = Math.min(levels[other], 0) - Math.max(gap - MARGIN, 0) * FALL;
          if (levels[i] >= lowest - 1e-3) continue;
          levels[i] = lowest;
          again = true;
        }
      }
    }
    return levels;
  }

  /** The highest that the tracks beside it let a thing stand. */
  private limit(number: number): number {
    const known = this.setting.limit(this.plan.stands[number], 'all');
    if (!this.divided.size || known === HIGHEST) return known;
    const { round } = this.plan.stands[number];
    return round.some(([x, y]) => this.tunnelled.at(x, y).length) ? Math.min(...round.map(([x, y]) => this.mostAt(x, y))) : known;
  }

  private mostAt(x: number, y: number): number {
    return Math.min(askedAt(this.tracksIn(keyOf(tileAt(x), tileAt(y))), x, y).most, HIGHEST);
  }

  // -------------------------------------------------------------------------
  // Tunnels

  /** Take the parts that are in a tunnel out of the tracks that lie open. */
  private divide(before: Ground | null): Map<Way, Divided> {
    const covered = new Map<Way, Roofed[]>();
    for (const { parts, gates } of this.tunnels.bores) {
      parts.forEach((part, i) => {
        const [first, last] = [i ? null : gates[0], i < parts.length - 1 ? null : gates[1]];
        const roofed: Roofed = part.from < part.to ? { ...part, gates: [first, last] } : { way: part.way, from: part.to, to: part.from, gates: [last, first] };
        covered.set(part.way, [...(covered.get(part.way) ?? []), roofed]);
      });
    }
    const divided = new Map<Way, Divided>();
    const isSame = (a: Open | Roofed, b: Open | Roofed): boolean => a.from === b.from && a.to === b.to && isAlike(a.gates, b.gates);
    for (const [way, roofed] of covered) {
      roofed.sort((a, b) => a.from - b.from);
      const now: Divided = { roofed, open: openBetween(way, roofed) };
      const was = before?.divided.get(way);
      const stays = was && was.open.length === now.open.length && was.roofed.length === now.roofed.length && now.open.every((one, i) => isSame(one, was.open[i])) && now.roofed.every((one, i) => isSame(one, was.roofed[i]));
      divided.set(way, stays ? was : now);
      const { cx, cy, radius } = pieceTrace(way.piece);
      this.tunnelled.add(way, cx, cy, radius + REACH);
    }
    for (const gate of this.tunnels.gates) this.gates.add(gate, gate.x, gate.y, AROUND_GATE + Math.abs(gate.mouths[0].t));
    return divided;
  }

  /** The tracks that have to do with a tile. */
  private tracksIn(key: number): Tracks {
    const [ways, gates] = [this.tunnelled.in(key), this.gates.in(key)];
    if (!ways.length && !gates.length) return this.setting.tracksIn(key);
    return {
      open: this.setting.tracksIn(key).open.flatMap((open) => this.divided.get(open.way)?.open ?? open),
      roofed: ways.flatMap((way) => this.divided.get(way)!.roofed),
      gates,
    };
  }

  private askedOf(key: number, ground: Extent, before: Ground | null): AskedOfTile | null {
    if (!this.tunnelled.in(key).length && !this.gates.in(key).length) return this.setting.askedOf(key, ground);
    const known = knownNow(this.tracksIn(key), key, ground, before?.asked.get(key));
    this.asked.set(key, known);
    return known.asked;
  }

  // -------------------------------------------------------------------------
  // The tiles

  /** All the tiles that may not be level: where somebody has changed the ground, and round what stands higher than the table. */
  private concerned(): Set<number> {
    const keys = new Set(this.terrain.keys());
    for (const piece of this.table.pieces) {
      if (!isHeldUp(piece)) continue;
      const { cx, cy, radius } = pieceTrace(piece);
      for (const key of tilesRound(cx, cy, radius + REACH)) keys.add(key);
    }
    for (const { stand: { item: { pose: { x, y } }, radius }, z } of this.levels) {
      if (z <= 0) continue;
      for (const key of tilesRound(x, y, radius + MARGIN + z / FALL)) keys.add(key);
    }
    return keys;
  }

  /** Work out a tile, unless it is made of just the same things as before. */
  private work(key: number, before: Ground | null): void {
    const made = this.terrain.get(key);
    const terraces = this.plan.round.in(key).map((i) => this.levels[i]);
    const ground = { top: Math.max(made?.top ?? 0, 0), low: Math.min(made?.low ?? 0, 0) };
    for (const { z } of terraces) {
      ground.top = Math.max(ground.top, z);
      ground.low = Math.min(ground.low, z);
    }
    const asked = this.askedOf(key, ground, before);
    const from = [made, asked, ...terraces];
    const known = before?.tiles.get(key);
    this.tiles.set(key, known && isAlike(known.from, from) ? known : { from, heights: this.shaped(key, made, terraces, asked) });
  }

  private shaped(key: number, made: Tile | undefined, terraces: readonly Terrace[], asked: AskedOfTile | null): Float32Array | null {
    const heights = new Float32Array(SPAN * SPAN);
    if (made) for (let at = 0; at < heights.length; at++) heights[at] = made.heights[at] / FINE;
    levelTile(heights, terraces, key, made?.top ?? 0, made?.low ?? 0);
    if (asked) tileForTracks(heights, asked, key);
    return heights.some((h) => h !== 0) ? heights : null;
  }

  /** The squares of a portal as they were before, if the tunnels are the same and so is all of the ground round it. */
  private keepCuts(gate: Gate, before: Ground): boolean {
    if (before.tunnels !== this.tunnels) return false;
    const cuts = [...before.cuts].filter(([, cut]) => cut.gate === gate);
    const stays = ({ a, b }: Cut): boolean => [a, a + 1].every((i) => [b, b + 1].every((j) => {
      const key = keyOf(i >> 4, j >> 4);
      return this.tiles.has(key) && this.tiles.get(key) === before.tiles.get(key);
    }));
    if (!cuts.every(([, cut]) => stays(cut))) return false;
    for (const [square, cut] of cuts) this.cuts.set(square, cut);
    return true;
  }

  /** The squares that the wall of a portal goes through, with the ground on either side of it. */
  private cutAt(gate: Gate): void {
    const { mouths, x, y, h } = gate;
    const reach = Math.max(...mouths.map(({ way }) => way.level)) + SHOULDER + MARGIN;
    const near = mouths.flatMap((mouth) => mouth.near);
    const ends = [mouths[0].t - reach, mouths[mouths.length - 1].t + reach].map((t) => [x - Math.sin(h) * t, y + Math.cos(h) * t]);
    // one that stands on a line of the grid goes through the squares behind that
    const [west, east] = [Math.min(ends[0][0], ends[1][0]) - 1e-6, Math.max(ends[0][0], ends[1][0]) + 1e-6].map((mm) => Math.floor(mm / CELL));
    const [south, north] = [Math.min(ends[0][1], ends[1][1]) - 1e-6, Math.max(ends[0][1], ends[1][1]) + 1e-6].map((mm) => Math.floor(mm / CELL));
    for (let b = south; b <= north; b++) {
      for (let a = west; a <= east; a++) {
        const corners = [[a, b], [a + 1, b], [a, b + 1], [a + 1, b + 1]].map(([i, j]) => [i * CELL, j * CELL]);
        const before = corners.filter(([px, py]) => seenFromGate(gate, px, py)[0] >= 0).length;
        if (!before || before === 4 || this.cutIn(a, b)) continue;
        const atWall = corners.some(([px, py]) => {
          const { dist, way } = nearestFoot(near, px, py);
          return dist < way.level + SHOULDER;
        });
        if (!atWall) continue;
        const side = (which: 'front' | 'back'): number[] => corners.map(([px, py]) => {
          const key = keyOf(tileAt(px), tileAt(py));
          const tracks = this.tracksIn(key);
          const h = forTerraces(madeOn(this.terrain, px, py), this.plan.round.in(key).map((i) => this.levels[i]), px, py);
          return forTracks(h, askedAt(tracks, px, py, which), tracks.open.filter(isRaised), px, py);
        });
        this.cuts.set(squareOf(a, b), { a, b, gate, front: side('front'), back: side('back') });
      }
    }
  }
}

/** What is left of a way between its tunnels, which are in order. */
function openBetween(way: Way, roofed: readonly Roofed[]): Open[] {
  const parts: Open[] = [];
  let [from, gate]: [number, Gate | null] = [0, null];
  for (const next of roofed) {
    if (next.from > from + 1e-3) parts.push({ way, from, to: next.from, gates: [gate, next.gates[0]] });
    [from, gate] = [next.to, next.gates[1]];
  }
  if (from < way.path.len - 1e-3) parts.push({ way, from, to: way.path.len, gates: [gate, null] });
  return parts;
}

/** As high as the ground is under a thing, on an average. By the water it stays on the bank as long as any of that is left. */
function wantedBy({ spots }: Stand, terrain: Terrain): number {
  let [sum, top] = [0, -Infinity];
  for (const [x, y] of spots) {
    const h = madeOn(terrain, x, y);
    sum += h;
    top = Math.max(top, h);
  }
  const mean = sum / spots.length;
  return mean < 0 ? Math.min(top, 0) : mean;
}

/** Is a piece that is for the ground only above the table? The ground is brought up to it. */
const isHeldUp = (piece: PlacedPiece): boolean => piece.pose.z > LOW && waysOf(piece)[0].rests;

/** Has anything gone up with a hill that is not there any more, and has to have ground of its own? */
const ups = new WeakMap<readonly unknown[], boolean>();
function isAnyUp<T>(all: readonly T[], isUp: (one: T) => boolean): boolean {
  let known = ups.get(all);
  if (known === undefined) ups.set(all, (known = all.some(isUp)));
  return known;
}

/** The ground of every table that nobody has changed it on. There is nothing to be worked out for it. */
const FLAT = new Ground({ pieces: [], scenery: [], board: BOARD });
let last: Ground | null = null;

/** The ground of a table. The last one is kept, and the next one is made of it. */
export function groundOf(table: Table): Ground {
  const { pieces, scenery, board, terrain } = table;
  if (!terrain && !isAnyUp(scenery, isLifted) && !isAnyUp(pieces, isHeldUp)) {
    last = null;
    return FLAT;
  }
  const known = last?.table;
  if (last && known && known.pieces === pieces && known.scenery === scenery && known.board === board && known.terrain === terrain) return last;
  return (last = new Ground(table, last));
}
