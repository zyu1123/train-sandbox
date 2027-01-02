import * as THREE from 'three';
import { COATS } from '../../../../data/trains/hardseat';
import { unlit } from '../../../../data/trains/kinds';
import { type Assembly, box, rod } from '../../../drawing/build';
import { type Paint, paint } from '../../../drawing/ink';
import type { Room } from '../../cabs';
import { type Car, type Outline, cutOut, loft } from '../../kit';
import { type Person, person } from '../../people';
import { type Flat, SECTION } from './glacier';

/**
 * What there is behind the windows of the panorama coaches, after the plan of
 * the seats that the railway gives out and photographs of both classes and of
 * the bar. Every window has a table on either side of the aisle: in second
 * class with two and two seats facing each other, and in first class with one
 * and one on the left. Along the middle of the ceiling runs a strip of warm
 * light. The third coach has a bar at its rear end, and then the kitchen with a
 * passage beside it.
 *
 * Distances along a coach are from its rear end, as on the drawing of its side.
 */

const L = 118;
const FLOOR = 6.35;
const CEILING = 23.75;
/** And over the ends, where the machines for the air lie in the roof. */
const LOW = 22.9;
/** How far the lining is from the outside. */
const DEEP = 0.35;
const CUSHION = 9.3;
const BACK = 14.9;
const TABLE = 11.3;
const WIDE = 12.4;
const PITCH = 13.67;

type Span = readonly [from: number, to: number];
type Solid = [d: Span, y: Span, z: Span];
/** An opening in the sides, or in one of them only. */
export interface Pane {
  line: Outline;
  across: Span;
  high: Span;
  only?: 1 | -1;
  /** With white glass in it. */
  milky?: true;
}

const pane = (d0: number, d1: number, y0: number, y1: number, r: number, only?: 1 | -1): Pane => ({
  line: [[d1 - r, y1 - r, 0], [d0 + r, y1 - r, 90], [d0 + r, y0 + r, 180], [d1 - r, y0 + r, 270]].flatMap(([d, y, from]) =>
    [0, 30, 60, 90].map((more): [number, number] => [d + r * Math.cos(((from + more) * Math.PI) / 180), y + r * Math.sin(((from + more) * Math.PI) / 180)])),
  across: [d0, d1],
  high: [y0, y1],
  only,
});
/** Large windows in a row, and over each of them another one in the roof. */
const row = (from: number, count: number): Pane[] => Array.from({ length: count }, (_, i) => from + i * PITCH).flatMap((d) => [pane(d, d + WIDE, 11.35, 19.5, 0.62), pane(d, d + WIDE, 21.1, 23.65, 0.4)]);
export const PANES: Record<'saloon' | 'service', readonly Pane[]> = {
  // and the glass of the doors, and that of the lavatory, of which only a strip is clear
  saloon: [...row(15.9, 6), pane(111.57, 115.45, 11.02, 17.3, 0.25), pane(4.86, 9.8, 18.46, 19.6, 0.2, 1), { ...pane(4.86, 9.8, 10.93, 18.24, 0.35, 1), milky: true }],
  service: [...row(9.95, 2), pane(58.1, 70.2, 14.2, 18.55, 0.3), pane(77.3, 89.1, 14.2, 18.55, 0.3), pane(103.7, 109.6, 11.3, 17.1, 0.2, -1)],
};
/** The glass in the door to the next coach, as (across, height). */
export const DOOR_PANE: Outline = pane(-0.95, 0.95, 11.5, 17.5, 0.3).line;
const panesOf = (kind: string): readonly Pane[] => PANES[kind === 'service' ? 'service' : 'saloon'];
/** The middles of the windows, each of which is that of a table. */
const BAYS = Array.from({ length: 6 }, (_, i) => 15.9 + WIDE / 2 + i * PITCH);
/** From where to where there are seats, and the same for the bar. */
const SALOON: Span = [14.6, 98.6];
const BAR: Span = [7.4, 39.4];
/** And where the walls at both ends are. */
const ENDS: Span = [0.6, 117.4];
/** The wall between the kitchen and the passage. */
const SCREEN = 3.6;

/** How far out the body is at a height. */
function out(y: number): number {
  const i = Math.max(1, SECTION.findIndex(([, high]) => high >= y));
  const [[a0, y0], [a1, y1]] = [SECTION[i - 1], SECTION[i]];
  return a0 + ((a1 - a0) * (y - y0)) / (y1 - y0);
}

/** A piece of the side between two heights, so far within the outside, and seen from inside or from outside. */
function skin([d0, d1]: Span, [y0, y1]: Span, by: number, s: 1 | -1, isInner: boolean): THREE.BufferGeometry {
  const heights = [y0, ...SECTION.map(([, y]) => y).filter((y) => y > y0 + 0.01 && y < y1 - 0.01), y1];
  const line = (d: number) => heights.map((y): [number, number, number] => [d - L / 2, y, s * (out(y) - by)]);
  const rows = [line(d0), line(d1)];
  return loft(s > 0 === isInner ? rows.map((one) => one.reverse()) : rows);
}

/** The glass in its windows, which is bowed where they go over into the roof. */
export function glassOver(kit: Car, kind: string): void {
  for (const { across: [d0, d1], high: [y0, y1], only, milky } of panesOf(kind)) for (const s of [1, -1] as const) {
    if (!only || only === s) kit.lens(milky ? 'milk' : 'glass', skin([d0 - 0.2, d1 + 0.2], [y0 - 0.15, y1 + 0.15], 0.14, s, false));
  }
  for (const e of [1, -1]) kit.lens('glass', box(0.04, 6.3, 2.1, e * (L / 2 - 0.14), 14.5, 0));
}

// ---------------------------------------------------------------------------
// What the rooms are made of

const WHITE = paint('#e6e4dc', 'bare');
const ROOF = paint('#ece9df', 'bare');
const OAK = paint('#b98d57', 'bare');
const GRAIN = paint('#a67a48', 'bare');
const WALNUT = paint('#6f4c37', 'bare');
const CARPET = paint('#34373a', 'bare');
const LINES = paint('#4d5254', 'bare');
const BLACK = paint('#25282b', 'bare');
const STEEL = paint('#b9c0c2', 'bare');
const LINEN = paint('#f0eee6', 'bare');
const RED = paint('#b5322f', 'bare');
const GLASS = paint('#cfe3d8', 'bare');
const SCREENS = paint('#39546b', 'bare');
const STRIP = paint('#fff0cf', 'lamp');
/** The cloth of the seats is made of patches, and what holds them is black in second class and brown in first. */
const CLOTH = { class1: ['#8d8379', '#6e5f55', '#a99d90', '#7b6c60'], class2: ['#9a9890', '#77797a', '#b9b3a4', '#868a8c'] };
const LEATHER = { class1: paint('#51392d', 'bare'), class2: BLACK };
const BAGS = ['#7c3f3a', '#31465f', '#5d5346', '#c2a35e', '#3b3d40', '#56724f'].map((colour) => paint(colour, 'bare'));

const put = (kit: Assembly, colour: Paint, ...solids: Solid[]): void => {
  for (const [d, y, z] of solids) kit.add(colour, box(d[1] - d[0], y[1] - y[0], z[1] - z[0], (d[0] + d[1]) / 2 - L / 2, (y[0] + y[1]) / 2, (z[0] + z[1]) / 2));
};
const about = (middle: number, half: number): Span => [middle - half, middle + half];
/** Between two distances from the lining, on one side. */
const inwards = (s: number, a: number, b: number, y = TABLE): Span => {
  const wall = out(y) - DEEP;
  return s > 0 ? [wall - b, wall - a] : [a - wall, b - wall];
};

/** The sides with their windows, the floor and the ceiling of a stretch of the coach. */
function lining(kit: Assembly, kind: string, [d0, d1]: Span, top: number, board = OAK): void {
  const panes = panesOf(kind);
  // white up to the edge of the roof, with a board of oak between the windows and those above them
  for (const s of [1, -1] as const) for (const [colour, y0, y1] of [[WHITE, FLOOR, 19.62], [board, 19.62, 20.98], [ROOF, 20.98, Math.min(top + 0.2, 24.2)]] as const) {
    const holes = panes.filter(({ across, high, only }) => high[0] < y1 && high[1] > y0 && across[0] < d1 && across[1] > d0 && (!only || only === s));
    kit.add(colour, holes.reduce((wall, { line }) => cutOut(wall, line, (x, y) => [x + L / 2, y], () => true), skin([d0, d1], [y0, y1], DEEP, s, true)));
  }
  const half = out(FLOOR) - DEEP;
  put(kit, CARPET, [[d0, d1], [FLOOR - 0.2, FLOOR], [-half, half]]);
  const over = out(Math.min(top, 24.2)) - DEEP + 0.1;
  put(kit, ROOF, [[d0, d1], [top, top + 0.15], [-over, over]]);
}

/** A wall from one side of the coach inwards as far as `to`, in the shape of the coach, which is narrower at the top. */
function partition(kit: Assembly, d: number, colour: Paint, s: 1 | -1, to: number, top: number): void {
  const edge = [FLOOR, ...SECTION.map(([, y]) => y).filter((y) => y > FLOOR && y < top), top].map((y): Flat => [Math.max(out(y) - DEEP, to * s), y]);
  const shape = new THREE.Shape([...edge, [to * s, top] as const, [to * s, FLOOR] as const].map(([z, y]) => new THREE.Vector2(-s * z, y)));
  kit.add(colour, new THREE.ExtrudeGeometry(shape, { depth: 0.3, bevelEnabled: false }).rotateY(Math.PI / 2).translate(d - 0.15 - L / 2, 0, 0));
}

/** The strip of light along the middle of the ceiling, in a shallow board of its own. */
function strip(kit: Assembly, [d0, d1]: Span, top: number, z = 0, half = 1.7): void {
  put(kit, ROOF, [[d0, d1], [top - 0.18, top], about(z, half)]);
  put(kit, STRIP, [[d0 + 0.5, d1 - 0.5], [top - 0.3, top - 0.1], about(z, 0.33)]);
}

/** A wall right across in the shape of the coach, with a door in it. */
function bulkhead(kit: Assembly, d: number, colour: Paint, way: number, top: number, isEnd = false): void {
  const heights = [FLOOR, ...SECTION.map(([, y]) => y).filter((y) => y > FLOOR && y < top), top];
  const edge = heights.map((y): Flat => [out(y) - DEEP, y]);
  const shape = new THREE.Shape([...edge, ...[...edge].reverse().map(([z, y]): Flat => [-z, y])].map(([z, y]) => new THREE.Vector2(-z, y)));
  const high = FLOOR + 12.9;
  // the door to the next coach is shut, and has glass in it
  if (isEnd) shape.holes.push(new THREE.Path(DOOR_PANE.map(([z, y]) => new THREE.Vector2(z, y))));
  else shape.holes.push(new THREE.Path([[-way - 1.9, FLOOR + 0.05], [-way - 1.9, high], [-way + 1.9, high], [-way + 1.9, FLOOR + 0.05]].map(([z, y]) => new THREE.Vector2(z, y))));
  kit.add(colour, new THREE.ExtrudeGeometry(shape, { depth: 0.3, bevelEnabled: false }).rotateY(Math.PI / 2).translate(d - 0.15 - L / 2, 0, 0));
  put(kit, STEEL, [about(d, 0.24), [high, high + 0.25], about(way, 2.1)], ...[-1, 1].map((e): Solid => [about(d, 0.24), [FLOOR, high], about(way + e * 2, 0.12)]));
}

// ---------------------------------------------------------------------------
// The saloons

/** The middles of the places across, and which of them share a table. On the right there are always two. */
const PLACES = { class1: [-6.35, 3.05, 6.5], class2: [-6.7, -3.55, 3.55, 6.7] } as const;
type Class = keyof typeof PLACES;
const WAY = { class1: -1.55, class2: 0 } as const;
const BROAD = { class1: 3.15, class2: 2.9 } as const;
/** Half the way from one back to that of whoever sits across. */
const HALF = 6.2;
/** Whether somebody sits there: the window, which way they look, and the place across. Rather more than a third are taken. */
const isTaken = (bay: number, ahead: number, place: number): boolean => (bay * 5 + (ahead > 0 ? 3 : 0) + place * 4 + bay * place) % 8 < 3;

function seat(kit: Assembly, d: number, z: number, ahead: 1 | -1, kind: Class, n: number): void {
  const wide = BROAD[kind];
  const set = (colour: Paint, g: THREE.BufferGeometry): void => void kit.add(colour, g.rotateY(ahead > 0 ? 0 : Math.PI).translate(d - L / 2, 0, z));
  /** Something on the back, which leans: so far up it, so high and so wide, and how far in front. */
  const back = (colour: Paint, y0: number, y1: number, w: number, thick: number, u: number, off = 0): void => set(colour, box(thick, y1 - y0, w, u, (y0 + y1) / 2 - CUSHION, off).rotateZ(0.13).translate(0.75, CUSHION, 0));
  const shell = LEATHER[kind];
  back(shell, CUSHION - 0.9, BACK, wide, 0.45, -0.3);
  for (const s of [-1, 1]) back(shell, CUSHION - 0.2, BACK - 0.1, 0.24, 0.95, 0.1, s * (wide / 2 - 0.12));
  const patches = CLOTH[kind].map((colour) => paint(colour, 'bare'));
  const w = (wide - 0.5) / 2;
  for (let k = 0; k < 3; k++) for (const e of [0, 1]) back(patches[(n + k * 2 + e * 3 + k * e) % 4], CUSHION + k * 1.42, CUSHION + (k + 1) * 1.42, w, 0.4, 0.1, (e - 0.5) * w);
  // a white cloth over the head, and under it a band of red
  back(RED, BACK - 1.32, BACK - 0.95, wide - 0.5, 0.5, 0.12);
  back(LINEN, BACK - 0.95, BACK + 0.06, wide - 0.1, 1.05, 0.05);
  // the cushion, its foot and the arms
  for (const e of [0, 1]) set(patches[(n + e) % 4], box(3.3, 0.75, w, 2.5, CUSHION - 0.38, (e - 0.5) * w));
  set(shell, box(3.5, 0.45, wide - 0.2, 2.4, CUSHION - 0.95, 0));
  set(BLACK, box(1.3, CUSHION - 1.1 - FLOOR, 1.1, 1.9, (CUSHION - 1.1 + FLOOR) / 2, 0));
  for (const s of [-1, 1]) set(shell, box(2.5, 0.26, 0.3, 2.1, CUSHION + 1.45, s * (wide / 2 - 0.05)));
}

/** A table from the window to the aisle, in two halves of which one folds up, with a ledge under the window. */
function table(kit: Assembly, d: number, s: 1 | -1, kind: Class, isLaid: readonly (readonly [ahead: number, z: number])[], n: number): void {
  const wood = kind === 'class1' ? WALNUT : OAK;
  const long = s < 0 && kind === 'class1' ? 4.1 : 6.3;
  put(kit, wood, [about(d, 1.75), [TABLE - 0.3, TABLE], inwards(s, 1, long)]);
  put(kit, kind === 'class1' ? OAK : GRAIN, [about(d, 0.06), [TABLE, TABLE + 0.03], inwards(s, 1, long)]);
  put(kit, STEEL, [about(d, 1.75), [TABLE - 0.32, TABLE - 0.02], inwards(s, long, long + 0.1)]);
  kit.add(BLACK, rod(0.2, TABLE - 0.3 - FLOOR, 'y', d - L / 2, (TABLE - 0.3 + FLOOR) / 2, s * (out(TABLE) - DEEP - long + 1.3), 8));
  put(kit, WHITE, [about(d, 3.2), [TABLE - 0.35, TABLE + 0.04], inwards(s, 0, 1.05)]);
  // plates of glass that stand on it, with the cards between them
  put(kit, GLASS, ...[-0.3, 0, 0.3].map((e): Solid => [about(d, 0.95), [TABLE + 0.04, TABLE + 1.25], inwards(s, 0.45 + e, 0.57 + e)]));
  // the meals are brought to the seats
  for (const [ahead, z] of isLaid) {
    put(kit, LINEN, [about(d - ahead * 0.92, 0.75), [TABLE, TABLE + 0.05], about(z, 1.05)]);
    if (n % 2) kit.add(WHITE, rod(0.62, 0.1, 'y', d - ahead * 0.92 - L / 2, TABLE + 0.1, z, 12)).add(BAGS[(n + (z > 0 ? 3 : 0)) % 6], rod(0.3, 0.14, 'y', d - ahead * 0.92 - L / 2, TABLE + 0.17, z, 7));
    kit.add(GLASS, rod(0.2, 0.6, 'y', d - ahead * 0.35 - L / 2, TABLE + 0.35, z + 0.85 * s, 7));
  }
}

/** The places that people have been given: whoever sits there looks the way `ahead`. */
const taken = (kind: Class): { bay: number; ahead: 1 | -1; z: number; n: number }[] =>
  BAYS.flatMap((_, bay) => ([1, -1] as const).flatMap((ahead) => PLACES[kind].flatMap((z, place) => (isTaken(bay, ahead, place) ? [{ bay, ahead, z, n: bay * 3 + place * 2 + (ahead > 0 ? 1 : 0) }] : []))));

function saloon(kit: Assembly, kind: Class): void {
  lining(kit, kind, SALOON, CEILING);
  strip(kit, SALOON, CEILING);
  const way = WAY[kind];
  // the pattern of the carpet: lines along the aisle
  const aisle: Span = [PLACES[kind].filter((z) => z < way).at(-1)! + 1.6, PLACES[kind].find((z) => z > way)! - 1.6];
  for (let z = aisle[0] + 0.25; z < aisle[1]; z += 0.7) put(kit, LINES, [SALOON, [FLOOR, FLOOR + 0.03], about(z, 0.05)]);
  const all = taken(kind);
  BAYS.forEach((d, bay) => {
    for (const ahead of [1, -1] as const) PLACES[kind].forEach((z, place) => seat(kit, d - ahead * HALF, z, ahead, kind, bay + place * 2 + (ahead > 0 ? 1 : 0)));
    for (const s of [1, -1] as const) table(kit, d, s, kind, all.filter((one) => one.bay === bay && one.z * s > 0).map(({ ahead, z }) => [ahead, z] as const), bay + (s > 0 ? 1 : 0));
  });
  for (const d of SALOON) {
    bulkhead(kit, d, OAK, way, CEILING + 0.1);
    // a screen beside the door, which shows where the train is
    const e = d < L / 2 ? 1 : -1;
    put(kit, BLACK, [about(d + e * 0.25, 0.12), [15.6, 18.6], about(way + 4.9, 1.9)]);
    put(kit, SCREENS, [about(d + e * 0.3, 0.12), [15.8, 18.4], about(way + 4.9, 1.7)]);
  }
  // behind the one wall the shelves for the luggage and the doors, and behind the other the lavatory and the way past it
  for (const [d0, d1] of [[SALOON[1], ENDS[1]], [ENDS[0], SALOON[0]]] as Span[]) {
    lining(kit, kind, [d0, d1], LOW);
    strip(kit, [d0 + 0.3, d1 - 0.3], LOW);
  }
  for (const d of ENDS) bulkhead(kit, d, WHITE, 0, LOW + 0.1, true);
  bulkhead(kit, 109, OAK, 0, LOW + 0.1);
  // rails to hold on to beside the doors
  for (const s of [1, -1]) for (const d of [110.6, 116.6]) kit.add(STEEL, rod(0.13, 6.5, 'y', d - L / 2, 13.5, s * (out(13) - DEEP - 0.4), 7));
  lavatory(kit);
  const shelf: Span = [SALOON[1] + 0.3, SALOON[1] + 5];
  for (const s of [1, -1] as const) {
    const deep = Math.abs(s * (out(TABLE) - DEEP) - way) - 2.1;
    partition(kit, shelf[1], OAK, s, s * (out(TABLE) - DEEP - deep), LOW);
    for (const y of [9.6, 13.3, 17]) {
      put(kit, STEEL, ...[0.2, 0.4, 0.6, 0.8].map((k): Solid => [shelf, [y, y + 0.12], about(s * (out(y) - DEEP - deep * k), 0.14)]));
      const n = Math.round(y) + (s > 0 ? 1 : 0);
      if (n % 4) put(kit, BAGS[n % 6], [about(shelf[0] + 2.2, 1.5), [y + 0.12, y + 2.3], inwards(s, 0.5, Math.min(deep - 0.3, 3), y + 2)]);
    }
  }
}

/** A cell on the right at the rear end, with a basin under a mirror. */
function lavatory(kit: Assembly): void {
  const [d0, d1] = [1, 11.4];
  put(kit, WHITE, [[d0, d1], [FLOOR, LOW], about(2.3, 0.1)]);
  for (const d of [d0, d1]) partition(kit, d, WHITE, 1, 2.3, LOW);
  put(kit, STEEL, [about(5.4, 1.9), [FLOOR, 19.4], about(2.18, 0.06)], [[9.6, 11.3], [11.2, 11.7], [3.6, 7.4]]);
  put(kit, SCREENS, [[11.2, 11.3], [13.2, 18], [4, 7]]);
  put(kit, LINEN, [[1.2, 4.2], [FLOOR, 9.2], [4.2, 7]], [[1.2, 1.8], [9.2, 12], [4, 7.2]]);
}

// ---------------------------------------------------------------------------
// The bar and the kitchen

function bar(kit: Assembly): void {
  lining(kit, 'service', BAR, LOW);
  strip(kit, BAR, LOW);
  bulkhead(kit, BAR[0], WHITE, 0, LOW + 0.1);
  for (const [d0, d1] of [[ENDS[0], BAR[0]], [112, ENDS[1]]] as Span[]) {
    lining(kit, 'service', [d0, d1], LOW, WHITE);
    strip(kit, [d0 + 0.3, d1 - 0.3], LOW);
  }
  for (const d of ENDS) bulkhead(kit, d, WHITE, 0, LOW + 0.1, true);
  bulkhead(kit, BAR[1], OAK, 5.6, LOW + 0.1);
  // boards to stand at under the windows, broad on the left, with a rail of steel on the right
  put(kit, OAK, [[9.2, 29.5], [12, 12.35], inwards(-1, 0, 2.5)], [[9.2, 30.5], [12, 12.35], inwards(1, 0, 1.3)]);
  put(kit, GRAIN, [[9.2, 29.5], [12.35, 12.38], inwards(-1, 1.2, 1.26)]);
  for (const d of [13, 20.5, 28]) put(kit, STEEL, [about(d, 0.12), [FLOOR, 12], inwards(-1, 2, 2.3)]);
  kit.add(STEEL, rod(0.14, 21.3, 'x', 19.85 - L / 2, 12.9, out(12.9) - DEEP - 1.5, 7));
  // the case with the cakes, which has a light in it
  put(kit, BLACK, [[31.6, 34.8], [FLOOR, 8], [-7.6, -1.4]], [[31.5, 34.9], [13, 13.3], [-7.7, -1.3]]);
  put(kit, LINEN, [[34.4, 34.8], [8, 13], [-7.6, -1.4]]);
  for (const y of [8, 9.7, 11.4]) {
    put(kit, GLASS, [[31.8, 34.5], [y, y + 0.1], [-7.5, -1.5]]);
    for (let k = 0; k < 6; k++) put(kit, [OAK, RED, LINEN, WALNUT][(k + Math.round(y)) % 4], [[32.3, 33.5], [y + 0.1, y + 0.75], about(-6.9 + k * 0.96, 0.32)]);
  }
  put(kit, STRIP, [[32, 32.2], [12.8, 12.98], [-7.4, -1.6]]);
  // the counter, round at its end
  put(kit, OAK, [[34.9, 38.8], [FLOOR, 12.6], [-1.2, 1]]);
  kit.add(OAK, rod(1.95, 12.6 - FLOOR, 'y', 36.85 - L / 2, (12.6 + FLOOR) / 2, 1, 20));
  kit.add(GRAIN, rod(2.1, 0.25, 'y', 36.85 - L / 2, 12.72, 1, 20));
  // two machines for the coffee on a board at the wall, and what one drinks it from
  put(kit, OAK, [[37, 39.2], [FLOOR, 12.6], [-8, -1.2]]);
  for (const z of [-6.2, -2.7]) {
    put(kit, BLACK, [[37.3, 39], [12.6, 16.8], about(z, 1.15)]);
    put(kit, SCREENS, [[37.2, 37.4], [15.1, 16.4], about(z, 0.9)]);
    put(kit, STEEL, [[37.1, 37.4], [13, 13.2], about(z, 0.8)]);
  }
  for (let k = 0; k < 4; k++) kit.add(WHITE, rod(0.28, 0.5, 'y', 38 - L / 2, 12.9, -5 + k * 0.35, 8));
  // a mat in the middle
  put(kit, LINES, [[12, 28], [FLOOR, FLOOR + 0.05], about(0, 2.6)]);
}

function galley(kit: Assembly): void {
  const whole: Span = [BAR[1] + 0.2, 112];
  lining(kit, 'service', whole, LOW, WHITE);
  strip(kit, whole, LOW, -2);
  strip(kit, whole, LOW, 4.75, 0.7);
  put(kit, OAK, [whole, [FLOOR, LOW], about(SCREEN, 0.12)]);
  put(kit, WHITE, [whole, [FLOOR, LOW], about(SCREEN - 0.14, 0.1)]);
  bulkhead(kit, whole[1], WHITE, 0, LOW + 0.1);
  put(kit, STEEL, [[50, 100], [FLOOR, 12.2], inwards(-1, 0, 3.6)], [[50, 100], [FLOOR, 12], [SCREEN - 3.2, SCREEN - 0.2]], [[52, 99], [17.9, 18.1], [SCREEN - 2, SCREEN - 0.2]], [[71, 76.6], [12.2, 20.5], inwards(-1, 0.1, 3.4, 20)]);
  // the stove with its pots, an oven, and plates on the shelf
  for (let k = 0; k < 4; k++) kit.add(BLACK, rod(0.95, 0.1, 'y', 59.5 + k * 2.6 - L / 2, 12.25, -6.6, 12));
  kit.add(STEEL, rod(0.85, 1.5, 'y', 59.5 - L / 2, 13, -6.6, 12), rod(0.75, 1, 'y', 64.7 - L / 2, 12.8, -6.6, 12));
  put(kit, BLACK, [[71.6, 76], [13.2, 16.4], inwards(-1, 3.3, 3.5, 20)]);
  for (let k = 0; k < 9; k++) kit.add(k % 3 ? WHITE : STEEL, rod(0.75, 0.5 + (k % 3) * 0.35, 'y', 56 + k * 4.4 - L / 2, 18.45, SCREEN - 1.1, 10));
  for (let k = 0; k < 6; k++) kit.add(WHITE, rod(0.8, 0.1, 'y', 79 + k * 1.8 - L / 2, 12.3, -6.5, 12)).add(BAGS[k % 2 ? 5 : 3], rod(0.4, 0.2, 'y', 79 + k * 1.8 - L / 2, 12.4, -6.5, 7));
  // where the staff sits down for a moment
  partition(kit, 101, WHITE, -1, SCREEN - 0.2, LOW);
  put(kit, OAK, [[105, 108], [TABLE - 0.25, TABLE], inwards(-1, 0, 3.4)]);
  put(kit, LEATHER.class2, [[108.6, 110.4], [CUSHION - 0.6, CUSHION], inwards(-1, 0.3, 3.4)], [[110.2, 110.7], [CUSHION - 0.6, BACK], inwards(-1, 0.3, 3.4)]);
}

// ---------------------------------------------------------------------------
// Lamps, places and people

const KINDS = ['class1', 'class2', 'service'] as const;
const roomOf = (kind: string): string => `swiss-panorama-${kind}`;
const along = ([d0, d1]: Span, count: number, y: number, z = 0): [number, number, number][] => Array.from({ length: count }, (_, i) => [d0 + ((i + 0.5) * (d1 - d0)) / count - L / 2, y, z]);
/** Where the light comes from: along the strips, as many points as it takes for it to be even. */
export const ROOMS_GLACIER: readonly { name: string; lamps: [x: number, y: number, z: number][] }[] = KINDS.map((kind) => ({
  name: roomOf(kind),
  lamps: kind === 'service' ? [...[4, 114.7].flatMap((d) => along([d, d], 1, LOW - 0.6)), ...along(BAR, 5, LOW - 0.6), ...along([BAR[1], 112], 9, LOW - 0.6, -2), ...along([BAR[1], 112], 9, LOW - 0.6, 5)] : [...along(SALOON, 14, CEILING - 0.6), ...along([SALOON[1], ENDS[1]], 3, LOW - 0.6), ...along([ENDS[0], SALOON[0]], 2, LOW - 0.6), [6 - L / 2, LOW - 0.6, 5]],
}));

const EYES = 14.9;
const UP = 16.5;
function places(kind: (typeof KINDS)[number]): Room {
  // in the bar one stands at the boards under the windows
  if (kind === 'service') return { seats: [[15, UP, -3.2], [24, UP, 3.6], [22, UP, -3.2]].map(([d, y, z]) => [d - L / 2, y, z] as const), aisle: { y: UP, from: 10 - L / 2, to: 30 - L / 2, z: 1.5 }, pitch: -0.06, yaw: 0.5 };
  // whoever sits by the window and looks ahead, where nobody does yet, the middle of the coach first
  const at = PLACES[kind];
  const seats = [0, at.length - 1].flatMap((place) => [2, 3, 1, 4, 0, 5].filter((bay) => !isTaken(bay, 1, place)).slice(0, 3).map((bay) => [BAYS[bay] - HALF + 2.3 - L / 2, EYES, at[place]] as const));
  return { seats, aisle: { y: UP, from: BAYS[0] - L / 2, to: BAYS[5] - L / 2, z: WAY[kind] }, pitch: -0.04, yaw: 0.35 };
}
const ROOMS = Object.fromEntries(KINDS.map((kind) => [kind, places(kind)]));
export const seatsOfGlacier = (model: string): Room | undefined => ROOMS[unlit(model)];

const PEOPLE: readonly Omit<Person, 'coat'>[] = [
  { below: '#2f3a52', hair: '#6b4a30' },
  { below: '#3c3f46', hair: '#c9a66b', bob: true, does: 'drinks' },
  { below: '#4a4f5a', hair: '#8d8984', does: 'reads' },
  { below: '#39455e', hair: '#3a2f2a', bob: true },
  { below: '#55524a', hair: '#2b2321' },
];
const COOK: Person = { coat: '#f2eee4', below: '#6a6f78', hair: '#4a3526', hat: { kind: 'cook', colour: '#fbf8f0' } };
const STEWARD: Person = { coat: '#2b2d31', below: '#25272b', hair: '#4a3526', apron: '#b5322f', does: 'serves' };

function board(kit: Assembly, kind: (typeof KINDS)[number]): void {
  const stand = (who: Person, d: number, z: number, turn: number): void => person(kit, who, [d - L / 2, FLOOR, z], turn, null, true);
  const who = (n: number): Person => ({ ...PEOPLE[n % PEOPLE.length], coat: COATS[(n * 3 + 1) % COATS.length] });
  if (kind === 'service') {
    stand(STEWARD, 35.8, -4.4, Math.PI);
    stand(who(1), 18.5, 5.2, -Math.PI / 2);
    stand(COOK, 66, -3.2, Math.PI / 2);
    stand({ ...COOK, hair: '#8d8984' }, 84, -2.6, Math.PI / 2);
    return;
  }
  for (const { bay, ahead, z, n } of taken(kind)) person(kit, who(n), [BAYS[bay] - ahead * (HALF - 2.1) - L / 2, CUSHION, z], ahead > 0 ? 0 : Math.PI, CUSHION - FLOOR, true);
  stand(STEWARD, BAYS[kind === 'class1' ? 3 : 4] + 6.6, WAY[kind], Math.PI);
}

export function furnish(kit: Car, kind: string): void {
  const one = KINDS.find((name) => name === kind)!;
  kit.room(roomOf(kind), (room) => {
    if (one !== 'service') return saloon(room, one);
    bar(room);
    galley(room);
  }).folk((room) => board(room, one), roomOf(kind));
}
