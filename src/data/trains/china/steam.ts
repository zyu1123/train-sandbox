import { MOST_WAGONS, hauling } from '../goods';
import type { TrainType, Unit } from '../kinds';
import { MOST_COACHES, withCoaches } from './coaches';
import { CHINA_WAGONS, mixed } from './wagons';

/** Engines with their tenders, whose lengths are those over the couplers. */
const QJ: Unit[] = [
  { model: 'engine', length: 104.1, width: 21, insets: [36.05, 32.05], trucks: [10, 87] },
  { model: 'tender', length: 75.8, width: 19.8, insets: [18, 19.9] },
];
const RM: Unit[] = [
  { model: 'engine', length: 87.3, width: 20.7, insets: [31.9, 32.5], trucks: [16.56, 73.93] },
  { model: 'tender', length: 55.6, width: 20, insets: [11.5, 13.6] },
];

/** Steam engines, with goods wagons or coaches of their time. */
export const CHINA_STEAM: TrainType[] = [
  {
    id: 'qj',
    name: 'QJ 前进型',
    family: '蒸汽机车',
    since: 1956,
    maxSpeedKmh: 80,
    scale: 160,
    about: '干线货运的主力，靠五对一米半的动轮拉重车，1956 到 1988 年造了四千七百多台。内蒙古的集通铁路一直用到 2005 年 12 月。',
    gap: 2.4,
    cars: { min: 2, max: 2 + MOST_WAGONS, usual: 7 },
    liveries: [
      { id: '6200', name: '前进 6200', body: '#36456a', number: 6200, depot: '沈局沈段' },
      { id: '1043', name: '前进 1043“青年号”', body: '#a83f33', number: 1043, depot: '沈局沈段', mate: { livery: '6200' } },
    ],
    // the wagons that were about while it was at work
    ...hauling(QJ, 0, CHINA_WAGONS, mixed([
      ['gondola', 1], ['gondola', 4], ['boxcar', 3], ['boxcar', 7], ['timber', 5], ['tank-black', 6], ['boxcar', 8], ['gondola', 9], ['gondola', 10],
    ], ['caboose', 2])),
    pairs: { engine: 2, gap: 0 },
  },
  {
    id: 'rm',
    name: 'RM 人民型',
    family: '蒸汽机车',
    since: 1958,
    maxSpeedKmh: 110,
    scale: 160,
    about: '四方机车厂造的客运机车，1958 到 1966 年共 258 台，动轮直径 1.75 米，时速 110 公里。不少零件能和建设型货运机车互换。',
    gap: 2.4,
    cars: { min: 2, max: 2 + MOST_COACHES, usual: 6 },
    liveries: [
      { id: '1257', name: '人民 1257', body: '#7d6c34', from: '北京', to: '哈尔滨', home: '哈局哈段', number: 1257 },
      { id: '1091', name: '人民 1091', body: '#3f5a3a', from: '北京', to: '哈尔滨', home: '哈局哈段', number: 1091 },
    ],
    ...withCoaches(RM, 0, 'green22', [
      ['seat', 1], ['seat', 2], ['seat', 4], ['seat', 7], ['seat', 9], ['seat', 11], ['seat', 13], ['seat', 15], ['seat', 17], ['seat', 19], ['seat', 21], ['seat', 23],
      ['sleeper', 3], ['sleeper', 5], ['sleeper', 8], ['sleeper', 10], ['sleeper', 12], ['sleeper', 14], ['sleeper', 16], ['sleeper', 18], ['sleeper', 20], ['sleeper', 22], ['sleeper', 24], ['seat', 6],
    ]),
  },
];
