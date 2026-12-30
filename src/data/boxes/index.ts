import type { System } from '../../core/pieces';
import * as kato from './kato';
import * as tomix from './tomix';

/** What there is in the boxes of either maker. Their numbers look different, so that one of them is never taken for one of the other's. */

/** A box of piers for slopes: which steps of 5 mm there are in it, how many of each, and how many as high as a viaduct besides. */
export interface PierBox {
  no: string;
  steps: readonly number[];
  each: number;
  tops?: number;
}

/** The piers for one track, or for two: those for slopes, and those that are all as high as a viaduct, which is so many steps. */
interface PierSort {
  slopes: readonly PierBox[];
  top: { no: string; step: number; each: number };
}
export interface Piers {
  one: PierSort;
  two: PierSort;
}

const HOLDS: Readonly<Record<string, number>> = { ...tomix.HOLDS, ...kato.HOLDS };
const MORE: Readonly<Record<string, number>> = { ...tomix.MORE, ...kato.MORE };

/** How many there are of a part in the box with this number. */
export const inBox = (no: string, part: string): number => MORE[part] ?? HOLDS[no];

/** The track that lies in the box beside what the box is named after. */
export const WITH_TRACK: Readonly<Record<string, Readonly<Record<string, number>>>> = { ...tomix.WITH_TRACK, ...kato.WITH_TRACK };

/** The bridges in whose boxes there are two piers for each of them. */
export const WITH_PIERS: ReadonlySet<string> = new Set([...tomix.WITH_PIERS, ...kato.WITH_PIERS]);

export const PIERS: Readonly<Record<System, Piers>> = { t: tomix.PIERS, k: kato.PIERS };

/** What the signals on the table are drawn after, by their kind. */
export const SIGNAL_BOXES: Readonly<Record<string, string>> = { signal: '5564', 'signal-home': '5562' };
