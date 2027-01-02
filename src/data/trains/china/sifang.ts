import { type TrainType, type Unit, formed, lengthened } from '../kinds';

/** 25 m from one middle car to the next and 17.5 m between pivots, as on the trains from Japan that they go back to; the driving car is 26.5 m long. */
const CRH380A = (() => {
  const cab: Unit = { model: 'cab', length: 164.1, width: 21, insets: [32.8, 21.875] };
  const [mid, pan, feed, down, both] = ['mid', 'pan', 'feed', 'down', 'both'].map((model): Unit => ({ model, length: 153.1, width: 21, insets: [21.875, 21.875] }));
  // a cable along the roof of the car between them joins the two pantographs, of which one is up
  const eight = formed(cab, {
    3: [pan],
    4: [pan, mid],
    5: [mid, pan, mid],
    6: [pan, feed, down, mid],
    7: [mid, pan, feed, down, mid],
    8: [mid, pan, feed, down, mid, mid],
  });
  // of the sixteen, cars 5 and 13 have a pantograph at either end
  return lengthened(eight, [
    [mid, 9], [mid, 16], [both, 9], [mid, 9], [mid, 9], [mid, 9], [mid, 10],
    [mid, 11], [mid, 12], [mid, 13], [both, 9], [mid, 9], [mid, 14], [mid, 15],
  ]);
})();

/** Car 8 in front and car 1 behind, which do not have the same windows. */
const CRH2A = (() => {
  const cab: Unit = { model: 'cab', length: 159.06, width: 21.1, insets: [27.8, 21.875] };
  const [green, pan, feed, down, mid, even, both, odd, buffet, other] = ['green', 'pan', 'feed', 'down', 'mid', 'even', 'both', 'odd', 'buffet', 'green-even']
    .map((model): Unit => ({ model, length: 153.1, width: 21.1, insets: [21.875, 21.875] }));
  const eight = formed(cab, {
    3: [pan],
    4: [green, pan],
    5: [green, pan, even],
    6: [pan, feed, down, mid],
    7: [green, pan, feed, down, mid],
    8: [green, pan, feed, down, mid, even],
  }, { ...cab, model: 'tail' });
  // car 16 in front: the kitchen is in the eighth, cars 3 and 2 are first class, and 13 and 4 have two pantographs each
  return lengthened(eight, [
    [odd, 13], [even, 15], [both, 9], [even, 12], [odd, 16], [even, 9], [odd, 10],
    [buffet, 9], [odd, 14], [even, 9], [odd, 9], [both, 9], [green, 9], [other, 11],
  ]);
})();

/** The fast trains built at Sifang, in Qingdao. */
export const SIFANG: TrainType[] = [
  {
    id: 'crh2a',
    name: 'CRH2A 和谐号',
    family: '动车组',
    since: 2007,
    maxSpeedKmh: 250,
    scale: 160,
    about: '以日本新干线 E2 系 1000 番台为原型，前 3 列在日本造好运来，其余由青岛四方组装、制造。2007 年 1 月 28 日在沪杭、沪宁之间首次载客，是最早上线的和谐号动车组。',
    gap: 3.1,
    cars: { min: 2, max: 16, usual: 5, runs: [{ cars: 8 }, { cars: 16, note: 'CRH2B' }] },
    liveries: [{ id: 'harmony', name: '和谐号', body: '#2b5cab', number: 2009 }],
    units: CRH2A,
    couples: { with: [{ type: 'crh2a', cars: 8 }], most: 8, gap: 3, nose: [3.7, 6.1] },
  },
  {
    id: 'crh380a',
    dots: true,
    name: 'CRH380A 和谐号',
    family: '动车组',
    since: 2010,
    maxSpeedKmh: 310,
    scale: 160,
    about: '青岛四方由 CRH2 发展而来的高速列车，换了又长又尖的新车头，2010 年 9 月 30 日首次载客。加长到 16 节的 CRH380AL 同年 12 月在京沪高铁试验时，跑出过 486.1 公里的时速。橙红相间的“动感号”是香港的 9 列，2018 年 9 月 23 日随广深港高铁香港段一同开行，从西九龙开往深圳、广州等地。',
    gap: 3.1,
    cars: { min: 2, max: 16, usual: 5, runs: [{ cars: 8 }, { cars: 16, note: 'CRH380AL' }] },
    liveries: [
      { id: 'harmony', name: '和谐号', body: '#2f519c', number: 2811 },
      { id: 'vibrant', name: '动感号', body: '#dc6327', number: 259, most: 8, runs: [{ cars: 8 }] },
    ],
    units: CRH380A,
    couples: { with: [{ type: 'crh380a', cars: 8, own: ['harmony'] }], most: 8, gap: 3, nose: [3.8, 4.9] },
  },
];
