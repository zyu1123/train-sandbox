import type * as THREE from 'three';
import { COATS, HARD_SEAT as H, PLACES, coatAt, isTaken } from '../../../data/trains/hardseat';
import { type Assembly, box, rod } from '../../drawing/build';
import { type Paint, paint } from '../../drawing/ink';
import type { Room } from '../cabs';
import { SIDES } from './engines';
import { type Person, person } from '../people';

/**
 * What there is behind the windows of the coaches of China: seats for two and
 * for three, berths that lie three high in the open or two high behind a door,
 * and a dining car with its kitchen. At the ends there are washrooms behind
 * white glass, and the doors. All of it goes by where the windows are, which is
 * not the same in the coaches of one class as in those of another.
 *
 * In here everything is in the frame of the coach: x forwards from its middle.
 */

/** A stretch along the coach, the rear end of it first. */
type Stretch = readonly [x0: number, x1: number];

/** An opening in both sides. */
export interface Hole {
  across: Stretch;
  high: Stretch;
  /** With white glass in it. */
  milky?: boolean;
}

export interface Layout {
  what: 'seat' | 'sleeper' | 'soft' | 'diner';
  long: number;
  /** One of the old coaches, with bulbs instead of tubes. */
  old: boolean;
  /** The middles of the large windows from the front, and how far they are from each other. */
  bays: readonly number[];
  pitch: number;
  holes: readonly Hole[];
  /** Where the doors are. */
  halls: readonly Stretch[];
}

const WALL = paint('#e6e2d3', 'bare');
const FLOOR = paint('#77807a', 'bare');
const FRAME = paint('#9aa09c', 'bare');
const STEEL = paint('#b9bfbe', 'bare');
const LINEN = paint('#f1eee4', 'bare');
const TABLE = paint('#d9d3c0', 'bare');
const WOOD = paint('#b78a5a', 'bare');
const CARPET = paint('#8a4038', 'bare');
const PANE = paint('#56666c', 'bare');
const TUBE = paint('#ffffff', 'lamp');
const of = (...colours: string[]): Paint[] => colours.map((colour) => paint(colour, 'bare'));
const BAGS = of('#7c3f3a', '#31465f', '#5d5346', '#c2a35e', '#3b3d40', '#56724f');
const QUILTS = of('#8fb2cf', '#dfe5e4', '#a9c3b4', '#c6d3dc');
const CURTAINS = { seat: paint('#8fb0c4', 'cloth'), sleeper: paint('#7fa3a0', 'cloth'), soft: paint('#d8c59c', 'cloth'), diner: paint('#c98d6a', 'cloth') };

const W = H.within;
/** Where the wall is between the compartments and the passage beside them, and the middle of that passage. */
const SCREEN = 2.5;
const PASSAGE = (SCREEN + W) / 2;
/** And the way through the ends of the coach. */
const WAY = 1.3;

type Solid = [x: Stretch, y: Stretch, z: Stretch];
const put = (kit: Assembly, colour: Paint, ...solids: Solid[]): void => {
  for (const [x, y, z] of solids) kit.add(colour, box(x[1] - x[0], y[1] - y[0], z[1] - z[0], (x[0] + x[1]) / 2, (y[0] + y[1]) / 2, (z[0] + z[1]) / 2));
};
const about = (middle: number, half: number): Stretch => [middle - half, middle + half];
/** From one side of the coach inwards: `a` and `b` are distances from that wall. */
const inwards = (s: number, a: number, b: number): Stretch => (s > 0 ? [W - b, W - a] : [a - W, b - W]);

const bayOf = ({ bays: [first, ...others], pitch }: Layout): Stretch => [(others[others.length - 1] ?? first) - pitch / 2, first + pitch / 2];

/** The ends of the coach beside the saloon: each between it and the doors, or the end if there is none. */
function endsOf(plan: Layout): { x: Stretch; cells: { x: Stretch; milky: boolean }[] }[] {
  const [rear, front] = bayOf(plan);
  return [-1, 1].map((e) => {
    const hall = plan.halls.find(([x0, x1]) => (x0 + x1) * e > 0);
    const out = e * plan.long / 2 - e * 0.5;
    const x: Stretch = e > 0 ? [front, hall?.[0] ?? out] : [hall?.[1] ?? out, rear];
    const windows = plan.holes.filter(({ across: [x0, x1] }) => x0 > x[0] - 0.5 && x1 < x[1] + 0.5).sort((a, b) => a.across[0] - b.across[0]);
    const cells = windows.map(({ across, milky }, i): { x: Stretch; milky: boolean } => ({
      x: [i ? (windows[i - 1].across[1] + across[0]) / 2 : x[0], i < windows.length - 1 ? (across[1] + windows[i + 1].across[0]) / 2 : x[1]],
      milky: !!milky,
    }));
    return { x, cells };
  });
}

/** The lamps under the ceiling. */
export function lampsIn(plan: Layout): [x: number, y: number, z: number][] {
  const high = H.ceiling - 0.45;
  const across = plan.what === 'seat' || plan.what === 'diner' ? [-H.tube, H.tube] : [-3.4, PASSAGE];
  const middle = ([a, b]: Stretch): number => (a + b) / 2;
  return [
    ...plan.bays.flatMap((x) => across.map((z): [number, number, number] => [x, high, z])),
    ...plan.halls.map((x): [number, number, number] => [middle(x), high, 0]),
    ...endsOf(plan).filter(({ cells }) => cells.length).map(({ x }): [number, number, number] => [middle(x), high, 0]),
  ];
}

/** Where one can sit in it: by the windows, and on the way from one end to the other. */
export function placesIn(plan: Layout): Room {
  const { what, bays, pitch } = plan;
  const aisle = { y: 17.6, from: bays[bays.length - 1], to: bays[0], z: what === 'seat' ? (H.three + H.two) / 2 : what === 'diner' ? 0 : PASSAGE };
  const middle = [...bays.keys()].sort((a, b) => Math.abs(a - 5) - Math.abs(b - 5));
  // where nobody else sits
  const free = (bay: number, place: number): boolean => bay > 0 && bay < bays.length - 1 && !isTaken(bay, 0, place);
  const seats = {
    seat: () => [0, 4].flatMap((place) => middle.filter((i) => free(i, place)).slice(0, 3).map((i) => [bays[i] - pitch / 2 + 2.6, 16.2, place ? 7.2 : -7.2] as const)),
    sleeper: () => middle.filter((i) => !(i % 2)).slice(0, 3).flatMap((i) => [[bays[i] - pitch / 2 + 3, 14.9, -6.4] as const, [bays[i] - 2.6, 15.2, W - 1.9] as const]),
    soft: () => middle.filter((i) => i % 2).slice(0, 3).flatMap((i) => [[bays[i] - pitch / 2 + 3.4, 15.2, -6.2] as const, [bays[i] - 2, 15.4, W - 1.9] as const]),
    diner: () => [3, 5].flatMap((i) => SIDES.map((s) => [bays[i] - 3.1, 15.6, s * (W - 1.8)] as const)),
  }[what]();
  return { seats, aisle, pitch: -0.08, yaw: what === 'seat' || what === 'diner' ? 0.35 : 0.6 };
}

/** A wall right across the coach with a door in it. */
function bulkhead(kit: Assembly, x: number, z: number): void {
  const [y, top]: [Stretch, number] = [[H.floor, H.ceiling], H.floor + 12.6];
  put(kit, WALL, [about(x, 0.15), y, [-W, z - 1.5]], [about(x, 0.15), y, [z + 1.5, W]], [about(x, 0.15), [top, H.ceiling], about(z, 1.5)]);
  put(kit, FRAME, [about(x, 0.22), [H.floor, top], about(z, 1.5)]);
  put(kit, PANE, [about(x, 0.27), [13.6, 18.6], about(z, 0.85)]);
}

/** Floor, ceiling and sides from end to end, and what is beyond the saloon. */
function shell(kit: Assembly, plan: Layout): void {
  const { long, holes, halls, what } = plan;
  const whole: Stretch = [-long / 2 + 0.3, long / 2 - 0.3];
  const all: Stretch = [-W, W];
  put(kit, FLOOR, [whole, [H.floor - 0.3, H.floor], all]);
  put(kit, WALL, [whole, [H.ceiling, H.ceiling + 0.3], all]);
  const line = [...holes].sort((a, b) => a.across[0] - b.across[0]);
  for (const s of SIDES) {
    const wall = inwards(s, -0.16, 0);
    let from = whole[0];
    for (const { across: [x0, x1], high: [y0, y1] } of line) {
      put(kit, WALL, [[from, x0], [H.floor, H.ceiling], wall], [[x0, x1], [H.floor, y0], wall], [[x0, x1], [y1, H.ceiling], wall]);
      from = x1;
    }
    put(kit, WALL, [[from, whole[1]], [H.floor, H.ceiling], wall]);
  }
  for (const e of SIDES) {
    // the ends, with the glass in the door to the next coach left open
    const x = about(e * (long / 2 - 0.35), 0.1);
    put(kit, WALL, [x, [H.floor, H.ceiling], [-W, -1.5]], [x, [H.floor, H.ceiling], [1.5, W]], [x, [H.floor, 13.8], [-1.5, 1.5]], [x, [18.8, H.ceiling], [-1.5, 1.5]]);
  }
  for (const [x0, x1] of halls) {
    bulkhead(kit, x0 + x1 > 0 ? x0 : x1, WAY);
    // rails to hold on to beside the doors, and the lamp
    for (const s of SIDES) for (const x of [x0 + 0.4, x1 - 0.4]) kit.add(STEEL, rod(0.12, 6, 'y', x, 13.5, s * (W - 0.35), 6));
    put(kit, TUBE, [about((x0 + x1) / 2, 1), [H.ceiling - 0.3, H.ceiling], about(0, 1)]);
  }
  const ends = bayOf(plan);
  for (const x of ends) bulkhead(kit, x, what === 'seat' ? (H.three + H.two) / 2 : what === 'diner' ? (x < 0 ? PASSAGE : 0) : PASSAGE);
  for (const { x, cells } of endsOf(plan)) {
    if (!cells.length) continue;
    put(kit, TUBE, [about((x[0] + x[1]) / 2, 2), [H.ceiling - 0.3, H.ceiling], about(WAY, 0.3)]);
    for (const { x: [x0, x1], milky } of cells) for (const s of SIDES) (milky ? washroom : basins)(kit, [x0, x1], s);
  }
}

/** A door to either side of the way through, and behind it a basin, a mirror and what else there has to be. */
function washroom(kit: Assembly, [x0, x1]: Stretch, s: number): void {
  const screen = about(WAY + s * 1.75, 0.12);
  const inner: Stretch = s > 0 ? [screen[1], W] : [-W, screen[0]];
  const high: Stretch = [H.floor, H.ceiling];
  put(kit, WALL, [[x0, x1], high, screen], [about(x0 + 0.1, 0.1), high, inner], [about(x1 - 0.1, 0.1), high, inner]);
  put(kit, FRAME, [about((x0 + x1) / 2, 1.5), [H.floor, 20.2], about(WAY + s * 1.75, 0.2)]);
  put(kit, STEEL, [[x0 + 0.2, x0 + 1.9], [11.9, 12.6], inwards(s, 0.6, 3.4)], [[x0 + 0.2, x0 + 0.7], [12.6, 14], about(s * (W - 2), 0.16)]);
  put(kit, PANE, [[x0 + 0.2, x0 + 0.3], [14.4, 18.4], inwards(s, 0.9, 3.1)]);
  put(kit, LINEN, [[x1 - 1.9, x1 - 0.4], [H.floor, 10.2], inwards(s, 1.2, 3.4)]);
  // a towel on a rail
  put(kit, BAGS[3], [[x1 - 0.45, x1 - 0.2], [14, 17.4], inwards(s, 0.8, 2.2)]);
}

/** Basins in a row under a window, where people wash in the morning. */
function basins(kit: Assembly, [x0, x1]: Stretch, s: number): void {
  const [a, b] = [x0 + 0.4, x1 - 0.4];
  put(kit, LINEN, [[a, b], [H.floor, 12], inwards(s, 0.1, 3)]);
  put(kit, STEEL, [[a, b], [12, 12.35], inwards(s, 0.05, 3.2)]);
  for (const at of [0.25, 0.75]) kit.add(STEEL, rod(0.12, 1.1, 'y', a + (b - a) * at, 12.9, s * (W - 0.5), 6), rod(0.85, 0.06, 'y', a + (b - a) * at, 12.38, s * (W - 1.8), 12));
}

/** Curtains, drawn back to both sides of a large window, on their rail. */
function curtains(kit: Assembly, plan: Layout, wide: number): void {
  for (const { across: [x0, x1], high: [y0, y1], milky } of plan.holes) {
    const middle = (x0 + x1) / 2;
    if (milky || !plan.bays.some((x) => Math.abs(x - middle) < 0.1)) continue;
    for (const s of SIDES) {
      const z = about(s * (W - 0.22), 0.07);
      put(kit, CURTAINS[plan.what], [[x0 - 0.1, x0 - 0.1 + wide], [y0 - 0.3, y1 + 0.1], z], [[x1 + 0.1 - wide, x1 + 0.1], [y0 - 0.3, y1 + 0.1], z]);
      kit.add(FRAME, rod(0.07, plan.pitch, 'x', middle, y1 + 0.15, s * (W - 0.2), 5));
    }
  }
}

/** A rack of rods for the luggage along one side, over one bay. */
function rack(kit: Assembly, x: number, long: number, s: number, rods = 4): void {
  for (let k = 0; k < rods; k++) kit.add(FRAME, rod(0.08, long, 'x', x, H.rack, s * (W - 0.3 - k * 0.85), 5));
  put(kit, FRAME, [about(x + long / 2, 0.08), about(H.rack - 0.1, 0.08), inwards(s, 0, rods * 0.8)]);
}

/** The lamps themselves, as long as a bay or as round as a bulb in its shade. */
function tubes(kit: Assembly, plan: Layout, across: readonly number[]): void {
  for (const x of plan.bays) for (const z of across) {
    if (plan.old) kit.add(TUBE, rod(0.75, 0.4, 'y', x, H.ceiling - 0.2, z, 12));
    else kit.add(TUBE, rod(0.17, Math.min(8.2, plan.pitch - 2), 'x', x, H.ceiling - 0.3, z, 7));
  }
}

function seats(kit: Assembly, plan: Layout): void {
  const { bays, pitch, old } = plan;
  const SEAT = paint(old ? '#4f7f5c' : '#3f6f9e', 'bare');
  for (let i = 0; i <= bays.length; i++) {
    const x = bays[0] + pitch / 2 - i * pitch;
    const isEnd = [i === bays.length, i === 0];
    for (const [z0, z1] of [[-W, H.three], [H.two, W]]) {
      const [z, wide] = [(z0 + z1) / 2, z1 - z0];
      const places = PLACES.filter((p) => p > z0 && p < z1);
      const [x0, x1] = [isEnd[0] ? x : x - H.thick, isEnd[1] ? x : x + H.thick];
      put(kit, SEAT, [[x0, x1], [H.cushion - 0.4, H.back], [z0, z1]]);
      // a white cloth over the head of every place
      for (const p of places) put(kit, LINEN, [[x0 - 0.06, x1 + 0.06], about(H.back - 0.7, 0.75), about(p, wide / places.length / 2 - 0.18)]);
      SIDES.forEach((e, k) => {
        if (isEnd[k]) return;
        kit.add(SEAT, box(H.deep - H.thick, 0.8, wide, x + e * (H.deep + H.thick) / 2, H.cushion - 0.4, z));
        for (const p of [z0 + 0.5, z1 - 0.5]) kit.add(FRAME, box(0.3, H.cushion - 0.8 - H.floor, 0.3, x + e * (H.deep - 0.5), (H.cushion - 0.8 + H.floor) / 2, p));
      });
      // a handle at the aisle
      kit.add(FRAME, rod(0.16, 0.9, 'x', x, H.back - 0.2, z0 < 0 ? z1 : z0, 6));
    }
  }
  for (const x of bays) for (const s of SIDES) {
    const out = s < 0 ? 3.4 : 2.6;
    put(kit, TABLE, [about(x, 1.25), about(H.table, 0.11), inwards(s, 0, out)]);
    kit.add(FRAME, rod(0.1, H.table - H.floor, 'y', x, (H.table + H.floor) / 2, s * (W - out + 0.4), 5));
    rack(kit, x, pitch, s);
  }
  curtains(kit, plan, 0.75);
  tubes(kit, plan, [-H.tube, H.tube]);
}

/** How high the berths are, and how deep. */
const BERTHS = { sleeper: { tops: [10.5, 17, 20.1], deep: 3.7 }, soft: { tops: [10.9, 17.6], deep: 4.4 } } as const;

/** The passage beside the compartments, with a carpet, small tables and seats that fold up. */
function passage(kit: Assembly, plan: Layout): void {
  const { bays, pitch } = plan;
  put(kit, CARPET, [bayOf(plan), [H.floor, H.floor + 0.08], [SCREEN + 0.9, W - 0.9]]);
  for (const x of bays) {
    put(kit, TABLE, [about(x, 0.9), about(12.3, 0.1), inwards(1, 0, 1.5)]);
    for (const e of SIDES) put(kit, CARPET, [about(x + e * 2.6, 0.95), about(10.5, 0.15), inwards(1, 0, 1.9)]);
    if (plan.what === 'sleeper') rack(kit, x, pitch, 1, 3);
  }
}

function berths(kit: Assembly, plan: Layout): void {
  const { bays, pitch, what } = plan;
  const isSoft = what === 'soft';
  const { tops, deep } = BERTHS[isSoft ? 'soft' : 'sleeper'];
  const cover = paint(isSoft ? '#9c4a44' : '#5f86a3', 'bare');
  for (let i = 0; i <= bays.length; i++) {
    const x = bays[0] + pitch / 2 - i * pitch;
    put(kit, isSoft ? WOOD : WALL, [about(x, 0.14), [H.floor, H.ceiling], [-W, SCREEN]]);
    for (const e of SIDES) {
      if (i === (e > 0 ? 0 : bays.length)) continue;
      const along = (a: number, b: number): Stretch => (e > 0 ? [x + a, x + b] : [x - b, x - a]);
      tops.forEach((y, k) => {
        put(kit, cover, [along(0.14, deep), [y - (isSoft && !k ? 1.6 : 0.75), y - 0.3], [-W + 0.1, SCREEN - 0.3]]);
        put(kit, LINEN, [along(0.2, deep - 0.05), [y - 0.3, y], [-W + 0.15, SCREEN - 0.35]], [along(0.5, deep - 0.5), [y, y + 0.55], [-W + 0.5, -W + 2.2]]);
        // folded up where nobody lies
        if (!lies(i, k, e)) put(kit, QUILTS[(i + 2 * k + (e > 0 ? 1 : 0)) % QUILTS.length], [along(0.5, deep - 0.4), [y, y + 0.9], [SCREEN - 2.6, SCREEN - 0.6]]);
        // what keeps one from falling out
        if (k) kit.add(FRAME, rod(0.1, 4.6, 'z', x + e * (deep - 0.05), y + 0.95, -2.6, 5));
      });
      if (!isSoft && e > 0) {
        // the ladder at the passage
        for (const a of [0.5, 1.9]) kit.add(STEEL, rod(0.11, 11.6, 'y', x + a, H.floor + 5.8, SCREEN + 0.25, 5));
        for (let n = 1; n < 6; n++) kit.add(STEEL, rod(0.09, 1.4, 'x', x + 1.2, H.floor + n * 2, SCREEN + 0.25, 5));
      }
    }
  }
  bays.forEach((x, i) => {
    put(kit, isSoft ? LINEN : TABLE, [about(x, isSoft ? 1.35 : 1.1), about(12.25, isSoft ? 0.3 : 0.11), inwards(-1, 0, 3)]);
    kit.add(FRAME, rod(0.12, 4.4, 'y', x, 9.9, -W + 2.4, 5));
    // a thermos flask, and a cup beside it
    kit.add(BAGS[i % 2 ? 0 : 5], rod(0.5, 2, 'y', x - 0.5, 13.5, -W + 0.9, 10)).add(LINEN, rod(0.28, 0.6, 'y', x + 0.6, 12.8, -W + 1.6, 8));
    if (!isSoft) return;
    // the wall towards the passage, with a door that stands open here and there
    const half = pitch / 2;
    const wall = about(SCREEN, 0.14);
    put(kit, WOOD, [[x - half, x - 2.1], [H.floor, H.ceiling], wall], [[x + 2.1, x + half], [H.floor, H.ceiling], wall], [about(x, 2.1), [20.6, H.ceiling], wall]);
    const door: Stretch = i % 2 ? [x + 2.2, x + 6] : about(x, 2.1);
    put(kit, LINEN, [door, [H.floor, 20.5], about(SCREEN + 0.25, 0.08)]);
    put(kit, PANE, [about((door[0] + door[1]) / 2, 1.2), [12.4, 19], about(SCREEN + 0.25, 0.12)]);
  });
  passage(kit, plan);
  curtains(kit, plan, isSoft ? 1.3 : 0.85);
  tubes(kit, plan, [-3.4, PASSAGE]);
}

/** Of the windows of a dining car these have tables. Ahead of them is the bar, and behind them the sideboard and the kitchen. */
const TABLES: Stretch = [1, 7];

function diner(kit: Assembly, plan: Layout): void {
  const { bays, pitch } = plan;
  const SEAT = paint('#a5503f', 'bare');
  const BOTTLES = of('#3f6b4a', '#7a3a2c', '#c9a648', '#56757f');
  bays.forEach((x, i) => {
    if (i >= TABLES[0] && i < TABLES[1]) {
      for (const s of SIDES) {
        put(kit, LINEN, [about(x, 2), [11.5, 12.3], inwards(s, 0.05, 5.9)]);
        kit.add(FRAME, rod(0.2, 4, 'y', x, 9.7, s * (W - 5), 6));
        // a flower, bottles and plates
        kit.add(LINEN, rod(0.28, 1, 'y', x, 12.8, s * (W - 1.1), 8)).add(BAGS[0], rod(0.5, 0.7, 'y', x, 13.6, s * (W - 1.1), 8));
        kit.add(BOTTLES[(i + (s > 0 ? 1 : 0)) % 4], rod(0.25, 1.6, 'y', x + 0.7, 13.1, s * (W - 2.2), 7));
        for (const e of SIDES) for (const from of [1.7, 4.4]) {
          kit.add(STEEL, rod(0.65, 0.09, 'y', x + e * 1.15, 12.35, s * (W - from), 12));
          put(kit, SEAT, [about(x + e * 3.7, 1.35), [H.cushion - 0.7, H.cushion], about(s * (W - from), 1.15)], [about(x + e * 5, 0.16), [H.cushion - 0.7, 15.4], about(s * (W - from), 1.15)]);
          kit.add(FRAME, rod(0.16, 2.2, 'y', x + e * 3.7, 8.8, s * (W - from), 5));
        }
      }
      return;
    }
    if (i < TABLES[0]) {
      put(kit, WOOD, [about(x - 1, 3.6), [H.floor, 12.9], [-W + 3, -2.4]], [about(x, 4.6), [H.floor, 12.6], inwards(1, 0, 2.6)]);
      put(kit, LINEN, [about(x - 1, 3.8), [12.9, 13.2], [-W + 2.8, -2.2]]);
      for (let k = 0; k < 7; k++) kit.add(BOTTLES[k % 4], rod(0.32, 2, 'y', x - 3.6 + k * 1.2, 13.6, W - 1.3, 7));
      return;
    }
    if (i === TABLES[1]) {
      for (const s of SIDES) put(kit, WOOD, [about(x, 4.4), [H.floor, 12.8], inwards(s, 0, 3)]);
      for (let k = 0; k < 6; k++) kit.add(LINEN, rod(0.6, 0.4 + (k % 3) * 0.3, 'y', x - 3.4 + k * 1.35, 13.1, (k % 2 ? 1 : -1) * (W - 1.5), 10));
      return;
    }
    // the kitchen: what one cooks on under the window, and a table along the passage
    put(kit, STEEL, [about(x, pitch / 2), [H.floor, 12.5], inwards(-1, 0, 4)], [about(x, pitch / 2 - 0.9), [H.floor, 12.3], [0, SCREEN - 0.2]], [about(x, 3.6), [19.6, 20.6], inwards(-1, 0.3, 4)]);
    put(kit, WALL, [about(x, pitch / 2), [H.floor, 13.4], about(SCREEN, 0.14)], [about(x, pitch / 2), [19, H.ceiling], about(SCREEN, 0.14)]);
    for (const e of SIDES) kit.add(PANE, rod(1.2, 0.9, 'y', x + e * 2.4, 12.95, -W + 2.1, 12));
    for (let k = 0; k < 4; k++) kit.add(k % 2 ? STEEL : PANE, rod(0.5, 0.15, 'z', x - 2.4 + k * 1.6, 17.6, SCREEN - 0.3, 8));
  });
  const x = bays[TABLES[1]] - pitch / 2;
  put(kit, WALL, [about(x, 0.14), [H.floor, H.ceiling], [-W, SCREEN]]);
  curtains(kit, plan, 0.9);
  tubes(kit, plan, [-H.tube, H.tube]);
}

export function furnish(kit: Assembly, plan: Layout): void {
  shell(kit, plan);
  (plan.what === 'seat' ? seats : plan.what === 'diner' ? diner : berths)(kit, plan);
}

/** Those who travel today. */
const PEOPLE: readonly Omit<Person, 'coat'>[] = [
  { below: '#2f3a52', hair: '#231d1b', does: 'reads' },
  { below: '#3c3f46', hair: '#1f1a19', bob: true },
  { below: '#4a4f5a', hair: '#2b2321' },
  { below: '#39455e', hair: '#3a2f2a', bob: true, does: 'drinks' },
  { below: '#55524a', hair: '#8d8984' },
];
const COOK: Person = { coat: '#f2eee4', below: '#6a6f78', hair: '#231d1b', hat: { kind: 'cook', colour: '#fbf8f0' } };
const WAITRESS: Person = { coat: '#a8443c', below: '#2b2c33', hair: '#1f1a19', bob: true, does: 'serves' };
const somebody = (n: number, calm = false): Person => {
  const { does, ...who } = PEOPLE[n % PEOPLE.length];
  return { ...who, coat: COATS[(n * 3) % COATS.length], ...(!calm && { does }) };
};

/** Whether somebody lies on a berth: beside which wall between the compartments, how high up, and on which side of it. */
function lies(wall: number, high: number, side: number): boolean {
  return high > 0 && (wall * 5 + high * 3 + (side > 0 ? 2 : 0)) % 7 < 3;
}

/** Somebody under a quilt, with the head at the window. */
function asleep(kit: Assembly, x: number, y: number, n: number): void {
  const round = (sides: number, [rx, ry, rz]: readonly number[], at: readonly number[]): THREE.BufferGeometry => rod(1, 2, 'y', 0, 0, 0, sides, 0.55).scale(rx, ry, rz).translate(at[0], at[1], at[2]);
  const { hair = '#231d1b' } = PEOPLE[n % PEOPLE.length];
  kit.add(QUILTS[n % QUILTS.length], round(10, [1.25, 0.6, 3.9], [x, y + 0.6, -W + 7]));
  kit.add(paint('#e0b594', 'bare'), round(8, [0.5, 0.35, 0.6], [x, y + 0.85, -W + 1.7]));
  kit.add(paint(hair, 'bare'), round(8, [0.56, 0.35, 0.5], [x, y + 0.8, -W + 1.2]));
}

/** What they have put up on a rack. */
function luggage(kit: Assembly, x: number, s: number, i: number): void {
  for (let k = 0; k < 2; k++) {
    const n = (i * 5 + k * 3 + (s > 0 ? 2 : 0)) % 17;
    if (n >= BAGS.length) continue;
    const high = 1.3 + (n % 2) * 0.5;
    put(kit, BAGS[n], [about(x + (k - 0.5) * 4.6, 1.3 + (n % 3) * 0.25), [H.rack + 0.08, H.rack + 0.08 + high], inwards(s, 0.4, 2.6)]);
  }
}

export function board(kit: Assembly, plan: Layout): void {
  const { what, bays, pitch } = plan;
  const sit = (who: Person, x: number, y: number, z: number, turn: number): void => person(kit, who, [x, y, z], turn, y - H.floor, true);
  const stand = (who: Person, x: number, z: number, turn: number): void => person(kit, who, [x, H.floor, z], turn, null, true);
  bays.forEach((x, i) => {
    if (what === 'seat') {
      for (const bench of [0, 1]) PLACES.forEach((z, place) => {
        if (!isTaken(i, bench, place)) return;
        const ahead = bench ? 1 : -1;
        sit({ ...PEOPLE[(i + place * 2 + bench) % PEOPLE.length], coat: COATS[coatAt(i, bench, place)] }, x + ahead * (pitch / 2 - 1.78), H.cushion, z, ahead > 0 ? Math.PI : 0);
      });
      for (const s of SIDES) luggage(kit, x, s, i);
    } else if (what === 'diner') {
      if (i >= TABLES[0] && i < TABLES[1]) for (const s of SIDES) for (const e of SIDES) [1.7, 4.4].forEach((from, k) => {
        const n = i * 7 + k * 3 + (s > 0 ? 2 : 0) + (e > 0 ? 4 : 0);
        if (n % 5 > 2) return;
        // the place that is kept for whoever comes to sit here
        if (e < 0 && !k && (i === 3 || i === 5)) return;
        sit(somebody(n), x + e * 3.6, H.cushion, s * (W - from), e > 0 ? Math.PI : 0);
      });
      if (i === 2) stand(WAITRESS, x + 2, 0.3, Math.PI);
      if (i === TABLES[1] + 2) stand(COOK, x, -2.6, -Math.PI / 2);
    } else {
      const { tops, deep } = BERTHS[what];
      // on the lower berths, across from each other, but not where one can sit oneself
      if (i % 3) sit(somebody(i * 2 + 1), x + pitch / 2 - 2.2, tops[0], -1.4, Math.PI);
      if (i % 2 && what === 'sleeper') sit(somebody(i + 3, true), x - pitch / 2 + 2.2, tops[0], -1.2, 0);
      for (const e of SIDES) tops.forEach((y, k) => {
        const wall = e > 0 ? i + 1 : i;
        if (lies(wall, k, e)) asleep(kit, x - e * (pitch / 2 - deep / 2), y, wall * 3 + k + (e > 0 ? 1 : 0));
      });
      if (i % 4 === 1) sit(somebody(i + 2), x + 2.6, 10.65, W - 1.7, Math.PI);
      if (i % 5 === 3) stand(somebody(i, true), x, PASSAGE - 0.6, -Math.PI / 2);
      if (what === 'sleeper') luggage(kit, x, 1, i);
    }
  });
}
