import type { OwnWords } from '../../core/own/model';
import { CHINA } from './china';
import { CHINESE_DRIVES } from './china/drives';
import { canCouple } from './coupled';
import type { Drive } from './drives';
import { EUROPEAN_DRIVES } from './europe/drives';
import { JAPAN } from './japan';
import { JAPANESE_DRIVES } from './japan/drives';
import { COUNTRIES, type Country, type Livery, type Run, type TrainType, type Unit } from './kinds';
import { ownType } from './own';
import { WEST } from './west';
import { WESTERN_DRIVES } from './west/drives';

export * from './coupled';
export type * from './drives';
export * from './goods';
export * from './kinds';
export * from './latin';
export { ownModel, roleOf } from './own';
export * from './light';
export * from './worded';

/** What there is to run, country by country. */
const RAILWAYS: Record<Country, readonly TrainType[]> = { 日本: JAPAN, 中国: CHINA, ...WEST };
export const TRAINS: TrainType[] = COUNTRIES.flatMap((country) => RAILWAYS[country]);

const BY_ID = new Map(TRAINS.map((t) => [t.id, t]));
const HOMES = new Map(COUNTRIES.flatMap((country) => RAILWAYS[country].map(({ id }) => [id, country] as const)));

/** The country that a type runs in. */
export const countryOf = ({ id, like }: TrainType): Country => HOMES.get(like ?? id)!;
// these were types of their own once: the coaches that the IV h comes with now, and the engine that is one of its liveries
for (const former of ['rheingold', 'ivh-1002']) BY_ID.set(former, BY_ID.get('ivh')!);

/** What a new table starts with, and what stands in for a type that no longer exists. */
const FIRST = BY_ID.get('103')!;

/** Those that somebody has brought along, by their ids. */
const brought = new Map<string, TrainType>();
export const broughtTrains = (): TrainType[] => [...brought.values()];
export const bringTrain = (words: OwnWords): void => void brought.set(words.id, ownType(words, BY_ID.get(words.train!.like) ?? FIRST));
export const dropTrain = (id: string): void => void brought.delete(id);

/** The type with this id, or the usual one if there is none. */
export const trainType = (id: string): TrainType => BY_ID.get(id) ?? brought.get(id) ?? FIRST;

/** The coach of a train in which one can sit: the one that is asked for if that has any seats, or else the best of them. It is -1 if there is none. */
export function coachIn({ saloons = [] }: TrainType, units: readonly Unit[], wanted = -1): number {
  if (saloons.includes(units[wanted]?.model)) return wanted;
  for (const kind of saloons) {
    const found = units.findIndex(({ model }) => model === kind);
    if (found >= 0) return found;
  }
  return -1;
}

export const liveryOf = (type: TrainType, id: string): Livery =>
  type.liveries.find((l) => l.id === id) ?? type.liveries[0];

/** How many vehicles a train of a type may have in certain colours, by itself or coupled to another, and how many the real ones had. */
export function lengthsOf(type: TrainType, liveryId: string, coupled = false): { min: number; max: number; usual: number; step: number; runs: readonly Run[] } {
  const { min, usual, step = 1, runs: all = [] } = type.cars;
  const { most = type.cars.max, runs = all } = liveryOf(type, liveryId);
  const max = Math.min(most, (coupled && type.couples?.most) || type.cars.max);
  return { min, max, usual: Math.min(usual, max), step, runs: runs.filter(({ cars }) => cars <= max) };
}

/** The types that ran coupled to one in certain colours. */
export const partnersOf = (type: TrainType, liveryId: string): TrainType[] =>
  (type.couples?.with ?? []).map((one) => trainType(one.type)).filter((other) => other.liveries.some((l) => canCouple(type, liveryId, other, l.id)));

const DRIVES: Record<string, Drive> = { ...JAPANESE_DRIVES, ...CHINESE_DRIVES, ...WESTERN_DRIVES, ...EUROPEAN_DRIVES };

/** What makes a type go, and what it warns with. */
export const driveOf = ({ id, like }: TrainType): Drive => DRIVES[like ?? id];
