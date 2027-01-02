import { isEngine, isHauled, trainType } from '../../data/trains';
import type { Running } from '../fleet/running';

/** The vehicle of a train that somebody goes along with, by its place among those that the train was made of, and where on the table it was last. */
export interface Company {
  units: Running['units'];
  car: number;
  x: number;
  y: number;
}

/**
 * Who goes along with a train has its engine in view, at whichever end that
 * has been coupled to the others, or the first vehicle of one that has no
 * engine. They stay with the one that they were with `before`, whatever is
 * coupled to it or taken off.
 */
export function along({ spec, units, poses }: Pick<Running, 'spec' | 'units' | 'poses'>, before: Company | null): Company {
  const at = (car: number): Company => ({ units, car, x: poses[car].body.x, y: poses[car].body.y });
  if (before?.units === units) return at(before.car);
  // the coaches of some multiple units go by the same names as engines
  const engines = isHauled(trainType(spec.type)) ? units.flatMap(({ model }, i) => (isEngine(model) && model !== 'tender' ? [i] : [])) : [];
  if (!before || engines.length < 2) return at(engines[0] ?? 0);
  const away = ({ x, y }: Company): number => Math.hypot(x - before.x, y - before.y);
  return engines.map(at).reduce((one, other) => (away(other) < away(one) ? other : one));
}
