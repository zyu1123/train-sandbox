import { type MakeUp, type Wagon, block, ranked } from '../goods';

/** A flat wagon with something of the army's on it. */
const army = (name: string, model: string, detail = 'チキ7000'): Wagon => ({ name, detail, siding: '军列', models: [model], shape: { length: 93.3, width: 18.8, insets: [12, 12], gap: 4.7 } });

/** The goods wagons of Japan. Lengths are those of the bodies; the gaps are what the couplers leave between them. */
export const JAPAN_WAGONS: Wagon[] = [
  { name: '集装箱车', detail: 'コキ106', siding: '货车', models: ['container-0', 'container-1', 'container-2', 'container-3'], shape: { length: 130.7, width: 17.6, insets: [18, 18], gap: 4.4 } },
  { name: '油罐车', detail: 'タキ1000 · 汽油', siding: '货车', models: ['taki-green', 'taki-blue'], shape: { length: 86.4, width: 19.7, insets: [12, 12], gap: 4.1 } },
  { name: '运煤车', detail: 'セキ8000 · 煤', siding: '货车', models: ['seki'], shape: { length: 53.7, width: 18.1, insets: [9.35, 9.35], gap: 6.3 } },
  { name: '棚车', detail: 'ワム80000', siding: '货车', models: ['wamu-brown', 'wamu-blue'], shape: { length: 59.3, width: 19.2, insets: [12, 12], gap: 5 } },
  { name: '敞车', detail: 'トキ25000 · 钢管', siding: '货车', models: ['toki-tubes', 'toki-sheet'], shape: { length: 89.3, width: 18.9, insets: [13.35, 13.35], gap: 5.3 } },
  { name: '木材车', detail: 'チキ7000 · 原木', siding: '货车', models: ['timber'], shape: { length: 93.3, width: 17.6, insets: [12, 12], gap: 4.7 } },
  { name: '汽车运输车', detail: 'ク5000 · 小汽车', siding: '货车', models: ['ku-orange', 'ku-tricolour'], shape: { length: 132.7, width: 19.5, insets: [19.5, 19.5], gap: 4 } },
  { name: '钢轨车', detail: 'チキ5500 · 钢轨', siding: '货车', models: ['rails'], shape: { length: 117.6, width: 17.4, insets: [11.95, 11.95], gap: 4.4 } },
  { name: '道砟车', detail: 'ホキ800 · 道砟', siding: '货车', models: ['hoki'], shape: { length: 80, width: 18.3, insets: [9.35, 9.35], gap: 5.3 } },
  { name: '守车', detail: 'ヨ8000', siding: '货车', models: ['yo'], shape: { length: 43.1, width: 17.7, insets: [8.55, 8.55], gap: 4.9 }, closes: true },
  army('坦克与吉普', 'army-tank'),
  army('装甲车', 'army-carrier'),
  army('卡车与火炮', 'army-lorry'),
  army('军需物资', 'army-stores', 'チキ7000 · 盖着篷布'),
  { name: '兵员客车', detail: 'オハ35', siding: '军列', models: ['army-coach'], shape: { length: 130, width: 18.7, insets: [18.3, 18.3], gap: 2.4 } },
];

const BOXES = block('集装箱列车', ['container-0', 'container-1', 'container-2', 'container-3']);
const MIXED = ranked('混编列车', [
  ['wamu-brown', 1], ['wamu-brown', 6], ['wamu-blue', 9], ['toki-sheet', 4], ['taki-green', 2], ['taki-blue', 8], ['timber', 3], ['toki-tubes', 7], ['ku-orange', 11], ['seki', 10],
], ['yo', 5]);
const OTHERS: MakeUp[] = [
  block('石油列车', ['taki-green', 'taki-green', 'taki-blue']),
  block('运煤列车', ['seki'], 'yo'),
  block('汽车列车', ['ku-orange', 'ku-tricolour']),
  ranked('工程列车', [
    ['rails', 2], ['rails', 3], ['rails', 7], ['hoki', 1], ['hoki', 4], ['hoki', 5], ['hoki', 8], ['hoki', 9], ['hoki', 10], ['hoki', 11],
  ], ['yo', 6]),
  ranked('军列', [
    ['army-coach', 3], ['army-stores', 7], ['army-tank', 1], ['army-tank', 4], ['army-carrier', 2], ['army-carrier', 8], ['army-lorry', 5], ['army-lorry', 9], ['army-tank', 10], ['wamu-brown', 11],
  ], ['yo', 6]),
];

/** What the engines of Japan come with, each with that first which it was best known for. */
export const BOXES_FIRST: MakeUp[] = [BOXES, MIXED, ...OTHERS];
export const MIXED_FIRST: MakeUp[] = [MIXED, BOXES, ...OTHERS];
