import { paint } from '../../drawing/ink';
import type { Site } from '../kit/site';
import { P, aerial, airCon, awning, balcony, banner, bedding, bicycle, bush, chillers, cloth, easel, guard, hippedGable, hut, ivy, noren, pent, posy, potted, powerPole, sash, washing, waterTank } from '../kit/parts';
import { DEPTH, GROUND, INKS, MIDDLE, STOREY, fascia, flagSign, onRoof, packets, shell, slidingDoors } from '../kit/shell';
import type { SignPen } from '../kit/pen';
import { type Drawing, drawing } from '../kit/sheet';
import { TOWN } from '../kit/town';

/** Shops that sell no food, and the bath house. All names are made up. */

const { red, cream, gold, navy, brown } = INKS;

/** The red, white and blue slants that mean a barber all over the world. */
const slants = (pen: SignPen, x0: number, x1: number, y0: number, y1: number, each: number, lean = y1 - y0): void => {
  const colours = ['#c5372a', cream, '#2f5f9a', cream];
  pen.ctx.save();
  pen.ctx.beginPath();
  pen.ctx.rect(x0, y0, x1 - x0, y1 - y0);
  pen.ctx.clip();
  for (let x = x0 - lean, i = 0; x < x1; x += each, i++) pen.poly([[x, y0], [x + each, y0], [x + each + lean, y1], [x + lean, y1]], colours[i % 4]);
  pen.ctx.restore();
};

/** Wheels under a rack that is pushed out on the pavement every morning. They lift it off the ground by `high`, and there are two of them at each of the depths. */
const castors = (b: Site, wide: number, high: number, ...depths: readonly number[]): void => {
  for (const w of depths) for (const u of [0.9 - wide / 2, wide / 2 - 0.9]) b.rod(P.dark, [u - 0.3, high / 2, w], [u + 0.3, high / 2, w], high / 2, { sides: 8 });
};

export function barber(): Site {
  const tiles = paint('#c2d3c6', 'bricks');
  const { b } = shell({ width: 42, floors: 2, wall: tiles, open: 15, deep: 2.6, inside: P.dim });
  slidingDoors(b, 9.6, 9, 13.8, -2.2, P.alu, 1, paint('#a9bcb9', 'inner'));
  // a wide pane with a lace curtain along its foot
  b.block(tiles, -19.4, 4, 0.6, 4.2, -2.6, -0.3).rect(P.alu, -19.4, 4, 4.2, 14.4, -1.6).rect(paint('#a9bcb9', 'inner'), -18.7, 3.3, 4.8, 13.8, -1.45);
  b.rect(P.white, -18.7, 3.3, 4.8, 7.6, -1.3).rect(P.alu, -7.9, -7.5, 4.2, 14.4, -1.2);
  b.drawn(drawing('glass:yamane', 9, 3.4, (pen) => pen.ground('#a9bcb9').text('カット・顔そり', 4.5, 2.35, 1.25, '#2b5d73', { type: 'round', max: 8 }).text('パンチパーマ', 4.5, 0.9, 1.15, red, { type: 'round', max: 7 })), -13.2, 9.4, -1.3);
  pent(b, P.concrete, -21.6, 21.6, 16.6, 4, 0.4, 0.9);
  b.board(
    fascia('yamane', 40, 6.6, (pen) => {
      pen.ground('#2d7f88');
      slants(pen, 0, 5, 0, 6.6, 1.5);
      slants(pen, 35, 40, 0, 6.6, 1.5);
      pen.fill(5, 5.35, 0, 6.6, cream).fill(34.65, 35, 0, 6.6, cream);
      pen.text('理容', 11.2, 3.3, 3.3, '#f6dc7c', { type: 'mincho', apart: 0.1 }).text('ヤマネ', 24.6, 3.3, 4.6, cream, { type: 'round', apart: 0.12 });
    }),
    paint('#1f5d64'),
    0,
    17.2,
    0,
    1.3,
  );
  // the pole by the door, and a smaller one that stands out from the wall upstairs
  const pole = drawing('barber:pole', 6, 8, (pen) => {
    pen.ground(cream);
    slants(pen, 0, 6, 0, 8, 1.5, 6);
  });
  const turning = (u: number, v: number, w: number, r: number, h: number): void => {
    b.rod(P.steel, [u, v, w], [u, v + 1, w], r * 1.35, { sides: 10 }).rod(P.white, [u, v + 1, w], [u, v + 1 + h, w], r, { sides: 12, on: pole, open: true });
    b.rod(P.steel, [u, v + 1 + h, w], [u, v + 2 + h, w], r * 1.35, { sides: 10 }).ball(P.white, u, v + 2 + h + r * 0.7, w, r, r, r, { round: 8, rows: 4 });
  };
  turning(17.6, 0.6, 1.8, 1.5, 7.6);
  b.block(P.steel, 18.6, 19.4, 27, 27.6, 0, 2.6).block(P.steel, 18.6, 19.4, 35.6, 36.2, 0, 2.6);
  turning(19, 26.6, 2.9, 1.25, 6.8);
  sash(b, -10.5, GROUND + 5.4, 11, 7.6, { inside: 'both', sill: P.concrete });
  sash(b, 7, GROUND + 5.4, 9, 7.6, { inside: 'blind', sill: P.concrete });
  airCon(b, 13.8, GROUND + 2.4, 0.3, 4);
  for (const [u, w, r] of [[-17.6, 2, 1.3], [-14.6, 2.2, 1.1], [-11.8, 1.9, 1.3], [3.2, 1.8, 1]]) potted(b, u, w, r, u % 2 ? P.pot : P.white);
  powerPole(b, -26, 4.6, { high: 64, wire: [-20.8, 37.4, 0.2], address: `${TOWN}町一丁目` });
  // towels are dried on the roof, every day
  const roof = GROUND + STOREY;
  for (const turn of [0, Math.PI]) {
    b.facing(turn, -2, roof, 4.2);
    for (let i = 0; i < 7; i++) b.rect(paint(i % 3 ? '#f0ead9' : '#9fbfc6', 'plain', 0.7), -9.1 + i * 2.7, -7.1 + i * 2.7, 2.9, 6.4, 0.1);
  }
  for (const u of [-10, 10]) b.block(P.steel, u - 0.25, u + 0.25, 0, 7, -0.2, 0.2);
  b.block(P.steel, -10, 10, 6.4, 6.7, -0.15, 0.15);
  return b;
}

export function chemist(): Site {
  const wall = paint('#d8cfb8');
  const { b, height } = shell({ width: 50, floors: 3, wall, open: 15.4, deep: 7, inside: paint('#dfe6dc') });
  b.drawn(packets('inside', 22, 11, 5, ['#c5372a', '#2f6fb0', '#2c7440', '#e8a13a', '#7a4d86']), -11, 0.6, -6.7);
  slidingDoors(b, 11, 12, 13.8, -2.4, P.alu, 2, paint('#b9cdc6', 'inner'));
  b.block(wall, 17, 23.4, 0.6, 15.4, -7, -0.4);
  b.rect(P.alu, -1, -0.5, 0.6, 15.4, -2.4).rect(P.alu, 4.5, 5, 0.6, 15.4, -2.4);
  // goods that are pushed out on the pavement every morning
  const [outside, paper] = [packets('outside', 9, 7, 3, ['#d9692b', '#c5372a', '#3f8a4e', '#2f6fb0', '#e9c33c']), packets('paper', 7, 5.6, 2, ['#8fb7cf', '#f0c8c8', '#a9cfae'])];
  for (const [u, what, high] of [[-18.4, outside, 7], [-8.6, outside, 7], [0.6, paper, 5.6]] as const) {
    b.at(u, 0.6, 1.4, () => {
      b.board(what, P.steel, 0, 0.6, 0, 2.4).block(paint('#f0c23c'), -what.width / 2, what.width / 2, high + 0.6, high + 2, 1.6, 2);
      castors(b, what.width, 0.6, 0.5, 1.9);
    }, 0, -0.12);
  }
  awning(b, ['#2c8a55'], -24.6, 24.6, 17.4, 5.4, 2.6, 19);
  b.board(
    fascia('matsubado', 48, 7.8, (pen) => {
      pen.ground('#f2c53d').fill(26, 48, 0, 7.8, '#2c8a55').fill(0, 48, 0, 0.6, red);
      pen.text('くすり', 13, 4.2, 6.2, red, { type: 'round', edge: [cream, 0.07], apart: 0.06 });
      pen.text('松葉堂薬局', 37, 4.9, 3.6, cream, { type: 'heavy', max: 20 }).text('処方せん受付・漢方・化粧品', 37, 1.9, 1.3, '#f6e27a', { type: 'round', max: 20 });
    }),
    paint('#b98f22'),
    0,
    17.6,
    0,
    1.4,
  );
  // the green cross, and the dentist's upstairs who shares the wall
  b.at(24, 34, 3.4, () => {
    const cross: [number, number, number, number][] = [[-3, 3, -1, 1], [-1, 1, -3, 3]];
    for (const [a, c, d, e] of cross) b.block(paint('#2c8a55'), a, c, d, e, -0.6, 0.6, false);
    for (const [a, c, d, e] of cross) for (const s of [-1, 1]) b.rect(P.white, a + 0.4 * (a < -2 ? 1 : 0.8), c - 0.4 * (c > 2 ? 1 : 0.8), d + 0.4, e - 0.4, s * 0.68);
  }, Math.PI / 2);
  b.block(P.steel, 23.7, 24.3, 33.7, 34.3, 0, 0.8);
  b.flag(flagSign('hayashi', 4.6, 13, (pen) => {
    pen.ground('#f0efe6').fill(0, 4.6, 10.2, 13, '#2f6fa8').text('2F', 2.3, 11.6, 2, cream, { type: 'latin' }).down('林歯科', 2.3, 9.6, 2.7, '#2f6fa8', { type: 'round', max: 9 });
  }), P.alu, 24, 41.6, 0.8, 1.3);
  for (const i of [0, 1]) {
    const v = GROUND + 5.6 + i * STOREY;
    for (const u of [-14.5, 2.5]) sash(b, u, v, 13.4, 7.4, { inside: i ? 'blind' : undefined, leaves: 3, sill: P.concrete });
    if (!i) for (const u of [-14.5, 2.5]) b.drawn(drawing('glass:hayashi', 11, 2.2, (pen) => pen.ground('#e6eef0').text('はやし歯科', 5.5, 1.1, 1.5, '#2f6fa8', { type: 'round', apart: 0.12, max: 10 })), u, v + 0.4, 0.6);
    airCon(b, 15, v - 2.4, 0.3, 6);
  }
  banner(b, 26, 4.8, '#2c8a55', cream, '処方せん受付');
  onRoof({ b, height });
  waterTank(b, -13, 0, 9);
  chillers(b, 8, -0.4, 9, 2);
  return b;
}

/** Magazines in a rack, with their covers to the street. */
const magazines = (): Drawing =>
  drawing('magazines', 12, 8, (pen) => {
    const covers = ['#c5372a', '#2f6fb0', '#e8c23c', '#d98fa0', '#3f8a5e', '#e58a3a', '#7d5a94', '#efe6cf'];
    pen.ground('#7a6a58');
    for (let r = 0; r < 3; r++) {
      for (let i = 0; i < 6; i++) {
        const [x, y, c] = [0.3 + i * 1.93, 0.3 + r * 2.6, covers[(i * 3 + r * 5) % 8]];
        pen.fill(x, x + 1.75, y, y + 2.3, c).fill(x + 0.15, x + 1.6, y + 1.7, y + 2.1, i % 2 ? cream : '#2a2320').disc(x + 0.9, y + 0.9, 0.5, i % 3 ? '#e9c9a8' : cream);
      }
    }
  }, 16);

export function bookshop(): Site {
  const wall = paint('#d9b48a', 'bricks');
  const { b, height, half } = shell({ width: 50, floors: 3, wall, open: 15.2, deep: 7, inside: paint('#e2d2ac') });
  const spines = (name: string, w: number, h: number, rows: number): Drawing => drawing(`books:${name}`, w, h, (pen) => {
    pen.ground('#6d5540');
    const colours = ['#c25a48', '#efe3c4', '#3f6f94', '#d9ae4c', '#5f8a62', '#8a5a7c', '#efe3c4', '#a8703f'];
    for (let r = 0; r < rows; r++) {
      for (let x = 0.2, i = r * 5; x < w - 0.5; i++) {
        const wide = 0.32 + ((i * 7) % 5) * 0.08;
        pen.fill(x, x + wide, (r * h) / rows + 0.25, ((r + 0.72 + ((i * 3) % 4) * 0.06) * h) / rows, colours[(i * 5 + r) % 8]);
        x += wide + 0.04;
      }
    }
  });
  for (const u of [-14, 1]) b.drawn(spines('wall', 14, 12, 5), u, 0.6, -6.7);
  b.block(P.brown, -8, -4.4, 0.6, 9, -6, -1.6).at(-8.05, 0.6, -3.8, () => b.drawn(spines('case', 4.4, 8, 4), 0, 0.2, 0), -Math.PI / 2);
  slidingDoors(b, 14, 13, 13.8, -2.6, P.bronze, 2, paint('#bccac0', 'inner'));
  // racks on wheels, out on the pavement
  for (const u of [-15.6, -2.4]) {
    b.at(u, 0.6, 2.2, () => {
      b.board(magazines(), P.steel, 0, 0.8, -0.6, 1.2);
      castors(b, 12, 0.8, 0);
    }, 0, 0.2);
  }
  b.block(P.crate, 7.4, 13.4, 0.6, 3.4, 1.4, 4.6).at(10.4, 3.45, 3, () => b.drawn(spines('box', 5.6, 2.8, 1), 0, -1.4, 0), 0, Math.PI / 2);
  b.drawn(drawing('price:books', 4.6, 1.8, (pen) => pen.ground('#f7e27a').text('古本 100円', 2.3, 0.9, 0.9, red, { type: 'round', max: 3.9 })), 10.4, 1.1, 4.65);
  awning(b, ['#7d2f34'], -half - 0.2, half + 0.2, 17.2, 5.8, 3, 20);
  b.board(
    fascia('bookshop', 48, 7.6, (pen) => {
      pen.ground('#23406a').fill(0, 48, 0, 0.5, gold).fill(0, 48, 7.1, 7.6, gold);
      pen.round(1.4, 7.2, 1.1, 6.5, 0.5, red).text('本', 4.3, 3.8, 4.4, cream, { type: 'mincho' });
      pen.text(`${TOWN}堂書店`, 24.8, 3.8, 5, cream, { type: 'mincho', apart: 0.08, max: 30 });
      pen.text('雑誌・文庫・コミック', 44, 4.9, 1.05, '#f3d98a', { type: 'round', max: 6.8 }).text('学習参考書・文具', 44, 2.9, 1.05, cream, { type: 'round', max: 6.8 });
    }),
    paint('#182d4c'),
    0,
    17.6,
    0,
    1.4,
  );
  // a sign down the corner that can be seen from the station
  b.flag(flagSign('bookshop', 6, 27, (pen) => {
    pen.ground('#23406a').frame(0.35, 5.65, 0.35, 26.65, 0.25, gold).disc(3, 23.4, 2.3, red).text('本', 3, 23.4, 3, cream, { type: 'mincho' });
    pen.down(`${TOWN}堂書店`, 3, 20.2, 3.7, cream, { type: 'mincho', max: 19 });
  }), paint('#182d4c'), 23.4, 27, 0.9, 1.6);
  for (const i of [0, 1]) {
    const v = GROUND + 5.4 + i * STOREY;
    sash(b, -13, v, 17, 7.8, { frame: P.bronze, inside: i ? 'both' : 'blind', leaves: 4, sill: P.concrete });
    sash(b, 8.4, v, 15, 7.8, { frame: P.bronze, inside: i ? 'one' : 'blind', leaves: 3, sill: P.concrete });
  }
  b.drawn(drawing('glass:bunrindo', 13, 2.4, (pen) => pen.ground(red).text('2F 学習参考書', 6.5, 1.2, 1.7, cream, { type: 'round', max: 12 })), -13, GROUND + 5.8, 0.7);
  airCon(b, 19.4, GROUND + 3.6 + STOREY, 0.3, 6);
  hut(onRoof({ b, height }), wall, -12, 0, 9);
  aerial(b, 13, 0, 8, 10);
  return b;
}

export function florist(): Site {
  const boards = paint('#e4dcc2', 'boards');
  const { b, height, half } = shell({ width: 36, floors: 2, wall: boards, open: 15, deep: 8, inside: paint('#8aa081'), frame: P.white });
  const kinds = [
    ['#c9384a', '#e2788a', '#c9384a'], // roses
    ['#efc33a', '#f5dd7c'], // mimosa
    ['#f2e9dc', '#d98fb0', '#8a6fae', '#f0b04a'],
    ['#f4eee0', '#efb9c4'], // lilies
    ['#5f7fb5', '#9db4d4', '#efe6da'],
  ];
  const [zinc, enamel] = [paint('#a7b0ae'), paint('#5b7f8f')];
  const bucket = (u: number, w: number, kind: number, high = 3.4, base = 0.6, r = 1.7): void => {
    b.rod(kind % 2 ? zinc : enamel, [u, base, w], [u, base + high, w], r * 0.72, { to: r, sides: 8 });
    posy(b, u, base + high, w, r * 1.2, kinds[kind % kinds.length]);
  };
  // steps of shelves full of flowers, rising towards the back
  b.block(P.crate, -15.6, 6, 0.6, 3, -3.6, -0.4).block(P.crate, -15.6, 6, 0.6, 7, -7.4, -3.6);
  for (let i = 0; i < 5; i++) bucket(-13.6 + i * 4.4, 1.9, i, 3.2);
  for (let i = 0; i < 5; i++) posy(b, -13.6 + i * 4.4, 3.5, -2, 2, kinds[(i + 2) % 5]);
  for (let i = 0; i < 4; i++) posy(b, -11.4 + i * 4.4, 7.5, -5.4, 1.9, kinds[(i + 4) % 5]);
  bucket(16, 2.6, 1, 4.2, 0.6, 2);
  bucket(12.4, 3.6, 3, 2.8, 0.6, 1.6);
  slidingDoors(b, 11.6, 9, 13.6, -6, P.white, 1, paint('#b5cbbf', 'inner'));
  awning(b, ['#d9788c', cream], -half - 0.4, half + 0.4, 18, 6.8, 3.8);
  b.board(
    fascia('mimosa', 33, 6.8, (pen) => {
      pen.ground('#3f7a52').frame(0.4, 32.6, 0.4, 6.4, 0.22, '#f3e3a8');
      pen.text('花', 6, 3.5, 4.8, '#f6cf52', { type: 'brush' }).text('ミモザ', 18, 3.5, 4.4, cream, { type: 'round', apart: 0.1 });
      for (const [x, y, r] of [[28.2, 4.6, 0.8], [29.6, 3.6, 0.7], [27.6, 3, 0.65], [29.4, 5.2, 0.55], [28.6, 2.1, 0.6], [30.6, 2.7, 0.5]]) pen.disc(x, y, r, '#f2c53d').disc(x - r * 0.25, y + r * 0.25, r * 0.4, '#f9e596');
      pen.line([[26.4, 1.2], [28.4, 3.2], [30.8, 5.4]], 0.16, '#b9cf8a');
    }),
    paint('#2f5c3e'),
    0,
    18.2,
    0,
    1.1,
  );
  const shutter = paint('#6f9a92', 'boards');
  for (const u of [-9, 9]) {
    sash(b, u, GROUND + 5.6, 6.4, 7.8, { frame: P.white, inside: 'both' });
    for (const s of [-1, 1]) b.block(shutter, u + s * 5 - 1.4, u + s * 5 + 1.4, GROUND + 5.2, GROUND + 13.8, 0.1, 0.6);
    b.block(P.brown, u - 4, u + 4, GROUND + 3.2, GROUND + 4.8, 0, 1.6);
    for (const k of [-2.7, 0, 2.7]) posy(b, u + k, GROUND + 4.6, 0.8, 1.5, kinds[2]);
  }
  easel(b, drawing('menu:mimosa', 4.2, 6, (pen) => {
    pen.ground('#34423b').text('本日の花束', 2.1, 5.1, 0.74, '#f0c85a', { type: 'round', max: 3.5 }).text('¥1,000', 2.1, 3.7, 1.1, cream, { type: 'roman', max: 3.6 });
    pen.disc(1.5, 1.9, 0.5, '#d9788c').disc(2.6, 2.1, 0.5, '#f2c53d').disc(2.1, 1.3, 0.45, cream);
  }, 22), 6, 5, P.white);
  // roses climb up the corner
  ivy(b, [[-16.4, 26.6, 1.9], [-16.8, 29.6, 1.7], [-16, 32.4, 1.7], [-16.6, 35.4, 1.5], [-14.2, 36.6, 1.4]]);
  b.facing(0).block(P.steel, 4, 10, height + 0.4, height + 4.4, 6, 10);
  return b;
}

export function bathHouse(): Site {
  const [plaster, tiles] = [paint('#e9dfc6'), paint('#566168', 'pantiles')];
  const eave = 25;
  // tall walls, for the steam: timber below and plaster above
  const { b, half } = shell({ width: 50, floors: 1, tall: eave, wall: plaster, open: 15, deep: 4, inside: paint('#b98a55', 'boards'), frame: P.timber, flat: false });
  b.rect(paint('#8f6a48', 'boards'), -half, -13, 0.6, 9, 0.12).rect(paint('#8f6a48', 'boards'), 13, half, 0.6, 9, 0.12);
  for (const u of [-half + 0.6, -13, 13, half - 0.6]) b.block(P.brown, u - 0.6, u + 0.6, 0.6, eave, 0, 0.5);
  b.rect(P.brown, -half, half, 9, 9.8, 0.3).rect(P.brown, -half, half, 17.4, 18.2, 0.3);
  for (const s of [-1, 1]) {
    sash(b, s * 19, 10.8, 9, 5.6, { frame: P.brown, glass: P.curtain });
    guard(b, P.brown, s * 19 - 4.5, s * 19 + 4.5, 10.8, 16.4, 0.7, 8, 0.3);
  }
  // the porch, with its bow-shaped gable
  const Y = 18.4;
  const bow = (x: number): number => 6.4 * Math.exp(-((x / 6.2) ** 2)) + 0.5 * (Math.abs(x) / 15) ** 3;
  const xs = Array.from({ length: 19 }, (_, i) => -15 + (i * 30) / 18);
  xs.slice(1).forEach((x, i) => {
    const [a, c] = [xs[i], x];
    b.facet(tiles, [[a, Y + bow(a), 7], [c, Y + bow(c), 7], [c, Y + bow(c), -2], [a, Y + bow(a), -2]], true);
    b.facet(P.brown, [[a, Y + bow(a) - 1.6, 7], [c, Y + bow(c) - 1.6, 7], [c, Y + bow(c), 7], [a, Y + bow(a), 7]], true);
    b.facet(P.brown, [[c, Y + bow(c) - 1.6, 7], [a, Y + bow(a) - 1.6, 7], [a, Y + bow(a) - 1.6, -2], [c, Y + bow(c) - 1.6, -2]], true);
    if (Math.abs((a + c) / 2) < 10) b.facet(plaster, [[a, 17, 6], [c, 17, 6], [c, Y + bow(c) - 1.5, 6], [a, Y + bow(a) - 1.5, 6]], false);
  });
  b.rod(tiles, [0, Y + bow(0) + 0.3, -2], [0, Y + bow(0) + 0.3, 7.4], 0.9, { sides: 6 }).block(tiles, -1.3, 1.3, Y + bow(0) - 0.4, Y + bow(0) + 2.2, 7, 7.8);
  for (const u of [-11, 11]) b.block(P.timber, u - 0.7, u + 0.7, 0.6, 18.4, 5, 6.4).block(P.concrete, u - 1.1, u + 1.1, 0.6, 1.6, 4.6, 6.8);
  b.block(P.timber, -12.4, 12.4, 15.6, 17.4, 5.2, 6.2);
  b.drawn(drawing('carving:crane', 11, 3.4, (pen) => {
    pen.ground('#c79a5b').disc(5.5, 1.6, 1.5, '#8a5f35', 0.5).poly([[4.2, 1.6], [1, 3], [4.8, 2.4]], '#8a5f35').poly([[6.8, 1.6], [10, 3], [6.2, 2.4]], '#8a5f35').line([[5.5, 1.8], [6.4, 2.7], [7.1, 2.6]], 0.3, '#8a5f35');
  }), 0, 17.7, 6.1);
  noren(b, cloth('matsunoyu', 21, 7, 6, '#24477c', (pen) => {
    pen.text('ゆ', 10.5, 3.6, 6, cream, { type: 'brush' }).text('男', 3, 3.7, 2.6, cream, { type: 'brush' }).text('女', 18, 3.7, 2.6, cream, { type: 'brush' });
  }), 0, 15.6, 5.6);
  slidingDoors(b, 0, 20, 13.8, -3, P.timber, 4, paint('#d9cba0', 'inner'));
  b.block(P.concrete, -11.4, 11.4, 0.6, 1.4, 0, 4.4, false);
  // boards with the name and the hours
  b.board(drawing('board:matsunoyu', 4.6, 12, (pen) => {
    pen.ground('#5a3d29').frame(0.3, 4.3, 0.3, 11.7, 0.2, '#caa25c').down('松の湯', 2.3, 11, 3.2, '#f1d999', { type: 'clerk', max: 10 });
  }), P.brown, -17.4, 3.4, 0.6, 0.7);
  b.board(drawing('board:hours', 6, 6.4, (pen) => {
    pen.ground('#f3e9cf').text('営業時間', 3, 5.3, 1, navy, { max: 5 }).text('午後3時〜11時', 3, 3.7, 0.85, brown, { type: 'round', max: 5 }).text('月曜定休', 3, 2.3, 0.95, red, { type: 'round', max: 5 }).text('大人 450円', 3, 1, 0.8, brown, { type: 'round', max: 5 });
  }), P.timber, 17.4, 2.2, 0.3, 0.5);
  for (const [u, r] of [[-21.8, 2.1], [21.8, 2]]) bush(b, u, 0.4, 3.4, r);
  // the main roof, and behind it the chimney with the name on it
  hippedGable(b.facing(0), tiles, { width: 50, depth: DEPTH, eave, rise: 13, over: 3, z: MIDDLE, wall: plaster, verge: P.brown }, 24);
  const flue = drawing('flue:matsunoyu', 11.5, 26, (pen) => {
    pen.ground('#c9c1b0');
    for (const x of [2.9, 8.65]) pen.down('松の湯', x, 24.6, 4.8, '#2f2a26', { type: 'clerk', max: 23 });
    for (const y of [0.2, 25.4]) pen.fill(0, 11.5, y, y + 0.35, '#8d8678');
  }, 9);
  b.rod(P.concrete, [15.6, 0.6, 16], [15.6, 54, 16], 2.5, { to: 2, sides: 12, casts: true }).rod(P.concrete, [15.6, 54, 16], [15.6, 80, 16], 2, { to: 1.7, sides: 12, on: flue, open: true, casts: true });
  b.rod(P.steel, [15.6, 80, 16], [15.6, 81.2, 16], 1.95, { sides: 12 });
  for (const v of [40, 53.6, 66]) b.rod(P.iron, [15.6, v, 16], [15.6, v + 0.5, 16], 2.5, { sides: 12 });
  // logs to heat the water with
  b.facing(0, 0, 0, MIDDLE + DEPTH / 2);
  for (const [i, row] of [[0, 0], [1, 0], [2, 0], [3, 0], [0.5, 1], [1.5, 1], [2.5, 1]]) b.rod(P.timber, [-19 + i * 2, 1.6 + row * 1.7, 1.9], [-19 + i * 2, 1.6 + row * 1.7, 3.8], 0.95, { sides: 7 });
  return b;
}

export function bicycleShop(): Site {
  const wall = paint('#cfcdb6', 'ribs');
  const { b, height } = shell({ width: 46, floors: 2, wall, open: 15.4, deep: 9, inside: paint('#b9a98a') });
  // the shutter is half way up on one side, and inside hang wheels and frames
  b.block(paint('#a9b0ad', 'boards'), 6, 21.4, 7.4, 15.4, -1.4, -0.9, false).rect(P.steel, 5.4, 6, 0.6, 15.4, -0.8);
  b.at(0, 0, -8.7, () => {
    for (const [u, v, r] of [[-17, 11, 2.4], [-11.6, 11, 2.4], [-6.2, 11, 2.4]]) b.disc(P.dark, u, v, r, 0, 14).disc(paint('#b9a98a'), u, v, r - 0.5, 0.1, 14).disc(P.steel, u, v, 0.4, 0.2, 8);
    b.drawn(packets('parts', 14, 5, 2, ['#c5372a', '#2a2a2a', '#d9b23a', '#5b86ad']), -11, 1.4, 0.1);
  });
  awning(b, ['#e0752a', cream], -23, 5, 17.4, 5, 2.8);
  b.board(
    fascia('nakatani', 44, 7.4, (pen) => {
      pen.ground('#e27b27').poly([[0, 0], [15, 0], [18.4, 7.4], [0, 7.4]], '#24477c');
      pen.text('サイクル', 8.2, 3.7, 3.2, '#f6dc7c', { type: 'round', max: 14.4 }).text('ナカタニ', 27.4, 4.5, 4.4, cream, { type: 'heavy', edge: ['#24477c', 0.07], max: 17.2 });
      pen.text('販売・修理・パンク直し', 27.4, 1.15, 1.15, '#fff0c8', { type: 'round', max: 16 });
      for (const x of [38.4, 42]) pen.ring(x, 2.6, 1.25, 0.28, cream);
      pen.line([[38.4, 2.6], [39.4, 4.6], [41.2, 4.6], [42, 2.6]], 0.26, cream).line([[39.4, 4.6], [40, 2.6], [41.2, 4.6], [41, 5.4], [41.8, 5.5]], 0.26, cream).line([[39, 5.2], [39.9, 5.2]], 0.35, cream);
    }),
    paint('#a95817'),
    0,
    17.6,
    0,
    1.3,
  );
  // bicycles for sale, parked side by side with their wheels to the street
  const colours = ['#c5372a', '#2f6fa8', '#efe6d2', '#2c7440', '#d9a32c', '#6a4a7c'];
  colours.forEach((c, i) => bicycle(b, -19.4 + i * 4.3, 2.4, c, 1.12));
  b.drawn(drawing('tag:nakatani', 5, 2, (pen) => pen.ground('#f7e27a').text('中古 6,800円〜', 2.5, 1, 0.95, red, { type: 'round', max: 4.2 })), 14, 8, -0.75);
  b.rod(paint('#c5372a'), [10.4, 0.6, 1.8], [10.4, 5.4, 1.8], 0.45, { sides: 7 }).block(P.dark, 9.2, 11.6, 5.4, 5.9, 1.5, 2.1); // the pump
  for (let i = 0; i < 4; i++) b.rod(P.dark, [18.4, 0.6 + i * 0.9, 2.6], [18.4, 1.4 + i * 0.9, 2.6], 2.2, { sides: 14 });
  for (const u of [-13, 7]) {
    sash(b, u, GROUND + 5.4, 11, 7.6, { inside: u < 0 ? 'both' : 'one', sill: P.steel });
  }
  balcony(b, P.concrete, P.white, -20.4, -5.6, GROUND + 4.4, 2.8, 4.6, P.steel);
  bedding(b, -13, GROUND + 9, 2.8, '#c98f86', 5.4);
  washing(b, 0, 13, GROUND + 14.8, 1.6, 2);
  airCon(b, 17.4, GROUND + 3.6, 0.3, 7);
  banner(b, 25.4, 4.6, '#24477c', '#f6dc7c', '電動自転車');
  powerPole(b, -26.8, 5, { high: 60, transformer: false, wire: [-22.6, 37.4, 0.2] });
  aerial(onRoof({ b, height }), 12, 0, 9);
  return b;
}
