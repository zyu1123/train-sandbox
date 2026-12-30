import { type PlacedPiece, type Topology, portKey } from '../layout';
import { NO_PORT } from '../path';
import { type PieceDef, getDef } from '../pieces';

/**
 * Which lines are joined to one another. On a real model railway that is as far
 * as the current of one feeder reaches, and one rail of a line must never meet
 * the other: where a line leads back into itself the wrong way round, it does.
 */

/** A piece, or one of two lines through it that have nothing to do with each other, as on a crossing. */
export interface Strand {
  piece: PlacedPiece;
  /** Its ways, by their numbers in the piece. */
  paths: readonly number[];
  joints: Joint[];
}

/** Where a strand is joined to the next one. */
interface Joint {
  /** The same from either side. */
  id: string;
  to: Strand;
  /** The ways of the one run into those of the other head on, so that the left rail of either is the right one of the other. */
  turned: boolean;
}

/** The ways through a piece that share an end with one another, and all of their ends. */
interface Group {
  paths: number[];
  ports: number[];
}

const groups = new Map<string, readonly Group[]>();

function groupsOf({ id, paths, places, ports: ends }: PieceDef): readonly Group[] {
  let found = groups.get(id);
  if (!found) {
    let sorted: Group[] = [];
    // the current comes to all that lies round a turntable by way of its bridge
    if (places) sorted = [{ paths: [...paths.keys()], ports: [...ends.keys()] }];
    else paths.forEach(({ a, b }, path) => {
      const ports = b === NO_PORT ? [a] : [a, b];
      const met = sorted.filter((group) => group.ports.some((port) => ports.includes(port)));
      const joined = { paths: [...met.flatMap((group) => group.paths), path], ports: [...new Set([...met.flatMap((group) => group.ports), ...ports])] };
      sorted = [...sorted.filter((group) => !met.includes(group)), joined];
    });
    groups.set(id, (found = sorted));
  }
  return found;
}

/** Do the ways of a piece begin at this end, rather than run up to it? At no end do some of them do the one and some the other. */
const begins = ({ paths }: PieceDef, port: number): boolean => paths.some(({ a }) => a === port);

const circuits = new WeakMap<Topology, readonly (readonly Strand[])[]>();

/** All the lines, those that are joined to one another together. */
export function circuitsOf(topo: Topology): readonly (readonly Strand[])[] {
  let found = circuits.get(topo);
  if (found) return found;
  const at = new Map<string, Strand>();
  for (const piece of topo.pieces.values()) {
    for (const { paths, ports } of groupsOf(getDef(piece.def))) {
      const strand: Strand = { piece, paths, joints: [] };
      for (const port of ports) at.set(portKey(piece.id, port), strand);
    }
  }
  for (const [key, to] of topo.joints) {
    const other = portKey(to.piece, to.port);
    const { piece: here, port } = topo.joints.get(other)!;
    const turned = begins(getDef(topo.pieces.get(here)!.def), port) === begins(getDef(topo.pieces.get(to.piece)!.def), to.port);
    at.get(key)!.joints.push({ id: [key, other].sort().join(), to: at.get(other)!, turned });
  }

  const all: Strand[][] = [];
  const seen = new Set<Strand>();
  for (const first of at.values()) {
    if (seen.has(first)) continue;
    seen.add(first);
    const circuit = [first];
    for (const strand of circuit) {
      for (const { to } of strand.joints) {
        if (seen.has(to)) continue;
        seen.add(to);
        circuit.push(to);
      }
    }
    all.push(circuit);
  }
  circuits.set(topo, (found = all));
  return found;
}

/** The lines that a way through a piece belongs to. */
export const circuitWith = (topo: Topology, piece: string, path: number): readonly Strand[] =>
  circuitsOf(topo).find((circuit) => circuit.some((strand) => strand.piece.id === piece && strand.paths.includes(path))) ?? [];

/** How long a line is, or all of these together. Of the ways through a set of points only the first counts. */
export const lengthOf = (strands: readonly Strand[]): number => strands.reduce((sum, { piece, paths }) => sum + getDef(piece.def).paths[paths[0]].len, 0);

/** The line from one set of points to the next, without the points themselves. */
interface Run {
  ends: [Strand, Strand];
  line: Strand[];
  turned: boolean;
}

const hasPoints = ({ paths }: Strand): boolean => paths.length > 1;
/** One that leads by way of a turntable is only joined to the rest of it one end at a time. */
const isTable = ({ piece }: Strand): boolean => !!getDef(piece.def).places;

/** The lines between the points of a circuit. Those that end somewhere else, or at a turntable, do not matter here, nor does a ring without any points. */
function runsOf(circuit: readonly Strand[]): Run[] {
  const gone = new Set<string>();
  return circuit.filter((strand) => hasPoints(strand) && !isTable(strand)).flatMap((from) =>
    from.joints.flatMap((first): Run[] => {
      if (gone.has(first.id)) return [];
      const line: Strand[] = [];
      let [joint, turned] = [first, first.turned];
      gone.add(joint.id);
      while (!hasPoints(joint.to)) {
        line.push(joint.to);
        const next = joint.to.joints.find(({ id }) => id !== joint.id);
        if (!next) return [];
        joint = next;
        gone.add(joint.id);
        turned = turned !== joint.turned;
      }
      if (isTable(joint.to)) return [];
      return [{ ends: [from, joint.to], line, turned }];
    }),
  );
}

/** How many of the runs, taken one after the other, make the two rails meet. None if they can be told apart everywhere. */
function clashes(runs: readonly Run[]): number {
  /** For a set of points another one that it is joined to, and whether it is turned round against that. */
  const above = new Map<Strand, { to: Strand; turned: boolean }>();
  const top = (strand: Strand): { at: Strand; turned: boolean } => {
    let [at, turned] = [strand, false];
    for (let up = above.get(at); up; up = above.get(at)) [at, turned] = [up.to, turned !== up.turned];
    return { at, turned };
  };
  return runs.filter(({ ends, turned }) => {
    const [a, b] = ends.map(top);
    const against = (a.turned !== b.turned) !== turned;
    if (a.at !== b.at) above.set(a.at, { to: b.at, turned: against });
    return a.at === b.at && against;
  }).length;
}

/** A stretch of line by which trains turn round: they come back the way that they went. */
export interface Turn {
  pieces: string[];
  length: number;
}

/**
 * The stretches that have to be cut off at both ends, so that nowhere one rail
 * of a line meets the other. Of those by which the most is gained it is the
 * longest: a whole train has to be on it while the current is turned round.
 */
export function turnsOf(topo: Topology): Turn[] {
  return circuitsOf(topo).flatMap((circuit) => {
    const turns: Turn[] = [];
    let runs = runsOf(circuit);
    while (clashes(runs)) {
      const cuts = runs.map((run) => ({ run, left: clashes(runs.filter((other) => other !== run)), length: lengthOf(run.line) }));
      const [{ run, length }] = cuts.sort((a, b) => a.left - b.left || b.length - a.length);
      runs = runs.filter((other) => other !== run);
      const pieces = (run.line.length ? run.line : run.ends).map(({ piece }) => piece.id);
      turns.push({ pieces: [...new Set(pieces)], length });
    }
    return turns;
  });
}
