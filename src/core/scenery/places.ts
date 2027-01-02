import type { PlacedPiece, SceneryItem } from '../layout';
import { type Pose, compose, meet, normAngle, pose } from '../math';
import { pathPoseAt } from '../path';
import { getDef } from '../pieces';
import { type GroundAt, LEVEL } from '../piers';
import { besideCourse, onCourse } from '../roads/course';
import { coursesOf, halfOf, isDrawn, openEnds } from '../roads/drawn';
import { type Fitted, platformBeside } from './alongside';
import { type Lean, UPRIGHT, isLeft, nearestSpot, onTheGround, tracksidePose } from './beside';
import { LANE, type LinkSort, ROAD_WIDTH, type SceneryDef, getSceneryDef, isBound } from './catalogue';
import { footprintDistance } from './patches';

/** Where things belong: beside the track (see beside.ts), round it, on from others of their sort, or in the lane of a road. */

// ---------------------------------------------------------------------------
// Round the track

/** Turned about, it faces the other way. */
const about = (at: Pose, turned: boolean): Pose => (turned ? { ...at, h: normAngle(at.h + Math.PI) } : at);

/** Where an item stands that the track runs through: over the nearest track on the ground, with its front along it. */
export function throughPose(pieces: readonly PlacedPiece[], x: number, y: number, def: SceneryDef, within: number, turned = false, floor = 0, groundAt = LEVEL): Pose | null {
  const { through } = def;
  if (!through) return null;
  const best = nearestSpot(pieces, x, y, within, UPRIGHT, floor, (track, trace) => (track.kind === 'straight' || track.kind === 'curve') && !track.half && !track.rise && onTheGround(track, trace, groundAt), false);
  if (!best) return null;
  const on = compose(best.piece.pose, pathPoseAt(getDef(best.piece.def).paths[best.path], best.s));
  // what faces along the track has its right-hand side to the right of it
  const ways = [0, Math.PI].flatMap((way) => through.at.map((rails) => {
    const facing = { ...on, h: normAngle(on.h + way - Math.PI / 2) };
    return { way, at: compose(facing, pose(-rails, 0)) };
  }));
  const wanted = ways.filter(({ way }) => (way !== 0) === turned);
  // of two places the one on the side that is pointed at
  const near = (at: Pose): number => Math.hypot(at.x - x, at.y - y);
  return wanted.reduce((a, b) => (near(b.at) < near(a.at) - 1e-6 ? b : a)).at;
}

// ---------------------------------------------------------------------------
// On from others

/** Do two outward-facing ends meet head on? */
export const linkUp = (a: Pose, b: Pose): boolean => Math.hypot(a.x - b.x, a.y - b.y) < 1 && Math.abs(normAngle(a.h - b.h + Math.PI)) < 0.02;

/** The ends of an item that others can be joined to: which sort they are of, how each lies on the table, and which way it looks in the item's own frame. A road that is drawn has them if it is as wide as those that are laid. */
export function linkEndsOf(item: SceneryItem): { sort?: LinkSort; ends: { at: Pose; own: number }[] } {
  if (isDrawn(item)) return { sort: halfOf(item.kind) === ROAD_WIDTH / 2 ? 'road' : undefined, ends: openEnds(item).map((at) => ({ at, own: 0 })) };
  const { links } = getSceneryDef(item.kind);
  return { sort: links?.sort, ends: links?.ends.map((end) => ({ at: compose(item.pose, end), own: end.h })) ?? [] };
}

/**
 * Where an item with links goes when the cursor is at (x, y): run on from the
 * open end that brings it under the cursor, or within `within` of it. Null if
 * there is no such end. It lies the same way round as what it joins, if it can,
 * and each `turn` has it join by its next end. A level crossing that the road
 * comes to before the track does is as high as that would lie there, by `bedAt`.
 */
export function linkedPose(scenery: Iterable<SceneryItem>, x: number, y: number, def: SceneryDef, within: number, turn = 0, bedAt = LEVEL): Pose | null {
  const own = def.links;
  if (!own) return null;
  const all: { end: Pose; mate: Pose }[] = [];
  for (const item of scenery) {
    const theirs = linkEndsOf(item);
    if (theirs.sort !== own.sort) continue;
    for (const { at, own: way } of theirs.ends) {
      const same = own.ends.findIndex((mate) => Math.abs(normAngle(mate.h - way + Math.PI)) < 0.02);
      all.push({ end: at, mate: own.ends[(Math.max(same, 0) + turn) % own.ends.length] });
    }
  }

  let best: Pose | null = null;
  let bestD = Infinity;
  for (const { end, mate } of all) {
    if (all.some((other) => linkUp(end, other.end))) continue;
    const at = { ...meet(mate, end), z: 0 };
    if (footprintDistance({ id: '', kind: def.id, pose: at, variant: 0 }, x, y) > within) continue;
    const d = Math.hypot(at.x - x, at.y - y);
    if (d < bestD) {
      best = at;
      bestD = d;
    }
  }
  return best && onItsBed(def, best, bedAt);
}

/** What belongs to a track is as high as that would be, if there is none. */
const onItsBed = (def: SceneryDef, at: Pose, bedAt: GroundAt): Pose => (isBound(def) ? { ...at, z: bedAt(at.x, at.y) } : at);

// ---------------------------------------------------------------------------
// On the road

/** The nearest spot in the middle of a road, and which way it leads there. Null if nobody drives on it. */
function onRoad(road: SceneryItem, x: number, y: number): Pose | null {
  const found = coursesOf(road).map((course) => ({ course, ...besideCourse(course, x, y) }));
  if (!found.length) return null;
  const { course, s } = found.reduce((a, b) => (b.dist < a.dist ? b : a));
  const at = onCourse(course, s);
  return pose(at.x, at.y, at.h);
}

/** A road narrower than this has one lane for both ways. */
const TWO_LANES = 14;

/** Where a car goes that is held over a road: into the lane that is pointed at, looking the way that lane is driven in its country, or the other way if it is `turned`. */
export function lanePose(scenery: Iterable<SceneryItem>, x: number, y: number, def: SceneryDef, turned = false): Pose | null {
  if (!def.drives) return null;
  const right = (def.drives === 'right') !== turned;
  for (const item of scenery) {
    if (footprintDistance(item, x, y) > 0) continue;
    const middle = onRoad(item, x, y);
    if (!middle) continue;
    const left = isLeft(middle, x, y);
    const off = isDrawn(item) && halfOf(item.kind) < TWO_LANES ? 0 : LANE;
    const lane = compose(middle, pose(0, left ? off : -off, left ? 0 : Math.PI));
    // it looks the way of its +y
    return about({ ...lane, h: normAngle(lane.h - Math.PI / 2), z: getSceneryDef(item.kind).top ?? 0 }, right);
  }
  return null;
}

/** Where a gate goes that is held over a road: across the middle of it, with its feet on either side, and its front to whoever comes along, or the other way if it is `turned`. */
export function spanPose(scenery: Iterable<SceneryItem>, x: number, y: number, def: SceneryDef, turned = false): Pose | null {
  if (!def.spans) return null;
  for (const item of scenery) {
    const under = getSceneryDef(item.kind);
    // a bridge has nothing beside it to stand on
    if (under.sort !== 'road' || under.feet || footprintDistance(item, x, y) > 0) continue;
    const middle = onRoad(item, x, y);
    if (!middle) continue;
    return about({ ...middle, h: normAngle(middle.h - Math.PI / 2), z: 0 }, turned);
  }
  return null;
}

// ---------------------------------------------------------------------------

/** How near the track the cursor must be for something that belongs there to go there. */
const TRACKSIDE_REACH = 48;
const THROUGH_REACH = 34;
/** How near the cursor must be to where the next length of road would lie for it to join on. */
const LINK_REACH = 30;

interface Table {
  pieces: PlacedPiece[];
  scenery: SceneryItem[];
}

/**
 * Where an item goes that is held at (x, y), if there is something near that
 * it belongs to. Null if there is not. `turn` is how many times it has been
 * turned since, which has it join another way round. The line of sight meets
 * the ground at the height of `floor`.
 */
export function placeFor(def: SceneryDef, { pieces, scenery }: Table, x: number, y: number, lean: Lean, turn = 0, floor = 0, groundAt = LEVEL, bedAt = LEVEL): Pose | null {
  const turned = turn % 2 === 1;
  const [px, py] = [x + lean.x * floor, y + lean.y * floor];
  return (
    tracksidePose(pieces, x, y, def, TRACKSIDE_REACH, lean, floor, groundAt) ??
    throughPose(pieces, px, py, def, THROUGH_REACH, turned, floor, groundAt) ??
    linkedPose(scenery, px, py, def, LINK_REACH, turn, bedAt) ??
    lanePose(scenery, px, py, def, turned) ??
    spanPose(scenery, px, py, def, turned)
  );
}

/** How something is held: how the line of sight of whoever holds it leans, how high the ground is where that meets it, and how many times it has been turned. */
interface Held {
  lean?: Lean;
  floor?: number;
  turn?: number;
  /** A car keeps to the right there, whatever it does where it comes from. */
  right?: boolean;
  /** How high the ground is anywhere, if that is not as level as the table, and how high a track would be that is laid there. */
  groundAt?: GroundAt;
  bedAt?: GroundAt;
}

/** Where something of a kind goes that is held at (x, y), and what becomes of it there, if there is anything near that it belongs to. */
export function fittedAt(kind: string, table: Table, x: number, y: number, { lean = UPRIGHT, floor = 0, turn = 0, right = false, groundAt = LEVEL, bedAt = LEVEL }: Held = {}): Fitted | null {
  const def = getSceneryDef(kind);
  if (def.sort === 'platform') return platformBeside(kind, table, x, y, { lean, floor, turned: turn % 2 === 1, groundAt });
  const at = placeFor(right && def.drives ? { ...def, drives: 'right' } : def, table, x, y, lean, turn, floor, groundAt, bedAt);
  return at && { kind, pose: at };
}

/**
 * Where an item goes that belongs to nothing near by: wherever it is put, on
 * what is there. Whoever points at the top of a platform points at a spot on
 * the table behind it, as far as `lean` tells. If there are hills, the ground is
 * met at the height of `floor`, `standing` says how high other things are, and
 * `bedAt` how high a track would be.
 */
export function loosePose(def: SceneryDef, { scenery }: Pick<Table, 'scenery'>, x: number, y: number, h: number, lean = UPRIGHT, floor = 0, standing = (_: SceneryItem): number => 0, bedAt = LEVEL): Pose {
  let at = pose(x + lean.x * floor, y + lean.y * floor, h);
  for (const under of scenery) {
    const { sort, top = 0 } = getSceneryDef(under.kind);
    if (top <= at.z || !def.on?.includes(sort)) continue;
    const high = standing(under) + top;
    const [px, py] = [x + lean.x * high, y + lean.y * high];
    if (footprintDistance(under, px, py) === 0) at = pose(px, py, h, top);
  }
  return onItsBed(def, at, bedAt);
}
