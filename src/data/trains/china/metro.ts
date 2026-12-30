import { type TrainType, type Unit, formed } from '../kinds';

const CAR = { length: 118.75, width: 17.5, insets: [20, 20] } as const;
/** The cars of an SFM04 in the order they run in, by the last figure of their numbers. */
const [M0, T0, M1, M2]: Unit[] = [2, 3, 4, 5].map((place) => ({ ...CAR, model: `mid${place}` }));
const cab = (place: number): Unit => ({ model: `cab${place}`, length: 120.1, width: 17.5, insets: [22, 19.4] });

/** A car of a DC01 between its cabs, by its kind and number: B has a pantograph, C has none. */
const between = (model: string): Unit => ({ model, length: 138.1, width: 18.8, insets: [20, 20] });
const end = (number: number): Unit => ({ model: `a-${number}`, length: 147.1, width: 18.8, insets: [29, 20] });
/** Set 101 as it was delivered, and the two cars that it was given when the trains grew to eight. */
const [B1, C1, B2, C2]: Unit[] = ['b-92022', 'c-92033', 'b-92042', 'c-92053'].map(between);
const [B3, C3]: Unit[] = ['b-93382', 'c-93393'].map(between);

/** Trains under the big cities. */
export const METRO: TrainType[] = [
  {
    id: 'sfm04',
    name: 'SFM04 型 北京地铁',
    family: '地铁',
    since: 2007,
    maxSpeedKmh: 80,
    scale: 160,
    about: '北京地铁 1 号线、八通线的不锈钢列车，这条线上第一批原装空调车，2007 年 11 月 6 日上线；乘客按车厢里半高的扶手柱叫它“杵子”。这一列是 2011 年续造的 SFM04A，从第三轨取电，所以车顶没有受电弓。',
    gap: 3.25,
    cars: { min: 2, max: 6, usual: 6, runs: [{ cars: 6 }] },
    liveries: [{ id: 'line1', name: '1 号线·八通线', body: '#b52f2c', blind: '环球度假区', number: 59 }],
    units: formed(cab(1), { 2: [], 3: [M0], 4: [M0, M2], 5: [M0, T0, M2], 6: [M0, T0, M1, M2] }, cab(6)),
  },
  {
    id: 'dc01',
    name: 'DC01 型 上海地铁',
    family: '地铁',
    since: 1993,
    maxSpeedKmh: 80,
    scale: 160,
    about: '上海地铁的第一种列车，西门子和 AEG 制造，1993 年 5 月 28 日随 1 号线徐家汇—锦江乐园段开通上线，16 列；车迷叫它们“老老八”。开始是 6 节编组，2009 年前后陆续扩成 8 节。受电弓在 B 车靠 C 车的一头。',
    gap: 4.4,
    cars: { min: 2, max: 8, usual: 6, runs: [{ cars: 6 }, { cars: 8 }] },
    liveries: [{ id: 'line1', name: '1 号线', body: '#c33b3f', blind: '莘庄', number: 101 }],
    units: formed(end(92011), { 2: [], 3: [B1], 4: [B1, C1], 5: [B1, C1, B2], 6: [B1, C1, B2, C2], 7: [B1, C1, B3, C3, B2], 8: [B1, C1, B3, C3, B2, C2] }, end(92061)),
  },
];
