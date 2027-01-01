import { bar, box, pipe, rod } from '../../../drawing/build';
import { paint } from '../../../drawing/ink';
import { SIDES, type Spot, lathed, pierced } from '../../china/engines';
import { hose, loop } from '../../china/gear';
import { type Car, M, loft } from '../../kit';
import { buffer, coupling } from '../kit/draw-gear';
import { type Coat, SCARLET } from './croc-coat';
import { at } from './croc-rods';

/** What there is in front of the hood of the Crocodile: the beam with its buffers and hoses, the lamps, the steps at the corners, and the plates that clear the rails. */

const CORD = paint('#c2b69f', 'bare');

/** The beam across the frame, and how far out it reaches. */
const BEAM = { s: 4, half: 6.85, low: 5.5, high: 9.05 };

export function front(kit: Car, coat: Coat): void {
  const { iron, deep } = coat;
  kit.add(iron, box(0.7, BEAM.high - BEAM.low, 2 * BEAM.half, ...at(BEAM.s + 0.35, (BEAM.low + BEAM.high) / 2, 0)));
  for (const side of SIDES) {
    kit.add(iron, ...buffer(at, side * 5.47, 6.5, BEAM.s, 1.4));
    kit.add(M.grille, rod(0.24, 0.06, 'x', ...at(BEAM.s - 0.01, 8.05, side * 5.45), 10));
  }
  coupling(kit, at, 6.65, BEAM.s, iron, deep);
  if (coat.plate) bridge(kit, coat);
  hoses(kit);
  lamps(kit, coat);
  for (const side of SIDES) corner(kit, coat, side);
  guards(kit, coat);
}

/** The plate that is let down onto the next engine for whoever walks over to it. */
function bridge(kit: Car, { iron, deep }: Coat): void {
  const edge: [number, number][] = [[-2.25, 7.7], [2.25, 7.7], [2.25, 11.2], [2.1, 11.55], [1.75, 11.7], [-1.75, 11.7], [-2.1, 11.55], [-2.25, 11.2]];
  kit.add(iron, pierced(edge, [], 0.07).rotateY(Math.PI / 2).translate(...at(3.05, 0, 0)));
  for (const side of SIDES) {
    kit.add(iron, box(0.9, 0.16, 0.5, ...at(3.5, 8.9, side * 1.55)));
    kit.add(deep, box(0.2, 1.1, 0.75, ...at(2.95, 8.4, side * 1.55)), box(0.95, 0.2, 0.6, ...at(3.55, 7.75, side * 1.55)));
  }
}

/** The pipes of the two brakes on either side of the hook, some with a red cock. */
function hoses(kit: Car): void {
  for (const side of SIDES) {
    kit.add(M.black, rod(0.24, 0.8, 'x', ...at(3.65, 7.3, side * 3.7), 8), ...hose(at(3.3, 7.3, side * 3.7), at(1.7, 6.6, side * 3.8), at(2.7, 3.5, side * 4.1), 0.42));
    kit.add(M.black, rod(0.26, 0.9, 'x', ...at(3.6, 5.75, side * 2.75), 8), ...hose(at(3.2, 5.7, side * 2.75), at(1.6, 4.2, side * 2.9), at(2.5, 2.3, side * 2.4), 0.36));
    kit.add(SCARLET, bar(at(3.05, 5.75, side * 2.5), at(3, 6.5, side * 2.35), 0.17), box(0.34, 0.5, 0.4, ...at(2.65, 3.35, side * 4.1)));
  }
}

/** A lamp whose glass is at s, with a wire to carry it by. */
function lantern(kit: Car, { lamp, rim }: Coat, s: number, y: number, a: number): void {
  kit.add(lamp, rod(0.74, 1.25, 'x', ...at(s + 0.95, y, a), 18)).add(rim, rod(0.87, 0.36, 'x', ...at(s + 0.23, y, a), 22));
  kit.lamp('head', 0.7, ...at(s + 0.16, y, a));
  kit.add(lamp, loop(0, 0, 0, 0.5).scale(1, 1.5, 1).rotateY(Math.PI / 2).translate(...at(s + 0.75, y + 0.68, a)));
}

/** Three lamps, and over the uppermost a small one under a peak. The lower two show red as well. */
function lamps(kit: Car, coat: Coat): void {
  const { iron, skin, lamp } = coat;
  for (const side of SIDES) {
    lantern(kit, coat, 2.25, 10.5, side * 5.58);
    kit.lens('tail', rod(0.66, 0.06, 'x', ...at(2.2, 10.5, side * 5.58), 20), true);
    kit.add(iron, box(1.15, 0.5, 1.15, ...at(3.25, 9.65, side * 5.58)));
    // the sockets that their cables come from, on the boards and on the hood
    kit.add(iron, rod(0.3, 0.75, 'y', ...at(4.6, 9.85, side * 3.5), 10)).add(skin, rod(0.32, 0.6, 'y', ...at(6.05, 14.6, side * 1.9), 10));
    // each cable hangs over the edge of the boards
    kit.add(CORD, ...pipe([at(4.5, 10.1, side * 3.5), at(3.7, 10.2, side * 3.55), at(3.1, 9.6, side * 3.7), at(3.05, 8.5, side * 4.05), at(3.05, 8.25, side * 4.5), at(3.05, 8.7, side * 4.95), at(2.9, 9.9, side * 5.3)], 0.13));
  }
  kit.add(CORD, ...pipe([at(5.95, 14.4, 1.9), at(5.9, 13.6, 1.6), at(5.85, 13.35, 1.1), at(5.8, 13.7, 0.5), at(5.7, 14.6, 0.25)], 0.13));
  lantern(kit, coat, 4.8, 15.6, 0);
  kit.add(lamp, box(1.7, 0.55, 1.05, ...at(6.35, 14.75, 0)), box(0.3, 0.9, 0.3, ...at(5.6, 16.5, 0)), rod(0.5, 0.75, 'x', ...at(5.6, 17.2, 0), 14));
  kit.add(M.grille, rod(0.4, 0.06, 'x', ...at(5.2, 17.2, 0), 14));
  const peak = Array.from({ length: 9 }, (_, i): Spot[] => {
    const angle = ((i - 4) * 24 * Math.PI) / 180;
    const spot = (s: number, r: number): Spot => at(s, 17.2 + r * Math.cos(angle), r * Math.sin(angle));
    const tip = 5.15 - 0.75 * Math.max(Math.cos(angle * 0.9), 0);
    return [spot(tip, 0.62), spot(5.9, 0.62), spot(5.9, 0.54), spot(tip, 0.54), spot(tip, 0.62)];
  });
  kit.add(lamp, loft(peak));
}

/** The corner of the boards: something to hold on to, and below it a rod with two steps. */
function corner(kit: Car, { iron, rail, corner: shape }: Coat, side: 1 | -1): void {
  const a = side * 8.25;
  if (shape === 'posts') {
    kit.add(rail, rod(0.14, 4.2, 'y', ...at(4.53, 11.55, a), 8), ...[lathed([[0, 13.5], [0.2, 13.62], [0.24, 13.8], [0.14, 13.98], [0, 14.02]], at(4.53, 0, 0)[0], a, 8)]);
    kit.add(iron, box(0.7, 0.14, 0.5, ...at(4.53, 9.55, a)));
  } else {
    kit.add(rail, ...pipe([at(4.45, 9.45, a), at(4.45, 13.3, a), at(4.6, 13.65, a), at(4.9, 13.65, a), at(5.05, 13.3, a), at(5.05, 9.9, a), at(4.8, 9.45, a)], 0.32));
  }
  kit.add(iron, rod(0.13, 6.4, 'y', ...at(4.53, 5.9, a), 8), bar(at(4.4, 6, side * 6.8), at(4.53, 5.95, a), 0.2));
  for (const y of [6.15, 2.8]) kit.add(iron, box(1.9, 0.18, 0.74, ...at(5.3, y, side * 8.55)));
}

/** A plate in front of either wheel that pushes away what lies on the rail, on a bar across the frame. */
function guards(kit: Car, { iron, deep }: Coat): void {
  kit.add(iron, box(0.3, 1.1, 7.2, ...at(5.2, 2.65, 0)));
  const edge: [number, number][] = [[0, 0.95], [1.5, 0.95], [1.65, 0.62], [2.4, 0.62], [2.5, 0.95], [4.35, 1.1], [4.56, 1.35], [4.56, 1.9], [2.2, 3.05], [1.6, 3.3], [0, 3.25]];
  for (const side of SIDES) {
    kit.add(deep, box(0.5, 3, 0.4, ...at(5.2, 4.4, side * 3.1)));
    // it stands aslant, its outer end further back
    const turn = Math.atan2(side * 4.1, 2) + Math.PI;
    kit.add(iron, pierced(edge, [], 0.08).rotateY(turn).translate(...at(5, 0, side * 3)));
  }
}
