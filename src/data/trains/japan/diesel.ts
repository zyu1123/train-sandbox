import { type TrainType, type Unit, turnRound } from '../kinds';

const KIHA_58: Omit<Unit, 'model'> = { length: 138.7, width: 19.33, insets: [21.4, 21.4] };

const KIHA_85 = { width: 19.33, insets: [24.5, 20.2] } as const;

/** Trains that need no wire. */
export const DIESEL: TrainType[] = [
  {
    id: 'kiha40',
    name: 'キハ40系',
    family: '柴油车',
    since: 1977,
    maxSpeedKmh: 95,
    scale: 150,
    about: '跑在没有电的乡下线路上。两头都有驾驶室，一节就能开，换到哪里就换上哪里的颜色。',
    gap: 3.33,
    cars: { min: 1, max: 6, usual: 2 },
    liveries: [
      { id: 'gono', name: '五能线色', body: '#2f58ab', blind: '普通', number: 528 },
      { id: 'shuto', name: '首都圈色', body: '#d0532f', blind: '普通', number: 2021 },
      { id: 'ippan', name: '国铁一般色', body: '#e6d3a3', blind: '普通', number: 1005 },
    ],
    units: (count) =>
      Array.from({ length: count }, () => ({ model: 'car', length: 138.7, width: 19.33, insets: [21.4, 21.4] })),
  },
  {
    id: 'kiha58',
    name: 'キハ58系',
    family: '柴油车',
    since: 1961,
    maxSpeedKmh: 95,
    scale: 150,
    about: '六十年代把急行列车开进没有电的线路，一共造了 1823 辆，是日本造得最多的柴油动车。',
    gap: 3.33,
    cars: { min: 2, max: 10, usual: 3 },
    liveries: [{ id: 'kyuko', name: '国铁急行色', body: '#da3a2c', blind: '急行', number: 293 }],
    // every car has a cab at one end: all of them face forwards but the last
    units: (count) => {
      const cars = Array.from({ length: count }, (_, i): Unit => ({ ...KIHA_58, model: i % 2 ? '28' : '58' }));
      return [...cars.slice(0, -1), turnRound(cars[count - 1])];
    },
  },
  {
    id: 'kiha85',
    name: 'キハ85系',
    family: '柴油车',
    since: 1989,
    maxSpeedKmh: 120,
    scale: 150,
    about: '跑山里的特急“飞弹”号，2023 年退役。不锈钢车身，装美国康明斯发动机，大块的前窗一直斜到车顶。',
    gap: 3.33,
    cars: { min: 2, max: 10, usual: 4, runs: [{ cars: 3 }, { cars: 4 }, { cars: 7 }, { cars: 10 }] },
    liveries: [{ id: 'hida', name: '飞弹号', body: '#ee6833', blind: 'ひだ', number: 1 }],
    // the wide window looks ahead, a cab with a gangway brings up the rear
    units: (count) => [
      { ...KIHA_85, model: 'wide', length: 140.67 },
      ...Array.from({ length: count - 2 }, (): Unit => ({ ...KIHA_85, model: 'mid', length: 138.67, insets: [22.5, 20.2] })),
      turnRound({ ...KIHA_85, model: 'door', length: 138.67, insets: [24.5, 18.2] }),
    ],
    // one could walk from one train to the other through the cab at the rear
    couples: { with: [{ type: 'kiha85', cars: 3 }], end: 'rear', gap: 3.33, through: true },
  },
];
