import * as THREE from 'three';
import type { Livery } from '../../../data/trains';
import { Car } from '../kit';
import { underfloor } from './df4b';
import { front, handrail } from './df4d-front';
import { face, side } from './df4d-paint';
import { roof } from './df4d-roof';
import { HALF, LOOKS, SHELL, TURNED } from './df4d-shape';
import { fastFloor } from './df4d-under';

/** DF4D diesel locomotive: the first ones for coaches, the fast ones, and those for goods. */
export function df4d(livery: Livery): Car {
  const p = LOOKS[livery.id] ?? LOOKS.tiger;
  const number = livery.number ?? 0;
  const kit = new Car();
  SHELL.walls(kit, (pen) => side(pen, p, number), (pen) => face(pen, p, number));
  roof(kit, p, number);
  const end = front(p);
  kit.include(end, new THREE.Matrix4()).include(end, TURNED);
  // the door of the engine room is not quite in the middle, and the two sides are alike by a half turn
  for (const s of [1, -1]) for (const x of [-2.1, 1.95]) handrail(kit, p, s * x, s);
  if (p.isFast) fastFloor(kit, p);
  else underfloor(kit, p);
  const { y, white, red, r } = p.lamps;
  for (const s of [1, -1]) {
    const at = s > 0 ? '' : 'rear-';
    const lamp = (name: 'head' | 'tail', size: number, back: number, high: number, z: number): Car => kit.lamp(`${at}${name}`, size, s * (HALF - back), high, z);
    lamp('head', 0.97, 1.66, 25.55, 0);
    for (const z of [1, -1]) {
      for (const a of white) lamp('head', r, 0.06, y, z * a);
      lamp('tail', r, 0.06, y, z * red);
    }
  }
  return kit;
}
