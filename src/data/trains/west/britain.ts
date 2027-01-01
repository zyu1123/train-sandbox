import { type Order, type TrainType, type Unit, lampsOn, multipleUnit, picked, turnRound } from '../kinds';

/** Power cars at both ends, and Mark 3 coaches between them. Lengths are those of the bodies. */
const CAB: Unit = { model: 'cab', length: 118.77, width: 18.51, insets: [25.47, 23.7] };
const COACH = { length: 152.5, width: 18.51, insets: [22.2, 22.2] } as const;
/** First class is next to the power car that leads, and the car with the buffet stands between the classes. */
const HST = multipleUnit(CAB, COACH, (count) => picked([['first', 4], ['first', 8], ['buffet', 5], ['second', 3], ['second', 6], ['second', 7], ['second', 9], ['second', 10]], count));

const ENGINE_A3: Unit = { model: 'engine', length: 92, width: 18.3, insets: [32.7, 29.44], trucks: [14.94, 82.13], gap: 1.4 };
const TENDER_A3: Unit = { model: 'tender', length: 51.6, width: 17.2, insets: [13.02, 16.61], gap: 1.9 };
/** Under its casing the A4 is as long as the A3, and it has the same tender, whose buffers touch those of the car behind it. */
const ENGINE_A4: Unit = { ...ENGINE_A3, width: 18.8 };
const TENDER_A4: Unit = { ...TENDER_A3, gap: 3.4 };
/** The teak coaches behind it: 61 feet 6 inches long. The guard rides at either end of the train. */
const TEAK = { length: 126.66, width: 18.92, insets: [19.05, 19.05] } as const;
const TEAKS: Order = [
  ['brake', 4], ['open', 5], ['open', 8], ['open', 14], ['buffet', 6], ['open', 7], ['open', 9], ['brake', 10], ['open', 11], ['open', 12], ['open', 13], ['open', 15], ['open', 16], ['brake', 3],
];

/** The car that measured what the engine did. It is no longer than 50 feet 10 inches over its buffers. */
const DYNAMOMETER = { length: 98.1, width: 19.8, insets: [16.5, 16.5], gap: 4.6 } as const;
/** The coaches of the streamlined train are pairs of bodies, the inner ends of which rest on one bogie. It turns about the middle of the gap. The second body of a pair has been turned round. */
const TWIN = { length: 115.6, width: 19.05, insets: [19.05, -1.3] } as const;
const TWINS: Order = [['brake', 7], ['kitchen', 7], ['open', 9], ['next', 9], ['open', 5], ['rear', 5]];
const twins = (count: number): Unit[] => picked(TWINS, count).map((model, i) => (i % 2 ? turnRound({ model, ...TWIN }) : { model, ...TWIN, gap: 2.6 }));

/** The trains of Great Britain, which modellers there build to 1:148 for the same track. */
export const BRITAIN: TrainType[] = [
  {
    id: 'a3',
    name: 'A3 飞行苏格兰人',
    family: '蒸汽机车',
    since: 1923,
    maxSpeedKmh: 160,
    scale: 148,
    about: '1923 年造于唐卡斯特的三缸蒸汽机车，1928 年 5 月 1 日牵引首班从伦敦直达爱丁堡、中途不停的快车，1934 年 11 月 30 日成为第一台经正式测量跑到时速 100 英里的蒸汽机车。这里是 1963 年以后保存时的样子，后面挂着柚木车厢。',
    gap: 2.4,
    cars: { min: 2, max: 16, usual: 7 },
    liveries: [{ id: 'green', name: '苹果绿', body: '#78a159', number: 4472 }],
    units: (count) => [ENGINE_A3, TENDER_A3, ...lampsOn(picked(TEAKS, count).map((model) => ({ model, ...TEAK })))],
    // the length of the engine is that over its buffers in front
    ends: [0, 1.4],
    lamps: true,
  },
  {
    id: 'a4',
    name: 'A4 野鸭号',
    family: '蒸汽机车',
    since: 1938,
    maxSpeedKmh: 203,
    scale: 148,
    about: '1938 年 3 月造于唐卡斯特的流线型三缸蒸汽机车，同年 7 月 3 日在斯托克坡的下坡道上跑到时速 126 英里，也就是 203 公里，这个蒸汽机车的世界纪录保持至今。后面挂的也和那天一样：一节柚木色的测力车，和每两节合用中间一台转向架的加冕号蓝色车厢。',
    gap: 2.4,
    cars: { min: 3, max: 9, usual: 7, step: 2, runs: [{ cars: 9, note: '1938 年创纪录' }] },
    liveries: [{ id: 'garter', name: '嘉德蓝', body: '#1f61ab', number: 4468 }],
    units: (count) => [ENGINE_A4, TENDER_A4, ...lampsOn([{ model: 'dynamometer', ...DYNAMOMETER }, ...twins(count)])],
    ends: [2.7, 0],
    lamps: true,
  },
  {
    id: 'hst',
    name: 'HST 城际125',
    family: '高速列车',
    since: 1976,
    maxSpeedKmh: 200,
    scale: 148,
    about: '首尾各一台 2250 马力的柴油动力车，中间是 Mark 3 型客车，靠柴油机也能跑到每小时 125 英里。1976 年 10 月起从伦敦帕丁顿站开往布里斯托尔和南威尔士，黄色的楔形车头出自设计师肯尼斯·格兰奇。',
    gap: 2.9,
    cars: { min: 3, max: 10, usual: 6, runs: [{ cars: 9, note: '西部区' }, { cars: 10, note: '东海岸干线' }] },
    liveries: [
      { id: 'blue', name: '蓝灰原色', body: '#1f5068', number: 43002 },
      { id: 'exec', name: '八十年代灰米色', body: '#585b60', number: 43079 },
    ],
    units: HST,
  },
];
