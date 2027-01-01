import * as THREE from 'three';
import { bar, box, facePolygon, rod, shade } from '../../../../drawing/build';
import { paint } from '../../../../drawing/ink';
import { type Car, FacePen, M } from '../../../kit';
import type { Paper, Point, Spot } from '../../kit/papered';
import { BLACK, RED, REACH, SILVER, type Sheet, YELLOW } from './f7-paint';
import { HALF, SKIRT, front } from './f7-shape';

/** What the F7 with a cab and the one without have in common. `at` tells where along a vehicle a distance `d` from its front coupler is. */

export const DARK = paint('#3b3f41');
export const SILVER_COAT = paint('#c9ccc8');
export const twice = (make: (s: 1 | -1) => void): void => { make(1); make(-1); };
/** A pipe bent at some points. */
export const pipe = (thick: number, ...points: Spot[]): THREE.BufferGeometry[] => points.slice(1).map((to, i) => bar(points[i], to, thick));

/** What a skin is cut from: a front if there is one, both sides and the roof, whichever it faces most. */
export function papers(face: HTMLCanvasElement | null, sides: readonly HTMLCanvasElement[], roof: HTMLCanvasElement, { rear, long }: Sheet, middle: number): Paper[] {
  const { broad, low, high, side } = REACH;
  const along = (x: number): number => (rear - middle + x) / long;
  const up = (y: number): number => (y - low) / (side - low);
  const flank = ({ x, z }: THREE.Vector3, s: number): boolean => s * z > (face ? 0.8 * Math.hypot(x, z) : 0);
  const list: Paper[] = [
    { canvas: roof, at: ([x, , z]) => [along(x), 0.5 + z / (2 * broad)], shows: (way) => way.y > 0.74 },
    { canvas: sides[0], at: ([x, y]) => [along(x), up(y)], shows: (way) => flank(way, 1) },
    { canvas: sides[1], at: ([x, y]) => [1 - along(x), up(y)], shows: (way) => flank(way, -1) },
  ];
  if (face) list.push({ canvas: face, at: ([, y, z]) => [0.5 - z / (2 * broad), (y - low) / (high - low)], shows: () => true });
  return list;
}

/** The section of the body as (a, height) up the right side to the middle of the roof. */
export const section = (): Point[] => front().map((row): Point => [row[row.length - 1][1], row[row.length - 1][2]]);

/** A wall across the end of a body, and before the door in it the bellows that touch those of the next vehicle. */
export function wall(kit: Car, x: number, way: 1 | -1): void {
  const right = section().filter((p, i, all) => !i || Math.hypot(p[0] - all[i - 1][0], p[1] - all[i - 1][1]) > 0.3 || i === all.length - 1);
  const round = [...right, ...right.slice(0, -1).map(([a, h]): Point => [-a, h]).reverse()];
  const pen = new FacePen(HALF, SKIRT, round[right.length - 1][1], 14);
  pen.fill(-HALF, HALF, pen.low, pen.high, shade(SILVER, 0.72));
  pen.fill(-HALF, HALF, pen.low, 8.87, shade(SILVER, 0.8));
  for (const [a, b] of [[-HALF, -4.4], [4.4, HALF]]) {
    pen.fill(a, b, 8.87, 10.87, BLACK);
    pen.fill(a, b, 8.87, 10.58, YELLOW);
    pen.fill(a, b, 8.87, 9.93, RED);
  }
  const end = facePolygon(round, way * x);
  kit.paste(pen.canvas, way > 0 ? end : end.rotateY(Math.PI));
  for (const [deep, wide, low, high] of [[0.5, 6.7, 8.6, 23], [1.1, 7.7, 8, 23.6], [1.8, 6.7, 8.6, 23], [2.7, 7.7, 8, 23.6]]) {
    kit.add(M.bellows, box(0.62, high - low, wide, x + way * (deep - 0.31), (low + high) / 2, 0));
  }
}

/** A cap over a fan or over an outlet of the roof: its middle, its radius, how far its edge is up, and how high it is domed. */
function cap(kit: Car, x: number, r: number, foot: number, dome: number): void {
  kit.add(DARK, rod(r * 0.8, foot + 0.6, 'y', x, 26.6 + foot / 2, 0, 18));
  const line = Array.from({ length: 6 }, (_, i): THREE.Vector2 => new THREE.Vector2(r * Math.cos((i * Math.PI) / 10), dome * Math.sin((i * Math.PI) / 10)));
  kit.add(paint('#b3b6b3'), new THREE.LatheGeometry([new THREE.Vector2(0, -0.12), ...line], 24).translate(x, 26.75 + foot, 0));
}

/** The caps over the fans, and between them the two outlets for the smoke. */
export function roofGear(kit: Car, at: (d: number) => number, [first, ...fans]: readonly number[], outlets: readonly number[]): void {
  cap(kit, at(first), 2.7, 0.45, 0.5);
  for (const d of fans) cap(kit, at(d), 1.95, 0.55, 0.75);
  for (const d of outlets) kit.add(paint('#45443f'), box(2.6, 1.9, 1.5, at(d), 27.6, 0), box(2.9, 0.4, 1.9, at(d), 27, 0));
}

/** Rails beside the doors and at an end, and the steps that hang below them. */
export function climbs(kit: Car, at: (d: number) => number, doors: readonly number[], ends: readonly number[], ladders: readonly number[]): void {
  const spot = (d: number, a: number, h: number, s: number): Spot => [at(d), h, s * a];
  twice((s) => {
    for (const d of doors) kit.add(SILVER_COAT, ...pipe(0.26, spot(d, 9.3, 17.3, s), spot(d, 9.82, 17.25, s), spot(d, 9.82, 8.6, s), spot(d, 9.3, 8.55, s)));
    for (const d of ends) kit.add(SILVER_COAT, ...pipe(0.24, spot(d, 9.3, 14.1, s), spot(d, 9.8, 14, s), spot(d, 9.8, 8.8, s), spot(d, 9.3, 8.7, s)));
    for (const d of ladders) {
      for (const e of [-1.15, 1.15]) kit.add(SILVER_COAT, bar(spot(d + e, 9.2, 8, s), spot(d + e * 0.92, 8.85, 3.6, s), 0.24));
      for (const [h, a] of [[3.6, 8.75], [5.7, 8.9]]) kit.add(SILVER_COAT, box(2.4, 0.18, 0.8, at(d), h, s * a));
    }
  });
}
