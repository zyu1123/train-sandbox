import type * as THREE from 'three';
import { type Assembly, bar, box, rod } from '../../../drawing/build';
import type { Paint } from '../../../drawing/ink';
import type { Place } from '../../china/modern';

/**
 * What European vehicles have at their ends: two buffers, and between them a hook with a screw coupling hanging from it.
 * Places are given by their distance back from the plates of the buffers; `beam` is how far that of the vehicle is.
 */

/** One buffer, whose plate has the radius r. */
export const buffer = (at: Place, a: number, y: number, beam: number, r: number): THREE.BufferGeometry[] => [
  rod(r, 0.28, 'x', ...at(0.14, y, a), 20),
  rod(r * 0.4, beam * 0.4, 'x', ...at(beam * 0.25, y, a), 8),
  rod(r * 0.52, beam * 0.62, 'x', ...at(beam * 0.7, y, a), 14),
  box(0.24, r * 1.75, r * 1.75, ...at(beam - 0.1, y, a)),
];

/** The hook, and on it the coupling: a link on either side of its screw, and the bow that is laid over the hook of the next vehicle. */
export function coupling(kit: Assembly, at: Place, y: number, beam: number, iron: Paint, steel: Paint): void {
  const tip = beam * 0.45;
  kit.add(iron, box(beam - tip, 0.6, 0.42, ...at((beam + tip) / 2, y - 0.15, 0)), box(0.4, 1, 0.38, ...at(tip + 0.12, y + 0.12, 0)), box(0.24, 1.3, 1.9, ...at(beam - 0.1, y - 0.1, 0)));
  const line = [[tip + 0.6, y - 0.3], [tip + 0.85, y - 1.5], [tip + 1.05, y - 2.5]] as const;
  for (const a of [-0.36, 0.36]) {
    const [from, middle, low] = line.map(([d, h], i) => at(d, h, a * (i === 2 ? 1.15 : 1)));
    kit.add(steel, bar(from, middle, 0.17), bar(middle, low, 0.2));
  }
  line.forEach(([d, h], i) => kit.add(steel, rod(i === 1 ? 0.2 : 0.17, 1 + 0.3 * +(i === 1), 'z', ...at(d, h, 0), 6)));
}
