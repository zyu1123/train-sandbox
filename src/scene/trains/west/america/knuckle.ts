import { type Assembly, box, rod } from '../../../drawing/build';
import { paint } from '../../../drawing/ink';
import { tapered } from '../../kit';

/** The coupler of American trains, which takes hold of the next one like a hand of a hand: its outline from above as (ahead of its face, to its right). */
const HAND: [number, number][] = [[0, 1.35], [-1.35, 1.65], [-2.1, 0.85], [-2.1, -0.95], [-1.4, -1.65], [-0.5, -1.55], [0.35, -0.95], [0.05, -0.4], [-0.8, 0.15], [-0.8, 0.7]];
const IRON = paint('#6b574b');
const SHANK = paint('#55443a');

/** Such a coupler with its face at `x`, on a vehicle that ends there towards `way` and has its floor at the height `floor`, from which the draft gear hangs. */
export function knuckle(kit: Assembly, x: number, way: 1 | -1, floor: number): void {
  const hand = HAND.map(([ahead, right]): [number, number] => [x + way * ahead, way * right]);
  kit.add(IRON, tapered(hand, hand, 4.35, 6.6), rod(0.5, 2.75, 'y', x - way * 0.7, 5.48, way * 0.95, 10));
  kit.add(SHANK, box(3.2, 1.3, 1.25, x - way * 3.4, 5.48, 0), box(1.6, floor - 4.7, 2.7, x - way * 5.3, (floor + 4.7) / 2, 0));
}
