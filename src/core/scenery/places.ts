import { type PlacedPiece, type SceneryItem, nearestOnPiece, pieceTrace } from '../layout';
import { type Pose, clamp, compose, meet, normAngle, pose, seenFrom } from '../math';
import { isStraight, pathPoseAt } from '../path';
import { type PieceDef, getDef } from '../pieces';
import { LANE, type SceneryDef, getSceneryDef } from './catalogue';
import { footprintDistance, roomFor, sceneryHitsTrack } from './ground';

/** Where things belong: beside the track, round it, on from others of their sort, or in the lane of a road. */

/** How far a line of sight passes from where it meets the table, for every millimetre above that. */
interface Lean {
  x: number;
  y: number;
}
const UPRIGHT: Lean = { x: 0, y: 0 };

/** What lies so far below the ground that hides it is still pointed at: a track in a cutting is, by its slopes. */
const HIDDEN = 12;

// ---------------------------------------------------------------------------
// Beside the track

/**
 * How far from the middle of a track an item that belongs beside it stands:
 * further off where the track is wide or bends sharply. Null if there is no
 * place for it, as for a platform beside a wall or in a street.
 */
export function offsetBeside(track: PieceDef, { trackside, footprint }: SceneryDef): number | null {
  if (!trackside) return null;
  const reach = footprint.shape === 'circle' ? footprint.r : footprint.d / 2;
  const clear = roomFor(track) + reach + 0.2;
  if (clear <= trackside.offset) return trackside.offset;
  return trackside.straightOnly ? null : clear;
}

/** Where an item stands that belongs beside the track: beside a spot of a path, to the left of it or to the right, and facing it. */
export function besideAt(piece: PlacedPiece, { path, s }: { path: number; s: number }, left: boolean, def: SceneryDef): Pose {
  const track = getDef(piece.def);
  const on = compose(piece.pose, pathPoseAt(track.paths[path], s));
  // between the two tracks of one piece there is nothing but the bed they lie on
  const inside = track.kind === 'double' && left === (path === 1);
  const offset = (inside ? def.trackside?.offset : offsetBeside(track, def)) ?? 0;
  const sign = left ? 1 : -1;
  return {
    x: on.x - sign * offset * Math.sin(on.h),
    y: on.y + sign * offset * Math.cos(on.h),
    z: on.z,
    // the item's front is its +y; turned this way it points back at the rails
    h: normAngle(left ? on.h + Math.PI : on.h),
  };
}

/** Does all of a piece lie on the table, and not in a hill? */
const onTheGround = ({ frame }: PieceDef, heights: readonly number[]): boolean => frame !== 'tunnel' && heights.every((z) => z <= 0.5);

/**
 * May something of this sort stand beside such a piece, lying where it does?
 * Platforms and masts stand on the ground: beside a line up in the air, or in
 * a hill, there is no place for them.
 */
function goesBeside({ hangs }: NonNullable<SceneryDef['trackside']>, track: PieceDef, heights: readonly number[]): boolean {
  const { kind, frame } = track;
  if (hangs) return kind !== 'turnout' && kind !== 'crossing' && (!frame || frame === 'viaduct');
  return onTheGround(track, heights);
}

/** The spot of the track nearest to where somebody points, among the pieces that will do, and which piece it is on. Nobody sees further than to the ground, which their line of sight meets at the height of `floor`. */
function nearestSpot(pieces: Iterable<PlacedPiece>, x: number, y: number, within: number, lean: Lean, floor: number, will: (track: PieceDef, heights: readonly number[]) => boolean, straightOnly: boolean) {
  let best: { piece: PlacedPiece; path: number; s: number; dist: number } | null = null;
  for (const piece of pieces) {
    const { cx, cy, radius, heights } = pieceTrace(piece);
    const high = Math.max(heights[heights.length >> 1], floor);
    if (high > heights[heights.length >> 1] + HIDDEN) continue;
    const [px, py] = [x + lean.x * high, y + lean.y * high];
    if (Math.hypot(px - cx, py - cy) > radius + within || !will(getDef(piece.def), heights)) continue;
    const hit = nearestOnPiece(piece, px, py, straightOnly ? isStraight : undefined);
    if (hit.dist <= within && (!best || hit.dist < best.dist)) best = { piece, path: hit.path, s: hit.s, dist: hit.dist };
  }
  return best;
}

/** Is a spot on the table to the left of a pose, for whoever looks the way of it? */
const isLeft = (on: Pose, x: number, y: number): boolean => seenFrom(on, x, y).y >= 0;

/**
 * Where a trackside item stands when the cursor is at (x, y): beside the
 * nearest track within `within`, on the cursor's side of it, facing the
 * rails. Null if no suitable track is that near. `lean` is how far from there
 * the line of sight passes for every millimetre above the table, for those that
 * hang on the side of a viaduct, and `floor` how high it ends.
 */
export function tracksidePose(pieces: Iterable<PlacedPiece>, x: number, y: number, def: SceneryDef, within: number, lean = UPRIGHT, floor = 0): Pose | null {
  const side = def.trackside;
  if (!side) return null;
  const best = nearestSpot(pieces, x, y, within, lean, floor, (track, heights) => offsetBeside(track, def) !== null && goesBeside(side, track, heights), side.straightOnly);
  if (!best) return null;

  const path = getDef(best.piece.def).paths[best.path];
  const s = side.step ? clamp(Math.round(best.s / side.step) * side.step, 0, path.len) : best.s;
  const on = compose(best.piece.pose, pathPoseAt(path, s));
  const high = Math.max(on.z, floor);
  return besideAt(best.piece, { path: best.path, s }, isLeft(on, x + lean.x * high, y + lean.y * high), def);
}

/**
 * The same scenery, with whatever belongs beside the track moved out to where
 * it stands today. Older layouts have masts and platforms nearer to the rails,
 * where the wide trains would brush against them.
 */
export function standBack(scenery: SceneryItem[], pieces: PlacedPiece[]): SceneryItem[] {
  return scenery.map((item) => {
    const def = getSceneryDef(item.kind);
    if (!def.trackside || !sceneryHitsTrack(item, pieces)) return item;
    const at = tracksidePose(pieces, item.pose.x, item.pose.y, def, def.trackside.offset + 5);
    return at ? { ...item, pose: at } : item;
  });
}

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
