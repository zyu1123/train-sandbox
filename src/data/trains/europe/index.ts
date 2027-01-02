import { type Wagon, coaching, ranked } from '../goods';
import type { TrainType, Unit } from '../kinds';

/** The engine from its buffers to the end of its floor, and its tender from there to the buffers behind. */
const IVH: Unit[] = [
  { model: 'engine', length: 95.45, width: 19.6, insets: [36.05, 32.15], trucks: [18.44, 88.19], gap: 0 },
  { model: 'tender', length: 48.6, width: 19.1, insets: [12.75, 15.8] },
];

/** A coach of the Rheingold over its buffers, which touch those of the next one. */
const coach = (model: string, name: string, detail: string): Wagon => ({ name, detail, siding: '金色莱茵', models: [model], shape: { length: 146.9, width: 18.5, insets: [23.25, 23.25], gap: 0.2 }, last: 'same' });
const COACHES = [coach('a', '一等车', 'SA4ü'), coach('ak', '一等厨房车', 'SA4üK'), coach('b', '二等车', 'SB4ü'), coach('bk', '二等厨房车', 'SB4üK'), coach('van', '行李车', 'SP4ü')];
/** The order in which they follow the engine: between two vans the second class and the first, in pairs of which one has the kitchen. */
const RHEINGOLD = ['van', 'b', 'bk', 'a', 'ak', 'van'].map((model, i) => [model, i + 1] as const);

/** What all the engines of the class have in common. They come with the Rheingold, whose coaches can be taken off one by one and put back in any order. */
const CLASS = {
  family: '蒸汽机车',
  since: 1918,
  lanterns: true,
  works: [22, 10],
  names: { engine: '机车', tender: '煤水车', van: '行李车', a: '一等车', ak: '一等厨房车', b: '二等车', bk: '二等厨房车' },
  saloons: ['a', 'ak', 'b', 'bk'],
  maxSpeedKmh: 140,
  scale: 160,
  gap: 0.8,
  cars: { min: IVH.length, max: IVH.length + RHEINGOLD.length, usual: IVH.length + RHEINGOLD.length, engine: IVH.length },
  ...coaching(IVH, 0.2, COACHES, [ranked('图定编组', RHEINGOLD)]),
  extras: ['fire', 'cab', 'gear', 'folk'],
} satisfies Partial<TrainType>;

/** The engines of Baden, which are at 1:160. */
export const BADEN: TrainType[] = [
  {
    ...CLASS,
    id: 'ivh',
    name: '金色莱茵 IVh',
    about: '慕尼黑马菲工厂为巴登大公国铁路造的四缸复胀式快车机车，就是后来的 18.3 型，1918 到 1920 年共 20 台。动轮直径 2.1 米，专跑莱茵河谷的平坦干线，1928 年起牵引“金色莱茵”号：紫色和奶油色的豪华客车，高背沙发椅，每张桌上一盏台灯。客车可以一节一节摘掉，也可以随意重排。1002 号照 Trix 22182 模型的样子：车身蓝得浅一些，烟囱也是蓝的，气泵、管路和扶手是黑的，号码写在黑底牌上。',
    liveries: [
      { id: '1013', name: '巴登蓝 1013', body: '#34508f', number: 1013 },
      { id: '1002', name: '浅蓝 1002', body: '#3f5794', number: 1002 },
    ],
  },
];
