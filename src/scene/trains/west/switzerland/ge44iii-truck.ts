import { type Assembly, bar, box, pipe, rod } from '../../../drawing/build';
import { paint } from '../../../drawing/ink';
import type { Place } from '../../china/modern';
import { type BogieStyle, M, slabUp } from '../../kit';

/** The bogies of a Ge 4/4 III, of which the skirts leave no more than the lower half to be seen, and what hangs between them. */

const FRAME = paint('#565856');
const PART = paint('#6b6d69');
const DARK = paint('#454846');
const TANK = paint('#64696a');
const LID = paint('#b5ab95');
const PLATE = paint('#8c9395');

const WHEEL = 3.567;
const AXLE = 8;

/** `way` points to the end of the engine that is nearer. */
function truck(kit: Assembly, way: 1 | -1): void {
  for (const s of [-1, 1]) {
    kit.add(FRAME, box(24.8, 1.2, 0.8, 0, 5.6, s * 6.6), box(5.4, 2.2, 0.8, 0, 4.4, s * 6.9));
    for (const e of [-1, 1]) {
      const x = e * AXLE;
      kit.add(FRAME, box(2.7, 2.5, 1.3, x, WHEEL, s * 6.6), bar([x - e * 1, 2.9, s * 6.9], [e * 2.2, 3.6, s * 6.9], 0.9));
      kit.add(PART, rod(0.95, 0.5, 'z', x, WHEEL, s * 7.4, 16), rod(0.8, 1.2, 'y', x, 5, s * 6.6, 10));
      // a pipe that blows sand before the wheel, and the block of the brake beside that
      kit.add(PART, ...pipe([[x + e * 4.3, 5.4, s * 6], [x + e * 4.4, 1.9, s * 5.9], [x + e * 3.2, 0.5, s * 5.2]], 0.26));
      kit.add(DARK, box(0.7, 1.9, 1, x - e * 3.95, WHEEL - 0.5, s * 5.1), bar([x - e * 4, 3.9, s * 5.1], [x - e * 4.4, 5.4, s * 5.1], 0.4));
    }
    // a long box beside the frame, with two small plates on it
    kit.add(PART, slabUp([[-1.5, 1.95], [6, 1.6], [6, 3.1], [5.6, 3.35], [-0.9, 3.35], [-1.5, 3]].map(([x, y]): [number, number] => [way * x, y]), 0.42, s * 7.55));
    for (const x of [2.4, 3.9]) kit.add(FRAME, box(0.9, 0.6, 0.1, way * x, 2.55, s * 7.99));
    kit.add(PART, bar([way * -1.2, 3.1, s * 7.4], [way * -2.3, 4.2, s * 7], 0.4), ...pipe([[way * 6, 3.1, s * 7.2], [way * 7.3, 1.2, s * 7.5], [way * 9.6, 1.3, s * 7.5], [way * 10.2, 3, s * 7.2]], 0.16));
  }
  kit.add(M.grille, box(20.6, 2.4, 9.6, 0, 4.9, 0));
  // the motors fill the room between the wheels
  for (const e of [-1, 1]) kit.add(DARK, box(4.6, 3.4, 8, e * 4, 3.3, 0));
}

const STYLE = { base: 2 * AXLE, wheel: WHEEL, frame: 'none', wheels: ['#a5a299', '#605e59', '#494742'] } as const;
export const TRUCKS_GE44: BogieStyle[] = [{ ...STYLE, own: (kit) => truck(kit, 1) }, { ...STYLE, own: (kit) => truck(kit, -1) }];

/** Under the floor: the transformer with its cooler, round tanks lying across, and on the right a plate before two of them. */
export function belly(kit: Assembly, at: Place): void {
  const upright = (line: readonly (readonly [number, number])[], half: number) => slabUp(line.map(([d, y]): [number, number] => [at(d, 0, 0)[0], y]).reverse(), half);
  kit.add(TANK, upright([[44.7, 7.9], [44.7, 2.9], [45, 2.1], [45.7, 1.55], [46.8, 1.3], [57.4, 1.3], [57.4, 7.9]], 7.9));
  kit.add(FRAME, box(3.7, 6, 13.4, ...at(59.2, 4.9, 0)));
  for (const [d, y] of [[37.7, 2.4], [39.95, 2.4], [62.6, 2.5], [64.7, 2.5]]) {
    kit.add(TANK, rod(1.08, 14.6, 'z', ...at(d, y, 0), 16));
    for (const s of [-1, 1]) kit.add(LID, rod(0.92, 0.12, 'z', ...at(d, y, s * 7.32), 16)).add(DARK, box(0.4, 4.6, 0.8, ...at(d, 5.7, s * 5)));
  }
  for (const s of [-1, 1]) {
    for (const [d0, d1] of [[41.3, 42.2], [42.6, 43.2]]) kit.add(FRAME, bar(at(d0, 4.6, s * 7.4), at(d1, 1.7, s * 7.4), 0.24));
    kit.add(FRAME, box(1.9, 0.55, 1, ...at(42.7, 1.65, s * 7.4)), box(3, 0.4, 0.9, ...at(42.1, 4.6, s * 7.4)), box(0.4, 3.4, 0.5, ...at(41.4, 6.2, s * 7.4)));
  }
  kit.add(PLATE, box(7.5, 3, 0.16, ...at(61.65, 2.5, 8.42)));
  for (const d of [58.6, 64.8]) kit.add(FRAME, box(0.5, 5, 0.4, ...at(d, 5.4, 8.18)));
}
