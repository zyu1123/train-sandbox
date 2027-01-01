import { bar, box, rod, shade } from '../../../../drawing/build';
import { paint } from '../../../../drawing/ink';
import { papered } from '../../../china/engines';
import { type Car, Half, SidePen, handbrake, heaped, prism, slabUp, twin } from '../../../kit';
import { WHITE, irons, onEnd, onSide, rising, rivets, stencils, step, underframe } from './parts';

/**
 * A hopper wagon for 70 tons of coal, which lets it out through four doors
 * between its trucks: 20103, after the photograph that was taken of it when it
 * was new, in 1927.
 */
const [L, WIDE, SOLE, TOP] = [71.5, 9.3, 5, 20.3];
const INSET = 8.3;
/** Where its posts are, from the middle: beyond the last of them the sides are cut away below, as the floor slopes up to the ends there. */
const POSTS = [0, 10.7, 19.1, 27.5];
const EDGE = L / 2 - 0.15;
const RUNGS = rising(8.8, 2.75, 5);

const BLACK = '#4d4943';

function side(pen: SidePen): void {
  const u = (x: number): number => x + EDGE;
  pen.fill(0, pen.width, SOLE, TOP, BLACK);
  pen.modelling(0.14);
  const dot = shade(BLACK, 0.55);
  rivets(pen, dot, POSTS.flatMap((x) => [u(x + 0.62), u(-x + 0.62)]), [SOLE, TOP - 0.4], [SOLE + 0.45], 0.7);
  for (let x = 27.8; x < EDGE; x += 0.7) for (const s of [-1, 1]) pen.fill(u(s * x) - 0.07, u(s * x) + 0.07, 10.55 + (x - 27.5) * 0.49, 10.69 + (x - 27.5) * 0.49, dot);
  pen.text('20103', u(23.4), 9.4, 1.6, WHITE, undefined, 'slab');
  stencils(pen, ['2439 CU FT', 'CAPY 140000', 'LD LMT 157900', 'LT WT 52100'], u(23.4), 14.9, 0.86, WHITE, 1.45);
  stencils(pen, ['WROUGHT STEEL', 'WHEELS', 'BUILT 3-27'], u(-23.2), 9.9, 0.55);
}

/** What is on a side from post to post, and the corners with their irons. */
function framing(half: Half): void {
  const [coat, thin] = [paint(BLACK), paint(shade(BLACK, 0.85))];
  const middle = L / 2;
  for (const u of POSTS.flatMap((x) => (x ? [middle - x, middle + x] : [middle]))) half.plate(coat, u - 0.32, u + 0.32, SOLE - 0.02, TOP - 0.3, WIDE - 0.1, WIDE + 0.4);
  half.plate(coat, 0, L, TOP - 0.42, TOP + 0.02, WIDE - 0.2, WIDE + 0.58);
  half.plate(coat, middle - 18.8, middle + 18.8, 10.45, 10.8, WIDE - 0.1, WIDE + 0.26);
  for (const u of [0.3, L - 0.3]) half.plate(coat, u - 0.3, u + 0.3, SOLE - 0.3, TOP - 0.3, WIDE - 0.3, WIDE + 0.32);
  for (const [u0, u1] of [[0, INSET], [L - INSET, L]]) half.plate(coat, u0 + 0.1, u1 - 0.1, SOLE - 0.1, 7.6, WIDE - 0.5, WIDE - 0.08);
  half.plate(thin, L - 3.7, L - 3.45, 7.4, 12.9, WIDE - 0.12, WIDE + 0.2);
  irons(onSide(half, thin, WIDE), L - 3.6, L - 0.2, RUNGS, 0.4);
  irons(onSide(half, thin, WIDE), 0.3, INSET, [9.2], 0.1);
  irons(onEnd(half, thin, L / 2 - 0.3), WIDE - 3.4, WIDE, RUNGS, 0.7);
  half.plate(thin, L - 0.4, L + 0.3, 7.4, 14.6, WIDE - 3.5, WIDE - 3.3);
  for (const u of [0.7, L - 3.5]) step(half, u, u + 2.7, SOLE, 2.8, WIDE - 0.4);
}

export function hopper(): Car {
  const [coat, dark] = [paint(BLACK), paint(shade(BLACK, 0.8))];
  const half = new Half(L);
  framing(half);
  const kit = half.whole();
  const pen = new SidePen(EDGE * 2, SOLE, TOP, false, 16);
  side(pen);
  const sheet = twin([[27.5, SOLE], [27.5, 10], [EDGE, 14], [EDGE, TOP - 0.1]].map(([x, y]) => [y, x] as const)).map(([y, x]): [number, number] => [x, y]);
  for (const s of [-1, 1]) papered(kit, pen.canvas, sheet, [-EDGE, EDGE, SOLE, TOP], s * WIDE);

  // the floor slopes down from either end to the doors, which are at the feet of two ridges and of the ends
  const down: [number, number][] = [[35, 15], [14.1, 1.6], [11.9, 1.6], [8.1, 3.9], [4.3, 1.6], [2.1, 1.6], [0, 3.9]];
  kit.add(dark, slabUp([...down, ...down.slice(0, -1).map(([x, y]): [number, number] => [-x, y]).reverse()], WIDE - 0.6));
  for (const x of [-13, -3.2, 3.2, 13]) kit.add(coat, box(2.4, 0.4, 17.6, x, 1.55, 0));
  for (const s of [-1, 1]) {
    const x = s * (L / 2 - 0.45);
    // an end that is higher in the middle, as the coal is, on two posts and two struts
    const ends = [[9.2, 13.3], [9.2, TOP - 0.1], [1.4, 22.8], [-1.4, 22.8], [-9.2, TOP - 0.1], [-9.2, 13.3]] as const;
    kit.add(coat, prism(ends, x - 0.12, x + 0.12), box(0.9, 2.7, 18.8, s * (L / 2 - 0.4), 6.3, 0));
    for (const z of [-1.5, 1.5]) kit.add(coat, box(0.7, 16.2, 0.9, s * (L / 2 - 0.1), 14.6, z));
    for (const z of [-4.6, 4.6]) kit.add(coat, bar([s * (L / 2 - 0.7), 7.4, z], [s * 31, 12.4, z], 0.5), box(0.4, 4.6, 0.6, s * (L / 2 - INSET), 8.2, z));
  }
  kit.add(paint('#4a4742'), heaped(-L / 2 + 0.7, L / 2 - 0.7, WIDE - 0.1, TOP - 1.2, 2.5, 4));
  underframe(kit, L, SOLE + 1.2, INSET, dark);
  // the hand brake over the board to stand on, and the cylinder of the brake under the slope of the floor
  const [x, z] = [L / 2 + 0.35, 2.9];
  kit.add(dark, box(2.2, 0.24, 7.9, L / 2 + 0.75, 17.3, z));
  for (const a of [z - 2.9, z + 2.9]) kit.add(dark, bar([L / 2 - 0.4, 15.4, a], [L / 2 + 1.5, 17.25, a], 0.24));
  handbrake(kit, x, 24, z, 5.4, true);
  kit.add(dark, box(1.4, 0.5, 17.4, 30, 6.9, 0), rod(0.95, 2.4, 'x', 30, 7.95, 5.6, 14), rod(0.55, 2.4, 'x', 32.2, 7.8, 5.6, 10));
  return kit;
}
