import * as THREE from 'three';
import { bar, box, pipe, rod } from '../../../../drawing/build';
import { paint } from '../../../../drawing/ink';
import { ring } from '../../../china/modern';
import { type Car, M, slabUp } from '../../../kit';
import { handle } from './sd70-front';
import { BACK, COOLER, HOOD, type Look, NIGHT, TAIL, WHITE, panel } from './sd70-shape';

/** What stands on the roof of an SD70ACe, hangs on the walls of its hood, and is at its rear end. */

const BLACK = paint('#3b3f42', 'bare');
const HORN = paint('#4a4e50');
const VENT = paint('#565b5c');

/** A fan under its grating: a low drum with rings and spokes over the dark. */
function fan(kit: Car, x: number, y: number, r: number): void {
  kit.add(VENT, rod(r, 0.9, 'y', x, y - 0.1, 0, 32));
  kit.add(paint('#2f3233', 'bare'), rod(r * 0.93, 0.1, 'y', x, y + 0.36, 0, 32));
  for (const at of [0.88, 0.62, 0.36]) kit.add(VENT, new THREE.TorusGeometry(r * at, 0.09, 4, 28).rotateX(Math.PI / 2).translate(x, y + 0.42, 0));
  for (let i = 0; i < 6; i++) kit.add(VENT, box(r * 1.86, 0.1, 0.16, 0, 0, 0).rotateY((i * Math.PI) / 6).translate(x, y + 0.45, 0));
  kit.add(VENT, rod(r * 0.18, 0.16, 'y', x, y + 0.46, 0, 12));
}

/** Five trumpets of different lengths, two of which look back. */
function horn(kit: Car, x: number): void {
  kit.add(HORN, box(1.7, 1.1, 1, x, 27.85, 0), box(1.4, 0.36, 3.4, x, 28.5, 0));
  for (const [z, way, long, y] of [[1.45, 1, 2.6, 28.95], [-1.45, 1, 2.2, 28.95], [0, 1, 3, 29.05], [0.75, -1, 2.4, 28.95], [-0.75, -1, 2, 28.95]] as const) {
    kit.add(HORN, rod(way > 0 ? 0.16 : 0.58, long, 'x', x + (way * long) / 2, y, z, 12, way > 0 ? 0.58 : 0.16));
  }
}

export function roof(kit: Car, p: Look): void {
  const [upper, dark] = [paint(p.upper), paint(p.cooler)];
  // the cooling of the cab, its aerials, and a cable duct along the edge
  const cool = p.low ? 43.4 : 51.1;
  kit.add(paint('#c3c4bb'), box(5, 0.8, 5.8, cool, 29.45, 0), box(4.6, 0.12, 5.4, cool, 29.9, 0));
  for (const [x, z] of [[54.4, 3.8], [54.4, -3.8], [47.1, 3]] as const) kit.add(paint('#d9d8ce'), rod(0.5, 0.5, 'y', x, 29.3, z, 14, 0.42));
  for (const s of [1, -1]) kit.add(M.dark, box(12, 0.14, 0.2, 46.6, 28.93, s * 6.95));

  // hatches over the cabinets, the grids of the electric brake and the exhaust
  kit.add(upper, box(8.8, 0.36, 8.4, 34.6, 29.25, 0), box(5.6, 0.36, 8.8, 25.9, 29.25, 0), box(7.6, 0.36, 9.2, 18.7, 29.25, 0));
  kit.add(upper, box(7.6, 0.85, 7.4, 8.4, 28.65, 0)).add(paint('#2f3232'), box(3.2, 0.5, 4.4, 8.4, 29.2, 0)).add(VENT, box(3.7, 0.5, 0.3, 8.4, 29.24, 2.3), box(3.7, 0.5, 0.3, 8.4, 29.24, -2.3), box(0.3, 0.5, 4.3, 10.1, 29.24, 0), box(0.3, 0.5, 4.3, 6.7, 29.24, 0));
  horn(kit, -5.1);
  for (const x of [-12.6, -17.4]) kit.add(upper, box(3.4, 0.24, 3.6, x, 27.45, 0));

  for (const x of [-29.7, -43.8]) {
    kit.add(dark, box(11.4, 0.5, 11, x, 28.45, 0));
    fan(kit, x, 29.15, 4.85);
  }
  kit.add(upper, box(11.6, 0.5, 6.6, -58.45, 28.35, 0));

  // the grilles of the filters stand out from the walls, and on the left there is a box beside them
  const mesh = paint('#444847');
  for (const s of [1, -1]) {
    kit.add(mesh, box(7.5, 4.3, 1.1, 18.75, 26.35, s * (HOOD + 0.45)));
    for (let i = 0; i <= 12; i++) kit.add(VENT, box(0.16, 4.2, 0.2, 15.3 + i * 0.575, 26.35, s * (HOOD + 1.02)));
    kit.add(upper, box(8, 0.3, 1.3, 18.75, 28.62, s * (HOOD + 0.45)));
  }
  kit.add(paint(p.low ? '#3f474d' : '#9aa0a1'), slabUp([[25.6, 22.6], [36.4, 22.6], [36.4, 27.2], [34.4, 28.3], [25.6, 28.3]], 0.75, -HOOD - 0.7));
  kit.add(paint(NIGHT), box(0.7, 5.2, 1.2, 36.9, 25.2, -HOOD - 0.55));
}

/** The boxes along the foot of the hood, on which the walkway climbs up to the cab. */
export function boxes(kit: Car, p: Look, sides: readonly HTMLCanvasElement[]): void {
  const [body, tread] = [paint(p.body), paint(p.low ? '#4a4f53' : '#8b8f8c')];
  const right: [number, number][] = [[23.07, 11.5], [BACK, 11.5], [BACK, 16.55], [25.2, 16.55], [23.07, 14.55]];
  kit.paste(sides[0], panel(right, 9.55, 1));
  kit.add(body, slabUp(right.map(([x, y]) => [x - 0.01, y - 0.05]), 1.8, 7.7)).add(tread, box(14.4, 0.12, 3.7, 32.4, 16.56, 7.68));
  const left: [number, number][] = [[14.52, 11.5], [37.97, 11.5], [37.97, 21.68], [14.52, 21.68]];
  kit.paste(sides[1], panel(left, 9.45, -1));
  kit.add(body, slabUp(left.map(([x, y]) => [x, y - 0.05]), 1.8, -7.6)).add(tread, box(23.4, 0.12, 3.6, 26.25, 21.69, -7.62));
}

/** The rear end: the pair of lamps, rungs up to the roof, and the wheel of the hand brake round the corner. */
export function rearEnd(kit: Car, p: Look): void {
  const x = TAIL.to;
  for (const y of [26.51, 24.08, 21.63, 19.23, 16.8, 14.37]) kit.add(BLACK, ...handle([x + 0.05, y, -1.75], [x + 0.05, y, -2.55], [-0.75, 0, 0]));
  for (const z of [0.62, -0.62]) {
    kit.add(BLACK, rod(0.62, 0.3, 'x', x - 0.12, 24.55, z, 18));
    kit.lens('rear-head', rod(0.5, 0.35, 'x', x - 0.2, 24.55, z, 20));
  }
  kit.add(WHITE, ...pipe([[-64, 19.9, 4.25], [-64.15, 19.6, 4.75], [-64.15, 14.7, 4.75], [-64, 14.4, 4.25]], 0.16));
  const wheel = paint(p.body, 'bare');
  kit.add(wheel, ring(1.46, 1.76, 0.2, -49.85, 18.3, HOOD + 0.55), bar([-51.4, 17.6, HOOD + 0.55], [-48.3, 19, HOOD + 0.55], 0.24), bar([-49.4, 20, HOOD + 0.55], [-50.3, 16.6, HOOD + 0.55], 0.24));
  kit.add(paint(p.body), rod(0.3, 1.3, 'z', -49.85, 18.3, HOOD + 0.1, 12));
  for (const s of [1, -1]) kit.lens('rear-tail', rod(0.24, 0.2, 'x', -68.08, 16.6, s * 5.1, 12), true);
  // a rib along the foot of the radiators
  for (const s of [1, -1]) kit.add(paint(p.cooler), box(COOLER.from - COOLER.to - 0.6, 0.5, 0.35, (COOLER.from + COOLER.to) / 2, 21.3, s * (HOOD + 0.12)));
}
