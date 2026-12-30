import { CHINA } from './china';
import { CHINESE_DRIVES } from './china/drives';
import { canCouple } from './coupled';
import type { Drive } from './drives';
import { JAPAN } from './japan';
import { JAPANESE_DRIVES } from './japan/drives';
import type { Livery, Run, TrainType } from './kinds';

export * from './coupled';
export type * from './drives';
export * from './goods';
export * from './kinds';

/** What there is to run. */
export const TRAINS: TrainType[] = [...JAPAN, ...CHINA];

const BY_ID = new Map(TRAINS.map((t) => [t.id, t]));

/** What a new table starts with, and what stands in for a type that no longer exists. */
const FIRST = BY_ID.get('103')!;

/** The type with this id, or the usual one if there is none. */
export const trainType = (id: string): TrainType => BY_ID.get(id) ?? FIRST;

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

const DRIVES: Record<string, Drive> = { ...JAPANESE_DRIVES, ...CHINESE_DRIVES };

/** What makes a type go, and what it warns with. */
export const driveOf = (type: TrainType): Drive => DRIVES[type.id];
