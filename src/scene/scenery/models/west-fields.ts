import { getSceneryDef } from '../../../core/scenery';
import { type Paint, paint } from '../../drawing/ink';
import { P } from '../kit/parts';
import type { SignPen } from '../kit/pen';
import { type Drawing, drawing } from '../kit/sheet';
import { type Kinds, Site, type Spot, each } from '../kit/site';
import { UNDER, flanks, hull, wheels } from '../kit/vehicles';

/** The wide fields of Europe and America, and what brings the harvest in. */

const EARTH = paint('#a08157', 'ground');
const STALKS = paint('#cf9f3c', 'ribs');
const EAR = paint('#e6bd58');
const STRAW = paint('#d2b061', 'needles');
const [POPPY, CORNFLOWER] = [paint('#cc4530', 'bare'), paint('#5f78a8', 'bare')];

const { w: WIDE, d: DEEP } = getSceneryDef('wheat-west').footprint as { w: number; d: number };
const [X, Z] = [WIDE / 2, DEEP / 2];

/** A number in 0–1 that looks like chance, and is the same every time. */
const luck = (a: number, b = 0): number => Math.abs(Math.sin(a * 57.3 + b * 91.7) * 43758.5) % 1;

/** The bare field. What is on it is given as seen from the front. */
function ground(coat: Paint = EARTH): Site {
  return new Site().facing(0).block(coat, -X, X, 0, 0.6, -Z, Z, false).facing(Math.PI);
}

/** What a crop looks like from above: one piece of it, which is laid side by side. */
const [TILE, HALF_TILE] = [27, 15.4];
const above = (name: string, base: string, draw: (pen: SignPen, x: number, y: number, i: number) => void, count: number): Drawing =>
  drawing(`crop:${name}`, TILE, HALF_TILE, (pen) => {
    pen.ground(base);
    for (let i = 0; i < count; i++) draw(pen, 0.6 + luck(i, 11) * (TILE - 1.8), 0.4 + luck(i, 12) * (HALF_TILE - 1.8), i);
  }, 9);

/** Lay it over a part of the field, `v` above the table. */
function cover(b: Site, what: Drawing, v: number, [u0, u1]: readonly [number, number], [w0, w1]: readonly [number, number]): void {
  const [across, down] = [Math.max(1, Math.round((u1 - u0) / TILE)), Math.max(1, Math.round((w1 - w0) / HALF_TILE))];
  const [wide, deep] = [(u1 - u0) / across, (w1 - w0) / down];
  b.at(0, v, 0, () => {
    for (let i = 0; i < across; i++) for (let k = 0; k < down; k++) b.grown(what, u0 + (i + 0.5) * wide, -w1 + k * deep, 0, wide, deep);
  }, 0, Math.PI / 2);
}

/** Where the wheels of whoever sprays the field have left the ground bare. */
const RUTS = [-26, 20];

/** Spots along the edge of something that covers all of the field but `in` millimetres, about `step` apart, and the way out from there. */
function* edge(within: number, step: number): Generator<[u: number, w: number, out: number]> {
  const [x, z] = [X - within, Z - within];
  const [long, deep] = [Math.round((2 * x) / step), Math.round((2 * z) / step)];
  for (let i = 0; i <= long; i++) for (const s of [1, -1]) yield [-x + (i * 2 * x) / long, s * z, s > 0 ? 0 : Math.PI];
  for (let i = 1; i < deep; i++) for (const s of [1, -1]) yield [s * x, -z + (i * 2 * z) / deep, (s * Math.PI) / 2];
}

/** Ripe wheat, as high as a man's belt, with poppies along its edge. */
function wheat(): Site {
  const b = ground();
  const ears = above('wheat', '#dbae49', (pen, x, y, i) => pen.line([[x, y], [x + 0.5, y + 1.3]], 0.34, i % 3 ? '#b98a30' : '#efcf7c'), 210);
  const strips = [-Z + 2.6, ...RUTS.flatMap((w) => [w - 2, w + 2]), Z - 2.6];
  for (let i = 0; i < strips.length; i += 2) {
    const [w0, w1] = [strips[i], strips[i + 1]];
    b.block(STALKS, -X + 2.6, X - 2.6, 0.6, 5.4, w0, w1);
    cover(b, ears, 5.45, [-X + 2.6, X - 2.6], [w0, w1]);
  }
  // single ears stand out of it at the edge, all bent by the same wind
  let n = 0;
  for (const [u, w] of edge(2.4, 2.1)) {
    n++;
    if (RUTS.some((rut) => Math.abs(rut - w) < 2)) continue;
    const high = 5.2 + 1.3 * luck(n);
    b.rod(STRAW, [u, 0.6, w], [u + 0.8, high, w + 0.2], 0.16, { sides: 3, open: true }).rod(EAR, [u + 0.8, high, w + 0.2], [u + 1.5, high + 1.7, w + 0.3], 0.42, { to: 0.1, sides: 4 });
  }
  for (let i = 0; i < 24; i++) {
    const side = i % 3 ? 1 : -1;
    b.ball(i % 5 ? POPPY : CORNFLOWER, -X + 3 + luck(i, 5) * (WIDE - 6), 2.8 + 2.2 * luck(i, 6), side * (Z - 1.5), 1.05, 0.8, 1.05, { round: 6, rows: 3 });
  }
  return b;
}

/** Maize, higher than a man: nobody finds his way out who walks in. */
function maize(): Site {
  const b = ground();
  const [leaves, young, stalk, tassel, cob] = [paint('#71833b', 'leaves'), paint('#8a9a49'), paint('#8f9a55'), paint('#d6b257', 'bare', 0.4), paint('#e0b23e')];
  const tops = above('maize', '#6d7f39', (pen, x, y, i) => {
    // leaves that hang out from the stalk to all sides, and what blossoms on it
    const turn = luck(i, 13) * 3;
    for (let k = 0; k < 4; k++) {
      const [c, s, r] = [Math.cos(turn + k * 1.57), Math.sin(turn + k * 1.57), 1.5 + 0.7 * luck(i, k)];
      pen.line([[x, y], [x + c * r * 0.6, y + s * r * 0.6], [x + c * r - s * 0.3, y + s * r + c * 0.3]], 0.42, (i + k) % 3 ? '#8c9d4a' : '#5a6b30');
    }
    pen.disc(x, y, 0.4, '#d8b75c');
  }, 80);
  b.block(leaves, -X + 5, X - 5, 0.6, 10.2, -Z + 5, Z - 5);
  cover(b, tops, 10.25, [-X + 5, X - 5], [-Z + 5, Z - 5]);
  /** One plant: its leaves hang to either side in turns. */
  const plant = (u: number, w: number, turn: number, high: number, ripe: boolean): void => void b.at(u, 0.6, w, () => {
    b.rod(stalk, [0, 0, 0], [0, high, 0], 0.28, { to: 0.18, sides: 3, open: true });
    for (const lean of [-0.7, 0.1, 0.8]) b.rod(tassel, [0, high - 0.1, 0], [lean, high + 2.2, 0.2], 0.14, { to: 0.2, sides: 3, open: true });
    for (let k = 0; k < 4; k++) {
      const [s, v, reach] = [k % 2 ? 1 : -1, 2.2 + k * 2, 3.4 - k * 0.3];
      const leaf = ([[0, -0.7], [0.6, 1.6], [1, -0.2], [0.55, 2.5], [0, 0.6]] as const).map(([out, up]): Spot => [s * out * reach, v + up, out * 0.7]);
      b.facet(k % 3 ? young : leaves, s > 0 ? leaf : leaf.reverse(), false);
    }
    if (ripe) b.rod(cob, [0.6, 4.4, 0.5], [1, 6.6, 0.8], 0.5, { to: 0.25, sides: 5 });
  }, turn);
  let n = 0;
  for (const [u, w, out] of edge(3.3, 4.6)) plant(u + 0.8 * luck(n, 1) - 0.4, w, out + 0.4 * luck(++n) - 0.2, 9.4 + 1.6 * luck(n, 2), n % 3 === 0);
  return b;
}

const spiral = () =>
  drawing('bale:end', 8, 8, (pen) => {
    pen.ground('#cfae62');
    for (const [r, colour] of [[3.7, '#b8954b'], [3.3, '#d8b96e'], [2.6, '#b8954b'], [2.25, '#d8b96e'], [1.5, '#b8954b'], [1.15, '#d8b96e'], [0.5, '#a8853f']] as const) pen.disc(4, 4, r, colour);
  }, 8);

/** After the harvest: stubble in stripes, and bales as high as a man, of which one has rolled away from the others. */
function bales(): Site {
  const b = ground();
  b.block(STRAW, -X + 1.6, X - 1.6, 0.6, 1.5, -Z + 1.6, Z - 1.6, false);
  // the harvester went to and fro
  const stubble = [['#d2b166', '#b18f45'], ['#dfc582', '#bd9f58']].map(([base, stroke], n) => above(`stubble-${n}`, base, (pen, x, y) => pen.line([[x, y], [x + 0.1, y + 0.75]], 0.26, stroke), 150));
  const strip = (DEEP - 3.2) / 6;
  for (let i = 0; i < 6; i++) cover(b, stubble[i % 2], 1.55, [-X + 1.6, X - 1.6], [-Z + 1.6 + i * strip, -Z + 1.6 + (i + 1) * strip]);
  for (const [u, w, turn] of [[-48, -28, 0.3], [-10, -31, 0.1], [34, -26, -0.2], [-34, 6, 0.25], [8, 9, 0.05], [47, 14, -0.3], [-12, 34, 1.2]] as const) {
    b.at(u, 5.8, w, () => {
      b.rod(STRAW, [0, 0, -4], [0, 0, 4], 4.4, { sides: 14, casts: true });
      for (const side of [0, Math.PI]) b.at(0, 0, 0, () => b.roundel(spiral(), 0, 0, 4.2, 4.08, 14), side);
      for (const w1 of [-2.2, 2.2]) b.rod(P.crate, [0, 0, w1 - 0.15], [0, 0, w1 + 0.15], 4.5, { sides: 14, open: true });
    }, turn);
  }
  return b;
}

/** A combine harvester, with its tank full and its spout folded back. */
function combine(b: Site, colour: string): void {
  const [coat, cream, iron] = [paint(colour), paint('#e9dcc0'), paint('#8f8a80')];
  const glass = P.pane;
  // the body, with the straw walkers behind, and the slide up which the ears come
  hull(b, coat, [[-29, 11.6], [-24, 7], [6, 6], [11, 8.4], [11, 19.6], [-20, 19.6], [-26.4, 17.6]], 8.4);
  hull(b, UNDER, [[-20, 4], [8, 4], [8, 7], [-20, 7.4]], 5, false);
  hull(b, iron, [[21.4, 2.2], [21.6, 6.4], [11.4, 12.6], [10.6, 7.8]], 4.6);
  flanks(b, 8.4, (side) => {
    side.shape(cream, [[-26, 15.8], [10.6, 14.4], [10.6, 16], [-25.6, 17.2]]);
    for (const x of [-15, -4]) side.rect(UNDER, x - 0.15, x + 0.15, 7, 14.4, 0.1);
    side.rect(UNDER, -23, -17, 9, 13, 0.12).rect(iron, -22.6, -17.4, 11.4, 11.8, 0.2).rect(iron, -22.6, -17.4, 10.2, 10.6, 0.2);
  });
  // the tank, which spreads at its rim, and the grain in it
  hull(b, coat, [[-9, 19.6], [4, 19.6], [5.4, 22.6], [-10.4, 22.6]], 8);
  b.ball(paint('#dcae45', 'ground'), 0, 22.3, -2.5, 6.6, 2.4, 6, { round: 12, rows: 6 });
  // behind it the engine under its grating, and the pipe
  hull(b, UNDER, [[-20, 19.6], [-11.6, 19.6], [-11.6, 21.4], [-19.4, 21.4]], 6.4, false);
  b.rod(iron, [-5, 21, -16], [-5, 25.4, -16.4], 0.6, { sides: 6 });
  // the cab, all of glass
  b.block(paint('#4b4641'), -4.8, 4.8, 12.4, 14.6, 11, 17.6, false).block(glass, -4.6, 4.6, 14.6, 23, 6.6, 17.2).block(cream, -5.4, 5.4, 23, 24.4, 6, 18.8);
  for (const s of [-1, 1]) {
    b.block(UNDER, s * 4.65 - 0.3, s * 4.65 + 0.3, 14.6, 23, 16.8, 17.4, false).block(UNDER, s * 4.65 - 0.3, s * 4.65 + 0.3, 14.6, 23, 11.4, 11.9, false);
    b.rect(paint('#f3ecd6', 'bare'), s * 3.6 - 0.9, s * 3.6 + 0.9, 23.3, 24.1, 18.92);
    b.rod(UNDER, [s * 4.7, 21.6, 17.1], [s * 7.4, 21.4, 18.2], 0.2, { sides: 4 }).block(UNDER, s * 7.4 - 0.7, s * 7.4 + 0.7, 19.8, 22, 18, 18.5, false);
  }
  // the ladder up to it, and the spout along the other side
  for (const x of [12.2, 15.4]) b.block(iron, 8.6, 9, 3, 13.4, x, x + 0.4, false);
  for (const v of [4.6, 7, 9.4, 11.8]) b.block(iron, 8.6, 9, v, v + 0.4, 12.6, 15.4, false);
  b.block(iron, 4.8, 9, 12.4, 13, 11.6, 16.2, false);
  b.rod(coat, [-9.6, 13, 1], [-9.6, 21.4, 1], 1.4, { sides: 8 }).rod(coat, [-9.6, 21.4, 1.4], [-9.6, 20.6, -28], 1.25, { sides: 8, casts: true });
  b.rod(UNDER, [-9.6, 20.6, -28], [-9.6, 18.6, -29.4], 1.3, { to: 1.1, sides: 8 });
  // the table in front: the knives, the screw that brings the ears to the middle, and the reel that bends them down to it
  const HALF = 19.4;
  b.block(coat, -HALF, HALF, 1.4, 8.4, 20.4, 21.4).block(coat, -HALF, HALF, 0.9, 1.6, 21.4, 28.6, false);
  for (const s of [-1, 1]) b.at(s * (HALF - 0.3), 0, 0, () => b.prism(coat, [[20.4, 0.9], [30.6, 0.9], [27, 6], [20.4, 8.4]], -0.4, 0.4, false), -Math.PI / 2);
  b.rod(iron, [-HALF + 0.8, 3.4, 23.6], [HALF - 0.8, 3.4, 23.6], 1.3, { sides: 8 });
  for (let i = 0; i < 32; i++) b.block(iron, -HALF + 1.4 + i * 1.18 - 0.16, -HALF + 1.4 + i * 1.18 + 0.16, 1, 1.4, 28.6, 29.8, false);
  const [reelV, reelW, r] = [7.2, 26.2, 3.5];
  b.rod(UNDER, [-HALF + 1, reelV, reelW], [HALF - 1, reelV, reelW], 0.4, { sides: 6 });
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + 0.2;
    const [v, w] = [reelV + r * Math.sin(a), reelW + r * Math.cos(a)];
    b.block(cream, -HALF + 1, HALF - 1, v - 0.3, v + 0.3, w - 0.3, w + 0.3, false);
    for (const u of [-HALF + 1.6, 0, HALF - 1.6]) b.rod(UNDER, [u, reelV, reelW], [u, v, w], 0.22, { sides: 4 });
  }
  for (const s of [-1, 1]) b.rod(iron, [s * (HALF - 0.6), 8, 21], [s * (HALF - 0.6), reelV, reelW], 0.4, { sides: 5 });
  // rust shows on what the ground has polished, and earth on the tyres
  b.rod(UNDER, [-10, 5.8, 6.4], [10, 5.8, 6.4], 1.2, { sides: 6 }).rod(UNDER, [-8, 4, -17], [8, 4, -17], 0.9, { sides: 6 });
  wheels(b, 12.4, 6.2, [6.4], 4.6, cream);
  wheels(b, 9.6, 4, [-17], 3, cream);
}

export const FIELDS: Kinds = {
  'wheat-west': { wheat, maize, bales },
  'combine-west': each(['#b8402f', '#4c7391'], (colour) => {
    const b = new Site().facing(Math.PI);
    combine(b, colour);
    return b;
  }),
};
