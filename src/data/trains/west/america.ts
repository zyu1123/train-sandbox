import { MOST_WAGONS, hauling } from '../goods';
import { type Order, type TrainType, type Unit, lampsOn, multipleUnit, picked, turnRound } from '../kinds';
import { US_MODERN, US_MODERN_TRAINS } from './us-modern';
import { US_MAKE_UPS, US_WAGONS } from './us-wagons';

/** The two ends of an F7 are not alike: its front truck stands further from the coupler. The one without a cab is a little shorter. */
const F7A = { length: 93.52, width: 18.74, insets: [18.82, 17.55] } as const;
const F7B = { length: 92.25, width: 18.74, insets: [17.55, 17.55] } as const;

/** Coaches of 85 feet over the couplers, and two that were not as long. */
const COACH = { length: 158.93, width: 19.06, insets: [22.79, 22.79] } as const;
const BAGGAGE = { ...COACH, length: 118.6 } as const;
const OBSERVATION = { ...COACH, length: 148.7 } as const;

/** The engines of the F7 and what they pulled, with a number that says from which length of the train on a vehicle is there. */
const TRAIN_F7: Order = [
  ['engine', 1], ['second-b', 6], ['second-b', 12], ['second-l', 13], ['baggage', 5], ['sleeper', 7], ['sleeper', 9], ['sleeper', 14], ['sleeper', 16], ['sleeper', 18], ['sleeper', 20],
  ['dome', 3], ['diner', 4], ['sleeper', 8], ['sleeper', 10], ['sleeper', 11], ['sleeper', 15], ['sleeper', 17], ['sleeper', 19], ['observation', 2],
];
const F7_SHAPES: Record<string, Omit<Unit, 'model'>> = { engine: F7A, 'second-b': F7B, 'second-l': F7A, baggage: BAGGAGE, observation: OBSERVATION };

/** A GG1 stands on six groups of wheels; its body turns as if it had pivots in between. */
const GG1 = { model: 'engine', length: 148.45, width: 19.72, insets: [31.225, 31.225], trucks: [16.125, 51.685, 96.765, 132.325] } satisfies Unit;

/** Its coaches of riveted steel, 80 feet long; the diner is a little longer, and the baggage car much shorter. The last coach has its lamps on. */
const RIVETED = { length: 150, width: 18.97, insets: [21.42, 21.42] } as const;
const RIVETED_SHAPES: Record<string, Omit<Unit, 'model'>> = { engine: GG1, diner: { ...RIVETED, length: 153.8, insets: [23.32, 23.32] }, baggage: { ...RIVETED, length: 118.17, insets: [17.175, 17.175] } };
const TRAIN_GG1: Order = [
  ['engine', 1], ['baggage', 4], ['baggage', 10], ['coach', 6], ['round', 3], ['round', 9], ['coach', 15], ['round', 16], ['diner', 5], ['coach', 7], ['round', 8], ['coach', 11], ['round', 12],
  ['coach', 13], ['round', 14], ['coach', 17], ['round', 18], ['coach', 2],
];

/** One P42, and what it pulls across the West, with a number that says from which length of the train on each coach is there. */
const P42: Unit = { model: 'engine', length: 129.6, width: 19.05, insets: [24.06, 23.24] };
const SUPERLINER = { length: 158.93, width: 19.36, insets: [22.79, 22.79] } as const;
const TRAIN_P42: Order = [
  ['baggage', 4], ['sleeper', 5], ['sleeper', 8], ['sleeper', 10], ['sleeper', 12], ['lounge', 3], ['coach', 2], ['coach', 6], ['coach', 7], ['coach', 9], ['coach', 11], ['coach', 13], ['coach', 14],
];

/** The SD70ACe, which stands on the middle axles of its trucks, and the second one of a train, which runs backwards. */
const SD70: Unit = { model: 'engine', length: 135, width: 19.54, insets: [22.3, 22.3] };
const SD70_BACK = turnRound({ ...SD70, model: 'second' });

/** The two engines of a Big Boy with the boiler over both of them, and the tender. */
const BIG_BOY: Unit[] = [
  { model: 'engine-front', length: 73.2, width: 20.9, insets: [34.06, 4.37], trucks: [18.185], gap: -51 },
  { model: 'engine', length: 140.5, width: 20.96, insets: [35, 37.5], gap: -88 },
  { model: 'engine-rear', length: 86.5, width: 20.4, insets: [14.6, 37.13], trucks: [69.47], gap: 2.5 },
  { model: 'tender', length: 86.8, width: 21, insets: [16, 34.33] },
];

/** GS-4 with its tender, and coaches of 79 feet and of 66: two of these rest on one truck between them, which belongs to the first. */
const GS4: Unit = { model: 'engine', length: 117.5, width: 20.2, insets: [30.8, 41.9], trucks: [17.75, 96.35] };
const GS4_TENDER: Unit = { model: 'tender', length: 87.8, width: 20.2, insets: [20.75, 17.4] };
const COAST = { length: 147.8, width: 19.06, insets: [22.79, 22.79] } as const;
const TWIN = { length: 122.3, width: 19.06, insets: [22.79, -1.9] } as const;
const TWINS: Unit[] = [{ model: 'twin', ...TWIN, gap: 3.8 }, turnRound({ model: 'twin-second', ...TWIN })];

/** The train of 1941 without its diner: longer ones have more of the articulated pairs, and one more coach where the number asks for it. */
function trainGs4(count: number): Unit[] {
  const single = (model: string, from: number): Unit[] => (count >= from ? [{ model, ...COAST }] : []);
  const [combine, tavern, parlor] = [single('combine', 7), single('tavern', 7), single('parlor', 8)];
  const rest = count - 3 - combine.length - tavern.length - parlor.length;
  const pairs = Array.from({ length: Math.floor(rest / 2) }, () => TWINS).flat();
  return [GS4, GS4_TENDER, ...combine, ...pairs, ...(rest % 2 ? single('chair', 1) : []), ...tavern, ...parlor, turnRound({ model: 'lounge', ...COAST })];
}

/** The streamlined Hudson with its tender. The truck under its firebox has wheels of two sizes and is made of two. */
const J3A: Unit = { model: 'engine', length: 102.5, width: 20, insets: [32.5, 38], trucks: [18.9, 77.8, 88.6] };
const J3A_TENDER: Unit = { model: 'tender', length: 77.1, width: 20, insets: [16, 20.05] };
/** The sleepers in front of its diner and those behind it, in the order in which a longer train gets them. */
const SLEEPERS = { front: ['roomettes', 'mixed', 'mixed', 'bedrooms', 'roomettes', 'mixed', 'bedrooms'], rear: ['bedrooms', 'mixed', 'bedrooms', 'roomettes', 'mixed', 'bedrooms'] };

/** The train of 1938 without its second lounge and one kind of sleeper: mail and luggage in front, a diner in the middle of the sleepers, and the round end. */
function trainJ3a(count: number): Unit[] {
  const [mail, diner] = [count > 4 ? ['mail'] : [], count > 5 ? ['diner'] : []];
  const rest = count - 3 - mail.length - diner.length;
  const coaches = [...mail, ...SLEEPERS.front.slice(0, Math.ceil(rest / 2)), ...diner, ...SLEEPERS.rear.slice(0, Math.floor(rest / 2))];
  return [J3A, J3A_TENDER, ...coaches.map((model): Unit => ({ model, ...COACH })), turnRound({ model: 'observation', ...COACH })];
}

/** A power car of the first Acela, and its coaches from the first class at one end on, with a number that says from which length of the train on each is there. */
const ACELA_POWER: Unit = { model: 'cab', length: 130.4, width: 19.84, insets: [33.35, 29.9] };
const ACELA: Order = [['first', 3], ['business', 6], ['business', 7], ['cafe', 5], ['business', 8], ['<end', 4]];

/** The trains of the United States. */
export const AMERICA: TrainType[] = [
  {
    id: 'bigboy',
    name: '4014 大男孩',
    family: '蒸汽机车',
    since: 1941,
    maxSpeedKmh: 130,
    scale: 160,
    about: '1941 至 1944 年共造 25 台，一台锅炉下面装着前后两套各四对动轮，前面一套能随弯道转动，连煤水车长四十米。4014 号 2019 年修复，改烧重油后重新上线。',
    gap: 2.4,
    cars: { min: 4, max: 4 + MOST_WAGONS, usual: 13 },
    liveries: [{ id: '4014', name: '大男孩 4014', body: '#4b4844', number: 4014 }],
    extras: ['fire', 'cab', 'gear', 'folk'],
    ...hauling(BIG_BOY, 2.4, US_WAGONS, US_MAKE_UPS),
  },
  {
    id: 'f7',
    name: 'F7 红银战帽',
    family: '内燃机车',
    since: 1949,
    maxSpeedKmh: 160,
    scale: 160,
    about: '1949 年起制造的干线柴油机车，每节 1500 马力，有驾驶室的 A 型和没有驾驶室的 B 型连在一起跑。红、黄、银三色的“战帽”涂装 1937 年起就用在芝加哥到洛杉矶的特快上，后面挂的是不锈钢客车，最后一节是圆尾的瞭望车。',
    gap: 3,
    cars: { min: 2, max: 20, usual: 7 },
    liveries: [{ id: 'red', name: '红银', body: '#c4332e', number: 347 }],
    // the second cab looks backwards, and so does the round end of the last coach
    units: (count) => picked(TRAIN_F7, count).map((model) => {
      const unit: Unit = { model, ...(F7_SHAPES[model] ?? COACH) };
      return model === 'second-l' || model === 'observation' ? turnRound(unit) : unit;
    }),
  },
  {
    id: 'gg1',
    name: 'GG1 流线型电机',
    family: '电力机车',
    since: 1934,
    maxSpeedKmh: 160,
    scale: 160,
    about: '1934 到 1943 年共造了 139 台，牵引纽约、费城和华盛顿之间的客车，光滑的焊接车壳上画着五条金线。两个司机室背靠背放在车身中部，两头都能开；车架分成前后两半，用球铰连在一起，长长的车身也能过急弯。',
    gap: 3,
    cars: { min: 2, max: 18, usual: 6 },
    liveries: [
      { id: 'green', name: '深绿金线', body: '#1f342b', number: 4935 },
      { id: 'tuscan', name: '暗红金线', body: '#6c2c2b', number: 4913 },
    ],
    units: (count) => lampsOn(picked(TRAIN_GG1, count).map((model) => ({ ...(RIVETED_SHAPES[model] ?? RIVETED), model }))),
    lamps: true,
  },
  {
    id: 'gs4',
    name: 'GS4 日光号',
    family: '蒸汽机车',
    since: 1941,
    maxSpeedKmh: 193,
    scale: 160,
    about: '1941 年起交付的 4-8-4 客运蒸汽机车，动轮直径 2.03 米，烧油，锅炉顶上罩着长长的流线罩，红橙两色的色带从裙板经过油水车一直连到客车。它牵引往返旧金山和洛杉矶的日间特快，编组里有两节共用一个转向架的铰接客车，末尾是圆尾的瞭望车。',
    gap: 3,
    cars: { min: 3, max: 20, usual: 7 },
    liveries: [{ id: '4449', name: '红橙黑', body: '#df7831', number: 4449 }],
    units: trainGs4,
  },
  {
    id: 'j3a',
    name: 'J3a 哈德逊',
    family: '蒸汽机车',
    since: 1938,
    maxSpeedKmh: 177,
    scale: 160,
    about: '1938 年的 4-6-4 客运蒸汽机车，动轮直径 2.01 米。同型 50 台里的最后 10 台由亨利·德雷夫斯设计流线外壳，圆弹头似的车头正中竖着一道鳍。它牵引纽约到芝加哥的夜行特快，1546 公里走 16 小时，末尾是圆尾的瞭望车。',
    gap: 3,
    cars: { min: 3, max: 18, usual: 8 },
    liveries: [{ id: '5453', name: '双色灰', body: '#aeb2b0', number: 5453 }],
    units: trainJ3a,
    // its coupler is behind the shell in front
    ends: [-1.9, 3],
  },
  {
    id: 'p42',
    name: 'P42 双层长途客车',
    family: '内燃机车',
    since: 1996,
    maxSpeedKmh: 177,
    scale: 160,
    about: '1996 年起交付的客运柴油机车，4250 马力，车体和车架焊成一个整体，折线形的车头很好认。在美国西部，它常常两台一起牵引双层的不锈钢长途客车，旅客在上层穿过车厢，观景车的弧形玻璃一直伸到车顶。',
    gap: 3,
    cars: { min: 1, max: 14, usual: 7 },
    liveries: [
      { id: 'wave', name: '蓝银波浪', body: '#30608f', number: 41, mate: { number: 39 } },
      { id: 'stripes', name: '红白蓝条纹', body: '#c03d37', number: 145, mate: { livery: 'wave', number: 88 } },
    ],
    units: (count) => [P42, ...lampsOn(picked(TRAIN_P42, count).map((model) => ({ model, ...SUPERLINER })))],
    pairs: { engine: 1, gap: 3 },
    lamps: true,
  },
  {
    id: 'acela',
    name: 'Acela 特快',
    family: '高速列车',
    since: 2000,
    maxSpeedKmh: 241,
    scale: 160,
    about: '2000 年 12 月开始运营，跑波士顿到华盛顿的东北走廊，最高时速 241 公里。两头各一节动力车，中间六节车厢；这条线弯道多，车厢过弯时会主动倾斜，所以车体两侧往里收。',
    gap: 4.4,
    tilt: 4.2,
    cars: { min: 2, max: 8, usual: 6, runs: [{ cars: 8 }] },
    liveries: [{ id: 'silver', name: '银蓝', body: '#356b9e', number: 2034 }],
    units: multipleUnit(ACELA_POWER, { length: 162.1, width: 19.76, insets: [24.4, 24.4] }, (count) => picked(ACELA, count), () => ({ ...ACELA_POWER, model: 'cab-next' })),
  },
  {
    id: 'sd70',
    name: 'SD70 重载货运机车',
    family: '内燃机车',
    since: 2003,
    maxSpeedKmh: 113,
    scale: 160,
    about: 'SD70ACe，EMD 2003 年推出的六轴货运柴油机车，16 缸二冲程柴油机发电，交流电机驱动，功率 4300 马力。又长又重的货物列车一般由两三台机车一起拉，后面的机车常常倒着挂。',
    gap: 6.45,
    cars: { min: 2, max: 2 + MOST_WAGONS, usual: 8 },
    liveries: [
      { id: 'yellow', name: '黄灰', body: '#dba73a', number: 8444 },
      { id: 'orange', name: '橙黑', body: '#de6434', number: 9211 },
    ],
    ...hauling([SD70, SD70_BACK], 6.45, US_MODERN, US_MODERN_TRAINS),
  },
];
