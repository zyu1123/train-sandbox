import { type Paint, atWindow, paint } from '../../drawing/ink';
import { here } from '../kit/country';
import { FRAME, P, airCon, bars, bicycle, bush, chillers, easel, hut, parapet, pent, ribbon, sapling, sash, vending, waterTank } from '../kit/parts';
import { FOLK, figure, folk } from '../kit/people';
import type { SignPen } from '../kit/pen';
import { type Drawing, drawing } from '../kit/sheet';
import { INKS, slidingDoors } from '../kit/shell';
import { type Kinds, Site } from '../kit/site';
import { TOWN, badge } from '../kit/town';
import { motorCar, taxi } from '../kit/vehicles';

/** What a town has one of, or not many: the school, the hospital, the fire brigade, the police, the post, petrol, and the shop that never shuts. */

const { red, cream, gold, navy, green } = INKS;
const ASPHALT = paint('#8b847a', 'plain', 0.4);
const LINE = paint('#eee7d6', 'bare', 0.6);

const sign = (name: string, width: number, height: number, draw: (pen: SignPen) => void, px = 14): Drawing => drawing(`civic:${name}`, width, height, draw, px);

/** A flat strip on the ground, given as seen from the front. */
const strip = (b: Site, coat: Paint, u0: number, u1: number, w0: number, w1: number, v = 0.66): Site => b.facet(coat, [[u0, v, w1], [u1, v, w1], [u1, v, w0], [u0, v, w0]], false);

// ---------------------------------------------------------------------------
// Open day and night

function conbini(): Site {
  const b = new Site();
  const [X, Z, FRONT, HIGH] = [42, 29, -2, 21];
  const [wine, ochre, wall] = [paint('#8c3b3f'), paint('#dba63d'), paint('#e9e0cb')];
  b.facing(0).block(ASPHALT, -X, X, 0, 0.6, -Z, Z, false).block(P.pavement, -38, 38, 0.6, 1.2, FRONT - 6, Z - 1, false);
  b.block(wall, -36, 36, 1.2, HIGH, FRONT, Z - 2);
  b.at(0, 0, (FRONT + Z - 2) / 2, () => {
    parapet(b, wall, 72, Z - 2 - FRONT, HIGH, 0, 1.6);
    chillers(b, 14, HIGH + 0.4, 2, 2);
    airCon(b, -20, HIGH + 0.4, 0);
    airCon(b, -12, HIGH + 0.4, 0);
  });
  const bands = (): void => {
    b.block(wine, -36.6, 36.6, 15.4, 23.4, 0, 1.2).rect(LINE, -36.6, 36.6, 16.7, 21.9, 1.3).rect(ochre, -36.6, 36.6, 15.4, 16.2, 1.32);
  };
  b.facing(Math.PI, 0, 0, FRONT);
  bands();
  b.drawn(sign('mart', 34, 4.8, (pen) => badge(pen.ground('#efe8d4'), 6.6, 2.3, 1.6).text(here(`${TOWN}マート`, '街角便利店', 'CORNER MART'), 20.6, 2.4, 3.6, '#8c3b3f', { type: 'round', max: 25 })), 0, 16.9, 1.4);
  // glass along the whole front, papers on the rack behind it
  b.rect(FRAME, -35, 35, 1.2, 15.2, 0.1).rect(paint('#d8cfb2', 'inner'), -34.4, 34.4, 1.8, 14.8, 0.2);
  for (let i = 0; i <= 8; i++) if (i !== 4) b.rect(FRAME, -34.6 + i * 8.65 - 0.2, -34.6 + i * 8.65 + 0.2, 1.2, 15.2, 0.4);
  const MAGAZINES = ['#b8432f', '#4c6d86', '#dcae45', '#7f9a5a', '#d98aa0', '#e8e2d1'];
  for (let i = 0; i < 24; i++) {
    const u = -33.6 + i * 1.12;
    for (const v of [5.4, 8]) b.rect(paint(MAGAZINES[(i * 5 + (v > 6 ? 2 : 0)) % 6], 'bare'), u, u + 0.95, v, v + 2, 0.3);
  }
  for (const u of [10.4, 19, 27.6]) for (const v of [3, 6, 9]) for (let i = 0; i < 5; i++) b.rect(paint(MAGAZINES[(i * 3 + v + Math.round(u)) % 6], 'bare'), u + i * 1.35, u + i * 1.35 + 1.1, v, v + 1.8, 0.3);
  slidingDoors(b, 0, 11, 14.8, 0.3, FRAME);
  b.drawn(sign('24h', 7.4, 2, (pen) => pen.ground('#8c3b3f').text(here('24時間営業', '24 小时营业', 'OPEN 24 HOURS'), 3.7, 1, 1.25, cream, { type: 'round', max: 6.8 })), -22, 12.4, 0.5);
  b.drawn(sign('oden', 5, 4.4, (pen) => pen.ground('#c5372a').text(here('おでん', '关东煮', 'SOUP'), 2.5, 2.9, 1.7, cream, { type: 'brush', max: 4.4 }).text(here('あつあつ', '热乎乎', 'piping hot'), 2.5, 1.1, 0.9, gold, { type: 'round' })), 14, 10.2, 0.5);
  b.drawn(sign('rice-balls', 5, 4.4, (pen) => pen.ground('#efe6d0').poly([[2.5, 4], [1.1, 1.9], [3.9, 1.9]], '#fbf8ee').fill(1.9, 3.1, 1.9, 2.7, '#3b3a36').text(here('おにぎり', '饭团', 'SANDWICHES'), 2.5, 0.95, 0.95, '#3b3a36', { type: 'round', max: 4.4 })), 23, 10.2, 0.5);
  // bins, a machine, and somebody's bicycle
  for (const [u, colour] of [[-34, '#7f9aa8'], [-31.4, '#c9a24a'], [-28.8, '#8aa06a']] as const) b.block(paint(colour), u - 1.1, u + 1.1, 1.2, 7, 0.8, 3.2, false).rect(P.dark, u - 0.7, u + 0.7, 5.4, 6.1, 3.3);
  vending(b, 31, 0.8, '#4c6d86');
  bicycle(b, 21, 3.6, '#b8432f', 0.15);
  for (const s of [-1, 1]) {
    b.facing((s * Math.PI) / 2, s * 36, 0, (FRONT + Z - 2) / 2);
    b.block(wine, -14.5, 14.5, 15.4, 23.4, 0, 0.9).rect(LINE, -14.5, 14.5, 16.7, 21.9, 1).rect(ochre, -14.5, 14.5, 15.4, 16.2, 1.02);
    airCon(b, 6, 2, 0.2);
  }
  b.facing(0, 0, 0, Z - 2);
  b.rect(P.bronze, 12, 18, 1.2, 14, 0.15);
  sash(b, -10, 9, 8, 4, { glass: P.dim });
  // places for cars in front
  b.facing(Math.PI);
  for (let i = 0; i <= 5; i++) strip(b, LINE, -30 + i * 12.4 - 0.3, -30 + i * 12.4 + 0.3, 9.4, 28);
  for (let i = 0; i < 5; i++) b.block(P.concrete, -27.6 + i * 12.4, -20 + i * 12.4, 0.6, 1.6, 9.4, 10.4, false);
  motorCar(b, '#e8e2d1', 'kei', { parked: true, u: -23.8, v: 0.6, w: 17.6, turn: Math.PI });
  // the sign can be seen from down the road
  b.rod(P.white, [38, 0, 25], [38, 24, 25], 0.6, { sides: 8 });
  const board = sign('mart-post', 8, 8, (pen) => badge(pen.ground('#8c3b3f'), 4, 5.4, 1.7, '#9fbb62').text(here(TOWN, '便利', 'MART'), 4, 1.9, 2.7, cream, { type: 'round', max: 7 }));
  b.block(wine, 34, 42, 22, 30, 24.6, 25.8);
  for (const turn of [0, Math.PI]) b.at(38, 22, 25.2, () => b.drawn(board, 0, 0, 0.65), turn);
  return b;
}

/** Fill it up, please, and wipe the windows. */
function gasStation(): Site {
  const b = new Site();
  const [X, Z] = [48, 32];
  const [teal, white, floor] = [paint('#2f7471'), paint('#eee6d2'), paint('#b5afa2', 'plain', 0.4)];
  b.facing(0).block(floor, -X, X, 0, 0.6, -Z, Z, false);
  // the house at the back, with a hall to wash cars in
  b.block(white, -44, 14, 0.6, 19, 14, 30).block(paint('#c9d0c4'), 16, 44, 0.6, 21, 12, 31);
  b.at(-15, 0, 22, () => parapet(b, white, 58, 16, 19, 0, 1.4));
  b.at(30, 0, 21.5, () => parapet(b, paint('#c9d0c4'), 28, 19, 21, 0, 1.4));
  b.facing(Math.PI, 0, 0, 14);
  b.block(teal, -14.4, 44.4, 14.6, 18.2, 0, 0.8, false);
  ribbon(b, 6, 42, 3.4, 9.6, 6, 'nnhn', {});
  slidingDoors(b, -3, 9, 13.4, 0.15, FRAME);
  b.drawn(sign('service', 20, 2.6, (pen) => pen.ground('#2f7471').text(here('オイル タイヤ 車検', '机油 轮胎 保养', 'OIL  TYRES  SERVICE'), 10, 1.3, 1.7, cream, { type: 'round', max: 18 })), 14, 15.1, 0.9);
  for (const [u, v] of [[-12, 0.6], [-12, 3.4], [-9, 0.6]]) b.rod(P.dark, [u - 2, v + 1.4, 1.6], [u + 1, v + 1.4, 1.6], 1.4, { sides: 9 });
  b.facing(Math.PI, 0, 0, 12);
  b.rect(paint('#5b5a55', 'bare'), -41, -19, 0.6, 16.4, 0.1).block(teal, -44.4, -15.6, 17, 20.6, 0, 0.7, false);
  for (let i = 0; i < 9; i++) b.rect(paint(i % 2 ? '#4c7f94' : '#5b90a4'), -40.6 + i * 2.4, -38.4 + i * 2.4, 5 + (i % 3) * 0.6, 16.4, 0.25);
  b.drawn(sign('wash', 12, 2.6, (pen) => pen.ground('#2f7471').text(here('洗車', '洗车', 'WASH'), 6, 1.3, 2, gold, { type: 'heavy', apart: 0.4 })), -30, 17.5, 0.8);
  // the roof over the pumps
  const [ROOF, CX, CZ] = [30, 3, -9];
  b.facing(0);
  b.block(white, CX - 34, CX + 34, ROOF, ROOF + 4.4, CZ - 17, CZ + 17).block(teal, CX - 34.3, CX + 34.3, ROOF + 0.9, ROOF + 3.5, CZ - 17.3, CZ + 17.3, false).block(paint('#d9d2be', 'boards'), CX - 33, CX + 33, ROOF - 0.3, ROOF, CZ - 16, CZ + 16, false);
  b.facing(Math.PI, 0, 0, CZ - 17.3);
  b.drawn(sign('petrol', 26, 2.5, (pen) => badge(pen.ground('#2f7471'), 5.4, 1.2, 0.9, '#a9c46a').text(here(`${TOWN}石油`, '加油站', 'FILLING STATION'), 15, 1.25, 1.95, cream, { type: 'round', max: 20 })), -3, ROOF + 0.95, 0.1);
  b.facing(Math.PI);
  for (const u of [-20, 14]) {
    b.block(paint('#d3ccba'), u - 11, u + 11, 0.6, 1.9, 6.4, 11.6, false).block(white, u - 1.4, u + 1.4, 1.9, ROOF - 0.3, 7.6, 10.4);
    for (const x of [-6.8, 6.8]) {
      b.block(paint(x < 0 ? '#c5503a' : '#dcae45'), u + x - 1.9, u + x + 1.9, 1.9, 10.4, 7.9, 10.1, false).block(white, u + x - 1.7, u + x + 1.7, 7, 10, 7.8, 10.2, false);
      for (const turn of [0, Math.PI]) b.at(u + x, 0, 9, () => b.rect(P.dim, -1.2, 1.2, 7.8, 9.4, 1.3).rect(P.dark, -1.2, 1.2, 4.2, 6, 1.2), turn);
      b.rod(P.dark, [u + x + 1.9, 6.4, 9], [u + x + 2.6, 3, 9.4], 0.2, { sides: 4 }).rod(P.dark, [u + x + 2.6, 3, 9.4], [u + x + 2, 5, 10], 0.2, { sides: 4 });
    }
  }
  motorCar(b, '#4c6d86', 'hatch', { parked: true, u: 14, v: 0.6, w: 18.4, turn: Math.PI / 2 });
  figure(b, 23.4, 13.2, FOLK.worker, 0.6, 0.6);
  b.facing(0, -15, 0, 30);
  b.rect(P.bronze, -20, -14, 0.6, 13.4, 0.15);
  sash(b, 6, 8, 9, 4.4, { glass: P.dim });
  airCon(b, 20, 2, 0.3, 9);
  b.facing(Math.PI);
  // what it is called, on a post by the road
  b.rod(P.steel, [41, 0, 26], [41, 40, 26], 0.8, { sides: 8 });
  b.block(teal, 35.6, 46.4, 27, 43, 25.2, 26.8);
  const board = sign('petrol-post', 10, 15, (pen) => {
    badge(pen.ground('#2f7471'), 5, 11.4, 2.1, '#a9c46a').text(here(TOWN, '加油', 'FUEL'), 5, 6.9, 3.4, cream, { type: 'round', max: 9 }).fill(0.6, 9.4, 0.8, 4.8, '#efe8d4');
    pen.text(here('セルフ', '92 95', 'SELF'), 5, 3.6, 1.6, '#c5503a', { type: 'heavy' }).text(here('24時間', '24 小时', '24 h'), 5, 1.7, 1.4, '#2f7471', { type: 'round' });
  });
  for (const turn of [0, Math.PI]) b.at(41, 27.5, 26, () => b.drawn(board, 0, 0, 0.85), turn);
  for (const u of [-46, -30, 30]) bush(b, u, 0.6, 30, 1.7);
  return b;
}

// ---------------------------------------------------------------------------
// School

function school(): Site {
  const b = new Site();
  const [X, Z, FRONT, BACK, STOREY] = [75, 31, 2, 27, 19];
  const [wall, band, sand, tin] = [paint('#e3d8bd'), paint('#c9b48f'), paint('#cdb98f', 'ground'), paint('#6f8f86', 'ribs')];
  const TALL = 0.6 + 3 * STOREY;
  b.facing(0).block(sand, -X, X, 0, 0.6, -Z, Z, false);
  b.block(wall, -68, 68, 0.6, TALL, FRONT, BACK);
  b.at(0, 0, (FRONT + BACK) / 2, () => {
    parapet(b, wall, 136, BACK - FRONT, TALL, 0, 2.6);
    waterTank(b, 52, TALL + 0.4, 2);
    for (const x of [-52, -40, -28]) b.block(tin, x - 5, x + 5, TALL + 0.4, TALL + 1.6, -4, 4, false);
  });
  // classrooms on every floor, with a clock over the entrance
  b.facing(Math.PI, 0, 0, FRONT);
  for (let floor = 0; floor < 3; floor++) {
    const v = 0.6 + floor * STOREY;
    b.block(band, -68.3, 68.3, v + STOREY - 1.2, v + STOREY, 0, 0.7, false);
    for (const [u0, u1] of [[-65, -45], [-42, -22], [22, 42], [45, 65]]) ribbon(b, u0, u1, v + 6, 8.6, 6, ['ccncnc', 'nchnnc', 'cnnhcn'][(floor + Math.round(u0 / 20) + 9) % 3]);
    for (const u of [-43.5, 43.5, -20, 20]) b.rect(P.white, u - 0.3, u + 0.3, v, v + STOREY, 0.75);
  }
  b.facing(0).block(wall, -15, 15, 0.6, TALL + 12, FRONT - 5, FRONT + 16).block(band, -15.8, 15.8, TALL + 12, TALL + 13.4, FRONT - 5.8, FRONT + 16.8, false);
  b.block(paint('#7d8a7a', 'ribs'), -3, 3, TALL + 13.4, TALL + 19, FRONT + 2, FRONT + 8).rod(P.steel, [0, TALL + 19, FRONT + 5], [0, TALL + 27, FRONT + 5], 0.3, { sides: 5 });
  b.facing(Math.PI, 0, 0, FRONT - 5);
  const clock = sign('school-clock', 9, 9, (pen) => {
    pen.ground('#e3d8bd').disc(4.5, 4.5, 4.3, '#5b534a').disc(4.5, 4.5, 3.9, '#f6f1e2');
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      pen.line([[4.5 + Math.sin(a) * 3.3, 4.5 + Math.cos(a) * 3.3], [4.5 + Math.sin(a) * 3.7, 4.5 + Math.cos(a) * 3.7]], 0.32, '#3b332d');
    }
    pen.line([[4.5, 4.5], [2.9, 5.5]], 0.5, '#3b332d').line([[4.5, 4.5], [5.6, 7.3]], 0.34, '#3b332d');
  });
  b.drawn(clock, 0, TALL - 0.4, 0.15, 9, 9, true);
  for (const v of [0.6 + STOREY + 5, 0.6 + 2 * STOREY + 4]) ribbon(b, -9, 9, v, 9.4, 4, 'nn');
  b.block(band, -12, 12, 15, 16.4, 0, 6, false);
  for (const u of [-11, 11]) b.block(wall, u - 0.9, u + 0.9, 0.6, 15, 4.2, 6, false);
  slidingDoors(b, 0, 18, 13.6, 0.15, FRAME, 4);
  for (const v of [0.6, 1.2]) b.block(P.concrete, -12, 12, v, v + 0.6, 0, 7.4 - v * 2, false);
  b.drawn(sign('school', 17, 2.6, (pen) => pen.ground('#e3d8bd').text(here(`${TOWN}小学校`, '实验小学', 'TOWN SCHOOL'), 8.5, 1.3, 2.1, '#5b4331', { type: 'clerk', max: 16 })), 0, 17.2, 0.1);
  // the back has a passage along every floor, and the ends a stair of iron
  b.facing(0, 0, 0, BACK);
  for (let floor = 0; floor < 3; floor++) {
    const v = 0.6 + floor * STOREY;
    for (const u of [-54, -32.4, -10.8, 10.8, 32.4, 54]) ribbon(b, u - 9, u + 9, v + 7, 6.6, 5, 'nnbnn');
    b.block(band, -68.3, 68.3, v + STOREY - 1.2, v + STOREY, 0, 0.6, false);
  }
  for (const s of [-1, 1]) {
    b.facing((s * Math.PI) / 2, s * 68, 0, (FRONT + BACK) / 2);
    for (let floor = 0; floor < 3; floor++) {
      const v = 0.6 + floor * STOREY;
      b.rect(P.bronze, -9, -4, v + 0.4, v + 12.6, 0.15);
      if (floor) b.block(P.steel, -10.6, 9, v - 0.6, v, 0, 4.6, false).block(P.steel, -10.6, 9, v + 6, v + 6.5, 4.2, 4.6, false);
      if (floor > 1) continue;
      const rise = STOREY / 9;
      for (let i = 0; i < 9; i++) b.block(P.steel, -2.4 + i * 1.2, -1 + i * 1.2, v + i * rise, v + i * rise + 0.6, 0.6, 4.4, false);
      for (const w of [0.4, 4.2]) b.prism(P.steel, [[-2.4, v], [-1, v], [8.6, v + 8 * rise], [7.2, v + 8 * rise + 0.6]], w, w + 0.4, false);
    }
    for (const u of [-10, 8.6]) b.block(P.steel, u - 0.4, u + 0.4, 0.6, 2 * STOREY + 7, 4, 4.6, false);
  }
  // the yard: a gate with a name, a platform for speeches, a flagpole, cherry trees and children
  b.facing(Math.PI, 0, 0, -Z);
  for (const s of [-1, 1]) {
    b.block(P.concrete, s * 12 - 1.6, s * 12 + 1.6, 0.6, 11, -3.4, -0.4).block(P.concrete, s * 12 - 2, s * 12 + 2, 11, 11.8, -3.8, 0, false);
    b.block(P.hedge, Math.min(s * 14, s * 74), Math.max(s * 14, s * 74), 0.6, 5.4, -3, -0.8);
  }
  b.drawn(sign('school-gate', 2.4, 8.4, (pen) => pen.ground('#5b4331').down(here(`${TOWN}小学校`, '实验小学', 'SCHOOL'), 1.2, 8, 1.55, cream, { type: 'clerk', max: 7.6 })), -12, 1.6, -0.3);
  b.facing(Math.PI);
  const blossom = paint('#dfb0ac', 'leaves', 0.7);
  for (const u of [-62, -40, 40, 62]) sapling(b, u, 0.6, 21, 17, 7.4, blossom);
  b.rod(P.white, [-24, 0.6, 20], [-24, 44, 20], 0.42, { sides: 6 }).ball(paint('#d9b04a'), -24, 44.4, 20, 0.8);
  b.block(P.steel, 21, 28, 0.6, 5.4, 16, 21, false).block(P.steel, 21, 28, 5.4, 6, 16, 21, false);
  bars(b, P.steel, 21, 28, 6, 10, 16.2, 4, 0.3);
  figure(b, -3, 20, folk('child'), 0.4, 0.6);
  figure(b, 2, 22, folk('child'), -0.5, 0.6);
  figure(b, 6.4, 17, FOLK.girl, 2.6, 0.6);
  figure(b, 50, 23, { ...FOLK.boy, holds: undefined }, 1.2, 0.6);
  b.ball(P.white, 46, 1.4, 24, 0.8);
  return b;
}

// ---------------------------------------------------------------------------
// Hospital

function hospital(): Site {
  const b = new Site();
  const [X, Z, FRONT, BACK, GROUND, STOREY] = [56, 30, -4, 27, 20, 17];
  const [wall, mint, dark] = [paint('#eae3d0'), paint('#8fb0a0'), paint('#6f8a80')];
  const TALL = GROUND + 4 * STOREY;
  b.facing(0).block(P.pavement, -X, X, 0, 0.6, -Z, Z, false);
  b.block(wall, -34, 46, 0.6, TALL, FRONT + 4, BACK).block(wall, -52, 52, 0.6, GROUND + STOREY, FRONT, BACK);
  b.at(6, 0, (FRONT + 4 + BACK) / 2, () => {
    parapet(b, wall, 80, BACK - FRONT - 4, TALL, 0, 2.4);
    hut(b, wall, 20, TALL + 0.4, 2, 18, 13, 12);
    chillers(b, -26, TALL + 0.4, 3, 3);
  });
  for (const [x, wide] of [[-43, 18], [49, 6]]) b.at(x, 0, (FRONT + BACK) / 2, () => parapet(b, wall, wide, BACK - FRONT, GROUND + STOREY, 0, 1.8));
  // wards all alike, a window for every bed
  b.facing(Math.PI, 6, 0, FRONT + 4);
  for (let floor = 2; floor <= 4; floor++) {
    const v = GROUND + (floor - 1) * STOREY;
    b.block(mint, -40.3, 40.3, v, v + 2, 0, 0.6, false);
    for (let i = 0; i < 6; i++) ribbon(b, -37.6 + i * 12.9, -27.4 + i * 12.9, v + 5.4, 8, 3, ['nch', 'cnn', 'hnc', 'ncn'][(i * 3 + floor) % 4]);
  }
  b.block(mint, -40.3, 40.3, TALL - 0.4, TALL + 1.4, 0, 0.6, false);
  b.facing(Math.PI, 0, 0, FRONT);
  b.block(mint, -52.3, 52.3, GROUND, GROUND + 2, 0, 0.6, false);
  for (let i = 0; i < 7; i++) ribbon(b, -49 + i * 14.4, -37.4 + i * 14.4, GROUND + 5.4, 7.6, 3, ['ncn', 'nnn', 'hcn'][i % 3]);
  for (const [u0, u1] of [[-49, -22], [22, 49]]) ribbon(b, u0, u1, 5, 9.4, 7, 'nnhn');
  // people are set down under a roof
  b.rect(FRAME, -18, 18, 0.6, 16, 0.1).rect(P.glass, -17.4, 17.4, 1, 15.6, 0.2);
  slidingDoors(b, 0, 14, 14, 0.4, FRAME);
  for (const u of [-13, 13]) b.rect(FRAME, u - 0.2, u + 0.2, 0.6, 16, 0.4);
  b.block(dark, -22, 22, 16.4, 19, 0, 15).block(P.white, -21, 21, 16, 16.4, 0.6, 14, false);
  for (const u of [-20, 20]) b.block(P.white, u - 0.8, u + 0.8, 0.6, 16, 12.6, 14.2, false);
  b.drawn(sign('hospital-door', 30, 2.3, (pen) => pen.ground('#6f8a80').text(here('正面玄関  受付  外来', '门诊  急诊  挂号', 'MAIN ENTRANCE'), 15, 1.15, 1.5, cream, { type: 'round', max: 27 })), 0, 16.6, 15.1);
  b.at(0, 0, 0, () => taxi(b, '#48535c'));
  // its name stands on the roof
  b.facing(Math.PI, 6, 0, FRONT + 4);
  b.board(sign('hospital', 48, 7, (pen) => pen.ground('#eee7d6').round(1, 7.2, 0.4, 6.6, 0.8, '#2f6a8c').text('H', 4.1, 3.4, 5, cream, { type: 'latin' }).text(here(`${TOWN}総合病院`, '人民医院', 'CITY HOSPITAL'), 28, 3.5, 4.4, '#2f6a8c', { type: 'round', max: 37 }), 10), P.steel, 2, TALL + 4.4, -4, 0.8);
  for (const u of [-18, 2, 22]) b.block(P.steel, u - 0.4, u + 0.4, TALL + 0.4, TALL + 4.4, -4, -3.2, false);
  // the back and the ends
  b.facing(0, 6, 0, BACK);
  for (let floor = 1; floor <= 4; floor++) for (let i = 0; i < 6; i++) sash(b, -32 + i * 12.8, GROUND + (floor - 1) * STOREY + 6, 7, 6.6, { inside: (i + floor) % 3 ? 'one' : 'blind' });
  b.rect(P.bronze, -30, -22, 0.6, 14, 0.15).rect(P.bronze, 10, 24, 0.6, 15, 0.15);
  for (const s of [-1, 1]) {
    b.facing((s * Math.PI) / 2, s > 0 ? 46 : -34, 0, (FRONT + 4 + BACK) / 2);
    for (let floor = 2; floor <= 4; floor++) sash(b, 0, GROUND + (floor - 1) * STOREY + 5.6, 5, 8, { leaves: 1, inside: 'blind' });
    b.facing((s * Math.PI) / 2, s * 52, 0, (FRONT + BACK) / 2);
    sash(b, -5, GROUND + 6, 7, 6.6);
    sash(b, 6, GROUND + 6, 7, 6.6, { inside: 'both' });
    sash(b, 2, 7, 9, 6.6);
  }
  b.facing(Math.PI);
  for (const u of [-46, -36, 36, 46]) sapling(b, u, 0.6, 21, 11, 4.4);
  b.block(P.hedge, -52, -28, 0.6, 3.4, 26, 28.4, false).block(P.hedge, 28, 52, 0.6, 3.4, 26, 28.4, false);
  figure(b, 22.4, 20, FOLK.grandfather, 0.3, 0.6);
  return b;
}

// ---------------------------------------------------------------------------
// Fire, police and post

/** Three gates, one of them open, and a tower to look out from and to dry the hoses in. */
function fireStation(): Site {
  const b = new Site();
  const [X, Z, FRONT, BACK] = [42, 27, -11, 25];
  const [wall, stone, crimson] = [paint('#dfd3b6'), paint('#c2b59b'), paint('#b7352a')];
  const [GROUND, TALL] = [25, 42];
  b.facing(0).block(ASPHALT, -X, X, 0, 0.6, -Z, Z, false).block(wall, -40, 20, 0.6, TALL, FRONT, BACK);
  b.at(-10, 0, (FRONT + BACK) / 2, () => {
    parapet(b, wall, 60, BACK - FRONT, TALL, 0, 2.2);
    waterTank(b, -20, TALL + 0.4, 4);
  });
  b.facing(Math.PI, -10, 0, FRONT);
  b.block(stone, -30.3, 30.3, GROUND - 1, GROUND + 1.4, 0, 0.7, false);
  for (const [u, open] of [[-19.6, false], [0, true], [19.6, false]] as const) {
    b.rect(stone, u - 9.4, u + 9.4, 0.6, 21.6, 0.08);
    if (!open) {
      b.rect(paint('#b7352a', 'boards'), u - 8.4, u + 8.4, 0.6, 20.6, 0.2);
      for (const k of [-5.4, 0, 5.4]) b.rect(P.dim, u + k - 1.9, u + k + 1.9, 12.4, 15.4, 0.35);
      continue;
    }
    // an engine is ready to go
    b.rect(paint('#4a423b', 'bare'), u - 8.4, u + 8.4, 0.6, 20.6, 0.2).block(crimson, u - 7.2, u + 7.2, 3, 17, 0.2, 3.4).rect(P.dim, u - 6.4, u + 6.4, 9, 15.2, 3.5).rect(P.dark, u - 6.6, u + 6.6, 3.2, 4.8, 3.5);
    for (const s of [-1, 1]) b.rect(LINE, u + s * 5.4 - 1.1, u + s * 5.4 + 1.1, 5.4, 6.8, 3.55).rod(P.dark, [u + s * 6, 2.6, 0.4], [u + s * 6, 2.6, 2.6], 2.1, { sides: 9 });
    b.block(paint('#d0503c', 'bare'), u - 5, u + 5, 17, 18.6, 1.4, 2.8, false);
  }
  for (const u of [-24, -12, 0, 12, 24]) ribbon(b, u - 4.6, u + 4.6, GROUND + 5, 8, 3, 'nhn');
  b.board(sign('fire', 26, 3.6, (pen) => pen.ground('#b7352a').text(here(`${TOWN}消防署`, '消防站', 'FIRE STATION'), 13, 1.8, 2.7, cream, { type: 'clerk', max: 24, apart: 0.1 })), stone, 0, TALL - 1.6, 0, 1);
  for (const s of [-1, 1]) b.ball(paint('#c4483a', 'bare'), s * 29, 18.4, 1.8, 1.3, 1.6, 1.3, { round: 9, rows: 6 }).block(P.steel, s * 29 - 0.4, s * 29 + 0.4, 19.7, 20.3, 0, 2.2, false);
  // where the engines come out nobody may stand
  b.facing(Math.PI);
  b.at(10, 0, 0, () => {
    for (let i = 0; i < 9; i++) b.facet(paint('#e2b238', 'bare', 0.6), [[-27 + i * 6, 0.66, 25.4], [-24.6 + i * 6, 0.66, 25.4], [-20.6 + i * 6, 0.66, 19], [-23 + i * 6, 0.66, 19]], false);
  });
  // the tower
  b.facing(0).block(wall, 22, 38, 0.6, 78, 3, 19).block(stone, 21, 39, 78, 80, 2, 20);
  for (const [turn, x, z] of [[Math.PI, 30, 3], [0, 30, 19], [Math.PI / 2, 38, 11], [-Math.PI / 2, 22, 11]] as const) {
    b.facing(turn, x, 0, z);
    for (const v of [16, 33, 50]) b.rect(FRAME, -1.8, 1.8, v, v + 10, 0.1).rect(P.dim, -1.4, 1.4, v + 0.4, v + 9.6, 0.2);
    // a gallery with a railing at the top
    b.block(P.steel, -9, 9, 86, 86.6, 0.4, 0.9, false);
    bars(b, P.steel, -9, 9, 80, 86.4, 0.9, 9, 0.35);
    b.rect(crimson, -8, 8, 72, 76.6, 0.1);
  }
  b.facing(0);
  for (const [x, z] of [[24, 5], [36, 5], [24, 17], [36, 17]]) b.block(P.steel, x - 0.6, x + 0.6, 80, 91, z - 0.6, z + 0.6, false);
  b.block(crimson, 21, 39, 91, 92.6, 2, 20).rod(P.steel, [30, 92.6, 11], [30, 96, 11], 0.3, { sides: 5 }).rod(P.steel, [30, 89.6, 11], [30, 91, 11], 0.3, { sides: 5 }).ball(paint('#d9b04a'), 30, 87.6, 11, 2.2, 2.4, 2.2, { round: 10, rows: 5 });
  b.facing(Math.PI, 30, 0, 3);
  b.drawn(sign('fire-119', 6, 6, (pen) => pen.ground('#b7352a').text(here('火の', '小心', 'STAY'), 3, 4.2, 2.1, cream, { type: 'heavy' }).text(here('用心', '火烛', 'SAFE'), 3, 1.8, 2.1, cream, { type: 'heavy' })), 0, 64.4, 0.15);
  slidingDoors(b, 0, 9, 13.4, 0.15, FRAME);
  pent(b, crimson, -6, 6, 17, 4, 0.6, 0.9);
  b.facing(0, -10, 0, BACK);
  for (const u of [-22, -8, 8, 22]) {
    sash(b, u, 8, 8, 6);
    sash(b, u, GROUND + 6, 8, 6.6, { inside: 'one' });
  }
  return b;
}

/** Somebody is always there to ask the way of. */
function policeBox(): Site {
  const b = new Site();
  const [wall, blue, roof] = [paint('#dcd3bd', 'bricks'), paint('#3d5c78'), paint('#5f6a70', 'pantiles')];
  b.facing(0).block(P.pavement, -15, 15, 0, 0.6, -13, 13, false).block(wall, -11, 11, 0.6, 19, -5, 11);
  // four slopes that meet over the middle
  b.at(0, 0, 3, () => {
    for (let i = 0; i < 4; i++) {
      b.at(0, 0, 0, () => {
        const [near, side] = i % 2 ? [13, 10] : [10, 13];
        b.facet(roof, [[-side, 18.4, near], [side, 18.4, near], [0, 26, 0]]).facet(P.white, [[-side, 17.4, near], [side, 17.4, near], [side, 18.4, near], [-side, 18.4, near]]);
      }, (i * Math.PI) / 2);
    }
    b.facet(P.white, [[-13, 17.4, -10], [13, 17.4, -10], [13, 17.4, 10], [-13, 17.4, 10]]).ball(paint('#c4483a', 'bare'), 0, 26.4, 0, 0.9);
  });
  b.facing(Math.PI, 0, 0, -5);
  b.rect(FRAME, -9.4, 4, 0.6, 13.6, 0.1).rect(P.glass, -8.8, -1.2, 3.4, 13, 0.2).rect(P.glass, -0.6, 3.4, 3.4, 13, 0.2).rect(P.white, -8.8, -1.2, 1, 3, 0.2).rect(P.white, -0.6, 3.4, 1, 3, 0.2);
  b.rect(paint('#d9bd84', 'inner'), -7.6, -4, 6, 11.6, 0.3);
  b.board(sign('police', 14, 2.6, (pen) => pen.ground('#3d5c78').text(here('KOBAN', 'POLICE', 'POLICE'), 4, 1.3, 1.5, cream, { type: 'latin', max: 6 }).text(here('交番', '警务室', 'POST'), 10.4, 1.3, 1.9, cream, { type: 'heavy', apart: 0.15, max: 6 })), blue, 0, 14.2, 0.1, 0.8);
  // the red lamp, a board with the numbers of the day, a white bicycle
  b.rod(P.dark, [0, 13.4, 0], [0, 13.4, 3], 0.25, { sides: 5 }).ball(paint('#c4483a', 'bare'), 0, 12.4, 3, 1.1, 1.2, 1.1);
  b.block(P.white, 5.4, 10, 4, 11.4, 0, 0.5, false).drawn(sign('police-board', 4.2, 6.8, (pen) => pen.ground('#f1ead6').fill(0, 4.2, 5.4, 6.8, '#3d5c78').text(here('お知らせ', '便民服务', 'NOTICES'), 2.1, 6.1, 0.8, cream, { type: 'round', max: 3.8 }).text(here('道案内', '问路', 'Maps'), 2.1, 4, 1.05, navy, { type: 'round' }).text(here('落し物', '失物招领', 'Lost property'), 2.1, 2.5, 1.05, navy, { type: 'round', max: 3.8 }).text(here('相談', '求助', 'Help'), 2.1, 1, 1.05, navy, { type: 'round' })), 7.7, 4.3, 0.55);
  bicycle(b, 8, 4, '#efe8d6', 0.2);
  figure(b, -6.6, 3.6, { top: '#5f7f9c', bottom: '#3a4654', hat: { kind: 'cap', colour: '#3a4654' } }, 0.2, 0.6);
  for (const s of [-1, 1]) {
    b.facing((s * Math.PI) / 2, s * 11, 0, 3);
    sash(b, 0, 7, 7, 5.4);
    if (s < 0) airCon(b, 0, 1, 0.2);
  }
  b.facing(0, 0, 0, 11);
  b.rect(P.bronze, 2, 7, 0.6, 13, 0.15);
  sash(b, -4.6, 7.6, 5, 4, { glass: P.dim });
  return b;
}

/** Letters, parcels and savings, and a queue for each. */
function postOffice(): Site {
  const b = new Site();
  const [X, Z, FRONT, BACK] = [32, 23, -12, 20.6];
  // the colour of letters is red in Japan, and green in China
  const colour = here('#b8392b', '#2f6b4a', '#b8392b');
  const [brick, trim, coat] = [paint('#a9694f', 'bricks'), paint('#e6dcc4'), paint(colour)];
  const TALL = 38;
  b.facing(0).block(P.pavement, -X, X, 0, 0.6, -Z, Z, false).block(brick, -28, 28, 0.6, TALL, FRONT, BACK).block(trim, -28.4, 28.4, 0.6, 3, FRONT - 0.4, BACK + 0.4, false).block(trim, -28.6, 28.6, 20.4, 22, FRONT - 0.5, BACK + 0.5, false).block(trim, -29, 29, TALL - 1.8, TALL - 0.1, FRONT - 1, BACK + 1);
  b.at(0, 0, (FRONT + BACK) / 2, () => {
    parapet(b, brick, 56, BACK - FRONT, TALL, 0, 2.6);
    chillers(b, -14, TALL + 0.4, 3, 2);
    waterTank(b, 16, TALL + 0.4, 3, true);
  });
  const arched = (u: number, v: number, wide: number, high: number): void => {
    const glass = atWindow(P.glass, u, v);
    b.rect(trim, u - wide / 2 - 0.9, u + wide / 2 + 0.9, v - 0.8, v + high, 0.12).disc(trim, u, v + high, wide / 2 + 0.9, 0.12, 20).rect(glass, u - wide / 2, u + wide / 2, v, v + high, 0.26).disc(glass, u, v + high, wide / 2, 0.26, 20);
    b.rect(P.white, u - 0.2, u + 0.2, v, v + high + wide / 2, 0.4).rect(P.white, u - wide / 2, u + wide / 2, v + high - 0.2, v + high + 0.2, 0.4).rect(P.white, u - wide / 2, u + wide / 2, v + high * 0.5 - 0.15, v + high * 0.5 + 0.15, 0.4);
  };
  b.facing(Math.PI, 0, 0, FRONT);
  for (const u of [-21, -13, 13, 21]) arched(u, 6, 5.4, 6.4);
  for (const u of [-21, -10.5, 0, 10.5, 21]) sash(b, u, 25.6, 5.4, 7, { frame: P.white, inside: u % 3 ? 'both' : 'one', sill: trim });
  // the entrance under a gable of its own
  b.block(trim, -8.4, 8.4, 0.6, 19.4, 0, 2.4).prism(trim, [[-9.4, 19.4], [9.4, 19.4], [0, 24.6]], 0, 3).disc(coat, 0, 21.4, 1.5, 3.1, 14);
  slidingDoors(b, 0, 11, 13, 2.55, P.bronze);
  b.drawn(sign('post', 15.6, 3, (pen) => pen.ground(here('#b8392b', '#2f6b4a', '#b8392b')).text(here(`${TOWN}郵便局`, '邮局', 'POST OFFICE'), 7.8, 1.5, 2.2, cream, { type: 'mincho', max: 14 })), 0, 14.8, 2.5);
  for (const v of [0.6, 1.2]) b.block(P.concrete, -7.4, 7.4, v, v + 0.6, 2.4, 6.4 - v * 1.6, false);
  b.block(coat, -28.5, 28.5, 18.6, 20, 0, 0.6, false);
  b.block(P.white, -27, -22, 6, 11, 0.4, 0.8, false);
  // a pillar box of the old sort, and the scooters that the letters go round on
  b.rod(paint(here('#8d2b20', '#23523a', '#8d2b20')), [15, 0.6, 7], [15, 1.6, 7], 1.9, { sides: 12 }).rod(coat, [15, 1.6, 7], [15, 9.2, 7], 1.6, { sides: 12 }).ball(coat, 15, 9.4, 7, 1.9, 1.3, 1.9, { round: 12, rows: 5 });
  for (const u of [-24, -19]) {
    b.at(u, 0.6, 5.6, () => {
      b.block(coat, -0.7, 0.7, 2, 4.6, -3, 2.4, false).block(coat, -1.6, 1.6, 4.6, 7.4, -4.4, -1, false).rod(P.dark, [0, 4.4, 2], [0, 7.4, 1.4], 0.25, { sides: 5 }).rod(P.dark, [-1.6, 7.4, 1.4], [1.6, 7.4, 1.4], 0.25, { sides: 4 });
      for (const w of [-2.8, 2.8]) b.rod(P.dark, [-0.4, 1.3, w], [0.4, 1.3, w], 1.3, { sides: 10 });
    }, 0.4);
  }
  easel(b, sign('stamps', 4, 5, (pen) => pen.ground('#f1ead6').frame(0.2, 3.8, 0.2, 4.8, 0.2, red).text(here('記念', '纪念', 'NEW'), 2, 3.4, 1.4, red, { type: 'mincho' }).text(here('切手', '邮票', 'STAMPS'), 2, 1.7, 1.4, green, { type: 'mincho' })), 8.6, 8);
  figure(b, -4, 9.4, FOLK.mother, 2.9, 0.6);
  for (const s of [-1, 1]) {
    b.facing((s * Math.PI) / 2, s * 28, 0, (FRONT + BACK) / 2);
    for (const u of [-9, 0, 9]) {
      arched(u, 6, 4.4, 5.6);
      sash(b, u, 25.6, 4.6, 7, { frame: P.white, inside: 'one', sill: trim });
    }
  }
  b.facing(0, 0, 0, BACK);
  for (const u of [-20, -7, 7, 20]) sash(b, u, 25.6, 5, 6.6, { frame: P.white });
  b.rect(P.bronze, -22, -8, 0.6, 15, 0.15).rect(P.bronze, 10, 15, 0.6, 13, 0.15);
  airCon(b, 2, 4, 0.3, 12);
  return b;
}

export const CIVIC: Kinds = {
  conbini: { '': conbini },
  'gas-station': { '': gasStation },
  school: { '': school },
  hospital: { '': hospital },
  'fire-station': { '': fireStation },
  'police-box': { '': policeBox },
  'post-office': { '': postOffice },
};
