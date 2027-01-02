import { GROUPS, OPEN, type TrainType, isEngine } from '../kinds';
import { CLASSIC } from './classic';
import { CHINA_DIESEL } from './diesel';
import { FUXING } from './fuxing';
import { HARMONY } from './harmony';
import { METRO } from './metro';
import { MODERN } from './modern';
import { SIFANG } from './sifang';
import { CHINA_STEAM } from './steam';

const SHELVES = GROUPS.中国!;

/** A train that one can get on: its coaches, those between the ends first, and the ends also with their fronts open. */
const withSeats = (type: TrainType): TrainType => {
  const models = new Set<string>();
  for (let count = type.cars.min; count <= type.cars.max; count++) for (const { model } of type.units(count)) if (!isEngine(model)) models.add(model);
  const isEnd = (model: string): boolean => /^(cab|tail)/.test(model);
  const ends = [...models].filter(isEnd);
  return { ...type, saloons: [...[...models].filter((model) => !isEnd(model)), ...ends, ...ends.map((model) => model + OPEN)] };
};

/** The trains of China, whose railways have the standard gauge: all of them are at 1:160. Group after group, and the oldest of each first. */
export const CHINA: TrainType[] = [...[...SIFANG, ...HARMONY, ...FUXING].map(withSeats), ...MODERN, ...CLASSIC, ...CHINA_DIESEL, ...CHINA_STEAM, ...METRO].sort(
  (a, b) => SHELVES.indexOf(a.family) - SHELVES.indexOf(b.family) || a.since - b.since,
);
