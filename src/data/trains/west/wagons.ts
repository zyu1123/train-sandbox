import { type MakeUp, type Wagon, block, ranked } from '../goods';

/**
 * Goods wagons as they ran over the Gotthard until about 1970, all of them on two axles and most with a platform for a
 * brakesman at the rear. Their buffers stand out from the lengths given here by 3 at either end, and touch in the gaps.
 */
export const EUROPE_WAGONS: Wagon[] = [
  { name: '棚车', detail: 'K3', siding: '货车', models: ['covered', 'covered-alloy'], shape: { length: 55.44, width: 17.9, insets: [11, 13.19], gap: 6 } },
  { name: '敞车', detail: 'L7 · 煤', siding: '货车', models: ['open-coal'], shape: { length: 56.5, width: 17.7, insets: [11.375, 11.375], gap: 6 } },
  { name: '敞车', detail: 'L7 · 碎石', siding: '货车', models: ['open-stone'], shape: { length: 56.5, width: 17.7, insets: [11.375, 11.375], gap: 6 } },
  { name: '木材车', detail: 'M4 · 原木', siding: '货车', models: ['timber'], shape: { length: 55.44, width: 17.6, insets: [11, 13.19], gap: 6 } },
  { name: '化工罐车', detail: 'P · 盐酸', siding: '货车', models: ['tank'], shape: { length: 40, width: 16.6, insets: [7.5, 9.06], gap: 6 } },
  { name: '葡萄酒桶车', detail: 'P · 两只大木桶', siding: '货车', models: ['barrels'], shape: { length: 55.44, width: 17.4, insets: [11, 13.19], gap: 6 } },
  { name: '啤酒冷藏车', detail: 'Pd', siding: '货车', models: ['beer'], shape: { length: 45.25, width: 18, insets: [6.81, 7.19], gap: 6 } },
  { name: '守车', detail: 'Db · “卫星”', siding: '货车', models: ['van'], shape: { length: 51.75, width: 18.4, insets: [10.25, 10.25], gap: 6 }, closes: true },
];

/** Mixed goods, as on most days, and trains of one kind of wagon, each with its van behind it. */
export const EUROPE_TRAINS: MakeUp[] = [
  ranked('混编列车', [
    ['covered', 1], ['beer', 8], ['open-coal', 2], ['open-coal', 13], ['timber', 3], ['covered', 9], ['barrels', 5], ['barrels', 14], ['covered-alloy', 7],
    ['open-stone', 10], ['open-stone', 17], ['tank', 6], ['tank', 16], ['timber', 11], ['covered-alloy', 12], ['covered', 15],
  ], ['van', 4]),
  block('运煤列车', ['open-coal'], 'van'),
  block('木材列车', ['timber'], 'van'),
  block('棚车列车', ['covered', 'covered', 'covered-alloy'], 'van'),
];
