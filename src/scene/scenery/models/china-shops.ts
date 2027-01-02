import { type Paint, lamplit, paint } from '../../drawing/ink';
import { CREAM, GILT, GREY, LACQUER, RED, STONE, TILES, lantern, lattice, sign, sunHeater } from '../kit/china';
import { P, airCon, awning, bars, chillers, easel, hut, pent, potted, ribbon, washing, waterTank } from '../kit/parts';
import { FOLK, figure, folk } from '../kit/people';
import type { Lettering } from '../kit/pen';
import { GROUND, INKS, STOREY, type Shop, front, onRoof, packets, shell, slidingDoors } from '../kit/shell';
import type { Looks, Site } from '../kit/site';

/** Shops as they stand in the streets of any small town in China: the board over the whole front, stools on the pavement, and those who run it live above. All names are made up. */

const { cream, gold, navy } = INKS;
const [BAMBOO, WOOD, STOOL] = [paint('#cfa564', 'boards'), paint('#7a5136'), paint(RED)];
const YELLOW = '#f7df8a';

interface Front {
  key: string;
  wide: number;
  floors: number;
  wall: Paint;
  /** What the shop is called, and what it says below that it has. */
  name: string;
  small: string;
  ground: string;
  ink: string;
  type: Lettering['type'];
  /** How far one can walk in. */
  deep?: number;
  inside?: Paint;
  /** Windows upstairs that were barred when the first bicycle was stolen. */
  caged?: boolean;
  /** How high up the board is, if there is a roof under it. */
  board?: number;
  /** What has come to stand on the roof in time, as seen from behind the house. */
  roof(b: Site): void;
}

/** The house with its board. Leaves off facing the front of it. */
function shop({ key, wide, floors, wall, name, small, ground, ink, type, deep = 5, inside, caged, board = 15.6, roof }: Front): Shop {
  const made = shell({ width: wide, floors, wall, open: 15.2, deep, inside, frame: P.white });
  const { b, half } = made;
  roof(onRoof(made));
  front(b);
  const long = wide - 1;
  b.board(sign(`board:${key}`, long, 6.6, (pen) => pen.ground(ground).fill(0, long, 0, 0.35, ink).fill(0, long, 6.25, 6.6, ink).text(name, long / 2, 4.1, 3.7, ink, { type, max: long - 5, apart: 0.12 }).text(small, long / 2, 1.3, 1.2, ink, { type: 'hei', max: long - 5, apart: 0.08 })), P.steel, 0, board, 0, 1.3);
  const windows = wide > 46 ? [-half * 0.64, 0, half * 0.64] : [-half * 0.5, half * 0.5];
  for (let floor = 1; floor < floors; floor++) {
    const v = GROUND + (floor - 1) * STOREY + 5;
    windows.forEach((u, i) => {
      ribbon(b, u - 4.6, u + 4.6, v, 8.4, 3, ['cnn', 'nnh', 'bnc', 'nhn'][(i * 2 + floor) % 4], { frame: P.white });
      if (caged) b.block(P.steel, u - 5, u + 5, v - 0.6, v - 0.2, 0, 2.2, false).block(P.steel, u - 5, u + 5, v + 8.8, v + 9.2, 0, 2.2, false);
      if (caged) bars(b, P.steel, u - 4.9, u + 4.9, v - 0.2, v + 8.8, 2.1, 9, 0.22);
    });
    airCon(b, windows.length > 2 ? half * 0.32 : 0, v + 1.6, 0.3, 6);
  }
  return made;
}

/** A folding table with stools of red plastic round it. */
function table(b: Site, u: number, w: number, stools: readonly (readonly [u: number, w: number])[]): void {
  b.block(P.white, u - 2.3, u + 2.3, 4.8, 5.3, w - 2, w + 2, false);
  for (const s of [-1, 1]) b.rod(P.steel, [u + s * 1.8, 0.6, w - 1.4], [u - s * 1.8, 4.8, w + 1.4], 0.2, { sides: 4 });
  b.rod(P.white, [u - 0.8, 5.3, w], [u - 0.8, 6, w], 0.5, { to: 0.8, sides: 8 }).rod(paint('#7f5a3a'), [u + 1, 5.3, w + 0.6], [u + 1, 6.8, w + 0.6], 0.32, { sides: 6 });
  for (const [x, z] of stools) b.rod(STOOL, [u + x, 0.6, w + z], [u + x, 3, w + z], 1, { to: 0.8, sides: 8 });
}

/** Steamers of bamboo, one on the other, with a lid. */
function steamers(b: Site, u: number, v: number, w: number, r: number, count: number): void {
  for (let i = 0; i < count; i++) b.rod(BAMBOO, [u, v + i * 1.7, w], [u, v + i * 1.7 + 1.5, w], r, { sides: 14, casts: r > 2 }).rod(WOOD, [u, v + i * 1.7 + 1.5, w], [u, v + (i + 1) * 1.7, w], r * 0.94, { sides: 14, open: true });
  b.rod(BAMBOO, [u, v + count * 1.7, w], [u, v + count * 1.7 + 1.1, w], r * 1.02, { to: r * 0.5, sides: 14 }).ball(WOOD, u, v + count * 1.7 + 1.3, w, 0.4);
}

/** A list of what there is and what it costs, on a board that folds open. */
const prices = (key: string, head: string, lines: readonly string[], ground = '#2f3d36') =>
  sign(`prices:${key}`, 5, 7, (pen) => {
    pen.ground(ground).text(head, 2.5, 6.1, 1.05, '#f0c85a', { type: 'hei', max: 4.4 });
    lines.forEach((line, i) => pen.text(line, 2.5, 4.7 - i * 1.15, 0.86, cream, { type: 'kai', max: 4.5 }));
  });

// ---------------------------------------------------------------------------
// To eat

function dumplings(): Site {
  const { b, half } = shop({ key: 'dumplings', wide: 46, floors: 2, wall: paint('#e4d8bd', 'bricks', 0.5), name: '东北饺子馆', small: '手工水饺 家常炒菜', ground: RED, ink: YELLOW, type: 'kai', inside: P.dim, roof: (up) => {
    hut(up, paint('#e4d8bd', 'bricks', 0.5), -13, 0, 6);
    sunHeater(up, 9, 0, 1);
    sunHeater(up, 9, 0, 12);
  } });
  slidingDoors(b, 3, 11, 13.6, -2.2, P.alu);
  // the kitchen behind glass, where one can see that the dumplings are made by hand
  b.block(P.white, -half + 1.6, -4, 0.6, 5, -5, -0.4).rect(P.alu, -half + 1.6, -4, 5, 14.4, -1.2).rect(P.glass, -half + 2.2, -4.6, 5.5, 13.8, -1.1);
  b.drawn(sign('dumplings', 11, 3, (pen) => pen.ground('#7f9297').text('现包现煮', 5.5, 1.5, 2.3, RED, { type: 'hei', max: 10.4 })), -12.6, 9.8, -1);
  b.block(P.steel, 11, half - 2, 0.6, 4.6, -3.6, 1.4).rod(P.steel, [15, 4.6, -1], [15, 6.8, -1], 2.6, { to: 2.9, sides: 14 });
  steamers(b, 15, 6.8, -1, 2.4, 3);
  for (const u of [-4, 10]) lantern(b, u, 12, 2.4, 1.8, 15.1, true);
  table(b, -17, 4, [[-3.4, 0], [3.4, 0]]);
  table(b, -6, 4.4, [[-3.4, 0.2]]);
  figure(b, -20.4, 4, { ...FOLK.father, sits: true }, Math.PI / 2, 3);
  figure(b, -9.4, 4.6, { ...FOLK.worker, hat: undefined, sits: true }, Math.PI / 2, 3);
  easel(b, prices('dumplings', '今日水饺', ['韭菜鸡蛋 12', '猪肉大葱 14', '三鲜虾仁 18', '酸菜鱼片 26']), 20, 5, WOOD);
  return b;
}

function hotpot(): Site {
  const { b, half } = shop({ key: 'hotpot', wide: 52, floors: 3, wall: GREY, name: '老灶火锅', small: '鲜毛肚 牛油锅底 冰粉', ground: '#2e2723', ink: gold, type: 'xing', inside: paint('#7a4a35'), board: 18.8, roof: (up) => {
    chillers(up, -14, 0, -6, 3);
    hut(up, GREY, 14, 0, 7);
  } });
  // carved wood between red pillars, and a roof over it whose corners turn up
  for (const u of [-half + 0.8, -9, 9, half - 0.8]) b.rod(LACQUER, [u, 0.6, 0.9], [u, 15.4, 0.9], 0.9, { sides: 10, casts: true });
  for (const u of [-17, 17]) b.block(GREY, u - 6.6, u + 6.6, 0.6, 5, -1.6, 0).at(0, 0, 0, () => lattice(b, u, 5.6, 11.6, 8.4, WOOD));
  slidingDoors(b, 0, 14, 13.8, -2.2, WOOD, 4);
  pent(b, TILES, -half - 1.4, half + 1.4, 18.6, 5, 3.4, 0.8);
  for (const s of [-1, 1]) b.prism(TILES, s > 0 ? [[half, 14.6], [half + 1.4, 14.6], [half + 2.2, 17.4], [half + 1.1, 16.4]] : [[-half - 1.4, 14.6], [-half, 14.6], [-half - 1.1, 16.4], [-half - 2.2, 17.4]], 4, 5, false);
  for (const u of [-22, -13.2, -4.6, 4.6, 13.2, 22]) lantern(b, u, 11.4, 4.4, 1.8, 14.9);
  b.flag(sign('flag:hotpot', 5.4, 13, (pen) => pen.ground(RED).frame(0.3, 5.1, 0.3, 12.7, 0.3, gold).down('火锅', 2.7, 11.6, 4.4, gold, { type: 'xing', apart: 0.12 })), LACQUER, half - 2.4, 33, 0.8, 1.4);
  // whoever has no table yet is given a stool and melon seeds
  for (const u of [-22, -18.6, -15.2, -11.8]) b.rod(STOOL, [u, 0.6, 2.9], [u, 3, 2.9], 1, { to: 0.8, sides: 8 });
  figure(b, -22, 2.9, { ...FOLK.mother, holds: undefined, sits: true }, 0.2, 3);
  figure(b, -18.6, 2.9, { ...FOLK.father, sits: true }, -0.2, 3);
  figure(b, 9, 3, { ...FOLK.clerk, holds: undefined }, 2.6, 0.6);
  return b;
}

function breakfast(): Site {
  const { b, half } = shop({ key: 'breakfast', wide: 40, floors: 2, wall: paint('#d9c6a0'), name: '老李早点', small: '包子 豆浆 油条 馄饨', ground: '#f0c23c', ink: '#b3321f', type: 'hei', deep: 8, inside: paint('#c9bb9c'), caged: true, roof: (up) => {
    waterTank(up, -11, 0, 8, true);
    for (const w of [-8, -2]) {
      washing(up, -2, 15, 9, w, w + 9, null);
      for (const u of [-2, 15]) up.rod(P.steel, [u, 0, w], [u, 9.2, w], 0.25, { sides: 4 });
    }
  } });
  awning(b, ['#c5402f', '#efe6d2'], -half + 0.6, half - 0.6, 15.4, 6, 2.4, 15);
  // the stove at the kerb, that smokes from five in the morning
  b.block(P.steel, -18.6, -7, 0.6, 5, -2, 2.4).rod(P.iron, [-15.4, 5, 0], [-15.4, 6, 0], 3, { sides: 14 });
  steamers(b, -15.4, 6, 0, 2.7, 4);
  steamers(b, -9.6, 5, 0, 1.9, 2);
  b.block(WOOD, 6, half - 2, 0.6, 5.2, -4, -0.6).rod(P.iron, [9.6, 5.2, -2.2], [9.6, 7, -2.2], 1.9, { to: 2.5, sides: 14 });
  for (let i = 0; i < 7; i++) b.rod(paint('#d39a3f'), [12.6 + (i % 4) * 1.1, 5.5 + Math.floor(i / 4) * 0.8, -3.8], [12.8 + (i % 4) * 1.1, 5.7 + Math.floor(i / 4) * 0.8, -0.8], 0.42, { sides: 6 });
  figure(b, -12.4, -3.8, { top: '#efe9da', bottom: '#5d6a74', hat: { kind: 'cap', colour: '#efe9da' } }, 0.1, 0.6);
  table(b, 8.6, 4, [[-3.4, 0], [3.4, 0]]);
  figure(b, 5.2, 4, { ...FOLK.grandfather, holds: undefined, hat: undefined, sits: true }, Math.PI / 2, 3);
  figure(b, 12, 4, { ...folk('pupil'), sits: true }, -Math.PI / 2, 3);
  easel(b, prices('breakfast', '早点', ['肉包 2元', '豆浆 2元', '油条 1.5元', '茶叶蛋 2元'], '#a5382b'), -2, 5, WOOD);
  return b;
}

function tea(): Site {
  const { b, half } = shop({ key: 'tea', wide: 42, floors: 2, wall: paint('#ebe5d6'), name: '清风茶庄', small: '龙井 毛峰 普洱 茶具', ground: '#5b3d2a', ink: gold, type: 'li', deep: 7, inside: paint('#8a6243'), board: 18, roof: (up) => {
    hut(up, paint('#ebe5d6'), 11, 0, 7);
    for (let i = 0; i < 10; i++) potted(up, -15 + (i % 5) * 4.4, -9 + Math.floor(i / 5) * 5, 1.5, i % 3 ? P.pot : paint('#4f6b7c'), 0);
  } });
  b.drawn(packets('tea', 24, 11, 4, ['#5f7a4a', '#a8763a', '#7a3f2c', '#c9a24a', '#4a6350']), -6, 1.4, -6.7);
  for (const u of [-half + 1, -7, 7, half - 1]) b.block(WOOD, u - 0.7, u + 0.7, 0.6, 15.2, -0.6, 0.6);
  for (const u of [-13.6, 13.6]) b.block(WOOD, u - 5.8, u + 5.8, 0.6, 4.4, -0.6, 0).at(0, 0, 0, () => lattice(b, u, 5, 10.4, 9, WOOD));
  pent(b, paint('#5f7a6a', 'pantiles'), -half - 1, half + 1, 17.8, 4.4, 2.8, 0.7);
  // the cloth that says from afar what is poured here
  b.rod(WOOD, [half - 3, 34, 0], [half - 3, 34, 6.6], 0.35, { sides: 6 });
  b.flag(sign('flag:tea', 5, 7, (pen) => pen.ground('#e9ddbd').frame(0.25, 4.75, 0.25, 6.75, 0.3, '#5f7a4a').disc(2.5, 3.5, 2, '#5f7a4a').text('茶', 2.5, 3.5, 2.9, '#f1e8d2', { type: 'xing' })), paint('#e9ddbd'), half - 3, 26.8, 1.4, 0.3, true);
  // a table outside, and somebody with a cup who has been there since breakfast
  b.rod(STONE, [-14, 0.6, 4], [-14, 5, 4], 1.1, { sides: 9 }).rod(STONE, [-14, 5, 4], [-14, 5.8, 4], 3, { sides: 14 }).ball(paint('#8a4a32'), -14.6, 6.6, 4, 0.9, 0.8, 0.9);
  for (const u of [-18.6, -9.6]) b.rod(STONE, [u, 0.6, 4], [u, 3.4, 4], 1.2, { to: 1.3, sides: 9 });
  figure(b, -18.6, 4, { ...FOLK.grandfather, holds: undefined, sits: true }, Math.PI / 2, 3.4);
  for (const u of [9, 18]) potted(b, u, 3.4, 1.6, paint('#4f6b7c'));
  return b;
}

// ---------------------------------------------------------------------------
// Everything else

function chemist(): Site {
  const { b, half } = shop({ key: 'chemist', wide: 50, floors: 3, wall: paint('#e9e6da', 'bricks', 0.5), name: '康民大药房', small: '中药 西药 医疗器械', ground: '#2c8a55', ink: cream, type: 'hei', deep: 7, inside: paint('#dfe6dc'), roof: (up) => {
    hut(up, paint('#e9e6da', 'bricks', 0.5), 15, 0, 6);
    for (const x of [-16, -5]) sunHeater(up, x, 0, 3);
  } });
  b.drawn(packets('medicine', 26, 11, 5, ['#c5372a', '#2f6fb0', '#2c7440', '#e8a13a', '#efe9d8']), -10, 0.6, -6.7);
  slidingDoors(b, 12, 12, 13.8, -1.6, P.alu, 2, paint('#b9cdc6', 'inner'));
  for (const u of [-half + 1.2, -14, -4, 5.4]) b.rect(P.alu, u - 0.3, u + 0.3, 0.6, 15, -1.2);
  b.rect(P.alu, -half + 1, 5.4, 4.2, 4.8, -1.2);
  b.drawn(sign('chemist:glass', 17, 2, (pen) => pen.ground('#c3d6c9').text('免费量血压 代客煎药', 8.5, 1, 1.35, '#2c7440', { type: 'hei', max: 16 })), -14, 2, -1.05);
  // the cross, lit all night
  b.block(P.steel, half - 3.3, half - 2.7, 32.6, 33.2, 0, 1);
  b.at(half - 3, 33, 2.6, () => {
    for (const [w, h] of [[3.2, 1.1], [1.1, 3.2]]) b.block(paint('#2c8a55'), -w, w, -h, h, -0.6, 0.6, false);
    for (const [w, h] of [[2.7, 0.6], [0.6, 2.7]]) for (const s of [-1, 1]) b.rect(P.white, -w, w, -h, h, s * 0.7);
  }, Math.PI / 2);
  // a scale for whoever dares, and a bench
  b.block(P.white, 20, 23, 0.6, 1.4, 2, 5, false).rod(P.white, [21.5, 1.4, 2.6], [21.5, 9, 2.6], 0.4, { sides: 7 }).rod(P.white, [21.5, 10.4, 2], [21.5, 10.4, 3.2], 1.6, { sides: 14 });
  b.block(BAMBOO, -20, -8, 3, 3.6, 1.6, 4.2, false);
  for (const u of [-19, -9]) b.block(P.steel, u - 0.4, u + 0.4, 0.6, 3, 1.8, 4, false);
  figure(b, -17, 3, { ...FOLK.grandmother, holds: undefined, sits: true }, 0.2, 3.6);
  return b;
}

function grocer(): Site {
  const { b } = shop({ key: 'grocer', wide: 52, floors: 2, wall: paint('#e2d3b4'), name: '便民超市', small: '饮料 零食 粮油 日用品', ground: '#c5372a', ink: YELLOW, type: 'hei', deep: 9, inside: paint('#d9cfb6'), caged: true, roof: (up) => {
    waterTank(up, 17, 0, 8, true);
    sunHeater(up, 4, 0, 6);
    sunHeater(up, -7, 0, 6);
    washing(up, -21, -13, 9, -6, 3, null);
    for (const u of [-21, -13]) up.rod(P.steel, [u, 0, -6], [u, 9.2, -6], 0.25, { sides: 4 });
  } });
  b.drawn(packets('groceries', 30, 12, 5, ['#c5372a', '#e9c33c', '#3f8a4e', '#2f6fb0', '#d9692b', '#8a5a8a']), -4, 0.8, -8.7);
  // strips in the door against the flies
  b.block(P.steel, 8.8, 19.4, 14.6, 15.2, -1.4, -0.8, false);
  for (let i = 0; i < 7; i++) b.rect(paint('#c9d6d2', 'bare', 0.6), 9 + i * 1.5, 10.2 + i * 1.5, 1.4, 14.6, -1.2 + (i % 2) * 0.2);
  // crates of bottles, a chest of ices, melons, and something that rocks for a coin
  const CRATES = ['#3f8a4e', '#c5402f', '#e9c33c', '#4a7fa0'];
  for (let i = 0; i < 8; i++) {
    const [u, v] = [-22 + (i % 4) * 4.7, 0.6 + Math.floor(i / 4) * 3];
    b.block(paint(CRATES[(i * 3) % 4], 'ribs'), u - 2.2, u + 2.2, v, v + 2.8, 0.4, 3.8, false);
    for (const x of [-1.3, 0, 1.3]) b.rod(paint('#5f7a4a', 'bare'), [u + x, v + 2.8, 2.1], [u + x, v + 3.6, 2.1], 0.35, { sides: 6 });
  }
  b.block(P.white, -3.4, 5.4, 0.6, 5.4, 1, 4.6).rect(lamplit('#93b5c4'), -3, 5, 5.45, 5.5, 4.4).drawn(sign('ices', 8, 3.6, (pen) => pen.ground('#6fa3c0').text('雪糕 冰棍', 4, 1.8, 1.6, cream, { type: 'yuan', max: 7.4 })), 1, 1.4, 4.65);
  b.facet(lamplit('#93b5c4'), [[-3, 5.45, 4.2], [5, 5.45, 4.2], [5, 5.45, 1.4], [-3, 5.45, 1.4]], false);
  for (const [u, w] of [[21, 1.6], [23.6, 2.6], [21.6, 4]]) b.ball(paint('#5f7f45', 'ribs'), u, 2, w, 1.5, 1.35, 1.35, { round: 10, rows: 6 });
  b.at(13.6, 0.6, 4.2, () => {
    const grey = paint('#9fb0b8');
    b.rod(P.steel, [0, 1.6, 0], [0, 2.8, 0], 0.5, { sides: 6 });
    b.block(paint('#d9a13a'), -2.6, 2.6, 0, 1.6, -1.6, 1.6, false).ball(grey, 0, 4, 0, 2.3, 1.7, 1.5, { round: 10, rows: 6 }).ball(grey, 2.4, 5.2, 0, 1.3, 1.2, 1.1, { round: 9, rows: 5 }).rod(grey, [3.4, 5, 0], [4.4, 3.2, 0], 0.4, { to: 0.25, sides: 6 });
    for (const s of [-1, 1]) b.ball(paint('#c98f8a'), 2, 5.4, s * 1.2, 0.7, 0.9, 0.2).block(paint(RED), -0.8, 0.8, 5.5, 5.9, s * 0.6 - 0.4, s * 0.6 + 0.4, false);
  });
  figure(b, 13.4, 4.2, { ...FOLK.boy, holds: undefined, sits: true }, Math.PI / 2, 6.6);
  figure(b, 9, 5, { ...FOLK.grandmother, holds: undefined }, 1.3, 0.6);
  return b;
}

function stationer(): Site {
  const { b, half } = shop({ key: 'stationer', wide: 44, floors: 3, wall: paint('#dcd3bd'), name: '学友文具', small: '书本 画材 玩具 复印', ground: '#2f6496', ink: YELLOW, type: 'yuan', deep: 6, inside: paint('#cdd5cf'), caged: true, roof: (up) => {
    hut(up, paint('#dcd3bd'), -12, 0, 7);
    sunHeater(up, 8, 0, 4);
  } });
  b.drawn(packets('copybooks', 20, 11.6, 5, ['#d98aa0', '#7fb0c8', '#e9c33c', '#8fb86a', '#c5402f', '#a58ac0']), -10.6, 1, -5.7);
  slidingDoors(b, 11, 12, 13.8, -1.8, P.alu);
  b.rect(P.alu, 2.6, 3.2, 0.6, 15, -1).rect(P.alu, -half + 1, 3, 3.6, 4.1, -1);
  // on the pavement: balls in a net, windmills on a stick, a globe on the counter
  b.block(BAMBOO, -20, -7, 0.6, 4.6, 0.6, 4.4).block(P.white, -20.4, -6.6, 4.6, 5.1, 0.2, 4.8, false);
  b.rod(P.steel, [-17, 5.1, 2.4], [-17, 6, 2.4], 0.9, { to: 0.3, sides: 8 }).ball(paint('#5f93ad'), -17, 7.9, 2.4, 1.8, 1.8, 1.8, { round: 12, rows: 8 }).ball(paint('#8fae6a'), -16.4, 8.3, 3.1, 1.2, 0.9, 1.2, { round: 8, rows: 4 });
  for (let i = 0; i < 5; i++) b.block(paint(['#d98aa0', '#7fb0c8', '#e9c33c', '#8fb86a', '#c5402f'][i], 'bare'), -13.6 + i * 1.3, -12.6 + i * 1.3, 5.1, 7.6 - (i % 2) * 0.5, 1.2, 3.4, false);
  const [stick, sails] = [[2, 3.4] as const, [RED, '#e9c33c', '#4a8fae', '#7fa65a']];
  b.rod(WOOD, [stick[0], 0.6, stick[1]], [stick[0], 12, stick[1]], 0.3, { sides: 6 }).rod(paint('#c9a86a'), [stick[0], 8.6, stick[1]], [stick[0], 12.6, stick[1]], 1, { sides: 9 });
  for (let i = 0; i < 6; i++) {
    const a = i * 1.05;
    const [u, v, w] = [stick[0] + Math.sin(a) * 2.6, 9.4 + (i % 3) * 1.5, stick[1] + Math.cos(a) * 2.6];
    b.rod(P.white, [stick[0], v - 0.8, stick[1]], [u, v, w], 0.1, { sides: 3 });
    b.at(u, v, w, () => {
      for (let k = 0; k < 4; k++) {
        const [c, s] = [Math.cos(k * 1.571 + i), Math.sin(k * 1.571 + i)];
        b.shape(paint(sails[(k + i) % 4], 'bare'), [[0, 0], [1.4 * c, 1.4 * s], [0.9 * c - 0.7 * s, 0.9 * s + 0.7 * c]], 0.1);
      }
    }, a > Math.PI / 2 && a < 4.7 ? 0 : a);
  }
  for (const [u, v, coat] of [[18.4, 11, '#e07a2c'], [20, 9.4, '#efe9da'], [18, 8.6, '#4a7fa0']] as const) b.ball(paint(coat), u, v, 1.1, 1.15, 1.15, 1.15, { round: 9, rows: 6 });
  b.rod(P.white, [18.4, 12, 1.1], [18.4, 15.7, 1.1], 0.1, { sides: 3 });
  figure(b, 6.4, 5, folk('child'), 2.7, 0.6);
  figure(b, 10.4, 4.6, folk('pupil'), 3, 0.6);
  return b;
}

/** Somebody in front of a cloth, as they look at the camera: a bride and groom, a family, a soldier's or a schoolboy's round head. */
const portrait = (key: string, ground: string, people: readonly (readonly [x: number, size: number, dress: string])[]) =>
  sign(`portrait:${key}`, 5, 6.4, (pen) => {
    pen.ground(ground);
    for (const [x, size, dress] of people) {
      pen.poly([[x - 1.5 * size, 0.4], [x + 1.5 * size, 0.4], [x + 0.95 * size, 2.6 * size], [x - 0.95 * size, 2.6 * size]], dress).disc(x, 3.5 * size, 0.82 * size, '#3b332d').disc(x, 3.3 * size, 0.72 * size, '#e6c09a');
      pen.disc(x - 0.26 * size, 3.36 * size, 0.09 * size, '#3b332d').disc(x + 0.26 * size, 3.36 * size, 0.09 * size, '#3b332d');
    }
    pen.frame(0, 5, 0, 6.4, 0.4, '#c9a24a');
  }, 18);

function photographer(): Site {
  const { b, half } = shop({ key: 'photographer', wide: 42, floors: 3, wall: paint('#ddc4b0'), name: '红星照相馆', small: '证件照 全家福 婚纱摄影', ground: '#7a2f35', ink: gold, type: 'song', inside: paint('#a8584a'), roof: (up) => {
    // pictures were taken by the light of the sky once
    up.prism(P.white, [[-14, 0], [4, 0], [4, 3], [-14, 11]], -6, 10);
    up.facet(P.glass, [[-13.6, 10.9, 9.6], [3.6, 3.3, 9.6], [3.6, 3.3, -5.6], [-13.6, 10.9, -5.6]], false);
    for (const w of [-2, 2, 6]) up.rod(P.steel, [-13.6, 11, w], [3.6, 3.4, w], 0.25, { sides: 4 });
    sunHeater(up, 13, 0, 4);
  } });
  slidingDoors(b, 0, 10.6, 13.6, -2.4, P.bronze);
  const pictures = [portrait('wedding', '#8fa7b0', [[1.6, 1, '#3b3f48'], [3.4, 0.95, '#f3ecdc']]), portrait('family', '#c98f7a', [[1.3, 0.9, '#5f7a8c'], [3.7, 0.9, '#c96a6a'], [2.5, 0.66, '#e9c33c']]), portrait('child', '#d9b05a', [[2.5, 1.15, '#c5402f']]), portrait('student', '#b8432f', [[2.5, 1.2, '#efe9da']])];
  for (const s of [-1, 1]) {
    // the windows in which everybody looks for somebody they know
    b.block(P.bronze, s * 13.4 - 6.4, s * 13.4 + 6.4, 0.6, 3.6, -4, -0.06).rect(paint('#a8584a', 'ribs'), s * 13.4 - 6.2, s * 13.4 + 6.2, 3.6, 15.2, -1.4).rect(P.bronze, s * 13.4 - 6.4, s * 13.4 - 5.9, 3.6, 15.2, -0.2).rect(P.bronze, s * 13.4 + 5.9, s * 13.4 + 6.4, 3.6, 15.2, -0.2);
    pictures.slice(s > 0 ? 2 : 0, s > 0 ? 4 : 2).forEach((picture, i) => b.board(picture, GILT, s * 13.4 - 2.9 + i * 5.8, 5.6, -1.2, 0.3));
  }
  // a camera of the old sort, as large as a man, stands out from the wall
  b.block(P.steel, half - 3.2, half - 2.8, 31, 31.6, 0, 2).block(P.steel, half - 3.2, half - 2.8, 37, 37.6, 0, 2);
  b.flag(sign('flag:camera', 6.4, 7.6, (pen) => pen.ground('#f0e6cf').round(0.8, 5.6, 1.6, 5.2, 0.5, '#4a4038').fill(1.4, 2.8, 5.2, 6, '#4a4038').disc(3.2, 3.4, 1.35, '#b5aa94').disc(3.2, 3.4, 0.95, navy).disc(2.9, 3.7, 0.3, '#dfe6e6').text('照相', 3.2, 0.9, 1.1, '#7a2f35', { type: 'song', apart: 0.2 })), P.bronze, half - 3, 30.4, 1, 1, true);
  b.rect(CREAM, -4.6, 4.6, 0.62, 0.7, 5);
  figure(b, 1.6, 5, FOLK.mother, 2.6, 0.6);
  figure(b, -1.8, 5.4, FOLK.girl, 2.4, 0.6);
  return b;
}

/** By what they sell. */
export const CHINA_SHOPS: Looks = { dumplings, hotpot, breakfast, tea, chemist, grocer, stationer, photographer };
