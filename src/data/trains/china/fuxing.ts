import { type TrainType, type Unit, byTurns, lengthened, multipleUnit } from '../kinds';

const CAB = { model: 'cab', length: 170.8, width: 21, insets: [36.6, 23] } as const;
const MIDDLE = { length: 157.2, width: 21, insets: [23, 23] } as const;

/** 25.65 m from one middle car to the next, with 17.8 m between its pivots. Trains of sixteen are twice the same, with pantographs on cars 3, 6, 11 and 14. */
const FORMATION = (() => {
  const [mid, pan]: Unit[] = [{ ...MIDDLE, model: 'mid' }, { ...MIDDLE, model: 'pan' }];
  return lengthened(multipleUnit(CAB, MIDDLE, byTurns('mid', 'pan', 'mid', 'mid', 'pan', 'mid')), [
    [mid, 9], [pan, 9], [mid, 9], [mid, 12], [pan, 13], [mid, 9], [mid, 10],
    [mid, 14], [mid, 11], [pan, 15], [mid, 9], [mid, 16], [pan, 9], [mid, 9],
  ]);
})();

/** Those for 250 km/h are about as long, and the rear half of one is its front half turned round. */
const symmetric = (cab: Unit) => multipleUnit(cab, MIDDLE, byTurns('mid', 'pan', 'mid', '<mid', '<pan', '<mid'));

/**
 * The trains of 2021, whose nose is a metre longer. Of eight cars every one wears its own part of a picture that is the
 * same from both ends, so the cars of the rear half are turned round. In shorter trains there are those that fit together.
 */
const HALVES: Record<number, string[]> = {
  3: ['pan'],
  4: ['pan', '<mid'],
  5: ['mid', 'pan', '<mid'],
  6: ['mid', 'pan', '<pan-down', '<mid'],
  7: ['mid', 'pan', 'mid', '<pan-down', '<mid'],
  8: ['mid', 'pan', 'four', '<bar', '<pan-down', '<mid'],
};
const mirrored = (length: number, lead: number) => multipleUnit({ model: 'cab', length, width: 21, insets: [lead, 23] }, MIDDLE, (count) => HALVES[count] ?? []);

/** Of trains in colours that only those of eight cars had. */
const EIGHT = { most: 8, runs: [{ cars: 8 }] };

/** The standard trains of the 2010s: the first whose every part was designed in China. */
export const FUXING: TrainType[] = [
  {
    id: 'cr400af',
    name: 'CR400AF 复兴号',
    family: '动车组',
    since: 2017,
    maxSpeedKmh: 350,
    scale: 160,
    about: '青岛造，2017 年 6 月 26 日与 CR400BF 一起在京沪高铁首发。“红神龙”一道红线贴着窗带向前，到车头展开成一片红；“蓝海豚”是 2015 年下线的样车，驾驶室后面少一扇侧窗；雅万高铁的在印尼跑，绰号“红色科莫多”。',
    gap: 3.1,
    cars: { min: 2, max: 16, usual: 4, runs: [{ cars: 8 }, { cars: 16, note: 'CR400AF-A' }] },
    saloons: ['mid', 'pan', 'mid-long', 'pan-long', 'cab', 'cab-long', 'cab-open', 'cab-long-open'],
    liveries: [
      { id: 'red', name: '红神龙', body: '#b3303a', number: 2064 },
      { id: 'blue', name: '蓝海豚', body: '#4a70b3', number: 207, ...EIGHT },
      { id: 'java', name: '雅万高铁', body: '#dc4636', number: 2205, ...EIGHT },
    ],
    units: FORMATION,
    couples: { with: [{ type: 'cr400af', cars: 8, own: ['red'] }], most: 8, gap: 3, nose: [3.5, 4.8] },
  },
  {
    id: 'cr400bf',
    name: 'CR400BF 复兴号',
    family: '动车组',
    since: 2017,
    maxSpeedKmh: 350,
    scale: 160,
    about: '长春造的“金凤凰”：白色车身，黑色面罩描着金边，驾驶室侧窗外是一片金叶。2017 年起在京沪高铁上跑，时速 350 公里。',
    gap: 3.1,
    cars: { min: 2, max: 16, usual: 4, runs: [{ cars: 8 }, { cars: 16, note: 'CR400BF-A' }] },
    liveries: [{ id: 'gold', name: '金凤凰', body: '#bf7f38', number: 5033 }],
    units: FORMATION,
    couples: { with: [{ type: 'cr400bf', cars: 8 }], most: 8, gap: 3, nose: [3, 3.9] },
  },
  {
    id: 'cr400afz',
    name: 'CR400AF-Z 复兴号智能动车组',
    family: '动车组',
    since: 2021,
    maxSpeedKmh: 350,
    scale: 160,
    about: '青岛造的智能型复兴号，与 CR400BF-Z 同在 2021 年 6 月 25 日投入运营，尖圆的车头让人想起 CRH380A。涂装叫“瑞龙智行”：红、橙、黄三色飘带在车窗上下起伏，前后两半列车互为倒影。',
    gap: 3.1,
    cars: { min: 2, max: 8, usual: 4, runs: [{ cars: 8 }] },
    liveries: [{ id: 'ruilong', name: '瑞龙智行', body: '#de6246', number: 2276 }],
    units: mirrored(170.8, 36.6),
    couples: { with: [{ type: 'cr400afz', cars: 8 }], most: 8, gap: 3, nose: [3.6, 4.3] },
  },
  {
    id: 'cr400bfz',
    name: 'CR400BF-Z 复兴号智能动车组',
    family: '动车组',
    since: 2021,
    maxSpeedKmh: 350,
    scale: 160,
    about: '长春造的智能型复兴号，2021 年 6 月 25 日投入运营，车头比普通的 CR400BF 更扁更长。“龙凤呈祥”的飘带从两端车头一直舞到列车中间；“瑞雪迎春”是为北京冬奥会造的，车头上飘着 24 片雪花。',
    gap: 3.1,
    cars: { min: 2, max: 8, usual: 4, runs: [{ cars: 8 }] },
    liveries: [
      { id: 'dragon', name: '龙凤呈祥', body: '#c43c33', number: 3139 },
      { id: 'jiangnan', name: '润泽江南', body: '#7d4cb6', number: 524 },
      { id: 'snow', name: '瑞雪迎春', body: '#3f7dc4', number: 5162 },
      { id: 'inspection', name: '高速综合检测列车', body: '#eebd34', number: 3 },
    ],
    units: mirrored(177.8, 43.6),
    couples: { with: [{ type: 'cr400bfz', cars: 8, own: ['dragon'] }], most: 8, gap: 3, nose: [4.5, 5.2] },
  },
  {
    id: 'cr300af',
    name: 'CR300AF 复兴号',
    family: '动车组',
    since: 2020,
    maxSpeedKmh: 250,
    scale: 160,
    about: '青岛造的“蓝妹妹”：天蓝车身配一道红线，车头比 CR400AF 短，驾驶室的侧窗是菱形的。时速 250 公里，2020 年 12 月 25 日从昆明南开往大理的一趟是它第一次载客。',
    gap: 3.1,
    cars: { min: 2, max: 8, usual: 4, runs: [{ cars: 8 }] },
    liveries: [{ id: 'blue', name: '蓝妹妹', body: '#9ac2ee', number: 2035 }],
    units: symmetric(CAB),
    couples: { with: [{ type: 'cr300af', cars: 8 }], most: 8, gap: 3, nose: [3.3, 4.85] },
  },
  {
    id: 'cr300bf',
    name: 'CR300BF 复兴号',
    family: '动车组',
    since: 2020,
    maxSpeedKmh: 250,
    scale: 160,
    about: '长春和唐山造的“蓝暖男”：车身是天蓝色，车头像 CR400BF 一样描着金边，驾驶室侧窗外也有一片金叶。时速 250 公里，2020 年 12 月 24 日从南京南开往赣榆的一趟是它第一次载客。',
    gap: 3.1,
    cars: { min: 2, max: 8, usual: 4, runs: [{ cars: 8 }] },
    liveries: [{ id: 'blue', name: '蓝暖男', body: '#9ac2ee', number: 5001 }],
    units: symmetric({ ...CAB, length: 171.6, insets: [37.3, 23] }),
    couples: { with: [{ type: 'cr300bf', cars: 8 }], most: 8, gap: 3, nose: [3.4, 4.45] },
  },
];
