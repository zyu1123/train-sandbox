import { type Paint, paint } from '../../drawing/ink';
import { IRON, ZINC, ladder, sign } from '../kit/america';
import { P } from '../kit/parts';
import { FOLK, figure } from '../kit/people';
import type { Drawing } from '../kit/sheet';
import { type Kinds, Site, type Spot, each, pick } from '../kit/site';
import { ROMAN } from '../kit/station';

/** Where it hardly ever rains: red rock, plants that keep their own water, and what is pumped out of the ground. */

const SAGE = paint('#8f9a6c', 'leaves');
const DEAD = paint('#a08a68');
const BOULDER = paint('#a85f43');

// ---------------------------------------------------------------------------
// Red rock

/** The layers of the rock from the bottom to the top, and how far up each of them goes. All that stands there is cut from the same ones. */
type Layers = readonly (readonly [to: number, coat: string])[];
const LAYERS: Layers = [[50, '#a04c36'], [52.4, '#d09a70'], [72, '#b85e40'], [74, '#cf9068'], [79, '#a8563c'], [98, '#c06a48'], [100.4, '#d39c74'], [200, '#a24f38']];
/** Where rain has run down for ten thousand years it is nearly black. */
const VARNISH = '#8b4a37';
const FLAT = paint('#cf9a70', 'plain', 0.4);
const CRACK = paint('#6f3a2c', 'bare');
const rock = (coat: string): Paint => paint(coat, 'plain', 0.4);

interface Pillar {
  u: number;
  w: number;
  r: number;
  v0: number;
  v1: number;
  seed: number;
  sides?: number;
  /** How thick it still is at its top. */
  taper?: number;
  layers?: Layers;
  /** The middle of the cliff that it is part of, and how high that is. What faces it can only be seen above that. */
  before?: readonly [u: number, w: number, v: number];
}

/** One of the pillars that a wall of rock falls apart into. */
function pillar(b: Site, { u, w, r, v0, v1, seed, sides = 6, taper = 0.86, layers = LAYERS, before }: Pillar): void {
  const at = (c: number, v: number): Spot => {
    const a = (c / sides) * Math.PI * 2 + pick(seed, 1) * 6;
    const k = r * (1 - ((1 - taper) * (v - v0)) / (v1 - v0)) * (0.84 + 0.32 * pick(seed + (c % sides) * 0.07, 2));
    return [u + k * Math.sin(a), v, w + k * Math.cos(a)];
  };
  for (let c = 0; c < sides; c++) {
    const [p, q] = [at(c, v0), at(c + 1, v0)];
    const [mu, mw] = [(p[0] + q[0]) / 2 - u, (p[2] + q[2]) / 2 - w];
    const inside = before && mu * (u - before[0]) + mw * (w - before[1]) < -0.35 * r * Math.hypot(u - before[0], w - before[1]);
    const dark = pick(seed + c * 0.31, 4) > 0.84;
    let from = inside ? before[2] : v0;
    if (from >= v1) continue;
    for (const [to, coat] of layers) {
      if (to <= from) continue;
      const end = Math.min(to, v1);
      b.facet(rock(dark && from > 52 ? VARNISH : coat), [at(c, from), at(c + 1, from), at(c + 1, end), at(c, end)]);
      if ((from = end) >= v1) break;
    }
    // where it will come apart next
    if (inside || pick(seed + c * 0.53, 6) < 0.45) continue;
    const [low, high] = [v0 + (v1 - v0) * (0.1 + 0.3 * pick(seed + c, 7)), v0 + (v1 - v0) * (0.6 + 0.34 * pick(seed + c, 8))];
    const k = 0.12 / Math.hypot(mu, mw);
    const on = (t: number, v: number): Spot => {
      const [m, n] = [at(c, v), at(c + 1, v)];
      return [m[0] + (n[0] - m[0]) * t + mu * k, v, m[2] + (n[2] - m[2]) * t + mw * k];
    };
    const t = 0.3 + 0.4 * pick(seed + c, 9);
    b.facet(CRACK, [on(t - 0.02, low), on(t + 0.04, low), on(t + 0.03, high), on(t, high)], false);
  }
  b.facet(FLAT, Array.from({ length: sides }, (_, c) => at(c, v1)));
}

/** A line round a rock: how high it lies, and how far out as a part of the lowest one. The colour is that of the rock from there up to the next. */
type Step = readonly [v: number, size: number, coat: string];

/** Thin layers that lie on each other like plates of different sizes, and a flat top. */
function ledges(b: Site, u: number, w: number, ru: number, rw: number, steps: readonly Step[], seed: number, sectors = 30): void {
  const at = (c: number, row: number): Spot => {
    const a = ((c % sectors) / sectors) * Math.PI * 2;
    const [v, size] = steps[row];
    const k = size * (1 + 0.05 * Math.sin(a * 3 + seed) + 0.09 * (pick(seed + (c % sectors) * 0.0137, 3) - 0.5) + 0.03 * (pick(seed + (c % sectors) * 0.031 + row * 0.4, 5) - 0.5));
    return [u + ru * k * Math.sin(a), v, w + rw * k * Math.cos(a)];
  };
  steps.forEach(([v, , coat], row) => b.skin(rock(coat), 1, sectors, (c, up) => (!up ? at(c, row) : row + 1 < steps.length ? at(c, row + 1) : [u, v + 0.4, w])));
}

interface Slope {
  /** Half its width and depth where it begins at the foot of the rock, and where it ends on the ground. */
  inner: readonly [number, number];
  outer: readonly [number, number];
  high: number;
  bend: number;
  seed: number;
  /** In this direction somebody has dug some of it away. */
  cove?: number;
}
interface Ground {
  /** Where it lies in a direction, from its upper end (0) to its foot (1). */
  at: (a: number, f: number) => Spot;
  /** How far a harder layer comes to light in a direction, in the upper half of it or in the lower one: from 0 to 1. */
  hard: (a: number, half: 0 | 1) => number;
}

/** The rings of a slope, from its upper end to its foot. A harder layer bulges out, and below it the slope falls off steeply. */
const RINGS: readonly (readonly [f: number, bulge: number])[] = [[0, 0], [0.1, 0.02], [0.2, 0.08], [0.225, -0.05], [0.37, 0], [0.5, 0.07], [0.525, -0.05], [0.74, 0], [1, 0]];

/** What has fallen from a rock, with ridges and gullies running down it. */
function slope({ inner, outer, high, bend, seed, cove }: Slope): Ground {
  const hard = (a: number, half: 0 | 1): number => Math.min(1, Math.max(0, 0.55 + Math.sin(a * 2 + seed + half * 2) + 0.7 * Math.sin(a * 5 + seed * (half + 2))));
  const at = (a: number, f: number): Spot => {
    const ridge = 0.5 * Math.sin(a * 7 + seed) + 0.4 * Math.sin(a * 12 + seed * 3) + 0.3 * Math.sin(a * 19 + seed * 5);
    const off = cove === undefined ? 9 : Math.atan2(Math.sin(a - cove), Math.cos(a - cove));
    const foot = 1 + 0.045 * Math.sin(a * 3 + seed) + 0.03 * Math.sin(a * 5 + seed * 2) - 0.34 * Math.exp(-((off / 0.24) ** 4));
    const far = (i: 0 | 1): number => inner[i] + (outer[i] * foot - inner[i]) * f;
    const up = (ring: number): number => {
      const [t, bulge] = RINGS[ring];
      return high * ((1 - t) ** bend + bulge * hard(a, ring < 5 ? 0 : 1)) + ridge * 3 * Math.sin(Math.PI * t) * (1 - t * 0.5);
    };
    const ring = RINGS.findIndex(([t], i) => i > 0 && t >= f) - 1;
    const part = (f - RINGS[ring][0]) / (RINGS[ring + 1][0] - RINGS[ring][0]);
    return [far(0) * Math.sin(a), Math.max(0, up(ring) * (1 - part) + up(ring + 1) * part), far(1) * Math.cos(a)];
  };
  return { at, hard };
}

/** The slope itself, lighter towards the plain. */
function talus(b: Site, { at, hard }: Ground, coats: readonly string[], ledge: string, sectors: number, seed: number): void {
  const [paints, cliff] = [coats.map((coat) => paint(coat, 'ground')), rock(ledge)];
  for (let ring = 0; ring + 1 < RINGS.length; ring++) {
    const [f0, f1] = [RINGS[ring][0], RINGS[ring + 1][0]];
    for (let s = 0; s < sectors; s++) {
      const [a0, a1] = [(s / sectors) * Math.PI * 2, ((s + 1) / sectors) * Math.PI * 2];
      const shade = Math.min(coats.length - 1, Math.max(0, Math.round(f0 * (coats.length - 0.4) + 1.4 * (pick(seed + s * 0.023, 6) - 0.5) + 0.7 * (pick(seed + s * 0.05 + ring * 0.3, 7) - 0.5))));
      const bare = f1 - f0 < 0.03 && hard((a0 + a1) / 2, ring < 4 ? 0 : 1) > 0.45;
      b.facet(bare ? cliff : paints[shade], [at(a0, f1), at(a1, f1), at(a1, f0), at(a0, f0)]);
    }
  }
}

/** Bushes that look dead for eleven months of the year, and stones that have come down, all over a slope. */
function strewn(b: Site, { at }: Ground, count: number, seed: number, keep: (a: number) => boolean = () => true): void {
  for (let i = 0; i < count; i++) {
    const a = i * 2.39996 + seed;
    if (!keep(a)) continue;
    const [u, v, w] = at(a, 0.24 + 0.7 * pick(seed + i * 0.17, 8));
    const r = 1.4 + 2.2 * pick(seed + i * 0.23, 9) ** 2;
    if (i % 5 < 3) b.ball(i % 4 === 3 ? DEAD : SAGE, u, Math.max(v + r * 0.4, r * 0.76), w, r, r * 0.76, r, { round: 7, rows: 4, rough: 0.16 });
    else b.ball(BOULDER, u, Math.max(v + r * 0.3, r), w, r * 1.2, r, r, { round: 6, rows: 4, rough: 0.2 });
  }
}

/** Somebody scratched them into the wall when nobody could write yet: a hunter, two goats, the sun, and one of those with long ears. */
const scratched = (): Drawing =>
  sign('petroglyphs', 11, 7, (pen) => {
    const pale = '#dfa983';
    pen.ground('#a9573c').ring(9, 5.4, 0.8, 0.3, pale).disc(9, 5.4, 0.25, pale);
    for (let i = 0; i < 8; i++) pen.line([[9 + 1.1 * Math.cos(i * 0.785), 5.4 + 1.1 * Math.sin(i * 0.785)], [9 + 1.5 * Math.cos(i * 0.785), 5.4 + 1.5 * Math.sin(i * 0.785)]], 0.2, pale);
    for (const [x, y] of [[4.4, 1], [7, 1.6]]) pen.line([[x, y + 1], [x + 1.6, y + 1]], 0.5, pale).line([[x + 0.1, y], [x + 0.1, y + 1]], 0.2, pale).line([[x + 1.5, y], [x + 1.5, y + 1]], 0.2, pale).line([[x + 1.6, y + 1], [x + 2, y + 1.6], [x + 1.6, y + 2.2], [x + 1.1, y + 2]], 0.2, pale);
    pen.disc(2, 4.6, 0.55, pale).line([[1.5, 4.8], [0.3, 5.6]], 0.3, pale).line([[2.5, 4.8], [3.7, 5.6]], 0.3, pale).line([[2, 4.2], [2, 2.2]], 0.5, pale).line([[0.9, 2.6], [1.2, 3.6], [2.8, 3.6], [3.2, 4.2]], 0.22, pale).line([[1.2, 0.7], [2, 2.2], [2.8, 0.7]], 0.25, pale);
  }, 10);

/** A mine that somebody gave up on: a hole in a frame of timber, a few yards of rail, and a cart. */
function mine(b: Site): void {
  const [wood, rust] = [paint('#8c6a4a'), paint('#8a5c45')];
  b.block(BOULDER, -7.4, 7.4, 0, 15, -14, -0.4).rect(P.dark, -4.4, 4.4, 0.4, 11, 0);
  for (const s of [-1, 1]) b.block(wood, s * 4.6 - 0.9, s * 4.6 + 0.9, 0.1, 11.4, -0.6, 1.2);
  b.block(wood, -7, 7, 11.4, 13.4, -0.8, 1.4).board(sign('old-mine', 9, 2.6, (pen) => pen.ground('#c9a878').text('LUCKY MULE', 4.5, 1.3, 1.5, '#5b4331', { type: 'slab', max: 8.2 }), 12), wood, 0, 13.3, 0.6, 0.4);
  for (const u of [-1.7, 1.7]) b.block(rust, u - 0.2, u + 0.2, 0.7, 1.1, 0, 13.6, false);
  for (let w = 1.2; w < 13; w += 2.4) b.block(wood, -2.8, 2.8, 0.2, 0.7, w - 0.5, w + 0.5, false);
  b.at(0, 1.1, 8, () => {
    b.at(0, 0, 0, () => b.prism(rust, [[-3, 1.6], [3, 1.6], [3.8, 5.4], [-3.8, 5.4]], -2.2, 2.2), Math.PI / 2);
    b.ball(paint('#b98a5a', 'stones'), 0, 5.2, 0, 2, 1.3, 3.2, { round: 8, rows: 4, rough: 0.12 });
    for (const s of [-1, 1]) for (const w of [-1.7, 1.7]) b.rod(IRON, [s * 1.4, 1, w], [s * 2, 1, w], 1, { sides: 8 });
  });
}

/** A butte, with a pillar beside it that has not fallen yet. */
function butte(): Site {
  const b = new Site();
  b.facing(Math.PI);
  const [U, W, TOP] = [-7, -2, 104];
  const ground = slope({ inner: [42, 29], outer: [78, 59], high: 36, bend: 1.06, seed: 1.7, cove: Math.PI });
  talus(b, ground, ['#ad6444', '#b97049', '#c17e55', '#cb8f63'], '#9c4c36', 44, 0.4);
  ledges(b, U + 1, W, 47, 34, [[30, 1.03, '#a8583d'], [37, 0.98, '#cd9268'], [37.1, 0.91, '#b4633f'], [41, 0.89, '#cd9268'], [41.1, 0.83, '#9c4c36'], [46, 0.81, '#cf9a70']], 0.8);
  // the wall: pillars side by side, no two of them the same, and what is behind them
  const count = 21;
  for (let i = 0; i < count; i++) {
    const a = ((i + 0.3 * pick(0.3 + i * 0.05, 1)) / count) * Math.PI * 2;
    const [s, c] = [Math.sin(a), Math.cos(a)];
    const out = 1 + 0.2 * (pick(0.6 + i * 0.11, 2) - 0.5);
    const [u, w] = [U + 28 * out * Math.sign(s) * Math.abs(s) ** 0.8, W + 18.6 * out * Math.sign(c) * Math.abs(c) ** 0.8];
    pillar(b, { u, w, r: 6.8 + 3.2 * pick(0.1 + i * 0.13, 3), v0: 43, v1: i % 6 === 2 ? 78 + 10 * pick(i * 0.21, 4) : TOP - 4 + 8 * pick(0.7 + i * 0.09, 5), seed: 0.2 + i * 0.037, before: [U, W, TOP] });
  }
  ledges(b, U, W, 27, 18, [[74, 1, '#b85e40'], [TOP, 1, '#cf9a70']], 0.5, 18);
  // three that stand by themselves
  for (const [u, w, r, v1, seed] of [[43, 1, 6.6, 92, 0.31], [47.6, 4.6, 5.4, 71, 0.52], [39.4, -3.6, 5.6, 58, 0.74], [-49, 5, 5.4, 60, 0.15]]) pillar(b, { u, w, r, v0: 24, v1, seed, sides: 7, taper: 0.6 });
  // an eagle has the best place of all
  b.at(42.8, 92, 1, () => {
    b.ball(DEAD, 0, 0.3, 0, 2.4, 0.9, 2.3, { round: 8, rows: 4, rough: 0.14 }).ball(paint('#5b4636'), 0, 2, 0, 0.9, 1.3, 1, { round: 7, rows: 5 }).ball(paint('#ece4d0'), 0, 3.4, 0.4, 0.55, 0.6, 0.6, { round: 6, rows: 4 }).rod(paint('#d9a441', 'bare'), [0, 3.4, 0.8], [0, 3.1, 1.4], 0.22, { to: 0.05, sides: 4 });
  });
  strewn(b, ground, 46, 0.4, (a) => Math.cos(a - Math.PI) < 0.93);
  for (const [u, w, r] of [[-22, 6, 2.2], [2, -8, 2], [8, 7, 1.6], [-14, -9, 1.8], [-6, 3, 1.4]]) b.ball(r > 1.7 ? SAGE : DEAD, u, TOP + 0.4 + r * 0.4, w, r, r * 0.76, r, { round: 7, rows: 4, rough: 0.16 });
  // a slab that has come to rest at the foot, and was found to be good for writing on
  const [u, , w] = ground.at(-0.42, 1);
  b.at(u, 0.72, w + 1, () => b.at(0, 0, 0, () => b.prism(rock('#a9573c'), [[-6.8, 0], [6.6, 0], [7, 5.8], [4.4, 8.8], [-4, 9.4], [-7, 6.2]], -3, 0).drawn(scratched(), 0, 0.9, 0.08), 0, 0.24), -0.36);
  b.at(0, 0, -42, () => mine(b), Math.PI);
  return b;
}

/** Water made the hole and has long gone. Around it only the hardest rock is left. */
function naturalArch(): Site {
  const b = new Site();
  b.facing(Math.PI);
  const ground = slope({ inner: [37, 22], outer: [79, 59], high: 17.4, bend: 1.2, seed: 3.1 });
  talus(b, ground, ['#c98a5e', '#cf9668', '#d3a076', '#cb8f63'], '#b9704b', 40, 0.7);
  ledges(b, 0, 0, 44, 27, [[14, 1.02, '#b9704b'], [19, 1, '#d6a57a'], [19.1, 0.9, '#bd7650'], [23, 0.88, '#d3a076']], 1.9, 26);
  // --- the arch: its outer line and its inner one, from the left foot over the top to the right one, and how thick it is there
  const line: readonly (readonly [number, number, number, number, number])[] = [
    [-35, 20, -16, 20, 9.6], [-36, 33, -17.4, 32, 8.6], [-31.6, 45, -19.6, 43, 6.6], [-33, 57, -19, 54, 7.4], [-30, 70, -16, 63.6, 8], [-21, 81.6, -9.6, 70.6, 7.6], [-9, 88.4, -2.4, 74, 7], [4, 90, 4, 74.6, 7.2],
    [16, 86, 10.4, 71.4, 7.6], [26, 78, 15, 65, 7.4], [31.4, 65, 18.4, 56, 6.8], [29, 51, 18.6, 47, 5.4], [29.6, 39, 17, 37, 6.2], [34, 28, 15.6, 29, 8], [35, 19, 15, 19, 9],
  ];
  const ring = (column: number, row: number): Spot => {
    const [below, above] = [line[Math.floor(row)], line[Math.ceil(row)]];
    const [ou, ov, iu, iv, d] = below.map((from, i) => from + (above[i] - from) * (row % 1));
    // the outer edge, bulging out to the front, the inner edge, and round the back
    const [k, w] = [[0.94, 0.6], [0.5, 1], [0.12, 0.62], [0.1, -0.6], [0.5, -1], [0.92, -0.6]][column % 6];
    return [iu + (ou - iu) * k, iv + (ov - iv) * k, w * d];
  };
  // both legs are cut from the same layers, and the top is the hardest of them
  const [soft, light, hard] = [rock('#b85e40'), rock('#d09a70'), rock('#a24f38')];
  const strips: readonly (readonly [from: number, to: number, coat: Paint])[] = [
    [0, 0.8, hard], [0.8, 1, light], [1, 2.5, soft], [2.5, 2.62, light], [2.62, 3.4, rock('#c06a48')], [3.4, 3.7, light], [3.7, 5, soft], [5, 9, hard],
    [9, 10.3, soft], [10.3, 10.6, light], [10.6, 11.4, rock('#c06a48')], [11.4, 11.52, light], [11.52, 13, soft], [13, 13.2, light], [13.2, 14, hard],
  ];
  for (const [from, to, coat] of strips) {
    // from one bend to the next
    const rows = [from, ...line.keys(), to].filter((row, i, all) => !i || i === all.length - 1 || (row > from && row < to));
    b.skin(coat, rows.length - 1, 6, (column, row) => ring(column, rows[row]));
  }
  for (const [u, w, r] of [[-22, 12, 2], [2, -14, 1.7], [20, 14, 2.2], [-4, 17, 1.4], [28, -10, 1.6]]) b.ball(r > 1.8 ? SAGE : r > 1.5 ? BOULDER : DEAD, u, 23 + r * 0.5, w, r, r * 0.76, r, { round: 7, rows: 4, rough: 0.16 });
  // --- a pillar that carries its own hat, and a family of smaller ones
  const low: Layers = [[14, '#b9704b'], [16, '#d6a57a'], [27, '#b85e40'], [29, '#d09a70'], [200, '#a04c36']];
  pillar(b, { u: -58, w: -8, r: 7.4, v0: 0, v1: 34, seed: 0.13, sides: 8, taper: 0.42, layers: low });
  b.ball(rock('#b0573b'), -57.6, 40, -8, 8.4, 6.6, 7.4, { round: 9, rows: 6, casts: true, rough: 0.12 });
  for (const [u, w, r, v1, seed] of [[55, -6, 6.4, 40, 0.61], [60.6, 2, 5, 29, 0.27], [51, 3.6, 4.6, 24, 0.83]]) {
    pillar(b, { u, w, r, v0: 0, v1, seed, sides: 7, taper: 0.5, layers: low });
    b.ball(rock('#c98a62'), u, v1 + r * 0.24, w, r * 0.74, r * 0.4, r * 0.7, { round: 8, rows: 4, casts: true, rough: 0.12 });
  }
  strewn(b, ground, 34, 0.9);
  // whoever has come so far wants a picture of it, with somebody in it
  const [u, v, w] = ground.at(0.14, 0.6);
  figure(b, u, w, { ...FOLK.photographer, hat: { kind: 'brim', colour: '#c9ae74' } }, Math.PI - 0.1, v - 0.2);
  figure(b, 3, 10, { ...FOLK.mother, holds: undefined, hat: { kind: 'brim', colour: '#ece2ca' } }, 0.1, 23.2);
  return b;
}

// ---------------------------------------------------------------------------
// Cacti

const [GREEN, FURROW] = [paint('#7b9159'), paint('#5f7547', 'bare', 0.5)];
const BLOSSOM = paint('#efe3c0', 'bare');

/** A stem with furrows down it, through points that say where its middle is and how thick it is there. Its top is round. */
function stem(b: Site, line: readonly (readonly [u: number, v: number, w: number, r: number])[], furrows: number): void {
  for (let i = 0; i + 1 < line.length; i++) {
    const [[u, v, w, r], [u1, v1, w1, r1]] = [line[i], line[i + 1]];
    b.rod(GREEN, [u, v, w], [u1, v1, w1], r, { to: r1, sides: 10, open: true, casts: true });
    if (i) b.ball(GREEN, u, v, w, r, r, r, { round: 10, rows: 4 });
    // only what stands upright shows them
    if (Math.hypot(u1 - u, w1 - w) > 0.3) continue;
    for (let k = 0; k < furrows; k++) {
      const [s, c] = [Math.sin((k / furrows) * Math.PI * 2), Math.cos((k / furrows) * Math.PI * 2)];
      b.rod(FURROW, [u + r * 0.97 * s, v, w + r * 0.97 * c], [u1 + r1 * 0.97 * s, v1, w1 + r1 * 0.97 * c], 0.09, { sides: 3, open: true });
    }
  }
  const [u, v, w, r] = line[line.length - 1];
  b.ball(GREEN, u, v, w, r, r * 1.15, r, { round: 10, rows: 6 });
}

/** An arm leaves the trunk at a height, bends, and grows upwards. */
const arm = (b: Site, turn: number, v: number, out: number, top: number, r: number): Site =>
  b.at(0, 0, 0, () => stem(b, [[0, v, 0, r * 0.7], [0, v + 0.2, out - 1.2, r * 0.82], [0, v + 1.5, out, r * 0.95], [0, top, out, r * 0.86]], 6), turn);

type Cactus = 'saguaro' | 'old' | 'young' | 'pears';

/** One of them grows an inch in its first ten years, and its first arm after seventy. */
function cactus(look: Cactus): Site {
  const b = new Site();
  b.facing(Math.PI);
  if (look === 'pears') {
    const [pad, red] = [paint('#86a06a'), paint('#b8434a')];
    const pads: [number, number, number, number, number, number][] = [
      [0, 1.3, 0, 2.3, -0.5, 0.1], [-2.7, 1.1, 0.9, 1.9, -0.1, 0.2], [2.7, 1.1, 0.4, 2, -0.9, 0.2], [0.7, 0.9, 2.5, 1.7, -0.3, -0.3], [-0.6, 1, -2.4, 1.9, -0.7, 0.3],
      [-1.7, 4.8, 0.1, 1.8, -0.2, 0.2], [1.5, 5, -0.2, 1.9, -0.8, 0.1], [-4, 4.1, 1.1, 1.4, 0, 0.1], [4, 4.3, 0.3, 1.5, -0.9, 0], [-0.1, 8.4, -0.1, 1.6, -0.5, 0.1], [2.6, 8.3, -0.3, 1.3, -0.6, 0],
    ];
    for (const [u, v, w, r, turn, lean] of pads) {
      b.at(u, v, w, () => {
        b.ball(pad, 0, r * 0.5, 0, r * 0.86, r * 1.14, r * 0.3, { round: 9, rows: 6, casts: true });
        if (v > 4) for (const s of [-0.5, 0.1, 0.6]) b.ball(red, s * r, r * 1.5 - Math.abs(s) * 0.5, 0, 0.36, 0.55, 0.34, { round: 5, rows: 3 });
      }, turn, lean * 0.4);
    }
    return b;
  }
  const [high, r] = { saguaro: [27, 1.8], old: [30, 2], young: [16, 1.7] }[look];
  stem(b, [[0, -0.4, 0, r * 0.76], [0, high * 0.2, 0, r * 0.84], [0, high * 0.6, 0, r], [0, high, 0, r * 0.76]], 9);
  if (look === 'saguaro') {
    arm(b, 1.7, 9.4, 4.5, 20, 1.15);
    arm(b, -1.3, 13.4, 4.3, 18.4, 1.05);
  }
  if (look === 'old') for (const [turn, v, out, top, thick] of [[1.5, 8, 4.8, 18, 1.2], [-1.4, 11.4, 4.8, 24.6, 1.2], [0.3, 14.6, 4.4, 20, 1.05], [2.9, 9.4, 4.4, 15.4, 1.1], [-2.5, 17, 4, 22, 0.95]]) arm(b, turn, v, out, top, thick);
  if (look === 'young') arm(b, 1.9, 8.6, 3, 10.6, 0.8);
  // in May each of them wears a wreath
  for (let i = 0; i < 6; i++) b.ball(BLOSSOM, r * 0.56 * Math.sin(i * 1.05), high + r * 0.6, r * 0.56 * Math.cos(i * 1.05), 0.34, 0.3, 0.34, { round: 5, rows: 3 });
  // and an owl or a woodpecker lives in it
  if (look !== 'young') b.at(0, 0, 0, () => b.disc(P.dark, 0, high * 0.76, 0.55, r * 0.98, 8), -0.45);
  return b;
}

// ---------------------------------------------------------------------------
// Oil

/** It nods day and night, and nobody looks at it: a beam with a counterweight at one end and the head of a horse at the other. */
function oilPump(): Site {
  const b = new Site();
  const [X, Z] = [23, 9];
  const [black, orange, slab, rust] = [paint('#4c5654'), paint('#cf7a3c'), paint('#bcb09a'), paint('#8f5a44')];
  b.facing(Math.PI).block(paint('#c4a67c', 'ground'), -X, X, 0, 0.5, -Z, Z, false).at(14, 0.55, 0.6, () => b.disc(paint('#7d6a55', 'paper'), 0, 0, 4.6, 0, 12), 0, Math.PI / 2);
  b.block(slab, -19, 11, 0.5, 1.6, -4.4, 4.4, false);
  for (const s of [-1, 1]) b.block(black, -18.4, 10.6, 1.6, 2.8, s * 3 - 0.6, s * 3 + 0.6, false);

  // --- the post that carries the beam: four legs, and a ladder up it
  const top = 27.6;
  for (const s of [-1, 1]) b.rod(black, [8.6, 2.8, s * 3.4], [3.6, top, s * 1.1], 0.55, { sides: 5, casts: true }).rod(black, [0.4, 2.8, s * 3.4], [3, top, s * 1.1], 0.5, { sides: 5, casts: true }).rod(black, [7.3, 9.2, s * 2.8], [1.1, 9.2, s * 2.8], 0.3, { sides: 4 });
  for (const [u, v, w] of [[7.3, 9.2, 2.8], [6, 15.6, 2.25]]) b.rod(black, [u, v, -w], [u, v, w], 0.3, { sides: 4 });
  b.at(8.4, 0, 0, () => ladder(b, black, 0, 2.6, 26, 0.7, -4.4, 1.6), Math.PI / 2);
  b.block(black, 1.8, 4.8, top - 0.6, top + 1, -1.7, 1.7, false);

  // --- the beam, at an angle, with the head of the horse. Somebody has given it an eye
  b.at(3.3, top + 1.4, 0, () => {
    const tilt = 0.12;
    const on = (u: number, v: number): [number, number] => [u * Math.cos(tilt) - v * Math.sin(tilt), u * Math.sin(tilt) + v * Math.cos(tilt)];
    b.prism(black, [on(-16.6, -0.2), on(12.4, -0.2), on(12.4, 2.8), on(-16.6, 2.4)], -0.9, 0.9);
    const name = sign('oil-beam', 13, 1.9, (pen) => pen.ground('#4c5654').text(`${ROMAN} OIL`, 6.5, 0.95, 1.45, '#e0c9a0', { type: 'latin', max: 12, apart: 0.16 }), 13);
    // on the front it follows the beam, and so it does on the back
    const [lower, upper] = [on(-10, 0.2), on(3, 0.2)];
    const [far, near] = [on(3, 2.1), on(-10, 2.1)];
    b.facet(black, [[...lower, 0.96], [...upper, 0.96], [...far, 0.96], [...near, 0.96]], false, name).facet(black, [[...upper, -0.96], [...lower, -0.96], [...near, -0.96], [...far, -0.96]], false, name);
    b.prism(orange, [[11.4, -7.4], [13.6, -8.6], [15.2, -3.6], [15.5, 1.2], [14.6, 6], [12.6, 6.2], [11.2, 3.4]], -1.2, 1.2);
    for (const s of [0, Math.PI]) b.at(13.4, 2.8, 0, () => b.disc(paint('#efe6cf', 'bare'), 0, 0, 0.95, 1.26, 10).disc(P.dark, s ? -0.25 : 0.25, -0.15, 0.45, 1.34, 8), s);
    for (const s of [-1, 1]) b.prism(orange, [[11.6, 5.6], [12.8, 6], [11.4, 8.4]], s * 0.8 - 0.25, s * 0.8 + 0.25, false);
    for (const s of [-0.7, 0.7]) b.rod(IRON, [15.4, 0, s], [15.4, -14.4, s], 0.13, { sides: 3 });
    b.block(rust, 14.7, 16.1, -15.2, -14.2, -1, 1, false).rod(ZINC, [15.4, -14.6, 0], [15.4, -25, 0], 0.26, { sides: 5 });
  });
  // the well: a stack of valves, and a pipe that leads away
  b.rod(rust, [18.7, 0.5, 0], [18.7, 4.6, 0], 0.9, { sides: 8 }).rod(rust, [18.7, 3, -1.6], [18.7, 3, 1.6], 0.6, { sides: 7 }).rod(rust, [18.7, 1.4, 0], [18.7, 1.4, 8.4], 0.36, { sides: 6 }).rod(orange, [18.7, 3, 1.6], [18.7, 3, 1.9], 1, { sides: 9 });

  // --- what drives it: a gearbox, two cranks with heavy weights, and a motor
  b.prism(black, [[-13.4, 2.8], [-4.6, 2.8], [-5.8, 11], [-12.2, 11]], -2, 2).block(black, -12.6, -5.4, 11, 14.2, -2.2, 2.2).rod(IRON, [-9, 12.6, -4], [-9, 12.6, 4], 0.7, { sides: 7 });
  for (const s of [-1, 1]) {
    const [w0, w1] = [s * 3.3 - 0.6, s * 3.3 + 0.6];
    b.prism(black, [[-10, 11.8], [-3.2, 8.6], [-1.6, 12], [-9, 14]], w0, w1).prism(orange, [[-3.2, 8.6], [0.4, 6.8], [2, 11.4], [-1.6, 12]], w0, w1);
    b.rod(black, [-14, 13.4, s * 4.3], [-13.2, top - 1, s * 1.8], 0.42, { sides: 5 }).prism(black, [[-15, 12.4], [-9.4, 11.6], [-8.6, 13.4], [-14, 14.8]], w0, w1, false).rod(IRON, [-14, 13.5, s * 3.2], [-14, 13.5, s * 4.6], 0.6, { sides: 7 });
  }
  b.rod(IRON, [-13.2, top - 1, -2.2], [-13.2, top - 1, 2.2], 0.5, { sides: 6 }).block(black, -13.8, -12.6, top - 1, top + 0.4, -0.7, 0.7, false);
  b.rod(paint('#8d938c'), [-19.2, 5, -1.4], [-19.2, 5, 1.8], 1.7, { sides: 9 }).block(black, -20.6, -17.8, 1.6, 3.6, -1.3, 1.7, false);
  b.at(0, 0, 2.6, () => b.prism(rust, [[-20.4, 3.8], [-18.4, 3.4], [-8.6, 8], [-8, 11], [-10, 12.4], [-20.2, 6.6]], -0.3, 0.3, false));

  // --- a railing of old pipe round it, a warning, and a crow that does not care
  for (const s of [-1, 1]) {
    for (const v of [2.6, 4.8]) b.rod(rust, [-22, v, s * 8], [s > 0 ? 11 : 22, v, s * 8], 0.2, { sides: 4 });
    for (const u of s > 0 ? [-22, -11, 0, 11] : [-22, -11, 0, 11, 22]) b.rod(rust, [u, 0.5, s * 8], [u, 5.4, s * 8], 0.26, { sides: 4 });
  }
  for (const v of [2.6, 4.8]) b.rod(rust, [-22, v, -8], [-22, v, 8], 0.2, { sides: 4 });
  b.board(sign('keep-off', 6, 3.6, (pen) => pen.ground('#dcb450').frame(0.15, 5.85, 0.15, 3.45, 0.2, '#4a4641').text('DANGER', 3, 2.4, 1.3, '#4a4641', { type: 'poster', max: 5 }).text('STARTS BY ITSELF', 3, 1.1, 0.7, '#4a4641', { type: 'latin', max: 5.2 }), 14), IRON, -5.4, 2, 8.2, 0.3);
  b.at(-7, top + 2.7, 0, () => b.ball(P.dark, 0, 0.6, 0, 1, 0.65, 0.55, { round: 6, rows: 4 }).ball(P.dark, 0.9, 1.3, 0, 0.42, 0.42, 0.38, { round: 5, rows: 3 }));
  return b;
}

export const AMERICAN_DESERT: Kinds = {
  'mesa-west': { butte, arch: naturalArch },
  'cactus-west': each(['saguaro', 'old', 'young', 'pears'], cactus),
  'oil-pump-west': { '': oilPump },
};
