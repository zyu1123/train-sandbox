import * as THREE from 'three';
import { Assembly, bar, box, rod } from '../../drawing/build';
import { fused } from '../../drawing/makeup';
import type { Car } from './car';
import { M } from './materials';
import type { Way } from './moving';

/** Hang a box under the floor: centred at x, `length` long, at `z` across, `depth` wide and `height` tall. */
export function hung(x: number, length: number, z: number, depth: number, height = 4.8, floor = 7.8): THREE.BufferGeometry {
  return box(length, height, depth, x, floor - height / 2, z);
}

/** An air tank that lies along the car, in two straps that hold it to the floor. */
export const tank = (x: number, length: number, z: number, r = 1.2, y = 4.7, floor = 7.2): THREE.BufferGeometry =>
  fused(rod(r, length, 'x', x, y, z, 12), ...[-0.3, 0.3].map((at) => box(0.5, floor - y, r * 1.7, x + at * length, (floor + y) / 2, z)));

/** A coupler, and behind it the block under the floor that it is held in. */
export function coupler(kit: Assembly, x: number, end: 1 | -1, y = 5.3): void {
  kit.add(M.dark, box(2.4, 1.2, 1.7, x + end * 0.9, y, 0), box(3, 2.6, 2.4, x - end * 1.7, y + 0.9, 0));
}

/** A pantograph stands out against the sky. Everybody would miss it who looks from further off, thin as it is: so it counts as so many times as large. */
export const RAISED = 2.5;

/** A diamond pantograph, raised, with its frame standing on the roof at `top` and its knees `spread` out. */
export function diamond(kit: Assembly, x: number, top: number, reach = 8.3, spread = 7.2): void {
  kit.dear(RAISED, () => {
    const base = top + 1.15;
    const knee = top + reach * 0.54;
    const head = top + reach;
    for (const dx of [-5, 5]) {
      for (const z of [-3.4, 3.4]) kit.add(M.insulator, rod(0.5, 1.1, 'y', x + dx, top + 0.45, z, 8));
      kit.add(M.steel, box(0.35, 0.35, 7.2, x + dx, base, 0));
    }
    for (const z of [-3.4, 3.4]) kit.add(M.steel, box(11, 0.35, 0.35, x, base, z));
    for (const side of [-1, 1]) {
      for (const z of [-2.7, 2.7]) {
        kit.add(M.steel, bar([x + side * 1.3, base + 0.1, z], [x + side * spread, knee, z], 0.3));
        kit.add(M.steel, bar([x + side * spread, knee, z], [x + side * 0.7, head, z * 0.8], 0.28));
      }
      // the shaft that the lower arms turn on, and the bar between their knees
      kit.add(M.steel, box(0.3, 0.3, 7, x + side * 1.3, base, 0), box(0.28, 0.28, 5.4, x + side * spread, knee, 0));
      kit.add(M.steel, box(0.35, 0.3, 9.4, x + side * 0.9, head + 0.2, 0));
      // the shoe turns down at its ends
      for (const z of [-1, 1]) {
        kit.add(M.steel, bar([x + side * 0.9, head + 0.2, z * 4.7], [x + side * 0.9, head - 0.9, z * 5.9], 0.28));
      }
    }
  });
}

/** The same one as `singleArm` makes, but it can come down: `way` says when it is up. */
export function movingArm(kit: Car, way: Way, x: number, top: number, towards: 1 | -1 = 1, reach = 8.3): void {
  const at = (along: number): number => x + towards * along;
  const base = top + 1;
  const [shaft, knee, head] = [[at(-2.6), base + 0.2], [at(6.2), top + reach * 0.5], top + reach] as const;
  for (const dx of [-3.4, 3.4]) {
    for (const z of [-2.6, 2.6]) kit.add(M.insulator, rod(0.45, 1, 'y', x + dx, top + 0.4, z, 8));
    kit.add(M.steel, box(0.35, 0.35, 5.6, x + dx, base, 0));
  }
  kit.add(M.steel, box(7.4, 0.35, 0.8, x, base, 0));
  kit.arm(way, { shaft, knee, tip: [x, head], down: [at(-0.6), top + 2.6], rod: { foot: [at(-1.2), base + 0.1, 0.7], holds: [knee[0] - towards * 0.5, knee[1] - 0.7, 0.7], thick: 0.2 } }, M.steel, {
    lower: (one) => void one.add(M.steel, bar([...shaft, 0], [...knee, 0], 0.55), rod(0.3, 1.6, 'z', ...shaft, 0, 8)),
    upper: (one) => void one.add(M.steel, bar([...knee, 0], [x, head, 0], 0.4), bar([...knee, 0.35], [knee[0] - towards * 0.5, knee[1] - 0.7, 0.6], 0.2)),
    head: (one) => {
      one.add(M.steel, box(2, 0.24, 0.5, x, head + 0.04, 0));
      for (const dx of [-0.9, 0.9]) {
        one.add(M.steel, box(0.32, 0.28, 8.2, x + dx, head + 0.2, 0));
        for (const z of [-1, 1]) one.add(M.steel, bar([x + dx, head + 0.2, z * 4.1], [x + dx, head - 1, z * 5.6], 0.24));
      }
    },
  });
}

/** A single-arm pantograph, raised. Its knee points towards `towards`. */
export function singleArm(kit: Assembly, x: number, top: number, towards: 1 | -1 = 1, reach = 8.3): void {
  kit.dear(RAISED, () => {
    const base = top + 1;
    const knee: [number, number, number] = [x + towards * 6.2, top + reach * 0.5, 0];
    const head = top + reach;
    for (const dx of [-3.4, 3.4]) {
      for (const z of [-2.6, 2.6]) kit.add(M.insulator, rod(0.45, 1, 'y', x + dx, top + 0.4, z, 8));
      kit.add(M.steel, box(0.35, 0.35, 5.6, x + dx, base, 0));
    }
    kit.add(M.steel, box(7.4, 0.35, 0.8, x, base, 0));
    kit.add(M.steel, bar([x - towards * 2.6, base + 0.2, 0], knee, 0.55));
    kit.add(M.steel, bar([x - towards * 1.2, base + 0.1, 0.7], [knee[0] - towards * 0.5, knee[1] - 0.7, 0.4], 0.2));
    kit.add(M.steel, bar(knee, [x, head, 0], 0.4), box(2, 0.24, 0.5, x, head + 0.04, 0)); // the shoes lie on its end
    for (const dx of [-0.9, 0.9]) {
      kit.add(M.steel, box(0.32, 0.28, 8.2, x + dx, head + 0.2, 0));
      for (const z of [-1, 1]) kit.add(M.steel, bar([x + dx, head + 0.2, z * 4.1], [x + dx, head - 1, z * 5.6], 0.24));
    }
  });
}

/** A globe ventilator: a short drum under a wider cap. */
export function ventilator(kit: Assembly, x: number, top: number, z = 0, size = 1): void {
  kit.add(M.light, rod(1.85 * size, 1.3 * size, 'y', x, top + 0.3, z, 16), rod(2.3 * size, 0.5 * size, 'y', x, top + 1.1 * size, z, 16));
}

/** A whip or a stub of an aerial. */
export const aerial = (kit: Assembly, x: number, top: number, z = 0): void => {
  kit.add(M.light, rod(0.55, 1.2, 'y', x, top + 0.5, z, 10, 0.3));
};
