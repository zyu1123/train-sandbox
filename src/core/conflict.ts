import { type Board, besideTrack, holds } from './board';
import { type PlacedPiece, type Trace, canJoin, doMeet, endsOf, nearestOnPiece, pieceTrace, samplePiece } from './layout';
import { type Pose, seenFrom } from './math';
import { nearestOnPath, pathPoseAt } from './path';
import { SPACING, getDef, isInShed } from './pieces';
import { type Pier, pierInWay } from './piers';

/** Can a piece of track lie where it is being put? */

/**
 * Centre lines closer than this cannot share the table. The two legs leaving a
 * turnout are 18.4 mm apart, those of a curved one less: see `squeezed`.
 */
const CLEARANCE = 12;

/** Two ends may come as near to each other as they like, so this much of either is not tested against the end of the other. */
const END_MARGIN = 14;

const inners = new WeakMap<PlacedPiece, ReturnType<typeof samplePiece>>();

/** Points along the track of a piece, all but its ends. */
function innerOf(piece: PlacedPiece): ReturnType<typeof samplePiece> {
  let inner = inners.get(piece);
  if (!inner) inners.set(piece, (inner = samplePiece(piece, END_MARGIN)));
  return inner;
}

/**
 * What must be between the rails of one track and those of another that
 * passes over it: the tallest train with its pantograph up, and the deck above.
 */
export const HEADROOM = 45;

/** The hill of a tunnel is so high. Nothing passes over it. */
const HILL_HEIGHT = 70;

/** Where two pieces are joined to each other, as the end of the first. */
function sharedJoints(a: PlacedPiece, b: PlacedPiece): { pose: Pose; ports: [mine: number, theirs: number] }[] {
  const theirs = endsOf(b);
  return endsOf(a).flatMap((mine) => {
    const other = theirs.find((end) => canJoin(mine, end));
    return other ? [{ pose: mine.pose, ports: [mine.ref.port, other.ref.port] as [number, number] }] : [];
  });
}

/** How far a joint is from the nearest track on a piece that does not run into it. */
function besideJoint(piece: PlacedPiece, port: number, { x, y }: Pose): number {
  const at = seenFrom(piece.pose, x, y);
  const others = getDef(piece.def).paths.filter(({ a, b }) => a !== port && b !== port);
  return Math.min(...others.map((path) => nearestOnPath(path, at.x, at.y).dist));
}

/** Does any of these points lie under the hill of a tunnel? */
function underHill(tunnel: PlacedPiece, { points, heights }: Trace): boolean {
  const { paths, cover = 0 } = getDef(tunnel.def);
  for (let i = 0; i < points.length; i += 2) {
    if (heights[i / 2] >= HILL_HEIGHT) continue;
    const at = seenFrom(tunnel.pose, points[i], points[i + 1]);
    for (const path of paths) {
      const { s, dist } = nearestOnPath(path, at.x, at.y);
      // what joins it at either end comes no further in than the portal
      if (dist < cover && s > 1 && s < path.len - 1) return true;
    }
  }
  return false;
}

/** What stands round an engine shed is no nearer to its walls than half a roadbed. */
const BESIDE_WALLS = 9.5;

/** Does any of these points lie in an engine shed? Those beside it at the same turntable keep clear of each other. */
function underRoof(piece: PlacedPiece, { points, heights }: Trace): boolean {
  const { shed } = getDef(piece.def);
  if (!shed) return false;
  for (let i = 0; i < points.length; i += 2) {
    const at = seenFrom(piece.pose, points[i], points[i + 1]);
    if (heights[i / 2] < HILL_HEIGHT && isInShed(shed, at.x, at.y, BESIDE_WALLS)) return true;
  }
  return false;
}

/** Is an engine shed joined to a turntable that it is not for, so that some of its tracks lead to no place there? */
function isWrongTable(a: PlacedPiece, b: PlacedPiece): boolean {
  const [mine, theirs] = [getDef(a.def), getDef(b.def)];
  if (!(mine.shed && theirs.places) && !(mine.places && theirs.shed)) return false;
  const joined = sharedJoints(a, b).length;
  return joined > 0 && joined < (mine.shed ? mine : theirs).ports.length;
}

/**
 * Why a piece of track cannot lie where it is: on top of another one, over or
 * under one with too little room between them, with a pier where another
 * track runs, in the hill of a tunnel, with an end against one that it
 * does not fit (`joint`), or as a shed at the wrong `table`.
 */
export type TrackConflict = 'overlap' | 'headroom' | 'pier' | 'hill' | 'joint' | 'table';

/** Do a T and a K lie against each other as if they were joined? */
const isMisfit = (a: PlacedPiece, b: PlacedPiece): boolean => {
  const [mine, theirs] = [endsOf(a), endsOf(b)];
  return mine.some((end) => theirs.some((other) => end.joint !== other.joint && doMeet(end, other)));
};

/** Is one piece, all but its ends, on top of another, or too low over it? */
function tooNear(candidate: PlacedPiece, other: PlacedPiece): TrackConflict | null {
  const inner = innerOf(candidate);
  const { points, heights } = pieceTrace(other);
  const [mine, theirs] = [getDef(candidate.def), getDef(other.def)];
  let joints: ReturnType<typeof sharedJoints> | null = null;
  let squeezed = CLEARANCE;
  for (let i = 0; i < inner.points.length; i += 2) {
    const [x, y, z] = [inner.points[i], inner.points[i + 1], inner.heights[i / 2]];
    for (let j = 0; j < points.length; j += 2) {
      const dx = x - points[j];
      const dy = y - points[j + 1];
      // nearly all of them are nowhere near, and that takes no root
      if (dx * dx + dy * dy > CLEARANCE * CLEARANCE) continue;
      const dist = Math.hypot(dx, dy);
      if (dist >= CLEARANCE) continue;
      const above = z - heights[j / 2];
      // one of them passes over the other, or what hangs under it does
      if (Math.abs(above) >= HEADROOM + ((above > 0 ? mine : theirs).depth ?? 0)) continue;
      if (!joints) {
        joints = sharedJoints(candidate, other);
        // The legs of a curved turnout are still very near to each other where
        // they end: what is joined to one of them may be as near to the other.
        for (const { pose, ports } of joints) squeezed = Math.min(squeezed, besideJoint(candidate, ports[0], pose) - 0.1, besideJoint(other, ports[1], pose) - 0.1);
      }
      // the whole of a very short piece is this near to the neighbour it is joined to
      if (joints.some(({ pose }) => Math.hypot(x - pose.x, y - pose.y) < END_MARGIN)) break;
      if (dist < squeezed) return Math.abs(above) < 1 ? 'overlap' : 'headroom';
    }
  }
  return null;
}

/**
 * Is there a third piece at a joint of this one? If that one ends there as
 * well, nothing else would tell: two ends may be as near to each other as that.
 */
function jointInWay(candidate: PlacedPiece, near: readonly PlacedPiece[]): boolean {
  return endsOf(candidate).some((end) => {
    const joined = near.find((other) => endsOf(other).some((its) => canJoin(end, its)));
    const { x, y, z } = end.pose;
    return !!joined && near.some((other) => {
      if (other === joined) return false;
      const { path, s, dist } = nearestOnPiece(other, x, y);
      return dist < END_MARGIN / 2 && Math.abs(z - other.pose.z - pathPoseAt(getDef(other.def).paths[path], s).z) < HEADROOM;
    });
  });
}

/** Why it cannot lie there because of any of `others`, or null if it can. A pier that `isBuried` in a hill is in nobody's way. */
export function trackConflict(candidate: PlacedPiece, others: Iterable<PlacedPiece>, isBuried?: (pier: Pier) => boolean): TrackConflict | null {
  const mine = pieceTrace(candidate);
  const hill = getDef(candidate.def).cover ?? 0;
  const close: PlacedPiece[] = [];
  for (const other of others) {
    if (other.id === candidate.id) continue;
    const theirs = pieceTrace(other);
    const cover = getDef(other.def).cover ?? 0;
    const reach = mine.radius + theirs.radius + Math.max(CLEARANCE, SPACING, hill, cover);
    if ((mine.cx - theirs.cx) ** 2 + (mine.cy - theirs.cy) ** 2 > reach * reach) continue;
    if (isMisfit(candidate, other)) return 'joint';
    if (isWrongTable(candidate, other)) return 'table';
    // the end of either of them may lie on the middle of the other
    const near = tooNear(candidate, other) ?? tooNear(other, candidate);
    if (near) return near;
    if ((hill && underHill(candidate, theirs)) || (cover && underHill(other, mine))) return 'hill';
    if (!(getDef(candidate.def).shed && getDef(other.def).shed) && (underRoof(candidate, theirs) || underRoof(other, mine))) return 'overlap';
    if (pierInWay(candidate, theirs, isBuried) || pierInWay(other, mine, isBuried)) return 'pier';
    close.push(other);
  }
  return jointInWay(candidate, close) ? 'overlap' : null;
}

/** True if `candidate` cannot lie where it is because of any of `others`. */
export const overlapsAny = (candidate: PlacedPiece, others: Iterable<PlacedPiece>): boolean => trackConflict(candidate, others) !== null;

/** Does all of a piece lie on the table, with its bed and whatever belongs to it? */
export function insideBoard(piece: PlacedPiece, board: Board): boolean {
  const { points } = pieceTrace(piece);
  const margin = besideTrack(getDef(piece.def));
  for (let i = 0; i < points.length; i += 2) if (!holds(board, points[i], points[i + 1], margin)) return false;
  return true;
}
