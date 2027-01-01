import { type Board, holds } from '../board';
import { HEADROOM } from '../conflict';
import { type PlacedPiece, endsOf, pieceTrace } from '../layout';
import { type Pose, compose, seenFrom } from '../math';
import { type PathDef, pathPoseAt } from '../path';
import { getDef, isSteel, pathAt } from '../pieces';
import { BELOW, type Beam, FOOT, type Pier, seatOf } from '../piers';
import { type Ground, distance, overlap } from '../scenery/patches';
import type { Kept } from './kept';
import { BEAM, BEYOND_LEG, LEG, type Shape, type Stretch, doClash, headOf, legAt, shapeOf, takenBy } from './shape';

/**
 * Where a pier can stand that is in the way of a road, or of something in a
 * field. It is moved along the line a little, which is what a road asks for
 * that crosses below. For one that runs along below the line there is a beam
 * across that instead, on a leg beside the road or on one to either side of it.
 */

/** No pier is moved further than this, and no leg is further from the line. */
const FAR = 60;
/** Whatever is further away than this from the usual place of a pier has nothing to do with it. */
export const ROUND_ABOUT = 2 * FAR;
/** Places for a pier are tried so far apart, for a leg, and for a beam that is not where the pier usually stands. */
const [STEP, LEG_STEP, BEAM_STEP] = [1, 0.5, 4];
/** A pier that has been moved keeps so far away from the next one. */
const APART = 25;
/** A beam on one leg or on two is as good as a pier that has been moved so far. */
const [ONE_LEG, TWO_LEGS] = [10, 12];
/** Feet keep so far away from the edge of a road, and no leg is shorter than this. */
const [SPARE, SHORTEST] = [0.5, 6];
/** What overlaps by no more than this only touches. */
const TOUCHING = 1e-6;
/** From the middle of another track to the middle of a leg, and to a beam, there is room for a train. */
const [BESIDE_LEG, BESIDE_BEAM] = [17, 13];

/** All that is round a pier: the table, the track, the ground that is taken, and the other piers where they stand. */
export interface Surroundings {
  board: Board;
  pieces: readonly PlacedPiece[];
  kept: readonly Kept[];
  piers: readonly Standing[];
}

export interface Standing {
  pier: Pier;
  shape: Shape;
}

/** A place that would do, and what it costs to have the pier there. */
interface Place {
  cost: number;
  on: Pose;
  beam?: Beam;
}

// ---------------------------------------------------------------------------
// Along the line

/** How far a piece leads from one of its ends, and where so much of the way along it is. */
interface Length {
  piece: PlacedPiece;
  len: number;
  at(s: number): Pose;
}

/** So much of the way along a path from one of its ends. */
const into = (path: PathDef, port: number, share: number): Pose => pathPoseAt(path, path.a === port ? share * path.len : (1 - share) * path.len);

/** The way on into a piece for somebody who comes to an end of it looking like that. Between the two tracks of one that has two it is the middle. */
function lengthOf(piece: PlacedPiece, { x, y, z, h }: Pose): Length | null {
  const def = getDef(piece.def);
  const ends = endsOf(piece).map(({ pose }) => pose);
  const isHere = (one: Pose, two: Pose): boolean => Math.hypot((one.x + two.x) / 2 - x, (one.y + two.y) / 2 - y) < 1 && Math.abs(one.z - z) < 0.6 && Math.cos(one.h - h) < -0.9;
  // the first two are the ends of one track, and the others those of the track beside it
  const beside = def.kind === 'double' ? 2 : 0;
  const port = (beside ? [0, 1] : ends.map((_, i) => i)).find((i) => isHere(ends[i], ends[i + beside]));
  if (port === undefined) return null;
  const [one, two] = [pathAt(def, port)!, pathAt(def, port + beside)!];
  return {
    piece,
    len: one.len,
    at(s) {
      const [a, b] = [into(one, port, s / one.len), into(two, port + beside, s / one.len)];
      return compose(piece.pose, { ...a, x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });
    },
  };
}

/** The line from a pier on, as far as that could be moved. It does not leave a viaduct for a bridge, nor two tracks for one. */
function lineFrom(from: Pose, pieces: readonly PlacedPiece[], isDouble: boolean): Length[] {
  const line: Length[] = [];
  let at = from;
  for (let len = 0; len < FAR; len += line.at(-1)!.len) {
    let next: Length | null = null;
    for (const piece of pieces) if (!line.some((known) => known.piece === piece)) next ??= lengthOf(piece, at);
    if (!next) break;
    const { frame, kind } = getDef(next.piece.def);
    if (isSteel({ frame }) || frame === 'arch' || (kind === 'double') !== isDouble) break;
    line.push(next);
    const [end, before] = [next.at(next.len), next.at(next.len - 0.1)];
    at = { ...end, h: Math.atan2(end.y - before.y, end.x - before.x) };
  }
  return line;
}

// ---------------------------------------------------------------------------
// Another line

/** A spot of its track, and how high the underside of its deck is there. */
interface Passing {
  x: number;
  y: number;
  z: number;
  under: number;
}

function passing(piece: PlacedPiece): Passing[] {
  const { points, heights } = pieceTrace(piece);
  const seat = seatOf(getDef(piece.def));
  return heights.map((z, i) => ({ x: points[2 * i], y: points[2 * i + 1], z, under: z - seat }));
}

// ---------------------------------------------------------------------------

export class Search {
  private readonly board: Board;
  private readonly kept: readonly Kept[];
  private readonly piers: readonly Standing[];
  private readonly ahead: readonly Length[] = [];
  private readonly behind: readonly Length[] = [];
  /** The other lines. */
  private readonly lines: readonly Passing[];
  private inWay?: Ground;

  constructor(private readonly pier: Pier, { board, pieces, kept, piers }: Surroundings) {
    const { x, y, z, h, form } = pier;
    const near = pieces.filter((piece) => {
      const { cx, cy, radius } = pieceTrace(piece);
      return Math.hypot(cx - x, cy - y) < radius + ROUND_ABOUT;
    });
    this.board = board;
    this.kept = kept.filter(({ ground, far }) => (ground.x - x) ** 2 + (ground.y - y) ** 2 < (far + ROUND_ABOUT) ** 2);
    this.piers = piers.filter(({ pier: other }) => Math.hypot(other.x - x, other.y - y) < ROUND_ABOUT + FAR);
    if ((form === 'post' || form === 'wide') && !pier.ledge) {
      this.ahead = lineFrom(pier, near, form === 'wide');
      this.behind = lineFrom({ ...pier, h: h + Math.PI }, near, form === 'wide');
    }
    const isOwn = (piece: PlacedPiece): boolean =>
      [...this.ahead, ...this.behind].some((length) => length.piece === piece) || endsOf(piece).some(({ pose: end }) => Math.hypot(end.x - x, end.y - y) < 20 && Math.abs(end.z - z) < 1);
    this.lines = near.flatMap((piece) => (isOwn(piece) ? [] : passing(piece)));
  }

  /** Where it stands best: moved no further than it has to be, or below a beam where it usually stands, or if there is no other way both. Null if there is no place for it. */
  best(): Pier | null {
    let moved: Place | null = null;
    for (const [on, gone] of this.spots(STEP)) {
      if (!this.isPierFree({ ...this.pier, ...on })) continue;
      moved = { on, cost: gone };
      break;
    }
    let best = this.beamAt(this.pier, moved?.cost ?? Infinity) ?? moved;
    if (!best) {
      for (const [on] of this.spots(BEAM_STEP)) if ((best = this.beamAt(on, Infinity))) break;
    }
    return best && { ...this.pier, ...best.on, beam: best.beam };
  }

  /** Spots of the line so far apart, the nearest first, without that where the pier usually stands. Of two that are equally far the one further to the east or north comes first, so that the piers of lines side by side stay side by side. */
  private *spots(step: number): Generator<[on: Pose, gone: number]> {
    const { h } = this.pier;
    const isEast = Math.abs(Math.cos(h)) > 1e-6 ? Math.cos(h) > 0 : Math.sin(h) > 0;
    const ways = isEast ? [this.ahead, this.behind] : [this.behind, this.ahead];
    for (let gone = step; gone <= FAR; gone += step) {
      for (const way of ways) {
        let left = gone;
        for (const { len, at } of way) {
          if (left <= len) {
            yield [at(left), gone];
            break;
          }
          left -= len;
        }
      }
    }
  }

  /** The cheapest beam across a spot of the line that costs less than so much. */
  private beamAt(on: Pose, limit: number): Place | null {
    const { pier } = this;
    if (pier.form === 'own' || pier.ledge || on.z - pier.seat - BEAM - pier.foot < SHORTEST) return null;
    const beam = this.beams(on, limit).sort((a, b) => a.cost - b.cost).find(({ beam }) => this.isBeamFree({ ...pier, ...on, beam }));
    return beam ? { ...beam, on } : null;
  }

  private isPierFree(pier: Pier): boolean {
    const shape = shapeOf(pier);
    const isBelow = ({ x, y, z }: Passing): boolean => z <= pier.z - BELOW && Math.hypot(x - pier.x, y - pier.y) < pier.clear;
    return holds(this.board, pier.x, pier.y, FOOT[pier.form][1]) && shape.feet.every((foot) => this.isBare(foot)) && !this.isAmongPiers(pier, shape) && !this.lines.some(isBelow);
  }

  /** The legs of a beam have been tried already: here it is about what is above them. */
  private isBeamFree(pier: Pier): boolean {
    const shape = shapeOf(pier);
    const { head, under, top } = shape;
    const isInIt = (line: Passing): boolean => line.under < top - 0.1 && line.z + HEADROOM > under && distance(head, line.x, line.y) < BESIDE_BEAM;
    return !this.kept.some(({ ground, room }) => room > under - pier.foot && overlap(head, ground)) && !this.isAmongPiers(pier, shape) && !this.lines.some(isInIt);
  }

  private isAmongPiers(pier: Pier, shape: Shape): boolean {
    return this.piers.some((other) => Math.hypot(other.pier.x - pier.x, other.pier.y - pier.y) < APART || doClash(shape, other.shape));
  }

  /** The beams that there could be at a spot of the line for less than so much: on the nearest leg to either side, or on two with something between them. */
  private beams(on: Pose, limit: number): { cost: number; beam: Beam }[] {
    const half = headOf(this.pier.form);
    const beam = (...legs: number[]): Beam => ({
      from: Math.min(-half, ...legs.map((at) => at - BEYOND_LEG)),
      to: Math.max(half, ...legs.map((at) => at + BEYOND_LEG)),
      legs: legs.map((at) => ({ at, foot: 0 })),
    });
    const taken = this.takenAcross(on);
    const single = [1, -1].flatMap((side) => this.legFrom(on, taken, side, 0, Math.min(FAR / 2, limit - ONE_LEG))).map((at) => ({ cost: ONE_LEG + Math.abs(at) + Math.max(Math.abs(at) - half, 0), beam: beam(at) }));
    const [left, right] = [1, -1].map((side) => this.legFrom(on, taken, side, 2 * LEG, Math.min(FAR, limit - TWO_LEGS)));
    const all = left.length && right.length ? [...single, { cost: TWO_LEGS + Math.max(left[0], -right[0]), beam: beam(...right, ...left) }] : single;
    return all.filter(({ cost }) => cost < limit);
  }

  /** Where across the line no leg can stand, because of what there is on the ground or of a train on another track. */
  private takenAcross(on: Pose): Stretch[] {
    const top = on.z - this.pier.seat - BEAM;
    const taken: Stretch[] = [];
    for (const { ground } of this.kept) {
      const stretch = takenBy(ground, on, SPARE);
      if (stretch) taken.push(stretch);
    }
    for (const { x, y, under } of this.lines) {
      if (under >= top) continue;
      const own = seenFrom(on, x, y);
      if (Math.abs(own.x) >= BESIDE_LEG) continue;
      const far = Math.sqrt(BESIDE_LEG ** 2 - own.x ** 2);
      taken.push([own.y - far, own.y + far]);
    }
    return taken;
  }

  /** The first spot for a leg on one side of the line, from so far out on, if there is any. */
  private legFrom(on: Pose, taken: readonly Stretch[], side: number, from: number, to: number): number[] {
    let at = from;
    while (at <= to) {
      const [low, high] = taken.find(([low, high]) => side * at > low + TOUCHING && side * at < high - TOUCHING) ?? [0, 0];
      if (low === high) break;
      at = Math.max(Math.ceil(((side > 0 ? high : -low) - TOUCHING) / LEG_STEP), Math.floor(at / LEG_STEP) + 1) * LEG_STEP;
    }
    if (at > to) return [];
    const foot = legAt(on, side * at);
    return holds(this.board, foot.x, foot.y, LEG) ? [side * at] : [];
  }

  /** Is there nothing where the foot of a pier would be? What was in the way at the last spot is likely to be so at this one. */
  private isBare(foot: Ground): boolean {
    const roomy = { ...foot, w: foot.w + SPARE, d: foot.d + SPARE };
    if (this.inWay && overlap(roomy, this.inWay)) return false;
    this.inWay = this.kept.find(({ ground }) => overlap(roomy, ground))?.ground;
    return !this.inWay;
  }
}
