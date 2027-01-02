import type { Country, TrainType } from '../kinds';
import { BADEN } from '../europe';
import { AMERICA } from './america';
import { BRITAIN } from './britain';
import { FRANCE } from './france';
import { GERMANY } from './germany';
import { SWITZERLAND } from './switzerland';

const byAge = (trains: readonly TrainType[]): TrainType[] => [...trains].sort((a, b) => a.since - b.since);

/** The trains of Europe and America, country by country, and the oldest of each first. */
export const WEST = {
  法国: byAge(FRANCE),
  德国: byAge([...BADEN, ...GERMANY]),
  英国: byAge(BRITAIN),
  瑞士: byAge(SWITZERLAND),
  美国: byAge(AMERICA),
} satisfies Partial<Record<Country, TrainType[]>>;
