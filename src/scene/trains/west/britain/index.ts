import type { Lit } from '../../../../data/trains/kinds';
import { type Stock, fumes, pulling } from '../../stock';
import { coaches } from '../kit/coaches';
import { A3 } from './a3';
import { A4 } from './a4';
import { coronation } from './coronation';
import { dynamometer } from './dynamometer';
import { powerCar } from './hst';
import { COACH_BOGIE, POWER_BOGIES } from './hst-bogies';
import { mark3 } from './mark3';
import { TRUCK_GRESLEY, teak } from './teak';

const TEAK = coaches(Object.fromEntries(['open', 'brake', 'buffet'].map((kind) => [kind, (lit: Lit) => teak(kind, lit)])));

/** Behind the A4: the car that measures it, and bodies in pairs. The second one of a pair has its rear end next to the first, on whose bogie it rests. */
const BODIES: Record<string, string> = { brake: 'brake', kitchen: 'kitchen', open: 'open', next: 'open', rear: 'brake' };
const RECORD = coaches({ dynamometer, ...Object.fromEntries(Object.entries(BODIES).map(([kind, look]) => [kind, (lit: Lit) => coronation(look, lit)])) });
const isSecond = (kind: string): boolean => ['kitchen', 'next', 'rear'].includes(kind);

export const BRITISH: Record<string, Stock> = {
  a3: { ...pulling(A3, TEAK.load, () => TRUCK_GRESLEY), alike: TEAK.alike },
  a4: {
    ...pulling(A4, RECORD.load, () => TRUCK_GRESLEY),
    trucks: (kind, livery) => (kind === 'engine' || kind === 'tender' ? A4.trucks(kind, livery) : [isSecond(kind) ? null : TRUCK_GRESLEY, TRUCK_GRESLEY]),
    alike: { ...Object.fromEntries(Object.entries(RECORD.alike).map(([lit, kind]) => [lit, BODIES[kind] ?? kind])), next: 'open', rear: 'brake' },
  },
  hst: {
    body: (kind, livery) => (kind === 'cab' ? powerCar(livery) : mark3(kind, livery)).body(),
    trucks: (kind) => (kind === 'cab' ? POWER_BOGIES : [COACH_BOGIE, COACH_BOGIE]),
    stacks: fumes((kind) => (kind === 'cab' ? [[20.6, 26, 0]] : [])),
  },
};
