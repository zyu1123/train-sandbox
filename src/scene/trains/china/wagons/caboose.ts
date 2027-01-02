import type * as THREE from 'three';
import { bar, box, facePolygon, rod, shade, skin } from '../../../drawing/build';
import { paint } from '../../../drawing/ink';
import { type Car, FacePen, Half, M, arched, gableAt, handbrake, prism, underneath } from '../../kit';
import { emblem } from '../coaches';
import { LETTERS, mark, notes } from './lettering';

/** S13 9032334, a caboose: the guard's van that closed a goods train until the 1990s. */
const S13 = { length: 56.4, sole: 6, eaves: 22, half: 9.6 };
/** Heights of the ribs along its sides. */
const RIBS = [21.3, 19.65, 18.05, 16.4, 14.8, 13.15, 11.5, 9.85, 8.25];

export function caboose(): Car {
  const { length: L, sole, eaves, half: wide } = S13;
  const body = '#5b5b57';
  const [coat, edge, iron] = [paint(body), paint(shade(body, 1.15)), paint('#4f4f4c')];
  const half = new Half(L);
  const [from, to, bay0, bay1] = [7, 49.4, 22, 34.4];
  half.wall(from, to, sole, eaves, wide, (pen) => {
    pen.fill(0, pen.width, sole, eaves, body);
    pen.modelling(0.14);
    for (const y of RIBS) {
      pen.fill(0, pen.width, y - 0.42, y - 0.16, shade(body, 0.5));
      pen.fill(0, pen.width, y - 0.16, y + 0.2, shade(body, 1.18));
    }
    pen.fill(bay0 - from - 0.25, bay1 - from + 0.25, sole, eaves, shade(body, 0.5));
    pen.fill(10.8 - from, 18.4 - from, 14.95, 18.7, body);
    emblem(pen, 14.8 - from, 17.5, 0.9, LETTERS);
    mark(pen, 'S', '13', 11.5 - from, 15.6, 1.2);
    pen.number('9032334', 15.7 - from, 15.6, 1.2, LETTERS, 4.4);
    notes(pen, ['自重 17.5t', '换长 1.0'], 46 - from, 9.25, 0.5, 0.55);
  });
  for (const u of [from + 0.3, to - 0.3]) half.plate(coat, u - 0.3, u + 0.3, sole, eaves, wide - 0.2, wide + 0.2);
  // the bay from which the guard could see along the train
  half.add(coat, prism([[9, 6.9], [9.65, 6.9], [10.6, 9.7], [10.6, eaves - 0.2], [9, eaves - 0.2]], half.x(bay0), half.x(bay1)));
  half.wall(bay0, bay1, 9.7, eaves - 0.2, 10.62, (pen) => {
    pen.fill(0, pen.width, 9.7, eaves, body);
    for (const y of [19.9, 11.5]) {
      pen.fill(0.4, pen.width - 1, y - 0.42, y - 0.16, shade(body, 0.5));
      pen.fill(0.4, pen.width - 1, y - 0.16, y + 0.2, shade(body, 1.18));
    }
    pen.pane(1.3, 4.9, 13.5, 17.85, 0.5, shade(body, 0.6), 0.4);
    pen.seam(6.2, 11.6, 10.4, 19, shade(body, 0.6));
    pen.fill(6.5, 6.8, 15.6, 16.6, shade(body, 0.5));
  });
  half.plate(edge, bay0 + 0.7, bay0 + 5.7, 18.25, 18.6, 10.6, 11);

  // the end wall at the right, the door between two windows, and the platform before it
  half.add(coat, box(0.3, eaves - sole, 19, half.x(to) - 0.15, (eaves + sole) / 2, 0));
  const end = new FacePen(wide - 0.1, sole, eaves + 0.4, 16);
  end.fill(-wide, wide, sole, eaves + 0.4, body);
  end.fill(-2.4, 2.4, 7.2, 20.2, shade(body, 0.8));
  end.seam(-2.4, 2.4, 7.2, 20.2, shade(body, 0.5), 0.2);
  end.pane(-1.4, 1.4, 14.2, 18.8, 0.3, shade(body, 0.6), 0.25);
  for (const a of [-7.2, 4]) end.pane(a, a + 3.2, 14.2, 18.4, 0.3, shade(body, 0.6), 0.25);
  half.paste(end.canvas, facePolygon([[-wide + 0.1, sole], [wide - 0.1, sole], [wide - 0.1, eaves + 0.4], [-wide + 0.1, eaves + 0.4]], half.x(to) + 0.02));
  const post = (u: number, z: number, y: number): THREE.BufferGeometry => bar([half.x(u), 7.4, z], [half.x(u), y, z], 0.3);
  half.add(iron, box(L - to, 0.4, 15.6, half.x((to + L) / 2), 7.3, 0), box(0.8, 1.9, 19, half.x(L - 0.4), 6.3, 0));
  for (const z of [-7.8, 7.8]) half.add(iron, post(L - 0.4, z, 14.1), post(L - 3, z, 14.1), bar([half.x(L - 0.4), 14.1, z], [half.x(L - 3), 14.1, z], 0.3), bar([half.x(L - 0.4), 10.8, z], [half.x(L - 3), 10.8, z], 0.24));
  for (const z of [-7.8, -4.6, 4.6, 7.8]) half.add(iron, post(L - 0.4, z, 14.1));
  for (const [z0, z1] of [[-7.8, -4.6], [4.6, 7.8]]) for (const y of [14.1, 10.8]) half.add(iron, bar([half.x(L - 0.4), y, z0], [half.x(L - 0.4), y, z1], 0.28));
  for (const z of [-9, 9]) {
    [6.4, 4.4, 2.3].forEach((y, i) => half.add(iron, box(4, 0.25, 1.7, half.x(to + 2.6), y, z * (0.92 + 0.02 * i))));
    for (const u of [to + 0.5, to + 4.7]) half.add(iron, box(0.25, 4.7, 1.9, half.x(u), 4.4, z * 0.94));
    half.add(iron, bar([half.x(to + 0.5), 7.4, z * 1.05], [half.x(to + 0.5), 13.6, z * 1.05], 0.28));
  }

  const kit = half.whole();
  const shell = paint('#75756f');
  const arch = arched(wide, eaves, 3.3, 0.25);
  kit.add(shell, prism([...arch, ...arched(wide - 0.4, eaves - 0.35, 3.2).reverse()], -27.35, 27.35));
  for (const u of [-13.6, 13.6]) kit.add(paint('#64645f', 'bare'), skin(arched(wide, eaves, 3.3, 0.31), u - 0.14, u + 0.14));
  for (const s of [-1, 1]) kit.add(coat, gableAt(arched(wide - 0.4, eaves - 0.35, 3.2), s * 21.1, s));
  // the pipe of the stove
  kit.add(M.dark, rod(0.55, 2.4, 'y', -5, 26.2, 3, 12), rod(0.95, 0.4, 'y', -5, 27.5, 3, 12));
  kit.add(M.dark, box(43, 0.8, 18.4, 0, sole + 0.2, 0));
  underneath(kit, L, sole, 5.8);
  handbrake(kit, L / 2 - 1.6, 15, -2.8, 7.4, true);
  // the lamps that end the train, on brackets at the corners
  for (const z of [-8.9, 8.9]) kit.add(iron, box(1.2, 1.5, 0.9, half.x(to) + 0.7, 16.4, z)).lamp('tail', 0.42, half.x(to) + 1.4, 16.4, z);
  return kit;
}
