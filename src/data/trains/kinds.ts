import type { Manner } from '../../core/motion';
import type { Goods } from './goods';

/**
 * What is known about a kind of train. Sizes are model millimetres: N gauge is
 * 1:150 in Japan, except for the Shinkansen, whose standard-gauge track makes
 * it 1:160, as it does the trains of China, of the continent of Europe and of
 * America. Those of Britain are built to 1:148.
 */

export const kmhToModelSpeed = (kmh: number, scale: number): number => ((kmh / 3.6) * 1000) / scale;
export const modelSpeedToKmh = (mmPerSecond: number, scale: number): number => (mmPerSecond * scale * 3.6) / 1000;

export interface Livery {
  id: string;
  /** What the choice is called: a line, a service, a paint scheme. */
  name: string;
  /** The colour that stands for it. */
  body: string;
  /** What the destination blind shows, where there is one. */
  blind?: string;
  /** The train number in the small window beside it. */
  run?: string;
  /** Car number painted on the sides, shared by the whole set. */
  number?: number;
  /** Its headlights have been changed for ones with light-emitting diodes, whatever its year. */
  diodes?: true;
  /** The depot that its engine belongs to, as it is written on that. */
  depot?: string;
  /** The depot that its coaches belong to, which is not that of the engine. */
  home?: string;
  /** Of a single coach: how far its number is from that of the first one of its kind. */
  nth?: number;
  /** The stations on the boards of its coaches, and the number of the train in the timetable. */
  from?: string;
  to?: string;
  service?: string;
  /** The most vehicles that trains in these colours had, where others of the type were longer. */
  most?: number;
  /** The lengths that they really had, where those were not the same for the whole type. */
  runs?: readonly Run[];
  /** What the second of two engines wears in front of a train in these colours. Without it, it is the same with the next number. */
  mate?: { livery?: string; number?: number };
}

/** A length that real trains had, and something to know them by. */
export interface Run {
  cars: number;
  note?: string;
}

/** One vehicle of a train. */
export interface Unit {
  /** Which of the type's models it is. */
  model: string;
  length: number;
  width: number;
  /** Distance from the end that leads to the bogie pivot there, and from the other end to the other pivot. */
  insets: readonly [lead: number, trail: number];
  /** Other wheels that find their own way along the track, as distances from the front end. */
  trucks?: number[];
  /** Gap to the vehicle behind it, where that is not the usual one of the type. */
  gap?: number;
  /** Faces backwards: the rear driving car is the front one turned round. */
  turned?: boolean;
  /** Half its width at the end that leads, where that is a nose coupled to the train in front of it and nowhere near as wide as the rest. */
  mouth?: number;
  /** Whose it is, in a train that is made up of two: those in front belong to the type of the whole train. */
  of?: { type: string; livery: string };
  /** It belongs to the second of two engines. */
  mate?: true;
  /** How many others of its kind there are in front of it in the train, if it has a number of its own. */
  nth?: number;
}

/** The countries whose trains there are, in the order that the train shed has them in. */
export const COUNTRIES = ['中国', '日本', '法国', '德国', '英国', '瑞士', '美国'] as const;
export type Country = (typeof COUNTRIES)[number];

/** What a train is, by what it is there for or by what pulls it. */
export type Family = '新干线' | '特急' | '通勤近郊' | '柴油车' | '机车牵引' | '动车组' | '高速列车' | '电力机车' | '内燃机车' | '蒸汽机车' | '地铁';

/** Of some countries there are so many trains that the shed sorts them into groups, and shows one at a time. */
export const GROUPS: Partial<Record<Country, readonly Family[]>> = {
  日本: ['新干线', '特急', '通勤近郊', '柴油车', '机车牵引'],
  中国: ['动车组', '电力机车', '内燃机车', '蒸汽机车', '地铁'],
};

/** Seconds from rest to top speed, from top speed to rest, and for either force to build up. */
export interface Pace {
  start: number;
  stop: number;
  ease: number;
}

/**
 * Far brisker than real trains, which take minutes: this is how models with
 * flywheels respond to their power pack. What is heavy still feels heavy.
 */
const BULLET_PACE: Pace = { start: 6, stop: 3.6, ease: 0.8 };
const CITY_PACE: Pace = { start: 3.6, stop: 2.4, ease: 0.5 };
const HAULED_PACE: Pace = { start: 7, stop: 3.6, ease: 1 };
export const PACE: Record<Family, Pace> = {
  新干线: BULLET_PACE,
  特急: { start: 4.6, stop: 2.8, ease: 0.6 },
  通勤近郊: CITY_PACE,
  柴油车: { start: 5.4, stop: 2.8, ease: 0.8 },
  机车牵引: HAULED_PACE,
  动车组: BULLET_PACE,
  高速列车: BULLET_PACE,
  电力机车: HAULED_PACE,
  内燃机车: HAULED_PACE,
  蒸汽机车: HAULED_PACE,
  地铁: CITY_PACE,
};

/** How they ride. More than real trains do, or nobody would see it at this size. */
const BULLET_MANNER: Manner = { sway: 0.3, lean: 0.8, nod: 0.12, slack: 0 };
const CITY_MANNER: Manner = { sway: 0.8, lean: 1.6, nod: 0.35, slack: 0 };
const HAULED_MANNER: Manner = { sway: 0.8, lean: 1.4, nod: 0.12, slack: 0.9 };
export const MANNER: Record<Family, Manner> = {
  新干线: BULLET_MANNER,
  特急: { sway: 0.6, lean: 1.5, nod: 0.25, slack: 0 },
  通勤近郊: CITY_MANNER,
  柴油车: { sway: 0.95, lean: 1.8, nod: 0.35, slack: 0 },
  机车牵引: HAULED_MANNER,
  动车组: BULLET_MANNER,
  高速列车: BULLET_MANNER,
  电力机车: HAULED_MANNER,
  内燃机车: HAULED_MANNER,
  蒸汽机车: HAULED_MANNER,
  地铁: CITY_MANNER,
};

/** How a type rides: one that tips into curves by itself does so a little further than the real one, for the same reason. */
export const mannerOf = ({ family, tilt }: TrainType): Manner =>
  tilt ? { ...MANNER[family], lean: -1.4 * tilt } : MANNER[family];

/** What can be lit in a train, each by a switch of its own: the lamps at its ends, without which it is not in use and nobody is in its cab, the fire, which flickers, a lamp under the roof of the cab, those along the passage beside the diesel, those over the wheels and rods, and in its coaches the light of the passengers. */
export const EXTRAS = ['lamps', 'fire', 'cab', 'hall', 'gear', 'saloon', 'folk'] as const;
export type Extra = (typeof EXTRAS)[number];

export interface TrainType {
  id: string;
  /** Somebody has brought it along. This is the type of ours that it runs and sounds like. */
  like?: string;
  name: string;
  family: Family;
  /** Year it entered service. */
  since: number;
  maxSpeedKmh: number;
  scale: 148 | 150 | 160;
  /** A sentence or two for the card in the train shed. */
  about: string;
  /** Its lamps are lanterns, which are there to be seen and throw hardly any light ahead. */
  lanterns?: true;
  /** Each of its tail lights is made up of many small ones, and shines so little round them that one can tell them apart. */
  dots?: true;
  /** Its coaches in which one can sit and look out, the best first. */
  saloons?: readonly string[];
  /** What its vehicles are called, by their models, where they are not all alike. */
  names?: Readonly<Record<string, string>>;
  /** Of an engine with cylinders between its frames: the middle of these works ahead of its own, and how high they are, for whoever wants to see it cut open there. */
  works?: readonly [ahead: number, up: number];
  /** Gap between coupled vehicles. */
  gap: number;
  /** Degrees that the bodies tip into a curve by themselves, on trains built to do so. */
  tilt?: number;
  /** How many vehicles a train may have; `usual` is what it starts with, `step` how many of them cannot be parted, `runs` are the lengths of the real ones, and `engine` how many at the front are the engine and its tender, where only the coaches behind are counted aloud. */
  cars: { min: number; max: number; usual: number; step?: number; runs?: readonly Run[]; engine?: number };
  liveries: Livery[];
  /** Of a train whose wagons or coaches can be chosen: what there is to choose from. */
  goods?: Goods;
  /** The vehicles of a train of `count`, front first. Behind an engine they are those of a load, if one is given. */
  units(count: number, load?: readonly string[]): Unit[];
  /** Which of these its engine has. */
  extras?: readonly Extra[];
  /** What it can be coupled to, if the real one ever was. */
  couples?: Coupling;
  /** Of trains that two engines pulled at times: how many vehicles one of them is, and the gap that two of them leave between them. */
  pairs?: { engine: number; gap: number };
  /** The gaps that its engine leaves to others of its like at its front and at its rear, where its own train does not show that: it may be coupled to anything. */
  ends?: readonly [front: number, rear: number];
  /** There is a model of each of its coaches with its tail lamps on, for where it is the last one. */
  lamps?: true;
}

/** How the real trains of a type were coupled to others. */
export interface Coupling {
  /** The types that they ran with, how many cars the other train then had, and in which of their own colours they did, if not in all of them. */
  with: readonly { type: string; cars: number; own?: readonly string[] }[];
  /** The end that has the coupler, where the other has none: it is turned towards the other train. */
  end?: 'front' | 'rear';
  /** The longest of its trains that could be coupled, if that was not all of them. */
  most?: number;
  /** The gap that two of its like leave between them, from one end of what is drawn to the other. */
  gap: number;
  /** There is a door in the front of it, and a way from one train into the other. */
  through?: true;
  /** It looks different then, although it is as long as ever: a cover is off, or doors stand open. */
  opens?: true;
  /**
   * Of a nose with a cover over its coupler, which is opened for that: how much shorter it is without the cover, half
   * its width there, and how much further back the coupler comes out of it, if its upper lip juts out over that.
   */
  nose?: readonly [off: number, half: number, back?: number];
}

/** Trains that an engine pulls, which is at their front. */
export const HAULED: readonly Family[] = ['机车牵引', '电力机车', '内燃机车', '蒸汽机车'];
/** Whether a train can be taken apart. Of one that somebody has brought along nobody knows that, unless it is an engine for the wagons that there are. */
export const isHauled = ({ family, like, goods }: TrainType): boolean => !!goods || (like === undefined && HAULED.includes(family));
/** Whether a model is that of an engine or of a part of one. */
export const isEngine = (model: string): boolean => /^(engine|second|tender|half|own-)/.test(model);

/** Whether it is one of the fast ones, whose driving cars taper to a long nose. */
export const streamlined = ({ family }: TrainType): boolean => family === '新干线' || family === '动车组' || family === '高速列车';

/** The same vehicle with its other end in front. */
export const turnRound = (unit: Unit): Unit => ({
  ...unit,
  insets: [unit.insets[1], unit.insets[0]],
  ...(unit.trucks && { trucks: unit.trucks.map((x) => unit.length - x) }),
  turned: !unit.turned,
});

/** Vehicles in the order that they run in. The number says from which length of the train on each of them is there. */
export type Order = readonly (readonly [model: string, from: number])[];
export const picked = (order: Order, count: number): string[] => order.filter(([, from]) => from <= count).map(([model]) => model);

/** What stands between the driving cars of a train of `count`, by the names of their models. */
export type Middles = (count: number) => string[];
/** The same few cars again and again. */
export const byTurns = (...models: string[]): Middles => (count) => Array.from({ length: count - 2 }, (_, i) => models[i % models.length]);

/** Driving cars at both ends, and `middles` between them; one whose name has a `<` before it is turned round. `last` is the rear one, if it is not like the first. */
export const multipleUnit = (cab: Unit, middle: Omit<Unit, 'model'>, middles: Middles, last: (count: number) => Unit = () => cab) => (count: number): Unit[] => [
  cab,
  ...middles(count).map((name) => (name.startsWith('<') ? turnRound({ ...middle, model: name.slice(1) }) : { ...middle, model: name })),
  turnRound(last(count)),
];

/** Driving cars at both ends and between them, front first, the cars that the real train of `count` would have there. `last` is the rear one, if it is not like the first. */
export const formed = (cab: Unit, between: Record<number, Unit[]>, last = cab) => (count: number): Unit[] => [cab, ...(between[count] ?? []), turnRound(last)];

/** The models of a train that is longer than its type usually is, and has another name and another number for that. */
const LONG = '-long';
/** The model of a driving car whose front is open, with another one coupled to it. */
export const OPEN = '-coupled';
/** The model of a coach that is the last of its train, with its tail lamps on at the end that trails. It has the same drawings as the others. */
const LAST = '-last';
/** The same of one that has been turned round, whose lamps are at its other end. */
const LAST_TURNED = '-last-turned';
/** The end of a coach that has its lamps on because nothing is coupled to it: the one that leads (1), the other one (-1), or neither. */
export type Lit = 1 | 0 | -1;
export const litEnd = (model: string): Lit => (model.endsWith(LAST) ? -1 : model.endsWith(LAST_TURNED) ? 1 : 0);
/** The models of a coach with its lamps on. */
export const litModels = (model: string): string[] => [model + LAST, model + LAST_TURNED];
/** The same coach as the last of its train. */
export const lastOne = (unit: Unit): Unit => ({ ...unit, model: unit.model + (unit.turned ? LAST_TURNED : LAST) });
/** Coaches in a row, the last of which has its lamps on. */
export const lampsOn = (units: readonly Unit[]): Unit[] => units.map((unit, i) => (i === units.length - 1 ? lastOne(unit) : unit));
/** A coach with its lamps off. */
export const unlit = (model: string): string => model.replace(/-last(-turned)?$/, '');
export const isLong = (model: string): boolean => model.endsWith(LONG);
export const isOpen = (model: string): boolean => model.endsWith(OPEN);
/** A model without what has been added to its name. */
export const plainModel = (model: string): string => [LONG, OPEN].reduce((name, added) => name.replace(added, ''), unlit(model));

/** The same trains, but from a length of `from` on they are of the kind that looks a little different. */
export const otherwiseFrom = (from: number, units: (count: number) => Unit[]) => (count: number): Unit[] =>
  units(count).map((unit) => (count < from ? unit : { ...unit, model: unit.model + LONG }));

/** Trains of up to eight as they are, and above that those of the kind that has sixteen, with the cars `between` in the order that they run in. */
export const lengthened = (short: (count: number) => Unit[], between: readonly (readonly [unit: Unit, from: number])[]) => (count: number): Unit[] => {
  if (count <= 8) return short(count);
  const [front, rear] = short(2);
  return [front, ...between.filter(([, from]) => from <= count).map(([unit]) => unit), rear].map((unit) => ({ ...unit, model: unit.model + LONG }));
};
