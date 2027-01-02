import { MOST_WAGONS, hauling } from '../goods';
import { type Order, type TrainType, type Unit, lampsOn, picked, turnRound } from '../kinds';
import { EUROPE_TRAINS, EUROPE_WAGONS } from './wagons';

/**
 * The three parts of the Crocodile. Its cab has no wheels: it rides on the frames of both ends, above the first and
 * the last of their driven axles, and its pantographs reach out over them. So the parts lie over one another.
 */
const SNOUT: Unit = { model: 'engine', length: 54.5, width: 17.8, insets: [18.7, 6.43], trucks: [6.25], gap: -26.6875 };
const CAB: Unit = { model: 'engine-cab', length: 60, width: 19.2, insets: [14.95, 14.95], gap: -26.6875 };
const { gap: _, ...LAST_SNOUT } = turnRound({ ...SNOUT, model: 'engine-rear' });

const GE_4_4: Unit = { model: 'engine', length: 102.5, width: 17.9, insets: [21.15, 21.15], gap: 4.75 };
const PANORAMA = { length: 118, width: 17.9, insets: [16.23, 16.23] } as const;

/** Two sets of six coaches, as they are coupled together east of Disentis, with a number that says from which length of the train on each is there. */
const GLACIER: Order = [
  ['class1', 4], ['class1', 6], ['service', 3], ['class2', 2], ['class2', 5], ['class2', 7],
  ['class1', 10], ['class1', 12], ['service', 9], ['class2', 8], ['class2', 11], ['class2', 13],
];

/** The trains of Switzerland. */
export const SWITZERLAND: TrainType[] = [
  {
    id: 'croc',
    name: 'Ce6/8 鳄鱼',
    family: '电力机车',
    since: 1919,
    maxSpeedKmh: 65,
    scale: 160,
    about: '为圣哥达山线的货物列车而造，1919 年起共制成 33 台，用到 1980 年代。前后两条长鼻子里装着电动机和动轮，与中间的驾驶室铰接，过弯时一扭一扭的，人们叫它“鳄鱼”。',
    gap: 6,
    cars: { min: 3, max: 3 + MOST_WAGONS, usual: 11 },
    liveries: [
      { id: 'brown', name: '棕色', body: '#974f39', number: 14253 },
      { id: 'green', name: '绿色', body: '#50675b', number: 14270 },
    ],
    ...hauling([SNOUT, CAB, LAST_SNOUT], 6, EUROPE_WAGONS, EUROPE_TRAINS),
  },
  {
    id: 'glacier',
    name: 'Ge4/4 冰川快车',
    family: '电力机车',
    since: 1993,
    maxSpeedKmh: 100,
    scale: 150,
    about: '瑞士米轨铁路的四轴电力机车，1993 年起交付。后面挂的是 2006 年投入使用的全景车厢，车窗一直弯到车顶上；六节编成一组，中间一节是厨房和酒吧，饭菜直接送到座位上。',
    gap: 5.33,
    cars: { min: 2, max: 13, usual: 7, runs: [{ cars: 7 }, { cars: 13 }] },
    saloons: ['class1', 'class1-last', 'class2', 'class2-last', 'service', 'service-last'],
    liveries: [
      { id: 'red', name: '红色', body: '#b5322f', number: 644 },
      // as it has been since its overhaul, and as the model of Kato's set 10-2026 is
      { id: '647', name: '大标志 647', body: '#d0302c', number: 647, diodes: true },
    ],
    units: (count) => [GE_4_4, ...lampsOn(picked(GLACIER, count).map((model) => ({ model, ...PANORAMA })))],
    lamps: true,
  },
];
