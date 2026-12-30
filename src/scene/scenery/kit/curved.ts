import type { Paint } from '../../drawing/ink';
import type { Site, Spot } from './site';

/** Roofs that sag, and turn up at their corners. */

type Corner = readonly [x: number, z: number];

export interface Curve {
  /** How far the corners rise above the middle of the eaves. */
  lift?: number;
  thick?: number;
  verge?: Paint;
  ridge?: Paint;
  /** How thick the ridges along the corners are. */
  bead?: number;
  /** Of how many flat pieces each side is made, along the eaves and up to the top. */
  fine?: readonly [across: number, up: number];
}

/**
 * A roof between the outline of its eaves, given anticlockwise as seen from
 * above and with its front corners last, and as many corners higher up: all of
 * them in one spot make a tent, two by two the ends of a ridge.
 */
export function curvedRoof(b: Site, tiles: Paint, eaves: readonly Corner[], tops: readonly Corner[], v0: number, v1: number, { lift = 2.4, thick = 1, verge = tiles, ridge = verge, bead = 0.6, fine = [eaves.length > 4 ? 4 : 8, 4] }: Curve = {}): void {
  const n = eaves.length;
  const [across, up] = fine;
  const at = (side: number, s: number, t: number, under = 0): Spot => {
    const mix = (list: readonly Corner[], k: 0 | 1): number => list[side][k] + (list[(side + 1) % n][k] - list[side][k]) * s;
    const [x0, z0, x1, z1] = [mix(eaves, 0), mix(eaves, 1), mix(tops, 0), mix(tops, 1)];
    return [x0 + (x1 - x0) * t, v0 + (v1 - v0) * (0.5 * t + 0.5 * t * t) + lift * Math.abs(2 * s - 1) ** 3 * (1 - t) ** 2 - under, z0 + (z1 - z0) * t];
  };
  const near = (p: Spot, q: Spot): boolean => Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]) < 1e-6;
  for (let side = 0; side < n; side++) {
    b.skin(tiles, up, across, (i, k) => at(side, i / across, k / up));
    // the edge of the eaves, and the boards under them
    b.skin(verge, 1, across, (i, k) => at(side, i / across, 0, k ? 0 : thick), false);
    b.skin(verge, 1, across, (i, k) => at(side, 1 - i / across, k * 0.45, thick), false);
    for (let k = 0; k < up; k++) {
      const [a, c] = [at(side, 0, k / up, -0.15), at(side, 0, (k + 1) / up, -0.15)];
      if (!near(a, c)) b.rod(ridge, a, c, bead, { sides: 6, open: true });
    }
    const [tip, inner] = [at(side, 0, 0, -0.15), at(side, 0, 0.12, -0.15)];
    b.rod(ridge, tip, [tip[0] + (tip[0] - inner[0]) * 0.5, tip[1] + bead * 2.4, tip[2] + (tip[2] - inner[2]) * 0.5], bead, { to: bead * 0.4, sides: 6 });
  }
}

/** The corners of a rectangle, anticlockwise from above: back right, back left, front left, front right, with the front towards -z. */
export const oblong = (halfX: number, halfZ: number): Corner[] => [[halfX, -halfZ], [-halfX, -halfZ], [-halfX, halfZ], [halfX, halfZ]];

/** The corners of a regular polygon, one side of which faces the front. */
export const polygon = (n: number, r: number): Corner[] => Array.from({ length: n }, (_, i): Corner => {
  const a = -((i + 0.5) / n) * Math.PI * 2;
  return [r * Math.sin(a), -r * Math.cos(a)];
});
