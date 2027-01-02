import { RIVER_BEND, RIVER_WIDTH } from '../../../core/scenery';
import { type Paint, paint } from '../../drawing/ink';
import { here } from '../kit/country';
import { P, bars, bush, sapling } from '../kit/parts';
import { FOLK, figure } from '../kit/people';
import { drawing } from '../kit/sheet';
import { INKS } from '../kit/shell';
import { type Kinds, Site, type Spot, each } from '../kit/site';
import { TOWN } from '../kit/town';

/** Rivers, a pond, hills, rocks, the light on the coast, and boats. */

const WATER = paint('#93b0b2', 'water', 0.8);
const RIPPLE = paint('#b9cbc4', 'water', 0.5);
const DEEP = paint('#86a5a9', 'water', 0.8);
const GRASS = paint('#a5a869', 'lawn');
const SAND = paint('#cfbe96', 'ground');
const STONE = paint('#a49c8c');
const MOSS = paint('#8f9468', 'stones');

const LEVEL = 0.4;

// ---------------------------------------------------------------------------
// Rivers

/** A way for water to go: `t` runs from 0 to 1 along it, `s` across it, positive towards the back. */
interface Course {
  long: number;
  at: (t: number, s: number, v: number) => Spot;
}

const straight = (long: number): Course => ({ long, at: (t, s, v) => [(t - 0.5) * long, v, s] });

/** A quarter turn round the corner of the square that it lies in. */
const bend = (size: number, radius: number): Course => ({
  long: (radius * Math.PI) / 2,
  at: (t, s, v) => [-size / 2 + (radius - s) * Math.sin((t * Math.PI) / 2), v, size / 2 - (radius - s) * Math.cos((t * Math.PI) / 2)],
});

/** Water between two banks. Its ends are alike, so that one length runs on into the next. */
function river(course: Course): Site {
  const b = new Site();
  const { long, at } = course;
  const HALF = RIVER_WIDTH / 2;
  const n = Math.round(long / 6);
  // the water's edge wanders, but not at the ends
  const edge = (t: number, side: number): number => 21.6 + (1.8 * Math.sin(t * long * 0.075 + side * 1.7) + 0.9 * Math.sin(t * long * 0.19 + side)) * Math.sin(Math.PI * t);
  const lay = (coat: Paint, s0: (t: number) => number, v0: number, s1: (t: number) => number, v1: number): void => {
    for (let i = 0; i < n; i++) {
      const [t0, t1] = [i / n, (i + 1) / n];
      b.facet(coat, [at(t0, s1(t0), v1), at(t1, s1(t1), v1), at(t1, s0(t1), v0), at(t0, s0(t0), v0)], false);
    }
  };
  lay(WATER, (t) => -edge(t, -1) - 0.6, LEVEL, (t) => edge(t, 1) + 0.6, LEVEL);
  // the middle, where the river is deep
  lay(DEEP, (t) => -edge(t, -1) * 0.42, LEVEL + 0.03, (t) => edge(t, 1) * 0.42, LEVEL + 0.03);
  for (const side of [-1, 1]) {
    const band = (coat: Paint, inner: (t: number) => number, v0: number, outer: (t: number) => number, v1: number): void =>
      side > 0 ? lay(coat, inner, v0, outer, v1) : lay(coat, (t) => -outer(t), v1, (t) => -inner(t), v0);
    const [e, top] = [(t: number) => edge(t, side), 25.4];
    band(SAND, e, LEVEL - 0.1, (t) => e(t) + 1.5, 1.2);
    band(GRASS, (t) => e(t) + 1.5, 1.2, () => top + 1.6, 2);
    band(GRASS, () => top + 1.6, 2, () => HALF, 0);
  }
  // ripples, long and thin, and a stone here and there with grass behind it
  const spots = Math.round(long / 8);
  for (let i = 0; i < spots; i++) {
    const [t, s, half] = [(i + 0.5) / spots, ((i * 11) % 31) - 15, 2.6 + ((i * 5) % 4)];
    const p = (k: number, w: number): Spot => at(Math.min(0.985, Math.max(0.015, t + (k * half) / long)), s + w, LEVEL + 0.06);
    b.facet(RIPPLE, [p(-1, 0), p(-0.4, 0.42), p(0.4, 0.42), p(1, 0), p(0.4, -0.3), p(-0.4, -0.3)], false);
  }
  const stones = Math.round(long / 17);
  for (let i = 0; i < stones; i++) {
    const [t, side] = [(i + 0.6) / stones, i % 2 ? 1 : -1];
    const [x, , z] = at(Math.min(0.94, t), side * (edge(t, side) - 0.4), 0);
    const r = 1.2 + (i % 3) * 0.5;
    b.ball(STONE, x, 0.7, z, r, r * 0.7, r * 0.85, { round: 7, rows: 4, rough: 0.12 });
    const [gx, , gz] = at(Math.min(0.96, t + 0.03), side * (edge(t, side) + 1.6), 0);
    for (let k = 0; k < 4; k++) b.rod(GRASS, [gx + (k - 1.5) * 0.5, 0.4, gz + (k % 2) * 0.5], [gx + (k - 1.5) * 1.1, 4.4 - Math.abs(k - 1.5) * 0.6, gz + (k % 2) * 0.9], 0.34, { to: 0.06, sides: 4 });
  }
  return b;
}

/** Still water with water lilies, and planks to sit on and let the legs hang. */
function pond(): Site {
  const b = new Site();
  const n = 30;
  const ring = (k: number, v: number): Spot[] => Array.from({ length: n }, (_, i): Spot => {
    const a = (i / n) * Math.PI * 2;
    const r = 1 + 0.05 * Math.sin(a * 3 + 0.6) + 0.035 * Math.sin(a * 5 + 2) - 0.085;
    // rather a rounded oblong than an oval
    const c = Math.sign(Math.cos(a)) * Math.abs(Math.cos(a)) ** 0.82;
    const s = Math.sign(Math.sin(a)) * Math.abs(Math.sin(a)) ** 0.82;
    return [54.6 * r * k * c, v, 39.6 * r * k * s];
  });
  const loft = (coat: Paint, outer: Spot[], inner: Spot[]): void => {
    for (let i = 0; i < n; i++) b.facet(coat, [outer[(i + 1) % n], outer[i], inner[i], inner[(i + 1) % n]], false);
  };
  const [foot, top, shore, brim] = [ring(1, 0), ring(0.95, 2), ring(0.88, 1.2), ring(0.855, LEVEL - 0.1)];
  loft(GRASS, foot, top);
  loft(GRASS, top, shore);
  loft(SAND, shore, brim);
  b.facet(WATER, [...ring(0.87, LEVEL)].reverse(), false).facet(DEEP, [...ring(0.5, LEVEL + 0.03)].reverse(), false);
  for (const [x, z, half] of [[-8, -16, 5], [14, -10, 4], [-20, 6, 6], [4, 10, 5], [24, 14, 4], [-6, 22, 4]]) b.facet(RIPPLE, [[x - half, 0.47, z], [x - half * 0.4, 0.47, z + 0.42], [x + half * 0.4, 0.47, z + 0.42], [x + half, 0.47, z], [x + half * 0.4, 0.47, z - 0.3], [x - half * 0.4, 0.47, z - 0.3]], false);
  // lily pads, each with a notch, and flowers on a few of them
  const [pad, bloom, heart] = [paint('#7f9152', 'bare', 0.7), paint('#e3b3b5', 'bare'), paint('#e6c04e', 'bare')];
  for (let i = 0; i < 17; i++) {
    const [side, a] = [i < 10 ? -1 : 1, i * 2.4];
    const [x, z] = [side * 32 + (side < 0 ? 9 : 5.4) * Math.sqrt((i % 10) / 9) * Math.cos(a), side * 14 + (side < 0 ? 9 : 6) * Math.sqrt((i % 10) / 9) * Math.sin(a)];
    const r = 1.4 + (i % 3) * 0.4;
    const edge = Array.from({ length: 9 }, (_, k): Spot => [x + r * Math.cos(a - 0.35 - k * 0.69), 0.62, z + r * Math.sin(a - 0.35 - k * 0.69)]);
    b.facet(pad, [[x, 0.62, z], ...edge], false);
    if (i % 4) continue;
    for (let k = 0; k < 6; k++) b.rod(bloom, [x, 0.7, z], [x + 1.1 * Math.cos(k * 1.047), 1.7, z + 1.1 * Math.sin(k * 1.047)], 0.25, { to: 0.42, sides: 5 });
    b.ball(heart, x, 1.4, z, 0.4);
  }
  // a jetty of planks
  b.facing(Math.PI);
  for (let i = 0; i < 9; i++) b.block(P.timber, 15, 23, 2.6, 3.2, 14.6 + i * 2.5, 16.8 + i * 2.5, false);
  for (const u of [15.6, 22.4]) b.block(P.brown, u - 0.35, u + 0.35, 1.9, 2.6, 14.6, 36.8, false);
  for (const u of [15.6, 22.4]) for (const w of [15.4, 25, 34]) b.rod(P.brown, [u, 0, w], [u, w < 20 ? 6 : 3, w], 0.6, { sides: 6 });
  figure(b, 19, 15.6, { ...FOLK.father, sits: true }, Math.PI, 3.2);
  b.rod(P.brown, [17.4, 6.6, 14.4], [15.6, 11, 1], 0.16, { sides: 4 }).rod(P.white, [15.6, 11, 1], [15.4, 0.5, -1], 0.05, { sides: 3 });
  for (const [u, w, r] of [[-40, 24, 2.6], [-36, 27.6, 1.8], [30, -29, 2.4], [35, -26, 1.7], [-8, -33.4, 2]]) b.ball(STONE, u, 0.8, w, r, r * 0.7, r * 0.85, { round: 8, rows: 5, rough: 0.12 });
  // irises along the far bank
  const [leaf, iris] = [paint('#7b8c4a', 'bare', 0.8), paint('#8a7fae', 'bare')];
  for (let i = 0; i < 14; i++) {
    const [u, w] = [-32 + i * 3.4 + (i % 3) * 0.6, -31.6 - Math.sin(i * 0.5) * 1.2];
    for (const lean of [-0.9, 0, 1]) b.rod(leaf, [u, 0, w], [u + lean, 6 - Math.abs(lean), w + (i % 2) * 0.6], 0.36, { to: 0.08, sides: 4 });
    if (i % 2 === 0) b.rod(leaf, [u + 0.4, 0, w], [u + 0.4, 6.8, w], 0.2, { sides: 4 }).ball(iris, u + 0.4, 7.4, w, 0.95, 0.8, 0.95, { round: 6, rows: 4 });
  }
  return b;
}

// ---------------------------------------------------------------------------
// Hills and rocks

type HillLook = 'woods' | 'autumn' | 'shrine';

/** A hill with woods all over it, as they stand between the villages; one has a stair up to a little shrine. */
function hill(look: HillLook): Site {
  const b = new Site();
  const HIGH = 50;
  // how far a spot is from the middle, as a part of the way to the foot
  const out = (x: number, z: number): number => {
    const a = Math.atan2(z / 60, x / 80);
    return Math.hypot(x / 80, z / 60) / (1 + 0.045 * Math.sin(a * 3 + 1) + 0.03 * Math.sin(a * 5));
  };
  const high = (x: number, z: number): number => {
    const f = Math.min(1, out(x, z));
    return HIGH * (0.5 + 0.5 * Math.cos(Math.PI * f)) ** 0.9 + 4 * Math.sin(x * 0.07 + 1) * Math.cos(z * 0.09) * f * (1 - f) * 4;
  };
  const [green, light] = [paint('#949d5e', 'lawn'), paint('#a0a465', 'lawn')];
  const [rings, sectors] = [9, 30];
  const spot = (ring: number, sector: number): Spot => {
    const a = (sector / sectors) * Math.PI * 2;
    const f = ring / rings;
    const far = 1 + 0.045 * Math.sin(a * 3 + 1) + 0.03 * Math.sin(a * 5);
    const [x, z] = [80 * f * far * Math.cos(a), 60 * f * far * Math.sin(a)];
    return [x, ring === rings ? 0 : high(x, z), z];
  };
  for (let ring = 0; ring < rings; ring++) {
    for (let s = 0; s < sectors; s++) {
      const coat = ring > 6 || (ring > 3 && (ring * 5 + s) % 7 < 3) ? light : green;
      const [a, c, d, e] = [spot(ring + 1, s + 1), spot(ring + 1, s), spot(ring, s), spot(ring, s + 1)];
      if (ring) b.facet(coat, [a, c, d, e]);
      else b.facet(coat, [a, c, d]);
    }
  }
  // trees, further apart towards the foot, and none on the stair
  const leaves = look === 'autumn' ? ['#b3502f', '#c9853a', '#d3a845', '#8f8f4c', '#a8622f'] : ['#6b7c42', '#7b8a4b', '#5f7040', '#84914f'];
  const stands = 56;
  b.facing(0);
  for (let i = 0; i < stands; i++) {
    const [a, f] = [i * 2.39996, 0.92 * Math.sqrt((i + 0.6) / stands)];
    const far = 1 + 0.045 * Math.sin(a * 3 + 1) + 0.03 * Math.sin(a * 5);
    const [x, z] = [80 * f * far * Math.cos(a), 60 * f * far * Math.sin(a)];
    if (look === 'shrine' && Math.abs(x) < 9 && z < 11) continue;
    const v = high(x, z) - 1;
    const tall = 15 + ((i * 7) % 5) * 1.7;
    if (i % 3 === 1) {
      const needles = paint(look === 'autumn' ? '#66774a' : ['#56693f', '#4f6640'][i % 2], 'needles');
      b.rod(P.timber, [x, v, z], [x, v + 5, z], 0.9, { sides: 6 });
      for (let k = 0; k < 3; k++) b.rod(needles, [x, v + 3.4 + k * tall * 0.26, z], [x, v + 3.4 + tall * (0.42 + k * 0.28), z], 5.4 - k * 1.2, { to: 0.1, sides: 8, casts: true });
    } else sapling(b, x, v, z, tall * 0.92, 5.4 + ((i * 3) % 4) * 0.7, paint(leaves[(i * 3 + 1) % leaves.length], 'leaves'));
  }
  if (look === 'shrine') {
    b.facing(Math.PI);
    const steps = 22;
    const from = 57;
    for (let i = 0; i < steps; i++) {
      const [w0, w1] = [from - (i * (from - 5)) / steps, from - ((i + 1) * (from - 5)) / steps];
      const v = high(0, -(w0 + w1) / 2) + 0.7;
      b.block(STONE, -3.6, 3.6, Math.max(0, v - 3.6), v, w1, w0, false);
      if (i % 4 === 1) for (const s of [-1, 1]) b.rod(P.brown, [s * 4.2, v - 3.4, w0], [s * 4.2, v + 5, w0], 0.35, { sides: 5 });
    }
    const [red, black] = [paint('#bf4a2f'), paint('#403a35')];
    for (const [w, k] of [[54, 1], [30, 0.86], [17, 0.76]]) {
      b.at(0, high(0, -w), w, () => {
        for (const s of [-1, 1]) b.rod(red, [s * 5.4 * k, -1, 0], [s * 5 * k, 14 * k, 0], 0.75 * k, { sides: 7, casts: true }).rod(black, [s * 5.4 * k, -1, 0], [s * 5.4 * k, 1.4 * k, 0], 1.05 * k, { sides: 8 });
        b.block(red, -6.4 * k, 6.4 * k, 10.4 * k, 11.4 * k, -0.45, 0.45, false).block(red, -7.6 * k, 7.6 * k, 14 * k, 15.2 * k, -0.7, 0.7).block(black, -8 * k, 8 * k, 15.2 * k, 16 * k, -1, 1, false);
      });
    }
    const top = high(0, 0) - 0.4;
    b.block(STONE, -8, 8, top - 3, top + 1, -6, 6);
    b.at(0, top + 1, 0, () => {
      b.block(paint('#7a5b42'), -4, 4, 0, 8, -3.4, 3).rect(P.dark, -2, 2, 1, 6.4, 3.05);
      bars(b, red, -2, 2, 1, 6.4, 3.15, 4, 0.25);
      const roof = paint('#7fa08c', 'planks');
      b.facet(roof, [[-5.4, 7.4, 6], [5.4, 7.4, 6], [5.4, 12.4, -0.4], [-5.4, 12.4, -0.4]]).facet(roof, [[5.4, 7.4, -5.6], [-5.4, 7.4, -5.6], [-5.4, 12.4, -0.4], [5.4, 12.4, -0.4]]).facet(P.brown, [[5.4, 7.2, 6], [-5.4, 7.2, 6], [-5.4, 12.2, -0.4], [5.4, 12.2, -0.4]]);
      for (const s of [-1, 1]) b.facet(P.ivory, s > 0 ? [[4, 8, 3], [4, 8, -3.4], [4, 12, -0.4]] : [[-4, 8, -3.4], [-4, 8, 3], [-4, 12, -0.4]]);
    });
  } else {
    b.facing(Math.PI);
    for (const [u, w, r] of [[-30, 40, 3.4], [-38, 33, 2.4], [-24, 45, 2]]) b.ball(STONE, u, high(-u, -w) + 0.6, w, r, r * 0.8, r * 0.9, { round: 8, rows: 5, rough: 0.14, casts: true });
  }
  for (const [u, w] of [[60, 34], [-64, 26], [48, -44], [-50, -42], [22, 55]]) bush(b, u, high(-u, -w), w, 2.6);
  return b;
}

/** Boulders with moss on them, for a garden, a bank or the middle of a river. */
function rocks(look: 'grey' | 'mossy' | 'red'): Site {
  const b = new Site();
  const coat = { grey: paint('#a39b8d'), mossy: MOSS, red: paint('#a9816a') }[look];
  const lot = { grey: [[-3, 1, 7, 9.4], [6, 3, 4.6, 5.4], [1.4, -7, 3.6, 3.4], [-8.6, 6, 2.4, 2]], mossy: [[1, 0, 8, 7], [-7.4, 3.4, 3.8, 4], [7.6, -4.4, 3.4, 3], [4, 8.4, 2.6, 2]], red: [[-2, -2, 6, 12], [4.6, 1.4, 5, 7.4], [-5, 6, 4, 4], [8, 7, 2.2, 1.8]] }[look];
  for (const [u, w, r, high] of lot) b.ball(coat, u, high * 0.3, w, r, high * 0.78, r * 0.84, { round: 8, rows: 6, casts: true, rough: 0.17 });
  if (look === 'mossy') for (const [u, w] of [[-3, 7], [6, 5]]) for (let k = 0; k < 5; k++) b.rod(GRASS, [u + k * 0.5, 0, w], [u + (k - 1.4) * 0.9, 4 - Math.abs(k - 2) * 0.5, w + (k % 2)], 0.3, { to: 0.06, sides: 4 });
  return b;
}

// ---------------------------------------------------------------------------
// By the sea

/** Two flashes of white every ten seconds, so the chart says. */
function lighthouse(look: 'white' | 'striped'): Site {
  const b = new Site();
  const [white, red] = [paint('#eee8d9'), paint('#bf4b38')];
  b.facing(Math.PI);
  // it stands on a rock
  for (const [u, w, r, high] of [[0, 0, 15.6, 7], [9, 7, 8, 5], [-10, 6, 7.4, 6], [-7, -9, 8, 5], [9, -8, 7.6, 6]]) b.ball(paint('#9c9384', 'stones'), u, 0.4, w, r, high, r, { round: 11, rows: 6, casts: true, rough: 0.09 });
  b.rod(STONE, [0, 3, 0], [0, 8.4, 0], 10.6, { sides: 18, casts: true });
  const [FOOT, TOP] = [8.4, 98];
  const r = (v: number): number => 7.8 - ((v - FOOT) / (TOP - FOOT)) ** 0.8 * 2.8;
  const parts = 6;
  for (let i = 0; i < parts; i++) {
    const [v0, v1] = [FOOT + (i * (TOP - FOOT)) / parts, FOOT + ((i + 1) * (TOP - FOOT)) / parts];
    b.rod(look === 'striped' && i % 2 ? red : white, [0, v0, 0], [0, v1, 0], r(v0), { to: r(v1), sides: 18, casts: true });
  }
  // windows up the stair, the door, and a step to it
  for (const [v, turn] of [[34, 0], [52, 1.2], [70, 0], [86, -1.2]]) b.at(0, v, 0, () => b.block(STONE, -1.3, 1.3, -0.5, 4.4, r(v) - 1, r(v) + 0.15, false).rect(P.dim, -0.8, 0.8, 0, 3.8, r(v) + 0.25), turn);
  b.block(white, -3.4, 3.4, FOOT, 21, 6, 9.4).block(red, -3.9, 3.9, 21, 22, 5.6, 9.9, false).rect(P.bronze, -2, 2, FOOT + 0.6, 18.6, 9.5);
  for (let i = 0; i < 4; i++) b.block(STONE, -3, 3, 8.4 - (i + 1) * 1.8, 8.4 - i * 1.8, 9.4, 11.6 + i * 1.6, false);
  // the gallery, the lamp with its lens, and the cap
  b.rod(white, [0, TOP, 0], [0, TOP + 2.4, 0], r(TOP), { to: 7.4, sides: 18, casts: true }).rod(STONE, [0, TOP + 2.4, 0], [0, TOP + 3.4, 0], 7.8, { sides: 18 });
  const posts = 14;
  for (let i = 0; i < posts; i++) {
    const at = (k: number, v: number): Spot => [7.3 * Math.cos((k / posts) * Math.PI * 2), TOP + 3.4 + v, 7.3 * Math.sin((k / posts) * Math.PI * 2)];
    b.rod(P.white, at(i, 0), at(i, 4), 0.22, { sides: 4 });
    for (const v of [2, 4]) b.rod(P.white, at(i, v), at(i + 1, v), 0.2, { sides: 4 });
  }
  b.rod(white, [0, TOP + 3.4, 0], [0, TOP + 6, 0], 4.4, { sides: 12 }).rod(paint('#dce0c8', 'lamp'), [0, TOP + 6, 0], [0, TOP + 15, 0], 3.9, { sides: 12, casts: true }).ball(paint('#ecc85e', 'lamp'), 0, TOP + 10, 3, 1.7, 2.6, 1.2);
  for (let i = 0; i < 12; i++) b.rod(P.iron, [4 * Math.cos(i * 0.5236), TOP + 6, 4 * Math.sin(i * 0.5236)], [4 * Math.cos(i * 0.5236), TOP + 15, 4 * Math.sin(i * 0.5236)], 0.2, { sides: 4 });
  b.rod(red, [0, TOP + 15, 0], [0, TOP + 20, 0], 5.2, { to: 0.9, sides: 14, casts: true }).ball(red, 0, TOP + 21, 0, 1.2).rod(P.iron, [0, TOP + 22, 0], [0, TOP + 25.4, 0], 0.2, { sides: 4 });
  for (const [u, w] of [[13.4, -2], [-13.6, -1.4]]) for (let k = 0; k < 5; k++) b.rod(GRASS, [u + k * 0.4, 2.4, w], [u + (k - 1.4) * 0.8, 7 - Math.abs(k - 2) * 0.5, w + (k % 2)], 0.3, { to: 0.06, sides: 4 });
  return b;
}

/** A hull whose bow points to the front: ribs from bow to stern, each with its half width and the height of its rail and of its keel. */
function boatHull(b: Site, coat: Paint, inside: Paint, ribs: readonly (readonly [w: number, half: number, rail: number, keel: number])[], deck?: number): void {
  for (let i = 0; i < ribs.length - 1; i++) {
    const [[w0, h0, r0, k0], [w1, h1, r1, k1]] = [ribs[i], ribs[i + 1]];
    for (const s of [-1, 1]) {
      // from the bow, which is nearest, back to the stern: seen from the right side that runs to the left
      const side = (k: number): Spot[] => [[s * h0 * 0.72 * k, k0, w0], [s * h1 * 0.72 * k, k1, w1], [s * h1 * k, r1, w1], [s * h0 * k, r0, w0]];
      b.facet(coat, s > 0 ? side(1) : side(1).reverse()).facet(inside, s > 0 ? side(0.9).reverse() : side(0.9), false);
    }
    const floor = deck ?? Math.max(k0, k1) + 0.7;
    b.facet(inside, [[-h1 * 0.8, floor, w1], [-h0 * 0.8, floor, w0], [h0 * 0.8, floor, w0], [h1 * 0.8, floor, w1]], false);
  }
  const [w, half, rail, keel] = ribs[ribs.length - 1];
  b.facet(coat, [[half * 0.72, keel, w], [-half * 0.72, keel, w], [-half, rail, w], [half, rail, w]]);
}

/** Home with a flag up, which means a good catch. */
function fishingBoat(look: 'white' | 'blue'): Site {
  const b = new Site();
  const [white, stripe] = [paint('#ece6d8'), paint(look === 'blue' ? '#4a7690' : '#b8432f')];
  b.facing(Math.PI);
  boatHull(b, white, paint('#cdbf9d', 'boards'), [[30, 0.6, 11.4, 5.6], [25, 4, 10, 2], [17, 7.4, 8.4, 0.2], [4, 9.2, 7, 0], [-12, 9.2, 6.6, 0], [-26, 8, 7, 0.2], [-29.6, 7.4, 7.2, 0.6]], 4.4);
  // the stripe along the rail
  for (const s of [-1, 1]) for (const [w0, w1, h0, h1, v0, v1] of [[25, 17, 4, 7.4, 10, 8.4], [17, 4, 7.4, 9.2, 8.4, 7], [4, -12, 9.2, 9.2, 7, 6.6], [-12, -29.6, 9.2, 7.6, 6.6, 7.2]]) b.rod(stripe, [s * h0, v0, w0], [s * h1, v1, w1], 0.62, { sides: 5 });
  for (const s of [-1, 1]) b.rod(stripe, [0, 11.4, 30.2], [s * 4, 10, 25], 0.62, { sides: 5 });
  // wheelhouse
  b.block(white, -5, 5, 4.4, 17.4, -14, -2).block(stripe, -5.6, 5.6, 17.4, 18.4, -14.6, -0.8, false);
  b.rect(P.dim, -4.2, 4.2, 11.4, 15.8, -1.9);
  for (const u of [-1.4, 1.4]) b.rect(P.white, u - 0.2, u + 0.2, 11.4, 15.8, -1.8);
  for (const s of [-1, 1]) b.at(s * 5, 0, -8, () => b.rect(P.dim, -4, 1, 11.4, 15.6, 0.1).rect(P.bronze, 2, 5, 5, 14.6, 0.1), (s * Math.PI) / 2);
  b.drawn(drawing(`boat:${look}`, 8, 2, (pen) => pen.ground('#ece6d8').text(look === 'blue' ? here(`第八${TOWN}丸`, '渔 0608', 'SEAGULL') : here(`第三${TOWN}丸`, '渔 0603', 'MARY ANN'), 4, 1, 1.45, look === 'blue' ? INKS.navy : INKS.red, { type: 'brush', max: 7.4 })), 0, 8.6, -1.9);
  // masts, a row of lamps that lure squid, the flag
  for (const w of [16, -20]) b.rod(P.steel, [0, 4.4, w], [0, w > 0 ? 24 : 27, w], 0.45, { sides: 6, casts: true });
  b.rod(P.iron, [0, 22, 16], [0, 22, -20], 0.16, { sides: 4 });
  for (let i = 0; i < 6; i++) b.rod(P.iron, [0, 22, 11 - i * 5.2], [0, 20.6, 11 - i * 5.2], 0.12, { sides: 3 }).ball(paint('#ecd9a0', 'lamp'), 0, 19.4, 11 - i * 5.2, 1.05, 1.3, 1.05, { round: 8, rows: 5 });
  b.rod(P.steel, [0, 27, -20], [0, 33.4, -20], 0.25, { sides: 5 });
  const flag = drawing(`boat-flag:${look}`, 9, 6, (pen) => {
    pen.ground(look === 'blue' ? '#3f6f8e' : '#c8432f').disc(2.2, 4.4, 1.1, '#e9c14e').text(here('大漁', '丰收', 'GOOD CATCH'), 5.2, 3, 3, '#f6ecd2', { type: 'brush' });
    for (let i = 0; i < 5; i++) pen.disc(1 + i * 1.8, 0, 0.8, '#f1ead6');
  });
  for (const s of [-1, 1]) b.at(0, 27, -24.9, () => b.drawn(flag, 0, 0, 0.12), (s * Math.PI) / 2);
  b.block(P.white, -0.1, 0.1, 27, 33, -29.4, -20.4, false);
  // nets, a winch, floats, a box of ice, and the skipper
  b.ball(paint('#6f8f86', 'needles'), 2.4, 4.6, -22, 3.6, 2.4, 3, { round: 9, rows: 5, rough: 0.12 }).rod(P.steel, [-3, 6.4, 10], [3, 6.4, 10], 1.3, { sides: 9 }).block(P.iron, -3.4, -2.8, 4.4, 7.6, 9, 11, false).block(P.iron, 2.8, 3.4, 4.4, 7.6, 9, 11, false);
  for (const [u, w] of [[-4.4, -20], [-5, -23], [-3.4, -25]]) b.ball(paint('#d98a3a'), u, 5.6, w, 1.3);
  b.block(paint('#5d8ba0'), 0.4, 5.4, 4.4, 7.4, 3, 6.4, false).block(P.white, 0.2, 5.6, 7.4, 8, 2.8, 6.6, false);
  figure(b, 4.4, 13, { top: '#3f5d78', bottom: '#d8973a', hat: { kind: 'cap', colour: '#e8dfc8' } }, 0.5, 4.4);
  return b;
}

/** For two, one of whom has to row. */
function rowingBoat(look: 'wood' | 'blue' | 'red'): Site {
  const b = new Site();
  const coat = paint({ wood: '#a9774a', blue: '#5d8ba0', red: '#b9533f' }[look], 'boards');
  const inside = paint('#c9a673', 'boards');
  b.facing(Math.PI);
  boatHull(b, coat, inside, [[13.4, 0.4, 5.2, 2.6], [10.4, 2.4, 4.6, 0.8], [5, 4.2, 4, 0.1], [-2, 4.7, 3.7, 0], [-9, 3.9, 3.9, 0.2], [-12.8, 2.8, 4.3, 0.8]]);
  for (const s of [-1, 1]) for (const [w0, w1, h0, h1, v0, v1] of [[13.4, 10.4, 0.2, 2.4, 5.2, 4.6], [10.4, 5, 2.4, 4.2, 4.6, 4], [5, -2, 4.2, 4.7, 4, 3.7], [-2, -9, 4.7, 3.9, 3.7, 3.9], [-9, -12.8, 3.9, 2.8, 3.9, 4.3]]) b.rod(P.brown, [s * h0, v0, w0], [s * h1, v1, w1], 0.4, { sides: 5 });
  for (const w of [5.4, -2.4, -9]) b.block(P.timber, -3.6, 3.6, 2.6, 3.2, w - 0.9, w + 0.9, false);
  for (const s of [-1, 1]) {
    // the oars lie in the boat when nobody rows
    const out = look === 'wood' ? 0 : 1;
    b.rod(P.timber, out ? [s * 1.6, 5, -4] : [s * 1.2, 3.6, -9], out ? [s * 4.9, 3.4, 2] : [s * 1.8, 4, 8], 0.26, { sides: 5 });
    if (!out) b.block(P.timber, s * 1.8 - 0.6, s * 1.8 + 0.6, 3.8, 4.1, 7, 11, false);
  }
  if (look !== 'wood') {
    figure(b, 0, -2.6, { ...FOLK[look === 'red' ? 'father' : 'pupil'], holds: undefined, sits: true }, 0, 3.2);
    figure(b, 0, -9.4, { ...FOLK[look === 'red' ? 'child' : 'parasol'], sits: true }, 0, 3.26);
  }
  return b;
}

const long = (length: number) => ({ '': () => river(straight(length)) });

export const WATERS: Kinds = {
  river: long(140),
  'river-short': long(70),
  'river-bend': { '': () => river(bend(90, RIVER_BEND)) },
  pond: { '': pond },
  hill: each(['woods', 'autumn', 'shrine'], hill),
  rocks: each(['grey', 'mossy', 'red'], rocks),
  lighthouse: each(['white', 'striped'], lighthouse),
  'fishing-boat': each(['white', 'blue'], fishingBoat),
  'rowing-boat': each(['wood', 'blue', 'red'], rowingBoat),
};
