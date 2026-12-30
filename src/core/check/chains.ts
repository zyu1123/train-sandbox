import { type Layout, type PlacedPiece, portPose, snapPose } from '../layout';
import { whyNot } from '../laying';
import { DEG, type Pose, normAngle, pose } from '../math';
import { ADAPTER, PIECES, type PieceDef, type System, climbing, isStreet } from '../pieces';

/** Parts laid one after the other to lead from one open end to another: which there are, and where they lead. */

/** A piece to be laid, which has no name yet. */
export type Wanted = Omit<PlacedPiece, 'id'>;
/** What it is called as long as it is only wanted: by its place among those that are laid together. */
export const wantedId = (n: number): string => `mend-${n}`;

/** A part joined by its end `via`, and the end that leads on from there. */
export interface Link {
  def: PieceDef;
  via: number;
  out: number;
}

/** Up to three of them one after the other, and where they lead whoever comes along the x axis to the origin. */
export interface Chain {
  links: readonly Link[];
  end: Pose;
  length: number;
  /** On which side of the line the other track of these parts lies, if they have two. */
  beside: number;
}

/** On which side of whoever leaves a piece by this end its other track lies: 1 is to the left, and 0 if it has none. */
const besideOf = ({ kind }: PieceDef, port: number): number => (kind !== 'double' ? 0 : port === 0 || port === 3 ? 1 : -1);

export function chainOf(links: readonly Link[]): Chain {
  let end = pose();
  let length = 0;
  for (const { def, via, out } of links) {
    end = portPose({ id: '', def: def.id, pose: snapPose(def, via, end) }, out);
    length += def.paths[out >> 1].len;
  }
  return { links, end, length, beside: -besideOf(links[0].def, links[0].via) };
}

/** Lay a chain from an open end, all of it on one slope if it is to come out so much higher. */
export function lay({ links, length }: Chain, from: Pose, gain: number): Wanted[] {
  let at = from;
  return links.map(({ def, via, out }) => {
    const laid = gain ? climbing(def, via, (gain * def.paths[out >> 1].len) / length) : def;
    const piece = { def: laid.id, pose: snapPose(laid, via, at) };
    at = portPose({ id: '', ...piece }, out);
    return piece;
  });
}

/** Can all of these be laid? */
export function goIn(wanted: readonly Wanted[], layout: Layout): boolean {
  const pieces = [...layout.pieces];
  return wanted.every((one, i) => {
    const piece = { id: wantedId(i), ...one };
    const fits = !whyNot(piece, { ...layout, pieces });
    pieces.push(piece);
    return fits;
  });
}

// ---------------------------------------------------------------------------
// The chains of what lies in the box

/** Parts of one sort go together: they are of the same system, and have the same bed, the same deck under them if any, and as many tracks. */
type Sort = string;
const sortOf = (system: System, double: boolean, bed: PieceDef['bed'], raised: boolean): Sort => [system, double ? 2 : 1, bed ?? 'wood', raised ? 'viaduct' : 'ground'].join();
const ownSort = ({ system, kind, bed, frame }: PieceDef): Sort => sortOf(system, kind === 'double', bed, frame === 'viaduct');

const sameWay = (a: Pose, b: Pose): boolean => Math.hypot(a.x - b.x, a.y - b.y) < 0.01 && Math.abs(normAngle(a.h - b.h)) < 1e-4;

/** Is it plain track, of a length that is what it is? */
const isPlain = (def: PieceDef): boolean =>
  ['straight', 'curve', 'double'].includes(def.kind) && (!def.frame || def.frame === 'viaduct') && !def.pit && !def.stretch && def !== ADAPTER;

/** Every way to put a plain part of one sort to the end of a line. */
function linksOf(sort: Sort): Link[] {
  return PIECES.filter((def) => isPlain(def) && ownSort(def) === sort).flatMap((def) => {
    const ways = def.paths.flatMap(({ a, b }): Link[] => [{ def, via: a, out: b }, { def, via: b, out: a }]).map((link) => chainOf([link]));
    // a straight is the same from either end
    return ways.filter((way, i) => !ways.slice(0, i).some((other) => other.beside === way.beside && sameWay(other.end, way.end))).map(({ links: [link] }) => link);
  });
}

const known = new Map<Sort, ReadonlyMap<number, readonly Chain[]>>();

/** All the chains of one sort, by how many degrees they turn: any two parts, and three if they are straight. Those of the fewest parts come first. */
export function chainsOf(sort: Sort): ReadonlyMap<number, readonly Chain[]> {
  let found = known.get(sort);
  if (!found) {
    const links = linksOf(sort);
    const straights = links.filter(({ def }) => !def.radius);
    const fits = (a: Link, b: Link): boolean => besideOf(a.def, a.via) === besideOf(b.def, b.via);
    const all = [
      ...links.map((a) => [a]),
      ...links.flatMap((a) => links.filter((b) => fits(a, b)).map((b) => [a, b])),
      ...straights.flatMap((a, i) => straights.slice(i).flatMap((b, j) => straights.slice(i + j).filter((c) => fits(a, b) && fits(b, c)).map((c) => [a, b, c]))),
    ];
    const byTurn = new Map<number, Chain[]>();
    for (const chain of all.map(chainOf)) {
      const turn = Math.round(chain.end.h / DEG);
      byTurn.set(turn, [...(byTurn.get(turn) ?? []), chain]);
    }
    known.set(sort, (found = byTurn));
  }
  return found;
}

/** The sorts of a system to try between two pieces: track for two if one of them has it, then what they are themselves, and in the end what goes with everything. */
export function sortsFor(system: System, a: PieceDef, b: PieceDef): Sort[] {
  const both = [a, b];
  return [...new Set([
    ...both.filter((def) => def.kind === 'double' && def.system === system).map(ownSort),
    ...both.map(({ bed, frame }) => sortOf(system, false, bed, frame === 'viaduct')),
    ...(both.some(({ bed }) => isStreet(bed)) ? [sortOf(system, false, 'paved', false)] : []),
    sortOf(system, false, undefined, false),
  ])];
}

/** The plain straights of a system on such a bed, the longest first. */
export const straightsOf = (system: System, bed: PieceDef['bed']): PieceDef[] =>
  PIECES.filter((def) => isPlain(def) && def.kind === 'straight' && !def.frame && def.system === system && def.bed === bed).sort((a, b) => b.length! - a.length!);
