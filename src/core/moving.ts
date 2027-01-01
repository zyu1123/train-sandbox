import { besideTrack, holds } from './board';
import { type FreePort, type Layout, type PlacedPiece, type SceneryItem, type Topology, endsOf, midOf, nearestOnPiece, pieceTrace, portKey } from './layout';
import { type Blocked, inItsWay } from './laying';
import { type Pose, clamp, compose, meet, normAngle, pose, seenFrom } from './math';
import { pathPoseAt } from './path';
import { getDef } from './pieces';
import { isDrawn, middleOfRoad } from './roads/drawn';
import { type GroundAt, LEVEL as ON_TABLE } from './piers';
import { type SceneryConflict, floorAt, getSceneryDef, isBound, linkEndsOf, linkUp, reachOf, sceneryConflict } from './scenery';
import { displaced } from './terrain/changes';
import { Ground, groundOf } from './terrain/ground';
import { planOf } from './terrain/stands';

/**
 * Part of what is on a table, picked up and put down somewhere else on it. All
 * of it goes and turns as one, so that it lies there as it did before.
 */
export interface Part {
  pieces: readonly PlacedPiece[];
  items: readonly SceneryItem[];
}

// ---------------------------------------------------------------------------
// What there is of it

/** What hangs on the side of a line up in the air is no further from the middle of the track than this, and no more above or below it. */
const HANGS_WITHIN = 24;
const LEVEL_WITH_IT = 6;

/** The piece of track that something hangs on, or null if it stands on its own. */
function hangerOf({ kind, pose: at }: SceneryItem, layout: Layout): PlacedPiece | null {
  const { x, y, z } = at;
  if (!getSceneryDef(kind).trackside?.hangs || groundOf(layout).under(at) < 1) return null;
  let hanger: PlacedPiece | null = null;
  let least = HANGS_WITHIN;
  for (const piece of layout.pieces) {
    const { cx, cy, radius } = pieceTrace(piece);
    if (Math.hypot(x - cx, y - cy) > radius + least) continue;
    const { path, s, dist } = nearestOnPiece(piece, x, y);
    const high = piece.pose.z + pathPoseAt(getDef(piece.def).paths[path], s).z;
    if (dist < least && Math.abs(high - z) < LEVEL_WITH_IT) [hanger, least] = [piece, dist];
  }
  return hanger;
}

/** What stands on another thing or hangs on a piece of track, by its name, and the name of that. */
export type Rides = ReadonlyMap<string, string>;

/** All that has these names, and whatever stands on any of it or hangs on it: that has to go where it goes. */
export function withAllOnThem(layout: Layout, names: ReadonlySet<string>): { part: Part; rides: Rides } {
  const { pieces, scenery } = layout;
  const plan = planOf(scenery);
  const rides = new Map<string, string>();
  for (const item of scenery) {
    const on = plan.holderOf(item) ?? hangerOf(item, layout);
    if (on && names.has(on.id)) rides.set(item.id, on.id);
  }
  return { part: { pieces: pieces.filter(({ id }) => names.has(id)), items: scenery.filter(({ id }) => names.has(id) || rides.has(id)) }, rides };
}

/** The table without it. What there is none of in it stays the same list, and with that all that has been found out about it. */
export function without(layout: Layout, { pieces, items }: Part): Layout {
  const rest = <T>(all: T[], gone: readonly T[]): T[] => {
    if (!gone.length) return all;
    const out = new Set(gone);
    return all.filter((one) => !out.has(one));
  };
  return { ...layout, pieces: rest(layout.pieces, pieces), scenery: rest(layout.scenery, items) };
}

/** The table with these things in the places of those that have the same names. */
export function withThese(layout: Layout, { pieces, items }: Part): Layout {
  const now = <T extends { id: string }>(all: T[], these: readonly T[]): T[] => {
    if (!these.length) return all;
    const byName = new Map(these.map((one) => [one.id, one]));
    return all.map((one) => byName.get(one.id) ?? one);
  };
  return { ...layout, pieces: now(layout.pieces, pieces), scenery: now(layout.scenery, items) };
}

/** The names of all things on a table whose middle is in a frame. That may depend on how high they are, which `standing` tells of what is no track. */
export function namesWithin({ pieces, scenery }: Layout, standing: (item: SceneryItem) => number, isIn: (x: number, y: number, z: number) => boolean): string[] {
  const track = pieces.filter((piece) => {
    const { x, y, z } = midOf(piece);
    return isIn(x, y, z);
  });
  const others = scenery.filter((item) => {
    const { x, y } = isDrawn(item) ? middleOfRoad(item) : item.pose;
    return isIn(x, y, standing(item));
  });
  return [...track, ...others].map(({ id }) => id);
}

// ---------------------------------------------------------------------------
// The way that it goes

/** A way to go over the table and to turn on it: what lay at a pose lies at `compose(motion, pose)` after that. */
export type Motion = Pose;
export const STILL: Motion = pose();

/** The one that takes what lies at `from` to `to`. */
export function motionTo(from: Pose, to: Pose): Motion {
  const h = normAngle(to.h - from.h);
  const turned = compose(pose(0, 0, h), from);
  return pose(to.x - turned.x, to.y - turned.y, h, to.z - from.z);
}

/** Track that has gone such a way. */
export const gone = (pieces: readonly PlacedPiece[], motion: Motion): PlacedPiece[] => pieces.map((one) => ({ ...one, pose: compose(motion, one.pose) }));

/** Things that have done so. Only what belongs to a track goes up and down with that: everything else stands on the ground, or on another thing. */
export const goneAlong = (items: readonly SceneryItem[], motion: Motion): SceneryItem[] =>
  items.map((one) => ({ ...one, pose: { ...compose(motion, one.pose), z: one.pose.z + (isBound(getSceneryDef(one.kind)) ? motion.z : 0) } }));

/** An end that others of its sort can be joined to: of a line of track, or of a road, a river, a field or a fence. */
export interface End {
  /** The ends of track are as high as that is, and those of everything else as the ground. */
  pose: Pose;
  /** How high above the ground it is, where whatever is moved stays as high above that as it was. */
  above?: number;
  /** What it can be joined to is of the same sort. Drawn roads that are narrower than those that are laid go only with their own kind. */
  sort: string;
  /** The end of the piece of track that it is, if it is one. */
  port?: FreePort;
}

const trackEnd = (port: FreePort, bed: GroundAt | null): End => ({ pose: port.pose, sort: port.joint, port, ...(bed && { above: port.pose.z - bed(port.pose.x, port.pose.y) }) });

/** The ends of these things that nothing among them is joined to. */
function linkEnds(items: readonly SceneryItem[], bed: GroundAt | null): End[] {
  const all = items.flatMap((item): End[] => {
    const { ends, sort = item.kind } = linkEndsOf(item);
    return ends.map(({ at }) => ({ pose: { ...at, z: bed?.(at.x, at.y) ?? 0 }, sort }));
  });
  return all.filter((end) => !all.some((other) => other.sort === end.sort && linkUp(end.pose, other.pose)));
}

/** The open ends of what is left on a table, which something else can be joined to. `bed` tells how high the ground is, if that matters. */
export const openEnds = ({ freePorts }: Topology, { scenery }: Layout, bed: GroundAt | null = null): End[] => [...freePorts.map((port) => trackEnd(port, bed)), ...linkEnds(scenery, bed)];

/** The ends that part of a table has once it has been taken from the rest. */
export function endsOfPart({ pieces, items }: Part, { joints }: Topology, bed: GroundAt | null = null): End[] {
  const own = new Set(pieces.map(({ id }) => id));
  const track = pieces.flatMap(endsOf).filter(({ ref: { piece, port } }) => {
    const joined = joints.get(portKey(piece, port));
    return !joined || !own.has(joined.piece);
  });
  return [...track.map((port) => trackEnd(port, bed)), ...linkEnds(items, bed)];
}

/** Two ends that would meet, by their places in the lists, and the motion that has them do so. */
export interface Meeting {
  mine: number;
  theirs: number;
  motion: Motion;
}

/** Being turned counts as much as going so many millimetres further for every radian. */
const TURNED = 8;
/** An end of the other system is refused, and that is all that it is good for. */
const MISFIT = 1000;
const LEVEL = 0.5;

/** Can two ends be brought together at all? T and K cannot be joined, but one may be held against the other. What cannot be raised or lowered has to be as high already, or as high above the ground. */
function goTogether({ sort, port, above, pose: { z } }: End, other: End, rises: boolean): boolean {
  if (!port || !other.port) return sort === other.sort;
  return rises || Math.abs(z - other.pose.z) < LEVEL || (above !== undefined && other.above !== undefined && Math.abs(above - other.above) < 2 * LEVEL);
}

/**
 * How part of a table goes from where it lay to have one of its ends meet an
 * open one of the rest. `off` tells how far something is out of the way that
 * has gone like that, which must be no more than `within`, and `turned` how far
 * it has been turned already. Of several such ways it is the shortest.
 */
export function joining(ends: readonly End[], open: readonly End[], off: (motion: Motion) => number, within: number, turned: number, rises: boolean): Meeting | null {
  let best: Meeting | null = null;
  let least = Infinity;
  for (const [mine, end] of ends.entries()) {
    for (const [theirs, other] of open.entries()) {
      if (!goTogether(end, other, rises)) continue;
      const motion = meet(end.pose, other.pose);
      const far = off(motion);
      if (far > within) continue;
      const cost = far + TURNED * Math.abs(normAngle(motion.h - turned)) + (end.sort === other.sort ? 0 : MISFIT);
      if (cost >= least) continue;
      best = { mine, theirs, motion };
      least = cost;
    }
  }
  return best;
}

/** The next way round that it can be joined to the same end. Null if there is no other. */
export function joinedByNext({ mine, theirs }: Meeting, ends: readonly End[], open: readonly End[], rises: boolean): Meeting | null {
  const other = open[theirs];
  for (let i = 1; i < ends.length; i++) {
    const next = (mine + i) % ends.length;
    if (ends[next].sort === other.sort && goTogether(ends[next], other, rises)) return { mine: next, theirs, motion: meet(ends[next].pose, other.pose) };
  }
  return null;
}

// ---------------------------------------------------------------------------
// What stands on it

/** What stood on something that goes from `before` to `now`. That may be made to another measure there: what stands on a platform stays as far across it as it was, and on it. */
export function alongWith(riders: readonly SceneryItem[], before: SceneryItem, now: SceneryItem): SceneryItem[] {
  const [was, is] = [getSceneryDef(before.kind), getSceneryDef(now.kind)];
  const [old, own] = [was.footprint, is.footprint];
  return riders.map((rider) => {
    const at = seenFrom(before.pose, rider.pose.x, rider.pose.y);
    const h = normAngle(rider.pose.h - before.pose.h);
    if (old.shape === 'rect' && own.shape === 'rect' && old.d !== own.d) {
      const { footprint } = getSceneryDef(rider.kind);
      const deep = footprint.shape === 'circle' ? footprint.r : (Math.abs(Math.sin(h)) * footprint.w + Math.abs(Math.cos(h)) * footprint.d) / 2;
      const room = Math.max(own.d / 2 - deep, 0);
      at.y = clamp((at.y * own.d) / old.d, -room, room);
    }
    return { ...rider, pose: compose(now.pose, pose(at.x, at.y, h, is.top ?? 0)) };
  });
}

/** The same things, each as high as whatever it stands on now: the platform or the road that is there, or the ground. What hung on a line that stays behind comes down to where a track would lie, by `bedAt`. */
export function onWhatIsThere(items: readonly SceneryItem[], rides: Rides, scenery: readonly SceneryItem[], bedAt = ON_TABLE): SceneryItem[] {
  return items.map((item) => {
    const def = getSceneryDef(item.kind);
    if (rides.has(item.id) || (!def.on && !def.trackside?.hangs)) return item;
    const { x, y, z: high } = item.pose;
    const z = def.on ? floorAt(def, x, y, scenery) : bedAt(x, y);
    const isOnIt = z === high || (!def.on && z > 0 && Math.abs(z - high) < LEVEL_WITH_IT);
    return isOnIt ? item : { ...item, pose: { ...item.pose, z } };
  });
}

// ---------------------------------------------------------------------------
// Whether it can lie there

/** Those of the things that cannot lie where they are, by their names, and why. The first of them is what the others are told by. */
export type Conflicts = ReadonlyMap<string, Blocked | SceneryConflict>;

/** What is further from something than this, at its nearest, is not in its way, whatever the two of them are. */
const CLEAR = 60;

/** All that is left on a table, to be asked what it has against something being put down there. Most of what is moved about is nowhere near any of it, and that is soon told. */
export class Rest {
  /** Everything on it by the circle that it lies in. */
  private readonly circles: readonly (readonly [x: number, y: number, r: number])[];

  constructor(readonly layout: Layout) {
    this.circles = [
      ...layout.pieces.map((piece) => [pieceTrace(piece).cx, pieceTrace(piece).cy, pieceTrace(piece).radius] as const),
      ...layout.scenery.map((item) => [item.pose.x, item.pose.y, reachOf(item)] as const),
    ];
  }

  /** Is an edge of the table, or anything on it, so near to such a circle that it may matter? */
  private isNear(x: number, y: number, r: number, margin: number): boolean {
    return !holds(this.layout.board, x, y, r + margin) || this.circles.some(([cx, cy, far]) => (cx - x) ** 2 + (cy - y) ** 2 < (r + far + CLEAR) ** 2);
  }

  /**
   * What cannot lie on this one of a part that has gone some way: what is in
   * the way of it as the ground is now. `before` is the same as it was, piece
   * by piece and thing by thing, and `standing` how high things stand. What
   * `rides` on others of them stands where it stood.
   */
  against({ pieces, items }: Part, before: Part, motion: Motion, rides: Rides, standing: (item: SceneryItem) => number): Conflicts {
    const { layout } = this;
    const ground = groundOf(layout);
    const groundAt = (x: number, y: number): number => ground.at(x, y);
    const found = new Map<string, Blocked | SceneryConflict>();
    for (const [i, piece] of pieces.entries()) {
      const { cx, cy, radius } = pieceTrace(before.pieces[i]);
      const { x, y } = compose(motion, pose(cx, cy));
      const why = this.isNear(x, y, radius, besideTrack(getDef(piece.def))) ? inItsWay(piece, layout) : null;
      if (why) found.set(piece.id, why);
    }
    for (const item of items) {
      const why = this.isNear(item.pose.x, item.pose.y, reachOf(item), 0) ? sceneryConflict(item, layout.pieces, layout.scenery, layout.board, standing, groundAt) : null;
      if (why && (why !== 'edge' || !rides.has(item.id))) found.set(item.id, why);
    }
    return found;
  }

  /** Would the ground change so much for it that something had to go? That takes a while to find out, and matters only where there are hills. */
  wouldGiveWay({ pieces, items }: Part): boolean {
    const { layout } = this;
    if (!layout.terrain) return false;
    const before = groundOf(layout);
    const all = { ...layout, pieces: [...layout.pieces, ...pieces], scenery: [...layout.scenery, ...items] };
    const now = new Ground(all, before);
    return displaced(all, before, now).length > 0;
  }
}
