import { MOST_WAGONS, hauling } from '../goods';
import { type TrainType, type Unit, turnRound } from '../kinds';
import { LONG_HAUL, withCoaches } from './coaches';
import { CHINA_WAGONS, HEAVY } from './wagons';

const HXD3D: Unit = { model: 'engine', length: 137.8, width: 19.4, insets: [30.2, 30.2] };
const HXD1D: Unit = { model: 'engine', length: 136.3, width: 19.4, insets: [30.88, 30.88] };

/** Half of an HXD1. The other half is the same turned round, close behind it. */
const HXD1: Unit = { model: 'half-a', length: 108.95, width: 19.5, insets: [25.4, 27], gap: 0.5 };

/** The electric engines of today. */
export const MODERN: TrainType[] = [
  {
    id: 'hxd3d',
    name: 'HXD3D 和谐3D型',
    family: '电力机车',
    since: 2014,
    maxSpeedKmh: 160,
    scale: 160,
    about: '六轴的客运机车，额定功率 7200 千瓦。一身红漆，车迷叫它“番茄”。',
    gap: 5.9,
    cars: { min: 1, usual: 5, ...LONG_HAUL },
    liveries: [{ id: 'red', name: '红色', body: '#a9242f', from: '北京', to: '哈尔滨', home: '哈局哈段', number: 250, depot: '京局京段' }],
    ...withCoaches([HXD3D], 5.9, 'green25'),
  },
  {
    id: 'hxd1d',
    name: 'HXD1D 和谐1D型',
    family: '电力机车',
    since: 2013,
    maxSpeedKmh: 160,
    scale: 160,
    about: '株洲造的六轴客运机车，持续功率 7200 千瓦，2012 年造出第一台。一身大红，车迷叫它“大红枣”。',
    gap: 4,
    cars: { min: 1, usual: 5, ...LONG_HAUL },
    liveries: [{ id: 'red', name: '红色', body: '#ac2834', number: 174 }],
    ...withCoaches([HXD1D], 4, 'green25'),
  },
  {
    id: 'hxd1',
    name: 'HXD1 和谐1型',
    family: '电力机车',
    since: 2007,
    maxSpeedKmh: 120,
    scale: 160,
    about: '两节同样的四轴机车背靠背连成一台，持续功率 9600 千瓦。大秦铁路上两万吨的运煤列车，有两台就拉得动。',
    gap: 6.9,
    cars: { min: 2, max: 2 + MOST_WAGONS, usual: 7, runs: [{ cars: 107, note: '大秦线的万吨列车，机车后面 105 节 C80' }] },
    liveries: [{ id: 'daqin', name: '太局湖段', body: '#33609c', number: 16, depot: '太局湖段' }],
    ...hauling([HXD1, turnRound({ ...HXD1, model: 'half-b' })], 2.3, CHINA_WAGONS, HEAVY),
    pairs: { engine: 2, gap: 5.75 },
  },
];
