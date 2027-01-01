import { type Middles, type TrainType, byTurns, multipleUnit, picked, turnRound } from '../kinds';

/**
 * The cars a 103 series train is made of. Motor cars come in pairs, one with
 * the pantograph and one with the auxiliary machines; the plain trailers go
 * wherever the count needs them. The three-car set has an unpaired motor car,
 * which the real railway never ran.
 */
const JNR_103: Record<number, string[]> = {
  2: [],
  3: ['M'],
  4: ['M', "M'"],
  5: ['M', "M'", 'T'],
  6: ['M', "M'", 'M', "M'"],
  7: ['M', "M'", 'T', 'M', "M'"],
  8: ['M', "M'", 'T', 'T', 'M', "M'"],
  9: ['M', "M'", 'T', 'M', "M'", 'M', "M'"],
  10: ['M', "M'", 'T', 'M', "M'", 'T', 'M', "M'"],
};

/** The trains of the Yamanote Line have eleven cars, with pantographs on the third, the sixth and the ninth. */
const E235: Middles = (count) =>
  picked([['plain', 11], ['motor', 3], ['plain', 4], ['plain', 9], ['motor', 5], ['plain', 6], ['plain', 10], ['motor', 7], ['plain', 8]], count);

const JNR_103_CAR = { length: 130, width: 18.7, insets: [19, 19] } as const;

/** Trains with many doors, for short distances. */
export const COMMUTER: TrainType[] = [
  {
    id: '103',
    name: '103系',
    family: '通勤近郊',
    since: 1963,
    maxSpeedKmh: 100,
    scale: 150,
    about: '国铁时代最有代表性的通勤电车，前后造了三千多辆。一条线路一种颜色，东京人靠颜色认车。',
    gap: 3.33,
    cars: { min: 2, max: 10, usual: 4, runs: [{ cars: 4 }, { cars: 6 }, { cars: 7 }, { cars: 8 }, { cars: 10 }] },
    liveries: [
      { id: 'yamanote', name: '山手线', body: '#86b653', blind: '山手線', run: '61G', number: 61 },
      { id: 'chuo', name: '中央线快速', body: '#ea6a2e', blind: '東京', run: '53T', number: 113 },
      { id: 'keihin', name: '京滨东北线', body: '#2f9fd4', blind: '大宮', run: '25A', number: 188 },
      { id: 'sobu', name: '总武线各停', body: '#f1c31f', blind: '千葉', run: '09B', number: 85 },
      { id: 'joban', name: '常磐线快速', body: '#18a48c', blind: '上野', run: '41H', number: 147 },
    ],
    units: multipleUnit({ ...JNR_103_CAR, model: 'Tc' }, JNR_103_CAR, (count) => JNR_103[count] ?? JNR_103[4]),
    couples: { with: [{ type: '103', cars: 5 }], gap: 4.6 },
  },
  {
    id: '115',
    name: '115系',
    family: '通勤近郊',
    since: 1963,
    maxSpeedKmh: 100,
    scale: 150,
    about: '给又冷又陡的线路造的近郊电车，下长坡可以用电制动压住速度。门间是面对面的坐席，橙配绿叫“湘南色”。',
    gap: 3.33,
    cars: { min: 2, max: 8, usual: 4, runs: [{ cars: 3 }, { cars: 4 }, { cars: 7 }] },
    liveries: [
      { id: 'shonan', name: '湘南色', body: '#ea7830', blind: '高崎', number: 304 },
      { id: 'yokosuka', name: '横须贺色', body: '#2d4c7c', blind: '甲府', number: 318 },
    ],
    units: multipleUnit(
      { model: 'cab', length: 130, width: 19.33, insets: [18, 17.5] },
      { length: 130, width: 19.33, insets: [17.5, 17.5] },
      byTurns('power', 'motor'),
    ),
    couples: { with: [{ type: '115', cars: 4 }], gap: 4.6, through: true },
  },
  {
    id: 'e235',
    name: 'E235系',
    family: '通勤近郊',
    since: 2015,
    maxSpeedKmh: 120,
    scale: 150,
    about: '现在的山手线。车门整扇刷成绿色，车头的黑色玻璃下面是一片由密到疏的圆点。',
    gap: 3.33,
    cars: { min: 2, max: 11, usual: 4, runs: [{ cars: 11 }] },
    liveries: [{ id: 'yamanote', name: '山手线', body: '#84c342', blind: '山手線', run: '0615G', number: 9 }],
    units: multipleUnit(
      { model: 'cab', length: 130.5, width: 19.67, insets: [19.5, 19] },
      { length: 130, width: 19.67, insets: [19, 19] },
      E235,
    ),
  },
  {
    id: 'e233',
    name: 'E233系',
    family: '通勤近郊',
    since: 2006,
    maxSpeedKmh: 100,
    scale: 150,
    about: '在中央线接 201 系的班。不锈钢车身只贴一条线路色的带子，换个颜色就去了别的线路。',
    gap: 3.33,
    cars: { min: 2, max: 10, usual: 4 },
    liveries: [
      { id: 'chuo', name: '中央线快速', body: '#ee7a2c', blind: '中央特快', run: '1242T', number: 23, runs: [{ cars: 4 }, { cars: 6 }, { cars: 10 }] },
      { id: 'keihin', name: '京滨东北线', body: '#1c86c4', blind: '大船', run: '1201B', number: 1075, runs: [{ cars: 10 }] },
      { id: 'keiyo', name: '京叶线', body: '#d3253a', blind: '海浜幕張', run: '1039Y', number: 5001, runs: [{ cars: 4 }, { cars: 6 }, { cars: 10 }] },
      { id: 'yokohama', name: '横滨线', body: '#8fc043', blind: '八王子', run: '1313K', number: 6028, runs: [{ cars: 8 }] },
      { id: 'saikyo', name: '埼京线', body: '#148a62', blind: '埼京・川越線', run: '810S', number: 7032, runs: [{ cars: 10 }] },
      { id: 'nambu', name: '南武线', body: '#f2bf2c', blind: '南武線', run: '1054F', number: 8010, runs: [{ cars: 6 }] },
    ],
    units: multipleUnit(
      { model: 'cab', length: 131.6, width: 19.67, insets: [20.6, 19] },
      { length: 130, width: 19.67, insets: [19, 19] },
      byTurns('motor', 'plain'),
    ),
    // the trains of ten on the Chuo and the Keiyo Line can be parted into six and four
    couples: { with: [{ type: 'e233', cars: 4, own: ['chuo', 'keiyo'] }], gap: 3.33 },
  },
  {
    id: 'metro1000',
    name: '银座线1000系',
    family: '通勤近郊',
    since: 2012,
    maxSpeedKmh: 65,
    scale: 150,
    about: '东京地铁银座线。柠檬黄的车身、红色的车顶，照着 1927 年日本第一条地铁的头一批车做的。',
    gap: 3,
    cars: { min: 2, max: 6, usual: 6, runs: [{ cars: 6 }] },
    liveries: [{ id: 'ginza', name: '柠檬黄', body: '#eec92a', blind: '浅草', run: '77', number: 601 }],
    units: multipleUnit(
      { model: 'cab', length: 105.4, width: 17, insets: [18, 17] },
      { length: 104, width: 17, insets: [17, 17] },
      byTurns('motor'),
    ),
  },
  {
    id: 'hankyu1000',
    name: '阪急1000系',
    family: '通勤近郊',
    since: 2013,
    maxSpeedKmh: 115,
    scale: 150,
    about: '跑在大阪和神户之间。车身是阪急一贯的深栗色，车里是桃花心木纹的墙板和橄榄绿的绒面座椅。',
    gap: 3.4,
    cars: { min: 2, max: 8, usual: 4, runs: [{ cars: 8 }] },
    liveries: [{ id: 'maroon', name: '阪急栗色', body: '#6a1a30', blind: '大阪梅田', run: '特急', number: 1004 }],
    units: multipleUnit(
      { model: 'cab', length: 123.5, width: 18.47, insets: [18.5, 17.5] },
      { length: 123.2, width: 18.47, insets: [17.5, 17.5] },
      byTurns('power', 'plain', 'plain'),
    ),
  },
  {
    id: 'keikyu2100',
    name: '京急2100形',
    family: '通勤近郊',
    since: 1998,
    maxSpeedKmh: 120,
    scale: 150,
    about: '往来品川和三崎口的快特，座椅全部朝着前进方向。早年装西门子的变频器，起步时会“唱”出音阶，人称“唱歌的电车”。',
    gap: 3.33,
    cars: { min: 2, max: 8, usual: 4, runs: [{ cars: 8 }] },
    liveries: [
      { id: 'keikyu', name: '京急红', body: '#d0282e', blind: '三崎口', run: '5A', number: 2101 },
      { id: 'bluesky', name: 'BLUE SKY TRAIN', body: '#2d86da', blind: '京急久里浜', run: '7A', number: 2133 },
    ],
    units: multipleUnit(
      { model: 'cab', length: 117.8, width: 18.53, insets: [19.4, 18.4] },
      { length: 116.67, width: 18.53, insets: [18.3, 18.3] },
      byTurns('plain', 'pan', 'plain', 'plain', 'plain', 'pan'),
    ),
  },
  {
    id: 'enoden300',
    name: '江之电300形',
    family: '通勤近郊',
    since: 1956,
    maxSpeedKmh: 45,
    scale: 150,
    about: '贴着海边和人家屋檐开的小电车。两节车身合用中间一台转向架，急弯也过得去；如今只剩 305 这一组还在跑。',
    gap: 3.6,
    cars: { min: 2, max: 4, usual: 2, step: 2 },
    liveries: [{ id: 'green', name: '绿与奶油', body: '#2c8a52', blind: '藤沢・鎌倉', number: 305 }],
    // the pivot of the bogie they share lies in the middle of the gap
    units: (count) =>
      Array.from({ length: count / 2 }, () => [
        { model: 'pan', length: 76, width: 16, insets: [20, -2.1] as const, gap: 4.2 },
        turnRound({ model: 'plain', length: 76, width: 16, insets: [20, -2.1] }),
      ]).flat(),
  },
  {
    id: 'tama',
    name: '2270系 小玉电车',
    family: '通勤近郊',
    since: 1969,
    maxSpeedKmh: 60,
    scale: 150,
    about: '和歌山电铁贵志川线上的两节小电车，前身是南海的 22000 系。2009 年 3 月，白色车身上画了一百零一只三花猫站长“小玉”，车门边还有一串串猫爪印。',
    gap: 3.33,
    cars: { min: 2, max: 2, usual: 2, runs: [{ cars: 2 }] },
    liveries: [{ id: 'tama', name: '小玉电车', body: '#f4f0e4', blind: '貴志', number: 2275 }],
    // both cars carry a cab at the outer end; the rear one is the same car turned round
    units: () => [
      { model: 'cab', length: 118.17, width: 18.13, insets: [20.75, 20.75] },
      turnRound({ model: 'rear', length: 118.17, width: 18.13, insets: [20.75, 20.75] }),
    ],
  },
];
