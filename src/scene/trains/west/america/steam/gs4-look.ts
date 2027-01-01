import type * as THREE from 'three';
import { paint } from '../../../../drawing/ink';
import type { Point } from '../../../china/engines';
import { loft } from '../../../kit';

/**
 * The colours of the train that ran along the coast of California, and the heights at which they lie: a band of orange between two of red that goes
 * from the engine over the tender into every coach, with a thin line of silver along each of their edges. d is a distance back from the front.
 */

export const ORANGE = '#df7831';
export const RED = '#b23d2e';
export const SILVER = '#eceadf';
export const BLACK = '#4f4d4a';
/** Rivets and joints in the orange and in the red, which are no more than a shade darker. */
export const SEAM = { orange: 'rgba(120, 52, 16, 0.5)', red: 'rgba(74, 18, 12, 0.5)' };

export const COAT = { orange: paint(ORANGE), red: paint(RED), black: paint(BLACK), deep: paint('#43413e', 'bare'), line: paint(SILVER, 'bare'), silver: paint('#c4c8c6'), grey: paint('#a5a49c') };

/** The lower edge of the lower red band, both edges of the orange one, and the upper edge of the upper red one. */
export const BAND = { foot: 7.95, sill: 13.1, head: 18.35, gutter: 21.6 };
/** How wide the silver lines are. */
export const LINE = 0.3;
/** Half the width over skirts, cab and tender. */
export const HALF = 10.1;

/** The height of a line of (d, height) points, or how far out it is, at a place d. */
export function along(line: readonly Point[], d: number): number {
  const i = Math.min(Math.max(line.findIndex(([at]) => at >= d), 1), line.length - 1);
  const [[d0, h0], [d1, h1]] = [line[i - 1], line[i]];
  return h0 + ((h1 - h0) * Math.min(Math.max((d - d0) / (d1 - d0), 0), 1));
}

/**
 * An upright wall along a line of (x, z) points seen from above, which runs back along the right side of a vehicle and forwards along its left,
 * for a drawing that is laid along it. That is drawn for the right-hand side: `mirrored` turns it for the other.
 */
export function wall(line: readonly Point[], low: number, high: number, mirrored = false): THREE.BufferGeometry {
  const g = loft([low, high].map((y) => line.map(([x, z]): [number, number, number] => [x, y, z])));
  const reach = [0];
  line.slice(1).forEach(([x, z], i) => reach.push(reach[i] + Math.hypot(x - line[i][0], z - line[i][1])));
  const { uv } = g.attributes;
  for (let i = 0; i < uv.count; i++) {
    const t = reach[Math.round(uv.getY(i) * (line.length - 1))] / reach[line.length - 1];
    uv.setXY(i, mirrored ? t : 1 - t, uv.getX(i));
  }
  return g;
}
