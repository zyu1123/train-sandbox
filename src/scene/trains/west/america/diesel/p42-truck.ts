import { type Assembly, bar, box, rod } from '../../../../drawing/build';
import { paint } from '../../../../drawing/ink';
import { type BogieStyle, M, prism, slabUp } from '../../../kit';

/**
 * What the P42 runs on, and what hangs between its trucks. They came from Krupp: a slender welded frame, held by a tall coil spring before and behind
 * either axle, with a damper over each of the boxes. Measured on 41 and 88; `x` runs from the pivot, and both halves are alike.
 */

const COAT = paint('#746e65');
const DARK = paint('#56524d');
const COIL = paint('#8d867b');
const WHEEL = 3.175;
const AXLE = 8.5;

/** A coil spring standing between two heights: a few turns round a dark core. */
function coil(kit: Assembly, x: number, y0: number, y1: number, z: number, r: number, turns: number): void {
  const step = (y1 - y0) / turns;
  kit.add(DARK, rod(r * 0.76, y1 - y0, 'y', x, (y0 + y1) / 2, z, 8));
  for (let i = 0; i < turns; i++) kit.add(COIL, rod(r, step * 0.5, 'y', x, y0 + (i + 0.5) * step, z, 12));
}

function truck(kit: Assembly): void {
  kit.add(DARK, box(4.4, 2.2, 13, 0, 4.4, 0));
  for (const e of [1, -1]) kit.add(DARK, box(0.9, 1, 13.4, e * 13, 5.7, 0), box(4.6, 3.4, 8, e * 4.4, 3.9, 0));
  for (const s of [1, -1]) {
    // the side of the frame dips between the axles
    kit.add(COAT, slabUp([[-13.4, 5.5], [-5.2, 5.6], [-3, 4.4], [3, 4.4], [5.2, 5.6], [13.4, 5.5], [13.4, 6.5], [5.6, 6.6], [3.2, 5.7], [-3.2, 5.7], [-5.6, 6.6], [-13.4, 6.5]], 0.45, s * 7));
    kit.add(COAT, box(3.2, 2.6, 1.5, 0, 3.2, s * 7.1), rod(0.5, 2.7, 'y', 0, 5.3, s * 8.05, 10), box(1.1, 0.5, 1.2, 0, 6.5, s * 7.7));
    for (const e of [1, -1]) {
      const x = e * AXLE;
      // the box of the bearing, with an arm on either side that carries a spring
      kit.add(COAT, box(2.7, 2.6, 1.3, x, 3.2, s * 7), rod(1, 0.5, 'z', x, WHEEL, s * 7.85, 16), box(7.4, 0.75, 1.6, x, 3.35, s * 7));
      for (const side of [-3.1, 3.1]) coil(kit, x + side, 3.7, 5.7, s * 7, 0.95, 4);
      kit.add(DARK, rod(0.5, 2.6, 'y', x, 5.2, s * 8.1, 10), box(0.5, 0.5, 1, x, 4.1, s * 7.7), box(0.9, 0.45, 1.2, x, 6.4, s * 7.7));
      kit.add(DARK, bar([x - e * 1.3, 3.2, s * 7.5], [e * 1.2, 2.7, s * 7.5], 0.5));
      // a shoe of the brake beside the wheel
      kit.add(DARK, box(0.8, 2.4, 1.1, x + e * 3.75, 2.9, s * 5));
      kit.add(DARK, box(0.4, 2, 0.5, x + e * 3.75, 4.8, s * 5.1));
    }
  }
}

export const TRUCK_P42: BogieStyle = { base: 2 * AXLE, wheel: WHEEL, frame: 'none', own: truck };

/** The fuel tank, which is as wide as the body, and what hangs under it on either side. `at` tells where a distance from the tip of the nose is. */
export function tanks(kit: Assembly, at: (d: number) => number, low: string): void {
  const coat = paint(low);
  kit.add(coat, slabUp([[at(88.4), 7.32], [at(83), 4.86], [at(43.2), 4.86], [at(39), 7.32]], 9.36));
  // a round tank for air on the right, and a plate before the rear truck
  kit.add(COAT, rod(1.55, 19.6, 'x', at(62), 3.25, 7.2, 16));
  for (const d of [55, 69]) kit.add(DARK, box(0.5, 2, 1.6, at(d), 4.4, 7.2));
  kit.add(COAT, box(6, 3.6, 0.4, at(82.6), 3.3, 8.1), box(0.6, 1.8, 0.6, at(81), 4.5, 7.8));
  // a box of wire mesh on the left, and pipes that cross over
  kit.add(M.grille, box(3.4, 3.4, 1.2, at(36.3), 4.2, -8));
  kit.add(DARK, box(3.8, 2.4, 1, at(36.3), 6.3, -8), box(9, 1.2, 9, at(62), 4.5, -1.5));
  kit.add(DARK, prism([[-8.6, 5], [-7.4, 3.1], [-4, 3.1], [-2.8, 5]], at(76), at(50)));
}
