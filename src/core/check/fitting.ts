import { type FreePort, type Layout, type Topology, endsOf, portKey } from '../layout';
import { DEG, normAngle, seenFrom } from '../math';
import { type Part, layPath, pathPoseAt } from '../path';
import { GRADE, LIMITS, MADE_BEDS, type MadeBed, type PieceDef, type System, canSlope, getDef, isPieceId, madeId, steepnessOf, tightestOf } from '../pieces';
import { type Link, type Wanted, chainOf, goIn, lay } from './chains';

/**
 * Track made to measure for a single place: one piece, or two of them, that
 * lead from one open end to another without any joint being strained. That
 * closes nearly every gap in which no part fits, and no line has to be bent
 * for it.
 */

/** What is not off by more than this, in millimetres and in radians, is not off. */
const [CLOSE, STRAIGHT] = [0.3, 0.2 * DEG];
/** Nobody likes a tighter curve than this for a gap, unless there is one near by. */
const EASY = 243;

const flat = (part: Part): boolean => typeof part === 'number';
const radiusOf = (parts: readonly Part[]): number => Math.min(...parts.map((part) => (typeof part === 'number' ? Infinity : part[0])));

/** An arc that leaves along the direction `from` and leads to a spot, `x` and `y` away. */
function arcTo(x: number, y: number, from: number): Part {
  const chord = Math.hypot(x, y);
  const half = normAngle(Math.atan2(y, x) - from);
  return Math.abs(half) < 1e-4 ? chord : [chord / 2 / Math.sin(Math.abs(half)), (2 * half) / DEG];
}

/** Two arcs that go over into each other half way, and lead from the origin, along the x axis, to (x, y) and out of there with this turn. */
function twoArcs(x: number, y: number, turn: number): Part[] {
  const [c, s] = [Math.cos(turn), Math.sin(turn)];
  // so far along the line at either end is where the two tangents begin that meet at the place where the arcs do
  const along = x * (1 + c) + y * s;
  const [bent, whole] = [2 * (1 - c), x * x + y * y];
  const reach = bent < 1e-9 ? whole / 2 / along : (Math.sqrt(along * along + bent * whole) - along) / bent;
  const middle = { x: (reach + x - reach * c) / 2, y: (y - reach * s) / 2 };
  const heading = Math.atan2(y - reach * s, x - reach * c - reach);
  return [arcTo(middle.x, middle.y, 0), arcTo(x - middle.x, y - middle.y, heading)];
}

/** All the ways there: straight, round, straight on and then round, the other way about, and by two arcs. */
function waysTo(x: number, y: number, turn: number): Part[][] {
  const ways = [twoArcs(x, y, turn)];
  if (Math.abs(turn) < STRAIGHT) return Math.abs(y) < CLOSE ? [[x], ...ways] : ways;
  const [side, degrees] = [Math.sign(turn), turn / DEG];
  const [s, c] = [Math.sin(Math.abs(turn)), 1 - Math.cos(turn)];
  const [first, last] = [(side * y) / c, (x * s - side * y * (1 - c)) / c];
  return [[x - first * s, [first, degrees]], [[last, degrees], (side * y * s - x * c) / c], ...ways];
}

const near = (value: number, to: number): number => Number(value.toFixed(to));
/** The same in sizes that can be written down, without what is too short to be anything. Null if some of it cannot be made. */
function rounded(parts: readonly Part[]): Part[] | null {
  const good = parts.map((part): Part => (typeof part === 'number' ? near(part, 1) : [near(part[0], 1), near(part[1], 2)])).filter((part) => !flat(part) || Math.abs(part as number) > CLOSE / 2);
  return good.length && good.every((part) => (typeof part === 'number' ? part >= LIMITS.length[0] : part[0] > 0)) ? good : null;
}

/** On what such track lies that is to go on from a piece of its system. */
function bedLike({ bed }: PieceDef, system: System): MadeBed {
  if (bed !== 'pc' && bed !== 'wide' && bed !== 'slab') return 'wood';
  return MADE_BEDS[system].includes(bed) ? bed : 'pc';
}

/**
 * Track made to measure from one open end to another, or null if there can be
 * none: then there is no room between them, or they lie too much askew. It is
 * no steeper than any slope is as a rule, or than the line on either side of
 * it, unless something is said to be `steep` already.
 */
export function fitted(topo: Pick<Topology, 'pieces'>, a: FreePort, b: FreePort, steep = GRADE): Wanted[] | null {
  if (a.joint !== b.joint) return null;
  const [from, to] = [a, b].map(({ ref }) => getDef(topo.pieces.get(ref.piece)!.def));
  const bed = bedLike(from.made || from.kind === 'straight' || from.kind === 'curve' ? from : to, a.joint);
  const least = Math.min(EASY, tightestOf(from), tightestOf(to));
  const steepest = Math.max(GRADE, steep, steepnessOf(from), steepnessOf(to));
  const { x, y } = seenFrom(a.pose, b.pose.x, b.pose.y);
  const turn = normAngle(b.pose.h + Math.PI - a.pose.h);
  const gain = Math.abs(b.pose.z - a.pose.z) < CLOSE ? 0 : b.pose.z - a.pose.z;
  const good = waysTo(x, y, turn).flatMap((way) => {
    const parts = rounded(way);
    if (!parts || radiusOf(parts) < least) return [];
    const path = layPath(0, 1, parts);
    const end = pathPoseAt(path, path.len);
    const misses = Math.hypot(end.x - x, end.y - y) > CLOSE || Math.abs(normAngle(end.h - turn)) > STRAIGHT;
    return misses || Math.abs(gain) > steepest * path.len + CLOSE ? [] : [parts];
  });
  // as few parts as can be, and the widest curves
  for (const parts of good.sort((p, q) => p.length - q.length || radiusOf(q) - radiusOf(p))) {
    const ids = parts.map((part) => madeId(a.joint, typeof part === 'number' ? { length: part } : { radius: part[0], angle: Math.abs(part[1]) }, bed));
    if (!ids.every(isPieceId)) continue;
    // a curve bends left from its first end, and right from the other one
    const links = ids.map((id, i): Link => {
      const part = parts[i];
      const right = typeof part !== 'number' && part[1] < 0;
      return { def: getDef(id), via: right ? 1 : 0, out: right ? 0 : 1 };
    });
    if (!gain || links.every(({ def }) => canSlope(def))) return lay(chainOf(links), a.pose, gain);
  }
  return null;
}

/** What is to be laid, and what it takes the place of if there is anything. */
export interface Fitting {
  wanted: Wanted[];
  instead?: string;
}

/**
 * The same for a gap that there may be no room in for anything at all, or two
 * ends that lie on each other: then the piece on one side of it goes, and
 * another takes its place that is as long as it should have been.
 */
export function fitting(layout: Layout, topo: Topology, a: FreePort, b: FreePort): Fitting | null {
  const plain = fitted(topo, a, b);
  if (plain && goIn(plain, layout)) return { wanted: plain };
  for (const [near, far] of [[a, b], [b, a]]) {
    const piece = topo.pieces.get(near.ref.piece)!;
    const { kind, frame, pit, bed } = getDef(piece.def);
    if ((kind !== 'straight' && kind !== 'curve') || frame || pit || bed === 'paved' || bed === 'setts' || bed === 'lawn') continue;
    const behind = topo.joints.get(portKey(piece.id, 1 - near.ref.port));
    if (!behind) continue;
    const from = endsOf(topo.pieces.get(behind.piece)!)[behind.port];
    // what lies there now has the bed that the new piece is to have
    const wanted = fitted({ pieces: new Map([...topo.pieces, [from.ref.piece, { ...piece, id: from.ref.piece }]]) }, from, far);
    if (wanted && goIn(wanted, { ...layout, pieces: layout.pieces.filter((one) => one !== piece) })) return { wanted, instead: piece.id };
  }
  return null;
}
