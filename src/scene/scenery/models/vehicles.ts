import { paint } from '../../drawing/ink';
import { ARMY, type Vehicle } from '../../trains/loads/army';
import { here } from '../kit/country';
import { P } from '../kit/parts';
import type { SignPen } from '../kit/pen';
import { type Drawing, drawing } from '../kit/sheet';
import { INKS } from '../kit/shell';
import { type Kinds, type Looks, Site, each } from '../kit/site';
import { TOWN } from '../kit/town';
import { type CarShape, type Livery, boxTruck, bus, digger, fireEngine, flanks, keiTruck, motorCar, taxi, tractor, trailer, van } from '../kit/vehicles';

/** What stands about on the roads: whose it is, and what is on it. There are no such firms anywhere. */

const { red, cream, gold, navy, brown, green } = INKS;

const standing = (make: (b: Site) => void): Site => {
  const b = new Site();
  b.facing(Math.PI);
  make(b);
  return b;
};

const CARS: Readonly<Record<string, readonly [colour: string, shape: CarShape, roof?: string]>> = {
  white: ['#e8e2d1', 'hatch'],
  'little-red': ['#b8432f', 'kei'],
  blue: ['#4c6d86', 'saloon'],
  'little-yellow': ['#dcae45', 'kei', '#efe6cf'],
  grey: ['#8d9089', 'hatch'],
  green: ['#5f7a5a', 'saloon'],
  'little-green': ['#9fb39a', 'kei'],
  black: ['#47433f', 'saloon'],
  orange: ['#cf7a3c', 'hatch'],
};

const lettered = (name: string, ground: string, draw: (pen: SignPen) => void): Drawing => drawing(`van:${name}`, 18, 5.4, (pen) => draw(pen.ground(ground)), 12);

const VANS: Looks = {
  parcels: () => standing((b) => van(b, '#e8e0cb', lettered('parcels', '#e8e0cb', (pen) => pen.disc(3, 2.7, 2.1, '#d9782f').text(here('急', '快', 'P'), 3, 2.7, 2.6, cream, { type: 'brush' }).text(here(`${TOWN}便`, '快递', 'PARCELS'), 11.4, 3.3, 2.5, '#8a4a22', { type: 'heavy', max: 12 }).text(here('きょう送って、あしたとどく', '今天寄 明天到', 'here today, there tomorrow'), 11.4, 1.1, 0.95, '#8a4a22', { type: 'round', max: 12 })), { stripe: '#d9782f' })),
  bakery: () => standing((b) => van(b, '#d9b98c', lettered('bakery', '#d9b98c', (pen) => pen.disc(3.2, 2.7, 2, '#a8642f', 1.5).disc(3.2, 3, 1.3, '#c98a4c', 0.7).text(here(`${TOWN}パン`, '面包房', 'BAKERY'), 11, 3.1, 2.9, brown, { type: 'round', max: 12 }).text(here('焼きたて', '现烤现卖', 'fresh every day'), 11, 0.95, 1, brown, { type: 'round' })))),
  laundry: () => standing((b) => van(b, '#7fa3a5', lettered('laundry', '#7fa3a5', (pen) => pen.text(here('クリーニング', '洗衣店', 'LAUNDRY'), 9, 3.4, 2.3, cream, { type: 'round', max: 16 }).text(here('しらゆき舎', '上门取送', 'white as snow'), 9, 1.2, 1.5, cream, { type: 'round', max: 14 })))),
  passengers: () => standing((b) => van(b, '#a9ada3')),
  ambulance: () => standing((b) => van(b, '#efeadc', lettered('ambulance', '#efeadc', (pen) => pen.text(here('救急車', '急救 120', 'AMBULANCE'), 9, 2.7, 3.2, red, { type: 'heavy', max: 15 })), { stripe: '#c5372a', blue: true })),
};

/** What farmers and builders take along. */
const LOADS: Readonly<Record<string, ((b: Site) => void) | undefined>> = {
  empty: undefined,
  cabbages: (b) => {
    b.block(P.crate, -4.2, 4.2, 0, 2.8, -6.6, 6.6, false);
    for (let i = 0; i < 15; i++) b.ball(paint('#9dab66', 'leaves'), -2.9 + (i % 3) * 2.9, 3.3, -5.2 + Math.floor(i / 3) * 2.6, 1.45, 1.2, 1.4, { round: 7, rows: 4, rough: 0.12 });
  },
  straw: (b) => {
    for (const [u, v, w] of [[-2.2, 1.7, -3.4], [2.2, 1.7, -3.4], [-2.2, 1.7, 3.4], [2.2, 1.7, 3.4], [0, 4.9, 0]]) b.block(paint('#cdb36c', 'needles'), u - 2, u + 2, v - 1.6, v + 1.6, w - 3, w + 3);
  },
  timber: (b) => {
    for (let i = 0; i < 9; i++) b.block(paint(i % 2 ? '#c9a673' : '#bd9864'), -3.6 + (i % 4) * 1.9, -2 + (i % 4) * 1.9, Math.floor(i / 4) * 0.9, 0.8 + Math.floor(i / 4) * 0.9, -7, 7.4, false);
  },
};

/** Their colours, and where they go to in Japan, in China and in the West. */
const BUSES: Readonly<Record<string, readonly [livery: Livery, japan: string, china: string, west: string]>> = {
  green: [{ body: '#e6dcc0', band: '#4f7f69' }, 'ゴブリン駅', '1路 火车站', '1 STATION'],
  red: [{ body: '#e8dfca', band: '#b0402f', line: '#d9a13a' }, '市民病院', '2路 人民医院', '2 HOSPITAL'],
  blue: [{ body: '#b9c8c6', band: '#35607f' }, 'はなぞの', '5路 花园', '5 HARBOUR'],
  orange: [{ body: '#d9a35a', band: '#a8522f' }, 'かぜのおか', '8路 风口', '8 HILLSIDE'],
};

const side = (name: string, ground: string, draw: (pen: SignPen) => void): Drawing => drawing(`truck:${name}`, 38, 12, (pen) => draw(pen.ground(ground)), 9);

const TRUCKS: Looks = {
  removals: () =>
    standing((b) => boxTruck(b, '#3f7d86', '#e7dfca', side('removals', '#e7dfca', (pen) => {
      pen.poly([[2, 1.4], [13, 1.4], [13, 7], [7.5, 11], [2, 7]], '#3f7d86').fill(6, 9, 1.4, 5.4, '#e7dfca').disc(4.4, 1.6, 1.1, brown).disc(10.6, 1.6, 1.1, brown);
      pen.text(here('てんとう引越社', '搬家公司', 'REMOVALS'), 25.6, 7.6, 3.4, '#a8402f', { type: 'heavy', max: 22 }).text(here('まごころ こめて', '轻拿轻放', 'handled with care'), 25.6, 3, 2.1, '#3f7d86', { type: 'round', max: 20 });
    }))),
  milk: () =>
    standing((b) => boxTruck(b, '#e8e2d1', '#e8e2d1', side('milk', '#e8e2d1', (pen) => {
      pen.fill(0, 38, 0, 3.4, '#5f8f5a').disc(8, 7, 3.6, '#5f7fa0').text(here('牛乳', '牛奶', 'M'), 8, 7, 3.2, cream, { type: 'heavy' }).text(here(`${TOWN}牧場`, '草原牧场', 'MEADOW DAIRY'), 25, 7.6, 3.6, navy, { type: 'round', max: 22 });
    }))),
  plain: () => standing((b) => boxTruck(b, '#c9803c', '#b9b7aa')),
  vegetables: () =>
    standing((b) => boxTruck(b, '#5f7f55', '#dfd8bd', side('vegetables', '#dfd8bd', (pen) => {
      for (const [x, colour] of [[4, '#d9782f'], [8.6, '#7f9a4a'], [13.2, '#b8432f']] as const) pen.disc(x, 5, 2.1, colour).fill(x - 0.3, x + 0.3, 6.9, 8.4, green);
      pen.text(here(`青果 ${TOWN}市場`, '蔬菜 批发市场', 'FRUIT & VEG'), 26.4, 6, 3.6, green, { type: 'heavy', max: 20 });
    }))),
};

/** A box of twelve metres, corrugated all over. */
const container = (colour: string) => (b: Site): void => {
  const [coat, edge] = [paint(colour, 'ribs'), P.steel];
  b.block(coat, -8, 8, 0, 17.4, -51, 30);
  flanks(b, 8, (at) => at.rect(edge, -51, 30, 0, 0.8, 0.05).rect(edge, -51, 30, 16.6, 17.4, 0.05).rect(edge, -51, -50.2, 0, 17.4, 0.06).rect(edge, 29.2, 30, 0, 17.4, 0.06));
  b.at(0, 0, 0, () => {
    b.rect(edge, -8, 8, 0, 17.4, 51.05).rect(paint(colour), -7.3, -0.2, 0.7, 16.7, 51.15).rect(paint(colour), 0.2, 7.3, 0.7, 16.7, 51.15);
    for (const u of [-5.4, -2.2, 2.2, 5.4]) b.rect(edge, u - 0.15, u + 0.15, 0.7, 16.7, 51.3);
  }, Math.PI);
};

/** What else an army may have standing about, so far back that a gun that reaches out in front is within its ground. */
const parked = (kind: Vehicle, back = 0) => (): Site => standing((b) => b.at(0, 0, -back, () => ARMY[kind](b)));

export const VEHICLES: Kinds = {
  car: each(Object.keys(CARS), (name) => {
    const [colour, shape, roof] = CARS[name];
    return standing((b) => motorCar(b, colour, shape, { roof }));
  }),
  taxi: each(['#48535c', '#d3a13c', '#4f7b66'], (colour) => standing((b) => taxi(b, colour))),
  van: VANS,
  'kei-truck': each(Object.keys(LOADS), (name) => standing((b) => keiTruck(b, name === 'timber' ? '#8fa7ab' : '#e8e2d1', LOADS[name]))),
  bus: each(Object.keys(BUSES), (name) => {
    const [livery, japan, china, west] = BUSES[name];
    return standing((b) => bus(b, livery, here(japan, china, west)));
  }),
  truck: TRUCKS,
  trailer: { red: () => standing((b) => trailer(b, '#e6dfcc', container('#a34a3a'))), blue: () => standing((b) => trailer(b, '#b8402f', container('#4f7691'))), green: () => standing((b) => trailer(b, '#3f6f8a', container('#5d8068'))) },
  'fire-engine': { '': () => standing(fireEngine) },
  tractor: each(['#b8402f', '#4c7391'], (colour) => standing((b) => tractor(b, colour))),
  // with its arm out in front, it stands as far back as that reaches forward
  digger: each([gold, '#c9793a'], (colour) => standing((b) => b.at(-3, 0, -8, () => digger(b, colour)))),
  'army-tank': { type61: parked('tank61', 5.4), type59: parked('tank59', 5.4) },
  'army-carrier': { wheels: parked('carrier96'), tracks: parked('carrier63') },
  'army-truck': { flat: parked('lorryJapan'), bonnet: parked('lorryChina') },
  'army-jeep': { olive: parked('jeepJapan'), green: parked('jeepChina') },
  howitzer: { olive: parked('howitzerJapan', -1), green: parked('howitzerChina', -1) },
  'army-tank-cn': { type59: parked('tank59', 5.4) },
  'army-carrier-cn': { tracks: parked('carrier63') },
  'army-truck-cn': { bonnet: parked('lorryChina') },
  'army-jeep-cn': { green: parked('jeepChina') },
  'howitzer-cn': { green: parked('howitzerChina', -1) },
};
