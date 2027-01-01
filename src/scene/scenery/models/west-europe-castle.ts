import { type Paint, paint } from '../../drawing/ink';
import {
  CAST_IRON, COPING, GERANIUMS, GILT, LAWN, OAK, type Point, SLATE, SLATE_EDGE, TRIM,
  arcade, battlements, beam, casement, chimney, dormer, flowerBox, shapedWall, slopes, turned, upright,
} from '../kit/europe';
import { barrel } from '../kit/europe-yard';
import { P, bush, gable, sapling } from '../kit/parts';
import { FOLK, figure } from '../kit/people';
import { type Kinds, Site, type Spot } from '../kit/site';

/**
 * A castle as over the Rhine, on a rock of its own. Everything is given as somebody sees it who stands before it: u to the right and w
 * towards them. The yard lies at the height of YARD, and whatever stands on the edge of the rock reaches further down than that.
 */

const YARD = 24;
const ROCK = paint('#a99d88', 'plain', 0.8);
const WALL = paint('#c8b68e', 'bricks');
const LIGHT = paint('#eee0c0');
const WOOD = paint('#7a4433');

/** The edge of the rock where it comes out of the ground, from the front round by the right, and where the yard ends above. */
const FOOT: readonly Point[] = [[-4, 57], [1, 44], [24, 43], [46, 43], [63, 41], [73, 30], [77, 10], [76, -12], [70, -34], [56, -50], [34, -57], [8, -58], [-20, -57], [-44, -54], [-64, -43], [-75, -22], [-77, 4], [-73, 27], [-60, 45], [-34, 55]];
const EDGE: readonly Point[] = [[-6, 41.6], [2, 41], [24, 39], [40, 36], [54, 31], [62, 22], [65, 6], [64, -12], [60, -28], [48, -41], [30, -47], [8, -49], [-20, -48], [-42, -44], [-58, -34], [-66, -18], [-67, 2], [-63, 20], [-50, 34], [-28, 41]];

/** Meadow at the foot, bare rock over it, and the ground of the yard. */
function rock(b: Site): void {
  b.facing(Math.PI);
  const n = FOOT.length * 2;
  /** One of twice as many points as are given, so far from the foot to the edge, and moved a little to look as if it had grown. */
  const at = (i: number, t: number, v: number, rough: number): Spot => {
    const mix = (points: readonly Point[], k: 0 | 1): number => (points[(i >> 1) % 20][k] + points[((i + 1) >> 1) % 20][k]) / 2;
    const wild = rough * Math.sin((i % n) * 2.6 + t * 9);
    const [u, w] = [0, 1].map((k) => mix(FOOT, k as 0 | 1) * (1 - t) + mix(EDGE, k as 0 | 1) * t);
    return [u * (1 + wild * 0.018), v + wild, w * (1 + wild * 0.018)];
  };
  b.skin(LAWN, 1, n, (i, k) => (k ? at(i, 0.3, 6.4, 1.6) : at(i, 0, 0, 0)));
  const rings: [number, number, number][] = [[0.29, 6, 1.6], [0.5, 12.6, 2], [0.86, 19.6, 1.5], [1, YARD, 0]];
  b.skin(ROCK, 3, n, (i, k) => at(i, ...rings[k]));
  upright(b, paint('#cdbd93', 'ground'), [...EDGE].reverse().map(([u, w]): Point => [u, w]), YARD - 1, YARD + 0.05);
}

/** A round tower under a pointed hat, its top floor a little wider than the rest. */
function tower(b: Site, u: number, w: number, r: number, [foot, wall, peak]: Spot, slits: readonly number[]): void {
  const sides = 14;
  b.rod(WALL, [u, foot, w], [u, wall, w], r, { to: r * 0.95, sides, open: true, casts: true });
  b.rod(COPING, [u, wall - 1.4, w], [u, wall + 0.8, w], r * 0.95, { to: r + 1, sides, open: true });
  b.rod(LIGHT, [u, wall + 0.8, w], [u, wall + 8, w], r + 1, { sides, open: true });
  b.rod(SLATE, [u, wall + 7.4, w], [u, peak, w], r + 2.3, { to: 0.01, sides, casts: true });
  b.ball(GILT, u, peak, w, 0.8, 0.8, 0.8, { round: 7, rows: 5 });
  for (const turn of slits) b.at(u, 0, w, () => {
    b.rect(OAK, -1.2, 1.2, wall + 2.2, wall + 6, r + 1.04).rect(P.glass, -0.8, 0.8, wall + 2.6, wall + 5.6, r + 1.14);
    b.block(P.dark, -0.4, 0.4, wall - 13, wall - 9, r * 0.9, r * 0.96 + 0.1, false);
  }, turn);
}

/** A pennant on a pole, which the wind takes to the right. */
function pennant(b: Site, u: number, v: number, w: number, colour: string): void {
  const cloth = paint(colour, 'plain', 0.7);
  b.rod(CAST_IRON, [u, v, w], [u, v + 9, w], 0.22, { sides: 4 });
  const flag: Spot[] = [[u, v + 5, w], [u + 8, v + 7.4, w + 0.8], [u, v + 8.8, w]];
  b.facet(cloth, flag).facet(cloth, [...flag].reverse());
}

/** A length of wall from one point to another, with battlements towards the outside, which is to the left of whoever walks along it. */
function curtain(b: Site, [u0, w0]: Point, [u1, w1]: Point, foot: number, top: number): void {
  const long = Math.hypot(u1 - u0, w1 - w0);
  b.at((u0 + u1) / 2, 0, (w0 + w1) / 2, () => {
    b.block(WALL, -long / 2, long / 2, foot, top, -3, 0);
    battlements(b, WALL, -long / 2, long / 2, top, [-1.4, 0], { low: 1.8, high: 3, tooth: 3.6 });
  }, Math.atan2(-(w1 - w0), u1 - u0));
}

/** The way up: a ramp along the front of the rock, over two arches, and a landing before the gate. */
function ramp(b: Site): void {
  const [near, far, low, steep] = [51.6, 42.6, 76, 20];
  const way = paint('#bdae8c', 'setts');
  b.facing(Math.PI, 0, 0, -near);
  arcade(b, WALL, TRIM, [steep, 50], [0, 11.6], [far - near, 0], [{ u: 28, half: 5, foot: 4.4 }, { u: 42, half: 4.4, foot: 3.6 }], { n: 8, faces: 'front' });
  b.prism(WALL, [[steep, 11.6], [50, 11.6], [50, 11.9], [steep, YARD]], far - near, 0).prism(WALL, [[50, 0], [low, 0], [low, 1], [50, 11.9]], far - near, 0);
  b.block(WALL, 0, steep, 0, YARD, far - near - 5, 0);
  // what carries the carts, and a low wall that keeps them on it
  const slab = (u0: number, v0: number, u1: number, v1: number, w0: number, w1: number, thick: number, coat: Paint): void => void b.prism(coat, [[u0, v0], [u1, v1], [u1, v1 + thick], [u0, v0 + thick]], w0, w1, false);
  slab(steep, YARD, low - 0.1, 0.4, far - near + 0.1, -1.4, 0.5, way);
  slab(0, YARD, steep + 0.3, YARD, far - near - 4.9, -1.4, 0.5, way);
  slab(steep, YARD, low + 0.3, 0.4, -1.4, 0.2, 3, COPING);
  slab(-0.2, YARD, steep, YARD, -1.4, 0.2, 3, COPING);
  slab(0, YARD, 1.4, YARD, far - near - 4.9, -1.4, 3, COPING);
}

/** The gate: a passage through a tower with a floor of timber over it, and a small turret at either corner. */
function gatehouse(b: Site): void {
  const [mid, half, front, deep, floor, eave] = [11, 9, 38, 14, 42, 52];
  b.facing(Math.PI, 0, 0, -front);
  arcade(b, WALL, TRIM, [mid - half, mid + half], [14, floor], [-deep, 0], [{ u: mid, half: 4.4, foot: 31 }], { faces: 'both', n: 8, within: WALL });
  b.block(LIGHT, mid - half - 1, mid + half + 1, floor, eave, -deep - 1, 1).block(WOOD, mid - half - 1.3, mid + half + 1.3, floor - 0.4, floor + 0.9, -deep - 1.3, 1.3, false);
  b.at(mid, 0, 1, () => {
    for (const u of [-9.5, -5, 0, 5, 9.5]) beam(b, WOOD, [u, floor + 0.9], [u, eave], 1);
    for (const v of [floor + 3.6, eave - 0.6]) beam(b, WOOD, [-10, v], [10, v], 0.9, 0.24);
    for (const u of [-2.5, 2.5]) casement(b, u, floor + 4.2, 2.8, 4.6, { panes: [2, 2], sill: null });
    for (const s of [-1, 1]) beam(b, WOOD, [s * 9.4, floor + 1], [s * 5.4, eave - 1], 0.8, 0.22);
  });
  // chains, for a bridge that has not been drawn up in three hundred years
  for (const s of [-1, 1]) b.rod(CAST_IRON, [mid + s * 5.6, 40, 0], [mid + s * 5.6, YARD + 0.6, 7], 0.24, { sides: 4 });
  b.facing(0);
  slopes(b, SLATE, [half + 2.4, eave, deep / 2 + 2.4], [4, 68, 0], -mid, -front + deep / 2, SLATE_EDGE);
  for (const s of [-1, 1]) {
    const [x, z] = [-mid + s * (half + 0.6), -front - 0.4];
    turned(b, COPING, 8, [[0.6, 36], [3.4, 41]], x, z);
    turned(b, WALL, 8, [[3.2, 41], [3.2, 55]], x, z);
    turned(b, SLATE, 8, [[4.4, 54.6], [0.01, 67]], x, z);
    b.ball(GILT, x, 67, z, 0.6, 0.6, 0.6, { round: 6, rows: 4 });
  }
}

/** The great hall, with steps up its gables, and a tower for the stairs before it. */
function hall(b: Site): void {
  const [left, right, front, back, eave, rise] = [-46, 8, -20, -40, 60, 22];
  const mid = (front + back) / 2;
  b.facing(Math.PI).block(LIGHT, left, right, 16, eave, back, front).block(COPING, left - 0.4, right + 0.4, 17, YARD + 2.4, back - 0.4, front + 0.4, false).block(TRIM, left - 0.5, right + 0.5, 42, 43, back - 0.5, front + 0.5, false);
  b.facing(0);
  gable(b, SLATE, { width: right - left - 2, depth: front - back, eave, rise, over: 0, x: -(left + right) / 2, z: -mid, thick: 0.9, verge: SLATE_EDGE, ridge: SLATE_EDGE });
  for (const [turn, u] of [[Math.PI / 2, left], [-Math.PI / 2, right]] as const) {
    b.facing(turn, -u, 0, -mid);
    const steps: Point[] = [[10.3, eave]];
    for (let i = 0; i < 5; i++) steps.push([10 - i * 2, eave + 4.6 + i * 4.6], [8 - i * 2, eave + 4.6 + i * 4.6]);
    shapedWall(b, LIGHT, TRIM, steps, -1.6, 0.2);
    for (const [x, v] of [[-4, 46], [4, 46], [0, 64]]) casement(b, x, v, 3, 6.4, { arch: 1.5, panes: [2, 2], round: TRIM, band: 0.7, sill: null, w: 0.2 });
  }
  for (const turn of [Math.PI, 0]) {
    b.facing(turn, 0, 0, turn ? -front : -back);
    const s = turn ? 1 : -1;
    for (const u of [-40, -32, -24, -4, 3.4]) {
      casement(b, s * u, 46, 3.6, 7.4, { arch: 1.8, panes: [2, 3], round: TRIM, band: 0.8, sill: null });
      if (u < -4 || !turn) casement(b, s * u, 31, 3.2, 5.6, { panes: [2, 2], round: TRIM, band: 0.7, sill: null });
    }
    for (const u of [-38, -26, 0]) dormer(b, s * u, eave + 4.4, -0.8, { wide: 5.6, high: 5, rise: 5, deep: 7, wall: LIGHT, tiles: SLATE_EDGE, window: { panes: [2, 1] } });
  }
  for (const u of [-34, -8]) chimney(b.facing(Math.PI), LIGHT, u, 72, 90, mid - 3, 3.4, 4.4, 2);

  // the stairs, and the balcony from which the lady of the house used to wave
  b.facing(0);
  const [x, z] = [14, -front - 2.6];
  turned(b, LIGHT, 8, [[5.6, YARD], [5.6, 78]], x, z);
  for (const v of [42, 60, 77]) turned(b, TRIM, 8, [[5.5, v], [6, v], [6, v + 1.2], [5.5, v + 1.2]], x, z);
  turned(b, SLATE, 8, [[5.4, 77.8], [7.4, 77.8], [5, 84], [0.01, 104]], x, z);
  b.ball(GILT, x, 104, z, 0.9, 0.9, 0.9, { round: 7, rows: 5 });
  for (const [i, v] of [[0, 32], [1, 50], [0, 66], [-1, 34], [-1, 66], [1, 66]] as const) b.facing(Math.PI + (i * Math.PI) / 4, x, 0, z).at(0, 0, 5.18, () => casement(b, 0, v, 2.4, 5, { arch: 1.2, panes: [1, 2], round: TRIM, band: 0.6, sill: null }));
  b.facing(Math.PI, x, 0, z).at(0, 0, 5.18, () => b.rect(TRIM, -2, 2, YARD, 31, 0.1).rect(WOOD, -1.5, 1.5, YARD, 30.4, 0.22));
  b.facing(Math.PI, 0, 0, -front);
  b.block(TRIM, -6, 5.4, 43.4, 44.4, 0, 3.4, false).block(OAK, -6, 5.4, 44.4, 48, 2.8, 3.4, false);
  flowerBox(b, -0.3, 47.4, 9, GERANIUMS, 3.4);
}

/** The keep, where everybody went when all the rest was lost: no door that could be reached without a ladder. */
function keep(b: Site): void {
  const [u, w, r, top] = [30, -24, 9.4, 116];
  b.facing(Math.PI);
  b.rod(WALL, [u, 14, w], [u, top, w], r, { to: r * 0.93, sides: 16, open: true, casts: true });
  b.rod(COPING, [u, top - 2, w], [u, top + 1.6, w], r * 0.93, { to: r + 1.8, sides: 16, open: true });
  b.rod(WALL, [u, top + 1.6, w], [u, top + 5, w], r + 1.8, { sides: 16, casts: true });
  for (let i = 0; i < 10; i++) b.at(u, 0, w, () => b.block(WALL, -1.7, 1.7, top + 5, top + 8.4, r + 0.3, r + 1.7, false), (i / 10) * Math.PI * 2);
  b.rod(LIGHT, [u, top + 4, w], [u, top + 12, w], 6.6, { sides: 14, open: true }).rod(SLATE, [u, top + 11.4, w], [u, top + 32, w], 8.2, { to: 0.01, sides: 14, casts: true });
  pennant(b, u, top + 31, w, '#b5402f');
  for (const turn of [-0.5, 0.9, 2.6, -2.2]) b.at(u, 0, w, () => {
    // the wall leans back a little, so that a slit higher up lies further in
    for (const v of [52, 74, 98]) b.at(0, v, r * (1 - (0.07 * (v - 14)) / (top - 14)), () => b.block(TRIM, -1, 1, 0, 5, -0.8, 0.12, false).rect(P.dark, -0.45, 0.45, 0.6, 4.4, 0.22));
    b.rect(OAK, -1, 1, top + 7, top + 10.4, 6.64).rect(P.glass, -0.6, 0.6, top + 7.4, top + 10, 6.74);
  }, turn);
}

/** The yard, and whoever is in it: a well, a lime tree, a cart, a watchman who is paid by the hour, and those who came to see him. */
function yard(b: Site): void {
  b.facing(Math.PI);
  // a house of timber against the wall
  const [left, right, back, front] = [-58, -44, -14, 12];
  b.block(WALL, left, right, 16, 36, back, front).block(LIGHT, left - 0.8, right + 0.8, 36, 47, back - 0.8, front + 0.8).block(WOOD, left - 1.1, right + 1.1, 35.4, 36.8, back - 1.1, front + 1.1, false);
  b.facing(Math.PI / 2);
  gable(b, SLATE, { width: 27.6, depth: 15.6, eave: 47, rise: 13, over: 1.2, x: -1, z: 51, thick: 0.9, wall: LIGHT, verge: SLATE_EDGE, ridge: SLATE_EDGE });
  for (const [turn, x, z, half, windows] of [[-Math.PI / 2, 43.2, 1, 13.8, [-7, 0, 7]], [Math.PI / 2, 58.8, 1, 13.8, [-7, 0, 7]], [Math.PI, 51, -12.8, 7.8, [-3, 3]]] as const) {
    b.facing(turn, x, 0, z);
    for (const s of [-1, 1]) {
      beam(b, WOOD, [s * (half - 0.5), 36.8], [s * (half - 0.5), 47], 1);
      beam(b, WOOD, [s * (half - 1), 37], [s * (half - 4), 46.4], 0.8, 0.22);
    }
    for (const v of [40, 46.5]) beam(b, WOOD, [-half, v], [half, v], 0.9, 0.24);
    for (const u of windows) casement(b, u, 41, 3, 4.4, { panes: [2, 2], sill: null, round: WOOD, band: 0.6, w: 0.2 });
  }
  b.facing(-Math.PI / 2, 44, 0, 1).rect(TRIM, -3, 3, YARD, 33, 0.1).rect(OAK, -2.4, 2.4, YARD, 32.4, 0.22);

  b.facing(Math.PI);
  // the well has a roof, so that nothing falls into it but what is meant to
  b.rod(WALL, [-24, YARD, 14], [-24, YARD + 3.4, 14], 3, { sides: 10 }).rod(P.dark, [-24, YARD + 3.4, 14], [-24, YARD + 3.5, 14], 2.2, { sides: 10 });
  for (const s of [-1, 1]) b.block(OAK, -24 + s * 2.7 - 0.3, -24 + s * 2.7 + 0.3, YARD, YARD + 11, 13.7, 14.3, false);
  b.rod(OAK, [-26.7, YARD + 7, 14], [-21.3, YARD + 7, 14], 0.4, { sides: 6 }).rod(OAK, [-24, YARD + 7, 14], [-24, YARD + 3.4, 14], 0.1, { sides: 3 });
  b.facing(0);
  gable(b, SLATE_EDGE, { width: 6.4, depth: 5, eave: YARD + 8.6, rise: 3, over: 0.8, x: 24, z: -14, thick: 0.5 });
  b.facing(Math.PI);
  sapling(b, 36, YARD, 6, 25, 7.4, paint('#7d9150', 'leaves'));
  for (const [u, w] of [[-38.6, -14.6], [-36, -15.8], [-34.6, -13]]) barrel(b, u, w, { v: YARD });
  b.block(P.timber, 34, 44, YARD + 3, YARD + 3.6, 17, 22, false);
  for (const w of [17, 22]) b.rod(OAK, [38, YARD + 2.4, w - 0.3], [38, YARD + 2.4, w + 0.3], 2.4, { sides: 10 });
  for (const [u, w, r] of [[36.4, 19.4, 1.6], [39.6, 19.6, 1.8], [42, 19.2, 1.4]]) b.ball(P.box, u, YARD + 4.4, w, r, 1.3, r, { round: 7, rows: 4, rough: 0.12 });
  figure(b, 3, 43, { top: '#a8443a', bottom: '#5c6a7a', hair: 'brown', hat: { kind: 'helmet', colour: '#9aa3a8' }, holds: 'stick' }, 0.2, YARD + 0.5);
  figure(b, 16, 46.4, { ...FOLK.father, holds: 'rucksack', held: '#b0603f' }, 2.6, YARD + 0.5);
  figure(b, -8, 14, { ...FOLK.girl }, 0.6, YARD);

  // down in the rock there is a hole, and in the hole there is somebody who has been here longer than the castle
  b.at(-26, 6, 51.6, () => {
    const mouth: Point[] = [[-3.8, -0.4], [3.8, -0.4], [3.7, 3.4], [2, 6], [-1.2, 6.6], [-3.4, 4.2]];
    b.prism(COPING, mouth.map(([u, v]): Point => [u * 1.3, (v + 0.4) * 1.2 - 0.4]), -4, 0.6, false).shape(P.dark, mouth, 0.7);
    for (const u of [-1.1, 1.1]) b.disc(GILT, u, 3.6, 0.6, 0.8, 7).rect(P.dark, u - 0.12, u + 0.12, 3.1, 4.1, 0.9);
    b.shape(paint('#6f8a55'), [[-1.9, 0.9], [1.9, 0.9], [1.3, 2.3], [-1.3, 2.3]], 0.8);
    for (const u of [-0.6, 0.6]) b.rect(P.dark, u - 0.2, u + 0.2, 1.6, 1.9, 0.9);
  }, -0.1, 0.4);
}

function castle(): Site {
  const b = new Site();
  rock(b);
  ramp(b);
  hall(b);
  keep(b);
  gatehouse(b);
  b.facing(Math.PI);
  const [west, east, north, south]: Point[] = [[-54, 24], [54, 22], [54, -28], [-54, -32]];
  curtain(b, west, [2, 32], 14, 38);
  curtain(b, [20, 32], east, 14, 38);
  curtain(b, east, north, 14, 38);
  curtain(b, north, [8, -36], 14, 38);
  curtain(b, [-46, -36], south, 14, 38);
  curtain(b, south, west, 14, 36);
  tower(b, ...west, 8.6, [8, 58, 96], [-1, 0, 1]);
  tower(b, ...east, 8, [8, 52, 86], [-0.4, 0.6, 1.6]);
  tower(b, ...north, 7, [10, 48, 78], [1.4, 2.6]);
  tower(b, ...south, 7.4, [10, 56, 88], [3.4, -1.6]);
  pennant(b, west[0], 95, west[1], '#d6a63e');
  pennant(b, east[0], 85, east[1], '#3f5f7c');
  yard(b);
  // woods round the foot of it
  b.facing(Math.PI);
  for (const [u, w, high, r] of [[-70, 38, 24, 5], [-62, 49, 19, 4.4], [-48, 53, 22, 4.6], [71, -44, 25, 5.4], [60, -53, 20, 4.6], [-70, -46, 26, 5.4], [-54, -54, 20, 4.6], [-12, -56, 17, 3.6], [22, -56, 19, 3.8]]) {
    b.rod(P.brown, [u, 0, w], [u, high * 0.25, w], r * 0.16, { sides: 5, open: true });
    for (const [k, from, to] of [[1, 0.12, 0.62], [0.68, 0.45, 1]]) b.rod(P.pine, [u, high * from, w], [u, high * to, w], r * k, { to: 0.01, sides: 8, casts: k === 1 });
  }
  for (const [u, w, r] of [[-74, 14, 4.4], [-75, -30, 4], [75, 20, 4], [74.4, -24, 4.6], [-22, 55.6, 3], [44, -55.4, 3.6], [-34, -56, 3.4]]) bush(b, u, 1.2, w, r);
  b.facing(0);
  return b;
}

export const EUROPE_CASTLE: Kinds = { 'castle-west': { '': castle } };
