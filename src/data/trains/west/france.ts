import { type Order, type TrainType, type Unit, picked, turnRound } from '../kinds';

/** Between trailers that share a bogie its pivot lies in the middle of the gap. Next to a power car there is a bogie on either side of it. */
const PSE = { gap: 4.1, width: 17.6 };
const PSE_CAB: Unit = { model: 'cab', length: 136.34, width: PSE.width, insets: [31.25, 17.59], gap: 4.2 };
const PSE_OUTER: Unit = { model: 'first', length: 132.15, width: PSE.width, insets: [17.34, -PSE.gap / 2] };
const PSE_INNER = { length: 112.775, width: PSE.width, insets: [-PSE.gap / 2, -PSE.gap / 2] } as const;
/** First class, the bar, and second class. */
const PSE_ORDER: Order = [['one', 6], ['one', 8], ['bar', 5], ['two', 7], ['six', 9], ['two', 10]];

/** Two halves, the second of which is the first one turned round. They can be parted at the middle. */
const TMST = { gap: 4.1, width: 17.6 };
const TMST_CAB: Unit = { model: 'cab', length: 136.34, width: TMST.width, insets: [31.2, 17.64], gap: 4.2 };
const TMST_FIRST: Unit = { model: 'first', length: 132.38, width: TMST.width, insets: [17.3, -TMST.gap / 2] };
const TMST_NINTH: Unit = { model: 'nine', length: 131.86, width: TMST.width, insets: [-TMST.gap / 2, 17.2], gap: 6.875 };
const TMST_INNER = { length: 112.775, width: TMST.width, insets: [-TMST.gap / 2, -TMST.gap / 2] } as const;
/** The trailers from the second to the eighth of one half, and from what length of the whole train on they are in it. */
const TMST_ORDER: Order = [['two', 8], ['two', 12], ['two', 18], ['two', 14], ['bar', 10], ['two', 16], ['two', 20]];

/** The trains of France, and the one that goes under the sea from there. */
export const FRANCE: TrainType[] = [
  {
    id: 'tgvpse',
    name: 'TGV-PSE 东南线高速列车',
    family: '高速列车',
    since: 1981,
    maxSpeedKmh: 270,
    scale: 160,
    about: '法国的第一种 TGV，造了 109 列，1981 年 9 月 27 日随巴黎到里昂的高速线一起开通。中间八节拖车两两共用一个转向架；16 号这一列只挂五节，1981 年 2 月 26 日跑到时速 380 公里，是当时的世界纪录。',
    gap: PSE.gap,
    cars: { min: 4, max: 10, usual: 6, runs: [{ cars: 7, note: '1981 年创纪录' }, { cars: 10 }] },
    liveries: [{ id: 'orange', name: '出厂橙色涂装', body: '#e0692f', number: 16 }],
    units: (count) => [
      PSE_CAB,
      PSE_OUTER,
      ...picked(PSE_ORDER, count).map((model) => ({ ...PSE_INNER, model })),
      { ...turnRound({ ...PSE_OUTER, model: 'last' }), gap: PSE_CAB.gap },
      turnRound({ ...PSE_CAB, model: 'cab-up' }),
    ],
  },
  {
    id: 'e373',
    name: '373 欧洲之星高速列车',
    family: '高速列车',
    since: 1994,
    maxSpeedKmh: 300,
    scale: 160,
    about: '1994 年 11 月 14 日开始载客，穿过英吉利海峡隧道往来于伦敦、巴黎和布鲁塞尔之间，一共造了 38 列。全长 394 米，由两个对称的半列组成，两半各有自己的编号，可以从中间分开；为伦敦以北造的 7 列短一些。',
    gap: TMST.gap,
    cars: { min: 6, max: 20, usual: 8, step: 2, runs: [{ cars: 16, note: '伦敦以北' }, { cars: 20, note: '三国首都' }] },
    liveries: [{ id: 'delivered', name: '出厂白黄蓝涂装', body: '#e6e4dc', number: 3207 }],
    units: (count) => {
      const inner = picked(TMST_ORDER, count).map((model) => ({ ...TMST_INNER, model }));
      return [
        TMST_CAB,
        TMST_FIRST,
        ...inner,
        TMST_NINTH,
        { ...turnRound({ ...TMST_NINTH, model: 'ten' }), gap: TMST.gap },
        ...[...inner].reverse().map(turnRound),
        { ...turnRound({ ...TMST_FIRST, model: 'last' }), gap: TMST_CAB.gap },
        turnRound({ ...TMST_CAB, model: 'cab-next' }),
      ];
    },
  },
];
