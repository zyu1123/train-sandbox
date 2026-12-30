import type { PlacedPiece } from './layout';
import { clamp } from './math';
import { LEVEL, PIECES, type PieceDef, boxForm, getDef } from './pieces';
import type { Pier } from './piers';

/** What a layout is made of: how many there are of each part of the track, and how long all of its lines are. */

/** The parts that a piece takes, as they come out of the box. On a slope lies the same track as on the level, and one that is drawn out is the same as before. */
export function partsOf(def: PieceDef): readonly string[] {
  const { id, takes } = boxForm(def);
  return takes ?? [id];
}

/** A part, how many it takes of it, and the pieces on the table that these are or lie in. */
export interface Used {
  part: string;
  count: number;
  pieces: string[];
}

const PLACE = new Map(PIECES.map(({ id }, i) => [id, i]));
/** What is made to measure does not lie in the box, and comes after all that does. */
const placeOf = (part: string): number => PLACE.get(part) ?? PIECES.length;

/** Every part of the track that is used, in the order that they lie in the box, and behind them those made to measure. */
export function partsUsed(pieces: Iterable<PlacedPiece>): Used[] {
  const used = new Map<string, Used>();
  for (const { id, def } of pieces) {
    for (const part of partsOf(getDef(def))) {
      const found = used.get(part) ?? { part, count: 0, pieces: [] };
      used.set(part, found);
      found.count++;
      if (found.pieces.at(-1) !== id) found.pieces.push(id);
    }
  }
  return [...used.values()].sort((a, b) => placeOf(a.part) - placeOf(b.part) || a.part.localeCompare(b.part, 'en', { numeric: true }));
}

/** How long all the lines are together, in millimetres. Of the ways through a set of points only the first counts, and so it is with a turntable. */
export function trackLength(pieces: Iterable<PlacedPiece>): number {
  let length = 0;
  for (const { def } of pieces) {
    const { paths, states, places } = getDef(def);
    for (const path of states ? states[0].map((i) => paths[i]) : places ? [paths[0]] : paths) length += path.len;
  }
  return length;
}

/** The piers that one can buy grow by so many millimetres from one to the next. */
const PIER_STEP = 5;
/** So many steps make a viaduct. */
export const TOP_STEP = LEVEL / PIER_STEP;

/** Which of them comes nearest to a pier on the table, counted from the lowest, which is 1. */
export const stepOf = ({ z }: Pick<Pier, 'z'>): number => clamp(Math.round(z / PIER_STEP), 1, TOP_STEP);
