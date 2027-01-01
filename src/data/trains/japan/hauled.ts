import { MOST_WAGONS, type Ranked, hauling } from '../goods';
import { type TrainType, type Unit, turnRound } from '../kinds';
import { BOXES_FIRST, JAPAN_WAGONS, MIXED_FIRST } from './wagons';

/** `count` vehicles of one shape, the last of them another model with its closed end behind. */
export function rake(count: number, shape: Omit<Unit, 'model'>, middle: (i: number) => string, last: string): Unit[] {
  return Array.from({ length: count }, (_, i) =>
    i === count - 1 ? turnRound({ ...shape, model: last }) : { ...shape, model: middle(i) },
  );
}

/** The coaches of a blue train. */
const blue = (model: string): Unit => {
  const of = (length: number, inset: number): Unit => ({ model, length, width: 19.33, insets: [inset, inset] });
  if (model.startsWith('power')) return of(130, 18);
  return model === 'diner' ? of(133.3, 20) : of(138.7, 19.7);
};

/** The `count` coaches that matter most, in the order that they run in. The last one closes the train. */
const formation = (count: number, coaches: readonly Ranked[]): Unit[] => {
  const units = coaches.filter(([, rank]) => rank <= count).map(([model]) => blue(model));
  return units.map((unit, i) => (i === units.length - 1 ? turnRound(unit) : unit));
};

/** A coach of the old kind, and the observation car that closes the best of the expresses. */
const COACH = { length: 130, width: 18.7, insets: [18.3, 18.3] } as const;
const OBSERVATION = turnRound({ model: 'observation', length: 128, width: 18.7, insets: [22.2, 18.1] });

/** C62 with its tender. */
const C62: Unit[] = [
  { model: 'engine', length: 92, width: 19, insets: [33.6, 32.6], trucks: [14.8, 75.8] },
  { model: 'tender', length: 48.8, width: 18.7, insets: [6.2, 12] },
];
/** Its coupler does not come out further than its cowcatcher, and that of the tender by less than those of the coaches. */
const C62_ENDS = [-0.7, 0.9] as const;

/** DD51, from beam to beam. */
const DD51: Unit = { model: 'engine', length: 114.4, width: 19.67, insets: [16.9, 16.9], trucks: [57.2], gap: 4.6 };

/** An engine in front, and what it pulls, which may be nothing at all: by itself it goes on a turntable. */
export const HAULED: TrainType[] = [
  {
    id: 'd51',
    name: 'D51 蒸汽机车',
    family: '机车牵引',
    since: 1936,
    maxSpeedKmh: 85,
    scale: 150,
    about: '爱称“デゴイチ”，造了一千多台，是日本产量最多的机车。身后拉着战前的旧型客车。',
    gap: 2.4,
    cars: { min: 2, max: 14, usual: 5 },
    liveries: [
      { id: 'brown', name: '葡萄色客车', body: '#5d4334', number: 200 },
      { id: 'blue', name: '蓝色客车', body: '#2c4a72', number: 498 },
    ],
    units: (count) => [
      { model: 'engine', length: 81.5, width: 18.5, insets: [25.2, 25.2], trucks: [6.3, 68.4] },
      { model: 'tender', length: 48, width: 18, insets: [11.4, 11.4] },
      ...rake(count - 2, COACH, () => 'coach', 'coach-tail'),
    ],
    pairs: { engine: 2, gap: 2.4 },
  },
  {
    id: 'c62',
    name: 'C62 蒸汽机车',
    family: '机车牵引',
    since: 1948,
    maxSpeedKmh: 129,
    scale: 150,
    about: '爱称“シロクニ”，1954 年跑出过时速 129 公里，这是日本蒸汽机车的最高纪录。2 号机的导烟板上贴着一只银色的燕子。',
    gap: 2.4,
    cars: { min: 2, max: 14, usual: 6 },
    liveries: [{ id: 'niseko', name: '急行“ニセコ”', body: '#2c4a72', number: 2 }],
    units: (count) => [...C62, ...rake(count - 2, COACH, () => 'coach', 'coach-tail')],
    // number 3 used to help number 2 across the mountains between Oshamambe and Otaru
    pairs: { engine: 2, gap: 0.45 },
    ends: C62_ENDS,
  },
  {
    id: 'tsubame',
    name: 'C62 特急燕子号',
    family: '机车牵引',
    since: 1950,
    maxSpeedKmh: 129,
    scale: 150,
    about: '1950 年起，从东京到大阪只要八小时。没有电气化的那一段由 C62 牵引，最后一节总是带露台的展望车。',
    gap: 2.4,
    cars: { min: 2, max: 15, usual: 6, runs: [{ cars: 15, note: '五十年代，机车后面 13 节' }] },
    liveries: [{ id: 'tsubame', name: '特急“つばめ”', body: '#5d4334', number: 17 }],
    units: (count) => [...C62, ...(count > 2 ? [...Array.from({ length: count - 3 }, () => ({ model: 'coach', ...COACH })), OBSERVATION] : [])],
    ends: C62_ENDS,
  },
  {
    id: 'ef65',
    name: 'EF65 蓝色列车',
    family: '机车牵引',
    since: 1965,
    maxSpeedKmh: 110,
    scale: 150,
    about: '夜里从东京开往九州的卧铺特急，通身是蓝色，人们叫它“ブルートレイン”。',
    gap: 3.6,
    cars: { min: 1, max: 15, usual: 5, runs: [{ cars: 15, note: '“はやぶさ”，连电源车 14 节' }] },
    liveries: [{ id: 'blue', name: '特急色', body: '#2b559c', number: 501 }],
    units: (count) => [
      { model: 'engine', length: 102.7, width: 18.7, insets: [17, 17], trucks: [51.35] },
      ...formation(count - 1, [['power', 2], ...Array.from({ length: 12 }, (_, i): Ranked => ['sleeper', i + 3]), ['sleeper-tail', 1]]),
    ],
  },
  {
    id: 'ef210',
    name: 'EF210 货运列车',
    family: '机车牵引',
    since: 1998,
    maxSpeedKmh: 110,
    scale: 150,
    about: '东海道、山阳线上的货运主力，爱称“桃太郎”。平时拉一长串五吨集装箱，也拉油罐车。',
    gap: 4.4,
    cars: { min: 1, max: 1 + MOST_WAGONS, usual: 5, runs: [{ cars: 27, note: '东海道线的 1300 吨集装箱列车，机车后面 26 节' }] },
    liveries: [{ id: 'momotaro', name: '桃太郎', body: '#2f5fb0', number: 117 }],
    ...hauling([{ model: 'engine', length: 113.5, width: 19.8, insets: [18.6, 18.6], trucks: [56.75] }], 4.4, JAPAN_WAGONS, BOXES_FIRST),
  },
  {
    id: 'ef81',
    name: 'EF81 暮光快车',
    family: '机车牵引',
    since: 1969,
    maxSpeedKmh: 110,
    scale: 150,
    about: '从大阪到札幌将近一千五百公里，要走大约二十二个小时。EF81 牵引到青森，最后一节是面向车尾的套房。',
    gap: 3.6,
    cars: { min: 1, max: 11, usual: 6, runs: [{ cars: 11, note: '连电源车 10 节' }] },
    liveries: [{ id: 'twilight', name: 'トワイライトエクスプレス', body: '#2f5140', number: 103 }],
    units: (count) => [
      { model: 'engine', length: 118.7, width: 19.33, insets: [20.35, 20.35], trucks: [59.35] },
      ...formation(count - 1, [['power', 2], ['guard', 7], ['twin', 5], ['twin', 8], ['twin', 9], ['twin', 10], ['salon', 3], ['diner', 4], ['suite', 6], ['suite-tail', 1]]),
    ],
  },
  {
    id: 'dd51',
    name: 'DD51 货运列车',
    family: '机车牵引',
    since: 1962,
    maxSpeedKmh: 95,
    scale: 150,
    about: '为了在没有电气化的干线上取代蒸汽机车而造，一共 649 台。驾驶室在正中，前后两个长鼻子里各有一台柴油机。',
    gap: 4.4,
    cars: { min: 1, max: 1 + MOST_WAGONS, usual: 5 },
    liveries: [{ id: 'jnr', name: '国铁色', body: '#dd5528', number: 849 }],
    ...hauling([DD51], 4.8, JAPAN_WAGONS, MIXED_FIRST),
    pairs: { engine: 1, gap: 4.8 },
  },
  {
    id: 'hokutosei',
    name: 'DD51 北斗星',
    family: '机车牵引',
    since: 1988,
    maxSpeedKmh: 95,
    scale: 150,
    about: '青函隧道开通那天诞生的卧铺特急，从上野直达札幌。过了函馆，由两台涂成同样蓝色的 DD51 重联牵引，往北跑完最后一段。',
    gap: 3.6,
    cars: { min: 4, max: 14, usual: 7, runs: [{ cars: 14, note: '连电源车 12 节' }] },
    liveries: [{ id: 'hokutosei', name: '北斗星色', body: '#2a5ca6', number: 1137 }],
    units: (count) => [
      { ...DD51, gap: 5.6 },
      { ...DD51, model: 'second' },
      ...formation(count - 2, [
        ['power-500', 2], ['sleeper', 5], ['sleeper', 7], ['sleeper', 9], ['sleeper', 11], ['diner', 3], ['lobby', 4], ['sleeper', 6], ['sleeper', 8], ['sleeper', 10], ['sleeper', 12], ['sleeper-tail', 1],
      ]),
    ],
  },
];
