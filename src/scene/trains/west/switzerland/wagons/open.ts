import type * as THREE from 'three';
import { bar, box, rod, shade } from '../../../../drawing/build';
import { paint } from '../../../../drawing/ink';
import { SIDES } from '../../../china/engines';
import { Car, type SidePen, flanked, loft } from '../../../kit';
import { FLOOR, type Under, WHITE, patches, steps, underframe } from './frame';

/** Open wagon L7 of the fifties, all of steel: 10 m long, with a pair of doors in the middle of either side. After photographs of number 53033. */

const LONG: Under = { long: 62.5, axles: [-16.875, 16.875] };
const [END, HALF, LOW, RIM] = [27.4, 8.72, 6.95, 17.2];
const POSTS = [-27.1, -21.2, -13.45, -6.05, 6.05, 13.45, 21.2, 27.1];
const STEEL = '#86604f';

/** What it can be loaded with, up to the rim and higher in the middle. */
const LOADS = { coal: '#45423f', stone: '#a8a294' } as const;

function side(pen: SidePen): void {
  const X = (x: number): number => x + END;
  pen.fill(0, pen.width, pen.low, pen.high, STEEL);
  pen.modelling(0.1);
  // the doors, whose braces are put on them
  for (const x of [-5.7, 0, 5.7]) pen.fill(X(x) - 0.08, X(x) + 0.08, LOW + 0.9, RIM, shade(STEEL, 0.55));
  pen.fill(X(-5.7), X(5.7), LOW + 0.9, LOW + 1.05, shade(STEEL, 0.55));
  pen.seam(X(-25.9), X(-22.5), 10.4, 13.7, WHITE, 0.14);
  pen.text('L7', X(-24.2), 12.75, 1.1, WHITE, undefined, 'narrow');
  pen.text('53033', X(-24.2), 11.3, 1.1, WHITE, 3, 'narrow');
  pen.seam(X(-17.6), X(-14.4), 10.3, 11.6, WHITE, 0.09);
  pen.line([[X(-17.6), 10.95], [X(-14.4), 10.95]], 0.07, WHITE);
  for (const [i, line] of ['A', 'B', 'C'].entries()) pen.text(line, X(-17.05 + i * 1.05), 11.27, 0.5, WHITE, undefined, 'narrow');
  for (const [i, line] of ['21.0', '25.0', '29.0'].entries()) pen.text(line, X(-17.05 + i * 1.05), 10.62, 0.48, WHITE, 0.9, 'narrow');
  pen.fill(X(-20.4), X(-18.6), 10, 11.8, '#cfc8b6');
  for (const x of [-26.5, 26.5]) patches(pen, X(x), 11.9);
}

/** A load that lies in one long heap, with lumps in it. */
function heap(): THREE.BufferGeometry {
  const [along, across] = [22, 9];
  const lump = (i: number, j: number): number => {
    const n = Math.sin(i * 127.1 + j * 311.7) * 43758.5453;
    return n - Math.floor(n) - 0.5;
  };
  return loft(Array.from({ length: along + 1 }, (_, i) => {
    const t = i / along;
    const end = Math.min(1, 6 * t, 6 * (1 - t));
    return Array.from({ length: across + 1 }, (__, j): [number, number, number] => {
      const v = 1 - (2 * j) / across;
      const edge = i % along === 0 || j % across === 0;
      return [(END - 0.4) * (2 * t - 1) + (edge ? 0 : lump(j, i) * 0.8), RIM - 1.4 + 2 * end * (1 - Math.abs(v) ** 2.4) * (0.86 + 0.14 * Math.cos(t * 6 * Math.PI)) + (edge ? 0 : lump(i, j) * 0.7), v * (HALF - 0.3)];
    });
  }), 0.35);
}

export function openWagon(load: keyof typeof LOADS): Car {
  const kit = new Car();
  const steel = paint(STEEL);
  underframe(kit, LONG);
  flanked(kit, -END, END, LOW, RIM, HALF, side);
  for (const z of SIDES) {
    kit.add(steel, box(2 * END, RIM - LOW, 0.2, 0, (LOW + RIM) / 2, z * (HALF - 0.16)), box(2 * END + 0.3, 0.52, 0.8, 0, RIM + 0.1, z * (HALF + 0.02)));
    kit.add(steel, ...POSTS.map((x) => box(0.56, RIM - 5.9, 0.44, x, (RIM + 5.9) / 2, z * (HALF + 0.16))), box(12.6, 1.1, 0.36, 0, 6.75, z * (HALF + 0.12)));
    for (const way of SIDES) {
      const spot = (x: number, y: number): [number, number, number] => [way * x, y, z * (HALF + 0.06)];
      kit.add(steel, bar(spot(5.2, 16.4), spot(0.8, 8.3), 0.34), bar(spot(5.6, 14), spot(0.6, 16.5), 0.3));
    }
    // the ends, stiffened by posts, and the shafts that they are hinged on
    const x = z * (END - 0.1);
    kit.add(steel, box(0.2, RIM - LOW, 2 * HALF - 0.2, x, (LOW + RIM) / 2, 0), box(0.6, 0.52, 2 * HALF, x, RIM + 0.1, 0));
    for (const a of [-7.6, -2.5, 2.5, 7.6]) kit.add(steel, box(0.5, RIM - 6.8, 0.44, x + z * 0.3, (RIM + 6.8) / 2, a));
    kit.add(steel, rod(0.26, 16, 'z', x + z * 0.55, 7.35, 0, 8));
  }
  kit.add(paint(LOADS[load]), heap());
  kit.add(steel, box(2 * END - 0.3, 0.3, 2 * HALF - 0.6, 0, FLOOR + 0.05, 0));
  steps(kit, -4.6, -1.8, [3.4]);
  return kit;
}
