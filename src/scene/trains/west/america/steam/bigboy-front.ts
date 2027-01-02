import type * as THREE from 'three';
import type { Livery } from '../../../../../data/trains';
import { type Assembly, bar, box, pipe as rail, rod } from '../../../../drawing/build';
import { BLACK, DARK, IRON, type Plough, type Point, SIDES, type Spot, fitRods, over, pierced, pilot, pipe, stick, turned } from '../../../china/engines';
import { type BogieStyle, Car, type FacePen, M, slab } from '../../../kit';
import { knuckle } from '../knuckle';
import { type Half, TREAD, cylinders, frame, guides, spaced, works } from './bigboy-parts';

/** The front one of the two engines, which swings under the boiler, with the deck and the lamp that go with it. */

/** Where a place behind the leading axle is in its own frame. */
const at = (d: number): number => 25.4 - d;

const AHEAD: Half = { first: at(22.86), casing: [11.9, 18.9] };

/** Height of the deck in front of the smokebox, and half its width. */
const [DECK, WIDE] = [16.1, 10.45];

/** The casting under the beam. Its middle comes forward to the coupler. */
const PILOT: Plough = {
  foot: [[0, at(-11.9)], [1.6, at(-11.6)], [3.7, at(-10.65)], [5.6, at(-9.8)]],
  top: [[0, at(-9.6)], [1.6, at(-9.3)], [3.7, at(-8.35)], [5.6, at(-7.5)]],
  y0: 1.25,
  y1: 7.15,
  slots: [
    ...[0.4, 1.2, 2, 2.8, 3.6, 4.4, 5.15].flatMap((z): [number, number, number][] => [[z, 2.1, 4], [-z, 2.1, 4]]),
    ...[3.3, 4.05, 4.8].flatMap((z): [number, number, number][] => [[z, 4.95, 6.9], [-z, 4.95, 6.9]]),
  ],
  wing: [[1.9, 6.85], [2.5, 6.85], [2.5, 4.6], [1.9, 4.6]],
};

/** The beam, bent forwards in the middle, and what is on both sides of the pilot. */
function beam(kit: Car): void {
  const edge: Point[] = [[-7.6, 9.2], [-8.1, 7], [-9.2, 4], [-10.2, 2], [-10.8, 0]];
  const right = edge.map(([d, a]): Point => [at(d), a]);
  const plan: Point[] = [[at(-3.6), 9.2], ...right, ...right.slice(0, -1).map(([x, z]): Point => [x, -z]).reverse(), [at(-3.6), -9.2]];
  kit.add(IRON, slab(plan, 7.2, 8.7));
  pilot(kit, PILOT, IRON);
  kit.add(M.dark, box(0.6, 2.6, 3.6, at(-10.3), 5.4, 0));
  knuckle(kit, at(-12.4), 1, 7.4);
  // the rod that uncouples, with a handle at either end, and the hose of the brake
  kit.add(IRON, ...rail([[at(-8.7), 6.2, 9.45], [at(-8.7), 9.4, 9.45], [at(-10.7), 9.5, 0.6], [at(-10.7), 9.5, -0.6], [at(-8.7), 9.4, -9.45], [at(-8.7), 6.2, -9.45]], 0.24));
  for (const z of [7.6, 1.4, -1.4, -7.6]) kit.add(IRON, box(0.4, 1.1, 0.4, at(-10.3 + Math.abs(z) * 0.24), 9.1, z));
  kit.add(M.steel, ...pipe(0.42, [at(-8.4), 6.5, 4.3], [at(-10.2), 5.6, 4.1], [at(-11.4), 2.9, 2.8], [at(-11.9), 2.1, 2.2]));
  for (const side of SIDES) {
    // the pilot is held by a casting on either side, and next to it there are two steps
    kit.add(IRON, pierced([[at(-8), 7.2], [at(-3.6), 7.2], [at(-4.6), 5], [at(-5.6), 2.4], [at(-9.4), 1.3]], [], 0.25, side * 5.35));
    kit.add(TREAD, box(1.4, 0.24, 2.7, at(-7.7), 2.7, side * 6.9));
    kit.add(IRON, box(0.24, 0.8, 2.7, at(-7), 2.9, side * 6.9), ...rail(over(side, [at(-7.9), 5.9, 5.4], [at(-7.9), 5.9, 8.2], [at(-6.9), 7.3, 8.3]), 0.24));
    // a bent bracket from the beam up to a step, and another one from the deck
    const bracket: Point[] = [[-1.1, 11.05], [-4.1, 11.05], [-4.7, 9.4], [-5.6, 6.3], [-4.8, 6.2], [-3.4, 9], [-2.4, 10.3]];
    kit.add(IRON, pierced(bracket.map(([d, y]) => [at(d), y]), [], 0.16, side * 9.15));
    kit.add(TREAD, box(3, 0.24, 2.4, at(-2.6), 11.1, side * 8.2), box(2.6, 0.24, 2.2, at(-0.6), 13.5, side * 8.8));
    kit.add(IRON, bar([at(0.5), 13.5, side * 9.5], [at(1.4), 15.8, side * 9.5], 0.4), bar([at(0.5), 13.5, side * 8.1], [at(1.4), 15.8, side * 8.1], 0.4), box(0.5, 3.4, 0.5, at(-2), 9.4, side * 7.4));
  }
}

/** The plate in front of the air pumps, with a door on either side of its middle, each with slats in it. */
function louvres(pen: FacePen): void {
  const [dark, lit] = ['#4a4640', '#c3bdb0'];
  pen.fill(-6.65, 6.65, 0, 5.35, BLACK);
  for (const side of SIDES) {
    pen.seam(side * 0.55, side * 3.65, 1.1, 5, dark, 0.1);
    pen.fill(side * 0.72, side * 3.16, 1.55, 4.3, lit);
    for (let y = 1.82; y < 4.2; y += 0.3) pen.fill(side * 0.72, side * 3.16, y - 0.04, y + 0.04, '#8d877b');
    for (const y of [1.8, 4.5]) pen.fill(side * 3.7 - 0.28, side * 3.7 + 0.28, y - 0.32, y + 0.32, dark);
    for (const y of [1.2, 2.4, 3.6, 4.8]) pen.disc(side * 4.05, y, 0.13, dark);
    pen.seam(side * 5.3, side * 6, 1.4, 2.1, dark, 0.08);
  }
  for (const y of [1.9, 3.9]) pen.fill(-0.4, 0.4, y - 0.1, y + 0.1, dark);
}

/** The front plate and the two air pumps behind it, which cool their air in the coils above them. */
function pumps(kit: Car): void {
  const [x, low, high] = [at(-5.6), 9.35, 14.7];
  const plate: Point[] = [[-6.65, low], [-4, low], [-3.85, 9.9], [3.85, 9.9], [4, low], [6.65, low], [6.65, high], [-6.65, high]];
  // seen from in front its right-hand side is on the left
  kit.add(IRON, pierced(plate, [], 0.12).rotateY(Math.PI / 2).translate(x, 0, 0));
  for (const side of SIDES) {
    const ear: Point[] = [[3.95, high], [5, 16], [6.35, 16], [6.6, 15.7], [6.65, high]].map(([z, y]) => [side * z, y]);
    kit.add(IRON, pierced(ear, [], 0.12).rotateY(Math.PI / 2).translate(x, 0, 0), box(1.3, 5.3, 0.24, at(-4.9), 12.05, side * 6.5), box(0.6, 1.5, 0.6, at(-5.2), 8.9, side * 5.6));
    const z = side * 3.4;
    kit.add(M.dark, rod(1.7, 4.4, 'y', at(-2.6), 10.8, z, 14), rod(1.35, 2.2, 'y', at(-2.6), 14, z, 12));
    for (const y of [9.4, 10.8, 12.2]) kit.add(IRON, rod(1.95, 0.5, 'y', at(-2.6), y, z, 14));
    kit.add(IRON, box(0.4, 1.7, 0.7, at(-4.3), 15.2, side * 3), box(3.4, 0.5, 0.5, at(-3.2), 14.4, side * 4.9));
  }
  for (const [d, y] of [[-4.6, 15.5], [-3.9, 14.9]]) kit.add(IRON, rod(0.4, 9.6, 'z', at(d), y, 0, 8));
  kit.add(M.dark, box(4, 6.4, 1.2, at(-2.4), 11.6, 0));
}

/** The lamp: a drum with two lights in it, one over the other, on a stand between two boards with the number that look aside. */
function lantern(kit: Car, livery: Livery): void {
  const [face, y] = [at(-1.3), 18.45];
  kit.add(IRON, turned([[1.12, face - 0.12], [1.16, face], [1.32, face], [1.36, face - 0.35], [1.26, face - 0.5], [1.22, face - 2.1], [0, face - 2.4]], y, 0, 22));
  kit.add(DARK, rod(1.14, 0.4, 'x', face - 0.31, y, 0, 18));
  for (const up of [0.55, -0.55]) kit.lamp('head', 0.5, face - 0.04, y + up, 0);
  kit.add(IRON, box(1.8, 1.7, 1.6, at(0.2), DECK + 0.7, 0));
  // two red ones over the steps, for when it runs backwards by itself
  for (const side of SIDES) kit.add(IRON, turned([[0.5, at(-5.2) - 0.1], [0.56, at(-5.2)], [0.56, at(-5.2) - 0.7], [0, at(-5.2) - 0.8]], 11.2, side * 6.6, 14)).lamp('tail', 0.42, at(-5.2) - 0.08, 11.2, side * 6.6);
  // the boards look nearly straight ahead, close beside the lamp
  const [wide, turn] = [1.7, 0.3];
  for (const side of SIDES) {
    const plan: Point[] = [[-0.62, 1.25], [-0.1, 3.0], [0.6, 2.85], [0.3, 1]].map(([d, a]) => [at(d), side * a]);
    kit.add(IRON, slab(side > 0 ? plan : plan.reverse(), 17.75, 18.98));
    kit.sign(wide, 1.05, (pen) => {
      pen.fill(-wide / 2, wide / 2, 0, 1.05, '#3a3733');
      spaced(pen, `${livery.number}`, 0.38, 0.5, 0.86);
    }, (board) => board.rotateY(-side * turn).translate(at(-0.36) + 0.06, 18.37, side * 2.13));
    kit.lens('board', box(0.01, 0.01, 0.01, 0, 0, 0).translate(at(-0.36) + 1.5, 17.9, side * 2.5));
  }
}

/** The deck and its rails, with the steps of the cylinders under it. */
function deck(kit: Car): void {
  const plan: Point[] = [[8.2, WIDE], [0.2, WIDE], [-0.6, 9.4]].map(([d, a]) => [at(d), a]);
  kit.add(TREAD, slab([...plan, ...plan.map(([x, z]): Point => [x, -z]).reverse()], DECK - 0.45, DECK));
  kit.add(M.dark, box(4, 3.4, 9, at(3.6), DECK - 2.1, 0), box(6, 0.9, 17, at(3.8), DECK - 0.8, 0));
  for (const side of SIDES) {
    const post = (d: number, y: number, a: number): Spot => [at(d), y, side * a];
    kit.add(IRON, ...rail([post(7.1, DECK - 0.1, 7.95), post(7.1, 20.3, 7.9), post(6.6, 20.8, 7.85), post(1.3, 21.1, 7.55), post(0.7, 20.8, 7.5), post(-5.45, 14.2, 7.25), post(-5.45, 8.6, 7.25)], 0.3));
    kit.add(IRON, bar(post(1.3, DECK, 7.7), post(1.3, 21, 7.55), 0.32), bar(post(1.3, 18.8, 7.6), post(1.3, DECK, 5.4), 0.26), bar(post(7.1, 18.8, 7.9), post(4.9, DECK, 7.9), 0.26));
    for (const y of [9.7, 14]) kit.add(IRON, bar(post(-5.45, y, 7.25), post(-5.45, y, 6.5), 0.3));
    // it is held up by a bent arm from the cylinder on either side
    const arm: Point[] = [[7.4, DECK - 0.4], [9, DECK - 0.4], [10.6, 13.4], [11.9, 12.2], [11.6, 11.2], [10.2, 11.6], [8.7, 13.7]].map(([d, y]) => [at(d), y]);
    kit.add(IRON, pierced(arm, [], 0.45, side * 9.2));
    // a drum with ribs stands on the cylinder, and pipes go up beside it
    kit.add(M.dark, rod(1.3, 3, 'y', at(8.2), 12.2, side * 8, 12), box(3.4, 4.6, 2.4, at(5.2), 13.2, side * 6.8));
    for (const y of [11.8, 12.9]) kit.add(IRON, rod(1.6, 0.6, 'y', at(8.2), y, side * 8, 14));
  }
  const hoop = ([y, a]: Point): Spot => [at(0.4), y, a];
  kit.add(IRON, ...rail(([[DECK - 0.1, 3.3], [20, 3.3], [20.6, 2.7], [20.6, -2.7], [20, -3.3], [DECK - 0.1, -3.3]] as Point[]).map(hoop), 0.3));
}

/** Steam comes to its cylinders through a pipe with a joint like a ball at either end, on both sides. */
function pipes(kit: Car): void {
  for (const side of SIDES) {
    const spot = (d: number, y: number, a: number): Spot => [at(d), y, side * a];
    kit.add(IRON, stick(spot(24.4, 13.7, 6.95), spot(10.4, 13.7, 5.3), 0.78, 14), ...pipe(1.56, spot(10.6, 13.7, 5.3), spot(7.6, 12.6, 4.9), spot(7.4, 10, 4.9)));
    for (const [d, r] of [[24.7, 1.25], [22.7, 0.98]]) kit.add(IRON, rod(r, 0.6, 'x', at(d), 13.7, side * (6.95 - (24.4 - d) * 0.118), 14));
  }
}

export function engineFront(livery: Livery): THREE.Group {
  const kit = new Car();
  beam(kit);
  kit.sign(13.3, 5.35, louvres, (board) => board.translate(at(-5.8), 12.02, 0));
  pumps(kit);
  deck(kit);
  lantern(kit, livery);
  pipes(kit);
  cylinders(kit, AHEAD);
  guides(kit, AHEAD);
  frame(kit, AHEAD, 38.6);
  // the bar over the crosshead ends short of the cylinder and hangs from the frame there
  for (const side of SIDES) kit.add(IRON, box(0.9, 4.1, 3.9, at(16.9), 9.1, side * 6));
  const engine = kit.body();
  fitRods(engine, works(AHEAD));
  return engine;
}

export const WORKS_AHEAD = works(AHEAD);

/** Between its wheels the leading truck has a heavy cast frame, of which little can be seen. */
function cradle(kit: Assembly): void {
  kit.add(M.dark, box(17.4, 1.7, 7.4, 0, 3.9, 0), box(4, 2.4, 8.6, 0, 4.6, 0));
  for (const x of [-6.985, 6.985]) kit.add(DARK, box(2.2, 2.2, 8.2, x, 2.9, 0));
}

export const LEADING: BogieStyle = { base: 13.97, wheel: 2.857, frame: 'none', wheels: ['#968f83', '#6b665f', '#7f7a71'], own: cradle };
