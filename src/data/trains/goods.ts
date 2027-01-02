import { type TrainType, type Unit, lastOne, turnRound } from './kinds';

/**
 * What a train behind an engine is made up of: whatever goods wagons anybody
 * likes, or coaches, which are made up in the same way and need not be of one
 * set. The wagons of a train are written down as the names of their models,
 * front first, and that list is its load.
 */

/** Where in the shed a kind of wagon is found. Coaches are sorted by their colour. */
export const SIDINGS = ['绿皮', '红皮', '蓝皮', '蓝白', '旧型客车', '蓝色列车', '北斗星', '暮光快车', '金色莱茵', '货车', '军列'] as const;
export type Siding = (typeof SIDINGS)[number];

/** A kind of wagon that can be coupled on. */
export interface Wagon {
  name: string;
  /** Its class, or what is on it. */
  detail: string;
  siding: Siding;
  /** Its models, which differ in what they carry or in their colour. A train gets them by turns. */
  models: readonly string[];
  /** Its size, and the gap that two of its kind leave between them. */
  shape: Omit<Unit, 'model'> & { gap: number };
  /** It is the van that closes a train: what is coupled on later goes in front of it. */
  closes?: true;
  /** It has tail lamps, which are on where it is the last of a train. There is another model of it for that. */
  lamps?: true;
  /** Of a coach: its model at the end of a train, where it is turned round and shows its lamps, if that has not the usual name; or that it is the same there and not turned. */
  last?: string | 'same';
}

/** A way to make up a whole train, as there really are: the load of a train of so many wagons. */
export interface MakeUp {
  name: string;
  load(count: number): string[];
}

export interface Goods {
  /** The engine, with its tender or its other half, or with a second one. */
  engine: readonly Unit[];
  /** The gap that two of these would leave between them. */
  gap: number;
  wagons: readonly Wagon[];
  /** The first one is what the train comes with. */
  makeUps: readonly MakeUp[];
  /** They are coaches: they wear the colours of the train, each has a number of its own, and the last one shows its lamps. */
  coaches?: true;
  /** What comes with an engine of a certain colour, by the name of the make-up, if that is not the first one. */
  own?: Readonly<Record<string, string>>;
}

export const wagonOf = ({ wagons }: Goods, model: string): Wagon | undefined => wagons.find(({ models }) => models.includes(model));

/** The gap between two vehicles, each of which would leave another one to its own like. */
export const halfway = (a: number, b: number): number => +((a + b) / 2).toFixed(3);

/** The engine with a load behind it. Any two vehicles meet half way between what each of them would leave to its own like. */
function coupled(engine: readonly Unit[], gap: number, load: readonly (Wagon['shape'] & Unit)[]): Unit[] {
  if (!load.length) return [...engine];
  return [
    ...engine.slice(0, -1),
    { ...engine[engine.length - 1], gap: halfway(gap, load[0].gap) },
    ...load.map((unit, i) => (i + 1 < load.length ? { ...unit, gap: halfway(unit.gap, load[i + 1].gap) } : unit)),
  ];
}

/** A type that hauls goods or coaches. `gap` is what two of its engines would leave between them. */
export function hauling(engine: readonly Unit[], gap: number, wagons: readonly Wagon[], makeUps: readonly MakeUp[]): Pick<TrainType, 'goods' | 'units'> {
  const goods: Goods = { engine, gap, wagons, makeUps };
  return {
    goods,
    units: (count, load = makeUps[0].load(count - engine.length)) =>
      coupled(engine, gap, load.flatMap((model, i): (Wagon['shape'] & Unit)[] => {
        const wagon = wagonOf(goods, model);
        if (!wagon) return [];
        const { shape, closes, lamps } = wagon;
        // the one that closes the train has its platform and its lamps at the rear
        const unit = { model, ...shape, ...(closes && { turned: true }) };
        return [lamps && i === load.length - 1 ? { ...unit, ...lastOne(unit) } : unit];
      })),
  };
}

/** What a coach is at the end of its train, or null if nothing about it changes there. One whose lamps are at its front has to run turned round for that, whichever way it stood before. */
export function asLast({ last, closes, lamps }: Wagon): ((unit: Unit) => Unit) | null {
  if (lamps) return lastOne;
  if (last === 'same' || closes) return null;
  return (unit) => ({ ...(unit.turned ? unit : turnRound(unit)), model: last ?? `${unit.model}-last` });
}

/** A type that hauls coaches. The last of them has its lamps on, whichever it is, and runs turned round where they are at its front; and those of a kind are numbered one after the other. */
export function coaching(engine: readonly Unit[], gap: number, coaches: readonly Wagon[], makeUps: readonly MakeUp[], own?: Goods['own']): Pick<TrainType, 'goods' | 'units'> {
  const goods: Goods = { engine, gap, wagons: coaches, makeUps, coaches: true, ...(own && { own }) };
  return {
    goods,
    units: (count, load = resizedLoad(goods, [], count - engine.length)) => {
      const known = load.filter((model) => wagonOf(goods, model));
      return coupled(engine, gap, known.map((model, i) => {
        const nth = known.slice(0, i).filter((other) => other === model).length;
        const wagon = wagonOf(goods, model)!;
        const { shape, closes } = wagon;
        const unit = { model, ...shape, ...(closes && { turned: true }), ...(nth && { nth }) };
        return { ...unit, ...(i === known.length - 1 && asLast(wagon)?.(unit)) };
      }));
    },
  };
}

// ---------------------------------------------------------------------------
// Ways to make up a train

/** Nothing but wagons of a few kinds, by turns, and perhaps a van behind them, if there is more than one. */
export const block = (name: string, models: readonly string[], van?: string): MakeUp => ({
  name,
  load: (count) => Array.from({ length: count }, (_, i) => (van && i && i === count - 1 ? van : models[i % models.length])),
});

/** The most wagons that an engine can have behind it, which is more than any of them had. */
export const MOST_WAGONS = 120;

/** A wagon, and how soon it is there. */
export type Ranked = readonly [model: string, rank: number];

/**
 * Wagons in the order that they run in. The number says which of them come
 * first where there is only room for a few. A longer train has all of them
 * again and again, and in front of those the few that there is still room for.
 * The van is the last of any that is long enough to have one.
 */
export function ranked(name: string, order: readonly Ranked[], van?: Ranked): MakeUp {
  const ranks = order.map(([, rank]) => rank).sort((a, b) => a - b);
  return {
    name,
    load: (count) => {
      const closing = van && van[1] <= count ? [van] : [];
      const wagons = count - closing.length;
      const times = Math.max(Math.ceil(wagons / order.length) - 1, 0);
      const few = order.filter(([, rank]) => rank <= ranks[wagons - times * order.length - 1]);
      return [...few, ...Array.from({ length: times }, () => order).flat(), ...closing].map(([model]) => model);
    },
  };
}

// ---------------------------------------------------------------------------
// Changing one

/** Whichever model of a kind there are fewest of in a load. */
function nextModel({ models }: Wagon, load: readonly string[]): string {
  const count = (model: string): number => load.filter((other) => other === model).length;
  return models.reduce((best, model) => (count(model) < count(best) ? model : best));
}

/** A load with one more wagon at its end, or in front of the van that closes it. */
export function withWagon(goods: Goods, load: readonly string[], wagon: Wagon): string[] {
  const last = load.length && !wagon.closes && wagonOf(goods, load[load.length - 1])?.closes ? load.length - 1 : load.length;
  return [...load.slice(0, last), nextModel(wagon, load), ...load.slice(last)];
}

/** A load with another wagon in the place of one of its own. */
export const exchanged = (load: readonly string[], at: number, wagon: Wagon): string[] => {
  const rest = load.filter((_, i) => i !== at);
  return load.map((model, i) => (i === at ? nextModel(wagon, rest) : model));
};

const same = (a: readonly string[], b: readonly string[]): boolean => a.length === b.length && a.every((model, i) => model === b[i]);

/** What an engine of that colour comes with. */
export const ownMakeUp = ({ makeUps, own }: Goods, livery: string): MakeUp => makeUps.find(({ name }) => name === own?.[livery]) ?? makeUps[0];

/** The way in which a load is made up, if it is one of those that there are. */
export const makeUpOf = ({ makeUps }: Goods, load: readonly string[]): MakeUp | undefined => makeUps.find((way) => same(way.load(load.length), load));

/**
 * The same train with so many wagons: made up in the same way, if there is a
 * name for that; or else with some taken off its end or more of the last kind
 * put there, and the van still behind them. It is never the van that is left
 * alone.
 */
export function resizedLoad(goods: Goods, load: readonly string[], count: number, livery = ''): string[] {
  const way = makeUpOf(goods, load) ?? (load.length ? undefined : ownMakeUp(goods, livery));
  const made = way?.load(count) ?? [];
  // some are a list of real coaches, and no longer than that
  if (way && made.length === count) return made;
  let next = [...(way && made.length > load.length ? made : load)];
  while (next.length > count) {
    const van = wagonOf(goods, next[next.length - 1])?.closes && next.length > 2;
    next.splice(van ? -2 : -1, 1);
  }
  while (next.length < count) {
    const kinds = next.map((model) => wagonOf(goods, model)!);
    next = withWagon(goods, next, kinds.filter(({ closes }) => !closes).at(-1) ?? kinds[0]);
  }
  return next;
}
