import { type Assembly, bar, box, rod } from '../../../../drawing/build';
import { paint } from '../../../../drawing/ink';
import { type BogieStyle, slabUp } from '../../../kit';
import type { Point } from '../../kit/papered';

/**
 * What an Acela runs on. The trucks of the power cars are measured on 2030, seen from the side: a welded frame that dips between the axles, and a
 * bracket that comes down from the body towards the nearer end of the vehicle, with a damper against swaying behind it.
 */

const FRAME = paint('#61707a');
const DARK = paint('#49545b');
const PART = paint('#87929a');
const WHEELS = ['#c2bfb6', '#97948c', '#66635e'] as const;

/** `t` runs from the pivot towards the nearer end of the vehicle, which is where `way` points. */
const driven = (way: 1 | -1) => (kit: Assembly): void => {
  const placed = (line: readonly Point[]): Point[] => line.map(([t, h]) => [way * t, h]);
  kit.add(DARK, box(4.6, 2.2, 13.7, 0, 4.2, 0), box(1, 0.9, 13.7, 10.5, 4.9, 0), box(1, 0.9, 13.7, -10.5, 4.9, 0));
  for (const e of [1, -1]) kit.add(DARK, box(4.4, 3, 9.4, e * 4.3, 3.8, 0));
  for (const s of [1, -1]) {
    kit.add(FRAME, slabUp(placed([[-11.1, 4.6], [-7.5, 4.3], [-6.2, 2.83], [-4.8, 2.29], [-2.7, 1.8], [4.1, 1.84], [6.6, 2.46], [7.6, 4.2], [11.1, 4.6], [11.1, 5.3], [7.7, 5.5], [5.4, 4.4], [-1.3, 4.6], [-4.1, 5.7], [-11.1, 5.4]]), 0.4, s * 7.15));
    kit.add(DARK, slabUp(placed([[2, 6.4], [2, 5.9], [4.7, 3.8], [5.2, 3.5], [5.3, 6.4]]), 0.3, s * 8.05), box(1.2, 1.2, 1.2, way * 4.4, 4.9, s * 7.5));
    kit.add(PART, rod(0.36, 4, 'x', way * 2.3, 3.95, s * 8.4, 10), rod(0.24, 1.6, 'x', way * -0.4, 3.95, s * 8.4, 8), box(0.5, 0.6, 1.3, way * -1.1, 3.95, s * 8));
    for (const e of [1, -1]) {
      const x = e * AXLE;
      // the box of the bearing with its lid, springs on either side, and a damper standing on it
      kit.add(FRAME, box(2.6, 2.1, 1.2, x, 3.15, s * 7), box(5.6, 0.6, 1, x, 2.75, s * 7));
      kit.add(PART, rod(0.98, 0.5, 'z', x, WHEEL, s * 7.8, 16), rod(0.5, 0.24, 'z', x, WHEEL, s * 8.14, 10));
      for (const by of [-2.1, 2.1]) kit.add(DARK, rod(0.72, 1.7, 'y', x + by, 3.85, s * 7.1, 10));
      kit.add(PART, rod(0.32, 2.4, 'y', x + e * 0.9, 5.2, s * 8.1, 8), box(0.7, 0.5, 1.1, x + e * 0.9, 4, s * 7.7));
    }
  }
};

const [WHEEL, AXLE] = [3.175, 8.89];
const power = (way: 1 | -1): BogieStyle => ({ base: 2 * AXLE, wheel: WHEEL, frame: 'none', wheels: WHEELS, own: driven(way) });
export const POWER_TRUCKS = [power(1), power(-1)];

/** The coaches stand on springs filled with air, on a slender frame; a crossbeam over them tilts the body. */
function carrying(kit: Assembly): void {
  kit.add(DARK, box(3.6, 1.6, 13, 0, 4.7, 0), box(1.6, 1.4, 14.6, 2.6, 5.4, 0), box(1.6, 1.4, 14.6, -2.6, 5.4, 0), box(5, 2.4, 9.4, 4.9, 3.8, 0), box(5, 2.4, 9.4, -4.9, 3.8, 0));
  for (const s of [1, -1]) {
    kit.add(FRAME, slabUp([[-11.4, 4.1], [-6.4, 4], [-4.6, 2.5], [4.6, 2.5], [6.4, 4], [11.4, 4.1], [11.4, 4.8], [6, 5], [4, 3.7], [-4, 3.7], [-6, 5], [-11.4, 4.8]], 0.38, s * 6.95));
    kit.add(DARK, rod(1.6, 1.3, 'y', 0, 4.3, s * 7.2, 16), rod(1.75, 0.3, 'y', 0, 4.35, s * 7.2, 16));
    kit.add(PART, rod(0.33, 4.4, 'x', 3.4, 3.2, s * 7.9, 10), rod(0.2, 2, 'x', 0.6, 3.2, s * 7.9, 8), box(0.5, 0.8, 1, 5.6, 3.3, s * 7.5), box(0.5, 0.8, 1, -0.4, 3.2, s * 7.5));
    for (const e of [1, -1]) {
      const x = e * RUNNING;
      kit.add(FRAME, box(2.4, 1.9, 1.1, x, 2.95, s * 6.9), bar([x, 2.5, s * 6.9], [e * 4.6, 2.9, s * 6.9], 0.7));
      kit.add(PART, rod(0.9, 0.5, 'z', x, 2.86, s * 7.6, 14), rod(0.28, 2.1, 'y', x + e * 1.8, 4.2, s * 7.5, 8));
      for (const by of [-1.3, 1.3]) kit.add(DARK, rod(0.6, 1, 'y', x + by, 3.9, s * 7, 10));
    }
  }
}

const RUNNING = 9.35;
export const COACH_TRUCK: BogieStyle = { base: 2 * RUNNING, wheel: 2.86, frame: 'none', wheels: WHEELS, own: carrying };
