import { MOST_WAGONS, hauling } from '../goods';
import { type TrainType, type Unit, turnRound } from '../kinds';
import { LONG_HAUL, MOST_COACHES, withCoaches } from './coaches';
import { CHINA_WAGONS, mixed } from './wagons';

const DF4B: Unit = { model: 'engine', length: 128.3, width: 20.7, insets: [26.65, 26.65] };
const DF4D: Unit = { model: 'engine', length: 129.1, width: 20.7, insets: [27.05, 27.05] };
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
    cars: { min: 1, max: 1 + MOST_WAGONS, usual: 7 },
    liveries: [{ id: 'green', name: '绿色', body: '#1c5b41', number: 9233, depot: '京局怀段' }],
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
    cars: { min: 1, usual: 6, ...LONG_HAUL },
    liveries: [{ id: 'orange', name: '橘红色', body: '#e0341c', from: '北京', to: '哈尔滨', home: '京局京段', number: 2658, depot: '宁局邕段' }],
    ...withCoaches([DF4B], 3.6, 'green22'),
  },
  {
    id: 'df4d',
    name: 'DF4D 东风4D型客运',
    family: '内燃机车',
    since: 1996,
    maxSpeedKmh: 145,
    scale: 160,
    about: '大连厂为 1997 年 4 月 1 日的铁路第一次大提速赶制的客运机车，1996 年底造出第一台，开行前交付了 50 台。3001 号起的准高速型换了转向架，最高时速从 145 公里提到 170 公里，涂装也不同，车迷分别叫它们“老虎”和“花老虎”。',
    gap: 2.8,
    cars: { min: 1, usual: 6, ...LONG_HAUL },
    liveries: [
      { id: 'tiger', name: '老虎', body: '#7c2638', number: 156 },
      { id: 'flower', name: '花老虎', body: '#762436', number: 3004 },
    ],
    ...withCoaches([DF4D], 2.8, 'green25'),
  },
  {
    id: 'df4dh',
    name: 'DF4D 东风4D型货运',
    family: '内燃机车',
    since: 1998,
    maxSpeedKmh: 100,
    scale: 160,
    about: '在客运型的基础上改了牵引齿轮的传动比，起动更有力，最高时速 100 公里，还能两台重联。车身上半奶黄、下半天蓝，车迷按这两种颜色给它起了个外号，叫“乌克兰”。',
    gap: 2.8,
    cars: { min: 1, max: 1 + MOST_WAGONS, usual: 7 },
    liveries: [{ id: 'blue', name: '乌克兰', body: '#2b84b8', number: 4204 }],
    ...hauling([DF4D], 2.8, CHINA_WAGONS, mixed([
      ['gondola', 9], ['gondola', 10], ['gondola', 11], ['boxcar', 1], ['boxcar', 6], ['tank-black', 2], ['tank', 7], ['hopper-blue', 8], ['flat-2', 3], ['machines', 5], ['timber', 4],
    ])),
    pairs: { engine: 1, gap: 2.8 },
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
    cars: { min: 1, usual: 5, ...LONG_HAUL },
    liveries: [
      { id: 'cream', name: '米色 深蓝', body: '#1f4382', from: '北京', to: '西安', home: '西局西段', number: 21, depot: '广铁广段' },
      { id: 'white', name: '白色 蓝色', body: '#1541ae', from: '北京', to: '西安', home: '西局西段', number: 417, depot: '京局京段' },
    ],
    ...withCoaches([DF11], 2.5, 'red25'),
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
    cars: { min: 2, max: 2 + MOST_COACHES, usual: 6, runs: [{ cars: 20, note: '直达特快满编，机车后面 18 节' }] },
    liveries: [{ id: 'blue', name: '白色 蓝色', body: '#0a4fe4', from: '北京', to: '上海', home: '上局沪段', number: 57, depot: '京局京段' }],
    ...withCoaches([DF11G, turnRound({ ...DF11G, model: 'engine-b' })], 0.6, 'white25', [
      ['soft', 1], ['soft', 3], ['soft', 5], ['soft', 7], ['soft', 9], ['soft', 11], ['soft', 13], ['soft', 15], ['soft', 19], ['soft', 21], ['soft', 23],
      ['sleeper', 2], ['sleeper', 4], ['sleeper', 6], ['sleeper', 8], ['sleeper', 10], ['sleeper', 12], ['sleeper', 14], ['sleeper', 16], ['sleeper', 17], ['sleeper', 18], ['sleeper', 20], ['sleeper', 22], ['sleeper', 24],
    ]),
  },
];
