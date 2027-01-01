import { GIVES_IF_ASKED, eased, missBy } from '../easing';
import { type FreePort, JOIN_ANGLE, JOIN_DIST, type Layout, type PlacedPiece, type Topology, doMeet, endsOf, portPose, snapPose } from '../layout';
import { DEG, type Pose, normAngle, seenFrom } from '../math';
import { ADAPTER, GRADE, PIECES, type PieceDef, type System, canSlope, drawnOut, getDef, spacingOf, steepnessOf } from '../pieces';
import { type Chain, type Wanted, chainsOf, goIn, lay, sortsFor, straightsOf, wantedId } from './chains';
import { fitting } from './fitting';

/** Which parts close a gap between two open ends, and which one ends a line. */

export { type Wanted, goIn, wantedId } from './chains';

/** How near a chain has to come to the end that it is to lead to: how many millimetres, and what angle. */
type Tolerance = readonly [near: number, askew: number];
/** Joints may be as far apart as this, but a mend does not make use of all of it. */
const FITS: Tolerance = [JOIN_DIST * 0.9, JOIN_ANGLE * 0.9];
/** This is as near as a part has to come if the track is pushed, or cut, to make up for the rest. */
const NEARLY_FITS: Tolerance = [5, 2 * DEG];
/** No more than so many are tried. */
const TRIES = 3;
/** What two ends may differ in height without a slope between them. */
const LEVEL_WITH = 0.3;

/** The piece that an open end belongs to. */
export const defAt = ({ pieces }: Pick<Topology, 'pieces'>, { ref }: FreePort): PieceDef => getDef(pieces.get(ref.piece)!.def);

/** Is there an open end so far beside this one as well, where the other track of a piece for two would be? */
function openBeside({ freePorts }: Topology, { pose: { x, y, z, h } }: FreePort, side: number): boolean {
  const other = { x: x - side * Math.sin(h), y: y + side * Math.cos(h), z, h };
  return freePorts.some(({ pose: at }) => Math.hypot(at.x - other.x, at.y - other.y) < JOIN_DIST && Math.abs(at.z - z) < LEVEL_WITH && Math.abs(normAngle(at.h - h)) < JOIN_ANGLE);
}

/** The chains that lead from one open end to another of the same system, or as near to it as that: first those of the sort that suits it best, and of these first those of the fewest parts. */
function* leading(topo: Topology, a: FreePort, b: FreePort, [near, askew]: Tolerance): Generator<{ links: Chain['links']; wanted: Wanted[] }> {
  const [from, to] = [defAt(topo, a), defAt(topo, b)];
  const there = seenFrom(a.pose, b.pose.x, b.pose.y);
  const turn = normAngle(b.pose.h + Math.PI - a.pose.h);
  const gain = Math.abs(b.pose.z - a.pose.z) < LEVEL_WITH ? 0 : b.pose.z - a.pose.z;
  // it may be as steep as the line is on either side of it
  const steepest = Math.max(GRADE, steepnessOf(from), steepnessOf(to));
  const degrees = Math.round(turn / DEG);
  for (const sort of sortsFor(a.joint, from, to)) {
    const chains = chainsOf(sort);
    const good = [-2, -1, 0, 1, 2].flatMap((more) =>
      (chains.get(Math.round(normAngle((degrees + more) * DEG) / DEG)) ?? []).filter(
        ({ end, beside, links, length }) =>
          Math.hypot(end.x - there.x, end.y - there.y) < near &&
          Math.abs(normAngle(end.h - turn)) < askew &&
          (!beside || (openBeside(topo, a, beside * spacingOf(links[0].def)) && openBeside(topo, b, -beside * spacingOf(links[0].def)))) &&
          (!gain || (links.every(({ def }) => canSlope(def)) && Math.abs(gain) <= steepest * length + LEVEL_WITH)),
      ),
    );
    const off = ({ end }: Chain): number => Math.hypot(end.x - there.x, end.y - there.y);
    for (const chain of good.sort((p, q) => p.links.length - q.links.length || off(p) - off(q))) yield { links: chain.links, wanted: lay(chain, a.pose, gain) };
  }
}

/** How far apart two ends are that face each other along one straight line and on one level. Null if they do not. */
function straightBetween(a: Pose, b: Pose): number | null {
  const { x, y } = seenFrom(a, b.x, b.y);
  const askew = Math.abs(normAngle(b.h + Math.PI - a.h));
  return x > 0 && Math.abs(y) < FITS[0] && askew < FITS[1] && Math.abs(b.z - a.z) < LEVEL_WITH ? x : null;
}

/** The part of a system whose length can be changed, on such a bed or on the one that comes nearest to it. */
function slideOn(system: System, bed: PieceDef['bed']): PieceDef | undefined {
  const all = PIECES.filter((def) => def.stretch && def.system === system);
  return all.find((def) => def.bed === bed) ?? all.find((def) => def.bed === (bed === 'slab' || bed === 'wide' ? 'pc' : undefined));
}

/** What closes a straight gap that no part has the length of: one that is drawn out to it, with a plain straight in front of it if it is long, or with `two` of them. */
function* slid(topo: Topology, a: FreePort, b: FreePort, two = false): Generator<Wanted[]> {
  const gap = straightBetween(a.pose, b.pose);
  const slide = gap === null ? undefined : slideOn(a.joint, defAt(topo, a).bed);
  if (gap === null || !slide) return;
  const straights = straightsOf(a.joint, slide.bed);
  for (const parts of two ? straights.flatMap((one, i) => straights.slice(i).map((other) => [one, other])) : [[], ...straights.map((one) => [one])]) {
    const drawn = drawnOut(slide, gap - parts.reduce((sum, { length = 0 }) => sum + length, 0));
    if (!drawn) continue;
    let at = a.pose;
    yield [...parts, drawn].map((def) => {
      const piece = { def: def.id, pose: snapPose(def, 0, at) };
      at = portPose({ id: '', ...piece }, 1);
      return piece;
    });
  }
}

/** An adapter at an open end that is to go on to one of the other system, and the end that leads on from there. */
function adapted(a: FreePort): { piece: Wanted; on: FreePort } {
  const via = ADAPTER.ports.findIndex(({ joint }) => joint === a.joint);
  const piece = { def: ADAPTER.id, pose: snapPose(ADAPTER, via, a.pose) };
  return { piece, on: endsOf({ id: wantedId(0), ...piece })[1 - via] };
}

/** The pieces that lead from one open end to another, as few as will do. Null if no two of them fit, nor three straight ones, nor one that can be drawn out. */
export function between(layout: Layout, topo: Topology, a: FreePort, b: FreePort): Wanted[] | null {
  if (a.joint !== b.joint) {
    const { piece, on } = adapted(a);
    if (doMeet(on, b)) return goIn([piece], layout) ? [piece] : null;
    // what goes on from the adapter has the bed of the line that it leads to
    const beyond = { ...topo, pieces: new Map([...topo.pieces, [on.ref.piece, { ...topo.pieces.get(b.ref.piece)!, id: on.ref.piece }]]) };
    for (const { links, wanted } of leading(beyond, on, b, FITS)) if (links[0].def.kind !== 'double' && goIn([piece, ...wanted], layout)) return [piece, ...wanted];
    for (const wanted of slid(beyond, on, b)) if (goIn([piece, ...wanted], layout)) return [piece, ...wanted];
    return null;
  }
  for (const { wanted } of leading(topo, a, b, FITS)) if (goIn(wanted, layout)) return wanted;
  for (const wanted of slid(topo, a, b)) if (goIn(wanted, layout)) return wanted;
  return null;
}

/** What closes a gap that no part of the box has just the length for: parts, or none. */
export interface Pressed {
  wanted: Wanted[];
  /** All the track as it lies then, with those parts in it, if any of it does not stay as it is. */
  track?: PlacedPiece[];
  /** What the piece is that the parts take the place of, if they do. Otherwise it is only pushed. */
  instead?: string;
}

/**
 * The same for two open ends that no part leads between exactly. If they miss
 * each other by little the track gives way. Otherwise it takes more parts, or
 * one that is cut to measure, as long as the two are surely `meant` to meet or
 * some part comes near to fitting there. Null if nothing helps.
 */
export function pressed(layout: Layout, topo: Topology, a: FreePort, b: FreePort, meant: boolean): Pressed | null {
  if (a.joint !== b.joint) return null;
  const track = missBy(a, b) === null ? null : eased(layout, [a.ref, b.ref], undefined, GIVES_IF_ASKED);
  if (track) return { wanted: [], track };
  let tries = 0;
  for (const { links: [link, ...more], wanted } of leading(topo, a, b, NEARLY_FITS)) {
    if (more.length) continue;
    if (tries++ >= TRIES) break;
    const piece = { id: wantedId(0), ...wanted[0] };
    const all = eased({ ...layout, pieces: [...layout.pieces, piece] }, [{ piece: piece.id, port: link.out }, b.ref], piece.id, GIVES_IF_ASKED);
    if (all) return { wanted, track: all };
  }
  if (!meant && !tries) return null;
  for (const wanted of slid(topo, a, b, true)) if (goIn(wanted, layout)) return { wanted };
  const cut = fitting(layout, topo, a, b);
  if (!cut?.instead) return cut;
  const { wanted, instead } = cut;
  const rest = layout.pieces.filter(({ id }) => id !== instead);
  return { wanted, instead: topo.pieces.get(instead)!.def, track: [...rest, ...wanted.map((one, i) => ({ id: wantedId(i), ...one }))] };
}

/** Buffers for an open end, on the bed that its line has. */
export function buffersAt(topo: Topology, end: FreePort): Wanted {
  const { bed } = defAt(topo, end);
  const younger = bed === 'pc' || bed === 'slab' || bed === 'wide';
  const def = getDef(end.joint === 'k' ? (younger ? 'KE62A-PC' : 'KE62A') : bed === 'wide' ? 'E40-WP' : younger ? 'E70-PC' : 'E70');
  return { def: def.id, pose: snapPose(def, 0, end.pose) };
}
