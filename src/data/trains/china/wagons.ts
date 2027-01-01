import { type MakeUp, type Ranked, type Siding, type Wagon, block, ranked } from '../goods';

/** A flat wagon with something on it. */
const flat = (name: string, siding: Siding, model: string, load?: string): Wagon => ({ name, detail: load ? `NX17BT · ${load}` : 'NX17BT', siding, models: [model], shape: { length: 96.2, width: 19.6, insets: [14, 14], gap: 5.9 } });

/** The goods wagons of China. Lengths are those of the bodies; the gaps are what the couplers leave between them. */
export const CHINA_WAGONS: Wagon[] = [
  { name: '敞车', detail: 'C64K · 煤', siding: '货车', models: ['gondola'], shape: { length: 78.1, width: 20.1, insets: [11.85, 11.85], gap: 5.9 } },
  { name: '运煤专用敞车', detail: 'C80 · 煤', siding: '货车', models: ['c80'], shape: { length: 68.1, width: 19.9, insets: [8.43, 8.43], gap: 6.9 } },
  { name: '煤炭漏斗车', detail: 'KM70、K18 · 煤', siding: '货车', models: ['hopper-blue', 'hopper-black'], shape: { length: 84.1, width: 20.2, insets: [9.25, 9.25], gap: 5.9 } },
  { name: '轻油罐车', detail: 'GQ70 · 汽油', siding: '货车', models: ['tank'], shape: { length: 70.4, width: 21, insets: [10.2, 10.2], gap: 5.9 } },
  { name: '粘油罐车', detail: 'G17BK · 重油', siding: '货车', models: ['tank-black'], shape: { length: 69, width: 19, insets: [11.7, 11.7], gap: 5.9 } },
  { name: '化工罐车', detail: 'GHK · 化工原料', siding: '货车', models: ['tank-silver'], shape: { length: 69, width: 19, insets: [11.7, 11.7], gap: 5.9 } },
  { name: '棚车', detail: 'P64K', siding: '货车', models: ['boxcar'], shape: { length: 96.9, width: 20.4, insets: [11.9, 11.9], gap: 5.8 } },
  { name: '集装箱平车', detail: 'X70', siding: '货车', models: ['flat-2', 'flat-0', 'flat-1'], shape: { length: 78.1, width: 18.8, insets: [10.9, 10.9], gap: 6.1 } },
  flat('木材平车', '货车', 'timber', '原木'),
  flat('机械平车', '货车', 'machines', '推土机'),
  { name: '守车', detail: 'S13', siding: '货车', models: ['caboose'], shape: { length: 56.4, width: 21.2, insets: [13.6, 13.6], gap: 5.8 }, closes: true },
  flat('坦克与吉普', '军列', 'army-tank'),
  flat('装甲车', '军列', 'army-carrier'),
  flat('卡车与火炮', '军列', 'army-lorry'),
  flat('军需物资', '军列', 'army-stores', '盖着篷布'),
  { name: '兵员客车', detail: 'YZ22 硬座车', siding: '军列', models: ['army-coach'], shape: { length: 147.5, width: 19.4, insets: [20.6, 20.6], gap: 5.9 } },
];

const OIL = block('石油列车', ['tank']);
const COAL = block('运煤列车', ['gondola']);
const HEAVY_COAL = block('重载运煤', ['c80']);
const BOXES = block('集装箱列车', ['flat-2', 'flat-0', 'flat-1']);
const ARMY = ranked('军列', [
  ['army-coach', 3], ['army-stores', 7], ['army-tank', 1], ['army-tank', 4], ['army-carrier', 2], ['army-carrier', 8], ['army-lorry', 5], ['army-lorry', 9], ['army-tank', 10], ['boxcar', 11],
], ['caboose', 6]);

/** What the engines of China come with, each with that first which it was best known for. */
export const mixed = (order: readonly Ranked[], van?: Ranked): MakeUp[] => [ranked('混编列车', order, van), OIL, COAL, BOXES, ARMY];
export const HEAVY: MakeUp[] = [HEAVY_COAL, COAL, OIL, BOXES, ARMY];
