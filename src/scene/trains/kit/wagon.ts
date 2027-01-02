import * as THREE from 'three';
import { Assembly, bar, box, facePolygon, rod } from '../../drawing/build';
import type { Paint } from '../../drawing/ink';
import { Car } from './car';
import { M } from './materials';
import { SidePen, bothSides, numbered } from './pen';
import { loft } from './solids';

/**
 * What goods wagons are made with. Every one of them follows photographs from
 * the side, and the sizes that are published of it.
 */

/**
 * One side of a wagon, and the end at the right of it. Distances along it, `u`,
 * are from the end at the left as one reads it: whatever stands on one side
 * stands on the other, turned round, so only one of them is made.
 */
export class Half extends Assembly {
  constructor(readonly length: number) {
    super();
  }

  readonly x = (u: number): number => u - this.length / 2;

  /** The plating between two distances and two heights, `z` from the middle, with whatever is painted on it. */
  wall(u0: number, u1: number, low: number, high: number, z: number, draw: (pen: SidePen) => void): void {
    const pen = new SidePen(u1 - u0, low, high, false, 16);
    draw(pen);
    numbered(this, pen, this.x(u0), () => z);
    this.paste(pen.canvas, new THREE.PlaneGeometry(u1 - u0, high - low).translate(this.x((u0 + u1) / 2), (low + high) / 2, z));
  }

  /** A plate, a post or a rib that stands out from it, from one depth to another. */
  plate(coat: Paint, u0: number, u1: number, y0: number, y1: number, z0: number, z1: number): void {
    this.add(coat, box(u1 - u0, y1 - y0, z1 - z0, this.x((u0 + u1) / 2), (y0 + y1) / 2, (z0 + z1) / 2));
  }

  /** Two uprights and the rungs between them. */
  ladder(u0: number, u1: number, y0: number, y1: number, z: number, rungs: number, coat: Paint = M.steel): void {
    for (const u of [u0, u1]) this.add(coat, bar([this.x(u), y0, z], [this.x(u), y1, z], 0.26));
    for (let i = 0; i < rungs; i++) {
      const y = y0 + 0.4 + ((y1 - y0 - 0.8) * i) / (rungs - 1);
      this.add(coat, bar([this.x(u0), y, z], [this.x(u1), y, z], 0.22));
    }
  }

  /** The wagon: this half, and the same again on the other side. */
  whole(): Car {
    const kit = new Car();
    for (const angle of [0, Math.PI]) kit.include(this, new THREE.Matrix4().makeRotationY(angle));
    return kit;
  }
}

/** The same drawing on both sides of a wagon whose ends are not alike: distances run from `x0` towards the front on either of them. */
export function flanked(kit: Assembly, x0: number, x1: number, low: number, high: number, z: number, draw: (pen: SidePen) => void): void {
  const sheets = bothSides(x1 - x0, low, high, 16, draw);
  sheets.forEach((canvas, far) => {
    const plane = new THREE.PlaneGeometry(x1 - x0, high - low);
    kit.paste(canvas, (far ? plane.rotateY(Math.PI) : plane).translate((x0 + x1) / 2, (low + high) / 2, far ? -z : z));
  });
}

/** The draw gear at both ends, as far as the middle of the gap, and the brake below the floor. */
export function underneath(kit: Car, L: number, sole: number, gap: number): void {
  const reach = gap / 2 + 0.6;
  for (const s of [-1, 1]) {
    kit.add(M.dark, box(reach, 1.5, 1.9, s * (L / 2 + reach / 2 - 0.6), 5.5, 0), box(0.7, 2.2, 3.2, s * (L / 2 + 0.2), 5.5, 0));
    kit.add(M.dark, bar([s * (L / 2 + 0.4), 5, 1.5], [s * (L / 2 + gap / 2), 3.4, 1.4], 0.4));
  }
  if (sole) brakes(kit, L, sole);
}

/** The sill along the middle of the floor, a brake cylinder on one side of it and an air tank on the other, both on brackets. */
function brakes(kit: Car, L: number, sole: number): void {
  kit.add(M.dark, box(L - 2, 1.8, 2.4, 0, sole - 0.9, 0));
  for (const [x, z] of [[5, 2.6], [8, 2.6], [-3.6, -2.6], [-7.2, -2.6]]) kit.add(M.dark, box(0.6, 0.6, 3.4, x, sole - 1, z));
  kit.add(M.dark, rod(1.15, 4.6, 'x', 6.5, sole - 1.7, 4.4, 14), rod(1.3, 5.6, 'x', -5.4, sole - 1.8, -4.4, 14), bar([8.8, sole - 1.7, 4.4], [15, sole - 1.7, 1.4], 0.3));
}

/** The wheel of the hand brake on its post, at the end that leads: upright, or lying flat on top of it. */
export const handbrake = (kit: Car, x: number, y: number, z: number, foot: number, flat = false): void => {
  const spokes = [new THREE.TorusGeometry(1.45, 0.17, 6, 20).rotateY(Math.PI / 2), box(0.2, 2.8, 0.22), box(0.2, 0.22, 2.8)];
  for (const part of spokes) kit.add(M.steel, flat ? part.rotateZ(Math.PI / 2).translate(x, y, z) : part.translate(x + 0.5, y, z));
  kit.add(M.steel, bar([x, foot, z], [x, y, z], 0.35));
};

/** A load that lies in heaps, with lumps in it. Between `x0` and `x1`, `half` to either side, rising from `low` by `rise`. */
export function heaped(x0: number, x1: number, half: number, low: number, rise: number, heaps: number): THREE.BufferGeometry {
  const [along, across] = [Math.round((x1 - x0) / 1.5), 12];
  // lumps that are the same every time
  const lump = (i: number, j: number): number => {
    const n = Math.sin(i * 127.1 + j * 311.7) * 43758.5453;
    return n - Math.floor(n) - 0.5;
  };
  const rows = Array.from({ length: along + 1 }, (_, i) => {
    const t = i / along;
    const heap = 0.62 + 0.38 * Math.cos(2 * Math.PI * (t * heaps + 0.5));
    const end = Math.min(1, 7 * t, 7 * (1 - t));
    return Array.from({ length: across + 1 }, (__, j): [number, number, number] => {
      const v = 1 - (2 * j) / across;
      const edge = i % along === 0 || j % across === 0;
      return [x0 + (x1 - x0) * t, low + rise * heap * end * (1 - Math.abs(v) ** 2.2) + (edge ? 0 : lump(i, j) * 0.55), v * half];
    });
  });
  return loft(rows, 0.45);
}

/** Distances from one end, and the same ones from the other. */
export const mirroredAt = (L: number, from: number[]): number[] => [...from, ...from.map((u) => L - u).reverse()];

/** A roof that is an arc from eaves to eaves, and higher in the middle by `rise`. */
export const arched = (half: number, eaves: number, rise: number, out = 0): [number, number][] =>
  Array.from({ length: 21 }, (_, i) => {
    const t = Math.cos((Math.PI * i) / 20);
    return [(half + out) * t, eaves + out + rise * (1 - t * t) ** 0.85];
  });

/** The gable under a roof, facing forwards or backwards. */
export const gableAt = (outline: [number, number][], x: number, facing: number): THREE.BufferGeometry => {
  const gable = facePolygon(outline, Math.abs(x));
  return facing < 0 ? gable.rotateY(Math.PI) : gable;
};
