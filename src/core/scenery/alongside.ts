import { type Layout, type PlacedPiece, type SceneryItem, type Trace, pieceTrace } from '../layout';
import { type Pose, clamp, compose, normAngle, pose, seenFrom } from '../math';
import { isStraight, pathPoseAt } from '../path';
import { type PieceDef, getDef } from '../pieces';
import { type GroundAt, LEVEL } from '../piers';
import { type Lean, UPRIGHT, footBeside, isLeft, nearestSpot, offsetBeside, onTheGround } from './beside';
import { type SceneryDef, getSceneryDef } from './catalogue';
import { HALF_LENGTH as LONG, PLATFORM_GAP, isDeck, plainKind, toMeasure, widthBetween } from './platforms';

/**
 * Where a platform goes that is held near the track, and what becomes of it
 * there: an island is as wide as there is room for between two lines, one
 * beside a viaduct is as high as that, and one that ends a row falls away from
 * the others.
 */

/** To which side the last platform of a row falls away, for somebody who looks at it from the track: a look for either of them, by the variant that has it. */
export const HANDS = { right: 0.25, left: 0.75 } as const;
export const handOf = (variant: number): keyof typeof HANDS => (variant < 0.5 ? 'right' : 'left');

export interface Fitted {
  kind: string;
  pose: Pose;
  /** The look that it has to have, if that matters. */
  variant?: number;
}

/** How near the track the cursor must be, and how near to where a platform would lie that runs on from another one. */
const REACH = 60;
const RUN_ON = 45;

/** How high a platform stands, and how high above that it has to be for the trains of a line to call at it: nothing where that lies on the ground. */
interface Level {
  foot: number;
  level: number;
}

/** The same beside such a track. Null where there is no place for a platform. */
function levelBeside(def: SceneryDef, track: PieceDef, trace: Trace, groundAt: GroundAt): Level | null {
  if (track.places || track.shed || track.rise) return null;
  const high = trace.heights[0];
  if (onTheGround(track, trace, groundAt)) return offsetBeside(track, def) === null ? null : { foot: high, level: 0 };
  const foot = footBeside(trace, groundAt);
  const level = Math.round((high - foot) * 10) / 10;
  return def.rises && track.frame === 'viaduct' && isDeck(level) ? { foot, level } : null;
}

/** How far it is from a spot of a line to the next one that runs along to the left of it. Null if there is none near. */
function nextLine(line: Pose, pieces: Iterable<PlacedPiece>): number | null {
  let least: number | null = null;
  for (const piece of pieces) {
    if (Math.abs(piece.pose.z - line.z) > 0.5) continue;
    for (const path of getDef(piece.def).paths) {
      if (!isStraight(path)) continue;
      const [a, b] = [0, path.len].map((s) => compose(piece.pose, pathPoseAt(path, s))).map(({ x, y }) => seenFrom(line, x, y));
      const isAlong = Math.abs(a.y - b.y) < 0.5 && Math.min(a.x, b.x) < LONG / 2 && Math.max(a.x, b.x) > -LONG / 2;
      if (isAlong && a.y > 1 && (least === null || a.y < least)) least = a.y;
    }
  }
  return least;
}

/** A platform that is there already, on the same side of the same line: how far along that its middle is, and half its length. */
interface Mate {
  at: number;
  half: number;
}

function matesOf(line: Pose, high: number, scenery: readonly SceneryItem[]): Mate[] {
  return scenery.flatMap(({ kind, pose: { x, y, z, h } }) => {
    const { sort, footprint, level = 0 } = getSceneryDef(kind);
    if (sort !== 'platform' || footprint.shape !== 'rect' || Math.abs(z + level - high) > 0.2) return [];
    const own = seenFrom(line, x, y);
    const isAlong = Math.abs(Math.sin(h - line.h)) < 0.02 && Math.abs(own.y - footprint.d / 2 - PLATFORM_GAP) < 0.6;
    return isAlong ? [{ at: own.x, half: footprint.w / 2 }] : [];
  });
}

/** Turned so that whatever has two fronts always lies the same way round along the same line. */
const settledWay = (h: number): number => {
  const [c, s] = [Math.cos(h), Math.sin(h)];
  return normAngle(c > 0.01 || (c > -0.01 && s > 0) ? h : h + Math.PI);
};

interface Held {
  /** What is drawn at the cursor from so high up. */
  lean?: Lean;
  /** An island lies the other way round then, and one that ends a row falls away to the other side. */
  turned?: boolean;
  /** How high the ground is there, and anywhere else. */
  floor?: number;
  groundAt?: GroundAt;
}

/** The place of a platform of this kind that is held at (x, y), beside the nearest line. Null if there is none near. */
export function platformBeside(kind: string, { pieces, scenery }: Pick<Layout, 'pieces' | 'scenery'>, x: number, y: number, { lean = UPRIGHT, turned = false, floor = 0, groundAt = LEVEL }: Held = {}): Fitted | null {
  const plain = plainKind(kind);
  const def = getSceneryDef(plain);
  const best = nearestSpot(pieces, x, y, REACH, lean, floor, (track, trace) => levelBeside(def, track, trace, groundAt) !== null, true);
  if (!best) return null;

  const path = getDef(best.piece.def).paths[best.path];
  const spot = compose(best.piece.pose, pathPoseAt(path, best.s));
  const high = Math.max(spot.z, floor);
  const left = isLeft(spot, x + lean.x * high, y + lean.y * high);
  // seen along the line in such a way that the platform is to the left of it
  const line = left ? spot : { ...spot, h: spot.h + Math.PI };
  const { foot, level } = levelBeside(def, getDef(best.piece.def), pieceTrace(best.piece), groundAt)!;
  const apart = def.island ? nextLine(line, pieces) : null;
  const made = toMeasure(plain, { wide: (apart !== null && widthBetween(apart)) || undefined, level });
  const { trackside, footprint } = getSceneryDef(made);
  const half = footprint.shape === 'rect' ? footprint.w / 2 : 0;

  // it runs on from another one that is near, or else it lies in steps along the piece
  const mates = matesOf(line, foot + level, scenery);
  const isFree = (at: number): boolean => mates.every((mate) => Math.abs(mate.at - at) > mate.half + half - 0.5);
  const next = mates
    .flatMap((mate) => [1, -1].map((away) => ({ away, at: mate.at + away * (mate.half + half) })))
    .filter(({ at }) => Math.abs(at) < RUN_ON && isFree(at))
    .sort((a, b) => Math.abs(a.at) - Math.abs(b.at))[0];
  const steps = clamp(Math.round(best.s / LONG) * LONG, 0, path.len) - best.s;
  const along = next ? next.at : left ? steps : -steps;

  // its front looks at the rails, and those of an island are alike
  const facing = line.h + Math.PI;
  let h = def.island ? settledWay(facing) : facing;
  let variant: number | undefined;
  if (def.last && next) {
    if (def.island) h = next.away > 0 ? line.h : facing;
    else variant = next.away > 0 !== turned ? HANDS.right : HANDS.left;
  } else if (def.last && !def.island) variant = turned ? HANDS.left : HANDS.right;
  if (def.island && turned) h += Math.PI;
  const at = compose(line, pose(along, trackside!.offset));
  return { kind: made, pose: { ...at, z: foot, h: normAngle(h) }, ...(variant !== undefined && { variant }) };
}
