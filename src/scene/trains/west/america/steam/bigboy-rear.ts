import type * as THREE from 'three';
import { type Assembly, bar, box, rod } from '../../../../drawing/build';
import { IRON, type Point, SIDES, fitRods, pierced, pipe } from '../../../china/engines';
import { type BogieStyle, Car, M, slabUp } from '../../../kit';
import { type Half, CAP, STEEL, cylinders, frame, guides, works } from './bigboy-parts';

/** The rear one of the two engines, which has the same wheels and rods as the front one, and the truck behind it under the cab. */

/** Where a place behind the leading axle is in its own frame. */
const at = (d: number): number => 106.75 - d;

const BEHIND: Half = { first: at(78.1), casing: [6.3, 13.2] };

export function engineRear(): THREE.Group {
  const kit = new Car();
  cylinders(kit, BEHIND);
  guides(kit, BEHIND);
  frame(kit, BEHIND, 71);
  for (const side of SIDES) {
    // steam comes down to the valves from the pipe above them
    kit.add(IRON, rod(0.8, 1.8, 'y', at(69.4), 11.6, side * 8.3, 14), rod(1.05, 0.4, 'y', at(69.4), 11.2, side * 8.3, 16));
    kit.add(IRON, ...pipe(0.5, [at(146.4), 6.4, side * 7.6], [at(143.6), 6, side * 7.6], [at(143.4), 3.2, side * 7.6]), rod(0.95, 2.6, 'y', at(144.6), 7.4, side * 7.8, 14), bar([at(140), 9.4, side * 7.2], [at(146.6), 9.4, side * 7.2], 0.6));
  }
  // on the right the shaft that sets the valves has a long arm, up to the servo under the running board
  const arm: Point[] = [[83.6, 11.5], [84.1, 16.6], [84.5, 16.9], [84.9, 16.6], [85.1, 11.5]].map(([d, y]) => [at(d), y]);
  kit.add(STEEL, slabUp(arm, 0.2, 8.45), rod(0.4, 0.7, 'z', at(84.4), 16.4, 8.45, 10));
  // the ash pan, and the end of the frame that the tender is coupled to
  kit.add(M.dark, slabUp([[at(119), 11], [at(131), 11], [at(129), 8.55], [at(120), 8.55]], 6.4), box(3, 3.4, 13, at(121.4), 6.9, 0), box(4, 1.6, 15.6, at(146.8), 9, 0), box(8.2, 5, 7, at(146.4), 5.8, 0));
  const engine = kit.body();
  fitRods(engine, works(BEHIND));
  return engine;
}

export const WORKS_BEHIND = works(BEHIND);

/** The truck under the cab runs in a heavy casting outside its wheels, which arches from one end to the other over both axle boxes. */
function cast(kit: Assembly): void {
  const outer: Point[] = [[-9.3, 2.2], [-9.3, 5.4], [-8.5, 6.9], [-7.4, 7.35], [7.4, 7.35], [8.9, 6.8], [10.2, 5.2], [11.2, 4.7], [11.2, 3], [8, 2.2]];
  const holes: Point[][] = [
    [[-8.2, 3], [-8.2, 5.6], [-7.4, 6.4], [-6.9, 6.4], [-6.9, 3]],
    [[-3.2, 3], [-3.2, 6.2], [-1.4, 6.2], [-0.9, 4.6], [-2, 3]],
    [[3.2, 3], [2, 3], [0.9, 4.6], [1.4, 6.2], [3.2, 6.2]],
    [[6.9, 3], [6.9, 6.4], [8.2, 6.2], [9.2, 5], [9.2, 3]],
  ];
  for (const side of SIDES) {
    const z = side * 6.9;
    kit.add(M.bogie, pierced(outer, holes, 0.4, z));
    kit.add(M.dark, rod(0.75, 3.6, 'x', 0.4, 5.6, side * 7.5, 14), rod(0.3, 3.4, 'x', 3.6, 5.5, side * 7.5, 8));
    for (const x of [-5.08, 5.08]) kit.add(M.dark, box(2.9, 3.2, 1.2, x, 3.5, side * 6.95)).add(CAP, rod(1.18, 0.5, 'z', x, 3.334, side * 7.6, 16)).add(M.steel, rod(0.24, 0.3, 'z', x, 3.334, side * 7.8, 8));
  }
  kit.add(M.dark, box(3, 1.4, 13, 0, 5.2, 0), box(1.2, 1.4, 13, 9.8, 4, 0), ...[-5.08, 5.08].map((x) => rod(0.7, 13, 'z', x, 3.334, 0, 6)));
}

export const TRAILING: BogieStyle = { base: 10.16, wheel: 3.334, frame: 'none', own: cast };
