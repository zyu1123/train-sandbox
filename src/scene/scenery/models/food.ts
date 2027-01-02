import { atWindow, lamplit, paint } from '../../drawing/ink';
import type { Site } from '../kit/site';
import {
  P,
  aerial,
  airCon,
  awning,
  balcony,
  banner,
  bars,
  bush,
  carton,
  chillers,
  cloth,
  easel,
  gable,
  guard,
  hip,
  hippedGable,
  ivy,
  lantern,
  noren,
  pent,
  potted,
  powerPole,
  sash,
  vending,
  washing,
  waterTank,
} from '../kit/parts';
import { DEPTH, GROUND, INKS, MIDDLE, STOREY, fascia, flagSign, front, meander, onRoof, shell, slidingDoors, waves } from '../kit/shell';
import { type Drawing, drawing } from '../kit/sheet';
import { NAME as STATION } from '../kit/station';
import { TOWN } from '../kit/town';

/** Shops and places that have to do with eating and drinking. All names are made up. */

const { red, cream, gold, navy, brown, green } = INKS;

// ---------------------------------------------------------------------------
// What lies on the counters

type Goods =
  | 'tomato' | 'cabbage' | 'carrot' | 'radish' | 'aubergine' | 'orange' | 'banana' | 'apple' | 'cucumber' | 'pumpkin'
  | 'saury' | 'bream' | 'squid' | 'salmon' | 'tuna' | 'crab' | 'clams'
  | 'beef' | 'mince' | 'chicken' | 'sausage';

const ROUND: Partial<Record<Goods, [colour: string, light: string, r: number, high?: number]>> = {
  tomato: ['#cf3b2b', '#ee8a72', 0.62],
  apple: ['#b8342f', '#e8a06a', 0.7],
  orange: ['#e58a27', '#f6c06d', 0.6],
  cabbage: ['#7fa650', '#c3d694', 1.05],
  pumpkin: ['#4d6b3a', '#93a35b', 1.05, 0.8],
  clams: ['#8f8876', '#d8d0ba', 0.42, 0.32],
  mince: ['#c4574c', '#e79c8e', 0.4, 0.34],
};
const LONG: Partial<Record<Goods, [colour: string, tip: string, wide: number]>> = {
  carrot: ['#e07a2c', '#5b8a3c', 0.72],
  radish: ['#f1ecdd', '#6d9a45', 0.95],
  aubergine: ['#53386b', '#4f7a3d', 0.85],
  cucumber: ['#4c8040', '#8fb05c', 0.55],
  banana: ['#e8c23e', '#8a7a2c', 0.8],
  saury: ['#6f8ba0', '#c9d3d6', 0.62],
  squid: ['#ead9d0', '#c98f86', 0.95],
  sausage: ['#b5553f', '#d98a6a', 0.5],
  chicken: ['#eec1a0', '#f7ddc8', 1.1],
};

/** A tray of something to eat, seen from above. */
const tray = (goods: Goods, bed: string): Drawing =>
  drawing(`tray:${goods}`, 6.4, 4.8, (pen) => {
    pen.ground(bed);
    const [ball, stick] = [ROUND[goods], LONG[goods]];
    if (ball) {
      const [colour, light, r, high = r] = ball;
      for (let y = 0.35 + high, row = 0; y < 4.6 - high * 0.6; y += high * 1.7, row++) {
        for (let x = 0.35 + r + (row % 2) * r; x < 6.2 - r * 0.6; x += r * 2) pen.disc(x, y, r, colour, high).disc(x - r * 0.25, y + high * 0.3, r * 0.4, light, high * 0.35);
      }
    } else if (stick) {
      const [colour, tip, wide] = stick;
      for (let x = 0.4 + wide / 2; x < 6.1; x += wide * 1.08) {
        pen.round(x - wide / 2, x + wide / 2, 0.5, 4.2, wide / 2, colour).round(x - wide * 0.4, x + wide * 0.4, 3.7, 4.5, 0.2, tip);
      }
    } else if (goods === 'bream') {
      for (let y = 1; y < 4.6; y += 1.35) {
        pen.disc(2.9, y, 1.9, '#d2604f', 0.58).poly([[4.5, y], [5.8, y + 0.65], [5.5, y], [5.8, y - 0.65]], '#d2604f').disc(2.6, y - 0.12, 1.3, '#efb3a0', 0.24).disc(1.6, y + 0.14, 0.13, '#33261f');
      }
    } else if (goods === 'crab') {
      for (const [x, y] of [[1.8, 1.4], [4.6, 1.5], [3.2, 3.4]]) {
        for (const s of [-1, 1]) for (const k of [-0.5, 0, 0.5]) pen.line([[x, y], [x + s * 1.25, y + k + 0.35], [x + s * 1.5, y + k - 0.2]], 0.16, '#c9542f');
        pen.disc(x, y, 0.8, '#d8623a', 0.6);
      }
    } else {
      const [colour, line] = goods === 'salmon' ? ['#e8895c', '#f7cfb4'] : goods === 'tuna' ? ['#a3303a', '#cf6f72'] : ['#b43a3a', '#f0c9bd'];
      for (const x of [0.5, 2.5, 4.4]) {
        for (const y of [0.6, 2.6]) {
          pen.round(x, x + 1.6, y, y + 1.6, 0.3, colour);
          for (const k of [0.35, 0.75, 1.15]) pen.line([[x + 0.15, y + k], [x + 0.8, y + k + 0.2], [x + 1.45, y + k]], 0.12, line);
        }
      }
    }
  }, 16);

/** What something costs, and above it for how many of them if that is said. */
const price = (label: string): Drawing =>
  drawing(`price:${label}`, 2.8, 1.9, (pen) => {
    const [yen, many] = label.split(' ').reverse();
    pen.ground('#f7e27a').text(yen, 1.4, many ? 0.68 : 0.95, many ? 1.05 : 1.3, red, { max: 2.2 });
    if (many) pen.text(many, 1.4, 1.5, 0.6, brown, { type: 'round', max: 2.2 });
  }, 20);

/** Trays in a row, tipped towards the street, with the price in every one. */
function trays(b: Site, goods: Goods[], prices: string[], v: number, w: number, bed: string, rim = P.timber): void {
  goods.forEach((one, i) => {
    b.at((i - (goods.length - 1) / 2) * 7.04, v, w, () => {
      b.block(rim, -3.3, 3.3, -0.2, 1, -2.5, 2.5, false);
      b.at(0, 1.05, 0, () => b.drawn(tray(one, bed), 0, -2.4, 0), 0, Math.PI / 2);
      b.drawn(price(prices[i % prices.length]), 0.8, 1, -2);
    }, 0, -0.3);
  });
}

// ---------------------------------------------------------------------------

export function greengrocer(): Site {
  const { b, height } = shell({ width: 50, floors: 2, wall: paint('#e8dcc0'), open: 15, deep: 9, inside: paint('#9a8c74') });
  b.block(P.crate, -21.6, 21.6, 0.6, 5.6, -7, -2.2).block(P.crate, -21.6, 21.6, 0.6, 2.8, -2.2, 2.4);
  trays(b, ['cabbage', 'carrot', 'radish', 'pumpkin', 'aubergine', 'cucumber'], ['98円', '150', '3コ 200', '120'], 5.6, -4.7, '#5d4a30');
  trays(b, ['tomato', 'orange', 'banana', 'apple', 'cabbage', 'tomato'], ['1山 300', '80円', '250', '4コ 500'], 2.8, 0, '#5d4a30');
  awning(b, ['#2f7a45', cream], -24.4, 24.4, 17.4, 6, 3.6);
  b.board(
    fascia('yaoharu', 47, 7, (pen) => {
      pen.ground(green).fill(0, 47, 0, 0.7, '#f0c53c').fill(0, 47, 6.3, 7, '#f0c53c');
      pen.disc(4.4, 3.5, 2.5, '#d8452f').text('青果', 4.4, 3.5, 2, cream, { max: 4 });
      pen.text('やお春', 21.5, 3.45, 5, cream, { apart: 0.25 });
      pen.text('新鮮やさい・くだもの', 39, 4.55, 1.4, '#f6dc7c', { type: 'round', max: 13 }).text(`${STATION}駅前 ☎24-0831`, 39, 2.45, 1.2, cream, { type: 'round', max: 12 });
    }),
    paint('#23592f'),
    0,
    17.6,
    0,
    1.3,
  );
  sash(b, -12.5, GROUND + 5.4, 11, 7.6, { inside: 'both', sill: P.concrete });
  sash(b, 9, GROUND + 5.4, 11, 7.6, { inside: 'one', sill: P.concrete });
  bars(b, P.iron, -18.5, -6.5, GROUND + 5, GROUND + 8, 1, 8);
  b.block(P.iron, -18.8, -6.2, GROUND + 8, GROUND + 8.4, 0.5, 1.1);
  airCon(b, 20, GROUND + 4.6, 0.4, 7);
  // boxes on the pavement, and washing on the roof
  carton(b, 25.2, 0.6, 3.4, 'みかん', '#d9692b');
  carton(b, 25.4, 4.1, 3.2, 'トマト', '#3f8a4e', true);
  carton(b, -25.6, 0.6, 3.2, 'レタス', '#3f8a4e');
  b.facing(0);
  for (const x of [-14, 4]) b.block(P.steel, x - 0.25, x + 0.25, height, height + 7, 5.8, 6.2);
  washing(b, -13.6, 3.6, height + 6.6, 6, 2, null);
  aerial(b, 15, height, 12);
  return b;
}

export function fishmonger(): Site {
  const tiles = paint('#d3dedb', 'bricks');
  const { b, height } = shell({ width: 50, floors: 2, wall: tiles, open: 15, deep: 9, inside: paint('#a9bfc4'), flat: false });
  const white = paint('#e9ece4');
  b.block(white, -21.6, 21.6, 0.6, 5.6, -7, -2.2).block(white, -21.6, 21.6, 0.6, 2.8, -2.2, 2.4);
  trays(b, ['bream', 'squid', 'crab', 'saury', 'bream', 'clams'], ['780', '1ぱい 300', '1200', '3尾 380'], 5.6, -4.7, '#d9e6e8', white);
  trays(b, ['saury', 'salmon', 'tuna', 'clams', 'salmon', 'squid'], ['98', '1切 180', '特売', '600'], 2.8, 0, '#d9e6e8', white);
  awning(b, ['#2b62a0', cream], -24.4, 24.4, 17.4, 6, 3.6);
  b.board(
    fascia('uonami', 47, 7.6, (pen) => {
      pen.ground('#1f4c82');
      waves(pen, 0, 12, -0.4, 4, 1.5, '#1f4c82', '#8fb3cf');
      waves(pen, 35, 47, -0.4, 4, 1.5, '#1f4c82', '#8fb3cf');
      pen.text('魚波', 25.6, 3.95, 5.4, cream, { type: 'brush', apart: 0.16, edge: ['#1f4c82', 0.12] });
      pen.round(14.4, 18.4, 1.2, 6.4, 0.4, red).down('鮮魚', 16.4, 6.1, 2.1, cream, { max: 4.6 });
    }),
    paint('#173a63'),
    0,
    17.6,
    0,
    1.3,
  );
  // a wooden fish over the door, as large as a man
  b.at(-13, 32.6, 0.9, () => {
    const scales = paint('#c8563f');
    for (const u of [-3, 3]) b.block(P.brown, u - 0.4, u + 0.4, -0.4, 0.4, -0.9, 0, false);
    const body: [number, number][] = Array.from({ length: 14 }, (_, i) => [6.4 * Math.cos((i / 14) * 2 * Math.PI), 2.7 * Math.sin((i / 14) * 2 * Math.PI)]);
    b.prism(scales, body, 0, 0.7, false).prism(scales, [[5.4, 0], [9.6, -2.8], [8.8, 0], [9.6, 2.8]], 0, 0.6, false);
    b.prism(scales, [[-1.6, 2.4], [2.6, 2.2], [2, 3.7]], 0, 0.5, false);
    b.shape(P.ivory, [[-4.4, -1.4], [-1, -2.4], [3, -1.8], [4.6, -0.5], [-2, -0.6]], 0.75).disc(P.white, -4.4, 0.7, 0.62, 0.8, 10).disc(P.dark, -4.5, 0.7, 0.3, 0.9, 8);
    b.shape(paint('#8c2f24'), [[-2.7, -1.9], [-2.3, -0.1], [-2.7, 1.9], [-2.1, 1.9], [-1.7, -0.1], [-2.1, -1.9]], 0.78);
  });
  sash(b, 12, GROUND + 5.8, 13, 7.4, { inside: 'both', leaves: 3, sill: P.concrete });
  banner(b, 26.4, 4.6, '#2b62a0', cream, '朝どれ鮮魚');
  // boxes that the fish came in
  for (const [u, v] of [[-25.8, 0.6], [-25.8, 3.1], [-25.4, 5.6]]) b.block(P.white, u - 2.6, u + 2.6, v, v + 2.4, 1, 4.8).rect(paint('#5b86ad'), u - 2.6, u + 2.6, v + 0.9, v + 1.4, 4.85);
  gable(b.facing(0), paint('#66808f', 'tiles'), { width: 50, depth: DEPTH, eave: height, rise: 8, z: MIDDLE, wall: tiles, verge: P.white });
  return b;
}

export function butcher(): Site {
  const wall = paint('#dcc6a2');
  const { b, height } = shell({ width: 46, floors: 3, wall, open: 15.4, deep: 8, inside: paint('#e6e8e0', 'bricks') });
  // a chilled counter with a slanting glass, and the day's prices on the wall
  b.block(P.white, -19, 12, 0.6, 5.4, -4.4, 0.8).rect(paint('#c0453a'), -19, 12, 1.4, 2.6, 0.85);
  b.at(-3.5, 5.4, -2, () => trays(b, ['beef', 'mince', 'chicken', 'sausage'], ['580', '198', '120', '300'], 0, 0, '#dfe5df', P.white));
  b.block(P.white, -19, 12, 9.4, 9.9, -4.4, 0).facet(lamplit('#a9c0c1'), [[-19, 5.5, 0.7], [-18.4, 5.5, 0.7], [-18.4, 9.4, 0], [-19, 9.4, 0]], false);
  b.facet(lamplit('#a9c0c1'), [[11.4, 5.5, 0.7], [12, 5.5, 0.7], [12, 9.4, 0], [11.4, 9.4, 0]], false);
  ['和牛ロース', '国産もも肉', '豚こま切れ', '若どり', '合挽き', '手作りメンチ'].forEach((t, i) => {
    b.drawn(drawing(`strip:${t}`, 1.9, 5.4, (pen) => pen.ground(i % 2 ? '#f7e8a8' : cream).down(t, 0.95, 5.1, 1, i % 2 ? red : brown, { type: 'round', max: 4.8 })), -16.5 + i * 4.6, 9.9, -7.7);
  });
  // the stairs to the flats above have a door of their own
  b.block(wall, 13.4, 23, 0.6, 15.4, -8, -1).rect(P.bronze, 15, 21.4, 0.6, 13, -0.9).rect(P.dim, 16, 20.4, 6.6, 12, -0.7);
  awning(b, [red, cream], -22.6, 13, 17.6, 5.6, 3.2);
  b.board(
    fascia('marufuku', 43, 7, (pen) => {
      pen.ground('#bf3428').fill(0, 43, 0, 0.55, gold);
      pen.disc(5, 3.6, 2.7, cream).disc(5, 3.6, 2.25, '#bf3428').text('福', 5, 3.6, 3, cream, { type: 'mincho' });
      pen.text('お肉のまるふく', 24.6, 3.7, 4.2, cream, { type: 'round', max: 30 });
    }),
    paint('#8f261d'),
    0,
    17.7,
    0,
    1.3,
  );
  b.flag(flagSign('marufuku', 5, 14, (pen) => pen.ground('#bf3428').frame(0.3, 4.7, 0.3, 13.7, 0.25, cream).down('精肉惣菜', 2.5, 13.1, 2.9, cream, { max: 12.4 })), paint('#8f261d'), 21.6, 26, 0.8, 1.4);
  for (const i of [0, 1]) {
    const v = GROUND + 3.4 + i * STOREY;
    sash(b, -11.6, v + 0.8, 10, 9.2, { inside: i ? 'one' : 'both' });
    sash(b, 9, v + 3.2, 9, 6.6, { inside: i ? 'both' : undefined, sill: P.concrete });
    balcony(b, P.concrete, P.white, -21, -2.4, v, 3.4, 5.2, P.steel);
  }
  airCon(b, 18.6, GROUND + 4 + STOREY, 0.4, 6);
  washing(b, -20, -4, GROUND + STOREY + 13.4, 2.4, 1, GROUND + STOREY + 3.4);
  banner(b, 25.8, 4.8, '#f0c23c', '#a82c22', '揚げたてコロッケ');
  waterTank(onRoof({ b, height }), 11, 0, 8, true);
  aerial(b, -12, 0, 8, 10);
  return b;
}

export function ramen(): Site {
  const wall = paint('#ecd9a4');
  const { b, height, half } = shell({ width: 46, floors: 2, wall, open: 14.6, deep: 3, inside: paint('#7a4a34'), frame: P.bronze });
  const crimson = paint('#a5352a', 'ribs');
  b.rect(crimson, -half, half, 14.6, 17.6, 0.1);
  for (const [u0, u1] of [[-23, -13.4], [13.4, 23]]) b.block(crimson, u0, u1, 0.6, 14.6, -3, 0);
  slidingDoors(b, 0, 26, 13.6, -2.6, P.brown, 4, paint('#e4bf74', 'inner'));
  bars(b, P.brown, -12.4, 12.4, 3.2, 12.8, -2.3, 14, 0.22);
  noren(b, cloth('chuka', 24, 6.6, 4, '#f4ecd8', (pen) => {
    meander(pen, 0.4, 23.6, 5.5, 0.8, red);
    meander(pen, 0.4, 23.6, 0.3, 0.8, red);
    [...'中華そば'].forEach((c, i) => pen.text(c, 3 + i * 6, 3.25, 4.1, red, { type: 'brush' }));
  }), 0, 14.4, 0.3);
  pent(b, paint('#8f3227', 'ribs'), -24, 24, 18, 5, 2.4, 0.7);
  b.board(
    fascia('ryugetsu', 32, 7.4, (pen) => {
      pen.ground('#f0be36').frame(0.35, 31.65, 0.35, 7.05, 0.3, red);
      meander(pen, 0.9, 31.1, 0.9, 0.9, red);
      pen.text('らーめん', 11.4, 4.6, 4.3, red, { apart: -0.02, edge: [cream, 0.09] }).text('龍月', 25.6, 4.6, 4.4, '#3a2219', { type: 'brush', edge: [cream, 0.08] });
    }),
    paint('#8f261d'),
    -6,
    18.6,
    0,
    1.2,
  );
  // a tall sign that can be seen from the end of the street
  b.block(P.iron, 16, 16.8, 18, 30, 0, 1).block(P.iron, 20, 20.8, 18, 30, 0, 1);
  b.board(
    flagSign('ryugetsu', 7.6, 31, (pen) => {
      pen.ground(cream).fill(0, 7.6, 23.4, 31, '#b93226').text('龍月', 3.8, 27.2, 3.5, gold, { type: 'brush', max: 7 });
      pen.down('ラーメン', 3.8, 22.4, 5, red, { edge: ['#3a2219', 0.03], max: 21.4 });
    }),
    paint('#3d3230'),
    18.4,
    21,
    0.9,
    2.2,
  );
  sash(b, -9, 29, 14, 6, { frame: P.bronze, leaves: 3, inside: 'blind' });
  lantern(b, -18, 14, 2.4, '中華', true, 2.4, 3.4, 16.2);
  // the hood over the stoves breathes out over the roof
  b.facing(Math.PI / 2, half, 0, MIDDLE);
  b.block(P.steel, -10, -6.6, 11, 14.4, 0, 1.6).rod(P.steel, [-8.3, 13, 2.2], [-8.3, height + 7, 2.2], 1.35, { sides: 9, casts: true }).rod(P.steel, [-8.3, height + 7, 2.2], [-8.3, height + 9, 2.2], 2.2, { to: 0.9, sides: 9 });
  front(b);
  banner(b, -26.4, 4.2, '#b93226', '#f6dc7c', '餃子とビール');
  banner(b, 26.4, 4.2, '#f4ecd8', '#b93226', '冷し中華');
  vending(b, 18.6, 0.6);
  chillers(onRoof({ b, height }), 8, -0.4, 9);
  return b;
}

export function soba(): Site {
  const plaster = paint('#dcc493');
  const eave = GROUND + 14;
  const { b, half } = shell({ width: 44, floors: 2, tall: eave, wall: plaster, open: 14.4, deep: 4, inside: P.brown, frame: P.timber, flat: false });
  const slate = paint('#5b646a', 'pantiles');
  // timber posts and beams on the plaster
  for (const u of [-half + 0.5, -7.4, 7.4, half - 0.5]) b.block(P.brown, u - 0.5, u + 0.5, 0.6, eave, 0, 0.35);
  b.rect(P.brown, -half, half, eave - 1.2, eave, 0.3).rect(P.brown, -half, half, 22.4, 23.2, 0.3);
  // lattice to either side of the door
  for (const s of [-1, 1]) {
    const [u0, u1] = s < 0 ? [-half + 1, -8] : [8, half - 1];
    b.block(P.timber, u0, u1, 0.6, 4.6, -4, -0.4).rect(paint('#e7cd8e', 'inner'), u0, u1, 4.6, 14.2, -2.4);
    bars(b, P.brown, u0 + 0.2, u1 - 0.2, 4.6, 14.2, -0.6, 11, 0.42);
  }
  slidingDoors(b, 0, 15, 13.4, -3.4, P.timber, 2, paint('#e7cd8e', 'inner'));
  noren(b, cloth('soba', 14.4, 7.4, 3, '#27426b', (pen) => pen.frame(0.35, 14.05, 0.35, 7.05, 0.14, cream).text('そば', 7.2, 3.6, 4.8, cream, { type: 'brush', apart: 0.3 })), 0, 14.4, -0.4);
  pent(b, slate, -half - 1.4, half + 1.4, 21.4, 6.2, 3.4, 0.8, P.brown);
  // a thick plank stands on two feet on the little roof, leaning towards the street
  b.at(0, 21.2, 3, () => {
    for (const u of [-10, 10]) b.block(P.brown, u - 1, u + 1, -1.8, 0, -0.2, 1.1, false);
    b.board(fascia('yamaji', 27, 6.6, (pen) => {
      pen.ground('#d9b379');
      for (let y = 0.5; y < 6.4; y += 0.9) pen.line([[0, y], [9, y + 0.25], [18, y - 0.1], [27, y + 0.15]], 0.08, '#b98f55');
      pen.text('山路', 14.2, 3.3, 5.4, '#3a2618', { type: 'clerk', apart: 0.35 }).down('手打', 4.6, 6, 2, '#3a2618', { type: 'clerk' }).down('そば', 2.3, 6, 2, '#3a2618', { type: 'clerk' });
      pen.round(22.6, 25.8, 1.7, 4.9, 0.3, red).text('路', 24.2, 3.3, 2.5, cream, { type: 'mincho' });
    }), P.timber, 0, 0, 0, 0.9);
  }, 0, -0.12);
  for (const u of [-14.6, 0, 14.6]) {
    sash(b, u, 25.6, u ? 11.4 : 11.8, 7, { frame: P.brown, glass: P.curtain });
    guard(b, P.brown, u - 5.6, u + 5.6, 25.6, 32.6, 0.9, 9, 0.35);
  }
  lantern(b, -18.6, 17.4, 5.4, '手打', false, 1.8, 2.5, 17.7);
  // a bench with a red cloth under a paper parasol
  b.block(P.timber, 9, 19, 2.4, 3, 1.4, 5).rect(P.brown, 9.4, 10, 0.6, 2.4, 4.9).rect(P.brown, 18, 18.6, 0.6, 2.4, 4.9);
  b.block(paint('#b7342a'), 10, 18, 3, 3.35, 1.2, 5.2);
  b.rod(P.timber, [20.4, 0.6, 3.4], [20.4, 14.6, 3.4], 0.28, { sides: 5 }).rod(paint('#bd3a2e'), [20.4, 11, 3.4], [20.4, 14, 3.4], 5.2, { to: 0.2, sides: 12, casts: true });
  // bamboo by the door
  const cane = paint('#7f9148');
  for (const [u, w, high] of [[-20.4, 3, 15], [-19, 4.4, 12.5], [-21.4, 4.8, 11]]) {
    b.rod(cane, [u, 0.6, w], [u + 0.6, high, w], 0.3, { sides: 5 });
    for (let k = 0; k < 5; k++) b.shape(P.leaves, [[u + 0.4, high - 1.4 * k], [u + 2.6, high - 1.4 * k - 1.4], [u + 2.8, high - 1.4 * k - 0.8]], w + 0.3).shape(P.leaves, [[u + 0.4, high - 1.4 * k - 0.6], [u - 1.8, high - 1.4 * k - 1.2], [u - 1.6, high - 1.4 * k - 1.9]], w + 0.3);
  }
  bush(b, -14.4, 0.4, 3.6, 1.7);
  hippedGable(b.facing(0), slate, { width: 44, depth: DEPTH, eave, rise: 12, over: 3, z: MIDDLE, wall: plaster, verge: P.brown }, 30);
  return b;
}

export function izakaya(): Site {
  const [boards, plaster] = [paint('#5e4a3b', 'ribs'), paint('#cdb78f')];
  const { b, height, half } = shell({ width: 48, floors: 2, wall: plaster, open: 14.6, deep: 3, inside: paint('#4a3a30'), frame: P.bronze, flat: false });
  b.rect(boards, -half, half, 14.6, 22, 0.1);
  for (const [u0, u1] of [[-24, -8], [12, 24]]) b.block(boards, u0, u1, 0.6, 14.6, -3, 0);
  slidingDoors(b, 2, 18, 13.8, -2.6, P.timber, 2, paint('#e8c67e', 'inner'));
  bars(b, P.brown, -6.4, 10.4, 3.2, 13, -2.3, 10);
  noren(b, cloth('torimatsu', 17, 5.8, 5, '#a82c22', (pen) => pen.text('鳥まつ', 8.5, 2.8, 3.8, cream, { type: 'clerk', apart: 0.35 })), 2, 14.4, 0.2);
  // a letter on every lantern, under a tiled roof
  pent(b, paint('#4f565a', 'pantiles'), -25, 25, 20.4, 6.4, 3.2, 0.8, P.brown);
  [...'炭火焼鳥酒処'].forEach((c, i) => lantern(b, -22.2 + i * 4.7 + (i > 3 ? 21 : 0), 16.8, 4.4, c, true, 1.8, 2.1, 17.5));
  b.board(
    fascia('torimatsu', 34, 8.4, (pen) => {
      pen.ground('#3d2c22').frame(0.5, 33.5, 0.5, 7.9, 0.35, '#a98a55');
      pen.text('鳥まつ', 19, 4.1, 6.4, '#f3e6c6', { type: 'clerk', apart: 0.12 });
      pen.down('炭火', 5.6, 7.3, 1.7, '#e9b64c', { type: 'clerk' }).down('やきとり', 3.3, 7.3, 1.7, '#e9b64c', { type: 'clerk', max: 6.4 }).round(29.6, 32.6, 1.1, 4.1, 0.3, red).text('酒', 31.1, 2.6, 2.3, cream, { type: 'clerk' });
    }),
    P.brown,
    -5.4,
    22.4,
    0,
    1.1,
  );
  b.flag(flagSign('torimatsu', 5, 15, (pen) => {
    pen.ground('#f3eddb').fill(0, 5, 10, 15, red).text('酒', 2.5, 12.5, 3.8, cream, { type: 'clerk' });
    pen.down('鳥まつ', 2.5, 9.4, 2.7, navy, { type: 'clerk', max: 8.8 });
  }), P.white, 22.4, 21.6, 0.8, 1.5);
  sash(b, 17, 26, 8, 7.4, { frame: P.bronze, inside: 'blind' });
  // posters, crates of empties, a barrel, the menu
  b.drawn(drawing('poster:beer', 3.4, 6.4, (pen) => pen.ground('#e8b92f').round(0.9, 2.5, 0.8, 3.6, 0.2, '#f7efd9').fill(1, 2.4, 0.9, 2.7, '#d98a1e').down('生ビール', 1.7, 5.95, 0.85, red, { max: 2.2 })), -18.4, 5.4, 0.15);
  b.drawn(drawing('poster:sake', 3.2, 6, (pen) => pen.ground('#2f5a7c').down('純米酒', 1.6, 5.6, 1.5, cream, { type: 'brush', max: 5 })), -11.6, 5.4, 0.15);
  for (const [u, v, colour] of [[-21.4, 0.6, '#d8a22c'], [-21.4, 3.3, '#c2452f'], [-17.4, 0.6, '#c2452f']] as const) {
    b.block(paint(colour), u - 1.8, u + 1.8, v, v + 2.7, 0.6, 4).rect(P.dark, u - 1, u + 1, v + 1.6, v + 2.1, 4.05);
  }
  const straw = drawing('barrel', 14, 4.4, (pen) => {
    pen.ground('#e4d5ae').fill(0, 14, 0.5, 0.7, '#a98a55').fill(0, 14, 3.7, 3.9, '#a98a55');
    for (const x of [3.5, 10.5]) pen.disc(x, 2.2, 1.35, red).text('松', x, 2.2, 1.9, cream, { type: 'mincho' });
  });
  for (const [u, v] of [[14.6, 0.6], [19.2, 0.6], [16.9, 5]]) b.rod(P.crate, [u, v, 2.4], [u, v + 4.4, 2.4], 2.2, { sides: 12, on: straw });
  easel(b, drawing('menu:izakaya', 4.4, 6.6, (pen) => {
    pen.ground('#2f3d36').text('本日の一品', 2.2, 5.7, 0.8, '#f0c85a', { type: 'school', max: 4 });
    ['ねぎま 150', 'つくね 180', '煮込み 380', '生ビール 480'].forEach((t, i) => pen.text(t, 2.2, 4.5 - i * 1.05, 0.72, cream, { type: 'school', max: 4 }));
  }, 22), -9.6, 3.8);
  banner(b, 26, 4.4, '#b8322a', cream, '炭火やきとり');
  powerPole(b, -27, 4.8, { high: 63, wire: [-23.4, 37.6, 0.2], address: `${TOWN}町二丁目` });
  gable(b.facing(0), paint('#6d6a63', 'ribs'), { width: 48, depth: DEPTH, eave: height, rise: 7, over: 2, z: MIDDLE, wall: plaster });
  return b;
}

export function sushi(): Site {
  const plaster = paint('#efe8d8');
  const eave = GROUND + 14;
  const { b, half } = shell({ width: 46, floors: 2, tall: eave, wall: plaster, open: 14.4, deep: 4, inside: paint('#c79a62', 'boards'), frame: P.timber, flat: false });
  const cedar = paint('#c08d55', 'ribs');
  for (const [u0, u1] of [[-23, -9], [9, 23]]) b.block(cedar, u0, u1, 0.6, 14.4, -4, 0);
  const sea = drawing('tiles:sea', 14, 3.2, (pen) => {
    pen.ground('#2c5f8f');
    waves(pen, 0, 14, -0.2, 5, 0.9, '#2c5f8f', '#a9c6d6');
  });
  for (const s of [-1, 1]) b.drawn(sea, s * 16, 0.7, 0.1);
  slidingDoors(b, 0, 17, 13.4, -3.4, P.timber, 2, paint('#ecd7a4', 'inner'));
  bars(b, P.timber, -8, 8, 3.2, 12.6, -3.15, 16, 0.2);
  noren(b, cloth('hanashio', 16.6, 6.4, 4, '#1f3b66', (pen) => {
    waves(pen, 0, 16.6, -0.5, 2, 1.04, '#1f3b66', '#7fa0bf');
    pen.text('鮨 花潮', 8.3, 3.7, 3.6, cream, { type: 'brush', max: 15 });
  }), 0, 14.2, 0.2);
  pent(b, paint('#4e5a66', 'pantiles'), -half - 1, half + 1, 21, 5.6, 3, 0.8, P.timber);
  b.at(-3, 21, 2.6, () => {
    for (const u of [-10, 10]) b.block(P.timber, u - 0.8, u + 0.8, -2, 0, 0, 1, false);
    b.board(fascia('hanashio', 30, 6.8, (pen) => {
      pen.ground('#dfbd85');
      for (let y = 0.6; y < 6.8; y += 1) pen.line([[0, y], [10, y + 0.3], [20, y - 0.15], [30, y + 0.2]], 0.08, '#c19a5e');
      pen.text('鮨', 5.4, 3.4, 5.4, '#a82c22', { type: 'brush' }).text('花潮', 17.6, 3.4, 5.4, '#2f2119', { type: 'brush', apart: 0.25 });
      pen.round(26.2, 28.6, 0.8, 3.2, 0.2, '#a82c22').text('花', 27.4, 2, 1.9, cream, { type: 'mincho' });
    }), P.timber, 0, 0, 0, 1);
  }, 0, -0.1);
  // reed blinds before the windows upstairs
  const reed = paint('#c9ae74', 'boards');
  for (const u of [-13, 5]) {
    sash(b, u, 27, 13, 6.6, { frame: P.timber, sill: P.timber });
    b.rect(reed, u - 6.2, u + 0.2, 27.4, 34, 0.8);
  }
  lantern(b, 11.4, 17.2, 4.6, '鮨', false, 1.9, 2.6, 17.8);
  for (const u of [-20.6, -17.4]) b.drawn(drawing(`strip:${u}`, 2.2, 7, (pen) => pen.ground(cream).down(u < -20 ? 'おまかせ' : 'ちらし', 1.1, 6.6, 1.35, brown, { type: 'brush', max: 6.2 })), u, 5, 0.12);
  // a clipped pine in a glazed pot
  b.rod(paint('#46607a'), [18, 0.6, 3.4], [18, 3, 3.4], 1.5, { to: 1.9, sides: 9 }).rod(P.brown, [18, 3, 3.4], [16.7, 7.6, 3.4], 0.4, { sides: 5 }).rod(P.brown, [17.3, 5.1, 3.4], [15.2, 5.9, 3.4], 0.25, { sides: 4 });
  for (const [u, v, r] of [[16.4, 8.2, 2], [18.8, 6.2, 1.5], [15, 6, 1.4]]) b.ball(P.hedge, u, v, 3.4, r, r * 0.5, r, { round: 8, rows: 4 });
  hip(b.facing(0), paint('#4e5a66', 'pantiles'), { width: 46, depth: DEPTH, eave, rise: 10.5, over: 3, z: MIDDLE, verge: P.timber }, 14);
  return b;
}

/** Loaves, rolls and cakes in the window. */
const loaves = (): Drawing =>
  drawing('loaves', 15, 7.4, (pen) => {
    pen.ground('#e9d6ae');
    for (const y of [0.4, 2.8, 5.2]) pen.fill(0, 15, y - 0.4, y, '#8a6340');
    for (let i = 0; i < 6; i++) pen.disc(1.4 + i * 2.45, 1.3, 1.05, i % 2 ? '#c98a42' : '#b8722f', 0.8).disc(1.2 + i * 2.45, 1.6, 0.6, '#e2b06a', 0.3);
    for (let i = 0; i < 5; i++) {
      pen.round(0.5 + i * 2.95, 2.9 + i * 2.95, 2.8, 4.5, 0.6, '#c27d38');
      for (const k of [0.6, 1.2, 1.8]) pen.line([[0.5 + i * 2.95 + k, 3], [0.8 + i * 2.95 + k, 4.3]], 0.14, '#e9bd78');
    }
    for (let i = 0; i < 7; i++) pen.disc(1.2 + i * 2.1, 6, 0.85, ['#f1e3c4', '#d98f4f', '#c65a4a'][i % 3], 0.7).disc(1.2 + i * 2.1, 6.4, 0.3, red, 0.3);
  });

export function bakery(): Site {
  const stucco = paint('#f0dcb6');
  const { b, height, half } = shell({ width: 42, floors: 2, wall: stucco, open: 14.8, deep: 3.4, inside: paint('#c9a06a'), frame: P.white, flat: false });
  const wood = paint('#8a5c3a');
  b.block(wood, -half + 1.6, 4, 0.6, 4.4, -3.4, -0.2).block(wood, 12.4, half - 1.6, 0.6, 14.8, -3.4, -0.2);
  for (const u of [-11.8]) b.drawn(loaves(), u, 4.6, -1.4);
  b.rect(paint('#a9c0bd', 'inner'), -half + 1.6, 4, 12.2, 14.4, -1.3);
  for (const u of [-half + 1.6, -4, 3.6]) b.block(wood, u, u + 0.5, 4.4, 14.8, -1.4, -0.4);
  slidingDoors(b, 8.2, 7.6, 13.6, -3, wood, 1, paint('#c9d3c6', 'inner'));
  awning(b, ['#8a4f2f', '#f3e3c2'], -half - 0.4, half + 0.4, 18, 6.2, 3.6);
  b.board(
    fascia('komugi', 36, 6.6, (pen) => {
      pen.ground('#7a4a2d').frame(0.4, 35.6, 0.4, 6.2, 0.25, '#e2b56a');
      pen.text('ベーカリー', 9, 4.2, 2, '#f0d59a', { type: 'round', max: 11 }).text('BOULANGERIE', 9, 2, 1.3, '#f0d59a', { type: 'roman', max: 11 });
      pen.text('こむぎ', 23, 3.3, 4.6, cream, { type: 'round', apart: 0.1 });
      pen.line([[33, 0.9], [32.4, 3.2], [32.6, 5.6]], 0.16, '#e2b56a');
      for (let i = 0; i < 4; i++) for (const s of [-1, 1]) pen.disc(32.6 + s * 0.55, 2.8 + i * 0.75, 0.28, '#e2b56a', 0.42);
    }),
    wood,
    0,
    18.4,
    0,
    1.1,
  );
  // flower boxes, and a round window in the gable
  for (const u of [-10.4, 10.4]) {
    sash(b, u, GROUND + 5, 8.6, 7.8, { frame: P.white, inside: 'both' });
    b.block(paint('#7f8f86', 'boards'), u - 6.4, u - 4.7, GROUND + 4.8, GROUND + 13, 0.1, 0.5).block(paint('#7f8f86', 'boards'), u + 4.7, u + 6.4, GROUND + 4.8, GROUND + 13, 0.1, 0.5);
    b.block(wood, u - 4.4, u + 4.4, GROUND + 2.8, GROUND + 4.3, 0, 1.6);
    for (let k = -3; k <= 3; k++) b.disc(paint(k % 2 ? '#c9503e' : '#e0a93c', 'bare'), u + k * 1.25, GROUND + 4.8, 0.62, 1.4 + (k % 2) * 0.2, 7);
  }
  const roof = height + 12.4;
  b.disc(P.white, 0, height + 3.4, 2.7, 0.2, 16).disc(P.glass, 0, height + 3.4, 2.1, 0.35, 16).rect(P.white, -0.18, 0.18, height + 1.3, height + 5.5, 0.5).rect(P.white, -2.1, 2.1, height + 3.2, height + 3.6, 0.5);
  easel(b, drawing('menu:komugi', 4.6, 6.4, (pen) => {
    pen.ground('#34423b').text('焼きたて', 2.3, 5.4, 1.05, '#f0c85a', { type: 'round', max: 4 });
    ['食パン 280', 'メロンパン 160', 'カレーパン 180'].forEach((t, i) => pen.text(t, 2.3, 3.9 - i * 1.2, 0.72, cream, { type: 'round', max: 4.1 }));
  }, 22), 17, 3.6, wood);
  potted(b, -18.6, 2.6, 1.5);
  potted(b, 1.4, 1.6, 1.2);
  gable(b.facing(Math.PI / 2, 0, 0, 0), paint('#b8643f', 'pantiles'), { width: DEPTH, depth: 42, eave: height, rise: roof - height, over: 2.4, x: -MIDDLE, wall: stucco, verge: wood });
  b.facing(0).block(paint('#a8684c', 'bricks'), 9, 13, height + 2, height + 15, 8, 12).block(P.concrete, 8.6, 13.4, height + 15, height + 15.8, 7.6, 12.4);
  return b;
}

export function coffee(): Site {
  const brick = paint('#a5654b', 'bricks');
  const { b, half, height } = shell({ width: 46, floors: 3, wall: brick, open: 14.6, deep: 3, inside: P.brown, frame: P.white });
  const oak = paint('#54382a');
  b.block(oak, -half + 1.6, 6.4, 0.6, 5, -3, -0.2).block(oak, 15.6, half - 1.6, 0.6, 14.6, -3, -0.2);
  // lamps behind the glass, and coloured panes along the top of it
  b.rect(paint('#d9b776', 'inner'), -half + 1.6, 6.4, 5, 11.4, -1.6);
  const glazed = drawing('stained', 28, 3, (pen) => {
    pen.ground('#3a2a20');
    for (let i = 0; i < 14; i++) {
      pen.fill(0.2 + i * 2, 1.8 + i * 2, 0.2, 2.8, ['#c9573f', '#d9a441', '#5f8f6b', '#4f7da0'][i % 4]).poly([[1 + i * 2, 0.3], [1.7 + i * 2, 1.5], [1 + i * 2, 2.7], [0.3 + i * 2, 1.5]], ['#efc65a', '#a83a2f', '#efe0b8', '#d98a4a'][i % 4]);
    }
  });
  b.drawn(glazed, -7.5, 11.4, -1.5, 27.8, 3);
  for (let i = 0; i <= 4; i++) b.block(oak, -21.4 + i * 6.95, -20.8 + i * 6.95, 5, 14.6, -1.6, -0.6);
  slidingDoors(b, 11, 8.4, 13.4, -2.8, oak, 1, paint('#d9b776', 'inner'));
  b.disc(P.crate, 13.9, 7, 0.4, -2.3, 8);
  awning(b, ['#2f5a44'], -half - 0.4, half + 0.4, 17.4, 5.6, 3.4, 18);
  b.at(0, 14, 5.75, () => b.drawn(drawing('valance:komadori', 24, 1.7, (pen) => pen.ground('#2f5a44').text('COFFEE  &  SANDWICHES', 12, 0.85, 1.15, gold, { type: 'roman', max: 22 })), 0, -1.7, 0.05));
  b.board(
    fascia('komadori', 40, 6.8, (pen) => {
      pen.ground('#4a3226').frame(0.5, 39.5, 0.5, 6.3, 0.22, gold).frame(0.9, 39.1, 0.9, 5.9, 0.1, gold);
      pen.text('珈琲', 8, 3.4, 3.6, gold, { type: 'mincho', apart: 0.12 }).text('こまどり', 24.6, 3.4, 4.2, cream, { type: 'mincho', apart: 0.12 });
      // a robin
      pen.disc(36, 3.4, 1.2, '#d9713c', 1).disc(35.4, 4.4, 0.75, '#d9713c').poly([[36.8, 3.2], [38.4, 2.4], [38.2, 3.4]], '#8a5b3c').disc(35.2, 4.6, 0.14, '#2a1c16').poly([[34.75, 4.5], [34.2, 4.35], [34.75, 4.2]], gold);
    }),
    oak,
    0,
    17.7,
    0,
    1.1,
  );
  // tall windows with arched heads, and ivy
  for (const level of [0, 1]) {
    for (const u of [-14, 0, 14]) {
      const v = GROUND + 5 + level * STOREY;
      sash(b, u, v, 6.4, 7, { frame: P.white, inside: 'both', sill: P.concrete });
      const arch = Array.from({ length: 9 }, (_, i): [number, number] => [u + 3.6 * Math.cos((i * Math.PI) / 8), v + 7.2 + 2.2 * Math.sin((i * Math.PI) / 8)]);
      b.shape(P.white, arch, 0.15).shape(atWindow(P.glass, u, v), arch.map(([x, y]) => [u + (x - u) * 0.86, v + 7.4 + (y - v - 7.2) * 0.78]), 0.3);
    }
  }
  ivy(b, [[-21, 27, 3.2], [-20.8, 31.4, 2.9], [-21.2, 35.6, 2.7], [-20, 39.6, 2.6], [-21.4, 43, 2.2], [-17.6, 42, 2.2], [-20.6, 46.6, 1.7], [-14.6, 39.6, 1.6]].map(([u, v, r]) => [u, v, r] as const));
  // the lit sign on the pavement
  b.block(paint('#e9b93a'), -20.4, -15.8, 1.6, 11, 1.6, 3.6).block(P.dark, -19.6, -16.6, 0.6, 1.6, 1.9, 3.3);
  b.drawn(drawing('stand:komadori', 4.2, 9, (pen) => {
    pen.ground('#efc244').down('珈琲', 2.1, 8.6, 1.9, brown, { type: 'mincho', max: 4 });
    pen.round(0.9, 2.9, 1.2, 3, 0.5, cream).ring(3.05, 2.2, 0.45, 0.18, cream).fill(0.6, 3.2, 0.7, 0.95, cream).line([[1.5, 3.4], [1.7, 3.8], [1.5, 4.2]], 0.12, brown).line([[2.2, 3.4], [2.4, 3.8], [2.2, 4.2]], 0.12, brown);
  }), -18.1, 1.8, 3.65);
  potted(b, 17.4, 2.4, 1.6);
  potted(b, 20.8, 2.2, 1.3);
  b.facing(0).block(P.steel, -8, 0, height + 0.4, height + 5, 4, 9).block(P.steel, 6, 11, height + 0.4, height + 4, 6, 10);
  return b;
}

export function riceShop(): Site {
  const [plaster, tiles] = [paint('#efe9da'), paint('#4a5055', 'pantiles')];
  const eave = GROUND + 13;
  const { b, half } = shell({ width: 46, floors: 2, tall: eave, wall: plaster, open: 14.8, deep: 8, inside: paint('#8d7556'), frame: P.brown, flat: false });
  // the black and white tiles that keep fire and rain from a storehouse
  const namako = drawing('namako', 9, 8, (pen) => {
    pen.ground('#50565a');
    for (let i = -4; i < 6; i++) pen.line([[i * 2.6, 0], [i * 2.6 + 8, 8]], 0.42, '#ece6d6').line([[i * 2.6 + 8, 0], [i * 2.6, 8]], 0.42, '#ece6d6');
  });
  for (const s of [-1, 1]) {
    const u = s * (half - 4.5);
    b.block(plaster, u - 4.5, u + 4.5, 0.6, 14.8, -8, 0).drawn(namako, u, 0.8, 0.1);
  }
  // sacks of rice, piled up inside the open front
  const sack = drawing('sack', 5.6, 3.6, (pen) => pen.ground('#c9a470').fill(0, 5.6, 0.3, 0.5, '#8a6a40').fill(0, 5.6, 3.1, 3.3, '#8a6a40').disc(2.8, 1.8, 1.25, red).text('米', 2.8, 1.8, 1.9, cream, { type: 'mincho' }));
  for (let row = 0; row < 3; row++) {
    for (let i = 0; i < 4 - row; i++) b.block(P.box, -12 + row * 1.6 + i * 6, -6.4 + row * 1.6 + i * 6, 0.8 + row * 3.3, 4 + row * 3.3, -5.4, -1.2).drawn(sack, -9.2 + row * 1.6 + i * 6, 0.8 + row * 3.3, -1.1, 5.4, 3.2);
  }
  noren(b, cloth('tawaraya', 26, 5, 6, '#6b4a2f', (pen) => pen.text('お米 たわらや', 13, 2.4, 3, cream, { type: 'clerk', max: 23 })), 0, 14.6, 0.2);
  pent(b, tiles, -half - 1.6, half + 1.6, 21.6, 6.4, 3.4, 0.9, P.brown);
  b.at(0, 21.4, 2.8, () => {
    for (const u of [-11, 11]) b.block(P.brown, u - 0.9, u + 0.9, -1.8, 0, 0, 1.1, false);
    b.board(fascia('tawaraya', 32, 7, (pen) => {
      pen.ground('#5a3d29').frame(0.5, 31.5, 0.5, 6.5, 0.3, '#caa25c');
      pen.disc(5, 3.5, 2.6, red).text('米', 5, 3.5, 3.6, cream, { type: 'mincho' }).text('たわらや', 19, 3.5, 4.4, '#f1d999', { type: 'clerk', apart: 0.08 });
    }), P.brown, 0, 0, 0, 1.1);
  }, 0, -0.1);
  // small windows with thick shutters
  for (const u of [-13, 13]) {
    b.block(plaster, u - 4.2, u + 4.2, 26.8, 33.6, 0, 0.8).rect(P.brown, u - 2.8, u + 2.8, 27.6, 32.8, 0.85);
    bars(b, P.steel, u - 2.4, u + 2.4, 27.8, 32.6, 1, 4, 0.3);
    for (const s of [-1, 1]) b.block(P.white, u + s * 5.6 - 1.3, u + s * 5.6 + 1.3, 27, 33.4, 0, 1);
  }
  b.rect(paint('#50565a'), -half, half, 23.6, 24.4, 0.15).rect(paint('#50565a'), -half, half, eave - 2, eave - 1.2, 0.15);
  banner(b, 25.8, 4.4, '#3f7a4a', '#f6e27a', '新米入りました');
  b.rod(P.crate, [-20, 0.6, 3.6], [-20, 5, 3.6], 2, { to: 2.3, sides: 10 });
  potted(b, 17.6, 3, 1.3);
  gable(b.facing(0), tiles, { width: 46, depth: DEPTH, eave, rise: 12.5, over: 2.6, z: MIDDLE, wall: plaster, verge: P.white });
  // the family mark under each gable
  for (const s of [-1, 1]) b.facing((s * Math.PI) / 2, s * half, 0, MIDDLE).disc(paint('#50565a'), 0, eave + 4.4, 2, 0.15, 16).disc(plaster, 0, eave + 4.4, 1.6, 0.25, 16).drawn(drawing('mark:tawara', 2.4, 2.4, (pen) => pen.ground('#efe9da').text('俵', 1.2, 1.2, 1.7, '#50565a', { type: 'mincho' })), 0, eave + 3.2, 0.35);
  return b;
}
