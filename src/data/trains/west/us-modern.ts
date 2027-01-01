import { type MakeUp, type Wagon, block, ranked } from '../goods';

/**
 * Goods wagons as they run in America today. A length here is that of the body;
 * with the gap it is what a wagon takes up in a train. There are no cabooses
 * any more: a red lamp on the last coupler closes a train.
 */
export const US_MODERN: Wagon[] = [
  { name: '粮食漏斗车', detail: '三个漏斗 · 粮食', siding: '货车', models: ['modern-covered'], shape: { length: 107.8, width: 20, insets: [10.32, 10.32], gap: 6.6 }, lamps: true },
  { name: '运煤敞车', detail: '铝制浴盆底 · 煤', siding: '货车', models: ['modern-coal'], shape: { length: 94.5, width: 20.3, insets: [8.68, 8.68], gap: 6.6 }, lamps: true },
  { name: '罐车', detail: '三万加仑 · 乙醇', siding: '货车', models: ['modern-tank'], shape: { length: 107.6, width: 20.4, insets: [9.4, 9.4], gap: 6.4 }, lamps: true },
  { name: '汽车运输车', detail: '89 英尺 · 新车', siding: '货车', models: ['modern-autorack'], shape: { length: 172.4, width: 20, insets: [25.25, 25.25], gap: 6.4 }, lamps: true },
  { name: '中梁平车', detail: '73 英尺 · 木材', siding: '货车', models: ['modern-beam'], shape: { length: 146.4, width: 20.4, insets: [16.05, 16.05], gap: 6.6 }, lamps: true },
];

/** Mixed goods, and the long trains of one kind of wagon that run from a mine, an elevator or a factory to one place. */
export const US_MODERN_TRAINS: MakeUp[] = [
  // the longest are at the end: a short one behind them would touch them in a tight curve
  ranked('混编列车', [
    ['modern-beam', 3], ['modern-beam', 9], ['modern-covered', 1], ['modern-covered', 5], ['modern-covered', 11], ['modern-tank', 2], ['modern-tank', 6], ['modern-tank', 10], ['modern-coal', 7],
    ['modern-coal', 13], ['modern-covered', 12], ['modern-covered', 17], ['modern-tank', 15], ['modern-tank', 18], ['modern-beam', 14], ['modern-autorack', 4], ['modern-autorack', 8], ['modern-autorack', 16],
  ]),
  block('运煤列车', ['modern-coal']),
  block('粮食列车', ['modern-covered']),
  block('汽车列车', ['modern-autorack']),
  block('乙醇列车', ['modern-tank']),
];
