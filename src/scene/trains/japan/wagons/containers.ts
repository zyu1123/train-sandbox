import * as THREE from 'three';
import { Assembly, bar, box, once, rod, shade } from '../../../drawing/build';
import { paint } from '../../../drawing/ink';
import { Car, type FacePen, M, type Shape, buildCar, coupler, slabUp } from '../../kit';

/** Containers and the wagons that they travel on, after コキ106-1100. */

/** What stands on each kind of wagon, from the rear end forwards. */
const LOADS: string[][] = [
  ['red', 'red', 'red', 'red', 'red'],
  ['red', 'tank', '', 'blue', 'red'],
  ['blue', 'red', 'red', 'red', ''],
  ['red', 'red', 'blue', 'red', 'white'],
];

export const BOX = { length: 24.6, width: 16.3, height: 16.7 };
const BOX_COLOURS: Record<string, string> = { red: '#743345', blue: '#7fa3bb', white: '#e5e2d6', green: '#66805f' };

/** A container of 12 feet, on which nothing says whose it is: `red`, `blue`, `white` or `green`. Its origin is in the middle of its floor. */
export const container = (kind: string): Assembly => once(`container:${kind}`, () => buildContainer(kind).keep());

function buildContainer(kind: string): Car {
  const colour = BOX_COLOURS[kind];
  const [seam, lit] = [shade(colour, 0.55), shade(colour, kind === 'red' ? 1.75 : 0.72)];
  const shape: Shape = { half: BOX.width / 2, bottom: 0, gutter: BOX.height - 0.1, rise: 0.1, flat: 8 };
  return buildCar({
    length: BOX.length,
    shape,
    roof: paint(colour),
    gangways: { front: false, rear: false },
    side: (pen) => {
      const L = pen.width;
      pen.fill(0, L, 0, BOX.height, colour);
      for (let x = 1.4; x < L - 1; x += 1.1) pen.fill(x, x + 0.3, 0.8, BOX.height - 1, shade(colour, 0.78)); // ribs
      pen.seam(0.3, L - 0.3, 0.4, BOX.height - 0.5, seam, 0.35);
      // the doors take up nearly all of it: two leaves, with their hinges outside and bars to lock them
      pen.line([[L / 2, 0.8], [L / 2, BOX.height - 1]], 0.24, seam);
      for (const s of [-1, 1]) {
        for (const v of [2.6, 8, 13.4]) pen.fill(L / 2 + s * 10.4 - 0.45, L / 2 + s * 10.4 + 0.45, v, v + 0.9, seam);
        for (const u of [2.3, 7.1]) {
          const x = L / 2 + s * u;
          pen.fill(x - 0.17, x + 0.17, 0.9, BOX.height - 1.1, lit);
          for (const v of [1.5, 5.9, 14.2]) pen.fill(x - 0.45, x + 0.45, v, v + 0.5, seam);
          pen.fill(Math.min(x, x + s * 1.9), Math.max(x, x + s * 1.9), 7.1, 7.5, lit);
        }
      }
      // a plate with what it weighs, too small to read
      const plate = L - 6.6;
      pen.fill(plate, plate + 3.4, 10.4, 12.8, '#e9e4d4');
      for (const v of [10.9, 11.5, 12.1]) pen.fill(plate + 0.4, plate + (v < 11 ? 2.2 : 3), v, v + 0.22, '#7d766a');
      pen.quiet(plate + 0.2, plate + 3.2, 10.6, 12.6);
    },
    end: (pen) => {
      pen.fill(-9, 9, 0, BOX.height, colour);
      for (let a = -7.4; a < 7.4; a += 1.1) pen.fill(a, a + 0.3, 0.8, BOX.height - 1, shade(colour, 0.78));
      pen.seam(-7.9, 7.9, 0.4, BOX.height - 0.5, shade(colour, 0.55), 0.35);
    },
  });
}

/** A tank in a frame, twice as long as a box. */
function tankContainer(): Assembly {
  const kit = new Assembly();
  const frame = paint('#2f6f9c', 'bare');
  const L = BOX.length * 1.62;
  const [hx, hz] = [L / 2, BOX.width / 2];
  kit.add(paint('#e6e6e0'), rod(6.9, L - 1.6, 'x', 0, 8.2, 0, 36));
  for (const x of [-hx + 0.5, hx - 0.5]) {
    for (const z of [-hz, hz]) kit.add(frame, box(0.9, 15.8, 0.9, x, 7.9, z * 0.97), bar([x, 0.6, z * 0.9], [x, 8, 0], 0.7), bar([x, 15.2, z * 0.9], [x, 8, 0], 0.7));
    for (const y of [0.5, 15.4]) kit.add(frame, box(0.9, 0.9, BOX.width, x, y, 0));
  }
  for (const z of [-hz * 0.97, hz * 0.97]) kit.add(frame, box(L, 0.7, 0.7, 0, 0.5, z), box(L, 0.4, 0.5, 0, 15.4, z));
  kit.add(M.light, box(L - 6, 0.3, 2.6, 0, 15.4, 0));
  return kit;
}

/** `which` of the loads above stands on it. */
export function containerWagon(which: number): Car {
  const L = 130.7;
  const kit = new Car();
  const steel = paint('#8a9095');
  // the side sills are deepest in the middle
  const sill: [number, number][] = [[-L / 2, 6.6], [-L / 2, 5], [-39, 5], [-31, 2.8], [31, 2.8], [39, 5], [L / 2, 5], [L / 2, 6.6]];
  for (const z of [-8.3, 8.3]) kit.add(steel, slabUp(sill, 0.35, z));
  kit.add(steel, box(L, 0.5, 16.8, 0, 6.5, 0), box(L - 4, 2.4, 3.4, 0, 5.2, 0));
  for (let x = -60; x <= 60; x += 12) kit.add(steel, box(0.8, 1.2, 16, x, 5.8, 0));
  for (const s of [-1, 1]) {
    kit.add(M.bright, bar([s * (L / 2 - 0.4), 6.8, -7.6], [s * (L / 2 - 0.4), 6.8, 7.6], 0.25));
    coupler(kit, (s * L) / 2, s as 1 | -1, 4.9);
  }
  kit.add(M.brass, rod(1.3, 0.3, 'z', 20, 4.6, 8.75, 16), rod(1.3, 0.3, 'z', -20, 4.6, -8.75, 16)); // brake wheels
  for (const side of [1, -1]) {
    const name = (pen: FacePen): void => {
      pen.fill(-6, 6, 0, 1.9, '#5d6972');
      pen.text('コキ106-1100', 0, 0.95, 1.05, '#f0eee6');
    };
    kit.sign(12, 1.9, name, (board) => board.rotateY((-side * Math.PI) / 2).translate(side * 6, 4.4, side * 8.72));
  }
  LOADS[which].forEach((what, i) => {
    if (!what) return;
    const x = -L / 2 + 3.2 + BOX.length / 2 + i * 25;
    const at = new THREE.Matrix4().makeRotationY((i * 7 + 11) % 3 ? 0 : Math.PI);
    at.setPosition(what === 'tank' ? x + BOX.length * 0.36 : x, 6.8, 0);
    kit.include(what === 'tank' ? tankContainer() : container(what), at);
  });
  return kit;
}
