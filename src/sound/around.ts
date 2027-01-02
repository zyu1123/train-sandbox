import type { Air, Hour, Season, Weather } from '../core/air';
import type { LoopName, SoundName } from './recipes';

/** What there is to hear on the table besides the trains: from what it comes, and when. */

/** How much there is of something in a season, at an hour and in a weather. Where nothing is said it is all of it, as on a fine day in summer. */
interface When {
  season?: Partial<Record<Season, number>>;
  hour?: Partial<Record<Hour, number>>;
  weather?: Partial<Record<Weather, number>>;
}

/** What is heard now and then: how many times a minute, if there is plenty of what it comes from near by, and how loud. */
export interface Call {
  /** What it comes from: whole sorts of things, or single kinds. */
  from: readonly string[];
  name: SoundName;
  often: number;
  loud: number;
  /** How high above the ground. */
  up: number;
  when?: When;
}

/** What goes on all the time. */
export interface Ground {
  from: readonly string[];
  name: LoopName;
  /** So much of what it comes from is as much as counts. */
  plenty: number;
  loud: number;
  bright: number;
  when?: When;
}

const TREES = ['tree', 'conifer', 'hill'];
const HOUSES = ['house', 'shop', 'tower', 'hall'];
const ROADS = ['road'];

const [NEVER, BY_DAY] = [0, { night: 0 }];
const BIRDS: When = { season: { spring: 1.3, winter: 0.6 }, hour: { dawn: 1.7, dusk: 0.6, night: NEVER }, weather: { rain: 0.15, snow: 0.3, fog: 0.6 } };
/** Those that only sing for as long as they nest. */
const SINGERS: When = { ...BIRDS, season: { spring: 1.5, autumn: NEVER, winter: NEVER } };
const PEOPLE: When = { hour: { dawn: 0.6, night: 0.3 }, weather: { rain: 0.6, snow: 0.6 } };
const NOT_IN_RAIN = { rain: NEVER, snow: NEVER };

export const CALLS: readonly Call[] = [
  { from: ['tree', 'house', 'shrub'], name: 'sparrow', often: 9, loud: 0.16, up: 24, when: BIRDS },
  { from: TREES, name: 'tit', often: 2.6, loud: 0.13, up: 30, when: BIRDS },
  { from: TREES, name: 'warbler', often: 1.1, loud: 0.15, up: 26, when: SINGERS },
  { from: TREES, name: 'dove', often: 1, loud: 0.17, up: 30, when: BIRDS },
  { from: ['field'], name: 'skylark', often: 2.4, loud: 0.09, up: 120, when: { ...SINGERS, weather: { ...NOT_IN_RAIN, cloudy: 0.7, fog: NEVER } } },
  { from: ['field', 'pond', 'reeds'], name: 'croak', often: 5, loud: 0.12, up: 0, when: { season: { autumn: NEVER, winter: NEVER }, hour: { dusk: 1.8, night: 2.4 }, weather: { rain: NEVER, snow: NEVER } } },
  { from: TREES, name: 'cicada', often: 5, loud: 0.11, up: 26, when: { season: { spring: NEVER, autumn: NEVER, winter: NEVER }, hour: { dawn: 0.5, day: NEVER, night: NEVER }, weather: NOT_IN_RAIN } },
  { from: ['tree', 'house', 'shrub', 'field'], name: 'bellCricket', often: 9, loud: 0.09, up: 2, when: { season: { spring: NEVER, summer: NEVER, winter: NEVER }, hour: { dawn: 0.4, day: NEVER, dusk: 0.7 }, weather: { rain: 0.15, snow: NEVER } } },
  { from: TREES, name: 'owl', often: 1.8, loud: 0.13, up: 34, when: { hour: { dawn: 0.3, day: NEVER, dusk: 0.3 }, weather: { rain: 0.2, snow: 0.4 } } },
  { from: ROADS, name: 'car', often: 6, loud: 0.2, up: 4, when: { hour: { dawn: 0.6, night: 0.4 }, weather: { rain: NEVER, snow: 0.5 } } },
  { from: ROADS, name: 'wetCar', often: 5, loud: 0.21, up: 4, when: { hour: { dawn: 0.6, night: 0.4 }, weather: { fair: NEVER, cloudy: NEVER, snow: NEVER, fog: NEVER } } },
  { from: ROADS, name: 'bicycle', often: 0.9, loud: 0.07, up: 6, when: { ...PEOPLE, weather: NOT_IN_RAIN } },
  // whoever lives there wants to sleep
  { from: ['road-cross', 'road-tee', 'road-walk'], name: 'crossing', often: 1.5, loud: 0.06, up: 20, when: { hour: BY_DAY } },
  { from: ['station'], name: 'gate', often: 3.2, loud: 0.12, up: 14, when: PEOPLE },
];

export const GROUNDS: readonly Ground[] = [
  { from: TREES, name: 'leaves', plenty: 9, loud: 0.034, bright: 7000, when: { season: { spring: 0.8, winter: 0.25 }, weather: { cloudy: 1.2, rain: 1.2, snow: 0.7, fog: 0.4 } } },
  { from: ['field'], name: 'crickets', plenty: 1.6, loud: 0.009, bright: 9000, when: { season: { spring: NEVER, autumn: 1.6, winter: NEVER }, hour: { dusk: 1.8, night: 2.2 }, weather: { rain: 0.15, snow: NEVER } } },
  { from: [...HOUSES, ...ROADS], name: 'town', plenty: 5, loud: 0.04, bright: 1800, when: { hour: { dawn: 0.7, night: 0.45 }, weather: { rain: 0.8, snow: 0.6, fog: 0.7 } } },
];

/** What comes from the sky is the same wherever somebody listens. */
export const SKY: readonly Omit<Ground, 'from' | 'plenty'>[] = [
  { name: 'rain', loud: 0.045, bright: 9000, when: { weather: { fair: NEVER, cloudy: NEVER, snow: NEVER, fog: NEVER } } },
  { name: 'wind', loud: 0.03, bright: 2400, when: { season: { spring: 0.7, summer: 0.6 }, weather: { fair: NEVER, cloudy: 0.4, rain: 0.7, fog: NEVER } } },
];
export const FAR_OFF: readonly Omit<Call, 'from' | 'up'>[] = [
  { name: 'thunder', often: 0.8, loud: 0.3, when: { season: { spring: 0.3, autumn: 0.2, winter: NEVER }, weather: { fair: NEVER, cloudy: NEVER, snow: NEVER, fog: NEVER } } },
];

export const share = ({ season, hour, weather }: Air, when: When = {}): number => (when.season?.[season] ?? 1) * (when.hour?.[hour] ?? 1) * (when.weather?.[weather] ?? 1);

/** Hz above which nothing is heard any more: snow swallows a great deal. */
export const muffled = ({ season, weather }: Air): number => (weather === 'snow' || season === 'winter' ? 7000 : 18000);
