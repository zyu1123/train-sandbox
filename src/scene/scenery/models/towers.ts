import { type Paint, paint } from '../../drawing/ink';
import { cider, spa } from '../kit/adverts';
import { here } from '../kit/country';
import { FRAME, P, aerial, airCon, awning, bedding, bicycle, chillers, cloth, hut, lantern, noren, parapet, potted, ribbon, sapling, sash, vending, washing, waterTank } from '../kit/parts';
import { type Drawing, drawing } from '../kit/sheet';
import { INKS, fascia, slidingDoors } from '../kit/shell';
import { type Kinds, Site, type Spot, choose, each, pick } from '../kit/site';
import { TOWN } from '../kit/town';

/** Tall buildings by a station: full of tenants with a sign each, offices, a hotel, a department store, and flats. All names are made up. */

const { red, cream, gold, navy } = INKS;

/** Where the fronts stand, on a plot of 70 by 62: twelve millimetres of pavement lie before them. */
const FRONT = -19;
const DEPTH = 46;
const MIDDLE = FRONT + DEPTH / 2;
const GROUND = 22;
const STOREY = 17;

const front = (b: Site): Site => b.facing(Math.PI, 0, 0, FRONT);
const rear = (b: Site): Site => b.facing(0, 0, 0, FRONT + DEPTH);
/** The side to the left (-1) or the right (1) of somebody who looks at the front. */
const flank = (b: Site, s: number, u: number): Site => b.facing((-s * Math.PI) / 2, -u, 0, MIDDLE);

const LOBBY = paint('#d9bd84', 'inner');

const plot = (): Site => {
  const b = new Site();
  return b.facing(0).block(P.pavement, -35, 35, 0, 0.6, -31, 31, false);
};

/** An upright slab seen from in front and from both sides, such as the wall between two balconies. */
function fin(b: Site, coat: Paint, u: number, v0: number, v1: number, deep: number, thick = 0.5): void {
  b.rect(coat, u - thick / 2, u + thick / 2, v0, v1, deep);
  for (const s of [-1, 1]) b.at(u + (s * thick) / 2, 0, deep / 2, () => b.rect(coat, -deep / 2, deep / 2, v0, v1, 0), (s * Math.PI) / 2);
}

// ---------------------------------------------------------------------------
// Signs

type Trade = readonly [word: string, name: string, ground: string, ink: string];
const TRADES = {
  mahjong: ['麻雀', '東風荘', '#2c7440', cream],
  tavern: ['居酒屋', 'あかり', '#b93226', '#f6dc7c'],
  english: ['英会話', 'ハロー', '#2f6fa8', cream],
  dentist: ['歯科', 'はやし', '#ebe5d3', '#2f6fa8'],
  cafe: ['喫茶', 'すみれ', '#6b4632', '#f0d59a'],
  karaoke: ['カラオケ', '個室', '#efc23a', '#b93226'],
  chess: ['囲碁', '将棋', '#d9b379', '#3a2618'],
  grill: ['焼肉', 'ごろう', '#8f261d', gold],
  massage: ['整体', 'ほぐし', '#5a8f7a', cream],
  bar: ['スナック', '夢路', '#5d3f74', '#f3d98a'],
  school: ['学習塾', `${TOWN}塾`, '#e07a2c', cream],
  pawn: ['質', TOWN, '#23406a', gold],
  hair: ['美容室', 'ソレイユ', '#efd9d3', '#a8506a'],
  sushi: ['寿司', '海里', '#efe6cf', '#23406a'],
} satisfies Record<string, Trade>;
type TradeName = keyof typeof TRADES;

/** One panel of a stack of signs, 7 by 11 millimetres. */
const panel = (trade: TradeName, floor: number): Drawing => {
  const [word, name, ground, ink] = TRADES[trade];
  return drawing(`panel:${trade}:${floor}`, 7, 11, (pen) => {
    pen.ground(ground).text(`${floor}F`, 1.5, 9.6, 1.7, ink, { type: 'latin' });
    pen.down(word, 4.7, 10.4, 3.5, ink, { type: trade === 'chess' || trade === 'sushi' ? 'clerk' : 'heavy', max: 9.8 });
    pen.down(name, 1.5, 8.2, 1.5, ink, { type: 'round', max: 7.4 });
  }, 12);
};

/** Signs one above the other, that stand out from the wall. The first is the lowest. */
function stack(b: Site, u: number, v: number, floor: number, trades: readonly TradeName[], w = 0.8): void {
  const high = trades.length * 11.3 + 0.3;
  b.block(P.alu, u - 0.8, u + 0.8, v, v + high, w, w + 7.6);
  trades.forEach((trade, i) => {
    const what = panel(trade, floor + i);
    for (const turn of [1, -1]) b.at(u, v + 0.3 + i * 11.3, w + 3.8, () => b.drawn(what, 0, 0, 0.9), (turn * Math.PI) / 2);
  });
  for (const k of [3, high - 3]) b.block(P.steel, u - 0.3, u + 0.3, v + k, v + k + 0.7, 0, w);
}

/** A board across one storey. */
const storeyBoard = (trade: TradeName, floor: number, width: number): Drawing => {
  const [word, name, ground, ink] = TRADES[trade];
  return drawing(`storey:${trade}:${floor}`, width, 4.6, (pen) => {
    pen.ground(ground).text(`${floor}F`, 2.6, 2.3, 2.4, ink, { type: 'latin' });
    pen.text(`${word} ${name}`, width / 2 + 2, 2.3, 3.2, ink, { type: trade === 'dentist' || trade === 'hair' ? 'round' : 'heavy', max: width - 8 });
  }, 12);
};

/** Letters stuck on the window panes. */
const onGlass = (text: string, ink: string, ground = '#ece5d2'): Drawing =>
  drawing(`onglass:${text}`, text.length * 3.4 + 1, 3, (pen) => pen.ground(ground).text(text, (text.length * 3.4 + 1) / 2, 1.5, 2.1, ink, { type: 'round', apart: 0.35, max: text.length * 3.4 }), 12);

/** A name on the edge of a roof, for the street before the building and for the trains behind it. */
function onTop(b: Site, what: Drawing, u: number, v: number, w: number): void {
  b.board(what, P.steel, u, v, w, 1.2).at(u, v, w, () => b.drawn(what, 0, 0, 0.05), Math.PI);
}

/** A hoarding on a steel frame, standing on a roof and facing the street. */
function hoarding(b: Site, what: Drawing, u: number, v: number, w: number, legs = 5): void {
  const h = what.width / 2;
  b.block(P.alu, u - h - 0.5, u + h + 0.5, v + legs - 0.5, v + legs + what.height + 0.5, w - 1.2, w).drawn(what, u, v + legs, w + 0.05, what.width, what.height, true);
  for (const x of [-h + 1.5, -h / 3, h / 3, h - 1.5]) {
    b.block(P.iron, u + x - 0.35, u + x + 0.35, v, v + legs + what.height, w - 2, w - 1.3);
    b.rod(P.iron, [u + x, v, w - 9], [u + x, v + legs + what.height * 0.8, w - 1.6], 0.3, { sides: 4, open: true });
  }
}

// ---------------------------------------------------------------------------
// Roofs and backs

/** The head of the lift shaft. `u` and `w` as seen from above, facing the back, where one stays afterwards. */
const roofGear = (b: Site, wall: Paint, u: number, w: number, v: number, wide = 14, deep = 13): void => hut(b.facing(0, 0, 0, MIDDLE), wall, u, v, w, wide, deep);

/** Iron stairs that zigzag down the back, for when there is a fire. */
function fireStairs(b: Site, u0: number, u1: number, floors: number, storey = STOREY, ground = GROUND): void {
  const [iron, deep] = [paint('#8b7f6d'), 5.4];
  for (let i = 1; i < floors; i++) {
    const v = ground + (i - 1) * storey;
    b.block(iron, u0, u1, v - 0.5, v, 0, deep, false).rect(iron, u0, u1, v + 5.2, v + 5.8, deep).rect(iron, u0, u1, v + 2.7, v + 3, deep);
    const [a, c] = i % 2 ? [u0 + 1, u1 - 2] : [u1 - 1, u0 + 2];
    const [low, high] = [i > 1 ? v - storey : 0.6, v];
    for (const w of [deep - 0.1, deep - 2.4]) {
      const flight: Spot[] = [[a, low - 0.4, w], [c, high - 1.2, w], [c, high, w], [a, low + 0.9, w]];
      b.facet(iron, c > a ? flight : flight.reverse(), false);
    }
  }
  const top = ground + (floors - 2) * storey + 6;
  for (const u of [u0, u1 - 0.6]) b.block(iron, u, u + 0.6, 0.6, top, deep - 0.5, deep + 0.1);
}

/** The back of a building let floor by floor: small windows, machines, pipes, and iron stairs. */
function serviceBack(b: Site, wall: Paint, u0: number, u1: number, floors: number): void {
  const wide = u1 - u0;
  for (let i = 0; i < floors; i++) {
    const v = i ? GROUND + (i - 1) * STOREY : 1;
    ribbon(b, u0 + wide * 0.42, u1 - 3, v + 6, 6.4, 3, ['h.b', '.c.', 'b.h'][i % 3]);
    if (i) airCon(b, u0 + wide * 0.36, v + 1.4, 0.3);
  }
  b.block(P.white, u1 - 1.8, u1 - 1, 0.6, GROUND + (floors - 1) * STOREY, 0, 0.8);
  fireStairs(b, u0 + 1, u0 + Math.min(wide * 0.3, 13), floors);
  void wall;
}

// ---------------------------------------------------------------------------

/** Two narrow buildings side by side, let floor by floor, with a sign for everybody. */
export function pencils(): Site {
  const b = plot();
  const [pale, tan] = [paint('#dccba6', 'bricks'), paint('#b98f6b', 'bricks')];
  const [left, right] = [GROUND + 8 * STOREY, GROUND + 6 * STOREY];
  front(b);
  b.block(pale, -29, 1, GROUND, left, -DEPTH, 0).block(tan, 2, 29, GROUND, right, -DEPTH + 4, 0);
  b.block(pale, -29, 1, 0, GROUND, -DEPTH, -3).block(tan, 2, 29, 0, GROUND, -DEPTH + 4, -3);
  for (const [u0, u1, wall] of [[-29, -27.6, pale], [-10, -8.6, pale], [-0.4, 1, pale], [2, 3.4, tan], [19.4, 20.8, tan], [27.6, 29, tan]] as const) b.block(wall, u0, u1, 0, GROUND, -3, 0);

  // on the left a band of windows on every floor, with whatever the tenants stick on them
  const glass: Record<number, Drawing> = { 2: onGlass('居酒屋', '#b93226', '#f1dfa8'), 3: onGlass('英会話', cream, '#2f6fa8'), 5: onGlass('麻雀', cream, '#2c7440'), 7: onGlass('整体', '#3d7a66') };
  for (let i = 0; i < 8; i++) {
    const v = GROUND + i * STOREY;
    ribbon(b, -22.6, -2, v + 5, 8.6, 4, ['.h.c', 'b..h', '.c..', 'hh.b'][i % 4]);
    if (glass[i]) b.drawn(glass[i], -12.4, v + 5.6, 0.7);
    if (i % 3 !== 1) airCon(b, i % 2 ? -5.4 : -19, v + 0.4, 0.3);
    b.rect(P.concrete, -29, 1, v - 0.4, v + 0.3, 0.12);
  }
  stack(b, -27.4, 30, 2, ['tavern', 'mahjong', 'english', 'pawn', 'chess', 'karaoke', 'massage', 'bar']);

  // on the right a board across every floor
  (['cafe', 'grill', 'dentist', 'school', 'hair'] as const).forEach((trade, i) => {
    const v = GROUND + i * STOREY;
    b.board(storeyBoard(trade, i + 2, 24), P.alu, 15.5, v + 0.6, 0, 0.9);
    ribbon(b, 4, 27, v + 7.2, 7, 4, ['..h.', 'cc.c', 'h.h.', 'b..b', '.c.c'][i]);
  });
  ribbon(b, 4, 27, GROUND + 5 * STOREY + 5, 8, 4, '.hb.');
  stack(b, 28, 31, 2, ['cafe', 'grill', 'dentist', 'school', 'hair']);

  // the ground floor: noodles eaten standing up, for whoever has a train to catch, and tickets at a discount
  slidingDoors(b, -18.8, 17.6, 14, -2.8, P.bronze, 3, LOBBY);
  noren(b, cloth('tachigui', 16, 5, 4, '#f1e8d3', (pen) => pen.text('そば', 4, 2.4, 3, navy, { type: 'brush' }).text('うどん', 11.6, 2.4, 3, navy, { type: 'brush', max: 7 })), -18.8, 14.8, -0.4);
  b.board(fascia('tachigui', 19, 5.6, (pen) => pen.ground(navy).fill(0, 19, 0, 0.5, cream).text('立喰そば', 7.4, 3, 3.4, cream, { type: 'heavy', max: 12 }).round(14.2, 18.4, 1, 5, 0.4, red).text('駅前', 16.3, 3, 1.8, cream)), paint('#182d4c'), -18.8, 15.6, 0, 1);
  b.rect(LOBBY, -8.4, -0.6, 0.6, 14, -2.85).rect(P.bronze, -4.7, -4.3, 0.6, 14, -2.7);
  b.board(drawing('directory', 6, 6, (pen) => {
    pen.ground('#ece5d2');
    ['9F スナック', '7F カラオケ', '4F 英会話', '2F 居酒屋'].forEach((t, i) => pen.fill(0.3, 5.7, 0.35 + (3 - i) * 1.4, 1.55 + (3 - i) * 1.4, ['#5d3f74', '#b98f22', '#2f6fa8', '#b93226'][i]).text(t, 3, 0.95 + (3 - i) * 1.4, 0.85, cream, { type: 'round', max: 5 }));
  }, 16), P.alu, -4.5, 15, 0, 0.5);
  for (const u of [-6.6, -2.4]) b.block(P.steel, u - 0.2, u + 0.2, 21, GROUND + 0.4, 0.05, 0.45, false);
  lantern(b, -9.4, 15, 0.8, 'そば', true, 1.7, 2.4, 15.7);
  slidingDoors(b, 11.4, 15, 14, -2.8, P.alu, 2, P.glass);
  b.board(fascia('kinken', 25, 5.6, (pen) => pen.ground('#f0c23a').fill(0, 25, 0, 0.6, red).text('チケット', 6, 3.1, 2.3, red, { max: 9.4 }).text(`${TOWN}金券`, 18, 3.1, 3.1, '#23406a', { max: 12.4 })), paint('#b98f22'), 15.5, 15.6, 0, 1);
  b.drawn(drawing('tickets', 14, 4, (pen) => {
    pen.ground('#efe9d8');
    for (let i = 0; i < 14; i++) pen.fill(0.3 + (i % 7) * 1.95, 1.95 + (i % 7) * 1.95, 0.3 + Math.floor(i / 7) * 1.9, 1.9 + Math.floor(i / 7) * 1.9, ['#f7e27a', '#f0b8a8', '#b9d3df'][i % 3]).text(`${98 + ((i * 7) % 9) * 40}`, 1.12 + (i % 7) * 1.95, 1.1 + Math.floor(i / 7) * 1.9, 0.75, red, { type: 'latin', max: 1.5 });
  }), 11.4, 4.4, -2.4);
  vending(b, 24.2, -2.8, '#e9e4d6');
  b.rect(paint('#a9714d'), 21, 27.4, 0.6, GROUND, -2.95);

  // the gap between the two, the backs and the sides
  rear(b);
  serviceBack(b, pale, -1, 29, 9);
  b.facing(0, 0, 0, FRONT + DEPTH - 4);
  serviceBack(b, tan, -29, -2, 7);
  for (const [s, u, floors] of [[-1, -29, 9], [1, 29, 7]] as const) {
    flank(b, s, u);
    for (let i = 1; i < floors; i++) for (const x of [-13, 9]) sash(b, x, GROUND + (i - 1) * STOREY + 6, 5, 5.4, { frame: FRAME, inside: i % 3 ? undefined : 'blind' });
  }
  parapet(b.facing(0, 14), pale, 30, DEPTH, left, MIDDLE, 3);
  b.facing(0, -15.5);
  parapet(b, tan, 27, DEPTH - 4, right, MIDDLE - 2, 3);
  roofGear(b, pale, 9, 8, left + 0.4);
  waterTank(b, 20, left + 0.4, 9, true);
  front(b);
  hoarding(b, cider(), 15.5, right + 0.4, -2, 5.6);
  return b;
}

const pinBand = (): Paint => paint('#c5372a');

/** Bowling on the upper floors, singing on the others, and pinball at the bottom. One can see it from the train. */
export function playhouse(): Site {
  const b = plot();
  const wall = paint('#e2cfa6');
  const height = GROUND + 7 * STOREY;
  front(b);
  b.block(wall, -29, 29, GROUND, height, -DEPTH, 0).block(wall, -29, 29, 0, GROUND, -DEPTH, -4);
  for (const u of [-29, -10.4, 9, 27.6]) b.block(wall, u, u + 1.4, 0, GROUND, -4, 0);

  // the great sign down the front
  b.board(drawing('great:karaoke', 15, 74, (pen) => {
    pen.ground('#bd3529').frame(0.6, 14.4, 0.6, 73.4, 0.5, gold);
    for (let y = 2; y < 73; y += 3.2) for (const x of [1.55, 13.45]) pen.disc(x, y, 0.42, '#f9e8a0');
    pen.down('カラオケ', 7.5, 71, 11.6, '#f7d34e', { edge: ['#5a1a14', 0.05], max: 54, apart: 0.18 });
    pen.round(2.6, 12.4, 2.4, 13.6, 1, cream).text('全80室', 7.5, 10.4, 2.6, red, { type: 'round', max: 9 }).text('朝5時', 7.5, 7, 2.9, navy, { type: 'round', max: 9 }).text('まで', 7.5, 4.2, 1.9, navy, { type: 'round' });
  }, 8), P.brown, -19, GROUND + 13, 0, 1.8);
  // the other floors: bands of glass with coloured sheets behind them, and boards between
  for (let i = 0; i < 7; i++) {
    const v = GROUND + i * STOREY;
    ribbon(b, -8.4, 26.6, v + 6, 8.4, 7, ['.h..b.h', 'c..h.c.', '..b..h.'][i % 3]);
    b.rect(paint(['#d98a3a', '#5a8f9a'][i % 2]), -10, 28.2, v + 1, v + 3.2, 0.3);
  }
  for (const [text, colour, level, u] of [['飲み放題', '#b93226', 1, 0], ['ビリヤード', '#2c7440', 3, 14], ['卓球', '#2f6fa8', 4, -2], ['ボウリング', '#b93226', 5, 12]] as const) {
    b.drawn(onGlass(text, cream, colour), u + 4, GROUND + level * STOREY + 8.6, 0.75);
  }
  // pinball, with a bow of lights and wreaths of flowers for the opening of a new machine
  slidingDoors(b, 0, 17, 14.6, -3.8, P.alu, 4, LOBBY);
  for (const [u0, u1] of [[-27.4, -10.6], [10.6, 27.4]]) {
    const w = u1 - u0;
    b.rect(P.alu, u0, u1, 0.6, 15, -3.9).drawn(drawing(`poster:pinball:${u0}`, 16, 9.6, (pen) => {
      pen.ground(u0 < 0 ? '#e8b92f' : '#c9503e');
      for (let k = 0; k < 16; k++) pen.poly([[8, 4.4], [8 + 14 * Math.cos(k * 0.3927), 4.4 + 14 * Math.sin(k * 0.3927)], [8 + 14 * Math.cos(k * 0.3927 + 0.2), 4.4 + 14 * Math.sin(k * 0.3927 + 0.2)]], u0 < 0 ? '#f6dc7c' : '#df7a52');
      pen.text(u0 < 0 ? '新台入替' : '本日開店', 8, 6, 3.4, u0 < 0 ? red : '#f9e8a0', { edge: [u0 < 0 ? cream : '#5a1a14', 0.1], max: 15 }).text(u0 < 0 ? '朝10時〜' : '甘デジ大増量', 8, 2.2, 1.9, u0 < 0 ? navy : cream, { type: 'round', max: 13 });
    }, 11), (u0 + u1) / 2, 4, -3.7, w - 1.6, 9.6);
  }
  b.board(fascia('pinball', 57, 8.4, (pen) => {
    ['#c9503e', '#e08a3a', '#e9c33c', '#4f9a5e', '#3f7fae', '#7d5a94'].forEach((c, i, all) => (i ? pen : pen.ground(c)).fill((57 * i) / all.length, 57, 0, 8.4, c));
    pen.round(8, 49, 1, 7.4, 1.4, '#a02a20').text('パチンコ', 18.4, 4.2, 4.8, '#f7d34e', { edge: ['#5a1a14', 0.06], max: 19 }).text(`ニュー${TOWN}`, 38.6, 4.2, 3.6, cream, { type: 'round', max: 18 });
    for (let x = 1.4; x < 57; x += 2.6) for (const y of [0.55, 7.85]) pen.disc(x, y, 0.32, '#fbf0c0');
  }), P.brown, 0, 15, 0, 1.8);
  for (const u of [-9.7, 9.7]) {
    b.rod(P.white, [u, 0.6, 2.4], [u, 9, 2.4], 0.3, { sides: 4 }).at(u, 11, 2.6, () => {
      b.disc(paint('#c9503e'), 0, 0, 3.3, 0, 14).disc(paint('#f0c23a'), 0, 0, 2.5, 0.12, 12).disc(P.white, 0, 0, 1.6, 0.24, 10);
      b.at(0, 0, 0, () => b.disc(paint('#c9503e'), 0, 0, 3.3, 0, 14), Math.PI);
    }, 0, 0.1);
  }
  stack(b, 28.2, 36, 3, ['karaoke', 'grill', 'tavern', 'bar', 'sushi']);

  rear(b);
  serviceBack(b, wall, -29, 29, 8);
  for (const s of [-1, 1]) {
    flank(b, s, s * 29);
    for (let i = 1; i < 8; i++) sash(b, -12, GROUND + (i - 1) * STOREY + 6, 5, 5.4, { frame: FRAME });
    b.drawn(drawing('great:bowl', 15, 60, (pen) => {
      pen.ground('#e2cfa6').down('ボウリング', 7.5, 58, 11, '#b93226', { max: 56 });
    }, 6), 8, GROUND + 40, 0.2);
  }
  parapet(b.facing(0), wall, 58, DEPTH, height, MIDDLE, 3);
  roofGear(b, wall, 13, 10, height + 0.4);
  chillers(b, -20, height, 10, 2);
  // a pin as tall as three floors
  b.facing(0, 0, 0, MIDDLE);
  const P0: [r: number, v: number][] = [[2.4, 0], [4.3, 8], [4.5, 11], [3.6, 17], [2, 22.6], [1.8, 24.6], [2.6, 29], [2.7, 31], [2.1, 33.2], [0.9, 34.2]];
  const [x, z, base] = [-4, -9, height + 3.4];
  P0.slice(1).forEach(([r, v], i) => b.rod(i === 4 || i === 6 ? pinBand() : P.white, [x, base + P0[i][1], z], [x, base + v, z], P0[i][0], { to: r, sides: 12, open: i < 8, casts: true }));
  b.block(P.iron, x - 4, x + 4, height + 0.4, base, z - 4, z + 4);
  return b;
}

export function hotel(): Site {
  const b = plot();
  const wall = paint('#d3b088', 'bricks');
  const [storey, floors] = [16, 10];
  const height = GROUND + (floors - 1) * storey;
  front(b);
  b.block(wall, -29, 29, GROUND, height, -DEPTH, 0).block(wall, -29, 29, 0, GROUND, -DEPTH, -4);
  for (const u of [-29, -15, 5.6, 27.6]) b.block(wall, u, u + 1.4, 0, GROUND, -4, 0);
  const curtains = ['one', 'both', 'blind', undefined] as const;
  for (let i = 1; i < floors; i++) {
    const v = GROUND + (i - 1) * storey;
    for (let k = 0; k < 6; k++) sash(b, -17.4 + k * 8.5, v + 5, 5, 7.4, { frame: FRAME, leaves: 1, inside: curtains[(i * 5 + k * 3) % 4] });
    b.rect(P.concrete, -23, 29, v - 0.4, v + 0.3, 0.25);
    for (let k = 0; k < 6; k++) b.rect(P.bronze, -19.4 + k * 8.5, -15.4 + k * 8.5, v + 2.6, v + 3.8, 0.2);
  }
  // a dark strip up the corner carries the name, and it is on the roof as well
  b.block(paint('#4d6480'), -29.4, -23, GROUND, height + 6, -8, 1);
  b.drawn(drawing('great:hotel', 6, 78, (pen) => pen.ground('#4d6480').down(here(`ホテル${TOWN}`, '站前宾馆', 'GRAND HOTEL'), 3, 72.6, 4.9, cream, { type: 'mincho', apart: 1.12, max: 75 }), 9), -26.2, height - 74, 1.05);
  onTop(b, drawing('roof:hotel', 40, 8, (pen) => pen.ground('#4d6480').frame(0.4, 39.6, 0.4, 7.6, 0.25, '#e2c98f').text(here('HOTEL GOBLIN', '站前宾馆', 'GRAND HOTEL'), 20, 4, 5, '#f3e3b4', { type: here('roman', 'song', 'roman'), apart: here(0, 0.4, 0.05), max: 37 }), 10), 6, height + 4.4, -1.4);
  for (const u of [-10, 6, 22]) b.block(P.iron, u - 0.4, u + 0.4, height, height + 4.4, -1.3, -0.5);

  // the way in, under a roof that keeps the guests dry, and a restaurant
  slidingDoors(b, -4, 15, 14.6, -3.8, P.bronze, 4, LOBBY);
  b.block(paint('#4d6480'), -15.6, 7.6, 15.6, 17.8, -0.4, 10.4).rect(paint('#e8cf9a', 'inner'), -14.6, 6.6, 15.8, 16.6, 10.5);
  b.drawn(drawing('canopy:hotel', 20, 1.9, (pen) => pen.ground('#4d6480').text(here(`ホテル ${TOWN}`, '站前宾馆', 'GRAND HOTEL'), 10, 0.95, 1.3, '#f3e3b4', { type: 'mincho', apart: 0.2, max: 18 })), -4, 15.75, 10.6);
  for (const u of [-14.4, 6.2]) b.block(P.bronze, u - 0.5, u + 0.5, 0.6, 15.6, 9, 10);
  for (const u of [-12, 4]) potted(b, u, 1.4, 2.1, P.white, 0.6);
  b.block(paint('#a6473a'), -9, 1, 0.6, 0.85, -3.6, 9, false);
  ribbon(b, 8.4, 26.8, 4.4, 9.6, 4, 'cccc', { glass: LOBBY, frame: P.bronze, w: -4 });
  awning(b, ['#7d2f34', cream], 7.2, 28.8, 18, 4.8, 3, 9);
  b.board(fascia('kokage', 20, 3.6, (pen) => pen.ground('#5a3d29').text(here('レストラン こかげ', '宾馆餐厅', 'RESTAURANT'), 10, 1.8, 2, '#f3e3b4', { type: 'mincho', max: 18 })), P.brown, 18, 18.2, 0, 0.8);
  ribbon(b, -27, -16, 3, 12, 2, '', { w: -4 });

  rear(b);
  for (let i = 1; i < floors; i++) for (let k = 0; k < 5; k++) sash(b, -14 + k * 9.4, GROUND + (i - 1) * storey + 5, 5, 6.6, { frame: FRAME, leaves: 1, inside: curtains[(i * 3 + k) % 4] });
  fireStairs(b, -28, -19, floors, storey);
  sash(b, 6, 6, 20, 8, { frame: FRAME, leaves: 4 });
  for (const s of [-1, 1]) {
    flank(b, s, s * 29);
    for (let i = 1; i < floors; i++) sash(b, 4 * s, GROUND + (i - 1) * storey + 5, 4, 6.6, { frame: FRAME, leaves: 1 });
    b.block(P.concrete, -17, -16, 0.6, height, 0, 0.8);
  }
  parapet(b.facing(0), wall, 58, DEPTH, height, MIDDLE, 3);
  roofGear(b, wall, -8, 8, height + 0.4);
  waterTank(b, 10, height + 0.4, 9);
  chillers(b, -24, height, 8, 1);
  return b;
}

export function offices(): Site {
  const b = plot();
  const [stone, glass] = [paint('#cbbfa2'), paint('#86a09d', 'window')];
  const [storey, floors] = [17, 9];
  const height = GROUND + (floors - 1) * storey;
  b.facing(0).block(stone, -29, 29, 0, height, FRONT, FRONT + DEPTH);
  // glass from side to side, and a rib of stone every few panes
  for (const [turn, half, off, panes] of [[Math.PI, 29, 0, 12], [0, 29, 0, 12], [Math.PI / 2, 23, 29, 8], [-Math.PI / 2, 23, 29, 8]] as const) {
    const side = Math.abs(Math.sin(turn)) > 0.5;
    b.facing(turn, side ? Math.sign(turn) * off : 0, 0, side ? MIDDLE : turn ? FRONT : FRONT + DEPTH);
    for (let i = 1; i < floors; i++) {
      const v = GROUND + (i - 1) * storey;
      ribbon(b, 2 - half, half - 2, v + 4.4, 10, panes, ['..h.b.', 'h....b..', '.b..h', '...hh.'][(i + (side ? 1 : 0)) % 4], { glass });
    }
    const ribs = side ? 3 : 4;
    for (let k = 0; k <= ribs; k++) {
      const u = -half + 0.9 + (k * (2 * half - 1.8)) / ribs;
      b.block(stone, u - 0.9, u + 0.9, GROUND - 3, height, 0, 1.3);
    }
  }
  // the bank at the foot of it
  front(b);
  b.rect(paint('#5f6f63'), -29, 29, 0.6, GROUND - 3, 0.2);
  for (const u of [-28, -9.4, 9.4, 28]) b.block(stone, u - 1.2, u + 1.2, 0.6, GROUND - 3, 0, 1.4);
  for (const u of [-18.6, 18.6]) ribbon(b, u - 7.6, u + 7.6, 3, 11, 3, 'hhh', { glass: LOBBY, frame: P.bronze, w: 0.1 });
  slidingDoors(b, 0, 14, 13.8, 0.3, P.bronze, 2, LOBBY);
  b.board(fascia('shinkin', 57.8, 5.6, (pen) => {
    pen.ground('#2f6b52').fill(0, 58, 0, 0.6, '#e6b23f');
    pen.disc(8.6, 3.1, 2, cream).disc(8.6, 3.1, 1.45, '#2f6b52').disc(8.6, 3.1, 0.7, '#e6b23f');
    pen.text(here(`${TOWN}信用金庫`, '信用合作社', 'SAVINGS BANK'), 24.4, 3.1, 3.5, cream, { type: 'mincho', apart: 0.12, max: 27 }).text(here('駅前支店', '站前分社', 'Station Square'), 49, 3.1, 2, '#f0dca4', { type: 'round' });
  }), paint('#214d3b'), 0, GROUND - 5.8, 0.4, 1.4);
  b.flag(drawing('flag:atm', 4.6, 9, (pen) => pen.ground('#2f6b52').disc(2.3, 6.6, 1.5, cream).disc(2.3, 6.6, 0.9, '#2f6b52').text('ATM', 2.3, 3.2, 1.6, cream, { type: 'latin', max: 3.6 })), P.alu, 30, 8, -0.4, 1);
  // the insurance company that owns it puts its name on top
  onTop(b, drawing('roof:seimei', 44, 9, (pen) => {
    pen.ground('#2b5d73').disc(5.4, 4.5, 3, '#f0c85a').poly([[5.4, 7.2], [6.2, 5.2], [8.1, 5], [6.6, 3.8], [7.1, 2], [5.4, 3.1], [3.7, 2], [4.2, 3.8], [2.7, 5], [4.6, 5.2]], '#2b5d73');
    pen.text(here(`${TOWN}生命`, '城建大厦', 'CITY OFFICES'), 26, 4.5, 6.6, cream, { type: 'heavy', apart: 0.2, max: 33 });
  }, 10), 0, height + 4, -1);
  for (const u of [-18, -6, 6, 18]) b.block(P.iron, u - 0.4, u + 0.4, height, height + 4, -1, -0.2);

  parapet(b.facing(0), stone, 58, DEPTH, height, MIDDLE, 3);
  roofGear(b, stone, 12, 8, height + 0.4, 18, 14);
  chillers(b, -23, height, 9, 3);
  // a mast in red and white
  for (let i = 0; i < 4; i++) b.rod(i % 2 ? P.white : pinBand(), [14, height + 12 + i * 6, 9], [14, height + 18 + i * 6, 9], 0.75 - i * 0.12, { to: 0.63 - i * 0.12, sides: 6, open: true });
  b.disc(P.ivory, 9, height + 14.6, 2.4, 15.2, 12);
  // trees along the street
  front(b);
  for (const u of [-31, 31]) sapling(b, u, 0.6, 8, 13, 3.9);
  return b;
}

/** Red and white cloth, with letters down the middle, hung out for a sale. */
const streamer = (text: string, colour: string, ink: string): Drawing =>
  drawing(`streamer:${text}`, 6, 52, (pen) => {
    pen.ground(colour).fill(0, 6, 0, 1.6, ink).fill(0, 6, 50.4, 52, ink).down(text, 3, 47.7, 4.7, ink, { apart: (43.4 / 4.7 - 1) / (text.length - 1) - 1 }); // spread from end to end
  }, 9);

export function department(): Site {
  const b = plot();
  const stone = paint('#e3d3ad');
  const [storey, floors] = [18, 7];
  const height = GROUND + (floors - 1) * storey;
  b.facing(0).block(stone, -29, 29, GROUND, height, FRONT, FRONT + DEPTH).block(stone, -29, 29, 0, GROUND, FRONT + 3, FRONT + DEPTH);
  // ribs from the street to the sky, and windows on the stairs only
  front(b);
  const rib = paint('#cfba8c');
  for (const s of [-1, 1]) {
    for (let k = 0; k < 6; k++) b.block(rib, s * (9.6 + k * 3.76) - 0.8, s * (9.6 + k * 3.76) + 0.8, GROUND + 2, height - 10.4, 0, 1.4, false);
    b.block(stone, s * 6.8 - 0.8, s * 6.8 + 0.8, GROUND, height - 10.4, 0, 2);
  }
  for (let i = 0; i < 5; i++) ribbon(b, -5, 5, GROUND + i * storey + 4, 11, 3, ['..h', 'h..', '.h.'][i % 3]);
  // the mark of the house
  b.at(0, height - 5.4, 0.15, () => {
    b.drawn(drawing('mark:maruhi', 44, 8.6, (pen) => {
      pen.ground('#e3d3ad').disc(5, 4.3, 3.9, '#a8332a').ring(5, 4.3, 3, 0.4, cream).text(here('日', '百', 'E'), 5, 4.3, 3.9, cream, { type: 'mincho' });
      pen.text(here('丸日百貨店', '百货大楼', 'THE EMPORIUM'), 26, 4.3, 6, '#7d2a22', { type: 'mincho', apart: 0.12, max: 33 });
    }, 10), 0, -4.3, 0);
  });
  for (const [u, text, colour, ink] of [[-22.3, here('全館大売出し', '全场大减价', 'GRAND SALE'), '#b93226', '#f6e8c8'], [-13.8, here('北国うまいもの市', '南北年货大集', 'SPRING FAIR'), '#2f5f9a', '#f6e8c8'], [14, here('お歳暮承ります', '新春好礼相送', 'GIFT WEEKS'), '#f0e2be', '#a8332a'], [22.4, here('屋上遊園地', '楼顶游乐场', 'ROOF GARDEN'), '#d98a2c', '#fff3d0']] as const) {
    b.at(u, height - 14, 1.8, () => b.block(P.brown, -3.4, 3.4, 0, 0.6, -1.4, 0.3).drawn(streamer(text, colour, ink), 0, -52, 0.1));
  }
  // show windows under awnings, and revolving doors between them
  const dressed = (name: string, coats: string[]): Drawing => drawing(`dressed:${name}`, 18, 10.4, (pen) => {
    pen.ground('#e6cf9c').fill(0, 18, 0, 1.2, '#b98f55');
    coats.forEach((c, i) => {
      const x = 2.4 + i * 4.3;
      pen.disc(x, 8.6, 0.75, '#efdcc0').poly([[x - 1.1, 7.6], [x + 1.1, 7.6], [x + 1.7, 3], [x - 1.7, 3]], c).fill(x - 0.6, x - 0.15, 1.2, 3, '#8a6a50').fill(x + 0.15, x + 0.6, 1.2, 3, '#8a6a50').line([[x - 1, 7.4], [x - 1.7, 5.2]], 0.5, c).line([[x + 1, 7.4], [x + 1.9, 5.8]], 0.5, c);
    });
  }, 11);
  b.rect(paint('#b98f55'), -29, 29, 0.6, GROUND, -2.95);
  for (const u of [-29, -9.4, 8, 27.6]) b.block(stone, u, u + 1.4, 0, GROUND, -3, 0);
  b.drawn(dressed('left', ['#a8332a', '#5a7f86', '#d9a441', '#7d5a74']), -18, 2.6, -2.7).drawn(dressed('right', ['#4f6f9a', '#c98f86', '#5f8a62', '#efe6d2']), 18, 2.6, -2.7);
  slidingDoors(b, 0, 14, 14, -2.8, P.bronze, 4, LOBBY);
  for (const [u0, u1] of [[-28, -8.6], [8.6, 28]]) awning(b, ['#a8332a', cream], u0, u1, 19, 5.4, 3.2, 9);
  b.block(paint('#a8332a'), -8.4, 8.4, 16.4, 18.8, 0, 8).drawn(drawing('canopy:maruhi', 14, 2, (pen) => pen.ground('#a8332a').text(here('丸日百貨店', '百货大楼', 'THE EMPORIUM'), 7, 1, 1.4, cream, { type: 'mincho', apart: 0.3, max: 12.4 })), 0, 16.6, 8.05);

  rear(b);
  serviceBack(b, stone, -29, 29, floors);
  for (const s of [-1, 1]) {
    flank(b, s, s * 29);
    for (let k = 0; k <= 8; k++) b.block(rib, -20.8 + k * 5.2 - 0.8, -20.8 + k * 5.2 + 0.8, GROUND + 2, height - 10.4, 0, 1.2, false);
    b.drawn(drawing('mark:side', 9, 9, (pen) => pen.ground('#e3d3ad').disc(4.5, 4.5, 4.3, '#a8332a').ring(4.5, 4.5, 3.4, 0.4, cream).text(here('日', '百', 'E'), 4.5, 4.5, 4.4, cream, { type: 'mincho' }), 10), 0, height - 9.6, 0.2);
  }
  parapet(b.facing(0), stone, 58, DEPTH, height, MIDDLE, 4);

  // a fair on the roof, for the children, who would not come along otherwise
  b.facing(Math.PI, 0, height + 0.4, MIDDLE);
  const [R, hub] = [12, 15.4];
  b.at(12, 0, 4, () => {
    const cabins = ['#c9503e', '#e9c33c', '#5a8f9a', '#e2e0cf', '#4f9a5e', '#d98a3a', '#7d5a94', '#efb9c4'];
    const at = (i: number, r: number, w: number): Spot => [r * Math.sin((i * Math.PI) / 4), hub + r * Math.cos((i * Math.PI) / 4), w];
    cabins.forEach((c, i) => {
      for (const w of [-1.3, 1.3]) b.rod(P.white, at(i, R, w), at(i + 1, R, w), 0.3, { sides: 4, open: true });
      b.rod(P.white, at(i, 0, 0), at(i, R, 0), 0.25, { sides: 4, open: true });
      const [u, v] = at(i, R, 0);
      b.block(paint(c), u - 1.7, u + 1.7, v - 3.4, v - 0.6, -1.5, 1.5).block(paint(c), u - 0.9, u + 0.9, v - 0.6, v, -0.9, 0.9);
    });
    for (const s of [-1, 1]) for (const w of [-2.6, 2.6]) b.rod(P.white, [s * 7, 0, w * 1.4], [0, hub, w * 0.7], 0.45, { sides: 5, casts: true });
    b.rod(paint('#c9503e'), [0, hub, -2.4], [0, hub, 2.4], 1.5, { sides: 10 });
  });
  // a tent with something to eat
  const tent = paint('#c9503e');
  for (const [a, c, k] of [[0, 1, 0], [1, 2, 1], [2, 3, 0], [3, 0, 1]] as const) {
    const corner = ([[-1, 1], [1, 1], [1, -1], [-1, -1]] as const).map(([x, z]): Spot => [-13 + x * 6, 8, 9 + z * 5]);
    b.facet(k ? P.white : tent, [corner[a], corner[c], [-13, 12.5, 9]]).facet(k ? tent : P.white, [[corner[a][0], 6.4, corner[a][2]], [corner[c][0], 6.4, corner[c][2]], corner[c], corner[a]]);
    b.rod(P.white, [corner[a][0], 0, corner[a][2]], corner[a], 0.3, { sides: 4 });
  }
  roofGear(b, stone, 16, 13, height + 0.4, 16, 11);
  // and a balloon that tells the whole town about it
  b.facing(Math.PI, 0, height, MIDDLE);
  const [bu, bw, bv] = [-19, -6, 62];
  b.ball(P.white, bu, bv, bw, 8, 8.4, 8, { round: 14, rows: 9, casts: true, on: drawing('balloon', 30, 15, (pen) => {
    pen.ground('#c9503e');
    for (let i = 0; i < 6; i++) pen.fill(i * 5, i * 5 + 2.5, 0, 15, '#f1e3bd');
  }, 6) });
  b.rod(P.dark, [bu, 0, bw], [bu, bv - 8.4, bw], 0.18, { sides: 3, open: true });
  for (const turn of [0, Math.PI]) {
    b.at(bu, 13, bw, () => b.drawn(drawing('balloon:sale', 5.4, 38, (pen) => pen.ground('#f1e3bd').fill(0, 5.4, 0, 0.8, red).fill(0, 5.4, 37.2, 38, red).down(here('年末大売出し', '喜迎新春佳节', 'WINTER SALE'), 2.7, 35.3, 4.1, red, { max: 34, apart: 0.16 }), 8), 0, 0, 0.3), turn);
  }
  return b;
}

// ---------------------------------------------------------------------------
// Flats

interface Homes {
  floors: number;
  storey: number;
  /** Edges of the homes on every floor. */
  edges: readonly number[];
  deep: number;
  slab: Paint;
  parapet: Paint;
  /** What the parapet is made of: 'solid', or a panel of slats or glass between posts. */
  panel?: Paint;
}

/** A front with a balcony for every home, and what people keep and dry on it. */
function balconies(b: Site, { floors, storey, edges, deep, slab, parapet: solid, panel: slats }: Homes): void {
  const [u0, u1] = [edges[0], edges[edges.length - 1]];
  const quilts = ['#c98f86', '#7fa0b4', '#d9b75f', '#a9b98a', '#d6a9b4'];
  for (let i = 1; i < floors; i++) {
    const v = GROUND + (i - 1) * storey;
    b.block(slab, u0, u1, v - 0.9, v, 0, deep);
    if (slats) {
      b.rect(slats, u0 + 0.6, u1 - 0.6, v + 0.6, v + 5.6, deep - 0.3).block(P.white, u0, u1, v + 5.6, v + 6.3, deep - 0.7, deep);
      for (const s of [-1, 1]) b.at(s < 0 ? u0 : u1, 0, deep / 2, () => b.rect(slats, -deep / 2, deep / 2, v + 0.6, v + 5.6, -0.3), (s * Math.PI) / 2);
    } else {
      b.block(solid, u0, u1, v, v + 6, deep - 0.8, deep);
      for (const s of [-1, 1]) b.at(s < 0 ? u0 : u1, 0, deep / 2, () => b.rect(solid, -deep / 2, deep / 2, v, v + 6, 0), (s * Math.PI) / 2);
    }
    edges.slice(1).forEach((edge, k) => {
      const [a, wide] = [edges[k], edge - edges[k]];
      const mid = a + wide / 2;
      const luck = (i * 5 + k * 3) % 8;
      ribbon(b, a + 1.6, edge - 1.6, v + 0.6, 12, 2, ['c.', 'cc', '.c', 'bb'][(i + k) % 4]);
      if (k) fin(b, P.white, a, v, v + storey - 1.2, deep - 0.9);
      if (luck === 0 || luck === 5) bedding(b, mid - 1, v + (slats ? 6.4 : 6.1), deep, quilts[(i + k) % 5], 5);
      if (luck === 2 || luck === 3 || luck === 7) washing(b, a + 2, edge - 2, v + 11.6, deep - 1.8, i + k * 2, v);
      if (luck % 3 === 1) airCon(b, edge - 4, v, 0.6);
    });
  }
}

/** The side where the front doors are, along an open passage on every floor. */
function passage(b: Site, wall: Paint, u0: number, u1: number, floors: number, storey: number, homes: number): void {
  const each = (u1 - u0) / homes;
  for (let i = 1; i < floors; i++) {
    const v = GROUND + (i - 1) * storey;
    b.block(wall, u0, u1, v - 0.9, v + 6, 5.2, 6).block(P.concrete, u0, u1, v - 0.9, v, 0, 5.2);
    for (let k = 0; k < homes; k++) {
      const u = u0 + k * each;
      b.rect(paint(['#7a5a48', '#5f7a78'][(k + i) % 2]), u + 1.6, u + 6.6, v, v + 12, 0.2).rect(P.dim, u + 8, u + each - 1.4, v + 7, v + 11.6, 0.2);
    }
  }
}

/** Flats behind tiles, with solid balconies. */
export function tiledFlats(): Site {
  const b = plot();
  const [tiles, light] = [paint('#b57f5c', 'bricks'), paint('#e4d3ae', 'bricks')];
  const [storey, floors] = [16.4, 10];
  const height = GROUND + (floors - 1) * storey;
  b.facing(0).block(tiles, -29, 29, 0, height, FRONT + 5, FRONT + DEPTH - 6);
  b.facing(Math.PI, 0, 0, FRONT + 5);
  balconies(b, { floors, storey, edges: [-29, -14.5, 0, 14.5, 29], deep: 5, slab: P.concrete, parapet: light });
  for (const u of [-29, 29]) b.block(tiles, u - 0.5, u + 0.5, 0, height, 0, 3.4);

  // the entrance and letter boxes, bicycles, a machine with drinks
  b.rect(paint('#8f6248', 'bricks'), -29, 29, 0.6, GROUND - 1, 0.2);
  slidingDoors(b, -6, 13, 14, 0.4, P.bronze, 2, LOBBY);
  b.block(P.concrete, -14, 2, 15.4, 17, 0, 8.6).drawn(drawing('canopy:corpo', 13, 1.5, (pen) => pen.ground('#5b4331').text(here(`コーポ${TOWN}`, '向阳公寓', 'PARK VIEW'), 6.5, 0.75, 1.02, '#f3e3b4', { type: 'mincho', apart: 0.2, max: 12 })), -6, 15.45, 8.65);
  b.block(P.concrete, -13.4, -12.4, 0.6, 15.4, 7.2, 8.2).block(P.concrete, 0.4, 1.4, 0.6, 15.4, 7.2, 8.2);
  b.block(P.steel, 5, 27, 11.6, 12.2, 0.4, 8.6).block(P.steel, 26, 26.5, 0.6, 11.6, 7.8, 8.4).block(P.steel, 5.6, 6.1, 0.6, 11.6, 7.8, 8.4);
  ['#c5372a', '#5b7f8f', '#d9b23a'].forEach((c, i) => bicycle(b, 9.6 + i * 6, 4.4, c, 0.85));
  vending(b, -24, 2.4, '#e9e4d6');
  vending(b, -16.6, 2.4);
  for (const u of [-28, 3]) potted(b, u, 9, 1.7, P.concrete);

  b.facing(0, 0, 0, FRONT + DEPTH - 6);
  passage(b, light, -29, 14, floors, storey, 3);
  b.block(tiles, 14, 29, 0, height + 8, 0, 6);
  for (let i = 1; i < floors; i++) sash(b, 21.5, GROUND + (i - 1) * storey + 5, 5, 6, { frame: FRAME, leaves: 1 });
  b.facing(0, 0, 0, FRONT + DEPTH);
  for (let i = 1; i < floors; i++) sash(b, 21.5, GROUND + (i - 1) * storey + 5, 6, 6, { frame: FRAME, leaves: 1 });
  for (const s of [-1, 1]) {
    flank(b, s, s * 29);
    for (let i = 1; i < floors; i++) sash(b, 4, GROUND + (i - 1) * storey + 5, 5, 6, { frame: FRAME, inside: i % 2 ? 'both' : undefined });
  }
  parapet(b.facing(0), tiles, 58, DEPTH - 11, height, MIDDLE - 0.5, 3);
  roofGear(b, tiles, -14, 6, height + 0.4, 13, 11);
  waterTank(b, 4, height + 0.4, 4);
  b.facing(Math.PI, 0, 0, FRONT + 5);
  hoarding(b, spa(), -8, height + 0.4, -2, 4);
  return b;
}

/** Taller and lighter, with panels of glass before the balconies and a shop that never shuts below. */
export function whiteFlats(): Site {
  const b = plot();
  const [wall, band] = [paint('#e6dbc0'), paint('#8fa19a', 'bricks')];
  const [storey, floors] = [16, 11];
  const height = GROUND + (floors - 1) * storey;
  b.facing(0).block(wall, -29, 29, 0, height, FRONT + 5, FRONT + DEPTH - 6);
  b.facing(Math.PI, 0, 0, FRONT + 5);
  balconies(b, { floors, storey, edges: [-29, -11, 6], deep: 5, slab: P.white, parapet: wall, panel: paint('#a9bdb6', 'bare') });
  // a strip of tiles up the front with small windows, and above them the name of the house
  b.block(band, 6.4, 13.6, GROUND, height + 7, 0, 5.4);
  for (let i = 1; i < floors - 2; i++) b.rect(FRAME, 8.4, 11.6, GROUND + (i - 1) * storey + 4, GROUND + (i - 1) * storey + 12, 5.5).rect(P.glass, 8.8, 11.2, GROUND + (i - 1) * storey + 4.4, GROUND + (i - 1) * storey + 11.6, 5.65);
  b.drawn(drawing('great:residence', 5, 40, (pen) => pen.ground('#8fa19a').down(here(`グリーン${TOWN}`, '绿园小区', 'GREEN COURT'), 2.5, 36.2, 3.6, cream, { type: 'round', max: 37, apart: 0.6 }), 8), 10, height - 34, 5.55);
  balconies(b, { floors, storey, edges: [14, 29], deep: 5, slab: P.white, parapet: wall, panel: paint('#a9bdb6', 'bare') });

  // open day and night
  b.facing(Math.PI, 0, 0, FRONT + 1);
  b.block(wall, -29, 29, GROUND - 2.4, GROUND - 0.9, -4, 0);
  ribbon(b, -27, -4, 2, 12.6, 4, '', { glass: paint('#dfcf9f', 'inner'), w: -3.9 });
  b.drawn(drawing('shelves:mart', 22, 6.4, (pen) => {
    const colours = ['#c5372a', '#2f6fb0', '#e9c33c', '#3f8a4e', '#efe6cf', '#d9692b'];
    pen.ground('#dfcf9f');
    for (let r = 0; r < 3; r++) for (let i = 0; i < 22; i++) pen.fill(0.2 + i, 0.95 + i, r * 2.1 + 0.3, r * 2.1 + 1.3 + ((i * 7) % 3) * 0.2, colours[(i * 5 + r * 2) % 6]);
  }, 11), -15.5, 2.2, -3.45);
  slidingDoors(b, 3, 11, 14.4, -3.4, P.alu, 2, paint('#e6d9ae', 'inner'));
  b.board(fascia('mart', 42, 6, (pen) => {
    pen.ground('#efe7d0').fill(0, 42, 4.3, 6, '#3f8a5e').fill(0, 42, 3.8, 4.3, '#e58a3a').fill(0, 42, 0, 0.9, '#3f8a5e');
    pen.round(2, 6.6, 0.4, 5.6, 0.6, '#e58a3a').text('24', 4.3, 3, 3, cream, { type: 'latin' }).text(here(`${TOWN}マート`, '便利超市', 'CORNER MART'), 22, 2.4, 2.7, '#2c6a45', { type: 'round', apart: 0.06, max: 26 });
  }), P.white, -8, 15.4, 0, 1.4);
  b.block(P.white, 28.2, 29, 0.6, 15, -4, -3.2);
  b.rect(band, 13.6, 28.2, 0.6, GROUND - 2.4, -3.8);
  slidingDoors(b, 20, 9, 13.6, -3.7, P.bronze, 2, LOBBY);
  b.drawn(drawing('name:green', 6, 1.6, (pen) => pen.ground('#6f837b').text(here(`グリーン${TOWN}`, '绿园小区', 'GREEN COURT'), 3, 0.8, 0.8, cream, { type: 'mincho', max: 5 })), 26.6 - 1, 14.4, -3.6, 4.4, 1.2);
  // its sign on a pole, and what stands in front of such shops
  b.rod(P.steel, [-32.4, 0.6, 7], [-32.4, 25, 7], 0.55, { sides: 7 });
  b.at(-32.4, 25, 7, () => b.flag(drawing('pole:mart', 8.4, 8.4, (pen) => {
    pen.ground('#efe7d0').fill(0, 8.4, 5.8, 8.4, '#3f8a5e').fill(0, 8.4, 5.2, 5.8, '#e58a3a').fill(0, 8.4, 0, 1.4, '#3f8a5e').text('24H', 4.2, 7.08, 1.75, cream, { type: 'latin' }).text(here(TOWN, '便利', 'MART'), 4.2, 3.4, 2.9, '#2c6a45', { type: 'round', max: 7.8 });
  }), P.white, 0, 0, -4.2, 1.2), 0.5);
  for (const [u, c] of [[-24.6, '#5b86ad'], [-21, '#c9503e'], [-17.4, '#8f8a78']] as const) b.block(paint(c), u - 1.5, u + 1.5, 0.6, 6, 0.4, 3.2).rect(P.dark, u - 0.8, u + 0.8, 4.4, 5.2, 3.3);
  vending(b, -9, 0, '#2f6fb0');

  b.facing(0, 0, 0, FRONT + DEPTH - 6);
  passage(b, wall, -14, 29, floors, storey, 3);
  b.block(band, -29, -14, 0, height + 7, 0, 6);
  b.facing(0, 0, 0, FRONT + DEPTH);
  for (let i = 1; i < floors; i++) sash(b, -21.5, GROUND + (i - 1) * storey + 5, 6, 6, { frame: FRAME, leaves: 1 });
  for (const s of [-1, 1]) {
    flank(b, s, s * 29);
    for (let i = 1; i < floors; i++) sash(b, -3, GROUND + (i - 1) * storey + 5, 5, 6, { frame: FRAME, inside: i % 2 ? 'both' : undefined });
    b.rect(band, 6, 12, 0.6, height, 0.2);
  }
  parapet(b.facing(0), wall, 58, DEPTH - 11, height, MIDDLE - 0.5, 3);
  roofGear(b, band, -4, 7, height + 0.4, 13, 10);
  waterTank(b, 16, height + 0.4, 3, true);
  return b;
}

/** A block of council flats from the sixties, with its number on the end wall. */
export function council(): Site {
  const b = plot();
  const [wall, trim] = [paint('#dfcfa8'), paint('#c9a06f')];
  const [storey, floors] = [16.4, 8];
  const height = GROUND + (floors - 1) * storey;
  b.facing(0).block(wall, -31, 31, 0.6, height, FRONT + 5, FRONT + DEPTH - 10);
  b.facing(Math.PI, 0, 0, FRONT + 5);
  balconies(b, { floors, storey, edges: [-31, -18.6, -6.2, 6.2, 18.6, 31], deep: 4.6, slab: wall, parapet: trim, panel: paint('#b98f68', 'ribs') });
  // the lowest homes have gardens instead
  for (let k = 0; k < 5; k++) {
    ribbon(b, -29.4 + k * 12.4, -20.2 + k * 12.4, 4.6, 12, 2, ['c.', '.c'][k % 2]);
    b.block(P.hedge, -30.4 + k * 12.4, -19.4 + k * 12.4, 0.6, 5, 11.6, 14.4);
  }
  sapling(b, -9, 0.6, 8.4, 14, 5);
  b.block(paint('#c98a52'), 12, 18, 0.6, 1.4, 7, 11).block(P.steel, 20, 20.6, 0.6, 10, 8, 8.6).block(P.steel, 27, 27.6, 0.6, 10, 8, 8.6).block(P.steel, 20, 27.6, 10, 10.6, 8, 8.6);
  washing(b, 20.8, 26.8, 8.6, 8.2, 1, null);

  // stairs and passages at the back
  b.facing(0, 0, 0, FRONT + DEPTH - 10);
  passage(b, wall, -31, 31, floors, storey, 5);
  for (let k = 0; k < 5; k++) b.rect(paint('#7a5a48'), -29.4 + k * 12.4, -24.4 + k * 12.4, 0.6, 12.6, 0.2).rect(P.dim, -23 + k * 12.4, -20 + k * 12.4, 7, 11.6, 0.2);
  b.block(wall, -8, 8, 0.6, height + 9, 5.2, 14);
  b.facing(0, 0, 0, FRONT + DEPTH + 4);
  for (let i = 1; i < floors; i++) sash(b, 0, GROUND + (i - 1) * storey + 4, 6, 8, { frame: FRAME, leaves: 1 });
  b.rect(P.dim, -4, 4, 0.6, 14, 0.2);
  b.drawn(drawing('council:stairs', 13, 4, (pen) => pen.ground('#dfcfa8').text(here(`${TOWN}団地`, '向阳新村', 'ELM PARK'), 6.5, 2, 2.6, '#7a5a48', { type: 'heavy', max: 11.4 }), 10), 0, height + 2, 0.2);
  for (const s of [-1, 1]) {
    flank(b, s, s * 31);
    b.drawn(drawing('council:number', 18, 26, (pen) => pen.ground('#dfcfa8').text('7', 9, 14.6, 20, '#a8553c', { type: 'latin' }).text(here(`${TOWN}団地`, '向阳新村', 'ELM PARK'), 9, 3.2, 3.2, '#a8553c', { type: 'heavy', max: 15 }), 6), 0, height - 34, 0.2);
    for (let i = 1; i < floors - 2; i++) sash(b, 0, GROUND + (i - 1) * storey + 5, 5, 6, { frame: FRAME });
    b.block(P.white, -11, -10.2, 0.6, height, 0, 0.8);
  }
  parapet(b.facing(0), wall, 62, DEPTH - 15, height, MIDDLE - 2.5, 2.4);
  for (const u of [-20, 4]) waterTank(b, u, height + 0.4, 3);
  aerial(b, -8, height, 4, 12);
  return b;
}

export const TOWERS = { pencils, playhouse, department, hotel, offices, tiledFlats, whiteFlats, council } satisfies Record<string, () => Site>;

export type TowerName = keyof typeof TOWERS;

/** Tables from before there were eight of them keep offices where they had offices, and flats where they had flats. */
const LET: readonly (readonly TowerName[])[] = [
  ['pencils', 'pencils', 'pencils', 'department'],
  ['playhouse', 'playhouse', 'department', 'department'],
  ['hotel'],
  ['offices'],
];

/** Those of them that are as much at home elsewhere, with other names on them. */
const ABROAD = ['department', 'hotel', 'offices', 'tiledFlats', 'whiteFlats', 'council'] as const;
export const TOWERS_ABROAD: Kinds = Object.fromEntries(['tower-cn', 'tower-west'].map((kind) => [kind, each(ABROAD, (name) => TOWERS[name]())]));

export function towerFor(variant: number): TowerName {
  if (pick(variant, 3) > 0.5) return choose(['tiledFlats', 'whiteFlats', 'council', 'whiteFlats'], variant, 2);
  return choose(LET[Math.floor(pick(variant, 4) * 4)], variant, 2);
}
