import type { System } from '../../core/pieces';
import { SHELVES } from '../scenery';
import type { Lying } from './shelves';

export type Tab = 'track' | 'scenery' | 'ground';

/** What the box was opened at when it was last put away: that is where it opens again. `colours` has the colour last taken of every bridge that comes in more than one, and `scenery` is a shelf by its number. */
export const kept: { tab: Tab; system: System; shelf: string; bed: Lying; colours: Record<string, string>; scenery: number } = { tab: 'track', system: 't', shelf: 'usual', bed: 'wood', colours: {}, scenery: 0 };

/** The last shelf of the scenery has on it what players have brought along themselves. */
export const OWN_THINGS = SHELVES.length;

/** Have the box open there the next time. */
export const openAtOwn = (): void => void Object.assign(kept, { tab: 'scenery', scenery: OWN_THINGS });
