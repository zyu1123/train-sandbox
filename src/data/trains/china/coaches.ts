import { type MakeUp, type Siding, type Wagon, coaching, ranked } from '../goods';
import { type TrainType, type Unit, litModels } from '../kinds';

/**
 * The coaches of China in the colours of half a century, any of which can be
 * had behind any of its engines for passengers. Lengths are those of the
 * bodies; the gaps are what the couplers leave between them.
 */

/** Class 22, class 25 with its 25.5 m, and the shorter car of that class that has the generators in it. */
const SHAPE_22: Wagon['shape'] = { length: 147.5, width: 19.4, insets: [20.6, 20.6], gap: 5.9 };
const SHAPE_25: Wagon['shape'] = { length: 159.4, width: 19.4, insets: [23.45, 23.45], gap: 6.7 };
const GENERATORS: Wagon['shape'] = { length: 137.6, width: 19.4, insets: [20.5, 20.5], gap: 6.7 };

/** What there is in a coach, and the letters that its number begins with for that. */
const KINDS = { seat: ['硬座车', 'YZ'], sleeper: ['硬卧车', 'YW'], soft: ['软卧车', 'RW'], diner: ['餐车', 'CA'], power: ['空调发电车', 'KD'] } as const;
type Kind = keyof typeof KINDS;

/** Coaches in the order that they run in. The number says which of them come first where there is only room for a few. */
type Order = readonly (readonly [kind: Kind, rank: number])[];

interface Colour {
  name: string;
  siding: Siding;
  class: string;
  /** The eighteen of a long-distance train, and those that one has where somebody wants it to be longer yet. */
  order: Order;
  /** What else there is in this colour. */
  also?: Kind;
}

/** The colours, by what their models are called after. */
const COLOURS = {
  green22: {
    name: '绿皮 22 型',
    siding: '绿皮',
    class: '22',
    order: [
      ['seat', 1], ['seat', 3], ['seat', 5], ['seat', 8], ['seat', 10], ['seat', 12], ['seat', 14], ['seat', 16], ['seat', 20], ['seat', 22], ['seat', 24],
      ['sleeper', 2], ['sleeper', 4], ['sleeper', 6], ['sleeper', 9], ['sleeper', 11], ['sleeper', 13], ['sleeper', 15], ['sleeper', 17], ['sleeper', 19], ['sleeper', 21], ['sleeper', 23], ['seat', 18], ['seat', 7],
    ],
  },
  green25: {
    name: '绿皮 25G',
    siding: '绿皮',
    class: '25G',
    order: [
      ['seat', 1], ['seat', 4], ['seat', 6], ['seat', 8], ['seat', 10], ['seat', 12], ['seat', 14], ['seat', 16], ['seat', 20], ['seat', 22], ['seat', 24], ['diner', 5], ['soft', 3],
      ['sleeper', 2], ['sleeper', 7], ['sleeper', 9], ['sleeper', 11], ['sleeper', 13], ['sleeper', 15], ['sleeper', 17], ['sleeper', 18], ['sleeper', 19], ['sleeper', 21], ['sleeper', 23],
    ],
    // behind an engine that has no current to spare
    also: 'power',
  },
  red25: {
    name: '红皮 25G',
    siding: '红皮',
    class: '25G',
    order: [
      ['power', 1], ['seat', 2], ['seat', 5], ['seat', 8], ['seat', 10], ['seat', 12], ['seat', 14], ['seat', 16], ['seat', 20], ['seat', 22], ['seat', 24], ['diner', 4], ['soft', 9],
      ['sleeper', 3], ['sleeper', 6], ['sleeper', 7], ['sleeper', 11], ['sleeper', 13], ['sleeper', 15], ['sleeper', 17], ['sleeper', 18], ['sleeper', 19], ['sleeper', 21], ['sleeper', 23],
    ],
  },
  blue25: {
    name: '蓝皮 25K',
    siding: '蓝皮',
    class: '25K',
    order: [
      ['power', 1], ['seat', 2], ['seat', 4], ['seat', 6], ['seat', 8], ['seat', 10], ['seat', 12], ['seat', 14], ['seat', 16], ['seat', 20], ['seat', 22], ['seat', 24],
      ['sleeper', 3], ['sleeper', 5], ['sleeper', 7], ['sleeper', 9], ['sleeper', 11], ['sleeper', 13], ['sleeper', 15], ['sleeper', 17], ['sleeper', 18], ['sleeper', 19], ['sleeper', 21], ['sleeper', 23],
    ],
  },
  white25: {
    name: '蓝白 25T',
    siding: '蓝白',
    class: '25T',
    order: [
      ['sleeper', 2], ['sleeper', 4], ['sleeper', 6], ['sleeper', 8], ['sleeper', 10], ['sleeper', 12], ['sleeper', 14], ['sleeper', 16], ['sleeper', 17], ['sleeper', 18], ['sleeper', 20], ['sleeper', 22], ['sleeper', 24],
      ['soft', 1], ['soft', 3], ['soft', 5], ['soft', 7], ['soft', 9], ['soft', 11], ['soft', 13], ['soft', 15], ['soft', 19], ['soft', 21], ['soft', 23],
    ],
  },
} satisfies Record<string, Colour>;
type Colours = keyof typeof COLOURS;
const ALL = Object.keys(COLOURS) as Colours[];

const COACHES: Wagon[] = ALL.flatMap((colour) => {
  const { siding, class: own, order, also }: Colour = COLOURS[colour];
  const there = (Object.keys(KINDS) as Kind[]).filter((kind) => kind === also || order.some(([one]) => one === kind));
  return there.map((kind): Wagon => {
    const [name, letters] = KINDS[kind];
    return { name, detail: `${letters}${own}`, siding, models: [`${colour}-${kind}`], shape: kind === 'power' ? GENERATORS : own === '22' ? SHAPE_22 : SHAPE_25, lamps: true };
  });
});

/** All the coaches by these names. */
export const COACH_MODELS: readonly string[] = COACHES.flatMap(({ models }) => models);

/** All that people travel in can be looked into, and one can sit in it: where there is a choice, in the first of these. */
const SALOONS = (['seat', 'sleeper', 'soft', 'diner'] as const).flatMap((wanted) => COACH_MODELS.filter((model) => model.endsWith(`-${wanted}`))).flatMap((model) => [model, ...litModels(model)]);

const rake = (colour: Colours, order: Order): MakeUp => ranked(COLOURS[colour].name, order.map(([kind, rank]) => [`${colour}-${kind}`, rank]));

/**
 * An engine with coaches behind it: those in the colour that it was best known
 * with, which may be in an order of its own, or whichever others are chosen.
 * `gap` is what two such engines would leave between them.
 */
export const withCoaches = (engine: readonly Unit[], gap: number, best: Colours, order: Order = COLOURS[best].order): Pick<TrainType, 'goods' | 'units' | 'saloons'> => ({
  ...coaching(engine, gap, COACHES, [rake(best, order), ...ALL.filter((colour) => colour !== best).map((colour) => rake(colour, COLOURS[colour].order))]),
  saloons: SALOONS,
});

/** The most coaches that an engine can have behind it: every colour has as many in its order. */
export const MOST_COACHES = 24;
/** How many vehicles a train with one engine may have, and how many there are in one that goes a long way. */
export const LONG_HAUL = { max: 1 + MOST_COACHES, runs: [{ cars: 19, note: '长途列车满编，机车后面 18 节' }] };
