import { GROUPS, type TrainType } from '../kinds';
import { CLASSIC } from './classic';
import { CHINA_DIESEL } from './diesel';
import { FUXING } from './fuxing';
import { HARMONY } from './harmony';
import { METRO } from './metro';
import { MODERN } from './modern';
import { SIFANG } from './sifang';
import { CHINA_STEAM } from './steam';

const SHELVES = GROUPS.中国!;

/** The trains of China, whose railways have the standard gauge: all of them are at 1:160. Group after group, and the oldest of each first. */
export const CHINA: TrainType[] = [...SIFANG, ...HARMONY, ...FUXING, ...MODERN, ...CLASSIC, ...CHINA_DIESEL, ...CHINA_STEAM, ...METRO].sort(
  (a, b) => SHELVES.indexOf(a.family) - SHELVES.indexOf(b.family) || a.since - b.since,
);
