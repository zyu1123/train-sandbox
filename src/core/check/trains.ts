import { type Topology, portKey } from '../layout';
import { tightest } from '../path';
import { getDef } from '../pieces';
import { type Block, blockOf, signalsAt, wayOver, waysFrom } from '../signals';
import { type Switches, type TrainState, type Turning, isSharp, tooTight, trackFor } from '../train';
import { circuitWith } from './circuits';

/** What the track holds against the trains that are on it. */

/** A train, as far as it matters for the track. */
export interface Runner {
  id: number;
  at: TrainState;
  /** Which way its controls are set. */
  direction: 1 | -1;
  /** The curves that it gets round. */
  turning: Turning;
}

/** Curves on the line of some trains that these do not get round, or that they get round only `slowly`. */
export interface Tight {
  trains: number[];
  slowly: boolean;
  /** The radius that they need, at all or to keep their pace. */
  least: number;
  /** The radii of these curves, from tight to wide. */
  radii: number[];
  pieces: string[];
}

/** The curves too tight for one of the trains, wherever its line leads. Trains that have the same trouble are taken together. */
export function tightFor(topo: Topology, runners: readonly Runner[]): Tight[] {
  const found = new Map<string, Tight>();
  for (const { id, at, turning } of runners) {
    const [{ piece, path }] = at.route;
    const own = trackFor(topo, turning);
    const curves = circuitWith(topo, piece, path).flatMap(({ piece: { id: on, def }, paths }) =>
      paths.flatMap((index) => {
        const way = getDef(def).paths[index];
        const slowly = !tooTight(own, way);
        return slowly && !isSharp(own, way) ? [] : [{ on, slowly, radius: Math.round(tightest(way)) }];
      }),
    );
    for (const slowly of [false, true]) {
      const those = curves.filter((curve) => curve.slowly === slowly);
      if (!those.length) continue;
      const least = slowly ? turning.easy : turning.least;
      const theirs = new Set(those.map(({ on }) => on));
      const pieces = [...topo.pieces.keys()].filter((on) => theirs.has(on));
      const key = `${slowly}:${least}:${pieces.join()}`;
      const same = found.get(key);
      if (same) same.trains.push(id);
      else found.set(key, { trains: [id], slowly, least, radii: [...new Set(those.map(({ radius }) => radius))].sort((a, b) => a - b), pieces });
    }
  }
  return [...found.values()].sort((a, b) => Number(a.slowly) - Number(b.slowly));
}

/** A ring with a train in every block of it, so that none of them may go on. */
export interface Jam {
  signals: string[];
  trains: number[];
  pieces: string[];
}

/** The signals that lead to each other in a ring, as the points lie. */
function ringsOf(topo: Topology, switches: Switches): Block[][] {
  const seen = new Set<string>();
  return signalsAt(topo).flatMap((first): Block[][] => {
    const line: Block[] = [];
    let id: string | null = first;
    while (id !== null && !seen.has(id)) {
      seen.add(id);
      const block: Block = blockOf(topo, switches, id);
      line.push(block);
      id = block.next;
    }
    const start = line.findIndex((block) => block.id === id);
    return start < 0 ? [] : [line.slice(start)];
  });
}

/**
 * The rings that have no block to spare. One with a single signal always has
 * room for another train behind it, and before a station a train finds itself
 * another track.
 */
export function jamsIn(topo: Topology, switches: Switches, runners: readonly Runner[]): Jam[] {
  return ringsOf(topo, switches).flatMap((ring) => {
    if (ring.length < 2 || ring.some(({ id, home }) => home && waysFrom(topo, switches, id).length > 1)) return [];
    const ways = new Map(ring.flatMap(({ track }) => track.map((here) => [here.key, wayOver(here)])));
    const trains = runners.filter(({ at, direction }) => {
      const { piece, path, dir } = direction > 0 ? at.route.at(-1)! : at.route[0];
      return ways.get(portKey(piece, path)) === dir * direction;
    });
    if (trains.length < ring.length) return [];
    const pieces = new Set(ring.flatMap(({ track }) => track.map(({ piece }) => piece.id)));
    return [{ signals: ring.map(({ id }) => id), trains: trains.map(({ id }) => id), pieces: [...pieces] }];
  });
}
