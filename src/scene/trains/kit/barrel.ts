import { SidePen, numbered } from './pen';
import { loft } from './solids';
import type { Half } from './wagon';

/** The barrel of a tank wagon, which lies along it. */
export interface Barrel {
  /** Between these distances its plates run; beyond them its ends bulge out by `deep`. */
  from: number;
  to: number;
  deep: number;
  /** Heights that it stays between. */
  low: number;
  high: number;
  /** Its radius and the height of its axis at a distance between `from` and `to`. */
  at(u: number): { r: number; y: number };
}

/** A barrel whose crown is straight, while its floor falls towards the middle for the last drop to run out there: the radius in the middle and at the ends. */
export const sagging = (from: number, to: number, top: number, middle: number, end: number): Barrel['at'] => (u) => {
  const mid = (from + to) / 2;
  const away = Math.min(Math.abs(u - mid) / (mid - from), 1);
  const r = middle + (end - middle) * Math.max((away - 0.3) / 0.7, 0);
  return { r, y: top - r };
};

/** Its radius and the height of its axis anywhere, also where its ends bulge. */
export function barrelAt({ from, to, deep, at }: Barrel, u: number): { r: number; y: number } {
  const { r, y } = at(Math.min(Math.max(u, from), to));
  const past = Math.max(from - u, u - to, 0) / deep;
  return { r: r * Math.sqrt(Math.max(1 - past * past, 0)), y };
}

/** How far out something stands that keeps `off` the barrel at a height: a ladder, a strap. */
export const beside = (barrel: Barrel, u: number, height: number, off: number): number => {
  const { r, y } = barrelAt(barrel, u);
  return Math.sqrt(Math.max((r + off) ** 2 - (height - y) ** 2, 0));
};

/**
 * Half of a barrel, from its floor over the side to its crown, with everything
 * that is painted on it. `draw` gets a sheet that is as long as the barrel, and
 * says where on it something is by its distance along the wagon through `on`.
 */
export function halfBarrel(half: Half, barrel: Barrel, draw: (pen: SidePen, on: (u: number) => number) => void, steps = 10): void {
  const { from, to, deep, low, high } = barrel;
  const [u0, u1] = [from - deep, to + deep];
  const pen = new SidePen(u1 - u0, low, high, false, 16);
  draw(pen, (u) => u - u0);
  numbered(half, pen, half.x(u0), (y) => {
    const middle = barrel.at((from + to) / 2);
    return Math.sqrt(middle.r ** 2 - Math.max(Math.abs(y - middle.y) - 0.6, 0) ** 2);
  });
  const rows: number[] = [];
  for (let i = 0; i <= 8; i++) rows.push(from - deep * Math.cos((Math.PI / 2) * (i / 8)));
  for (let i = 1; i <= steps; i++) rows.push(from + ((to - from) * i) / steps);
  for (let i = 1; i <= 8; i++) rows.push(to + deep * Math.sin((Math.PI / 2) * (i / 8)));
  const shell = loft(
    rows.map((u) => {
      const { r, y } = barrelAt(barrel, u);
      return Array.from({ length: 21 }, (_, i): [number, number, number] => {
        const a = Math.PI * (i / 20 - 0.5);
        return [half.x(u), y + r * Math.sin(a), r * Math.cos(a)];
      });
    }),
    1.2,
  );
  const { position, uv } = shell.attributes;
  for (let i = 0; i < position.count; i++) uv.setXY(i, (position.getX(i) - half.x(u0)) / (u1 - u0), (position.getY(i) - low) / (high - low));
  half.paste(pen.canvas, shell);
}
