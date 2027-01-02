import { type Goods, type Siding, type Wagon, coaching, ranked } from '../goods';
import type { TrainType, Unit } from '../kinds';

/** The coaches of Japan that engines pull, each with the name of its set before what it is. Any engine can have all of them. */

/** A coach of the old kind, and the observation car that closes the best of the expresses. */
const OLD: Wagon['shape'] = { length: 130, width: 18.7, insets: [18.3, 18.3], gap: 2.4 };
/** Its deck is at its front, and it runs turned round. */
const DECK: Wagon['shape'] = { length: 128, width: 18.7, insets: [18.1, 22.2], gap: 2.4 };
/** Those of a blue train. */
const night = (length: number, inset: number): Wagon['shape'] => ({ length, width: 19.33, insets: [inset, inset], gap: 3.6 });
const [BED, MEAL, POWER] = [night(138.7, 19.7), night(133.3, 20), night(130, 18)];

const coach = (siding: Siding, shape: Wagon['shape'], model: string, name: string, detail: string, more?: Partial<Wagon>): Wagon => ({ name, detail, siding, models: [model], shape, ...more });

export const JAPAN_COACHES: readonly Wagon[] = [
  coach('旧型客车', OLD, 'brown-oha35', '葡萄色座席车', 'オハ35'),
  coach('旧型客车', OLD, 'navy-oha35', '蓝色座席车', 'オハ35'),
  coach('旧型客车', OLD, 'navy-suha45', '急行座席车', 'スハ45'),
  coach('旧型客车', OLD, 'brown-suha44', '特急座席车', 'スハ44'),
  coach('旧型客车', DECK, 'brown-observation', '展望车', 'マイテ49', { closes: true }),
  coach('蓝色列车', POWER, 'blue-power', '电源车', 'カニ24'),
  coach('蓝色列车', BED, 'blue-sleeper', '卧铺车', 'オハネ24'),
  coach('北斗星', POWER, 'hokutosei-power-500', '北斗星电源车', 'カニ24 500'),
  coach('北斗星', BED, 'hokutosei-sleeper', '北斗星卧铺车', 'オハネ25 500'),
  coach('北斗星', BED, 'hokutosei-lobby', '大厅车', 'オハ25 500'),
  coach('北斗星', MEAL, 'hokutosei-diner', '北斗星餐车', 'スシ24 500'),
  coach('暮光快车', POWER, 'twilight-power', '暮光电源车', 'カニ24'),
  coach('暮光快车', BED, 'twilight-guard', '乘务员卧铺车', 'オハネフ25'),
  coach('暮光快车', BED, 'twilight-twin', '双人包厢车', 'オハネ25'),
  coach('暮光快车', BED, 'twilight-salon', '沙龙车', 'オハ25'),
  coach('暮光快车', MEAL, 'twilight-diner', '暮光餐车', 'スシ24'),
  coach('暮光快车', BED, 'twilight-suite', '套房车', 'スロネ25'),
];

/** Those behind an engine, which it has from a set of its own as long as nobody chooses others. */
export function withJapanCoaches(engine: Unit[], gap: number, ways: Readonly<Record<string, readonly (readonly [model: string, rank: number])[]>>, own?: Goods['own']): Pick<TrainType, 'goods' | 'units'> {
  const makeUps = Object.entries(ways).map(([name, order]) => ranked(name, order));
  return coaching(engine, gap, JAPAN_COACHES, makeUps, own);
}

/** Before any engine could have all of them, each had its own, whose names did not tell of what set they were. They are still called that in tables that have been put away. */
export function formerly(type: string, livery: string, model: string): string {
  const sets: Record<string, string> = { d51: livery === 'blue' ? 'navy' : 'brown', c62: 'navy', tsubame: 'brown', ef65: 'blue', ef81: 'twilight', hokutosei: 'hokutosei' };
  const seats: Record<string, string> = { d51: 'oha35', c62: 'suha45', tsubame: 'suha44' };
  return `${sets[type]}-${model === 'coach' || model === 'coach-tail' ? seats[type] : model.replace('-tail', '')}`;
}

/** So many of the same. */
export const all = (model: string, most = 12): (readonly [model: string, rank: number])[] => Array.from({ length: most }, (_, i) => [model, i + 1] as const);
