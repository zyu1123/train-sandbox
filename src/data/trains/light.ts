import { wagonOf } from './goods';
import { EXTRAS, type Extra, type Livery, type TrainType, isEngine, isHauled, streamlined } from './kinds';

/** Whether somebody drives in it. The trains without an engine have their cabs in the coaches. */
export const hasCab = (type: TrainType, model: string): boolean => !streamlined(type) && /^(engine|second|half)(?!.*-b$)/.test(model);

/** What has a cab at either end that one can look into. What is in there is in scene/trains/driving.ts. */
const TWO_CABS = ['hxd3d', 'hxd1d', 'ss1', 'ss8', 'ss9', 'df4b', 'df4bk', 'df4d', 'df4dh', 'df11', 'ef65', 'ef81', 'ef210', 'br103', 'glacier', 'croc', 'gg1', 'kiha40'] as const;
/** And what has one of them only, at its front. */
const ONE_CAB = [
  ...(['hxd1', 'df11g', 'dd51', 'hokutosei', 'f7', 'p42', 'sd70'] as const),
  ...(['qj', 'rm', 'd51', 'c62', 'tsubame', 'a3', 'a4', 'j3a', 'gs4'] as const),
  ...(['485', '583', '285', 'e353', 'rapit', 'mei7000', '885', '103', '115', 'e235', 'e233', 'metro1000', 'hankyu1000', 'keikyu2100', 'enoden300', 'tama', 'kiha58', 'kiha85', 'dc01', 'sfm04'] as const),
  ...(['s0', 's200', 's100', 's300', 's500', 'e2', 'e4', 's700', 's923', 's800', 'n700', 'n700s', 'e5', 'e6', 'e7', 'e8'] as const),
  ...(['crh2a', 'crh380a', 'crh380b', 'crh5a', 'cr200j', 'cr200jc', 'cr300af', 'cr300bf', 'cr400af', 'cr400bf', 'cr400afz', 'cr400bfz'] as const),
  ...(['tgvpse', 'e373', 'ice1', 'hst', 'acela'] as const),
] as const;
export const OPEN_CABS = [...TWO_CABS, ...ONE_CAB] as const;
export type OpenCab = (typeof OPEN_CABS)[number];
export const SINGLE_CABS: readonly string[] = ONE_CAB;
/** The IV h and the Big Boy have cabs of their own, which are always open. */
export const isCabOpen = ({ id }: TrainType): boolean => OPEN_CABS.some((one) => one === id);
/** The parts of an engine that have its cab, while its wheels are on the others. */
const WHEELLESS: Record<string, string> = { croc: 'engine-cab', bigboy: 'engine' };
/** The coaches from which a train without an engine is driven, where they are not simply called that. */
const DRIVEN: Record<string, RegExp> = { '103': /^Tc/, enoden300: /^(pan|plain)/, tama: /^(cab|rear)/, kiha40: /^car/, kiha58: /^(58|28)/, kiha85: /^(wide|door)/, dc01: /^a-/, cr200j: /^(engine|cab)/, cr200jc: /^(engine|cab)/ };
/** Whether somebody drives in this vehicle, be it an engine or the coach at the end of a train. */
export const hasDriver = (type: TrainType, model: string): boolean => (hasCab(type, model) && (type.id !== 'croc' || model === WHEELLESS.croc)) || (isCabOpen(type) && !isHauled(type) && (DRIVEN[type.id] ?? /^cab/).test(model));

/** From this year on headlights have light-emitting diodes, or look as if they had. Those of older trains have bulbs, whose light is warmer. */
const DIODES = 2010;
export const hasColdLamps = ({ since }: TrainType, livery?: Livery): boolean => since >= DIODES || !!livery?.diodes;

/** Whether it has wheels that lamps are hung over. */
export const hasGearLamps = (type: TrainType, model: string): boolean => hasCab(type, model) && WHEELLESS[type.id] !== model;

/** From this year on they have white tubes under the ceiling. */
const WHITE = 1990;
const BULB = '#ffcf85';
/** That of the multiple units of China and of the Glacier Express is a warm white, and that of all the others with tubes a cold one. */
const [COLD_WHITE, WARM_WHITE] = ['#eef4ff', '#ffe9c4'];
const isWarm = (id: string): boolean => /^crh?\d/.test(id) || id === 'glacier';
/** The same for the lamp in the cab of an engine, which is a warm one in all of them. */
export const CAB_LIGHT = { hue: BULB, strength: 0.85 };
/** Whether there is a passage beside its machines, from one cab to the other, with windows in it. One with a bonnet has none. */
export const hasHall = (type: TrainType, model: string): boolean => type.id.startsWith('df') && hasCab(type, model);
export const HALL_LIGHT = { hue: '#ffe2ae', strength: 0.9 };
/** People sleep in there, and most of them have drawn their curtains. */
const SLEEPS = /sleep|soft|berth|bed/;

/** Those with the hard seats that there are in the eye as well: see `inkSeats` in scene/drawing/seats.ts. */
const SEATED = /^(green|red)25-seat/;
/** Coaches with bulbs in them behind a new engine, and those with tubes behind an old one. */
const [OLD, NEW] = [/^green22-/, /^[a-z]+25-/];

/** The light behind the windows of a vehicle: its colour and how strong it is. Null for engines and goods wagons. If it is only `drawn`, nothing is made that one could see in there. The panes of fast trains are `tinted`, and by day one hardly sees through them. */
export function cabinLight(type: TrainType, model: string, drawn = false): { hue: string; strength: number; seats?: true; tinted?: true } | null {
  const { id, since, goods } = type;
  if (isEngine(model) || (goods && !goods.coaches && wagonOf(goods, model))) return null;
  const strength = SLEEPS.test(model) ? 0.8 : 1;
  const tint = streamlined(type) && { tinted: true as const };
  // one looks into this one, although there is nothing in it
  if (drawn && SEATED.test(model)) return { hue: COLD_WHITE, strength, seats: true };
  return (OLD.test(model) || (since < WHITE && !NEW.test(model))) ? { hue: BULB, strength, ...tint } : { hue: isWarm(id) ? WARM_WHITE : COLD_WHITE, strength, ...tint };
}
/** Whether it comes from bulbs, which take a moment to be on. */
export const isBulb = ({ hue }: { hue: string }): boolean => hue === BULB;

/** Everything that can be lit in a train, and the people in it if there are any. */
export const extrasOf = (type: TrainType): readonly Extra[] => {
  const { extras = [], saloons, cars: { usual } } = type;
  const units = type.units(usual);
  const has: Partial<Record<Extra, boolean>> = { lamps: true, gear: units.some(({ model }) => hasGearLamps(type, model)), cab: units.some(({ model }) => hasDriver(type, model)), hall: units.some(({ model }) => hasHall(type, model)), saloon: units.some(({ model }) => cabinLight(type, model)), folk: isCabOpen(type) || units.some(({ model }) => saloons?.includes(model)) };
  return EXTRAS.filter((one) => has[one] || extras.includes(one));
};
