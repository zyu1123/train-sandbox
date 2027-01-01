import type { Spot } from './papered';

/** Shapes that are told by how far outside of them a point is: their edges rounded off, their corners rounded out, and where a line leaves them. */

/** The edge between two surfaces; `p` and `q` tell how far outside of them a point is. */
export const edge = (p: number, q: number, r: number): number => Math.min(-r, Math.max(p, q)) + Math.hypot(Math.max(r + p, 0), Math.max(r + q, 0));

/** The corner between two that meet. */
export const corner = (p: number, q: number, r: number): number => Math.max(r, Math.min(p, q)) - Math.hypot(Math.max(r - p, 0), Math.max(r - q, 0));

/** Where a line that starts within a shape at `from` and goes `way` leaves it, which is no more than `reach` away. If it starts outside, that is there. */
export function leaving(outside: (point: Spot) => number, from: Spot, way: Spot, reach = 24): Spot {
  const at = (t: number): Spot => [from[0] + way[0] * t, from[1] + way[1] * t, from[2] + way[2] * t];
  let [near, far] = [0, reach];
  let [inside, out] = [outside(from), outside(at(far))];
  if (inside > 0) return from;
  for (let i = 0; i < 24 && far - near > 1e-3; i++) {
    const t = i % 3 === 2 ? (near + far) / 2 : near + ((far - near) * inside) / (inside - out);
    const off = outside(at(t));
    if (Math.abs(off) < 1e-4) return at(t);
    if (off < 0) [near, inside] = [t, off];
    else [far, out] = [t, off];
  }
  return at((near + far) / 2);
}
