import type * as THREE from 'three';
import { type Assembly, bar, box, rod } from '../../../../drawing/build';
import { BLACK, DARK, IRON, type Point, SIDES, type Spot, WHITE, papered, pierced, pipe } from '../../../china/engines';
import { type BogieStyle, Car, M, SidePen, loft, prism, slab, slabUp } from '../../../kit';
import { knuckle } from '../knuckle';
import { CAP, TREAD } from './bigboy-parts';

/** The tender with its fourteen wheels, of which five pairs run in one long frame. Water is in the back of it, and oil in front. */

/** Where a place behind the leading axle of the engine is in its own frame. */
const at = (d: number): number => 195.9 - d;

/** Half its width, its two ends, and where the sheets of its sides end above and below. */
const [WIDE, HEAD, TAIL, LOW, HIGH] = [10.5, 154.8, 232.2, 13.4, 24.2];

/** Its right half across, from below: rounded at the foot, and higher over the oil than over the water. */
const FOOT: Point[] = [[0, 8.5], [5.6, 8.5], [7.5, 8.85], [9, 9.8], [10, 11.3], [WIDE, LOW], [WIDE, HIGH]];
const WATER: Point[] = [...FOOT, [WIDE, 25.3], [10.3, 26], [9.85, 26.5], [9.2, 26.75], [8, 26.8], [0, 26.85]];
const OIL: Point[] = [...FOOT, [10.32, 25.4], [9.8, 26.5], [8.9, 27.5], [7.7, 28.15], [6.3, 28.45], [0, 28.5]];

/** From below over the right-hand side and the top to the left. */
const across = (half: Point[]): Point[] => [...half, ...half.slice(1, -1).map(([z, y]): Point => [-z, y]).reverse()];
const ring = (d: number, half: Point[]): Spot[] => [...across(half), half[0]].map(([z, y]) => [at(d), y, z]);

/** The sheets of a side with their rivets, whose upright rows end where the tank is rounded. */
function side(pen: SidePen): void {
  const p = (d: number): number => TAIL - d;
  const rivet = '#48443f';
  pen.fill(0, pen.width, pen.low, pen.high, BLACK);
  const upright = (d: number, from: number, to: number, step = 0.55): void => {
    for (let y = from; y < to; y += step) pen.disc(p(d), y, 0.085, rivet);
  };
  for (const d of [231.8, 155.3]) upright(d, 8.2, 24);
  for (let d = 227.6; d > 158; d -= 4.45) upright(d, 13.8, 24, 0.9);
  for (const d of [195.4, 194.9]) upright(d, 13.8, 24);
  for (let d = 194.6; d > 155.4; d -= 0.55) pen.disc(p(d), 23.95, 0.085, rivet);
  for (let d = 183; d > 155.4; d -= 0.55) pen.disc(p(d), 18.9, 0.085, rivet);
  // the box in front of the rounded part, with a door in it
  pen.line([[p(173.6), 8], [p(173.6), 15.2], [p(159.8), 15.2], [p(159.8), 8]], 0.12, rivet);
  for (let d = 173.2; d > 155.4; d -= 0.55) pen.disc(p(d), 8.3, 0.085, rivet);
  pen.fill(p(158.9), p(157.7), 10.2, 11, rivet);
}

function tank(kit: Car): void {
  kit.add(IRON, loft([ring(TAIL, WATER), ring(201, WATER), ring(197.4, OIL), ring(HEAD, OIL)]));
  kit.add(IRON, prism(across(WATER), at(TAIL), at(TAIL - 0.3)), prism(across(OIL), at(HEAD + 0.3), at(HEAD)));
  const flat: Point[] = [[at(TAIL), LOW], [at(HEAD), LOW], [at(HEAD), HIGH], [at(TAIL), HIGH]];
  const box1: Point[] = [[at(173.8), 7.9], [at(HEAD), 7.9], [at(HEAD), 15.3], [at(173.8), 15.3]];
  for (const s of SIDES) {
    const pen = new SidePen(TAIL - HEAD, 7.9, HIGH, s < 0, 12);
    side(pen);
    for (const [outline, out] of [[flat, WIDE + 0.03], [box1, WIDE + 0.13]] as const) papered(kit, pen.canvas, outline, [at(TAIL), at(HEAD), 7.9, HIGH], s * out);
  }
  kit.add(IRON, box(173.8 - HEAD, 7.4, WIDE * 2 + 0.2, at((173.8 + HEAD) / 2), 11.6, 0));
  // behind it is narrower, so that a ladder finds room at either corner
  kit.add(IRON, slabUp([[at(236.8), 9], [at(TAIL - 0.2), 9], [at(TAIL - 0.2), 26.7], [at(236.8), 26.7]], 8.5));
  // a hatch hangs down over the rounded part, on the right
  kit.add(M.bogie, box(8.7, 6.1, 0.5, at(205), 12.4, 10.35), box(9, 0.35, 0.7, at(205), 15.6, 10.4));
  for (const d of [207, 202.8]) kit.add(IRON, box(1.3, 0.8, 0.3, at(d), 14.6, 10.7), box(0.3, 0.9, 0.2, at(d), 12.9, 10.62));
}

/** What is on top: two manholes over the water and their rails, and the oil under covers between high edges. */
function deck(kit: Car): void {
  for (const [d, z, r] of [[225, -1.2, 2.8], [214.6, 0.4, 2.1]]) kit.add(TREAD, rod(r, 1, 'y', at(d), 27.3, z, 24), rod(r + 0.15, 0.24, 'y', at(d), 27.85, z, 24));
  const [rear, front, half, top] = [197, 158.6, 5.5, 30.1];
  for (const s of SIDES) {
    kit.add(IRON, box(rear - front, 1.9, 0.3, at((rear + front) / 2), top - 0.9, s * half));
    const rail = (d0: number, d1: number, y: number, z: number, posts: number, foot: number): void => {
      kit.add(IRON, bar([at(d0), y, s * z], [at(d1), y, s * z], 0.26));
      for (let i = 0; i < posts; i++) kit.add(IRON, box(0.3, y - foot, 0.3, at(d0 + ((d1 - d0) * (i + 0.04)) / (posts - 0.92)), (y + foot) / 2, s * z));
    };
    rail(233, 202.4, 27.7, 8.6, 7, 26.7);
    rail(196.4, 159, 30.6, 5.9, 5, 28.3);
  }
  for (const d of [rear, front]) kit.add(IRON, box(0.3, 1.9, half * 2, at(d), top - 0.9, 0));
  kit.add(TREAD, box(rear - 177, 0.5, half * 2 + 0.5, at((rear + 177) / 2), top + 0.1, 0), box(177 - front, 0.3, half * 2 - 0.2, at((177 + front) / 2), 29.1, 0));
  kit.add(IRON, rod(1.9, 0.5, 'y', at(168), 29.4, 0.6, 22), rod(0.3, 0.8, 'y', at(168), 29.8, 0.6, 8), box(4.4, 0.8, 1.6, at(162.4), 29.6, -2.6), ...pipe(0.5, [at(174), 30.5, 5.8], [at(172), 30.6, 3.4], [at(166), 30, 2.6]));
  kit.add(IRON, ...pipe(0.3, [at(236.4), 26.6, 5.4], [at(235.6), 29.2, 5.4], [at(231.4), 30, 5.4], [at(227.6), 29.4, 5.4], [at(226.8), 26.8, 5.4]));
}

/** The frame, the pipes along it, the steps in front and the ladders behind. */
function underframe(kit: Car): void {
  kit.add(M.dark, box(81, 1.7, 12.6, at(196.2), 7.75, 0));
  for (const s of SIDES) {
    kit.add(IRON, ...pipe(0.44, [at(232), 8.7, s * 9.4], [at(176.4), 8.5, s * 9.4], [at(174.6), 7.7, s * 9.4], [at(158), 7.6, s * 9.4]), ...pipe(0.3, [at(232), 7.95, s * 9.1], [at(158), 7.1, s * 9.1]));
    for (const d of [227, 215.6, 196.4, 184.6]) kit.add(IRON, box(0.4, 1.7, 0.3, at(d), 8.8, s * 9.35), box(0.4, 0.3, 3.4, at(d), 9.5, s * 7.8));
    const ladder = (rear: number, front: number, low: number, top: number, a: number, step: number): void => {
      for (const d of [rear, front]) kit.add(IRON, bar([at(d), low, s * a], [at(d), top, s * a], 0.3));
      for (let y = low + 0.1; y < top; y += step) kit.add(IRON, box(rear - front, 0.22, 0.3, at((rear + front) / 2), y, s * a));
    };
    ladder(236.9, 233.4, 2.3, 26.4, 9.7, 2.05);
    ladder(154, 151.6, 3.2, 15, 9.6, 2.05);
    kit.add(IRON, bar([at(233.2), 26.2, s * 9.7], [at(TAIL), 26.2, s * 9.7], 0.26), bar([at(236.6), 18, s * 9.7], [at(236.6), 18, s * 8.4], 0.26), bar([at(236.6), 9.4, s * 9.7], [at(236.6), 9.4, s * 8.4], 0.26));
    kit.add(IRON, box(2.6, 0.4, 2, at(153), 15, s * 9.6), bar([at(153.6), 8, s * 9.6], [at(155.6), 8, s * 8], 0.4), ...pipe(0.3, [at(154.4), 15, s * 10.1], [at(153.9), 15.6, s * 10.1], [at(153.9), 24.4, s * 10.1], [at(154.9), 24.8, s * 10.1]));
  }
  // the doorway to the engine, dark under the roof of the cab
  kit.add(M.dark, box(0.4, 15.6, 15, at(154.6), 16.6, 0)).add(DARK, box(0.5, 9, 5, at(154.4), 19.6, 0));
}

/** The far end: a scale for the water, a lamp for running backwards, two red ones, and the coupler. */
function end(kit: Car): void {
  const [x, face] = [at(236.8), at(237.6)];
  kit.add(IRON, slab([[face, -9.4], [face, 9.4], [at(235.8), 9.4], [at(235.8), -9.4]], 7, 8.9));
  knuckle(kit, at(240.5), -1, 7.2);
  kit.sign(1.5, 12, (pen) => {
    pen.fill(-0.75, 0.75, 0, 12, BLACK);
    pen.fill(-0.1, 0.35, 0.3, 11.7, '#b99a67');
    for (let i = 0; i < 16; i++) pen.fill(-0.5, -0.2, 0.7 + i * 0.7, 0.86 + i * 0.7, WHITE);
  }, (board) => board.rotateY(Math.PI).translate(x - 0.04, 18.4, -2.4));
  kit.add(IRON, box(1.2, 0.9, 1.6, x + 0.7, 27.1, 0), rod(0.95, 1.3, 'x', x + 0.5, 28.1, 0, 18));
  kit.lamp('rear-head', 0.8, x - 0.05, 28.1, 0);
  for (const z of [-7.6, 7.6]) kit.add(IRON, rod(0.62, 0.5, 'x', face - 0.1, 8.1, z, 14)).lamp('rear-tail', 0.45, face - 0.25, 8.1, z);
  kit.add(M.steel, ...pipe(0.42, [face, 6.8, 3], [face - 1, 5, 3.2], [face - 1.5, 3, 2.6]));
}

export function tender(): Car {
  const kit = new Car();
  tank(kit);
  deck(kit);
  underframe(kit);
  end(kit);
  return kit;
}

// ---------------------------------------------------------------------------

/** What reaches from one axle box through the wheels to the other. */
const axle = (x: number): THREE.BufferGeometry => rod(0.7, 13, 'z', x, 3.334, 0, 6);

/** An axle box with its lid. */
function axleBox(kit: Assembly, x: number, s: number): void {
  kit.add(M.dark, box(2.5, 3, 1.2, x, 3.4, s * 6.8)).add(CAP, rod(1.22, 0.55, 'z', x, 3.334, s * 7.4, 16)).add(M.steel, rod(0.2, 0.2, 'z', x, 3.334, s * 7.7, 6));
}

/** The leading truck of the tender is one like that under the cab, only longer. */
function leading(kit: Assembly): void {
  const outer: Point[] = [[-9.8, 2.4], [-9.8, 5], [-9, 6.4], [-7.8, 6.9], [7.8, 6.9], [9, 6.4], [9.8, 5], [9.8, 2.4], [8.4, 2.4], [8.4, 4.8], [5.2, 4.8], [4.6, 3], [2.6, 2.4], [-2.6, 2.4], [-4.6, 3], [-5.2, 4.8], [-8.4, 4.8], [-8.4, 2.4]];
  for (const s of SIDES) {
    kit.add(M.bogie, pierced(outer, [[[-2.4, 5], [2.4, 5], [1.8, 3.6], [-1.8, 3.6]]], 0.4, s * 6.8));
    kit.add(M.dark, rod(0.8, 3.4, 'x', 0, 4.3, s * 7.3, 14));
    for (const x of [-6.9, 6.9]) axleBox(kit, x, s);
  }
  kit.add(M.dark, box(3.4, 1.6, 13, 0, 5, 0), ...[-6.9, 6.9].map(axle));
}

/** Five axles in one frame, with a spring over each and a plate between any two of them. */
function centipede(kit: Assembly): void {
  for (const s of SIDES) {
    const z = s * 6.8;
    kit.add(M.bogie, box(43, 0.8, 0.8, 0, 6.6, z));
    for (const x of [-14.29, -4.76, 4.76, 14.29]) {
      const web: Point[] = [[-3, 6.4], [-2.1, 5.4], [-2.5, 4], [-2.1, 2.5], [2.1, 2.5], [2.5, 4], [2.1, 5.4], [3, 6.4]];
      kit.add(M.bogie, slabUp(web.map(([dx, y]): Point => [x + dx, y]), 0.36, z)).add(M.grille, rod(0.55, 0.8, 'z', x, 4.6, z, 12));
    }
    for (const x of [-19.05, -9.525, 0, 9.525, 19.05]) {
      axleBox(kit, x, s);
      kit.add(M.dark, box(2, 1.6, 1.4, x, 5.6, z), box(3.4, 0.3, 0.9, x, 1.75, z));
    }
  }
  kit.add(M.dark, ...[-14.29, 0, 14.29].map((x) => box(1.6, 1.4, 13, x, 5.8, 0)), ...[-19.05, -9.525, 0, 9.525, 19.05].map(axle));
}

export const TENDER_TRUCKS: BogieStyle[] = [
  { base: 13.8, wheel: 3.334, frame: 'none', own: leading },
  { base: 38.1, wheel: 3.334, frame: 'none', axles: [19.05, 9.525, 0, -9.525, -19.05], own: centipede },
];
