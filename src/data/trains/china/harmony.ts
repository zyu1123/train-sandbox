import { type Order, type TrainType, type Unit, formed, lengthened, picked, turnRound } from '../kinds';

/** 24.825 m from one middle car to the next, 17.375 m between pivots; the driving car is 25.85 m long. */
const CRH380B = (() => {
  const cab: Unit = { model: 'cab', length: 160, width: 20.4, insets: [29.7, 21.73] };
  const car = (model: string): Unit => ({ model, length: 152.06, width: 20.4, insets: [21.73, 21.73] });
  const [panto, plain, trailer, buffet] = ['panto', 'plain', 'trailer', 'buffet'].map(car);
  // the rear half stands the other way round, and only one of the two pantographs is up
  const [back, down] = [turnRound(plain), turnRound(car('panto-down'))];
  const eight = formed(cab, {
    3: [panto],
    4: [panto, buffet],
    5: [panto, plain, buffet],
    6: [panto, plain, buffet, down],
    7: [panto, plain, trailer, buffet, down],
    8: [panto, plain, trailer, buffet, back, down],
  });
  // twice the same, but that the only car with a kitchen is the ninth
  return lengthened(eight, [
    [panto, 9], [plain, 9], [trailer, 9], [trailer, 13], [back, 15], [down, 16], [back, 14],
    [buffet, 9], [panto, 11], [plain, 10], [trailer, 9], [trailer, 12], [back, 9], [down, 9],
  ]);
})();

/** 25.9 m from one middle car to the next and 19 m between pivots, the wide body of a Pendolino; the driving car is 27.6 m long. */
const CRH5A = (() => {
  const cab: Unit = { model: 'cab', length: 173.15, width: 19.9, insets: [34.4, 20] };
  const [plain, panto, feeder, trailer, bar] = ['plain', 'panto', 'feeder', 'trailer', 'bar'].map((model): Unit => ({ model, length: 158.75, width: 19.9, insets: [20, 20] }));
  // the cable along the roof runs from one pantograph to the other, so the cars from the third to the sixth keep together
  return formed(cab, {
    3: [plain],
    4: [panto, feeder],
    5: [plain, panto, feeder],
    6: [panto, feeder, trailer, bar],
    7: [plain, panto, feeder, trailer, bar],
    8: [plain, panto, feeder, trailer, bar, turnRound(plain)],
  });
})();

/** A power car, coaches of 25.5 m with 18 m between pivots, and a control car (`cab`) with a face like that of the power car. */
const CR200J = (() => {
  const engine: Unit = { model: 'engine', length: 123.45, width: 19.6, insets: [43.9, 22.65] };
  const [coach, bar] = ['coach', 'bar'].map((model): Unit => ({ model, length: 163, width: 19.5, insets: [25.25, 25.25] }));
  const cab: Unit = { model: 'cab', length: 173.15, width: 19.5, insets: [35.4, 25.25] };
  // the coach with the bar runs in the middle, the fifth vehicle of the nine that the real train has
  return (count: number): Unit[] => {
    const coaches = Array.from({ length: count - 2 }, (_, i) => (count > 3 && i === Math.floor((count - 2) / 2) ? bar : coach));
    return [engine, ...coaches, turnRound(cab)];
  };
})();

/** The same with bowed sides. Trains longer than nine have a second engine in the place of the control car, and most of their coaches have beds. */
const CR200JC = (() => {
  const engine: Unit = { model: 'engine', length: 122.95, width: 21, insets: [38.05, 22.05] };
  const cab: Unit = { model: 'cab', length: 174.6, width: 21, insets: [38.65, 23.45] };
  const car = (model: string): Unit => ({ model, length: 159.4, width: 21, insets: [23.45, 23.45] });
  const long: Order = [
    ['coach', 10], ['couchette', 10], ['couchette', 10], ['couchette', 10], ['couchette', 11], ['couchette', 13], ['couchette', 15], ['couchette', 17],
    ['bar', 10], ['sleeper', 10], ['sleeper', 12], ['sleeper', 16], ['couchette', 10], ['couchette', 14], ['couchette', 18], ['coach', 10],
  ];
  return (count: number): Unit[] => {
    if (count > 9) return [engine, ...picked(long, count).map(car), turnRound(engine)];
    // the coach with the bar runs in the middle again
    const coaches = Array.from({ length: count - 2 }, (_, i) => car(count > 3 && i === Math.ceil((count - 2) / 2) - 1 ? 'bar' : 'coach'));
    return [engine, ...coaches, turnRound(cab)];
  };
})();

/** The fast trains that were called 和谐号, and the one that followed them on ordinary lines. */
export const HARMONY: TrainType[] = [
  {
    id: 'crh380b',
    name: 'CRH380B 和谐号',
    family: '动车组',
    since: 2014,
    maxSpeedKmh: 310,
    scale: 160,
    about: '由 CRH3C 发展而来，原型是德国西门子的 ICE3。八节一列，四动四拖；同一家族的长编组 CRH380BL 改成 12 节试验时，跑到过时速 487.3 公里。',
    gap: 3.1,
    cars: { min: 2, max: 16, usual: 5, runs: [{ cars: 8 }, { cars: 16, note: 'CRH380BL' }] },
    liveries: [{ id: 'harmony', name: '和谐号', body: '#2f4d9d', number: 3741 }],
    units: CRH380B,
    // the long ones always ran by themselves
    couples: { with: [{ type: 'crh380b', cars: 8 }], most: 8, gap: 3.2, nose: [0.7, 2.6, 1.8] },
  },
  {
    id: 'crh5a',
    name: 'CRH5A 和谐号',
    family: '动车组',
    since: 2007,
    maxSpeedKmh: 250,
    scale: 160,
    about: '车体以意大利的 ETR600 摆式列车为原型，取消了摆式功能；八节一列，五动三拖。2007 年 4 月 18 日随第六次大提速在京哈线上线，几乎都在北方的路局；后来抗高寒的型号叫 CRH5G。',
    gap: 3.1,
    cars: { min: 2, max: 8, usual: 5, runs: [{ cars: 8 }] },
    liveries: [
      { id: 'harmony', name: '和谐号', body: '#3b66ab', number: 5043 },
      { id: 'first', name: '001A 进口原色', body: '#3f80b8' },
    ],
    units: CRH5A,
    couples: { with: [{ type: 'crh5a', cars: 8 }], gap: 5, nose: [3, 4.8] },
  },
  {
    id: 'cr200j',
    name: 'CR200J 绿巨人',
    family: '动车组',
    since: 2019,
    maxSpeedKmh: 160,
    scale: 160,
    about: '短编组一动八拖：动力车后面挂 25T 型拖车，末端的控制车也有司机室，动力车可以在前面拉，也可以在后面推。2019 年 1 月 5 日投入运营，最高时速 160 公里，官方昵称“绿巨人”。',
    gap: 3.1,
    cars: { min: 3, max: 9, usual: 5, runs: [{ cars: 9 }] },
    liveries: [{ id: 'green', name: '初代 绿底黄线', body: '#37a05c', number: 19 }],
    units: CR200J,
    couples: { with: [{ type: 'cr200j', cars: 9 }], end: 'rear', gap: 2, nose: [2.16, 3, 0.84] },
  },
  {
    id: 'cr200jc',
    name: 'CR200J-C 复兴号',
    family: '动车组',
    since: 2022,
    maxSpeedKmh: 160,
    scale: 160,
    about: '鼓形车体的 CR200J，车身加宽到 3.36 米，2022 年 11 月起换成白车身、墨绿窗带的新涂装。短编组一头是动力车，一头是控制车；长编组两头都是动力车，中间大多是卧车。',
    gap: 5,
    cars: { min: 3, max: 18, usual: 5, runs: [{ cars: 9, note: '短编组，一动八拖' }, { cars: 18, note: '长编组，两动十六拖' }] },
    liveries: [
      { id: 'white', name: '白绿新涂装', body: '#1f7149', number: 324 },
      { id: 'lancang', name: '澜沧号 老挝', body: '#2b478a', number: 401, most: 9, runs: [{ cars: 9 }] },
      { id: 'inspection', name: '综合检测', body: '#d9b23f', number: 9101, most: 6, runs: [{ cars: 6 }] },
    ],
    units: CR200JC,
    couples: { with: [{ type: 'cr200jc', cars: 9, own: ['white'] }], end: 'rear', most: 9, gap: 2, nose: [2.25, 2.76, 1.05] },
  },
];
