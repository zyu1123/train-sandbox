import { aloftFor } from './aloft';
import { type Held, ghostFor, propFor } from './cursor';
import type { State } from './state';

/** Whatever is in hand as it would lie if it were put down now, as store fields: a piece out of the box, or what has been picked up off the table. */
export const ghosts = (s: Held): Pick<State, 'ghost' | 'prop' | 'aloft'> => ({ ghost: ghostFor(s), prop: propFor(s), aloft: aloftFor(s) });
