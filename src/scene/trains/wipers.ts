import { CABINS, type Cabin } from './driving';
import type { OpenCab } from '../../data/trains';

/**
 * The wipers of every train that has any: where they rest on the windscreen,
 * as somebody sees them who drives. What is outside on the vehicle (see
 * fittings.ts) and what whoever sits in the cab looks at (see cabs.ts) are
 * both made from this, so that there are as many of them, they rest in the
 * same place, and go the same way.
 */

/** How far to the right of the middle, as the driver has it, and how high: or how far behind the front, where the glass lies flat on a long nose. */
export type Spot = readonly [a: number, at: number];

/** A wiper at rest: where it turns, where its arm holds the blade, and the ends of that. The blade of some stays upright on its way. */
export interface Wiper {
  foot: Spot;
  knee: Spot;
  blade: readonly [Spot, Spot];
  upright?: true;
  /** From where to where the glass goes that it wipes, if that is not half of the windscreen, or all of it for one that is alone. */
  within?: Spot;
}
interface Set {
  /** The places are given as distances behind the front, and not as heights. */
  lies?: true;
  all: readonly Wiper[];
  /** There is the same one again on the left half, and both go the same way, side by side. */
  twice?: true;
}

const straight = (foot: Spot, tip: Spot, within?: Spot): Wiper => {
  const on = (t: number): Spot => [foot[0] + (tip[0] - foot[0]) * t, foot[1] + (tip[1] - foot[1]) * t];
  return { foot, knee: on(0.6), blade: [on(0.28), tip], ...(within && { within }) };
};
const jointed = (foot: Spot, knee: Spot, from: Spot, to: Spot, upright?: true): Wiper => ({ foot, knee, blade: [from, to], ...(upright && { upright }) });
/** Two thin arms beside each other hold the blade of a fast train, so that it always stays parallel to how it was. */
const level = (foot: Spot, knee: Spot, from: Spot, to: Spot): Wiper => jointed(foot, knee, from, to, true);
/** The same on the other side. */
const pair = (make: (s: 1 | -1) => Wiper): Wiper[] => [make(-1), make(1)];
const lying = (...all: Wiper[]): Set => ({ lies: true, all });
/** Two that always stay parallel, as all fast trains have them that have two. Given is the one on the right. */
const abreast = (one: Wiper): Set => ({ all: [one], twice: true });
const lyingAbreast = (one: Wiper): Set => ({ ...abreast(one), lies: true });

const DF4B: Set = { all: pair((s) => jointed([s * 5.75, 23.6], [s * 6.95, 21.35], [s * 7.33, 22], [s * (s > 0 ? 7.15 : 6.45), 19.6])) };
const ROUND = lyingAbreast(straight([3.6, 23], [0.9, 28]));
const S700 = lying(level([0, 27.6], [-2.5, 31.5], [-2.8, 29.4], [-2.4, 34.8]));

/** As they lie in photographs, or where nobody has measured them, as they usually do. A type that has them otherwise in some colours is there with these after its name, and a vehicle that has them otherwise after a stroke. */
const WIPERS: Partial<Record<OpenCab | `${OpenCab}:${string}` | `${OpenCab}/${string}`, Set>> = {
  hxd3d: { all: pair((s) => jointed([s * 5, 15.9], [s * 2.7, 16.9], [s * 0.45, 16.95], [s * 4.5, 16.95])) },
  hxd1: { all: pair((s) => jointed([s * 3.62, 15.9], [s * 0.75, 19.2], [s * 0.75, 17.15], [s * 0.75, 20.4], true)) },
  hxd1d: { all: pair((s) => jointed([s * 3.5, 16.05], [s * 0.82, 19.07], [s * 0.95, 17.13], [s * 0.88, 20.45], true)) },
  ss1: { all: pair((s) => jointed([s * 4.2, 22], [s * 4.78, 20.96], [s * 4.78, 20.96], [s * 7.55, 18.7])) },
  'ss1:taiyuan': { all: pair((s) => jointed([s * 4.3, 22], [s * 5.45, 20.3], [s * 5.45, 20.3], [s * 6.65, 17.9])) },
  ss8: { all: pair((s) => straight([s * 4.2, 21.4], [s * 6.95, 18.4])) },
  'ss8:guangzhou': { all: pair((s) => straight([s * 4.2, 21.4], [s * 6.9, 18.2])) },
  ss9: { all: [jointed([3.96, 16.43], [1.38, 18.66], [1.79, 17.23], [1.16, 20.02], true), jointed([-4.03, 16.48], [-6.4, 18.57], [-6.49, 17.37], [-6.53, 20.15], true)] },
  'ss9:shenyang': { all: pair((s) => jointed([s * 4.06, 16.45], [s * 5.9, 18.75], [s * 5.9, 17.5], [s * 5.95, 19.9], true)) },
  df4b: DF4B,
  df4bk: DF4B,
  df4d: { all: pair((s) => jointed([s * 5.05, 22.55], [s * 3.45, 20.62], [s * 1.7, 20.56], [s * 4.3, 20.56])) },
  df4dh: { all: pair((s) => jointed([s * 4.34, 16.37], [s * 6.6, 18.3], [s * 6.27, 17.3], [s * 7, 19.8])) },
  // both lie along the outer edge of their glass, as on 0419 and 0363
  df11: { all: pair((s) => jointed([s * 4.7, 17.3], [s * 6.55, 19.2], [s * 6.72, 18.35], [s * 6.42, 20.75])) },
  df11g: { all: pair((s) => jointed([s * 6.1, 16.6], [s * 2.8, 17.45], [s * 0.7, 17.9], [s * 4.7, 17.3])) },
  ef65: { all: [straight([-5, 21.4], [-4.2, 18]), straight([3.2, 21.4], [4, 18])] },
  ef81: { all: pair((s) => straight([s * 5.2, 21.4], [s * 3.4, 18.2])) },
  ef210: { all: [straight([-4.6, 16.5], [-2.6, 20.6]), straight([4.4, 16.5], [2.6, 20.6])] },
  dd51: { all: pair((s) => straight([s * 4.1, 23.1], [s * 4.9, 20.6])) },
  br103: { all: [jointed([3, 17], [1.1, 19.45], [1.45, 18.6], [0.98, 20.1]), jointed([-2.75, 17], [-3.86, 19.4], [-3.3, 18.4], [-4.4, 20])] },
  glacier: { all: [jointed([3.61, 20.71], [0.36, 17.43], [0.13, 15.56], [0.47, 19.14], true), jointed([-3.42, 20.74], [-0.76, 17.7], [-0.87, 15.2], [-0.69, 19.28], true)] },
  croc: { all: pair((s) => straight([s * 3.4, 21.95], [s * 4.9, 19.4])) },
  gg1: { all: pair((s) => straight([s * 9.1, 23.05], [s * 7.2, 21.95])) },
  f7: { all: pair((s) => straight([s * 5.65, 25.35], [s * 5.35, 22.7])) },
  p42: { all: pair((s) => jointed([s * 5.22, 20.6], [s * 6.3, 21.9], [s * 6.25, 21.95], [s * 6.75, 23.6])) },
  // all of them hang towards the same side
  sd70: { all: [[6.55, 4.8, 8.74], [2.55, 0.78, 4.8], [-2.26, -4.8, -0.78], [-6.49, -8.74, -4.8]].map(([a, from, to]) => ({ ...jointed([a, 27.6], [a - 1.08, 25.5], [a - 1.05, 26.3], [a - 1.12, 24.5]), within: [from, to] as const })) },

  '485': lying(...pair((s) => straight([s * 3.6, 14.6], [s * 0.9, 18.6]))),
  '583': lying(...pair((s) => straight([s * 4.6, 1.7], [s * 1.2, 6]))),
  '285': { all: pair((s) => jointed([s * 2.68, 21.1], [s * 5.1, 22.4], [s * 3.3, 22], [s * 6.6, 22.3])) },
  e353: lying(...pair((s) => straight([s * 2.2, 0.9], [s * 4.1, 4.8]))),
  rapit: { all: pair((s) => straight([s * 3.7, 16.5], [s * 1.1, 19.9])) },
  mei7000: { all: [straight([0, 23.1], [3.2, 24.2])] },
  '885': lying(...pair((s) => jointed([s * 3, 5.85], [s * 1.9, 8.4], [s * 0.42, 8.2], [s * 0.34, 12.4]))),
  '103': { all: [straight([-0.4, 14.4], [-1.8, 17.6], [-2.58, 2.58]), straight([-5.9, 14.4], [-4.5, 17.6], [-7.85, -2.69])] },
  '115': { all: [straight([5.9, 16.8], [4.5, 18.7]), straight([-5.7, 16.8], [-4.2, 18.7])] },
  e235: { all: [straight([3.5, 14.8], [-1.2, 14.95], [-1.4, 8.8]), straight([-2, 14.8], [-7.6, 16.8], [-8.8, -1.4])] },
  e233: { all: [straight([-2, 15.7], [2, 17.3], [-2.1, 4.4]), straight([-6.05, 15.7], [-2.1, 17.3], [-9.2, -1.8])] },
  metro1000: { all: [straight([-4.5, 11.3], [-2, 14.8], [-7.9, -0.55])] },
  hankyu1000: { all: [straight([-0.4, 19.8], [-1.65, 16.6], [-1.75, 1.75]), straight([-5.4, 13.6], [-4.1, 16.6])] },
  keikyu2100: { all: [straight([5.7, 13.6], [4.1, 17.4], [3.35, 8]), straight([-2.9, 13.6], [-6.6, 16.6], [-8.15, 2.3])] },
  enoden300: { all: [straight([0.1, 12.4], [2.6, 15.1], [-2.7, 2.7])] },
  tama: { all: [straight([7.1, 13.3], [5.2, 16.8]), straight([-3.7, 13.3], [-5.6, 16.8])] },
  kiha40: { all: [straight([5.6, 16.8], [3.9, 18.4]), straight([-5.4, 16.8], [-7.2, 18.4])] },
  kiha58: { all: [straight([5.6, 15.9], [4, 17.9]), straight([-6.9, 15.9], [-5.2, 17.9])] },
  'kiha85/wide': { all: pair((s) => jointed([s * 3.65, 12.75], [s * 6.75, 15.4], [s * 6.6, 14], [s * 6.85, 16.9])) },
  'kiha85/door': { all: pair((s) => jointed([s * 5.9, 12.95], [s * 3.95, 16.1], [s * 3.98, 14.6], [s * 3.95, 17.6])) },
  dc01: { all: [jointed([3.55, 12.12], [6.72, 14.39], [6.53, 12.4], [6.98, 16.6], true)] },
  sfm04: { all: [jointed([2.75, 9.8], [-0.02, 14.05], [-0.1, 12.15], [-0.14, 15.9], true)] },

  s0: ROUND,
  s200: ROUND,
  s100: lyingAbreast(straight([3.6, 21.4], [0.7, 25.5])),
  s300: lyingAbreast(level([2.6, 15.4], [4.9, 17.6], [3.4, 16.6], [6.2, 18.4])),
  s500: lying(level([0, 26.6], [1.9, 34], [2.2, 30], [1.6, 39])),
  e2: lyingAbreast(level([3.1, 17.2], [3.8, 19.5], [3.95, 18.2], [3.3, 22.6])),
  e4: lyingAbreast(straight([1.4, 21.5], [3, 25])),
  s700: S700,
  s923: S700,
  s800: lyingAbreast(level([1.6, 30.6], [2.7, 34], [3.1, 32], [2.6, 37])),
  n700: lying(level([0, 27.2], [-2.5, 31.3], [-3, 29.3], [-2.6, 34])),
  n700s: lying(level([0, 24.8], [-2.25, 29.1], [-2.45, 27.4], [-2.3, 30.9])),
  e5: lying(level([0, 37], [-2.6, 41.5], [-3, 39.2], [-2.6, 44.8])),
  e6: lying(level([0, 23.6], [-2.6, 29], [-3, 26.5], [-2.6, 33.8])),
  e7: lyingAbreast(level([1.6, 18.9], [4, 22.5], [4.4, 20.6], [4, 25.6])),
  e8: lyingAbreast(level([1.2, 14.7], [2.45, 18], [2.45, 15.8], [2.45, 20.9])),

  crh2a: lyingAbreast(level([3.6, 17.2], [3.65, 20.5], [3.85, 18.6], [3.3, 22.8])),
  crh380a: lying(level([0, 24.4], [-2.1, 31.8], [-2.5, 27.4], [-2.1, 33.8])),
  crh380b: { all: [level([-0.1, 14.1], [-2.95, 16.1], [-2.35, 14.9], [-3.5, 17.1])] },
  crh5a: lying(level([0.2, 18.7], [-4.04, 24.7], [-3.17, 21], [-3.7, 26.5])),
  cr200j: lying(level([-1.5, 9.5], [-4.7, 14.2], [-2.9, 12.2], [-5.1, 17.3])),
  cr200jc: lying(level([-0.9, 11.1], [-3.8, 14.2], [-2.5, 12.2], [-5.5, 16.9])),
  cr300af: lying(level([0.1, 9.8], [-3.35, 15.6], [-2.7, 11.9], [-4.05, 18.4])),
  cr300bf: lying(level([-0.17, 11.1], [-3.35, 14.7], [-3.45, 11.9], [-3.3, 17.9])),
  // one that is large, and no second
  cr400af: lying(level([-0.1, 16.2], [-2.85, 23.4], [-3.15, 18.6], [-2.25, 29.2])),
  cr400bf: lying(level([0, 11.1], [-1.85, 17.3], [-2, 13.4], [-1.8, 20.9])),
  cr400bfz: lying(level([0.2, 14.5], [-2.9, 19.4], [-3.2, 17.5], [-2.6, 25.2])),
  cr400afz: lying(level([0.2, 16.3], [-2.8, 22.2], [-2.7, 19.4], [-2.9, 26.4])),

  tgvpse: lyingAbreast(level([4.5, 15.2], [5.6, 17.8], [5.8, 16.3], [5.5, 19.9])),
  e373: lying(level([0.2, 9.9], [-2.6, 13.4], [-2.8, 12.2], [-2.4, 17])),
  ice1: abreast(level([4, 15.1], [1.05, 17.4], [0.72, 16], [0.95, 18.6])),
  hst: { all: [jointed([0.1, 16.75], [2.1, 17.4], [1, 17.15], [4.1, 18.1])] },
  acela: abreast(level([2.8, 16.45], [5, 19], [5.2, 17.3], [4.7, 20.6])),
};

/** The glass flattened out: how far across it goes, and how far up from its lower edge. */
export interface Rect {
  a0: number;
  a1: number;
  high: number;
}
export type Flat = readonly [a: number, up: number];

/** Those that go side by side turn as far as the one of them that has the least room, and the same way. */
export const together = (turns: readonly number[]): number => Math.sign(turns[0]) * Math.min(...turns.map(Math.abs));

/** They go round no further than this, in degrees, and no nearer to the edge of the glass. */
export const [FURTHEST, EDGE] = [105, 0.25];
/** And as far beyond it, if they lie there. */
const SLACK = 0.1;

/**
 * How far round its foot a wiper goes on a flat pane, from right to up if it is
 * more than nothing, and as far as the blade stays on the glass. Seen from the
 * inside, where nobody sees what is behind the frame, one that stays upright may
 * go `beyond` the edge across from its foot.
 */
export function swingOn({ a0, a1, high }: Rect, foot: Flat, knee: Flat, blade: readonly [Flat, Flat], upright = false, beyond = false): number {
  const reach = beyond ? 130 : FURTHEST;
  const turned = ([a, up]: Flat, by: number): Flat => {
    const [da, du, c, s] = [a - foot[0], up - foot[1], Math.cos(by), Math.sin(by)];
    return [foot[0] + da * c - du * s, foot[1] + da * s + du * c];
  };
  const gone = (by: number): number => {
    const k = turned(knee, by);
    return Math.max(...blade.map((tip) => {
      const [a, up] = upright ? [k[0] + tip[0] - knee[0], k[1] + tip[1] - knee[1]] : turned(tip, by);
      // one that begins above the glass or below it comes no further out than it is at rest
      const [low, top] = [Math.min(EDGE, tip[1] - SLACK), Math.max(high - EDGE, tip[1] + SLACK)];
      const under = foot[1] < high / 2;
      return Math.max(a0 + EDGE - a, a - a1 + EDGE, beyond && !under ? 0 : low - up, beyond && under ? 0 : up - top);
    }));
  };
  const most = Math.max(0, gone(0));
  const [one, other] = [1, -1].map((way) => {
    let far = 0;
    for (let deg = 3; deg <= reach; deg += 3) {
      // what rests beyond the edge has to come onto the glass first
      if (gone((way * deg * Math.PI) / 180) > Math.max(most * (1 - deg / 40), 0)) break;
      far = way * deg;
    }
    return far;
  });
  return ((Math.abs(one) >= Math.abs(other) ? one : other) * Math.PI) / 180;
}

/** A wiper on the glass as it is flattened out, in millimetres. */
export interface Laid {
  foot: Flat;
  knee: Flat;
  blade: readonly [Flat, Flat];
  upright: boolean;
  rect: Rect;
  /** How far it goes round on that. */
  by: number;
  /** What it was made from. */
  from: Wiper;
}

export const wipersOn = (id: string, kind: string, liveryId: string): Set | undefined => {
  const all = WIPERS as Record<string, Set | undefined>;
  return all[`${id}:${liveryId}`] ?? all[`${id}/${kind}`] ?? all[id];
};

/** All of them, each on its glass. */
export function laidOut({ sill: [y0, d0], head: [y1, d1], pane: [inner, outer] }: Cabin, { lies, all: made, twice }: Set): Laid[] {
  const aside = ([a, at]: Spot): Spot => [a - inner - outer, at];
  const all = twice ? made.flatMap((one): Wiper[] => [{ foot: aside(one.foot), knee: aside(one.knee), blade: [aside(one.blade[0]), aside(one.blade[1])], ...(one.upright && { upright: true }) }, one]) : made;
  const high = Math.hypot(y1 - y0, d1 - d0);
  const up = (at: number): number => high * (lies ? (at - d0) / (d1 - d0) : (at - y0) / (y1 - y0));
  const flat = ([a, at]: Spot): Flat => [a, up(at)];
  return all.map((from) => {
    const s = Math.sign(from.blade[0][0] + from.blade[1][0]) || 1;
    const [a0, a1] = from.within ?? (all.length === 1 ? [-outer, outer] : s > 0 ? [inner, outer] : [-outer, -inner]);
    const rect = { a0, a1, high };
    const [foot, knee, blade, upright] = [flat(from.foot), flat(from.knee), [flat(from.blade[0]), flat(from.blade[1])] as const, !!from.upright];
    return { foot, knee, blade, upright, rect, by: swingOn(rect, foot, knee, blade, upright), from };
  });
}

/** The same on another windscreen of any size, with the same places on it: for whoever sits behind it. Its panes go from `within` to `wide` on either side of the middle, and it is `tall`. */
export function laidInside(id: string, kind: string, liveryId: string, [within, wide]: readonly [number, number], tall: number): Omit<Laid, 'from'>[] {
  const cabin = CABINS[id as OpenCab];
  const set = wipersOn(id, kind, liveryId);
  if (!cabin || !set) return [];
  const { pane: [inner, outer] } = cabin;
  const all = laidOut(cabin, set).map(({ foot, knee, blade, upright, rect }) => {
    const isOne = inner < 0.15 || rect.a0 < 0 === rect.a1 > 0;
    const s = rect.a0 + rect.a1 < 0 ? -1 : 1;
    const across = (a: number): number => (isOne ? (a * wide) / outer : s * (within + ((s * a - inner) * (wide - within)) / (outer - inner)));
    const over = (p: Flat): Flat => [across(p[0]), Math.min(Math.max(p[1] / rect.high, -0.12), 1.12) * tall];
    const made = { foot: over(foot), knee: over(knee), blade: [over(blade[0]), over(blade[1])] as const, upright, rect: { a0: across(rect.a0), a1: across(rect.a1), high: tall } };
    return { ...made, by: swingOn(made.rect, made.foot, made.knee, made.blade, upright, upright) };
  });
  return set.twice ? all.map((one) => ({ ...one, by: together(all.map(({ by }) => by)) })) : all;
}
