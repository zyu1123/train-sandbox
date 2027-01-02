import { wagonOf } from './goods';
import { EXTRAS, type Extra, type TrainType, isEngine, streamlined } from './kinds';

/** Whether somebody drives in it. The trains without an engine have their cabs in the coaches. */
export const hasCab = (type: TrainType, model: string): boolean => !streamlined(type) && /^(engine|second|half)(?!.*-b$)/.test(model);

/** The engines whose cabs one can look into. Those of the steam engines and of the DD51 are not hollow: see scene/trains/driving.ts. */
export const OPEN_CABS = ['hxd3d', 'hxd1', 'ss1', 'ss8', 'ss9', 'df4b', 'df4bk', 'df11', 'df11g', 'ef65', 'ef81', 'ef210'] as const;
export type OpenCab = (typeof OPEN_CABS)[number];
/** Those with one cab only, so that two of them go back to back. */
export const SINGLE_CABS: readonly string[] = ['hxd1', 'df11g'];
export const isCabOpen = ({ id }: TrainType): boolean => OPEN_CABS.some((one) => one === id);

/** Engines whose cabs nobody has built, so that there is neither a seat in them nor a light. */
const NO_CABS: readonly string[] = ['a3', 'a4', 'j3a', 'gs4', 'bigboy'];
export const isCabBuilt = ({ id }: TrainType): boolean => !NO_CABS.includes(id);

/** Whether there is anything under its frame to hang a lamp on. The wheels of the crocodile are all behind its rods. */
export const hasGearLamps = (type: TrainType, model: string): boolean => type.id !== 'croc' && hasCab(type, model);

/** From this year on they have white tubes under the ceiling. */
const WHITE = 1990;
/** The same for the lamp in the cab of an engine, which is a warm one in all of them. */
export const CAB_LIGHT = { hue: '#ffcf85', strength: 0.85 };
/** Whether there is a passage beside its machines, from one cab to the other, with windows in it. One with a bonnet has none. */
export const hasHall = (type: TrainType, model: string): boolean => type.id.startsWith('df') && hasCab(type, model);
export const HALL_LIGHT = { hue: '#ffe2ae', strength: 0.9 };
/** People sleep in there, and most of them have drawn their curtains. */
const SLEEPS = /sleep|soft|berth|bed/;

/** Those with the hard seats that there are in the eye as well: see `inkSeats` in scene/drawing/seats.ts. */
const SEATED = /^(green|red)25-seat/;
/** Coaches with bulbs in them behind a new engine, and those with tubes behind an old one. */
const [OLD, NEW] = [/^green22-/, /^[a-z]+25-/];

/** The light behind the windows of a vehicle: its colour and how strong it is. Null for engines and goods wagons. If it is only `drawn`, nothing is made that one could see in there. */
export function cabinLight({ since, goods }: TrainType, model: string, drawn = false): { hue: string; strength: number; seats?: true } | null {
  if (isEngine(model) || (goods && !goods.coaches && wagonOf(goods, model))) return null;
  const strength = SLEEPS.test(model) ? 0.8 : 1;
  // one looks into this one, although there is nothing in it
  if (drawn && SEATED.test(model)) return { hue: '#eef4ff', strength, seats: true };
  return (OLD.test(model) || (since < WHITE && !NEW.test(model))) ? { hue: '#ffcf85', strength } : { hue: '#eef4ff', strength };
}

/** Everything that can be lit in a train, and the people in it if there are any. */
export const extrasOf = (type: TrainType): readonly Extra[] => {
  const { extras = [], saloons, cars: { usual } } = type;
  const units = type.units(usual);
  const has: Partial<Record<Extra, boolean>> = { lamps: true, gear: units.some(({ model }) => hasGearLamps(type, model)), cab: isCabBuilt(type) && units.some(({ model }) => hasCab(type, model)), hall: units.some(({ model }) => hasHall(type, model)), saloon: units.some(({ model }) => cabinLight(type, model)), folk: isCabOpen(type) || units.some(({ model }) => saloons?.includes(model)) };
  return EXTRAS.filter((one) => has[one] || extras.includes(one));
};
