import { hauling } from '../goods';
import { type TrainType, type Unit, turnRound } from '../kinds';
import { withCoaches } from './coaches';
import { CHINA_WAGONS, mixed } from './wagons';

const DF4B: Unit = { model: 'engine', length: 128.3, width: 20.7, insets: [26.65, 26.65] };
const DF11: Unit = { model: 'engine', length: 130.3, width: 20.7, insets: [27.8, 27.8] };

/** Two engines with a cab at one end each, close together back to back. */
const DF11G: Unit = { model: 'engine', length: 134.8, width: 20.7, insets: [31.25, 25.45], gap: 7.3 };

/** Diesel engines, with goods wagons or coaches of their time. */
export const CHINA_DIESEL: TrainType[] = [
  {
    id: 'df4b',
    name: 'DF4B 东风4型货运',
    family: '内燃机车',
    since: 1982,
    maxSpeedKmh: 100,
    scale: 160,
    about: '1982 年问世，前后造了四千五百多台，是中国铁路上产量最多、用得最广的内燃机车。货运型漆成绿色，配一条浅色带，车迷叫它“西瓜”。',
    gap: 3.6,
    cars: { min: 1, max: 12, usual: 7 },
    liveries: [{ id: 'green', name: '绿色', body: '#1c5b41', number: 9233 }],
    ...hauling([DF4B], 3.6, CHINA_WAGONS, mixed([
      ['boxcar', 2], ['boxcar', 7], ['tank', 1], ['tank-black', 3], ['tank', 8], ['flat-2', 4], ['timber', 5], ['machines', 6], ['hopper-blue', 9], ['gondola', 10], ['gondola', 11],
    ])),
    pairs: { engine: 1, gap: 3.6 },
  },
  {
    id: 'df4bk',
    name: 'DF4B 东风4型客运',
    family: '内燃机车',
    since: 1986,
    maxSpeedKmh: 120,
    scale: 160,
    about: '东风4B 的客运型，1986 年底造出第一台。改了牵引齿轮的传动比，最高时速从 100 公里提到 120 公里。车身橘红，车迷叫它“橘子”。',
    gap: 3.6,
    cars: { min: 1, max: 8, usual: 6 },
    liveries: [{ id: 'orange', name: '橘红色', body: '#e0341c', number: 2658 }],
    units: withCoaches([DF4B], 3.6, 22, [['seat', 1], ['seat', 3], ['seat', 5], ['sleeper', 2], ['sleeper', 4], ['sleeper', 6], ['seat', 7]]),
  },
  {
    id: 'df11',
    name: 'DF11 东风11型',
    family: '内燃机车',
    since: 1992,
    maxSpeedKmh: 170,
    scale: 160,
    about: '为广深准高速铁路研制的客运机车，1992 年造出第一台。1994 年 4 月在北京环行铁道跑到时速 183 公里，是当时中国铁路的最高纪录。车迷叫它“狮子”。',
    gap: 2.5,
    cars: { min: 1, max: 8, usual: 5 },
    liveries: [
      { id: 'cream', name: '米色 深蓝', body: '#1f4382', number: 21 },
      { id: 'white', name: '白色 蓝色', body: '#1541ae', number: 417 },
    ],
    units: withCoaches([DF11], 2.5, 25, [['power', 1], ['seat', 2], ['seat', 5], ['diner', 4], ['sleeper', 3], ['sleeper', 6], ['sleeper', 7]]),
  },
  {
    id: 'df11g',
    name: 'DF11G 东风11G型',
    family: '内燃机车',
    since: 2003,
    maxSpeedKmh: 170,
    scale: 160,
    about: '两节单司机室的机车背靠背连成一组，2004 年起牵引直达特快，从北京到杭州一千六百多公里不换机车，还给客车供电。“直达特快”的拼音缩写 ZT 正好也是“猪头”，车头又长得像，车迷就这么叫它。',
    gap: 0.6,
    cars: { min: 2, max: 9, usual: 6 },
    liveries: [{ id: 'blue', name: '白色 蓝色', body: '#0a4fe4', number: 57 }],
    units: withCoaches([DF11G, turnRound({ ...DF11G, model: 'engine-b' })], 0.6, 25, [
      ['soft', 1], ['soft', 3], ['soft', 5], ['soft', 7], ['sleeper', 2], ['sleeper', 4], ['sleeper', 6],
    ]),
  },
];
