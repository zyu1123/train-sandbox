import * as THREE from 'three';
import { type Assembly, bar, box, pipe, rod } from '../../../../drawing/build';
import { type Paint, paint } from '../../../../drawing/ink';
import { pierced } from '../../../china/engines';
import { type BogieStyle, type Car, type Half, M, type SidePen, loft, mirrored } from '../../../kit';
import { knuckle } from '../knuckle';

/**
 * What the goods wagons of America had in common in the last years of steam.
 * Their sizes were taken from photographs, with the wheels and the trucks in
 * them as a measure. They have running numbers and stencils, but no names.
 */

/** What two of their couplers leave between the bodies. */
const GAP = 4.5;
export const WHITE = '#e6e2d4';
export const WOOD = paint('#8f7f6b');

/** The heights at which it goes on from `first` in equal steps. */
export const rising = (first: number, step: number, count: number): number[] => Array.from({ length: count }, (_, i) => first + i * step);

// ---------------------------------------------------------------------------
// Trucks

/** The side of a truck is one casting with the boxes of its axles, open around the springs in its middle and towards either wheel. */
const cast = (base: number) => (kit: Assembly): void => {
  const end = base / 2;
  const outline = mirrored([[0, 1.2], [2.5, 1.2], [end - 0.9, 2.05], [end + 0.9, 2.05], [end + 0.9, 3.55], [end - 0.6, 3.75], [2.3, 4.45], [0, 4.45]]);
  const hole: [number, number][] = [[1.95, 1.75], [2.5, 1.78], [end - 1, 2.5], [end - 1, 3.2], [2.3, 3.87], [1.95, 3.87]];
  const holes = [hole, hole.map(([x, y]): [number, number] => [-x, y]), mirrored([[1.35, 1.75], [1.35, 3.85]])];
  for (const side of [-1, 1]) {
    kit.add(M.bogie, pierced(outline, holes, 0.3, side * 6.15));
    for (const x of [-end, end]) kit.add(M.bogie, box(1.7, 1.7, 1.5, x, 2.77, side * 6.55)).add(M.dark, box(1.4, 1.4, 0.2, x, 2.8, side * 7.34));
    for (const x of [-0.62, 0.62]) {
      kit.add(M.bogie, rod(0.42, 1.34, 'y', x, 2.37, side * 6.2, 8));
      for (const y of [1.95, 2.35, 2.75]) kit.add(M.bogie, box(1.1, 0.16, 1, x, y, side * 6.2));
    }
  }
  kit.add(M.bogie, box(2.6, 0.95, 13, 0, 3.42, 0));
};

const truck = (base: number): BogieStyle => ({ base, wheel: 2.62, frame: 'none', own: cast(base) });
/** Under wagons for 50 tons, and under those for 70. */
export const TRUCK_50 = truck(10.48);
export const TRUCK_70 = truck(11.1);

// ---------------------------------------------------------------------------
// Under the floor

/** The sill along the middle, a bolster over either truck, the couplers, and the brake with its cylinder, its air tank and its valve. `coat` is the paint of all but the couplers. */
export function underframe(kit: Car, L: number, sole: number, inset: number, coat: Paint = M.dark): void {
  const x = L / 2 - inset;
  kit.add(coat, box(L - 1, 1.7, 2.3, 0, sole - 0.55, 0));
  for (const s of [-1, 1]) {
    kit.add(coat, box(2.4, 1, 15, s * x, sole - 0.3, 0));
    knuckle(kit, s * (L / 2 + GAP / 2), s === 1 ? 1 : -1, sole);
  }
  for (const [at, z] of [[7.4, 3], [11, 3], [-5.6, -3], [-10, -3], [0.6, 3]]) kit.add(coat, box(0.5, 0.7, 4.6, at, sole - 0.4, z));
  kit.add(coat, rod(1.15, 5, 'x', 9.2, sole - 1.5, 4.4, 12), rod(1.25, 6.4, 'x', -7.8, sole - 1.6, -4.4, 12), box(2.2, 1.7, 1.6, 0.6, sole - 1.4, 4.4));
  kit.add(coat, bar([6.8, sole - 1.5, 4.4], [2.6, sole - 1.1, 0.9], 0.3));
}

/** A step to climb up by, hanging down under a corner. */
export const step = (half: Half, u0: number, u1: number, from: number, low: number, z: number): void => {
  half.add(M.steel, ...pipe([[half.x(u0), from, z], [half.x(u0 + 0.2), low, z + 0.3], [half.x(u1), low, z + 0.3], [half.x(u1), from, z]], 0.26));
};

// ---------------------------------------------------------------------------
// What people climb about on

/** Puts something on a wall: from one place along it to another, between two heights, and from so far off the wall to so far. */
type Place = (from: number, to: number, y0: number, y1: number, near: number, far: number) => void;
export const onSide = (half: Half, coat: Paint, wall: number): Place => (u0, u1, y0, y1, near, far) => half.plate(coat, u0, u1, y0, y1, wall + near, wall + far);
export const onEnd = (half: Half, coat: Paint, wall = half.length / 2): Place => (z0, z1, y0, y1, near, far) =>
  void half.add(coat, box(far - near, y1 - y0, z1 - z0, wall + (near + far) / 2, (y0 + y1) / 2, (z0 + z1) / 2));

/** Two flat uprights and the rungs between them. */
export function ladder(place: Place, from: number, to: number, low: number, high: number, rungs: readonly number[], off = 0.5): void {
  for (const at of [from, to]) place(at - 0.12, at + 0.12, low, high, -0.05, off);
  for (const y of rungs) place(from, to, y - 0.1, y + 0.1, off - 0.24, off - 0.04);
}

/** Single irons to hold on to. */
export const irons = (place: Place, from: number, to: number, heights: readonly number[], off = 0.45): void => heights.forEach((y) => place(from, to, y - 0.1, y + 0.1, -0.05, off));

/** Three planks along the ridge, which the brakemen walked on while the train ran, and what they lie on. */
export function walk(kit: Assembly, x0: number, x1: number, ridge: number, on: readonly number[]): void {
  for (const z of [-1.05, 0, 1.05]) kit.add(WOOD, box(x1 - x0, 0.17, 0.92, (x0 + x1) / 2, ridge + 0.55, z));
  for (const x of on) kit.add(M.steel, box(0.4, 0.7, 2.9, x, ridge + 0.13, 0));
}

/** The wheel of the hand brake, upright on the front of a box: the side towards `way`. */
export function brakeWheel(kit: Assembly, x: number, y: number, z: number, coat: Paint = M.steel, way: 1 | -1 = 1): void {
  kit.add(coat, new THREE.TorusGeometry(1.75, 0.14, 4, 18).rotateY(Math.PI / 2).translate(x, y, z));
  for (const angle of [0, 1, 2]) kit.add(coat, box(0.14, 3.4, 0.2).rotateX((angle * Math.PI) / 3).translate(x, y, z));
  kit.add(coat, box(1.5, 1.7, 1.4, x - way * 0.8, y - 0.3, z));
}

// ---------------------------------------------------------------------------
// Walls

/** An end of steel with ribs pressed into it, which fade away towards its corners. */
export function pressed(half: Half, coat: Paint, wide: number, low: number, high: number, ribs: readonly number[]): void {
  const x = half.length / 2;
  const [flat, deep] = [wide - 1.7, 0.42];
  const levels = [[high, 0], ...ribs.flatMap((y) => [[y + 0.8, 0], [y + 0.32, deep], [y - 0.32, deep], [y - 0.8, 0]]), [low, 0]];
  half.add(coat, loft(levels.map(([y, out]) => [[x, y, wide], [x + out, y, flat], [x + out, y, -flat], [x, y, -wide]]), 0.45));
}

/** Rows of rivets, upright at some places along a side and level at some heights. */
export function rivets(pen: SidePen, color: string, upright: readonly number[], [low, high]: readonly [number, number], level: readonly number[] = [], step = 0.8): void {
  for (const u of upright) for (let y = low + 0.4; y < high; y += step) pen.fill(u - 0.07, u + 0.07, y, y + 0.14, color);
  for (const y of level) for (let u = 0.5; u < pen.width; u += step) pen.fill(u - 0.07, u + 0.07, y - 0.07, y + 0.07, color);
}

/** Stencils, one line below the other. */
export const stencils = (pen: SidePen, lines: readonly string[], u: number, y: number, size: number, color = WHITE, leading = 1.35): void =>
  lines.forEach((line, i) => pen.text(line, u, y - i * size * leading, size, color, undefined, 'narrow'));
