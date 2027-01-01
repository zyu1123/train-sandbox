import { type Board, holds } from '../board';
import { HEADROOM } from '../conflict';
import { isAmongPiers } from '../footing';
import { type PlacedPiece, type SceneryItem, pieceTrace } from '../layout';
import { compose, pose, seenFrom } from '../math';
import { nearestOnPath } from '../path';
import { type PieceDef, getDef, spacingOf, tightestOf } from '../pieces';
import { type GroundAt, LEVEL } from '../piers';
import { besideCourse } from '../roads/course';
import { type Drawn, courseFor, halfOf, hasSides, isDrawn, openEnds } from '../roads/drawn';
import { LOW, trackWay } from '../roads/track';
import { WATER } from '../terrain/field';
import { type SceneryDef, TRACK_CLEARANCE, getSceneryDef, isBound } from './catalogue';
import { type Ground, type Spot, cornersOf, distance, footprintDistance, groundsOf, overlap, patchesAt, reachOf } from './patches';
import { PLATFORM_GAP } from './platforms';

/** Whether an item can stand where it is. */

/** On tighter curves than this the trains that get round them swing out further than on any other. */
const TIGHT = 280;
const CLEARANCE_WHEN_TIGHT = 20.5;
/** Somebody on a platform stands behind the white line. */
const BEHIND_THE_LINE = PLATFORM_GAP + 1.8;

const rooms = new WeakMap<PieceDef, number>();

/** The room that a piece of track needs to either side for its trains, its bed and whatever belongs to it. */
export function roomFor(def: PieceDef): number {
  let room = rooms.get(def);
  if (room === undefined) rooms.set(def, (room = Math.max(tightestOf(def) < TIGHT ? CLEARANCE_WHEN_TIGHT : 0, def.half ?? 0, def.cover ?? 0)));
  return room;
}

/** A platform stands back a little under its own edge. */
const UNDER_THE_EDGE = 0.9;

/** The room that a piece needs beside a platform. What is only ballast lies at the foot of that, and does not keep it off. */
export function roomByPlatform(def: PieceDef): number {
  const room = roomFor(def);
  return def.bed === 'wide' || room <= PLATFORM_GAP + UNDER_THE_EDGE ? 0 : room;
}

// ---------------------------------------------------------------------------
// The track

/** Is a spot between the two tracks of a piece that has two? */
function isBetween({ def, pose: at }: PlacedPiece, x: number, y: number): boolean {
  const piece = getDef(def);
  if (piece.kind !== 'double') return false;
  const own = seenFrom(at, x, y);
  return piece.paths.reduce((sum, path) => sum + nearestOnPath(path, own.x, own.y).dist, 0) < spacingOf(piece) + 1;
}

/** A viaduct is so thick, from the underside of the bed of its track to that of its beams. */
const DECK = 7;
/** What stands under a line leaves so much air below it: a lamp beside a road just fits under a viaduct. */
const AIR = 2;

/** Is a track high enough above an item that stands at `z` to pass over it, and over whoever comes along there? */
const isOver = (height: number, track: PieceDef, z: number, { height: own, passes = 0 }: SceneryDef): boolean => z + Math.max(own, passes) + AIR <= height - (track.depth ?? DECK);

/** What a track is to something that cannot be where it is: right on it, or above it and too `low`. */
export type TrackInWay = 'track' | 'low';
/** One that is so far above the ground is seen as a line above it. */
const ABOVE = 10;

/** Track that rails can be sunk into a road for: plain, and with nothing beside it but its bed. */
const canBeCrossed = ({ kind, frame, half, cover }: PieceDef): boolean => (kind === 'straight' || kind === 'curve') && !frame && !half && !cover;

/** Does a spot of the track lie in the rails of a level crossing, or run on from them, straight or round a curve of 243 mm? */
function inItsRails({ pose: at }: SceneryItem, { through, footprint }: SceneryDef, x: number, y: number): boolean {
  if (!through?.level || footprint.shape === 'circle') return false;
  const own = seenFrom(at, x, y);
  const beyond = Math.max(Math.abs(own.y) - footprint.d / 2, 0);
  return through.at.some((rails) => Math.abs(own.x - rails) < 0.8 + beyond / 12 + beyond ** 2 / 200);
}

/** Does it stand on a platform? Roads and fields are nearly as low as the table. */
const isOnPlatform = ({ kind, pose: { z } }: SceneryItem): boolean => !!getSceneryDef(kind).on && z > 5;

/** Is any of these patches nearer than so much to a spot? */
const isNear = (grounds: readonly Ground[], x: number, y: number, clearance: number): boolean => grounds.some((ground) => distance(ground, x, y) < clearance);

/**
 * Is a spot of a line, so high above the ground that a raised platform stands on, in the way of that? The
 * platform reaches over the edge of the deck that it is beside, but its columns do not, and only they are in the way of
 * what passes below.
 */
function isInWayOfRaised(item: SceneryItem, { level = 0, clearance = 0 }: SceneryDef, track: PieceDef, x: number, y: number, height: number): boolean {
  const room = roomFor(track);
  if (Math.abs(height - level) < 1) return isNear(groundsOf(item), x, y, clearance) || isNear(groundsOf(item, 0), x, y, room);
  return isNear(groundsOf(item, height + HEADROOM), x, y, Math.max(TRACK_CLEARANCE, room));
}

/** A road leads over a track at no sharper an angle than this, and goes on for so much on the other side. */
const [ACROSS, BEYOND_RAILS] = [(28 * Math.PI) / 180, 22];

/** Does any track run along a drawn road, or stop it short? It may lead over rails that lie on the ground, and under whatever is high enough. */
function trackOnRoad(road: Drawn, pieces: Iterable<PlacedPiece>, groundAt: GroundAt): TrackInWay | null {
  const def = getSceneryDef(road.kind);
  const [course, half] = [courseFor(road), halfOf(road.kind)];
  let isLow = false;
  for (const piece of pieces) {
    const track = getDef(piece.def);
    const { points, heights, cx, cy, radius } = pieceTrace(piece);
    const clearance = Math.max(TRACK_CLEARANCE, roomFor(track));
    if (besideCourse(course, cx, cy).dist > radius + half + clearance) continue;
    for (let i = 0; i < heights.length; i++) {
      const [x, y, height] = [points[2 * i], points[2 * i + 1], heights[i]];
      // the road goes up and down with the ground, and that has been made to go by the track
      const base = groundAt(x, y);
      if (height <= base - HEADROOM || isOver(height, track, base, def)) continue;
      const { dist, s, past, at } = besideCourse(course, x, y);
      if (dist - half >= clearance) continue;
      if (height - base > ABOVE) {
        isLow = true;
        continue;
      }
      if (Math.abs(height - base) > LOW || !canBeCrossed(track) || course.count < 2) return 'track';
      // beyond the end of it the track may pass by, as it does anything else
      if (past || Math.abs(Math.sin(trackWay(points, i) - course.h[at])) < Math.sin(ACROSS)) return 'track';
      if (dist < 6 && Math.min(s, course.len - s) < BEYOND_RAILS) return 'track';
    }
  }
  return isLow ? 'low' : null;
}

/**
 * Does any track run through, or too close to, an item? What is low enough may
 * stand under a line up in the air, and what hangs on the side of a viaduct may
 * be over another line. The ground may be higher or lower than the table there,
 * by `base`, and a road goes by how high it is anywhere. The piers are another
 * matter: see `footing`.
 */
export function trackInWay(item: SceneryItem, pieces: Iterable<PlacedPiece>, base = 0, groundAt: GroundAt = () => base): TrackInWay | null {
  if (isDrawn(item)) return trackOnRoad(item, pieces, groundAt);
  const def = getSceneryDef(item.kind);
  if (def.free) return null;
  const { x, y } = item.pose;
  const z = base + item.pose.z;
  // what belongs to a track is as high as that, and so is what it stands on
  const foot = isBound(def) ? z : base;
  const usual = isOnPlatform(item) ? BEHIND_THE_LINE : (def.clearance ?? TRACK_CLEARANCE);
  const far = reachOf(item);
  // a line on the ground may go where a train can go, and one in the air has to keep off all of it
  let low: Ground[] | undefined;
  let high: Ground[] | undefined;
  let isLow = false;
  for (const piece of pieces) {
    const track = getDef(piece.def);
    let clearance = Math.max(usual, def.sort === 'platform' ? roomByPlatform(track) : roomFor(track));
    const trace = pieceTrace(piece);
    if ((trace.cx - x) ** 2 + (trace.cy - y) ** 2 > (trace.radius + far + clearance) ** 2) continue;
    if (isBetween(piece, x, y)) clearance = usual;
    low ??= groundsOf(item, HEADROOM);
    high ??= groundsOf(item);
    const crossed = def.through?.level && canBeCrossed(track);
    for (let i = 0; i < trace.points.length; i += 2) {
      const [px, py, height] = [trace.points[i], trace.points[i + 1], trace.heights[i / 2]];
      if (height <= z - HEADROOM || isOver(height, track, z, def)) continue;
      if (crossed && Math.abs(height - z) < 0.5 && inItsRails(item, def, px, py)) continue;
      if (!(def.level ? isInWayOfRaised(item, def, track, px, py, height - z) : isNear(height < foot + 0.5 ? low : high, px, py, clearance))) continue;
      if (height - z <= ABOVE) return 'track';
      isLow = true;
    }
  }
  return isLow ? 'low' : null;
}

/** Would a piece of track run through, or too close to, any scenery? */
export function trackHitsScenery(piece: PlacedPiece, scenery: Iterable<SceneryItem>): boolean {
  for (const item of scenery) {
    if (trackInWay(item, [piece])) return true;
  }
  return false;
}

// ---------------------------------------------------------------------------
// Each other

/** Does one item stand on another: a boat on the water, somebody on a platform? How high it is there is measured from the foot of the other. */
const standsOn = (a: SceneryItem, b: SceneryItem): boolean => {
  const under = getSceneryDef(b.kind);
  return !!getSceneryDef(a.kind).on?.includes(under.sort) && Math.abs(a.pose.z - (under.top ?? 0)) < 0.5;
};

/** How high an item stands above the table. That is what its pose says, unless somebody has changed the ground. */
type Standing = (item: SceneryItem) => number;
const ON_TABLE: Standing = ({ pose: { z } }) => z;

/** Is one of two items wholly above the other, as what hangs on the side of a viaduct is, or stands over a tunnel? */
function clearAbove(a: SceneryItem, b: SceneryItem, standing: Standing): boolean {
  const [mine, theirs] = [standing(a), standing(b)];
  return mine < theirs ? mine + getSceneryDef(a.kind).height <= theirs : theirs + getSceneryDef(b.kind).height <= mine;
}

/** Is a drawn road joined to one that has been laid, at an end of that or in its side? */
function isJoined(road: Drawn, laid: SceneryItem): boolean {
  if (getSceneryDef(laid.kind).links?.sort !== 'road') return false;
  const theirs = openEnds(laid);
  return openEnds(road).some(({ x, y }) => theirs.some((end) => Math.hypot(end.x - x, end.y - y) < 1) || (hasSides(laid) && footprintDistance(laid, x, y) === 0));
}

/** Wider than this no column is. */
const COLUMN = 8;

/** Do two items need the same ground? The columns of a raised platform may stand in the open as the piers of its line do, but its stairs may not lead down there. */
function shareGround(a: SceneryItem, b: SceneryItem): boolean {
  const [mine, theirs] = [getSceneryDef(a.kind), getSceneryDef(b.kind)];
  if (mine.level && theirs.open) return shareGround(b, a);
  const [own, other] = [groundsOf(a, theirs.height), groundsOf(b, mine.height)];
  const meet = (some: readonly Ground[], others: readonly Ground[]): boolean => some.some((one) => others.some((two) => overlap(one, two)));
  if (!mine.open || !theirs.level) return meet(own, other);
  return meet(patchesAt(a.pose, mine.open), other) || meet(own, other.filter(({ w, d }) => 2 * Math.max(w, d) > COLUMN));
}

/** Can neither of two items stand where it is because of the other? */
export function inEachOthersWay(a: SceneryItem, b: SceneryItem, standing = ON_TABLE): boolean {
  if (Math.hypot(a.pose.x - b.pose.x, a.pose.y - b.pose.y) > reachOf(a) + reachOf(b)) return false;
  const [mine, theirs] = [getSceneryDef(a.kind), getSceneryDef(b.kind)];
  if ((mine.crowds && theirs.crowds) || mine.free || theirs.free) return false;
  // where two drawn roads meet they make a junction
  if (isDrawn(a) ? isDrawn(b) || isJoined(a, b) : isDrawn(b) && isJoined(b, a)) return false;
  if (!shareGround(a, b)) return false;
  return !standsOn(a, b) && !standsOn(b, a) && !clearAbove(a, b, standing);
}

/** How high an item stands at a spot: on the platform or the road that is there, or on the table. */
export function floorAt(def: SceneryDef, x: number, y: number, scenery: Iterable<SceneryItem>): number {
  let floor = 0;
  if (!def.on) return floor;
  for (const under of scenery) {
    const { sort, top = 0 } = getSceneryDef(under.kind);
    if (top > floor && def.on.includes(sort) && footprintDistance(under, x, y) === 0) floor = top;
  }
  return floor;
}

/** Spots along the edge of the ground that an item takes. */
function rim(item: SceneryItem): Spot[] {
  const [ground] = groundsOf(item);
  if (!ground.r) return cornersOf(ground);
  return Array.from({ length: 8 }, (_, i): Spot => [ground.x + ground.r * Math.cos((i * Math.PI) / 4), ground.y + ground.r * Math.sin((i * Math.PI) / 4)]);
}

/** Does an item on a platform stand over the edge of it? */
const overTheEdge = (item: SceneryItem, scenery: readonly SceneryItem[]): boolean => {
  const def = getSceneryDef(item.kind);
  return isOnPlatform(item) && rim(item).some(([x, y]) => floorAt(def, x, y, scenery) < item.pose.z - 0.5);
};

/**
 * The same scenery, with whatever stood on something that is no longer there
 * let down on what is there now.
 */
export const settled = (scenery: readonly SceneryItem[]): SceneryItem[] =>
  scenery.map((item) => {
    const def = getSceneryDef(item.kind);
    if (!def.on || !item.pose.z) return item;
    const z = floorAt(def, item.pose.x, item.pose.y, scenery);
    return z < item.pose.z ? { ...item, pose: { ...item.pose, z } } : item;
  });

const insideBoard = (item: SceneryItem, board: Board): boolean =>
  (isDrawn(item) ? groundsOf(item) : groundsOf(item).slice(0, 1)).every((ground) => (ground.r ? holds(board, ground.x, ground.y, ground.r) : cornersOf(ground).every(([x, y]) => holds(board, x, y))));

/** `pillar`: a pier of the line above it is there. */
export type SceneryConflict = 'outside' | TrackInWay | 'pillar' | 'scenery' | 'edge' | 'water';

/** Would an item that stands so high stand in the water, where it does not belong? */
export const isInWater = ({ kind }: SceneryItem, z: number): boolean => z < WATER && !getSceneryDef(kind).on?.includes('water');

/** Why an item cannot stand where it is, or null if it can. */
export function sceneryConflict(item: SceneryItem, pieces: readonly PlacedPiece[], scenery: readonly SceneryItem[], board: Board, standing = ON_TABLE, groundAt = LEVEL): SceneryConflict | null {
  if (!insideBoard(item, board)) return 'outside';
  if (isInWater(item, standing(item))) return 'water';
  const inWay = trackInWay(item, pieces, standing(item) - item.pose.z, groundAt);
  if (inWay) return inWay;
  if (isAmongPiers(item, { board, pieces, scenery }, groundAt)) return 'pillar';
  for (const other of scenery) {
    if (other.id !== item.id && inEachOthersWay(item, other, standing)) return 'scenery';
  }
  return overTheEdge(item, scenery) ? 'edge' : null;
}

/** Where something is that is given in an item's own frame. */
export const onTable = ({ pose: at }: Pick<SceneryItem, 'pose'>, x: number, y: number, h = 0): ReturnType<typeof compose> => compose(at, pose(x, y, h));
