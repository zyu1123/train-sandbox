import { MOST_WAGONS, hauling } from '../goods';
import type { TrainType } from '../kinds';
import { LONG_HAUL, withCoaches } from './coaches';
import { CHINA_WAGONS, mixed } from './wagons';

/** Electric engines of the Shaoshan family, with goods wagons or coaches of their time. */
export const CLASSIC: TrainType[] = [
  {
    id: 'ss1',
    name: 'SS1 韶山1型',
    family: '电力机车',
    since: 1968,
    maxSpeedKmh: 90,
    scale: 160,
    about: '由苏联的 VL60 一步步改出来的第一代国产干线电力机车，1958 年试制，1968 年定名韶山1型，前后共造 826 台。车迷按谐音叫它“芍药”。',
    gap: 6.05,
    cars: { min: 1, max: 1 + MOST_WAGONS, usual: 7 },
    liveries: [
      { id: 'tangshan', name: '京局唐段', body: '#33594f', number: 1249, depot: '京局唐段' },
      { id: 'taiyuan', name: '太局太段', body: '#3a7f6a', number: 681, depot: '太局太段' },
    ],
    ...hauling([{ model: 'engine', length: 121.25, width: 19.5, insets: [28.3, 28.3] }], 6.05, CHINA_WAGONS, mixed([
      ['gondola', 1], ['gondola', 4], ['tank', 2], ['tank', 6], ['boxcar', 3], ['flat-0', 5], ['flat-1', 7], ['gondola', 8], ['boxcar', 9], ['tank', 10], ['gondola', 11],
    ])),
    pairs: { engine: 1, gap: 6.05 },
  },
  {
    id: 'ss8',
    name: 'SS8 韶山8型',
    family: '电力机车',
    since: 1995,
    maxSpeedKmh: 170,
    scale: 160,
    about: '1998 年 6 月 24 日，0001 号在京广线许昌至小商桥间跑到时速 240 公里。广州到九龙的直通车后来也由它牵引。',
    gap: 5.2,
    cars: { min: 1, usual: 5, ...LONG_HAUL },
    liveries: [
      { id: 'beijing', name: '京局京段', body: '#55a3d3', from: '北京', to: '广州', home: '京局京段', number: 41, depot: '京局京段' },
      { id: 'guangzhou', name: '广铁广段', body: '#74c0e8', from: '北京', to: '广州', home: '广铁广段', number: 1, depot: '广铁广段' },
    ],
    ...withCoaches([{ model: 'engine', length: 104.3, width: 19.4, insets: [24.03, 24.03] }], 5.2, 'blue25'),
  },
  {
    id: 'ss9',
    name: 'SS9G 韶山9型',
    family: '电力机车',
    since: 2002,
    maxSpeedKmh: 170,
    scale: 160,
    about: '2002 年起生产的改进型，换了圆角斜面的新车头，车迷取谐音叫它“烧酒”。车顶两端原有整流罩，后来全部拆掉，没了罩子的车又叫“砍头酒”。',
    gap: 2.52,
    cars: { min: 1, usual: 5, ...LONG_HAUL },
    liveries: [
      { id: 'guangzhou', name: '带整流罩', body: '#bb3a3b', from: '北京', to: '上海', home: '广铁广段', number: 196, depot: '广铁广段' },
      { id: 'shenyang', name: '砍头酒', body: '#c5433c', from: '北京', to: '上海', home: '沈局沈段', number: 119, depot: '沈局沈段' },
    ],
    ...withCoaches([{ model: 'engine', length: 136.33, width: 19.4, insets: [31.9, 31.9] }], 2.52, 'white25'),
  },
];
