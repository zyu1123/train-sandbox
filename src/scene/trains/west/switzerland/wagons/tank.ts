import { bar, box, pipe, rod, shade } from '../../../../drawing/build';
import { paint } from '../../../../drawing/ink';
import { SIDES, type Spot, lathed, turned } from '../../../china/engines';
import { Car, M, type SidePen, flanked } from '../../../kit';
import { FLOOR, IRON, type Under, WHITE, crank, railing, steps, underframe } from './frame';

/** A short wagon with a tank for hydrochloric acid, of 1937. After a photograph from the side of number 533049, whose axles are 3.75 m apart. */

const SHORT: Under = { long: 46, axles: [-10.94, 12.5] };
/** The tank: its ends, its axis and its radius. */
const TANK = { rear: -14.9, front: 18.5, y: 14.45, r: 4.8 };
const GREY = '#a3a59d';
const BOARD = '#45423f';

/** One of the two boards on either side, with the number of the wagon or with nothing but its frame. */
const board = (numbered: boolean) => (pen: SidePen): void => {
  const [w, top] = [pen.width, pen.high];
  pen.fill(0, w, pen.low, top, BOARD);
  pen.stripe(0, w, top - 0.22, top, WHITE);
  if (!numbered) {
    pen.text('T', w - 1.3, pen.low + 1.2, 1, WHITE, undefined, 'narrow');
    return pen.line([[w - 1.9, pen.low + 1.8], [w - 1.7, pen.low + 0.9], [w - 1.3, pen.low + 0.5], [w - 0.9, pen.low + 0.9], [w - 0.7, pen.low + 1.8], [w - 1.9, pen.low + 1.8]], 0.1, WHITE);
  }
  pen.text('533049', w - 3.1, 11.4, 1.4, WHITE, 4.6, 'narrow');
  pen.text('P', w - 2.8, 9.7, 1.3, WHITE, undefined, 'narrow');
  for (const [i, line] of ['12 600 kg', '12 000 kg', '10 870 kg', '10 040 l'].entries()) pen.text(line, 2.4, 14.3 - i * 0.62, 0.5, WHITE, undefined, 'narrow');
  pen.line([[0.2, 10.8], [w - 4.2, 10.8], [w - 4.2, pen.low + 0.2]], 0.08, WHITE);
  pen.line([[2.4, 10.8], [2.4, pen.low + 0.2]], 0.08, WHITE);
};

export function tankWagon(): Car {
  const kit = new Car();
  const grey = paint(GREY);
  underframe(kit, SHORT);
  const { rear, front, y, r } = TANK;
  const bulge: [number, number][] = [[0, 0], [0.55, 0.05], [0.83, 0.5], [0.96, 1.15], [1, 1.95]].map(([part, back]) => [part * r, back]);
  kit.add(grey, turned([...bulge.map(([a, back]): [number, number] => [a, front - back]), ...bulge.map(([a, back]): [number, number] => [a, rear + back]).reverse()], y, 0, 26));
  // the flanges where its two halves are bolted together, and what it lies on
  kit.add(paint(shade(GREY, 0.7)), rod(r + 0.22, 0.7, 'x', 1.4, y, 0, 26));
  for (const x of [-9.4, 13]) kit.add(IRON, box(1.3, 3.2, 8.2, x, FLOOR + 1.6, 0), box(1.6, 0.4, 9.4, x, FLOOR + 0.15, 0));
  for (const z of SIDES) kit.add(IRON, box(26, 0.7, 0.6, 1.8, FLOOR + 0.3, z * 3.6));

  // the dome with its valves, a stage on either side of it, and a frame over it that a hose can be hung on
  kit.add(grey, lathed([[2.25, 18], [2.25, 19.9], [1.95, 20.25], [0, 20.4]], -1.1, 0, 18));
  for (const [x, high] of [[-2.1, 21.6], [-0.2, 22.3]]) kit.add(M.dark, rod(0.34, high - 20.2, 'y', x, (high + 20.2) / 2, 0, 8), ...[0.45, 1].map((part) => rod(0.68, 0.22, 'y', x, 20.2 + (high - 20.2) * part, 0, 10)));
  for (const z of SIDES) {
    kit.add(IRON, box(7.3, 0.2, 2, -1.75, 17.8, z * 5.1), box(7.3, 1.2, 0.16, -1.75, 17.3, z * 6.12));
    for (const x of [-4.6, 1.1]) kit.add(IRON, bar([x, 16.8, z * 6], [x, 23.3, z * 6], 0.36), bar([x, 17.5, z * 6], [x, 15.6, z * 4.4], 0.3));
    kit.add(IRON, box(7.2, 0.34, 0.4, -1.75, 23.4, z * 6), box(6, 0.24, 0.24, -1.75, 22, z * 6));
    // the ladder up to it, bent over at its top
    for (const x of [2.3, 4.5]) kit.add(IRON, ...pipe([[x, 3, z * 7.7], [x, 16.6, z * 7.1], [x, 19, z * 4.2], [x, 18.9, z * 2.6]], 0.24));
    kit.add(IRON, ...[3.2, 5.2, 7.2, 9.2, 11.2, 13.2, 15.2].map((h) => bar([2.3, h, z * (7.7 - (h - 3) * 0.044)], [4.5, h, z * (7.7 - (h - 3) * 0.044)], 0.2)), bar([2.4, 6.6, z * 7.5], [2.4, 6.6, z * 8.1], 0.3));
  }
  kit.add(IRON, ...[-4.6, 1.1].map((x) => box(0.3, 0.3, 12, x, 23.4, 0)));
  for (const [x0, x1, numbered] of [[-13.1, -4.3, true], [7.9, 16.6, false]] as const) {
    flanked(kit, x0, x1, 7.3, 15.1, 8, board(numbered));
    for (const z of SIDES) kit.add(paint(BOARD), box(x1 - x0, 7.8, 0.16, (x0 + x1) / 2, 11.2, z * 7.88), ...[x0 + 0.8, x1 - 0.8].map((x) => bar([x, 13.4, z * 7.8], [x, 13.6, z * 4.6], 0.26)));
  }

  kit.add(paint('#8a7a66', 'planks'), box(5.2, 0.26, 13, -16.3, FLOOR + 0.1, 0));
  railing(kit, -18.7, 6.6, 13.2, [-2.4, 2.4]);
  for (const z of SIDES) kit.add(IRON, ...pipe([[-18.7, 12.4, z * 6.6] as Spot, [-15.2, 12.4, z * 6.6] as Spot, [-14.8, 11.9, z * 6.6] as Spot, [-14.8, FLOOR, z * 6.6] as Spot], 0.26));
  crank(kit, -17.7, -1.2, 13.6);
  steps(kit, -18.9, -15.6, [4.4, 2.6], 8.2);
  return kit;
}
