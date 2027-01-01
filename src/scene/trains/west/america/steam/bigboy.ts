import { driven } from '../../../rods';
import type { Stock } from '../../../stock';
import { boiler } from './bigboy-boiler';
import { LEADING, WORKS_AHEAD, engineFront } from './bigboy-front';
import { TRAILING, WORKS_BEHIND, engineRear } from './bigboy-rear';
import { TENDER_TRUCKS, tender } from './bigboy-tender';

/**
 * The “Big Boy”: two engines under one boiler. All three of them are vehicles
 * of their own here and lie one over the other, so that in a curve the engines
 * follow the track while the boiler swings out over them at both ends.
 */

const [AHEAD, BEHIND] = [driven(WORKS_AHEAD), driven(WORKS_BEHIND)];

/** Millimetres from one beat of the exhaust to the next. */
const BEAT = (Math.PI / 2) * WORKS_AHEAD.wheel;

export const BIG_BOY: Stock = {
  body: (kind, livery) => {
    if (kind === 'engine-front') return engineFront(livery);
    if (kind === 'engine-rear') return engineRear();
    return kind === 'engine' ? boiler(livery) : tender().body();
  },
  trucks: (kind) => ({ 'engine-front': [null, null, LEADING], engine: [null, null], 'engine-rear': [null, null, TRAILING] } as Record<string, ReturnType<Stock['trucks']>>)[kind] ?? TENDER_TRUCKS,
  gear: (kind, body) => {
    if (kind === 'engine-front') return AHEAD.gear?.('engine', body);
    if (kind === 'engine-rear') return BEHIND.gear?.('engine', body);
    // the boiler moves with them, as stiffly as they do
    return kind === 'engine' ? () => {} : undefined;
  },
  axles: (kind) => (kind === 'engine-front' ? WORKS_AHEAD.axles : kind === 'engine-rear' ? WORKS_BEHIND.axles : []),
  stacks: (kind) => {
    const cocks = (x: number): ReturnType<NonNullable<Stock['stacks']>> => [1, -1].map((side) => ({ kind: 'cocks', at: [x, 2, side * 8.4] }));
    if (kind === 'engine') return [55.75, 61.85].map((x) => ({ kind: 'steam', at: [x, 30.9, 0], beat: BEAT }));
    if (kind === 'engine-front') return cocks(WORKS_AHEAD.cylinder[1]);
    return kind === 'engine-rear' ? cocks(WORKS_BEHIND.cylinder[1]) : [];
  },
};
