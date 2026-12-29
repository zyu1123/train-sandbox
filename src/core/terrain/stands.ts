import type { SceneryItem } from '../layout';
import { type Pose, compose, normAngle } from '../math';
import { type Ground, type SceneryDef, distance, footprintDistance, getSceneryDef, groundsOf } from '../scenery';
import { Cells } from './cells';
import { CELL, HIGHEST } from './field';
import { CUTTING, FALL, MARGIN } from './ways';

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
  /** None of them reaches further than this from the middle. */
  radius: number;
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

const stands = new WeakMap<SceneryItem, Stand | null>();

/** The place that a thing takes where it is, or null if it needs none. */
export function standOf(item: SceneryItem): Stand | null {
  let stand = stands.get(item);
  if (stand === undefined) stands.set(item, (stand = makeStand(item)));
  return stand;
}

function makeStand(item: SceneryItem): Stand | null {
  const def = getSceneryDef(item.kind);
  const { sort, trackside, through, feet } = def;
  // boats float, and rocks and reeds stand wherever there is water
  if (isSlim(def) || def.on?.includes('water')) return null;
  const bound = !!trackside || !!through;
  // what hangs on the side of a viaduct stands on nothing, and neither does what is on a platform or a road; but what spans a road stands beside it
  if (bound ? trackside?.hangs && item.pose.z >= 1 : item.pose.z !== 0 && !feet) return null;
  const on = groundsOf(item, 0);
  return { item, on, radius: radiusOf(def), bound, cuts: sort !== 'fence' && !(bound && sort === 'post'), spots: spotsOn(on, item.pose, 0), round: spotsOn(on, item.pose, MARGIN) };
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

/** How all that is on a table stands there. */
export class Plan {
  readonly stands: readonly Stand[];
  /** The number of the stand that a thing has. */
  readonly numbers: ReadonlyMap<SceneryItem, number>;
  /** How high each of them is, if that does not depend on the ground. */
  readonly fixed: readonly (number | null)[];
  /** The numbers of those that have to do with a tile of the ground, and of those that stand on it. */
  readonly round = new Cells<number>();
  readonly over = new Cells<number>();
  private readonly near: (readonly { other: number; gap: number }[])[] = [];
  private readonly holders = new WeakMap<SceneryItem, SceneryItem | null>();

  constructor(scenery: readonly SceneryItem[]) {
    this.stands = scenery.flatMap((item) => standOf(item) ?? []);
    this.numbers = new Map(this.stands.map(({ item }, i) => [item, i]));
    this.stands.forEach(({ item: { pose: { x, y } }, radius }, i) => {
      this.round.add(i, x, y, radius + MARGIN + HIGHEST / CUTTING);
      this.over.add(i, x, y, radius + CELL);
    });
    this.fixed = this.fix();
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
      const under = this.over.at(x, y).map((i) => this.stands[i].item).find((other) => {
        const { sort, top } = getSceneryDef(other.kind);
        return top !== undefined && on.includes(sort) && Math.abs(top - z) < 0.5 && footprintDistance(other, x, y) === 0;
      });
      this.holders.set(item, (holder = under ?? null));
    }
    return holder;
  }

  /** What is bound to a track is as high as that, and a road that is joined to a level crossing as high as the crossing, and all that it leads to. */
  private fix(): (number | null)[] {
    const fixed = this.stands.map(({ bound, item }) => (bound ? item.pose.z : null));
    const ends = new Cells<{ pose: Pose; sort: string; stand: number }>();
    const all = this.stands.map(({ item: { kind, pose } }, stand) => {
      const { links } = getSceneryDef(kind);
      if (!links || links.sort === 'fence') return [];
      return links.ends.map((end) => ({ pose: compose({ ...pose, z: 0 }, end), sort: links.sort, stand }));
    });
    const reached = this.stands.flatMap((_, i) => (fixed[i] !== null && all[i].length ? [i] : []));
    if (!reached.length) return fixed;
    for (const end of all.flat()) ends.add(end, end.pose.x, end.pose.y, 1);
    for (const from of reached) {
      for (const { pose, sort } of all[from]) {
        const next = ends.at(pose.x, pose.y).find((end) => end.sort === sort && fixed[end.stand] === null && Math.hypot(end.pose.x - pose.x, end.pose.y - pose.y) < 1 && Math.abs(normAngle(end.pose.h - pose.h + Math.PI)) < 0.02);
        if (!next) continue;
        fixed[next.stand] = fixed[from];
        reached.push(next.stand);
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
