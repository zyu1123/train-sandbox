import type { Stock } from '../../stock';
import { cab } from './croc-cab';
import { coatOf } from './croc-coat';
import { CAB, DRIVEN, GUIDES, LEAD, REAR, fitRods } from './croc-rods';
import { snout } from './croc-snout';

/**
 * Swiss electric engine Ce 6/8 II of 1919, the Crocodile of the Gotthard line. It is three vehicles: a long low nose
 * with the motors and driven axles at either end, and between them the cab, which has no wheels of its own but rides
 * on the frames of both. So each of them finds its own way round a curve, as the real ones do.
 */
export const CROC: Stock = {
  body(kind, livery) {
    if (kind === CAB) return cab(livery).body();
    const body = snout(livery).body();
    fitRods(body, coatOf(livery.id));
    return body;
  },
  alike: { [REAR]: LEAD },
  trucks: (kind, liveryId) => (kind === CAB ? [null, null] : [null, null, GUIDES[liveryId]]),
  ...DRIVEN,
};
