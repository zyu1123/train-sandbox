import { type Point, bar, box, pipe, rod, shade } from '../../../../drawing/build';
import { paint } from '../../../../drawing/ink';
import { type Barrel, type Car, Half, type SidePen, halfBarrel, handbrake, slabUp } from '../../../kit';
import { WHITE, rivets, stencils, step, underframe } from './parts';

/** A tank wagon for 10 000 gallons of oil: 1367, built in 1923, after a photograph of it. The dome left the oil room to grow in the sun. */
const [L, SOLE, INSET] = [70, 6.3, 10.3];
const [RADIUS, AXIS] = [7, 13.3];
/** Where the rings of plates that it is made of meet, from the middle, and where its ends are riveted into it. */
const [JOINTS, END] = [[5.5, 25], 30.7];
const BARREL: Barrel = { from: L / 2 - END, to: L / 2 + END, deep: 1.7, low: AXIS - RADIUS, high: AXIS + RADIUS, at: () => ({ r: RADIUS, y: AXIS }) };
/** How high the rail runs round it, and how far out. */
const RAIL = [14.2, 7.95] as const;
/** The straps that hold it down on the frame, from the rail to its floor. */
const STRAPS = [-25, -5.6, 5.6, 25];

const BLACK = '#4c4842';

function shell(pen: SidePen, on: (u: number) => number): void {
  const at = (x: number): number => on(L / 2 + x);
  pen.fill(0, pen.width, pen.low, pen.high, BLACK);
  pen.modelling(0.14);
  const dot = shade(BLACK, 0.55);
  for (const x of JOINTS.flatMap((j) => [-j, j])) pen.line([[at(x), pen.low], [at(x), pen.high]], 0.14, dot);
  for (const x of STRAPS) {
    pen.fill(at(x) - 0.3, at(x) + 0.3, pen.low, RAIL[0], shade(BLACK, 1.14));
    for (const edge of [-0.3, 0.3]) pen.line([[at(x) + edge, pen.low], [at(x) + edge, RAIL[0]]], 0.12, dot);
  }
  rivets(pen, dot, [29.85, 30.35].flatMap((x) => [at(-x), at(x)]), [pen.low, pen.high], [], 0.55);
  for (const y of [9.4, 9]) for (let x = -29.4; x < 29.6; x += 0.6) pen.fill(at(x) - 0.07, at(x) + 0.07, y - 0.07, y + 0.07, dot);
  for (const y of [11.6, 13.9]) pen.stripe(at(-24.6), at(-14.8), y, y + 0.14, WHITE);
  pen.text('1367', at(-19.7), 12.8, 1.9, WHITE, undefined, 'slab');
  stencils(pen, ['CAPACITY 100000 LBS', 'LT WT 47000'], at(-19.7), 10.9, 0.66);
  stencils(pen, ['ICC 103', '6-20-23'], at(28), 16.1, 0.95);
  stencils(pen, ['SAFETY VALVES 25 LBS', 'TANK 60 LBS', 'TESTED 8-15-37'], at(28), 12.5, 0.42);
  pen.text('BUILT 6-23', at(28), 10.4, 0.8, WHITE, undefined, 'narrow');
  // a frame for a card that says what is in it
  pen.poly([[at(3.4), 7.6], [at(4.9), 9.1], [at(3.4), 10.6], [at(1.9), 9.1]], shade(BLACK, 0.7));
}

/** One side with the right-hand end: the boards round it, the rail over them, the straps, and the ladder up to the shelf beside the dome. */
function footing(half: Half): void {
  const [coat, thin] = [paint(BLACK), paint(shade(BLACK, 0.85))];
  const [rail, out] = RAIL;
  half.add(coat, box(L - 0.6, 0.4, 1.9, 0, SOLE + 0.04, 8.35), box(3.5, 0.4, 14.8, L / 2 - 2.05, SOLE + 0.04, 0));
  const round: Point[] = [[-31, rail, out], [31, rail, out], [32.4, rail, 7.3], [33.1, rail, 5.9], [33.1, rail, -5.9], [32.4, rail, -7.3], [31, rail, -out]];
  half.add(thin, ...pipe(round, 0.26));
  for (const z of [-3.3, 3.3]) half.add(thin, box(1.2, 0.26, 0.4, 32.6, rail - 0.15, z));
  for (const at of STRAPS) half.add(thin, box(0.36, 0.3, 1.1, at, rail - 0.12, 7.5));
  half.add(coat, box(13.3, 0.2, 1.7, 0, 17, 7.3));
  for (const at of [-5.6, 5.6]) half.add(thin, bar([at, 16.85, 8], [at, 16.85, 5.7], 0.26), bar([at, 16.8, 7.9], [at, 14.9, 6.7], 0.26));
  for (const at of [-1.98, 0.68]) half.add(thin, bar([at, SOLE + 0.2, 8.05], [at, rail + 0.2, 8.05], 0.26));
  for (const y of [8.9, 11.6]) half.add(thin, bar([-1.98, y, 8.05], [0.68, y, 8.05], 0.2));
  half.add(thin, ...pipe([[-3.6, 22.3, 2.1], [-3.4, 22.3, 3.6], [-1.6, 22.3, 4.8], [-0.6, 22.3, 4.2]], 0.2), rod(0.62, 0.5, 'z', 2.9, 22, 3.4, 10));
  // an iron and a step at both corners
  for (const [x0, x1] of [[31.1, 34.1], [-34.1, -31.1]]) half.add(thin, ...pipe([[x0, SOLE, 9.1], [x0, 5.9, 9.45], [x1, 5.9, 9.45], [x1, SOLE, 9.1]], 0.2));
  for (const x of [31.9, -33.7]) {
    step(half, L / 2 + x, L / 2 + x + 1.8, SOLE, 3.1, 8.9);
    half.add(thin, bar([x + 0.1, 4.6, 9.05], [x + 1.75, 4.6, 9.05], 0.2));
  }
}

export function tankCar(): Car {
  const coat = paint(BLACK);
  const half = new Half(L);
  halfBarrel(half, BARREL, shell, 1);
  footing(half);
  const kit = half.whole();
  // the dome with its lid, and two valves
  kit.add(coat, rod(4.34, 5.2, 'y', 0, 21.5, 0, 26), rod(4.6, 0.32, 'y', 0, 24, 0, 26), rod(4.3, 0.6, 'y', 0, 24.45, 0, 26, 2.4));
  kit.add(coat, rod(1.95, 0.5, 'y', -1.4, 24.85, 0, 18), rod(0.8, 0.9, 'y', -1.2, 25.4, 0, 12), rod(0.98, 1.3, 'y', -1.2, 26.4, 0, 14), rod(0.86, 1.4, 'y', 2.5, 24.95, 0, 14));
  for (const s of [-1, 1]) {
    const cradle: [number, number][] = [[-0.9, SOLE - 0.4], [0.9, SOLE - 0.4], [2.2, 7.6], [2.2, 8.2], [-2.2, 8.2], [-2.2, 7.6]];
    kit.add(coat, slabUp(cradle.map(([a, y]): [number, number] => [a + s * (L / 2 - INSET), y]), 5.4));
    kit.add(coat, box(1.1, 1.9, 18.5, s * (L / 2 - 1), SOLE - 0.85, 0));
  }
  for (const x of [-15.5, 15.5]) kit.add(coat, box(0.6, 0.7, 17.4, x, SOLE - 0.25, 0));
  underframe(kit, L, SOLE - 0.1, INSET, coat);
  kit.add(coat, box(30, 1.1, 2.6, 0, 4.55, 0));
  handbrake(kit, L / 2 - 1.1, 10.6, 2.6, SOLE, true);
  return kit;
}
