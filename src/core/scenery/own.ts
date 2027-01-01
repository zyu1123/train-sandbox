import type { SceneryDef } from './catalogue';

/** What players have brought along to stand on the table: how much room each of it takes, and what stands in for one that is not there. */

/** What the names of all of them begin with, and those of the trains that players have brought along. */
export const OWN = 'own-';
export const isOwn = (id: string): boolean => id.startsWith(OWN);
/** One that somebody is still at work on. */
export const DRAFT = `${OWN}draft`;

const brought = new Map<string, SceneryDef>();

/** Whatever is no wider than this stands on roads and platforms as well, like anything small. */
const SMALL = 26;

/** The room that something takes that is so wide, so deep and so high. A `free` one is in nobody's way. */
export function ownDef(id: string, [w, d, h]: readonly [number, number, number], free = false): SceneryDef {
  const isSmall = Math.max(w, d) <= SMALL && h <= 2 * SMALL;
  return {
    id,
    sort: isSmall ? 'post' : h > 110 ? 'tower' : 'house',
    footprint: { shape: 'rect', w, d },
    height: h,
    ...((isSmall || free) && { on: ['platform', 'road', 'field', ...(free ? (['water'] as const) : [])] }),
    ...(free && { free: true as const }),
  };
}

/** A plot that has been staked out for something that nobody has here. */
const missing = (id: string): SceneryDef => ({ id, sort: 'hall', footprint: { shape: 'rect', w: 30, d: 30 }, height: 6, free: true, on: ['platform', 'road', 'field', 'water'] });

export const setOwnDef = (def: SceneryDef): void => void brought.set(def.id, def);
export const dropOwnDef = (id: string): void => void brought.delete(id);
/** The one with this name. It keeps its place on the table even if it is not there. */
export const ownDefOf = (id: string): SceneryDef => brought.get(id) ?? missing(id);
export const isThere = (id: string): boolean => brought.has(id);
