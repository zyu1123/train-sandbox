import { type TrainType, type Unit, byTurns, lengthened, multipleUnit } from '../kinds';

/** 25.65 m from one middle car to the next, with 17.8 m between its pivots. Trains of sixteen are twice the same, with pantographs on cars 3, 6, 11 and 14. */
const FORMATION = (() => {
  const middle = { length: 157.2, width: 21, insets: [23, 23] } as const;
  const [mid, pan]: Unit[] = [{ ...middle, model: 'mid' }, { ...middle, model: 'pan' }];
  return lengthened(multipleUnit({ model: 'cab', length: 170.8, width: 21, insets: [36.6, 23] }, middle, byTurns('mid', 'pan', 'mid', 'mid', 'pan', 'mid')), [
    [mid, 9], [pan, 9], [mid, 9], [mid, 12], [pan, 13], [mid, 9], [mid, 10],
    [mid, 14], [mid, 11], [pan, 15], [mid, 9], [mid, 16], [pan, 9], [mid, 9],
  ]);
})();

/** The standard trains of the 2010s: the first whose every part was designed in China. */
export const FUXING: TrainType[] = [
  {
    id: 'cr400af',
    name: 'CR400AF 复兴号',
    family: '动车组',
    since: 2017,
    maxSpeedKmh: 350,
    scale: 160,
    about: '青岛造的“红神龙”：银灰车身，一道红线贴着窗带向前，到车头展开成一片红。2017 年 6 月 26 日与 CR400BF 一起在京沪高铁首发，这一列是 8 节的 2064 号。',
    gap: 3.1,
    cars: { min: 2, max: 16, usual: 4, runs: [{ cars: 8 }, { cars: 16, note: 'CR400AF-A' }] },
    liveries: [{ id: 'red', name: '红神龙', body: '#b3303a', number: 2064 }],
    units: FORMATION,
    couples: { with: [{ type: 'cr400af', cars: 8 }], most: 8, gap: 3, nose: [3.5, 4.8] },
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
];
