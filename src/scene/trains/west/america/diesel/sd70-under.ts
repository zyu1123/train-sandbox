import * as THREE from 'three';
import { box, pipe, rod } from '../../../../drawing/build';
import { type Paint, paint } from '../../../../drawing/ink';
import { type Car, mirrored, prism } from '../../../kit';
import { DUSK, type Look } from './sd70-shape';

/** What an SD70ACe has under its floor: the fuel tank between the trucks, two tanks for air over it on the right, pipes, and the beams that carry everything. */

/** One half of the section of the fuel tank as (z, y), from below. */
const TANK: [number, number][] = [[5.9, 1.36], [8.8, 3.65], [9.4, 5.4], [9.4, 6.85], [7.3, 7.4]];

/** A tank for air, with a domed end at either side. */
function airTank(kit: Car, coat: Paint, x0: number, x1: number): void {
  const [r, y, z] = [1.33, 9.02, 8];
  kit.add(coat, rod(r, x1 - x0 - 1.4, 'x', (x0 + x1) / 2, y, z, 20));
  for (const [x, way] of [[x0 + 0.7, -1], [x1 - 0.7, 1]]) {
    kit.add(coat, new THREE.SphereGeometry(r, 20, 5, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 0.55, 1).rotateZ((-way * Math.PI) / 2).translate(x, y, z));
  }
  for (const t of [0.2, 0.8]) kit.add(DUSK, box(0.5, 1.6, 2.2, x0 + (x1 - x0) * t, 10, 7.2));
}

export function under(kit: Car, p: Look): void {
  const [frame, tank, air] = [paint(p.under), paint(p.tank), paint(p.low ? '#a08a70' : '#8f9290')];
  const dark = paint('#565450');
  // the keel in the middle also keeps one from looking through over the trucks
  kit.add(frame, box(119, 2.75, 13.4, 0, 9.23, 0), box(123.4, 0.7, 18.6, -0.4, 10.75, 0));
  kit.add(tank, prism(mirrored(TANK), -23.1, 23.1));
  // its ends are in the shade
  const end = mirrored(TANK.map(([z, y]): [number, number] => [z - 0.16, y + (y < 4 ? 0.16 : -0.1)]));
  kit.add(dark, prism(end, 23, 23.24), prism(end, -23.24, -23), box(118, 1, 5, 0, 7.5, 0));
  // pipes along the beam, and ribs
  for (const s of [1, -1]) {
    for (const y of [8.25, 9.75]) kit.add(dark, box(s > 0 ? 34 : 112, 0.22, 0.24, s > 0 ? 42 : 0, y, s * 6.78));
    for (const x of [-57, -36, 32, 57]) kit.add(frame, box(0.5, 2.5, 0.5, x, 9.2, s * 6.9));
  }
  airTank(kit, air, -23.5, -9.6);
  airTank(kit, air, -1.1, 23.6);
  // on the left there are pipes instead
  kit.add(tank, ...pipe([[21, 6.6, -8.4], [20.2, 7.9, -8.6], [2.4, 7.9, -8.6], [0, 9.2, -8.4], [-1.4, 10.5, -8.2]], 0.42));
  // the gauge of the fuel, with a cord above it by which the engine is stopped
  for (const s of [1, -1]) {
    kit.add(paint('#b23b34'), box(0.36, 1.7, 0.2, -2 * s, 6.55, s * 9.42), box(0.7, 0.9, 0.5, -3.2 * s, 8.1, s * 8.6));
    kit.add(DUSK, box(1.4, 0.36, 0.4, -2.6 * s, 7.4, s * 8.6), box(0.8, 3.2, 0.6, -3.2 * s, 9.2, s * 7.9));
  }
  // the pads by which it is lifted, and the hoses that lead to the trucks
  const pad = paint(p.low ? '#a58a63' : '#8f8c86');
  for (const end of [1, -1]) {
    for (const s of [1, -1]) {
      kit.add(pad, box(2.9, 2.1, 0.7, end * 50.25, 9.5, s * 8.8), box(1.4, 1.1, 0.6, end * 49.85, 8.05, s * 8.75), box(1.1, 1.1, 2, end * 50.25, 9.55, s * 7.6));
      kit.add(DUSK, ...pipe([[end * 24.6, 9.6, s * 6.6], [end * 26.6, 8.6, s * 7.6], [end * 27.5, 5.6, s * 7.9], [end * 26.9, 3.4, s * 7.6], [end * 28.4, 2.6, s * 6.9]], 0.34));
      kit.add(frame, box(1.3, 1.7, 1.3, end * 36.5, 9.7, s * 7.6), rod(0.55, 1.5, 'y', end * 41, 9.7, s * 7.8, 12));
    }
  }
}
