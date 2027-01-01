import { type Assembly, bar, box, pipe, rod } from '../../../../drawing/build';
import { paint } from '../../../../drawing/ink';
import { SIDES, type Spot, pierced } from '../../../china/engines';
import type { Place } from '../../../china/modern';
import { type BogieStyle, type Car, type FacePen, M, type SidePen } from '../../../kit';
import { buffer, coupling } from '../../kit/draw-gear';

/**
 * What the goods wagons of Switzerland have in common: a frame of iron on two axles, with buffers and a screw
 * coupling at either end, and mostly a platform at one end for the man at the brake. That end is the rear one here.
 * x runs forwards from the middle of a wagon, y is the height above the rails.
 */

/** How long a wagon is over its buffers, and where its two axles are. */
export interface Under {
  long: number;
  axles: readonly [rear: number, front: number];
}

/** The commonest one: 9.83 m long, with its axles 5 m apart. Covered and low wagons were built on it, and those with barrels. */
export const COMMON: Under = { long: 61.44, axles: [-14.53, 16.72] };
/** From its beams to the plates of the buffers. */
export const BEAM = 3.875;
/** The frame reaches from this height to the floor. */
export const SOLE = 5.83;
export const FLOOR = 7.45;

export const IRON = paint('#544f49');
export const WHITE = '#ece6d6';
const RADIUS = 3.25;

/** What holds an axle: its boxes, each with a stack of leaves on it that hangs from the frame, and two guards of plate iron beside each. */
function sprung(kit: Assembly): void {
  kit.add(M.bogie, rod(0.42, 13.6, 'z', 0, RADIUS, 0, 8));
  for (const side of SIDES) {
    const z = side * 6.95;
    kit.add(M.bogie, box(1.7, 1.9, 1.5, 0, RADIUS, z), rod(0.6, 0.3, 'z', 0, RADIUS, side * 7.8, 10), box(0.8, 1.2, 0.8, 0, 4.7, z));
    [7.4, 5.4, 3.4].forEach((long, i) => kit.add(M.bogie, box(long, 0.27, 0.68, 0, 5.24 - i * 0.29, z)));
    for (const way of SIDES) {
      const leg: [number, number][] = [[way * 0.95, 1.55], [way * 1.45, 1.55], [way * 2.5, 6.9], [way * 0.95, 6.9]];
      kit.add(M.bogie, pierced(way > 0 ? leg : leg.reverse(), [], 0.13, side * 6.05), bar([way * 3.6, 5.2, z], [way * 4.3, 6.2, z], 0.36));
    }
    kit.add(M.bogie, box(3.1, 0.24, 0.34, 0, 1.7, side * 6.05));
    // the wheels are black on their backs too, which one sees below the other side
    kit.add(IRON, rod(RADIUS * 0.86, 0.1, 'z', 0, RADIUS, side * 4.42, 20));
  }
}

/** A lone axle in its guards. Older wagons have wheels with spokes. */
export const AXLE: BogieStyle = { base: 0, wheel: RADIUS, frame: 'none', wheels: ['#979186', '#5f5952', '#4e4943'], own: sprung };
export const SPOKED: BogieStyle = { ...AXLE, wheels: ['#a7a196', '#847d72', '#5f5952'], spokes: 9 };

/** The frame with all that hangs from it: beams, buffers and couplings, the hoses of the brake, and its shoes. */
export function underframe(kit: Car, { long, axles }: Under): void {
  const end = long / 2 - BEAM;
  const high = FLOOR - SOLE;
  kit.add(IRON, box(2 * end, 0.4, 15.6, 0, FLOOR - 0.2, 0), box(2 * end - 0.8, 0.9, 1.3, 0, 6.8, 0));
  for (const side of SIDES) {
    kit.add(IRON, box(2 * end, high, 0.42, 0, SOLE + high / 2, side * 8.05), box(0.42, high, 16.5, side * (end - 0.21), SOLE + high / 2, 0));
    const at: Place = (s, y, a) => [side * (long / 2 - s), y, side * a];
    for (const a of [-5.47, 5.47]) kit.add(IRON, ...buffer(at, a, 6.55, BEAM, 1.36));
    coupling(kit, at, 6.65, BEAM, IRON, M.steel);
    kit.add(M.black, ...pipe([at(BEAM, 6, -1.9), at(2.6, 5.6, -2), at(2, 4, -2.1), at(2.7, 2.7, -2.1)], 0.42));
  }
  // the cylinder of the brake and its tank, the rods to both axles, and a shoe for each wheel
  const middle = (axles[0] + axles[1]) / 2;
  kit.add(M.dark, rod(1.05, 3.6, 'x', middle + 2.6, 5, 2.6, 12), rod(1.2, 5, 'x', middle - 3, 4.9, -3, 12));
  for (const [x, z] of [[2.6, 2.6], [-1.6, -3], [-4.4, -3]]) kit.add(M.dark, box(0.5, 1.6, 0.5, middle + x, 6.4, z));
  kit.add(M.dark, bar([axles[0] + 4.2, 4.6, 0.7], [axles[1] - 4.2, 4.6, 0.7], 0.3));
  for (const [x, way] of [[axles[0], 1], [axles[1], -1]]) {
    kit.add(M.dark, box(0.34, 0.5, 9.6, x + way * 4, 3.1, 0), bar([x + way * 4, 3.1, 0.7], [x + way * 4.2, 6.6, 0.4], 0.34));
    for (const side of SIDES) kit.add(M.dark, box(0.6, 2.1, 0.9, x + way * 3.72, 3.3, side * 4.9), bar([x + way * 3.8, 4, side * 4.7], [x + way * 4.1, 7.1, side * 4.3], 0.26));
  }
}

/** The steps up to a platform or a door on either side of a wagon, between two distances, at some heights. They hang from the frame, each further out than the one above it. */
export function steps(kit: Car, x0: number, x1: number, heights: readonly number[], out = 8.65): void {
  const [low, top] = [Math.min(...heights), SOLE + 0.4];
  const at = (y: number): number => out + ((8.15 - out) * (y - low)) / (top - low);
  for (const side of SIDES) {
    for (const y of heights) kit.add(IRON, box(x1 - x0, 0.2, 1.1, (x0 + x1) / 2, y, side * at(y)));
    for (const x of [x0 + 0.7, x1 - 0.7]) kit.add(IRON, bar([x, low, side * (out - 0.2)], [x, top, side * 7.95], 0.26));
  }
}

/** The spindle of the hand brake on a platform, with its crank. */
export function crank(kit: Car, x: number, z: number, high: number): void {
  kit.add(IRON, rod(0.28, high - 9, 'y', x, high / 2 + 1.5, z, 8), rod(0.15, high - 4.4, 'y', x, high / 2 + 2.2, z, 6));
  kit.add(IRON, bar([x, high, z], [x, high + 0.1, z + 1.5], 0.24), bar([x, high, z + 1.4], [x, high + 0.9, z + 1.4], 0.24));
}

/** A rail round the outer edge of a platform at x, bent over from side to side, on some posts. */
export function railing(kit: Car, x: number, half: number, high: number, posts: readonly number[], coat = IRON): void {
  const spot = (y: number, z: number): Spot => [x, y, z];
  kit.add(coat, ...pipe([spot(SOLE + 0.3, half), spot(high - 0.8, half), spot(high, half - 0.8), spot(high, 0.8 - half), spot(high - 0.8, -half), spot(SOLE + 0.3, -half)], 0.26));
  kit.add(coat, ...posts.map((z) => bar(spot(FLOOR - 0.3, z), spot(high, z), 0.2)));
}

/** Lines between boards, across a sheet or up it. */
export function boards(pen: SidePen | FacePen, x0: number, x1: number, y0: number, y1: number, wide: number, color: string, upright = false): void {
  if (upright) for (let x = x0 + wide; x < x1 - 0.2; x += wide) pen.fill(x - 0.05, x + 0.05, y0, y1, color);
  else for (let y = y0 + wide; y < y1 - 0.2; y += wide) pen.fill(x0, x1, y - 0.05, y + 0.05, color);
}

/** The black patch that notes about the journey are written on with chalk, with a line round it. */
export function slate(pen: SidePen, x0: number, x1: number, y0: number, y1: number): void {
  pen.fill(x0, x1, y0, y1, '#3d3a37');
  pen.fill((x0 + x1) / 2 - 0.05, (x0 + x1) / 2 + 0.05, y0 + 0.3, y1 - 0.3, WHITE);
  pen.quiet(x0 + 0.2, x1 - 0.2, y0 + 0.2, y1 - 0.2);
}

/** Two white patches with a black one between them, which say what brake a wagon has. */
export function patches(pen: SidePen, x: number, y: number): void {
  for (const [i, color] of ['#e9e3d3', '#3a3734', '#e9e3d3'].entries()) pen.fill(x - 0.36, x + 0.36, y - i * 0.8, y - i * 0.8 + 0.8, color);
}
