import type { SceneryItem } from '../layout';
import { type SceneryDef, getSceneryDef } from '../scenery/catalogue';
import { type Ground, farthest, groundsOf, patchesAt, reachOf } from '../scenery/patches';

/** Ground where no pier can stand: on a road, or where anything else is already. */

export interface Kept {
  ground: Ground;
  /** From its middle to its furthest corner. */
  far: number;
  /** How high up it is taken, by what stands there or by whoever passes. */
  room: number;
}

/** On a platform or on the side of a viaduct things are above the ground, and those on a road or in a field nearly on it. What belongs to a track on a hill has the ground brought up to it. */
const ON_GROUND = 5;
const isAbove = ({ trackside, through }: SceneryDef, z: number): boolean => z > ON_GROUND && !through && (!trackside || !!trackside.hangs);

const keeps = new WeakMap<SceneryItem, readonly Kept[]>();

/** What of the ground an item keeps for itself. In the open that is only what stands about there. */
export function keptBy(item: SceneryItem): readonly Kept[] {
  let kept = keeps.get(item);
  if (!kept) keeps.set(item, (kept = keep(item)));
  return kept;
}

function keep(item: SceneryItem): Kept[] {
  const def = getSceneryDef(item.kind);
  const { free, open, height, passes = 0, level } = def;
  if (free || isAbove(def, item.pose.z)) return [];
  const grounds = open ? patchesAt(item.pose, open) : groundsOf(item, level ? 0 : Infinity);
  return grounds.map((ground) => ({ ground, far: farthest(ground), room: Math.max(height, passes) }));
}

/** The same for all the things within so far of a spot. */
export const keptRound = (scenery: readonly SceneryItem[], x: number, y: number, far: number): Kept[] =>
  scenery.flatMap((item) => (Math.hypot(item.pose.x - x, item.pose.y - y) < reachOf(item) + far ? keptBy(item) : []));
