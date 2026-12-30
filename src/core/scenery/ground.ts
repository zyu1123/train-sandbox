import { type Board, holds } from '../board';
import { HEADROOM } from '../conflict';
import { type PlacedPiece, type SceneryItem, pieceTrace } from '../layout';
import { compose, pose, seenFrom } from '../math';
import { nearestOnPath } from '../path';
import { type PieceDef, getDef, spacingOf, tightestOf } from '../pieces';
import { type PierForm, piersOf } from '../piers';
import { WATER } from '../terrain/field';
import { type SceneryDef, TRACK_CLEARANCE, getSceneryDef } from './catalogue';
import { PLATFORM_GAP } from './platforms';

/** What ground an item takes, and whether it can stand where it is. */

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
// Patches of the table

type Spot = [x: number, y: number];

/** A round patch, or a rectangle by its middle, its half width and depth, and the cosine and sine of the way it is turned. */
export interface Ground {
  x: number;
  y: number;
  r: number;
  w: number;
  d: number;
  c: number;
  s: number;
}

/** What an item covers for something that is no higher than `passing`: only its feet, if that can go between them. */
export function groundsOf({ kind, pose: { x, y, h } }: SceneryItem, passing = Infinity): Ground[] {
  const { footprint: fp, feet } = getSceneryDef(kind);
  if (fp.shape === 'circle') return [{ x, y, r: fp.r, w: 0, d: 0, c: 1, s: 0 }];
  const [c, s] = [Math.cos(h), Math.sin(h)];
  if (!feet || passing > feet.under) return [{ x, y, r: 0, w: fp.w / 2, d: fp.d / 2, c, s }];
  return feet.on.map((foot) => ({ x: x + c * foot.x - s * foot.y, y: y + s * foot.x + c * foot.y, r: 0, w: foot.w / 2, d: foot.d / 2, c, s }));
}

/** From a spot to the edge of a patch; zero inside it. */
export function distance({ x, y, r, w, d, c, s }: Ground, px: number, py: number): number {
  const [dx, dy] = [px - x, py - y];
  if (r) return Math.max(Math.hypot(dx, dy) - r, 0);
  return Math.hypot(Math.max(Math.abs(c * dx + s * dy) - w, 0), Math.max(Math.abs(c * dy - s * dx) - d, 0));
}

const cornersOf = ({ x, y, w, d, c, s }: Ground): Spot[] => [[w, d], [-w, d], [-w, -d], [w, -d]].map(([a, b]): Spot => [x + c * a - s * b, y + s * a + c * b]);

/** Do two rectangles overlap? Tested along the edge directions of both. */
function rectsOverlap(a: Spot[], b: Spot[]): boolean {
  for (const quad of [a, b]) {
    for (let i = 0; i < 2; i++) {
      const ax = quad[i + 1][0] - quad[i][0];
      const ay = quad[i + 1][1] - quad[i][1];
      const span = (pts: Spot[]) => {
        const along = pts.map(([x, y]) => x * ax + y * ay);
        return [Math.min(...along), Math.max(...along)];
      };
      const [aMin, aMax] = span(a);
      const [bMin, bMax] = span(b);
      // touching edges are allowed: platforms stand end to end
      if (aMax <= bMin + 1e-6 || bMax <= aMin + 1e-6) return false;
    }
  }
  return true;
}

function overlap(a: Ground, b: Ground): boolean {
  if (a.r && b.r) return Math.hypot(a.x - b.x, a.y - b.y) < a.r + b.r;
  if (a.r) return distance(b, a.x, a.y) < a.r;
  if (b.r) return distance(a, b.x, b.y) < b.r;
  return rectsOverlap(cornersOf(a), cornersOf(b));
}

/** Distance from a point on the table to an item's footprint; zero inside it. */
export const footprintDistance = (item: SceneryItem, x: number, y: number): number => distance(groundsOf(item)[0], x, y);

/** The corners of the ground an item covers, in table coordinates. Null if it is round. */
export function groundCorners(item: SceneryItem): Spot[] | null {
  const [ground] = groundsOf(item);
  return ground.r ? null : cornersOf(ground);
}

const reaches = new Map<string, number>();

/** The radius of a circle round the whole footprint, for quick rejection. */
function reach({ kind }: SceneryItem): number {
  let r = reaches.get(kind);
  if (r === undefined) {
    const fp = getSceneryDef(kind).footprint;
    reaches.set(kind, (r = fp.shape === 'circle' ? fp.r : Math.hypot(fp.w, fp.d) / 2));
  }
  return r;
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

/** How far the foot of each sort of pier reaches. */
const PIER_FOOT: Record<PierForm, number> = { post: 9, oval: 11, brick: 11, wide: 17, own: 18 };
/** A viaduct is so thick, from the underside of the bed of its track to that of its beams. */
const DECK = 7;
/** What stands under a line leaves so much air below it. */
const AIR = 3;

/** Is a track high enough above an item that stands at `z` to pass over it? */
const isOver = (height: number, track: PieceDef, z: number, def: SceneryDef): boolean =>
  height >= HEADROOM + (track.depth ?? 0) && z + def.height + AIR <= height - (track.depth ?? DECK);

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

/**
 * Does any track run through, or too close to, an item? What is low enough may
 * stand under a line up in the air, between its piers, and what hangs on the
 * side of a viaduct may be over another line. The ground may be higher or lower
 * than the table there, by `base`.
 */
export function sceneryHitsTrack(item: SceneryItem, pieces: Iterable<PlacedPiece>, base = 0): boolean {
  const def = getSceneryDef(item.kind);
  const { x, y } = item.pose;
  const z = base + item.pose.z;
  const usual = isOnPlatform(item) ? BEHIND_THE_LINE : (def.clearance ?? TRACK_CLEARANCE);
  const far = reach(item);
  // a line on the ground may go where a train can go, and one in the air has to keep off all of it
  let low: Ground[] | undefined;
  let high: Ground[] | undefined;
  for (const piece of pieces) {
    const track = getDef(piece.def);
    let clearance = Math.max(usual, def.sort === 'platform' ? roomByPlatform(track) : roomFor(track));
    const trace = pieceTrace(piece);
    if ((trace.cx - x) ** 2 + (trace.cy - y) ** 2 > (trace.radius + far + clearance) ** 2) continue;
    if (isBetween(piece, x, y)) clearance = usual;
    low ??= groundsOf(item, HEADROOM);
    high ??= groundsOf(item);
    const crossed = def.through?.level && canBeCrossed(track);
    let over = false;
    for (let i = 0; i < trace.points.length; i += 2) {
      const [px, py, height] = [trace.points[i], trace.points[i + 1], trace.heights[i / 2]];
      if (height <= z - HEADROOM) continue;
      if (isOver(height, track, z, def)) {
        over = true;
        continue;
      }
      if (crossed && height < 0.5 && inItsRails(item, def, px, py)) continue;
      if (def.level ? isInWayOfRaised(item, def, track, px, py, height - z) : isNear(height < base + 0.5 ? low : high, px, py, clearance)) return true;
    }
    if (over && piersOf(piece).some((pier) => high!.some((ground) => distance(ground, pier.x, pier.y) < PIER_FOOT[pier.form]))) return true;
  }
  return false;
}

/** Would a piece of track run through, or too close to, any scenery? */
export function trackHitsScenery(piece: PlacedPiece, scenery: Iterable<SceneryItem>): boolean {
  for (const item of scenery) {
    if (sceneryHitsTrack(item, [piece])) return true;
  }
  return false;
}

// ---------------------------------------------------------------------------
// Each other

/** Does one item stand on another: a boat on the water, somebody on a platform? */
const standsOn = (a: SceneryItem, b: SceneryItem): boolean => {
  const under = getSceneryDef(b.kind);
  return !!getSceneryDef(a.kind).on?.includes(under.sort) && Math.abs(a.pose.z - b.pose.z - (under.top ?? 0)) < 0.5;
};

/** How high an item stands above the table. That is what its pose says, unless somebody has changed the ground. */
type Standing = (item: SceneryItem) => number;
const ON_TABLE: Standing = ({ pose: { z } }) => z;

/** Is one of two items wholly above the other, as what hangs on the side of a viaduct is, or stands over a tunnel? */
function clearAbove(a: SceneryItem, b: SceneryItem, standing: Standing): boolean {
  const [mine, theirs] = [standing(a), standing(b)];
  return mine < theirs ? mine + getSceneryDef(a.kind).height <= theirs : theirs + getSceneryDef(b.kind).height <= mine;
}

/** Can neither of two items stand where it is because of the other? */
export function inEachOthersWay(a: SceneryItem, b: SceneryItem, standing = ON_TABLE): boolean {
  const [mine, theirs] = [getSceneryDef(a.kind), getSceneryDef(b.kind)];
  if (mine.crowds && theirs.crowds) return false;
  const [own, other] = [groundsOf(a, theirs.height), groundsOf(b, mine.height)];
  if (!own.some((one) => other.some((two) => overlap(one, two)))) return false;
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

function insideBoard(item: SceneryItem, board: Board): boolean {
  const [ground] = groundsOf(item);
  return ground.r ? holds(board, ground.x, ground.y, ground.r) : cornersOf(ground).every(([x, y]) => holds(board, x, y));
}

export type SceneryConflict = 'outside' | 'track' | 'scenery' | 'edge' | 'water';

/** Would an item that stands so high stand in the water, where it does not belong? */
export const isInWater = ({ kind }: SceneryItem, z: number): boolean => z < WATER && !getSceneryDef(kind).on?.includes('water');

/** Why an item cannot stand where it is, or null if it can. */
export function sceneryConflict(item: SceneryItem, pieces: Iterable<PlacedPiece>, scenery: readonly SceneryItem[], board: Board, standing = ON_TABLE): SceneryConflict | null {
  if (!insideBoard(item, board)) return 'outside';
  if (isInWater(item, standing(item))) return 'water';
  if (sceneryHitsTrack(item, pieces, standing(item) - item.pose.z)) return 'track';
  const far = reach(item);
  for (const other of scenery) {
    if (other.id === item.id) continue;
    if (Math.hypot(other.pose.x - item.pose.x, other.pose.y - item.pose.y) > far + reach(other)) continue;
    if (inEachOthersWay(item, other, standing)) return 'scenery';
  }
  return overTheEdge(item, scenery) ? 'edge' : null;
}

/** Where something is that is given in an item's own frame. */
export const onTable = ({ pose: at }: Pick<SceneryItem, 'pose'>, x: number, y: number, h = 0): ReturnType<typeof compose> => compose(at, pose(x, y, h));
