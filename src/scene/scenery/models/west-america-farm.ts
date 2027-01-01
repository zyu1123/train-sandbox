import { type Paint, paint } from '../../drawing/ink';
import { BRICK, CLAPBOARD, HAY, IRON, WATER, WHITE, ZINC, bale, bay, braced, cat, churn, deck, door, hung, ladder, picketFence, railFence, railing, rocker, sign, tower, wing } from '../kit/america';
import { hen, kitchenGarden } from '../kit/garden';
import { P, aerial, bars, gable, pent, posy, sapling, washing } from '../kit/parts';
import { FOLK, dog, figure } from '../kit/people';
import { type Kinds, Site } from '../kit/site';
import { ROMAN } from '../kit/station';
import { cow } from './country';

/** A farm out on the prairie: a white house, a red barn, and between them the wind pump. */

const GRASS = paint('#aab07a', 'lawn');
const EARTH = paint('#bfa67c', 'ground');
const STONE = paint('#a89d8a', 'stones');

// ---------------------------------------------------------------------------
// The house

/** Shutters that are never shut, on both sides of a window. */
function shutters(b: Site, u: number, v: number, wide: number, high: number, coat: Paint): void {
  for (const s of [-1, 1]) b.block(coat, u + s * (wide / 2 + 1.75) - 0.95, u + s * (wide / 2 + 1.75) + 0.95, v - 0.2, v + high + 0.4, 0, 0.35, false);
}

/** To sit on it when the work is done: a floor of planks, posts with brackets, two chairs that rock. Given from in front of the wall. */
function porch(b: Site, roof: Paint, half: number, foot: number): void {
  const out = 10.4;
  deck(b, paint('#aaa18d'), -half, half, foot - 0.7, foot, 0, out, 1.9);
  b.rect(P.dark, -half + 0.3, half - 0.3, 0.5, foot - 0.7, out - 0.5);
  bars(b, WHITE, -half + 0.4, half - 0.4, 0.5, foot - 0.7, out - 0.4, 13, 0.7);
  pent(b, roof, -half - 0.6, half + 0.8, 20.6, out + 1.2, 4.2, 0.8, WHITE);
  b.block(WHITE, -half, half, 14.8, 16, out - 1.1, out - 0.2, false);
  for (const u of [-half + 0.6, -4.4, 4.4, half - 0.6]) {
    b.block(WHITE, u - 0.5, u + 0.5, foot, 14.8, out - 1.1, out - 0.1);
    for (const s of [-1, 1]) if (Math.abs(u + s * 2) < half) b.shape(WHITE, s > 0 ? [[u + 0.5, 12.4], [u + 2.6, 14.8], [u + 0.5, 14.8]] : [[u - 0.5, 12.4], [u - 0.5, 14.8], [u - 2.6, 14.8]], out - 0.5);
  }
  for (const [u0, u1] of [[-half + 1.1, -4.9], [4.9, half - 1.1]]) railing(b, WHITE, u0, u1, foot, out - 0.6, 5);
  for (let i = 0; i < 2; i++) b.block(P.timber, -4, 4, 0.5, foot - 0.9 - i * 0.9, out + i * 1.6, out + (i + 1) * 1.6, false);
  rocker(b, -8.6, foot, 5, 0.25);
  rocker(b, 8.4, foot, 5, -0.3);
}

/** A house with its gable to the road, and a lower wing beside it with the porch. */
function farmhouse(): Site {
  const b = new Site();
  const [X, Z] = [39, 31];
  const [roof, green, wood] = [paint('#6f7a70', 'tiles'), paint('#4f6f58', 'boards'), paint('#4f6f58')];
  /** The middle of the part with its gable in front and of the wing, the floor, and the eaves of the one and the other. */
  const [MAIN, SIDE, FOOT, EAVE, LOW] = [-14, 11.6, 3, 35, 23];
  b.facing(Math.PI).block(GRASS, -X, X, 0, 0.5, -Z, Z, false);
  b.block(STONE, -26.4, -1.6, 0.5, FOOT, -18.4, 13.4).block(CLAPBOARD, -26, -2, FOOT, EAVE, -18, 13).block(STONE, -2, 25.4, 0.5, FOOT, -16.4, 2.8).block(CLAPBOARD, -2, 25, FOOT, LOW, -16, 3);
  b.at(MAIN, 0, -2.5, () => gable(b, roof, { width: 31, depth: 24, eave: EAVE, rise: 13, over: 2.2, wall: CLAPBOARD, verge: WHITE }), Math.PI / 2);
  b.at(SIDE, 0, -6.5, () => {
    gable(b, roof, { width: 26.8, depth: 19, eave: LOW, rise: 9.4, over: 1.8, wall: CLAPBOARD, verge: WHITE });
    wing(b, roof, { depth: 19, eave: LOW, rise: 9.4 }, { u: 0, width: 8, eave: 28, rise: 4.6, out: 8, over: 1.2, wall: CLAPBOARD, verge: WHITE, dormer: true });
    b.at(0, 0, 8, () => hung(b, 0, 25.6, 3, 3.6, { plain: true, inside: 'lace' }));
    b.block(BRICK, 7, 10, 28, 40, -1.5, 1.5).block(BRICK, 6.6, 10.4, 38, 39.2, -1.9, 1.9, false);
  });
  for (const u of [-26, -2]) b.block(WHITE, u - 0.5, u + 0.5, FOOT, EAVE - 0.6, 12.3, 13.3, false);

  // --- the gable towards the road: a bay below, two windows, and a small one under the roof that belongs to the cat
  b.at(MAIN, 0, 13, () => {
    bay(b, CLAPBOARD, 0, 0.5, 15.6, 15, 8.6, 3.6, (half, side) => {
      b.rect(STONE, -half, half, 0, 2.5, 0.06);
      hung(b, 0, 5, side ? 2.8 : 5, 8.4, { bars: side ? 0 : 1, inside: 'lace', plain: true });
    }, { roof: [roof, 3] });
    for (const s of [-1, 1]) {
      hung(b, s * 5.6, 22, 4, 8.4, { inside: s > 0 ? 'blind' : 'lace' });
      shutters(b, s * 5.6, 22, 4, 8.4, green);
    }
    b.block(WHITE, -11.4, 11.4, EAVE - 0.5, EAVE + 0.3, 0, 0.5, false).shape(paint('#dccfb2', 'tiles'), [[-9.4, EAVE + 0.5], [9.4, EAVE + 0.5], [0, EAVE + 10.6]], 0.1);
    hung(b, 0, EAVE + 2.4, 3, 4, { plain: true, glass: P.dim });
    cat(b, 0.4, EAVE + 2.2, 0.75, '#c98a4a');
    // boards sawn into a pattern between the ends of the roof
    b.shape(WHITE, [[-3.6, EAVE + 9.6], [3.6, EAVE + 9.6], [0, EAVE + 13.4]], 2.14).rod(WHITE, [0, EAVE + 7, 2], [0, EAVE + 15.4, 2], 0.4, { sides: 5 });
  });

  // --- the porch, with whoever has time to sit there
  b.at(SIDE, 0, 3, () => {
    porch(b, roof, 13.2, FOOT);
    door(b, 0, FOOT, wood, { wide: 5.4, high: 12.4 });
    for (const [u, inside] of [[-7.6, 'lace'], [7.8, 'blind']] as const) hung(b, u, 6.4, 4.4, 8.4, { bars: 1, inside, plain: true });
    figure(b, 8.4, 5, { ...FOLK.grandmother, top: '#7f93a8', bottom: '#7f93a8', holds: undefined, sits: true }, -0.3, FOOT + 3.2);
    b.ball(paint('#c4604a'), 7.4, FOOT + 4.9, 8, 0.7, 0.7, 0.7, { round: 6, rows: 4 });
    dog(b, -4, 7.4, '#c49a63', 0.9, FOOT);
    for (const s of [-1, 1]) posy(b, s * 9, 0.5, 13.4, 1.9, s > 0 ? ['#d9705a', '#efe0c0'] : ['#e6b84a', '#efe0c0', '#d58aa0'], 3.6);
  });

  // --- the ends: the chimney of the parlour, and the gable of the wing
  b.facing(Math.PI / 2, 26, 0, 2.5);
  b.block(BRICK, -3.2, 3.2, 0.5, 25, 0, 2.6).prism(BRICK, [[-3.2, 25], [3.2, 25], [1.9, 28], [-1.9, 28]], 0, 2.6).block(BRICK, -1.9, 1.9, 28, 55, 0, 2.6).block(BRICK, -2.4, 2.4, 52.6, 53.8, -0.4, 3, false).rod(P.pot, [0, 55, 1.3], [0, 56.6, 1.3], 0.9, { to: 0.75, sides: 7 });
  for (const u of [-9.4, 8.6]) for (const v of [6.4, 22]) hung(b, u, v, 4, 8.4, { inside: v > 10 ? 'blind' : undefined, plain: true });
  b.facing(-Math.PI / 2, -25, 0, 6.5);
  for (const u of [-4.6, 4.6]) hung(b, u, 6.4, 4, 8, { inside: 'lace' });
  hung(b, 0, 20.4, 3.6, 6, { plain: true, inside: 'blind' });

  // --- the kitchen at the back, the washing, and what grows for the pot
  b.facing(0, 0, 0, 16);
  b.block(CLAPBOARD, -22, -4, 0.5, 13.6, 0, 8);
  for (const s of [-1, 1]) b.at(-13 + s * 9, 0, 0, () => b.facet(CLAPBOARD, s > 0 ? [[-8, 13.6, 0], [0, 13.6, 0], [0, 17.4, 0]] : [[0, 13.6, 0], [8, 13.6, 0], [0, 17.4, 0]]), (s * Math.PI) / 2);
  pent(b, roof, -23, -3, 18.4, 9.4, 4.4, 0.8, WHITE);
  b.at(0, 0, 8, () => {
    door(b, -17.4, 0.9, wood, { high: 11.4, wide: 5 });
    b.block(P.concrete, -20.6, -14.2, 0.5, 0.9, 0, 2.6, false);
    hung(b, -8.6, 6.4, 4.6, 5.4, { bars: 1, plain: true, inside: 'lace' });
  });
  b.facing(0, 0, 0, 18);
  hung(b, 8, 6.4, 4, 8.4, { plain: true });
  for (const u of [7.6, 20]) hung(b, u, 22, 4, 8.4, { plain: true, inside: 'blind' });
  b.facing(0);
  washing(b, 4, 34, 12, 27, 1, 0.5);
  figure(b, 18.4, 24, { ...FOLK.mother, top: '#c9705a', bottom: '#e4dac2', holds: undefined }, 0.2, 0.5);
  b.block(P.crate, 21, 24, 0.5, 2.4, 24.4, 26.4, false).ball(WHITE, 22.5, 2.5, 25.4, 1.2, 0.8, 0.8, { round: 6, rows: 3 });
  kitchenGarden(b, -38, -28, -6, 14);
  hen(b, -10, 28, 0.7);
  hen(b, -14, 26.4, -1.2, WHITE);
  // wood for the stove, and the block it is split on
  for (let i = 0; i < 7; i++) b.rod(paint('#8d6a48'), [-25.9, 1.4 + (i > 3 ? 1.6 : 0), 17 + (i % 4) * 1.9 + (i > 3 ? 0.9 : 0)], [-22.2, 1.4 + (i > 3 ? 1.6 : 0), 17 + (i % 4) * 1.9 + (i > 3 ? 0.9 : 0)], 0.95, { sides: 6 });

  // --- the front yard: a tree with a tyre to swing on, a fence, and a box for the letters
  b.facing(Math.PI);
  sapling(b, 31.4, 0.6, 11, 30, 6, paint('#76854a', 'leaves'));
  b.rod(P.box, [27, 6, 13], [27, 26, 12], 0.16, { sides: 3 }).at(27, 4.4, 13, () => b.rod(P.dark, [0, 0, -0.6], [0, 0, 0.6], 2, { sides: 12 }).disc(GRASS, 0, 0, 1.1, 0.66, 10).at(0, 0, 0, () => b.disc(GRASS, 0, 0, 1.1, 0.66, 10), Math.PI), 0.5);
  b.block(paint('#b7a888', 'stones'), 8.6, 14.6, 0.5, 0.75, 16.6, Z, false);
  picketFence(b, -38.4, 8, 28);
  picketFence(b, 15.2, 38.4, 28);
  b.at(15, 0, 27.4, () => picketFence(b, 0.4, 5.4, 0), 1.9);
  b.block(P.timber, 4.6, 5.4, 0.5, 7, 29.4, 30.2, false).block(ZINC, 4, 6, 7, 8.2, 28.4, 31, false).rod(ZINC, [5, 8.2, 28.4], [5, 8.2, 31], 1, { sides: 10 }).block(paint('#c2412f'), 6, 6.2, 8.4, 10.4, 29.2, 29.8, false);
  aerial(b, -14, 48.4, -10, 7);
  return b;
}

// ---------------------------------------------------------------------------
// The barn

const [RED, TIN] = [paint('#a8483a', 'ribs'), paint('#8f938c', 'ribs')];
const DOORS = paint('#9c4034', 'ribs');
const GILT = paint('#c9963f', 'bare');
/** Half the width of the barn, its eaves, where its roof bends and how high that is, and the ridge. */
const [SIDE, EAVE, BEND, HIGH, TOP] = [24, 25, 15.6, 40, 51.4];
/** The line of the roof from the eaves to the ridge, its under side and its upper one. */
const UNDER: readonly [number, number][] = [[27.2, EAVE - 4.4], [SIDE + 0.2, EAVE + 0.1], [BEND + 0.15, HIGH + 0.1], [0, TOP + 0.1]];
const OVER: readonly [number, number][] = [[28.2, EAVE - 3.8], [SIDE + 1.2, EAVE + 0.8], [BEND + 0.8, HIGH + 1], [0, TOP + 1.3]];

/** Farmers let their roofs to whoever had a cave to show, and got them painted for nothing. */
const painted = (): ReturnType<typeof sign> =>
  sign('barn-roof', 44, 13, (pen) => {
    pen.ground('#4b4844');
    pen.text('SEE', 5.6, 10.3, 3.8, '#ecdfc0', { type: 'latin' }).text('4 MILES AHEAD', 32, 10.3, 2.8, '#ecdfc0', { type: 'latin', max: 20 });
    pen.text(`${ROMAN} CAVE`, 22, 4.8, 7.6, '#ecdfc0', { type: 'latin', max: 41 });
  }, 9);

const star = (): ReturnType<typeof sign> =>
  sign('barn-star', 6.4, 6.4, (pen) => {
    pen.ground('#ece4d0').disc(3.2, 3.2, 3.2, '#ece4d0').disc(3.2, 3.2, 2.9, '#4c6d78').disc(3.2, 3.2, 2.5, '#ece4d0');
    for (let i = 0; i < 6; i++) {
      const [a, c, d] = [0, 0.5, -0.5].map((k) => ((i + k) / 6) * Math.PI * 2 + Math.PI / 2);
      pen.poly([[3.2, 3.2], [3.2 + 1.1 * Math.cos(d), 3.2 + 1.1 * Math.sin(d)], [3.2 + 2.4 * Math.cos(a), 3.2 + 2.4 * Math.sin(a)], [3.2 + 1.1 * Math.cos(c), 3.2 + 1.1 * Math.sin(c)]], i % 2 ? '#b5483a' : '#d9a441');
    }
  }, 11);

/** A roof with a bend in either slope, which leaves the more room for hay. Its ridge runs towards the viewer, from w0 to w1. */
function gambrel(b: Site, w0: number, w1: number): void {
  for (const s of [-1, 1]) {
    for (let i = 0; i < 3; i++) {
      const slab = [UNDER[i], OVER[i], OVER[i + 1], UNDER[i + 1]].map(([u, v]): [number, number] => [s * u, v]);
      if (s < 0) slab.reverse();
      b.prism(TIN, slab, w0, w1).shape(WHITE, slab, w1 + 0.06);
      b.at(0, 0, w0, () => b.shape(WHITE, slab.map(([u, v]): [number, number] => [-u, v]).reverse(), 0.06), Math.PI);
    }
    // the painted part of the lower slope, to be read from the road that passes there
    const [[u0, v0], [u1, v1]] = [OVER[1], OVER[2]];
    b.at(s * u0, v0, (w0 + w1) / 2, () => b.drawn(painted(), 0, 2.2, 0.08), (s * Math.PI) / 2, Math.atan2(u0 - u1, v1 - v0));
  }
}

/** The peak of the roof is drawn out over the door for the hay, with a beam and a pulley under it. */
function hood(b: Site, w0: number, w1: number): void {
  const [top, h] = [OVER[3][1], 10.4];
  const low = top - (h * (top - OVER[2][1])) / OVER[2][0];
  for (const s of [-1, 1]) {
    const patch = (coat: Paint, corners: [number, number, number][]): Site => b.facet(coat, s > 0 ? corners : corners.reverse());
    patch(TIN, [[0, top, w0], [0, top, w1], [s * h, low, w0]]);
    patch(WHITE, [[s * h, low - 1.1, w0], [0, top - 1.1, w1], [0, top - 1.1, w0]]).built;
    patch(WHITE, [[0, top - 1.1, w1], [s * h, low - 1.1, w0], [s * h, low, w0], [0, top, w1]]);
  }
  b.block(P.timber, -0.5, 0.5, top - 3.2, top - 2, w0 - 2, w1 - 1.2, false).rod(IRON, [-0.4, top - 4, w1 - 2.4], [0.4, top - 4, w1 - 2.4], 0.8, { sides: 9 });
  b.rod(P.box, [0, 36, w1 - 2.4], [0, top - 4, w1 - 2.4], 0.16, { sides: 3 });
  bale(b, 0, 33.4, w1 - 2.4, 0.3);
}

/** It airs the hay, and on it a cock turns with the wind. */
function cupola(b: Site, w: number, cock: boolean): void {
  const louvres = paint('#a39c8c', 'boards');
  b.at(0, 0, w, () => {
    b.block(WHITE, -2.6, 2.6, TOP - 2, TOP + 7, -2.6, 2.6);
    for (let i = 0; i < 4; i++) b.at(0, 0, 0, () => b.rect(louvres, -1.8, 1.8, TOP + 2.4, TOP + 6.2, 2.66), (i * Math.PI) / 2);
    b.at(0, 0, 0, () => b.rod(TIN, [0, TOP + 7, 0], [0, TOP + 11.6, 0], 4.8, { to: 0.3, sides: 4, casts: true }), Math.PI / 4);
    if (!cock) return;
    b.rod(IRON, [0, TOP + 11.4, 0], [0, TOP + 17.4, 0], 0.22, { sides: 4 }).rod(IRON, [-2.6, TOP + 15.4, 0], [2.6, TOP + 15.4, 0], 0.18, { sides: 3 }).prism(IRON, [[2.4, TOP + 14.6], [3.8, TOP + 15.4], [2.4, TOP + 16.2]], -0.12, 0.12, false);
    // of the cock the tail, the body, the neck with the head, and the comb
    const parts: [Paint, [number, number][]][] = [
      [GILT, [[-1.4, 18.2], [-0.5, 19.4], [-1.4, 21.6], [-2.6, 22.2], [-3.5, 21], [-3.3, 19.4]]], [GILT, [[-1.6, 18.4], [-0.8, 17.4], [0.6, 17.4], [1.4, 18.6], [1.2, 19.8], [-1, 19.6]]],
      [GILT, [[0.3, 19], [1.4, 18.6], [1.9, 20.6], [2.7, 21.1], [1.9, 21.8], [1, 21.6]]], [paint('#b5483a', 'bare'), [[0.9, 21.7], [1.9, 21.9], [1.9, 22.7], [1.3, 22.9]]],
    ];
    for (const [coat, part] of parts) b.prism(coat, part.map(([u, v]): [number, number] => [u, TOP + v]), -0.16, 0.16, false);
  }, cock ? 0.5 : 0);
}

/** Out of the half door of its stall looks a horse. */
function stall(b: Site, u: number): void {
  const [brown, mane] = [paint('#8a5a3c'), paint('#4a3a30')];
  b.rect(WHITE, u - 3.6, u + 3.6, 0.5, 15.2, 0.12).rect(P.dark, u - 2.8, u + 2.8, 8, 14.4, 0.24);
  braced(b, u, 0.7, 5.6, 7.3, DOORS, WHITE, 0.2);
  b.at(u + 2.8, 8, 0.3, () => braced(b, 2.8, 0, 5.4, 6.4, DOORS, WHITE, 0), 0.12);
  b.at(u - 0.6, 8, 0.3, () => {
    b.rod(brown, [0, 0, -0.8], [0, 4.4, 1.3], 1.5, { to: 1, sides: 8 }).ball(brown, 0, 4.7, 1.6, 0.95, 1, 1, { round: 8, rows: 5 }).rod(brown, [0, 4.6, 1.8], [0, 2, 3.4], 0.86, { to: 0.62, sides: 8 }).ball(mane, 0, 1.8, 3.4, 0.66, 0.6, 0.62, { round: 7, rows: 4 });
    b.rod(mane, [0, 1.2, -1.6], [0, 5.8, 0.9], 0.5, { sides: 5 }).rod(WHITE, [0, 4.6, 2.5], [0, 2.9, 3.6], 0.28, { sides: 4 });
    for (const s of [-1, 1]) b.rod(brown, [s * 0.5, 5.3, 1.3], [s * 0.7, 6.7, 1.1], 0.36, { to: 0.1, sides: 4 }).ball(P.dark, s * 0.86, 4.3, 2.1, 0.16, 0.2, 0.2, { round: 5, rows: 3 });
  }, 0.35);
}

/** A tractor from before the war, with its two front wheels close together. It looks to the right. */
function oldTractor(b: Site, u: number, w: number, turn: number): void {
  const [coat, cream] = [paint('#4f8488'), paint('#dcc88e')];
  b.at(u, 0.5, w, () => {
    b.prism(coat, [[-1.6, 5], [9.6, 5], [9.8, 8.4], [9, 9.2], [-1.6, 9.6]], -1.4, 1.4, false).block(P.dark, -8, 9, 3, 5, -1, 1, false).block(P.dark, -8.4, -3.4, 3, 6.6, -1.7, 1.7, false);
    b.at(9.75, 0, 0, () => b.rect(cream, -1.1, 1.1, 5.3, 8.2, 0.06).rect(P.dark, -0.8, 0.8, 5.6, 7.9, 0.12), Math.PI / 2, 0.06);
    for (const s of [-1, 1]) {
      b.rod(P.dark, [-6, 4.3, s * 4.2], [-6, 4.3, s * 6], 4.3, { sides: 14, casts: s > 0 }).rod(P.dark, [8.4, 1.8, s * 0.3], [8.4, 1.8, s * 1.4], 1.8, { sides: 10 });
      for (const [x, r, out] of [[-6, 4.3, 6], [8.4, 1.8, 1.4]] as const) b.at(x, r, s * out, () => b.disc(cream, 0, 0, r * 0.64, 0.06, 12).disc(coat, 0, 0, r * 0.2, 0.12, 7), s > 0 ? 0 : Math.PI);
      b.at(-6, 4.3, s * 4.2, () => b.disc(cream, 0, 0, 2.7, 0.06, 12), s > 0 ? Math.PI : 0);
    }
    b.rod(P.dark, [-6, 4.3, -4.2], [-6, 4.3, 4.2], 0.7, { sides: 6, open: true }).rod(IRON, [6.4, 9, 0.6], [6.4, 13.4, 0.6], 0.34, { sides: 6 }).rod(IRON, [3.6, 9, -0.6], [3.6, 11.6, -0.6], 0.5, { sides: 6 });
    b.rod(IRON, [-1.4, 8.8, 0], [-3.6, 10.4, 0], 0.22, { sides: 4 }).rod(IRON, [-3.5, 10.2, 0], [-3.7, 10.5, 0], 1.7, { sides: 10 });
    b.rod(IRON, [-7.4, 6.4, 0], [-8, 8, 0], 0.3, { sides: 4 }).ball(cream, -7.8, 8.4, 0, 1.4, 0.45, 1.5, { round: 8, rows: 4 });
  }, turn);
}

/** Staves of concrete held together by hoops, for the maize that the cows get in winter. */
function silo(b: Site, u: number, w: number, r: number, high: number): void {
  const [pale, dark] = [paint('#cfc6b0', 'ribs'), paint('#8f8672')];
  b.rod(pale, [u, 0.5, w], [u, high, w], r, { sides: 16, open: true, casts: true }).ball(ZINC, u, high, w, r + 0.4, r * 0.72, r + 0.4, { round: 16, rows: 6, casts: true });
  for (let v = 5; v < high - 7; v += 4.4 + v * 0.05) b.rod(IRON, [u, v, w], [u, v + 0.4, w], r + 0.12, { sides: 16, open: true });
  for (let i = 0; i < 16; i++) {
    b.at(u, 0, w, () => b.rect(dark, -r * 0.196, r * 0.196, high - (i % 2 ? 6.4 : 4.2), high - (i % 2 ? 4.2 : 2), r * Math.cos(Math.PI / 16) + 0.05), ((i + 0.5) / 16) * Math.PI * 2);
  }
  // the tube that the feed falls through, and the ladder in it
  b.at(u, 0, w, () => {
    b.rod(ZINC, [0, 9, r + 0.6], [0, high - 0.6, r + 0.6], 1.6, { sides: 8 });
    for (let v = 14; v < high - 8; v += 9) b.rect(P.dark, -0.7, 0.7, v, v + 2, r + 2.16);
  }, -0.7);
  b.ball(ZINC, u, high + r * 0.72, w, 1.4, 1.2, 1.4, { round: 8, rows: 4 });
}

/** The red barn with its silo, the place for the milk, and a yard for the cows. */
function redBarn(): Site {
  const b = new Site();
  const [X, Z, BARN, FRONT, BACK] = [50, 31, -21.4, 20, -28];
  const wood = paint('#a08a6c');
  b.facing(Math.PI).block(GRASS, -X, X, 0, 0.5, -Z, Z, false).block(EARTH, -44, 27, 0.5, 0.66, 20.6, Z, false);
  b.at(BARN, 0, 0, () => {
    b.prism(RED, [[-SIDE, 0.5], [SIDE, 0.5], [SIDE, EAVE], [BEND, HIGH], [0, TOP], [-BEND, HIGH], [-SIDE, EAVE]], BACK, FRONT).block(STONE, -SIDE - 0.4, SIDE + 0.4, 0.5, 2.8, BACK - 0.4, FRONT + 0.4, false);
    gambrel(b, BACK - 1.6, FRONT + 1.6);
    hood(b, FRONT + 1.6, FRONT + 9.6);
    b.rod(TIN, [0, TOP + 1.3, BACK - 1.9], [0, TOP + 1.3, FRONT + 9.8], 0.7, { sides: 6 });
    cupola(b, 6, true);
    cupola(b, -16, false);
    for (const s of [-1, 1]) for (const w of [BACK, FRONT]) b.block(WHITE, s * SIDE - 0.5, s * SIDE + 0.5, 2.8, EAVE - 0.4, w - 0.5, w + 0.5, false);
    for (const [turn, w] of [[0, FRONT], [Math.PI, -BACK]]) {
      b.at(0, 0, 0, () => b.at(0, 0, w, () => {
        b.rect(WHITE, -SIDE + 0.5, SIDE - 0.5, EAVE - 0.9, EAVE, 0.12).block(WHITE, -11, 15.4, 17.8, 18.6, 0, 1.5, false).rect(P.dark, -9.4, 9.4, 0.5, 17.6, 0.46);
        // one half of the door is open, or both are shut
        for (const u of turn ? [-4.7, 4.7] : [-4.7, 10.4]) braced(b, u, 0.8, 9.2, 16.8, DOORS, WHITE, 0.6);
        hung(b, -17.6, 8, 4.2, 5.6, { plain: true, bars: 1 });
        if (turn) hung(b, 17.6, 8, 4.2, 5.6, { plain: true, bars: 1 });
        for (const s of [-1, 1]) b.roundel(star(), s * 15, 31, 3.2, 0.1);
      }), turn);
    }
    // the door for the hay stands open, and is full of it
    b.at(0, 0, FRONT, () => {
      b.drawn(sign('farm-name', 26, 3.4, (pen) => pen.ground('#a8483a').text('SUNNY HILL FARM', 13, 1.7, 2.5, '#ece4d0', { type: 'slab', max: 24.6, apart: 0.08 }), 11), 0, 19.6, 0.1);
      b.rect(WHITE, -5.2, 5.2, 27.6, 40.6, 0.12).rect(P.dark, -4.4, 4.4, 28.4, 39.8, 0.24).shape(HAY, [[-4.4, 28.4], [4.4, 28.4], [4.4, 31.4], [1, 33.6], [-2.4, 32.6], [-4.4, 30.4]], 0.36);
      for (const s of [-1, 1]) b.at(s * 5.2, 28.2, 0.3, () => braced(b, s * 2.2, 0, 4.2, 11.8, DOORS, WHITE, 0), -s * 0.35);
    });
    b.at(0, 0, BACK, () => b.rect(WHITE, -2.8, 2.8, 41, 47, 0.12).rect(paint('#a39c8c', 'boards'), -2.1, 2.1, 41.7, 46.3, 0.24), Math.PI);
  });
  // --- its long sides
  b.facing(Math.PI / 2, -BARN + SIDE, 0, -(FRONT + BACK) / 2);
  for (const u of [-19, -11.6, 11.6, 19]) hung(b, u, 8.4, 3.8, 5, { plain: true, bars: 1 });
  stall(b, -1.5);
  b.facing(-Math.PI / 2, -BARN - SIDE, 0, -(FRONT + BACK) / 2);
  hung(b, 19, 8.4, 3.8, 5, { plain: true, bars: 1 });
  b.facing(Math.PI);
  silo(b, 17.4, -13, 8.6, 57);
  // --- where the milk waits for the lorry, and whoever brings it
  b.block(RED, 2.7, 9.4, 0.5, 13, -16.4, -9.6);
  b.at(0, 0, -9.6, () => b.facet(TIN, [[2.7, 16, 0.8], [2.7, 16, -7.6], [9.6, 13, -7.6], [9.6, 13, 0.8]].reverse() as [number, number, number][]));
  b.at(9.4, 0, 14, () => {
    b.block(paint('#e6dcc4', 'bricks'), -6.6, 6, 0.5, 11, -13, 0);
    b.at(0, 0, -6.5, () => gable(b, TIN, { width: 13, depth: 12.6, eave: 11, rise: 4.6, over: 1.2, wall: CLAPBOARD, verge: WHITE }), Math.PI / 2);
    door(b, -2.4, 0.5, paint('#4f6f58'), { wide: 4.8, high: 9.4, glass: 'none' });
    hung(b, 3, 4.4, 2.8, 4, { plain: true });
    deck(b, wood, 7, 14, 2.2, 2.8, -8, 0.6, 2.3);
    for (const u of [7.5, 13.5]) for (const w of [-7.4, 0]) b.block(wood, u - 0.4, u + 0.4, 0.5, 2.2, w - 0.4, w + 0.4, false);
    for (const [u, w] of [[8.6, -1.4], [11.6, -1.2], [8.8, -4.8]]) churn(b, u, 2.8, w);
    churn(b, 5.6, 0.5, 3.4);
    figure(b, 9, 4.6, { ...FOLK.farmer, top: '#c4a06a', bottom: '#50688a', holds: undefined }, 2.4, 0.5);
    cat(b, -5.4, 0.5, 2.6, '#dcd0b8', 0.5);
  });
  // --- the yard
  for (const [u, w, turn] of [[-37, 25.4, 0.4], [-31, 28, -2], [-15.4, 27.6, 1.2]]) hen(b, u, w, turn, u < -35 ? WHITE : undefined);
  bale(b, -40.6, 0.5, 23.4, 0.1);
  bale(b, -34.6, 0.5, 22.8, -0.05);
  bale(b, -37.8, 3.1, 23, 0.06);
  oldTractor(b, 35.6, 19.2, 2.6);
  railFence(b, wood, 28.4, 49, 8.4, [2, 3.9, 5.8], 7.4);
  railFence(b, wood, 28.4, 49, -29.6, [2, 3.9, 5.8], 7.4);
  for (const u of [28.4, 49]) b.at(u, 0, -10.6, () => railFence(b, wood, -18.6, 18.6, 0.4, [2, 3.9, 5.8], 7.4), Math.PI / 2);
  cow(b, 38, -8, 2.6);
  b.rod(ZINC, [42, 0.5, -24], [42, 3.4, -24], 3, { sides: 12 }).at(42, 3.45, -24, () => b.disc(WATER, 0, 0, 2.5, 0, 12), 0, Math.PI / 2);
  // the smallest house of the farm, with a moon cut in its door
  b.at(12, 0, -25.6, () => {
    b.block(paint('#a99270', 'ribs'), -2.8, 2.8, 0.5, 13, -2.6, 2.8).block(TIN, -3.6, 3.6, 13, 13.7, -3.6, 3.6);
    b.rect(WHITE, -2.1, 2.1, 0.8, 12, 2.86).rect(paint('#a99270', 'ribs'), -1.7, 1.7, 0.8, 11.6, 2.94);
    b.disc(P.dark, 0, 9.4, 0.75, 3, 9).disc(paint('#a99270'), 0.35, 9.55, 0.62, 3.06, 9);
  }, Math.PI);
  return b;
}

// ---------------------------------------------------------------------------
// The wind pump

/** The wind turns it, and the cattle drink. */
function windPump(): Site {
  const b = new Site();
  const [steel, pale, dull, red] = [paint('#a3aaa3'), paint('#c6c9bd'), paint('#adb3aa'), paint('#b5483a')];
  const [HUB, R] = [56.4, 8.9];
  b.facing(Math.PI).rod(GRASS, [0, 0, 0], [0, 0.5, 0], 9.8, { sides: 20 });
  tower(b, steel, { foot: 6.1, top: 0.7, v0: 0.5, v1: 53, bays: 6, leg: 0.36, girt: 0.24, tie: 0.12, less: 0.86, open: true, thin: paint('#c3c7bb', 'bare', 0.2) });
  b.block(P.timber, -2.6, 2.6, 45.4, 46, -2.6, 2.6, false);
  b.at(6.2, 0, 0, () => ladder(b, paint('#c3c7bb', 'bare', 0.2), 0, 0.5, 45, 0.2, -4.6, 1.8), Math.PI / 2);
  b.rod(steel, [0, 0.5, 0], [0, HUB, 0], 0.2, { sides: 4 }).rod(IRON, [0, 0.5, 0], [0, 4.4, 0], 0.8, { sides: 8 });
  b.at(0, HUB, 0, () => {
    b.block(red, -0.9, 0.9, -1.2, 1.1, -1.8, 1.4, false).rod(red, [0, 0, 1.4], [0, 0, 3], 0.8, { to: 0.45, sides: 8 });
    for (let i = 0; i < 18; i++) {
      const [c, s] = [Math.cos((i / 18) * Math.PI * 2), Math.sin((i / 18) * Math.PI * 2)];
      const at = (r: number, side: number): [number, number, number] => [r * c - side * s, r * s + side * c, 2.3 + side * 0.42];
      const blade = [at(4, -0.55), at(R, -1.25), at(R, 1.25), at(4, 0.55)];
      b.facet(i % 2 ? pale : dull, blade).facet(i % 2 ? dull : pale, [...blade].reverse(), false);
      if (i % 3 === 0) b.rod(steel, [0, 0, 1.9], [8 * c, 8 * s, 1.9], 0.18, { sides: 3 });
      for (const r of i % 2 ? [8] : [8, 4.8]) {
        const to = ((i + (r > 5 ? 1 : 2)) / 18) * Math.PI * 2;
        b.rod(steel, [r * c, r * s, 1.9], [r * Math.cos(to), r * Math.sin(to), 1.9], 0.14, { sides: 3, open: true });
      }
    }
    // the tail holds the wheel to the wind
    b.rod(steel, [0, 0.4, -1.6], [0, 0.8, -4.2], 0.26, { sides: 4 }).rod(steel, [0, 2.4, -1.4], [0, 2.4, -4], 0.16, { sides: 3 }).rod(steel, [0, -0.6, -1.4], [0, -0.4, -4], 0.16, { sides: 3 });
    const vane = sign('wind-pump', 5.4, 3, (pen) => pen.ground('#d9d2bc').fill(0, 5.4, 0, 0.3, '#b5483a').fill(0, 5.4, 2.7, 3, '#b5483a').text(ROMAN, 2.7, 1.5, 1.5, '#b5483a', { type: 'latin', max: 4.7 }), 14);
    b.at(0, -0.6, -6.6, () => b.block(red, -2.75, 2.75, -0.05, 3.05, -0.1, 0.1, false).drawn(vane, 0, 0, 0.16).at(0, 0, 0, () => b.drawn(vane, 0, 0, 0.16), Math.PI), Math.PI / 2);
    b.ball(P.dark, 0, 3.1, -7.6, 0.45, 0.5, 0.85, { round: 6, rows: 4 }).ball(P.dark, 0, 3.7, -7, 0.32, 0.32, 0.36, { round: 6, rows: 4 });
  }, -0.35);
  // what comes up goes into a tank, and somebody has hung a bucket on it
  b.rod(paint('#a7aea8', 'boards'), [0, 0.5, 5.2], [0, 4, 5.2], 3.7, { sides: 14, casts: true }).at(0, 4.05, 5.2, () => b.disc(WATER, 0, 0, 3.2, 0, 14), 0, Math.PI / 2);
  b.rod(IRON, [0, 4, 0.4], [0, 4.8, 3.4], 0.3, { sides: 5 });
  b.rod(ZINC, [5.4, 0.5, 5.8], [5.4, 2.3, 5.8], 0.7, { to: 0.95, sides: 8 });
  return b;
}

export const AMERICAN_FARM: Kinds = {
  'farmhouse-west': { '': farmhouse },
  'red-barn-west': { '': redBarn },
  'wind-pump-west': { '': windPump },
};
