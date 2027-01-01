import type * as THREE from 'three';
import { box, rod } from '../../../drawing/build';
import { type Paint, paint } from '../../../drawing/ink';
import { CHALK, IRON, type Point, SIDES, type Spot, coal, drawn, lathed, papered, pipe } from '../../china/engines';
import { Car, M, type SidePen, bothSides, mirrored, slabUp } from '../../kit';
import { aft, buffer, gangway, screw, tenderFrames, vacuum } from './gresley';

/**
 * The tender with eight wheels that the express engines of Nigel Gresley have behind them. They differ in their
 * paint, in how low its sides reach, and in the way through it that some of them have.
 */
export interface TenderLook {
  coat: Paint;
  /** The paint where its sides bend inwards at the top. */
  brow: Paint;
  /** The height of its lower edge, and of the middle of the arch at its rear. */
  foot: number;
  arch: number;
  /** What is painted on its sides: distances are from the rear end. */
  draw(pen: SidePen): void;
  /** Whether a crew can walk through it from the train. */
  corridor: boolean;
}

/** Half its width, its ends, and the height where its sides begin to bend inwards. */
export const [TANK, HEAD, TAIL, BROW] = [8.6, 84.6, 133, 21.85];
const RED = '#b8463a';

const placed = (points: Point[]): Point[] => points.map(([d, h]) => [aft(d), h]);

/** The upper edge of a plate across the tender, on one side of its middle: a flat arch that ends `half` from there at `foot` and is `top` high. */
const arch = (half: number, foot: number, top: number): Point[] =>
  Array.from({ length: 10 }, (_, i): Point => {
    const k = Math.cos((Math.PI * i) / 18);
    return [half * k, foot + (top - foot) * Math.sqrt(1 - (k * 0.94) ** 2)];
  });

function tank(kit: Car, { coat, brow, foot, draw }: TenderLook): void {
  // its sides step down behind the cab
  const flank = placed([[TAIL, foot], [HEAD, foot], [HEAD, 19], [84.8, 19.3], [85.5, 19.55], [86, 20], [86.2, 20.7], [86.2, BROW], [TAIL, BROW]]);
  bothSides(TAIL - HEAD, foot, BROW, 14, draw).forEach((drawing, far) => papered(kit, drawing, flank, [aft(TAIL), aft(HEAD), foot, BROW], far ? -TANK : TANK));
  const middle = aft((HEAD + TAIL) / 2);
  for (const side of SIDES) {
    kit.add(coat, slabUp(flank, 0.14, side * (TANK - 0.16)));
    // the sides bend inwards at the top; round the coal they are a little higher
    const bend = (d0: number, d1: number, more: number): THREE.BufferGeometry =>
      drawn([[TANK, BROW], [TANK - 0.05, 22.3], [TANK - 0.25, 22.72], [TANK - 0.65, 23.02 + more * 0.5], [TANK - 1.2, 23.1 + more], [TANK - 1.55, 23.1 + more], [TANK - 1.55, BROW]].map(([z, y]): Point => [side * z, y]), aft(d1), aft(d0));
    kit.add(brow, bend(86.2, 119.4, 0.36), bend(119.3, TAIL - 0.2, 0));
    kit.add(M.bright, ...pipe(0.24, ...[[84.4, 18.4], [84.1, 18.2], [84.1, 10], [84.4, 9.8]].map(([d, h]): Spot => [aft(d), h, side * 8.4])));
  }
  kit.add(IRON, box(TAIL - 119.2, 0.3, TANK * 2 - 3.1, aft(125.9), 22.95, 0), box(TAIL - HEAD - 0.6, 0.5, TANK * 2 - 0.5, middle, foot + 0.1, 0));
  // plates across it: before the coal, behind it, and over its rear end
  const across = (d: number, half: number, top: number, low = 18): THREE.BufferGeometry => drawn(mirrored([[half, low], ...arch(half, 23, top)]), aft(d + 0.15), aft(d - 0.15));
  kit.add(IRON, across(88, 7.3, 25.5, 9.3), across(119.4, 7.1, 25.6));
  kit.add(M.dark, box(0.3, 6, 4, aft(87.8), 13, 0));
  coal(kit, aft(118), aft(89.6), 6.6, (x, z) => 24.6 - Math.max(aft(x) - 106, 0) * 0.08 - Math.abs(z / 9) ** 2 * 2.2);
  kit.add(IRON, lathed([[1.3, 23], [1.3, 23.7], [1.45, 23.75], [1.45, 23.95], [0, 24.05]], aft(127.5), 3.4, 20), rod(0.5, 1.1, 'y', aft(123.5), 23.4, -3, 14));
}

/** Its far end. Where a crew can walk forwards from the train there is a gangway in the middle, and otherwise rungs to climb up by. */
function rear(kit: Car, { coat, foot, arch: high, corridor }: TenderLook): void {
  const roof = arch(TANK - 0.02, 21.9, high);
  kit.add(coat, drawn(mirrored([[TANK - 0.02, foot], ...roof.map(([z, y]): Point => [z, y - 0.12])]), aft(TAIL), aft(TAIL - 0.5)));
  kit.add(corridor ? IRON : coat, drawn([...mirrored(roof), ...mirrored(roof.map(([z, y]): Point => [z * 0.97, y - 0.34])).reverse()], aft(TAIL + 0.14), aft(TAIL - 0.6)));
  if (corridor) gangway(kit, aft(TAIL), aft(137.1), 9.2, 22.6);
  else kit.add(M.bright, ...pipe(0.22, [aft(TAIL), 21.1, 6.4], [aft(TAIL + 0.6), 21.2, 6.2], [aft(TAIL + 0.6), 21.2, -6.2], [aft(TAIL), 21.1, -6.4]));
  for (const side of SIDES) {
    if (corridor) kit.add(IRON, rod(1.1, 0.24, 'x', aft(TAIL + 0.05), 20.7, side * 6.1, 24));
    for (const h of [18.6, 15.2, 11.9]) kit.add(IRON, box(0.9, 0.24, 1.9, aft(TAIL + 0.4), h, side * 4.7));
    kit.add(M.bright, ...pipe(0.22, [aft(TAIL), 18.9, side * 7.5], [aft(TAIL + 0.45), 18.7, side * 7.5], [aft(TAIL + 0.45), 10.4, side * 7.5], [aft(TAIL), 10.2, side * 7.5]));
    buffer(kit, aft(136.4), aft(TAIL - 0.2), 7.1, side * 5.9, -1);
  }
  kit.add(paint(RED), box(0.4, 2.6, 17, aft(TAIL - 0.2), 7.3, 0));
  screw(kit, aft(TAIL), 6.7, -1);
  kit.add(M.steel, ...vacuum(aft(TAIL + 0.5), 7.3, -3.6, -1));
  kit.add(CHALK, box(1, 1.3, 1.1, aft(TAIL + 0.7), 10.1, 6.6));
  kit.lamp('rear-tail', 0.4, aft(TAIL + 1.25), 10.1, 6.6);
}

export function tenderOf(look: TenderLook): Car {
  const kit = new Car();
  tenderFrames(kit);
  tank(kit, look);
  rear(kit, look);
  return kit;
}
