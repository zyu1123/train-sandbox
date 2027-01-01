import { type Assembly, bar, box, rod } from '../../../drawing/build';
import { paint } from '../../../drawing/ink';
import { type BogieStyle, slabUp } from '../../kit';

/**
 * The bogies of an HST: the BP10 under its power cars, after the drawing of
 * its side and its plan in the railway's folder on the prototype, and the BT10
 * under its coaches, after photographs. Lengths are from the pivot.
 */

const FRAME = paint('#6d675c');
const DARK = paint('#4c4841');
const COIL = paint('#868071');

type Line = readonly (readonly [number, number])[];

const swapped = (line: Line, way: number): [number, number][] => (way > 0 ? line.map(([x, y]) => [x, y]) : [...line].reverse().map(([x, y]) => [-x, y]));

/** A coil spring standing between two heights: a few turns round a dark core. */
function coil(kit: Assembly, x: number, y0: number, y1: number, z: number, r: number, turns: number): void {
  const step = (y1 - y0) / turns;
  kit.add(DARK, rod(r * 0.76, y1 - y0, 'y', x, (y0 + y1) / 2, z, 10));
  for (let i = 0; i < turns; i++) kit.add(COIL, rod(r, step * 0.55, 'y', x, y0 + (i + 0.5) * step, z, 12));
}

const BP10 = { base: 17.57, wheel: 3.446 };
/** Half of the side of its frame, from the middle of the bogie to the end. */
const BEAM: Line = [[0, 4.47], [5.6, 4.47], [8.4, 5.04], [13.46, 5.09], [13.46, 5.87], [11.05, 6.06], [6.76, 6.5], [0, 6.5]];
/** The arm that an axle turns in: it swings about a pin on the frame, and its other end is held by a spring and a damper. */
const ARM: Line = [[4.4, 3.2], [5.3, 2.5], [7.9, 2.25], [10, 1.8], [12.5, 1.75], [13.4, 2.6], [13.4, 3.5], [11.2, 3.75], [9.9, 4.4], [7.7, 4.4], [6.4, 3.75], [4.4, 3.9]];

/** One end of a power car's bogie on one side of it. */
function bp10End(kit: Assembly, way: 1 | -1, s: 1 | -1): void {
  const axle = BP10.base / 2;
  kit.add(FRAME, slabUp(swapped(BEAM, way), 0.85, s * 6.79), slabUp(swapped(ARM, way), 0.55, s * 6.45));
  kit.add(FRAME, rod(1.04, 0.8, 'z', way * axle, BP10.wheel, s * 7.25, 20), rod(0.62, 0.3, 'z', way * axle, BP10.wheel, s * 7.7, 14));
  coil(kit, way * 6.6, 3.7, 4.95, s * 6.9, 0.72, 3);
  coil(kit, way * 11.45, 3.55, 5.15, s * 6.9, 0.72, 3);
  // the damper beside the outer spring leans, and hangs from a bracket on the frame
  kit.add(DARK, bar([way * 13.1, 5.2, s * 7.3], [way * 12.4, 2, s * 7.3], 0.6));
  kit.add(COIL, box(1.1, 0.5, 0.7, way * 12.75, 5.5, s * 7.8));
  // two tall springs side by side carry the body
  coil(kit, way * 2.03, 6.4, 7.3, s * 6.6, 0.9, 2);
}

function bp10(kit: Assembly, front: 1 | -1): void {
  for (const s of [1, -1] as const) {
    for (const way of [1, -1] as const) bp10End(kit, way, s);
    // the damper that lies along the frame, and the rope by which the bogie is lifted with the body
    kit.add(DARK, rod(0.52, 4.2, 'x', -1.7, 3.55, s * 7, 12), box(0.7, 1.4, 0.7, 0.5, 3.9, s * 6.95), box(0.7, 1.2, 0.7, -3.9, 4, s * 6.95));
    kit.add(COIL, bar([-6.2, 4.9, s * 7.75], [-6.2, 6.9, s * 7.75], 0.34));
  }
  for (const x of [-13.05, 13.05]) kit.add(FRAME, box(0.9, 0.8, 12.4, x, 5.45, 0));
  // the transom, and the motors that hang from it between the wheels
  kit.add(FRAME, box(6.4, 1.6, 12.4, 0, 5.4, 0));
  for (const x of [-4.4, 4.4]) kit.add(DARK, box(4.6, 3.4, 7.6, x, 3.6, 0));
  // the irons before the first wheels clear the rails; behind the last ones there is a box
  for (const s of [1, -1]) kit.add(DARK, bar([front * 13.4, 5.2, s * 5.2], [front * 13.6, 0.9, s * 5.2], 0.3));
  kit.add(DARK, box(1.9, 2.6, 4, front * -13.9, 3.6, 0));
}

const BT10 = { base: 17.57, wheel: 3.09 };
const STRAIGHT: Line = [[-13.05, 4.68], [0, 4.57], [13.05, 4.68], [13.05, 5.65], [12.8, 5.82], [7.5, 6.12], [0, 6.04], [-7.5, 6.12], [-12.8, 5.82], [-13.05, 5.65]];
/** Its arm runs from a bracket below the frame past the axle to a tray, on which the spring and the damper stand. */
const TRAILING: Line = [[3.6, 4.62], [4.66, 2.72], [5.76, 2.65], [7, 2.53], [7.63, 2.13], [8.56, 1.73], [9.81, 1.6], [11.4, 1.62], [12.62, 2.16], [12.62, 2.47], [10.44, 2.52], [10.16, 2.9], [9.66, 3.83], [8.88, 4.27], [7.78, 4.08], [6.7, 3.95], [6.85, 4.62]];

function bt10(kit: Assembly): void {
  const axle = BT10.base / 2;
  for (const s of [1, -1] as const) {
    kit.add(FRAME, slabUp(STRAIGHT, 0.55, s * 6.4));
    for (const way of [1, -1] as const) {
      kit.add(FRAME, slabUp(swapped(TRAILING, way), 0.42, s * 6.35), rod(0.87, 0.6, 'z', way * axle, BT10.wheel, s * 6.9, 18));
      kit.add(COIL, rod(0.6, 0.2, 'z', way * axle, BT10.wheel, s * 7.25, 12), rod(0.26, 2.3, 'y', way * 12.15, 3.55, s * 6.7, 8));
      coil(kit, way * 10.65, 2.45, 4.72, s * 6.5, 0.78, 5);
    }
    // between the arms a drum stands on the plank that hangs below the springs of the body
    kit.add(COIL, rod(1.55, 1.1, 'y', -0.45, 3.37, s * 5.9, 18));
    kit.add(FRAME, slabUp([[-3.26, 2.72], [-3, 1.95], [3.1, 1.95], [3.45, 2.72]], 0.5, s * 6.55), box(0.36, 2.2, 0.5, -2.45, 3.6, s * 6.5), box(1.1, 1.05, 0.4, 1.95, 4.2, s * 6.95));
    // the rod that turns with the body as it leans
    kit.add(DARK, rod(0.2, 4.4, 'x', 4.4, 3.05, s * 7.05, 8), rod(0.4, 0.9, 'x', 2.35, 3.05, s * 7.05, 10), rod(0.4, 0.95, 'x', 6.4, 3.12, s * 7.05, 10));
    // the body stands on air between the axles
    kit.add(DARK, rod(1.9, 0.75, 'y', 0, 6.3, s * 5.4, 16));
  }
  kit.add(FRAME, box(3.2, 1.4, 12, 0, 4.9, 0));
  for (const x of [-axle, axle]) for (const z of [-2.2, 2.2]) kit.add(DARK, rod(2.1, 0.8, 'z', x, BT10.wheel, z, 16));
}

/** Those at the front and at the rear of a power car, and those of the coaches. */
export const POWER_BOGIES: BogieStyle[] = ([1, -1] as const).map((front) => ({ ...BP10, frame: 'none', own: (kit) => bp10(kit, front) }));
export const COACH_BOGIE: BogieStyle = { ...BT10, frame: 'none', own: bt10 };
