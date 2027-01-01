import { type Order, type TrainType, type Unit, lampsOn, multipleUnit, picked } from '../kinds';

const ENGINE_103: Unit = { model: 'engine', length: 117.6, width: 18.66, insets: [28.8, 28.8], gap: 3.1 };

/** The coaches of a TEE: 26.4 m long, but for the dining car. */
const COACH = { length: 163.1, width: 17.66, insets: [22.175, 22.175] } as const;
const DINER = { length: 170, width: 17.66, insets: [24.05, 24.05] } as const;

/** How the "Rheingold" ran in the summer of 1971, with a number that says from which length of the train on a coach is there. */
const RHEINGOLD: Order = [
  ['compartment', 2], ['compartment', 7], ['compartment', 9], ['compartment', 11], ['dome', 3], ['diner', 4],
  ['open', 5], ['open', 8], ['open', 13], ['compartment', 6], ['compartment', 10], ['compartment', 12], ['compartment', 14],
];

const POWER_CAR: Unit = { model: 'cab', length: 126.8, width: 19.18, insets: [32.5, 22.7] };

/** The coaches of an ICE 1 from the first class end, with a number that says from which length of the train on each is there. */
const ICE_1: Order = [
  ['first', 5], ['first', 8], ['first', 11], ['first', 14], ['diner', 4], ['service', 6],
  ['second', 3], ['second', 7], ['second', 9], ['second', 10], ['second', 12], ['second', 13], ['second', 15], ['second', 16],
];

/** The trains of Germany. */
export const GERMANY: TrainType[] = [
  {
    id: 'br103',
    name: '103 德国103型',
    family: '电力机车',
    since: 1970,
    maxSpeedKmh: 200,
    scale: 160,
    about: '六轴客运电力机车，最高时速 200 公里，1970 年起交付。后面挂的是当年只设一等座的快车车厢：包厢车、开放式客车、餐车，还有 1976 年停用的玻璃圆顶观景车。',
    gap: 1.9,
    cars: { min: 1, max: 14, usual: 7 },
    liveries: [{ id: 'red', name: '酒红米黄', body: '#7c2c38', number: 113 }],
    units: (count) => [ENGINE_103, ...lampsOn(picked(RHEINGOLD, count).map((model) => ({ model, ...(model === 'diner' ? DINER : COACH) })))],
    lamps: true,
  },
  {
    id: 'ice1',
    name: 'ICE1 德国401型',
    family: '高速列车',
    since: 1991,
    maxSpeedKmh: 280,
    scale: 160,
    about: '德国第一种批量生产的高速列车，1991 年 6 月 2 日开始运营。两头各一节动力车，中间最多 14 节车厢；餐车的车顶比别的车厢高 45 厘米，一眼就能认出来。',
    gap: 3.4,
    cars: { min: 2, max: 16, usual: 8, runs: [{ cars: 14 }, { cars: 16 }] },
    liveries: [{ id: 'original', name: '浅灰红紫', body: '#aa3441', number: 516 }],
    units: multipleUnit(POWER_CAR, { length: 161.6, width: 18.88, insets: [21.4, 21.4] }, (count) => picked(ICE_1, count), () => ({ ...POWER_CAR, model: 'cab-next' })),
  },
];
