import { tableSeen, useStore } from '../../app/store';
import { type Ground, groundOf } from '../../core/terrain/ground';

/** The ground of the table on the screen. It is another one whenever anything about it has changed. */
export const useGround = (): Ground => useStore((s) => groundOf(tableSeen(s).layout));

/** How high it is at a spot, for whoever only wants to know that. Nothing if all of it is level. */
export const groundAt = (ground: Ground): ((x: number, y: number) => number) | undefined => (ground.isLevel ? undefined : (x, y) => ground.at(x, y));
