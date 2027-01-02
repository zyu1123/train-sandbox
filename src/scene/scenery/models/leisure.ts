import { type Paint, paint } from '../../drawing/ink';
import { here } from '../kit/country';
import { P, bush, posy, sapling } from '../kit/parts';
import { FOLK, dog, figure, folk } from '../kit/people';
import { drawing } from '../kit/sheet';
import { INKS } from '../kit/shell';
import { type Kinds, Site, type Spot } from '../kit/site';
import { ROMAN } from '../kit/station';
import { TOWN } from '../kit/town';

/** Where people go when they have time: the park, the fountain, the camp, and the goblin on the square. */

const LAWN = paint('#a9aa6c', 'lawn');
const SAND = paint('#d8c79c', 'ground');
const PAVING = paint('#c0b5a0', 'setts');
const STONE = paint('#c3b8a2');
const WATER = paint('#93b0b2', 'water');
const SPRAY = paint('#e6ece4', 'bare');
const WOOD = paint('#8a6340');
const { red, cream } = INKS;

/** A bench to sit on, looking to the front. */
function bench(b: Site, u: number, w: number, turn = 0, v = 0.6): void {
  b.at(u, v, w, () => {
    for (const s of [-4.4, 4.4]) b.block(P.iron, s - 0.35, s + 0.35, 0, 2.7, -1.4, 1.4, false).block(P.iron, s - 0.3, s + 0.3, 2.7, 6, -1.7, -1.2, false);
    for (const z of [-0.9, 0.1, 1.1]) b.block(WOOD, -5.6, 5.6, 2.7, 3.2, z - 0.4, z + 0.4, false);
    for (const y of [4.2, 5.4]) b.block(WOOD, -5.6, 5.6, y, y + 0.8, -1.3, -0.9, false);
  }, turn);
}

/** A slide, swings, sand, a globe of bars to climb in, and shade for those who only watch. */
function park(): Site {
  const b = new Site();
  const [X, Z] = [55, 40];
  b.facing(0).block(LAWN, -X, X, 0, 0.6, -Z, Z, false).block(SAND, -38, 38, 0.6, 0.8, -24, 24, false).block(SAND, -6, 6, 0.6, 0.8, -Z, -24, false);
  b.facing(Math.PI);
  // a hedge all round, and posts at the gate that keep cars out
  for (const s of [-1, 1]) {
    b.block(P.hedge, Math.min(s * 9, s * 54), Math.max(s * 9, s * 54), 0.6, 4.4, 36.8, 39.2).block(P.hedge, s * 53 - 1.2, s * 53 + 1.2, 0.6, 4.4, -39, 36.8);
    b.block(STONE, s * 7.4 - 1.2, s * 7.4 + 1.2, 0.6, 6, 36.8, 39.2);
  }
  b.block(P.hedge, -51.8, 51.8, 0.6, 4.4, -39.2, -36.8);
  b.board(drawing('park:name', 2, 4.6, (pen) => pen.ground('#6d5138').down(here(`${TOWN}公園`, '人民公园', 'PARK'), 1, 4.4, 1.05, cream, { type: 'clerk', max: 4.1 })), STONE, -7.4, 1, 39.2, 0.1);
  for (const u of [-2.4, 2.4]) b.rod(P.steel, [u, 0.6, 38], [u, 4.2, 38], 0.5, { sides: 8 }).ball(P.steel, u, 4.2, 38, 0.6);
  // the slide
  const [yellow, blue, crimson] = [paint('#dba63d'), paint('#5a8296'), paint('#c1503c')];
  b.at(-20, 0.8, 4, () => {
    for (const s of [-1, 1]) {
      b.rod(blue, [s * 2, 0, -8.6], [s * 2, 16, -4], 0.45, { sides: 6, casts: true }).rod(blue, [s * 2, 11, -4], [s * 2, 15.4, 0], 0.4, { sides: 6 }).rod(blue, [s * 2, 0, 0], [s * 2, 15.4, 0], 0.45, { sides: 6, casts: true }).rod(blue, [s * 2, 15.4, -4], [s * 2, 15.4, 0], 0.4, { sides: 6 });
      b.prism(yellow, [[s * 2.2 - 0.25, 0], [s * 2.2 + 0.25, 0], [s * 2.2 + 0.25, 1], [s * 2.2 - 0.25, 1]], 15, 18, false);
      b.rod(yellow, [s * 2.2, 12, 0], [s * 2.2, 2, 14.6], 0.5, { sides: 5 });
    }
    for (let i = 1; i <= 7; i++) b.rod(blue, [-2, i * 1.5, -8.6 + i * 0.43], [2, i * 1.5, -8.6 + i * 0.43], 0.3, { sides: 5 });
    b.block(blue, -2.3, 2.3, 10.6, 11.2, -5.2, 0.4, false);
    b.facet(yellow, [[-2.2, 1.2, 15], [2.2, 1.2, 15], [2.2, 11.2, 0.2], [-2.2, 11.2, 0.2]]).facet(yellow, [[2.2, 1, 15], [-2.2, 1, 15], [-2.2, 11, 0.2], [2.2, 11, 0.2]]).block(yellow, -2.2, 2.2, 0.4, 1.1, 15, 18, false);
  }, 0.5);
  figure(b, -13.8, 18.4, FOLK.boy, 0.4, 0.8);
  // the swings
  b.at(22, 0.8, -12, () => {
    for (const s of [-1, 1]) for (const z of [-4.6, 4.6]) b.rod(crimson, [s * 11, 0, z], [s * 9.4, 17, 0], 0.5, { sides: 6, casts: true });
    b.rod(crimson, [-10, 17, 0], [10, 17, 0], 0.55, { sides: 7, casts: true });
    for (const [u, to] of [[-5, 4.4], [5, -1]] as const) {
      for (const k of [-1.5, 1.5]) b.rod(P.iron, [u + k, 17, 0], [u + k, 4.4 + Math.abs(to) * 0.2, to], 0.14, { sides: 4 });
      b.block(WOOD, u - 1.9, u + 1.9, 4 + Math.abs(to) * 0.2, 4.6 + Math.abs(to) * 0.2, to - 0.9, to + 0.9, false);
    }
  }, 0.1);
  figure(b, 17.2, -8, { ...FOLK.girl, holds: undefined, sits: true }, 0.1, 6.4);
  figure(b, 17, -20, FOLK.father, 0.1, 0.8);
  // sand in a frame, with a bucket and a castle
  b.block(STONE, 12, 32, 0.8, 2, 8, 22, false).block(paint('#e6d8b0', 'ground'), 13, 31, 2, 2.2, 9, 21, false);
  b.rod(crimson, [18, 2.2, 12], [18, 4, 12], 0.8, { to: 1.1, sides: 9 }).rod(paint('#d5c293', 'ground'), [25, 2.2, 16], [25, 4.6, 16], 2.2, { to: 1.3, sides: 9 });
  for (const [u, w] of [[23.4, 14.6], [26.8, 17.4]]) b.rod(paint('#d5c293', 'ground'), [u, 2.2, w], [u, 5.4, w], 0.9, { to: 0.7, sides: 8 }).rod(paint('#d5c293', 'ground'), [u, 5.4, w], [u, 6.6, w], 1, { to: 0.1, sides: 8 });
  figure(b, 29.4, 12, { ...folk('child'), holds: undefined }, -1, 2.2);
  // a globe of bars that turns
  b.at(-24, 0.8, -14, () => {
    const R = 8;
    const at = (a: number, e: number): Spot => [R * Math.cos(e) * Math.cos(a), R + 0.8 + R * Math.sin(e), R * Math.cos(e) * Math.sin(a)];
    const coats = [crimson, yellow, blue, paint('#7f9a5a')];
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      for (let k = -4; k < 4; k++) b.rod(coats[i % 4], at(a, (k * Math.PI) / 8), at(a, ((k + 1) * Math.PI) / 8), 0.32, { sides: 5 });
      for (const e of [-0.7, 0, 0.7]) b.rod(coats[(i + 1) % 4], at(a, e), at(a + Math.PI / 4, e), 0.28, { sides: 5 });
    }
    b.rod(P.steel, [0, 0, 0], [0, 2 * R + 1, 0], 0.5, { sides: 7, casts: true });
  });
  // a horse and a snail on springs
  for (const [u, w, coat] of [[-2, 2, yellow], [4.6, -2, blue]] as const) {
    b.at(u, 0.8, w, () => {
      for (let i = 0; i < 5; i++) b.rod(P.iron, [0, i * 0.7, 0], [0, i * 0.7 + 0.4, 0], 0.9, { sides: 9 });
      b.rod(P.dark, [0, 0, 0], [0, 3.2, 0], 0.4, { sides: 5 });
      b.prism(coat, [[-2.4, 3], [1.8, 3], [2.6, 5], [3.4, 7.6], [1.8, 8], [0.8, 5.6], [-1.6, 5.6], [-2.8, 6.6]], -0.7, 0.7);
      b.rod(P.dark, [1.6, 6.6, -1.5], [1.6, 6.6, 1.5], 0.25, { sides: 5 });
    }, 0.5);
  }
  // benches in the shade, a clock, a tap
  bench(b, -46, 8, Math.PI / 2);
  bench(b, 46, -6, -Math.PI / 2);
  bench(b, 4, -31);
  figure(b, 1.4, -30.8, { ...FOLK.grandmother, holds: undefined, sits: true }, 0, 3.8);
  figure(b, 6.6, -30.8, { ...FOLK.grandfather, holds: undefined, sits: true }, 0, 3.8);
  b.rod(P.white, [-9.4, 0.8, 22], [-9.4, 27, 22], 0.6, { sides: 8, casts: true });
  b.rod(P.white, [-9.4, 29.6, 20.9], [-9.4, 29.6, 23.1], 3.4, { sides: 18 });
  const clock = drawing('park:clock', 6, 6, (pen) => {
    pen.ground('#f3eddb');
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      pen.line([[3 + Math.sin(a) * 2.2, 3 + Math.cos(a) * 2.2], [3 + Math.sin(a) * 2.6, 3 + Math.cos(a) * 2.6]], 0.3, '#3b332d');
    }
    pen.line([[3, 3], [4.2, 3.9]], 0.42, '#3b332d').line([[3, 3], [2.2, 5]], 0.3, '#3b332d');
  });
  for (const turn of [0, Math.PI]) b.at(-9.4, 29.6, 22, () => b.roundel(clock, 0, 0, 3, 1.15, 18, true), turn);
  b.block(STONE, 34, 36.4, 0.8, 6, 23, 25.4, false).rod(P.steel, [35.2, 6, 24.2], [35.2, 7.2, 24.2], 0.3, { sides: 6 });
  for (const [u, w, high, r, coat] of [[-43.6, -27, 27, 10, undefined], [42.6, -28, 24, 9, undefined], [44, 24, 22, 8.4, '#dfb0ac'], [-46, 26, 21, 8, '#dfb0ac'], [-17, -32, 19, 6, undefined], [24, -32, 21, 7, undefined]] as const) sapling(b, u, 0.6, w, high, r, coat ? paint(coat, 'leaves', 0.7) : P.leaves);
  dog(b, 9, 28, '#b98a57', 0.8, 0.6);
  figure(b, 5, 30, FOLK.traveller, 0.7, 0.6);
  return b;
}

/** Water thrown up from a bowl on a bowl, in a round basin on a paved square. */
function fountain(): Site {
  const b = new Site();
  b.facing(0).block(PAVING, -22, 22, 0, 0.6, -22, 22, false);
  const ring = (r: number, high: number, wide: number, v = 0.6): void => {
    const n = 20;
    for (let i = 0; i < n; i++) {
      b.at(0, v, 0, () => b.block(STONE, -Math.tan(Math.PI / n) * r - 0.05, Math.tan(Math.PI / n) * r + 0.05, 0, high, r - wide, r, false), (i / n) * Math.PI * 2);
    }
  };
  ring(17, 3.4, 1.8);
  b.rod(WATER, [0, 0.6, 0], [0, 2.8, 0], 15.6, { sides: 24 });
  for (const [r, n] of [[6, 14], [11.5, 22]] as const) for (let i = 0; i < n; i++) {
    const [a, c] = [(i / n) * Math.PI * 2, ((i + 0.55) / n) * Math.PI * 2];
    if (i % 3) b.rod(SPRAY, [r * Math.cos(a), 2.85, r * Math.sin(a)], [r * Math.cos(c), 2.85, r * Math.sin(c)], 0.12, { sides: 4 });
  }
  b.rod(STONE, [0, 0.6, 0], [0, 7, 0], 2.4, { to: 1.4, sides: 12, casts: true }).rod(STONE, [0, 7, 0], [0, 8.8, 0], 1.6, { to: 7, sides: 16, casts: true }).rod(WATER, [0, 8.6, 0], [0, 8.9, 0], 6.3, { sides: 16 });
  b.rod(STONE, [0, 8.8, 0], [0, 12, 0], 1.1, { to: 0.8, sides: 10 }).rod(STONE, [0, 12, 0], [0, 13.2, 0], 0.9, { to: 3.4, sides: 14 }).rod(WATER, [0, 13.1, 0], [0, 13.4, 0], 2.9, { sides: 14 });
  // the water: up in the middle, over the rims in arcs, and in from the sides
  b.rod(SPRAY, [0, 13.2, 0], [0, 17.4, 0], 0.5, { to: 0.2, sides: 6 });
  const arc = (a: number, r0: number, v0: number, r1: number, v1: number, up: number, thick: number): void => {
    const at = (t: number): Spot => [(r0 + (r1 - r0) * t) * Math.cos(a), v0 + (v1 - v0) * t + up * 4 * t * (1 - t), (r0 + (r1 - r0) * t) * Math.sin(a)];
    for (let i = 0; i < 5; i++) b.rod(SPRAY, at(i / 5), at((i + 1) / 5), thick, { sides: 5 });
  };
  b.dear(3, () => {
    for (let i = 0; i < 8; i++) arc((i / 8) * Math.PI * 2, 0.3, 17, 2.6, 13.4, 0.8, 0.18);
    for (let i = 0; i < 12; i++) arc((i / 12) * Math.PI * 2 + 0.2, 6.9, 8.8, 10.4, 2.8, 1, 0.26);
    for (let i = 0; i < 12; i++) arc((i / 12) * Math.PI * 2, 15.3, 3.5, 7.6, 2.8, 5, 0.22);
  });
  // flowers in the four corners
  for (const [x, z] of [[-17.4, -17.4], [17.4, -17.4], [-17.4, 17.4], [17.4, 17.4]]) {
    b.rod(STONE, [x, 0.6, z], [x, 2.6, z], 2.6, { to: 3.4, sides: 10 });
    for (const turn of [0, Math.PI]) b.at(x, 3.2, z, () => posy(b, 0, 0, 0, 2.6, ['#d9705a', '#e6c04e', '#efe6d2']), Math.atan2(x, z) + turn);
  }
  return b;
}

/** The first stationmaster in bronze, with a railwayman's cap, lamp and flag, on a foot of granite: a goblin in Japan, and in China an old man with a moustache. */
function statue(): Site {
  const b = new Site();
  const goblin = here(true, false, true);
  const [bronze, dark, granite] = [paint('#7f9484'), paint('#65796c'), paint('#a59d92')];
  b.facing(0).block(PAVING, -7.6, 7.6, 0, 0.8, -7.6, 7.6, false).block(granite, -6, 6, 0.8, 2.6, -6, 6).block(granite, -4.4, 4.4, 2.6, 13, -4.4, 4.4).block(granite, -5, 5, 13, 14.2, -5, 5, false);
  b.facing(Math.PI);
  b.board(drawing('statue:goblin', 6.6, 4.2, (pen) => pen.ground('#5d6a5a').frame(0.15, 6.45, 0.15, 4.05, 0.16, '#d9c98f').text(here('ゴブリン', '老站长', ROMAN), 3.3, 2.7, 1.35, '#ecdfae', { type: 'heavy', max: 5.8 }).text(here('GOBLIN', 'STATIONMASTER', 'STATIONMASTER'), 3.3, 1.15, 0.95, '#ecdfae', { type: 'latin', max: 5.8 })), P.bronze, 0, 6, 4.4, 0.3);
  b.at(0, 14.2, 0, () => {
    for (const s of [-1, 1]) {
      b.ball(dark, s * 1.7, 0.9, 0.7, 1.3, 0.9, 2, { round: 9, rows: 5 }).rod(bronze, [s * 1.5, 1, 0], [s * 1.2, 5.4, 0], 1, { to: 1.3, sides: 8, casts: true });
      // big ears, one a little lower than the other
      if (goblin) b.prism(bronze, [[s * 2.4, 13.4], [s * 7.2, 15.6 - (s > 0 ? 0.6 : 0)], [s * 2.6, 15.8]].sort((p, q) => (s > 0 ? 0 : q[0] - p[0])) as [number, number][], -0.6, 0.4, false);
    }
    b.ball(bronze, 0, 7.6, 0, 3, 3.6, 2.4, { round: 12, rows: 8, casts: true });
    for (const v of [6, 7.6, 9.2]) b.ball(dark, 0, v, 2.3, 0.34);
    b.ball(bronze, 0, 14, 0.4, 3.3, 3, 3, { round: 13, rows: 9, casts: true });
    for (const s of [-1, 1]) b.ball(dark, s * 1.25, 14.9, 3, 0.6, 0.6, 0.4);
    if (goblin) {
      // a long nose with a grin under it
      b.rod(bronze, [0, 14, 3], [0, 13.2, 6], 0.8, { to: 0.4, sides: 7 });
      for (let i = 0; i < 4; i++) b.rod(dark, [-1.6 + i * 0.8, 12.3 + Math.abs(i - 2) * 0.24, 3.05], [-0.8 + i * 0.8, 12.3 + Math.abs(i - 1) * 0.24, 3.05], 0.2, { sides: 4 });
    } else {
      b.rod(bronze, [0, 14.4, 3], [0, 13.6, 4], 0.6, { to: 0.5, sides: 7 });
      for (const s of [-1, 1]) b.ball(bronze, s * 3.3, 14.1, 0.2, 0.5, 1, 0.7).rod(dark, [0, 13, 3.6], [s * 1.9, 12.4, 2.9], 0.5, { to: 0.2, sides: 6 });
    }
    b.rod(dark, [0, 16.4, 0.2], [0, 18.6, 0], 3.1, { to: 3.5, sides: 14, casts: true }).rod(dark, [0, 18.6, 0], [0, 19.1, 0], 3.5, { to: 3.2, sides: 14 }).ball(dark, 0, 16.6, 2.8, 2.7, 0.4, 1.7, { round: 10, rows: 4 }).ball(paint('#d3a53c'), 0, 17.6, 3.1, 0.7, 0.7, 0.4);
    // a lamp in the left hand, a rolled flag in the right one
    b.rod(bronze, [2.6, 9.6, 0], [5, 7, 1.4], 0.9, { to: 0.7, sides: 7 }).ball(bronze, 5.1, 6.8, 1.5, 0.9).rod(dark, [5.1, 6.2, 1.5], [5.1, 5.2, 1.5], 0.3, { sides: 5 }).rod(dark, [5.1, 2, 1.5], [5.1, 5.2, 1.5], 1.2, { sides: 8, casts: true }).ball(paint('#d3a53c'), 5.1, 3.6, 2.5, 0.8);
    b.rod(bronze, [-2.6, 9.6, 0], [-5, 12.6, 0.8], 0.9, { to: 0.7, sides: 7 }).ball(bronze, -5.1, 13, 0.8, 0.9).rod(dark, [-5.1, 10.8, 0.8], [-5.3, 19.4, 0.8], 0.28, { sides: 5 }).rod(bronze, [-5.2, 14.4, 0.8], [-5.3, 19.2, 0.8], 0.7, { to: 0.5, sides: 6 });
  });
  return b;
}

/** Two tents, a fire, a pot on it, and somebody who has caught nothing yet. */
function camp(): Site {
  const b = new Site();
  const [X, Z] = [45, 32];
  b.facing(0).block(LAWN, -X, X, 0, 0.5, -Z, Z, false);
  b.facing(Math.PI);
  // a ridge tent, its front tied open
  const tent = (coat: Paint, inside: Paint, long: number, half: number, high: number): void => {
    const [f, r] = [long / 2, -long / 2];
    b.facet(coat, [[half, 0, f], [half, 0, r], [0, high, r], [0, high, f]]).facet(coat, [[-half, 0, r], [-half, 0, f], [0, high, f], [0, high, r]]);
    b.facet(inside, [[0, high, f], [0, high, r], [half, 0, r], [half, 0, f]], false).facet(inside, [[0, high, r], [0, high, f], [-half, 0, f], [-half, 0, r]], false);
    b.facet(coat, [[half, 0, r], [-half, 0, r], [0, high, r]]);
    for (const s of [-1, 1]) {
      const flap: Spot[] = [[s * half, 0, f], [s * half * 0.45, 0, f + 1.6], [0, high, f]];
      b.facet(coat, s > 0 ? [flap[1], flap[0], flap[2]] : flap, false).facet(coat, s > 0 ? flap : [flap[1], flap[0], flap[2]], false);
      b.rod(P.box, [s * half, high * 0.4, f], [s * (half + 4), 0, f + 2], 0.12, { sides: 3 }).rod(P.box, [s * half, high * 0.4, r], [s * (half + 4), 0, r - 2], 0.12, { sides: 3 });
    }
    b.rod(WOOD, [0, 0, f], [0, high + 1, f], 0.35, { sides: 5 }).rod(P.box, [0, high + 0.6, f], [0, 0, f + 7], 0.12, { sides: 3 });
  };
  b.at(-20, 0.5, -8, () => tent(paint('#d79a45'), paint('#a8702e', 'bare'), 22, 9.4, 13), 0.35);
  b.at(-20, 0.55, 2, () => b.block(paint('#7b8a96'), -5, 5, 0, 0.5, 0, 6, false), 0.35);
  // a round tent on bent poles
  b.at(17, 0.5, -14, () => {
    const [coat, trim] = [paint('#6f97a0'), paint('#e3d6b4')];
    const n = 6;
    const [R, high] = [11, 13.6];
    const at = (i: number, t: number): Spot => {
      const a = ((i + 0.5) / n) * Math.PI * 2;
      const r = R * Math.cos((t * Math.PI) / 2) ** 0.7;
      return [r * Math.sin(a), high * Math.sin((t * Math.PI) / 2), r * Math.cos(a)];
    };
    for (let i = 0; i < n; i++) {
      for (let k = 0; k < 5; k++) {
        const [t0, t1] = [k / 5, (k + 1) / 5];
        const coated = i === n - 1 && k < 4 ? paint('#4b5a5c', 'bare') : i % 2 ? coat : trim;
        b.facet(coated, k === 4 ? [at(i, t0), at(i + 1, t0), at(i, 1)] : [at(i, t0), at(i + 1, t0), at(i + 1, t1), at(i, t1)]);
        b.rod(P.iron, at(i, t0), at(i, Math.min(t1, 0.999)), 0.2, { sides: 4 });
      }
    }
  });
  // the fire with a kettle over it, logs to sit on
  b.at(2, 0.5, 10, () => {
    for (let i = 0; i < 9; i++) b.ball(STONE, 4 * Math.cos((i / 9) * Math.PI * 2), 0.5, 4 * Math.sin((i / 9) * Math.PI * 2), 1, 0.8, 1, { round: 6, rows: 4 });
    b.rod(paint('#6f675b', 'ground'), [0, 0, 0], [0, 0.3, 0], 3.4, { sides: 10 });
    for (let i = 0; i < 5; i++) b.rod(paint('#5f4632'), [2.6 * Math.cos(i * 1.26), 0.4, 2.6 * Math.sin(i * 1.26)], [-0.4 * Math.cos(i * 1.26), 2.6, -0.4 * Math.sin(i * 1.26)], 0.5, { sides: 5 });
    for (const [r, high, colour] of [[1.7, 5, '#d9703a'], [1.05, 3.8, '#ecb84a']] as const) for (let i = 0; i < 4; i++) b.rod(paint(colour, 'bare'), [r * 0.55 * Math.cos(i * 1.6), 1, r * 0.55 * Math.sin(i * 1.6)], [r * 0.3 * Math.cos(i * 1.6 + 0.8), high - (i % 2), r * 0.3 * Math.sin(i * 1.6 + 0.8)], r * 0.5, { to: 0.05, sides: 6 });
    for (let i = 0; i < 3; i++) b.rod(P.iron, [5 * Math.cos(i * 2.1 + 0.4), 0, 5 * Math.sin(i * 2.1 + 0.4)], [0, 13, 0], 0.3, { sides: 5 });
    b.rod(P.iron, [0, 13, 0], [0, 8.6, 0], 0.12, { sides: 4 }).ball(P.dark, 0, 7.4, 0, 1.6, 1.3, 1.6).rod(P.dark, [1.2, 7.4, 0], [2.4, 8.2, 0], 0.3, { sides: 5 });
  });
  for (const [u, w, turn] of [[-7, 13, 1.2], [11, 14, -1.2]]) b.at(u, 0.5, w, () => b.rod(paint('#8b6a4c', 'ribs'), [-5, 1.5, 0], [5, 1.5, 0], 1.5, { sides: 9, casts: true }).rod(P.box, [-5.05, 1.5, 0], [5.05, 1.5, 0], 1.2, { sides: 9 }), turn);
  figure(b, 11, 13.6, { ...FOLK.hiker, holds: undefined, sits: true }, -1.2, 3.4);
  figure(b, -7, 12.4, { top: '#c8743c', bottom: '#5d6a74', tall: 0.72, sits: true }, 1.2, 3.4);
  // a table with what there is to eat, a cool box, a lamp on a hook
  b.at(27, 0.5, 9, () => {
    b.block(P.box, -6, 6, 5, 5.6, -3, 3);
    for (const x of [-5, 5]) b.rod(P.steel, [x, 0, -2.6], [x, 5, 2.6], 0.3, { sides: 5 }).rod(P.steel, [x, 0, 2.6], [x, 5, -2.6], 0.3, { sides: 5 });
    b.rod(P.white, [-3, 5.6, 0], [-3, 7, 0], 0.9, { sides: 9 }).rod(paint(red), [0, 5.6, 1], [0, 6.4, 1], 1.1, { to: 1.4, sides: 10 }).block(paint('#dcb876'), 2, 5, 5.6, 6.8, -1.4, 0.6, false);
  }, -0.3);
  b.block(paint('#4c7f94'), 34, 39, 0.5, 4, 16, 20).block(P.white, 34, 39, 4, 5, 16, 20, false);
  b.rod(P.iron, [38, 0.5, 4], [38, 13, 4], 0.3, { sides: 5 }).rod(P.iron, [38, 13, 4], [36, 13, 4], 0.25, { sides: 4 }).ball(paint('#ecc85e', 'lamp'), 36, 11.4, 4, 0.9, 1.2, 0.9);
  // rucksacks, wood for the night, and conifers behind
  b.ball(paint('#8a4f3a'), -9, 2.8, -1, 1.8, 2.3, 1.5).ball(paint('#5f7a5a'), -5.6, 2.6, -2.4, 1.7, 2.1, 1.4);
  for (const [u, v] of [[29, 1.5], [31.4, 1.5], [33.8, 1.5], [30.2, 3.2], [32.6, 3.2]]) b.rod(paint('#8b6a4c'), [u, v, -4], [u, v, 1], 1, { sides: 7 }).rod(P.box, [u, v, -4.05], [u, v, 1.05], 0.8, { sides: 7 });
  const needles = paint('#5d7345', 'needles');
  for (const [u, w, high] of [[-38, -24, 24], [-29, -26.4, 19], [38, -25, 22], [29, -26.4, 17]]) {
    b.rod(paint('#7a5b42'), [u, 0.5, w], [u, high * 0.35, w], 0.8, { sides: 6 });
    for (let i = 0; i < 3; i++) b.rod(needles, [u, high * (0.18 + i * 0.24), w], [u, high * (0.52 + i * 0.24), w], 5 - i * 1.1, { to: 0.1, sides: 9, casts: true });
  }
  bush(b, -41, 0.5, 26, 2.6);
  bush(b, 41, 0.5, 27, 2);
  return b;
}

export const LEISURE: Kinds = {
  park: { '': park },
  fountain: { '': fountain },
  statue: { '': statue },
  camp: { '': camp },
};
