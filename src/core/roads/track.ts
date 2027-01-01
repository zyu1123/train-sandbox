import { JOIN_DIST, type PlacedPiece, type Trace, pieceTrace, portPose } from '../layout';
import { seenFrom } from '../math';
import { NO_PORT, type PathDef, nearestOnPath, pathPoseAt } from '../path';
import { getDef } from '../pieces';
import { type GroundAt, LEVEL } from '../piers';
import { besideCourse } from './course';
import type { Strand } from './strands';

/** Where drawn roads and tracks meet: a road may lead over rails that lie on the ground, if it does not run along them. */

/** A road takes rails that lie no higher above the ground than this. */
export const LOW = 0.5;

/** Over rails a road is so high, on boards that reach so far from the middle of the track. From the edges of these it goes down until it is so far off. */
export const HIGH = 5;
export const BOARDS = 10.4;
export const CLIMB = 52;

/** How much of the climb to the rails lies behind a spot that is so far off each of the tracks. Between two of them a road stays up. */
export const climbed = (offs: readonly number[]): number => 1 - offs.reduce((below, off) => below * Math.min(Math.max((off - BOARDS) / (CLIMB - BOARDS), 0), 1), 1);
export const climbTo = (lines: readonly RailLine[], x: number, y: number): number => climbed(lines.map((line) => offLine(line, x, y)));

/** Which way a track leads at one of the spots of its trace. A trace may be of several tracks one after another, so it asks the nearer of its neighbours. */
export function trackWay(points: ArrayLike<number>, i: number): number {
  const last = points.length / 2 - 1;
  const far = (j: number): number => (j < 0 || j > last ? Infinity : Math.hypot(points[2 * j] - points[2 * i], points[2 * j + 1] - points[2 * i + 1]));
  const j = far(i + 1) <= far(i - 1) ? i + 1 : i - 1;
  return Math.atan2(points[2 * j + 1] - points[2 * i + 1], points[2 * j] - points[2 * i]);
}

/** A stretch of track that a road leads over. */
export interface Rails {
  piece: PlacedPiece;
  path: PathDef;
}

/** One track, of as many stretches as follow each other. */
export type RailLine = readonly Rails[];

/** Does a track lie on the ground where it comes nearest to any of these roads? A little further on it may be in a tunnel, and a road over that has nothing to do with it. */
function liesBy({ points, heights }: Trace, strands: readonly Strand[], groundAt: GroundAt): boolean {
  const lies = heights.map((z, i) => Math.abs(z - groundAt(points[2 * i], points[2 * i + 1])) <= LOW);
  if (groundAt === LEVEL || !lies.includes(false)) return lies[0] || lies[lies.length - 1];
  return lies.includes(true) && strands.some(({ course }) => {
    let [near, least] = [0, Infinity];
    for (let i = 0; i < lies.length; i++) {
      const { dist } = besideCourse(course, points[2 * i], points[2 * i + 1]);
      if (dist < least) [near, least] = [i, dist];
    }
    return lies[near];
  });
}

/** The tracks on the ground that come within `reach` of the edges of any of these roads. */
export function railsBy(strands: readonly Strand[], pieces: Iterable<PlacedPiece>, reach: number, groundAt = LEVEL): RailLine[] {
  const found: Rails[] = [];
  const drawn = strands.filter(({ laid }) => !laid);
  for (const piece of pieces) {
    const def = getDef(piece.def);
    if (def.frame === 'tunnel') continue;
    const trace = pieceTrace(piece);
    const { cx, cy, radius } = trace;
    const near = drawn.filter(({ course, half }) => besideCourse(course, cx, cy).dist < radius + half + reach);
    if (near.length && liesBy(trace, near, groundAt)) for (const path of def.paths) found.push({ piece, path });
  }
  return linedUp(found);
}

/** Put those together that follow each other. */
function linedUp(all: readonly Rails[]): RailLine[] {
  const ends = all.map(({ piece, path }) => [path.a, path.b].filter((port) => port !== NO_PORT).map((port) => portPose(piece, port)));
  const line = all.map((_, i) => i);
  const first = (i: number): number => (line[i] === i ? i : first(line[i]));
  ends.forEach((own, i) => {
    for (let j = 0; j < i; j++) if (ends[j].some((a) => own.some((b) => Math.hypot(a.x - b.x, a.y - b.y) < JOIN_DIST))) line[first(i)] = first(j);
  });
  const lines = new Map<number, Rails[]>();
  all.forEach((rails, i) => lines.set(first(i), [...(lines.get(first(i)) ?? []), rails]));
  return [...lines.values()];
}

/** How far a spot is from the middle of a track. */
export function offLine(line: RailLine, x: number, y: number): number {
  let least = Infinity;
  for (const { piece, path } of line) {
    const own = seenFrom(piece.pose, x, y);
    least = Math.min(least, nearestOnPath(path, own.x, own.y).dist);
  }
  return least;
}

/** Those stretches of the tracks that come within `reach` of a rectangle. */
export const linesIn = (lines: readonly RailLine[], west: number, south: number, east: number, north: number, reach: number): RailLine[] =>
  lines.flatMap((line) => {
    const near = line.filter(({ piece }) => {
      const { cx, cy, radius } = pieceTrace(piece);
      return cx + radius > west - reach && cx - radius < east + reach && cy + radius > south - reach && cy - radius < north + reach;
    });
    return near.length ? [near] : [];
  });

/** Where a stretch of track has its middle, on the table. */
export const middleOf = ({ path }: Rails): { x: number; y: number } => pathPoseAt(path, path.len / 2);
