import type { PlacedPiece, SceneryItem } from '../layout';
import { type Pose, clamp, compose, meet, normAngle, pose, seenFrom } from '../math';
import { pathPoseAt } from '../path';
import { getDef } from '../pieces';
import { type Lean, UPRIGHT, isLeft, nearestSpot, onTheGround, tracksidePose } from './beside';
import { LANE, type SceneryDef, getSceneryDef } from './catalogue';
import { footprintDistance } from './ground';

/** Where things belong: beside the track (see beside.ts), round it, on from others of their sort, or in the lane of a road. */

// ---------------------------------------------------------------------------
// Round the track

/** Turned about, it faces the other way. */
const about = (at: Pose, turned: boolean): Pose => (turned ? { ...at, h: normAngle(at.h + Math.PI) } : at);

/** Where an item stands that the track runs through: over the nearest track on the ground, with its front along it. */
export function throughPose(pieces: readonly PlacedPiece[], x: number, y: number, def: SceneryDef, within: number, turned = false, floor = 0): Pose | null {
  const { through } = def;
  if (!through) return null;
  const best = nearestSpot(pieces, x, y, within, UPRIGHT, floor, (track, heights) => (track.kind === 'straight' || track.kind === 'curve') && !track.half && onTheGround(track, heights), false);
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
const joined = (a: Pose, b: Pose): boolean => Math.hypot(a.x - b.x, a.y - b.y) < 1 && Math.abs(normAngle(a.h - b.h + Math.PI)) < 0.02;

/**
 * Where an item with links goes when the cursor is at (x, y): run on from the
 * open end that brings it under the cursor, or within `within` of it. Null if
 * there is no such end. It lies the same way round as what it joins, if it can,
 * and each `turn` has it join by its next end.
 */
export function linkedPose(scenery: Iterable<SceneryItem>, x: number, y: number, def: SceneryDef, within: number, turn = 0): Pose | null {
  const own = def.links;
  if (!own) return null;
  const all: { end: Pose; mate: Pose }[] = [];
  for (const item of scenery) {
    const theirs = getSceneryDef(item.kind).links;
    if (theirs?.sort !== own.sort) continue;
    for (const end of theirs.ends) {
      const same = own.ends.findIndex((mate) => Math.abs(normAngle(mate.h - end.h + Math.PI)) < 0.02);
      all.push({ end: compose(item.pose, end), mate: own.ends[(Math.max(same, 0) + turn) % own.ends.length] });
    }
  }

  let best: Pose | null = null;
  let bestD = Infinity;
  for (const { end, mate } of all) {
    if (all.some((other) => joined(end, other.end))) continue;
    const at = { ...meet(mate, end), z: 0 };
    if (footprintDistance({ id: '', kind: def.id, pose: at, variant: 0 }, x, y) > within) continue;
    const d = Math.hypot(at.x - x, at.y - y);
    if (d < bestD) {
      best = at;
      bestD = d;
    }
  }
  return best;
}

// ---------------------------------------------------------------------------
// On the road

/** Two ends that face away from each other, with a straight road between them. */
const areOpposite = (a: Pose, b: Pose): boolean => Math.abs(normAngle(a.h - b.h + Math.PI)) < 0.02;

/** The nearest spot in the middle of a road, given in its own frame, and which way it leads there. Null if nobody drives on it. */
function onRoad({ links }: SceneryDef, x: number, y: number): Pose | null {
  if (links?.sort !== 'road') return null;
  const { ends } = links;
  const found: Pose[] = [];
  ends.forEach((from, i) => {
    for (const to of ends.slice(i + 1)) {
      if (areOpposite(from, to)) {
        const long = Math.hypot(to.x - from.x, to.y - from.y);
        const s = clamp(((x - from.x) * (to.x - from.x) + (y - from.y) * (to.y - from.y)) / long, 0, long);
        found.push(pose(from.x + ((to.x - from.x) * s) / long, from.y + ((to.y - from.y) * s) / long, normAngle(from.h + Math.PI)));
      } else if (ends.length === 2) {
        // round the corner where the lines across both ends meet
        const [cx, cy] = [from.x, to.y];
        const [radius, angle] = [Math.hypot(to.x - cx, to.y - cy), Math.atan2(y - cy, x - cx)];
        const at = clamp(angle, 0, Math.PI / 2);
        found.push(pose(cx + radius * Math.cos(at), cy + radius * Math.sin(at), at - Math.PI / 2));
      }
    }
  });
  const near = (at: Pose): number => Math.hypot(at.x - x, at.y - y);
  return found.length ? found.reduce((a, b) => (near(b) < near(a) ? b : a)) : null;
}

/** Where a car goes that is held over a road: into the lane that is pointed at, looking the way that lane is driven in its country, or the other way if it is `turned`. */
export function lanePose(scenery: Iterable<SceneryItem>, x: number, y: number, def: SceneryDef, turned = false): Pose | null {
  if (!def.drives) return null;
  const right = (def.drives === 'right') !== turned;
  for (const item of scenery) {
    if (footprintDistance(item, x, y) > 0) continue;
    const under = getSceneryDef(item.kind);
    const own = seenFrom(item.pose, x, y);
    const middle = onRoad(under, own.x, own.y);
    if (!middle) continue;
    const left = isLeft(middle, own.x, own.y);
    const lane = compose(middle, pose(0, left ? LANE : -LANE, left ? 0 : Math.PI));
    // it looks the way of its +y
    return about({ ...compose(item.pose, { ...lane, h: lane.h - Math.PI / 2 }), z: under.top ?? 0 }, right);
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
export function placeFor(def: SceneryDef, { pieces, scenery }: Table, x: number, y: number, lean: Lean, turn = 0, floor = 0): Pose | null {
  const turned = turn % 2 === 1;
  const [px, py] = [x + lean.x * floor, y + lean.y * floor];
  return (
    tracksidePose(pieces, x, y, def, TRACKSIDE_REACH, lean, floor) ??
    throughPose(pieces, px, py, def, THROUGH_REACH, turned, floor) ??
    linkedPose(scenery, px, py, def, LINK_REACH, turn) ??
    lanePose(scenery, px, py, def, turned)
  );
}

/**
 * Where an item goes that belongs to nothing near by: wherever it is put, on
 * what is there. Whoever points at the top of a platform points at a spot on
 * the table behind it, as far as `lean` tells. If there are hills, the ground is
 * met at the height of `floor`, and `standing` says how high other things are.
 */
export function loosePose(def: SceneryDef, { scenery }: Pick<Table, 'scenery'>, x: number, y: number, h: number, lean = UPRIGHT, floor = 0, standing = (_: SceneryItem): number => 0): Pose {
  let at = pose(x + lean.x * floor, y + lean.y * floor, h);
  for (const under of scenery) {
    const { sort, top = 0 } = getSceneryDef(under.kind);
    if (top <= at.z || !def.on?.includes(sort)) continue;
    const high = standing(under) + top;
    const [px, py] = [x + lean.x * high, y + lean.y * high];
    if (footprintDistance(under, px, py) === 0) at = pose(px, py, h, top);
  }
  return at;
}
