import type { SceneryItem } from '../layout';
import { type Pose, compose, normAngle } from '../math';
import { type Drawn, isDrawn } from '../roads/drawn';
import { type Ground, type SceneryDef, distance, footprintDistance, getSceneryDef, groundsOf, isBound } from '../scenery';
import { Cells } from './cells';
import { CELL, HIGHEST } from './field';
import { CUTTING, FALL, MARGIN, type Rectangle } from './ways';

/**
 * What stands on the table wants level ground under it. A house goes up and
 * down with the ground, on a terrace of its own, and so do roads and fields.
 * What belongs to a track stays as high as that: platforms, level crossings,
 * and the roads that lead to them.
 */

/** Things no wider than this stand on the ground as it is. */
const SLIM = 6;

type Spot = readonly [x: number, y: number];

/** The place of a thing, on ground that is level. */
export interface Stand {
  item: SceneryItem;
  /** The patches that it stands on: only its feet, if it has any. A river may run between them. */
  on: readonly Ground[];
  /** None of them reaches further than this from the middle, and all of them lie in this rectangle. */
  radius: number;
  within: Rectangle;
  /** It is as high as the track it belongs to. */
  bound: boolean;
  /** The ground round it is cut away if it is higher. A mast stands in whatever there is, and a fence as well. */
  cuts: boolean;
  /** Its middle, and spots on its edge and all round it where the ground has to be level still. */
  spots: readonly Spot[];
  round: readonly Spot[];
}

/** Does a thing stand on the ground as it is, a little sunk into it, however steep that may be? */
export const isSlim = ({ footprint: fp, trackside }: SceneryDef): boolean => !trackside && fp.shape === 'circle' && fp.r <= SLIM;

const radiusOf = ({ footprint: fp }: SceneryDef): number => (fp.shape === 'circle' ? fp.r : Math.hypot(fp.w, fp.d) / 2);

/** The middle of the ground that a thing takes, its corners and the middles of its sides, or as many spots so far beyond. */
function spotsOn(on: readonly Ground[], { x: mx, y: my }: Pose, margin: number): Spot[] {
  const spots: Spot[] = [[mx, my]];
  for (const { x, y, r, w, d, c, s } of on) {
    const [a, b] = r ? [r + margin, r + margin] : [w + margin, d + margin];
    const corner = r ? Math.SQRT1_2 : 1;
    for (const [u, v] of [[1, 0], [0, 1], [-1, 0], [0, -1], [corner, corner], [-corner, corner], [-corner, -corner], [corner, -corner]]) {
      spots.push([x + c * a * u - s * b * v, y + s * a * u + c * b * v]);
    }
  }
  return spots;
}

/** From west to east and from south to north, as far as any of these patches reaches. */
function rectangleOf(on: readonly Ground[]): Rectangle {
  let [west, south, east, north] = [Infinity, Infinity, -Infinity, -Infinity];
  for (const { x, y, r, w, d, c, s } of on) {
    const [wide, deep] = r ? [r, r] : [Math.abs(c) * w + Math.abs(s) * d, Math.abs(s) * w + Math.abs(c) * d];
    [west, south, east, north] = [Math.min(west, x - wide), Math.min(south, y - deep), Math.max(east, x + wide), Math.max(north, y + deep)];
  }
  return [west, south, east, north];
}

const stands = new WeakMap<SceneryItem, Stand | null>();

/** The place that a thing takes where it is, or null if it needs none. */
export function standOf(item: SceneryItem): Stand | null {
  let stand = stands.get(item);
  if (stand === undefined) stands.set(item, (stand = makeStand(item)));
  return stand;
}

function makeStand(item: SceneryItem): Stand | null {
  // a drawn road goes up and down with the ground that it lies on
  if (isDrawn(item)) return null;
  const def = getSceneryDef(item.kind);
  const { sort, trackside, feet } = def;
  // boats float, and rocks and reeds stand wherever there is water
  if (isSlim(def) || def.on?.includes('water')) return null;
  const bound = isBound(def);
  // what hangs on the side of a viaduct stands on nothing, and neither does what is on a platform or a road; but what spans a road stands beside it
  if (bound ? trackside?.hangs && item.pose.z >= 1 : item.pose.z !== 0 && !feet) return null;
  const on = groundsOf(item, 0);
  return { item, on, radius: radiusOf(def), within: rectangleOf(on), bound, cuts: sort !== 'fence' && !(bound && sort === 'post'), spots: spotsOn(on, item.pose, 0), round: spotsOn(on, item.pose, MARGIN) };
}

/** How far a spot is from the ground that a thing takes. */
export function offStand({ on }: Stand, x: number, y: number): number {
  let least = Infinity;
  for (const ground of on) least = Math.min(least, distance(ground, x, y));
  return least;
}

/** So far from a thing that stands at a height, the ground may be no higher than this, and no lower. */
export const mostRound = (z: number, off: number): number => z + Math.max(off - MARGIN, 0) * CUTTING;
export const leastRound = (z: number, off: number): number => z - Math.max(off - MARGIN, 0) * FALL;

/** What belongs to a raised track stays up there, whatever stands below it. The bank down to that is as steep as it has to be, but no steeper than this, or the street at its foot would be buried. */
const SHEER = 4.7;
export const heldRound = ({ bound }: Stand, z: number, off: number): number => (bound ? z - Math.max(off - MARGIN, 0) * SHEER : leastRound(z, off));

/** Terraces further from each other than this have nothing to do with one another. */
const FAR = 90;

const gaps = new WeakMap<Stand, WeakMap<Stand, number>>();

/** What there is between two things. */
function gapBetween(a: Stand, b: Stand): number {
  let known = gaps.get(a);
  if (!known) gaps.set(a, (known = new WeakMap()));
  let gap = known.get(b);
  if (gap === undefined) {
    gap = Math.min(...a.spots.map(([x, y]) => offStand(b, x, y)), ...b.spots.map(([x, y]) => offStand(a, x, y)));
    known.set(b, gap);
  }
  return gap;
}

/** Track no higher than this lies on the table, as far as what belongs to it is concerned. */
const ON_TABLE = 0.5;
/** A road on the way to a level crossing that is higher than that is as high as the crossing for as long as the ground is no further off than this. */
const ALONG = 8;

/** Is a thing bound to a track that is above the table? It has to have ground under it there, even if nobody has made any. */
export const isLifted = (item: SceneryItem): boolean => item.pose.z > ON_TABLE && !!standOf(item)?.bound;

/** How all that is on a table stands there. */
export class Plan {
  readonly stands: readonly Stand[];
  /** The number of the stand that a thing has. */
  readonly numbers: ReadonlyMap<SceneryItem, number>;
  /** How high each of them is that is bound to a track. */
  private readonly bound: readonly (number | null)[];
  /** Level crossings with roads to them, and how high these are where no crossing is above the table. */
  private crossed: readonly number[] = [];
  private usual: readonly (number | null)[] | null = null;
  private joints: readonly (readonly number[])[] = [];
  /** The numbers of those that have to do with a tile of the ground, and of those that stand on it. */
  readonly round = new Cells<number>();
  readonly over = new Cells<number>();
  private readonly near: (readonly { other: number; gap: number }[])[] = [];
  private readonly holders = new WeakMap<SceneryItem, SceneryItem | null>();
  readonly roads: readonly Drawn[];

  constructor(scenery: readonly SceneryItem[]) {
    this.stands = scenery.flatMap((item) => standOf(item) ?? []);
    this.roads = scenery.filter(isDrawn);
    this.numbers = new Map(this.stands.map(({ item }, i) => [item, i]));
    this.stands.forEach(({ item: { pose: { x, y } }, radius }, i) => {
      this.round.add(i, x, y, radius + MARGIN + HIGHEST / CUTTING);
      this.over.add(i, x, y, radius + CELL);
    });
    this.bound = this.stands.map(({ bound, item }) => (bound ? item.pose.z : null));
    this.join();
  }

  /** Others that are so near to one that neither can be much higher than the other. */
  beside(number: number): readonly { other: number; gap: number }[] {
    return (this.near[number] ??= this.look(number));
  }

  private look(number: number): { other: number; gap: number }[] {
    const stand = this.stands[number];
    const { x, y } = stand.item.pose;
    return this.round.at(x, y).flatMap((other) => {
      const { cuts, radius, item: { pose } } = this.stands[other];
      if (other === number || !cuts || Math.hypot(x - pose.x, y - pose.y) > stand.radius + radius + FAR) return [];
      const gap = gapBetween(stand, this.stands[other]);
      return gap < FAR ? [{ other, gap }] : [];
    });
  }

  /** What a thing stands on that stands on another one: somebody on a platform, a car on a road. */
  holderOf(item: SceneryItem): SceneryItem | null {
    const { on, trackside } = getSceneryDef(item.kind);
    const { x, y, z } = item.pose;
    if (!on || trackside || z === 0) return null;
    let holder = this.holders.get(item);
    if (holder === undefined) {
      const under = [...this.over.at(x, y).map((i) => this.stands[i].item), ...this.roads].find((other) => {
        const { sort, top } = getSceneryDef(other.kind);
        return top !== undefined && on.includes(sort) && Math.abs(top - z) < 0.5 && footprintDistance(other, x, y) === 0;
      });
      this.holders.set(item, (holder = under ?? null));
    }
    return holder;
  }

  /** Which roads lead on from each other, if there is a level crossing among them. */
  private join(): void {
    const all = this.stands.map(({ item: { kind, pose } }, stand) => {
      const { links } = getSceneryDef(kind);
      if (!links || links.sort === 'fence') return [];
      return links.ends.map((end) => ({ pose: compose({ ...pose, z: 0 }, end), sort: links.sort, stand }));
    });
    this.crossed = this.stands.flatMap((_, i) => (this.bound[i] !== null && all[i].length ? [i] : []));
    if (!this.crossed.length) return;
    const ends = new Cells<{ pose: Pose; sort: string; stand: number }>();
    for (const end of all.flat()) ends.add(end, end.pose.x, end.pose.y, 1);
    this.joints = all.map((own) =>
      own.flatMap(({ pose, sort, stand }) =>
        ends.at(pose.x, pose.y)
          .filter((end) => end.stand !== stand && end.sort === sort && Math.hypot(end.pose.x - pose.x, end.pose.y - pose.y) < 1 && Math.abs(normAngle(end.pose.h - pose.h + Math.PI)) < 0.02)
          .map((end) => end.stand),
      ),
    );
  }

  /**
   * How high each of them is, as far as that does not depend on the ground,
   * which is so high where each of them wants to stand. What is bound to a track
   * is as high as that, and a road that is joined to a level crossing as high as
   * the crossing. On the table that goes for all that it leads to, and on a hill
   * for as long as the ground goes along.
   */
  fixed(wanted: ArrayLike<number>): readonly (number | null)[] {
    if (!this.crossed.some((i) => this.bound[i]! > ON_TABLE)) return (this.usual ??= this.spread(() => true));
    return this.spread((stand, z) => z <= ON_TABLE || Math.abs(wanted[stand] - z) < ALONG);
  }

  private spread(goesAlong: (stand: number, z: number) => boolean): readonly (number | null)[] {
    const { bound, joints } = this;
    if (!this.crossed.length) return bound;
    const fixed = bound.slice();
    const reached = [...this.crossed];
    for (const from of reached) {
      for (const next of joints[from]) {
        if (fixed[next] !== null || !goesAlong(next, fixed[from]!)) continue;
        fixed[next] = fixed[from];
        reached.push(next);
      }
    }
    return fixed;
  }
}

const plans = new WeakMap<readonly SceneryItem[], Plan>();

export function planOf(scenery: readonly SceneryItem[]): Plan {
  let plan = plans.get(scenery);
  if (!plan) plans.set(scenery, (plan = new Plan(scenery)));
  return plan;
}
