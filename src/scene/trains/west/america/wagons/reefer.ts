import { type Point, bar, box, shade } from '../../../../drawing/build';
import { paint } from '../../../../drawing/ink';
import { type Car, type Half, M, type SidePen, mirroredAt } from '../../../kit';
import { LENGTH, house } from './house';
import { onSide, rising, rivets, stencils, step } from './parts';

/** A refrigerator car that was cooled with ice, let in through four hatches in its roof: 11454, built in 1957, after a photograph of it. */
const [WIDE, SOLE, EAVES] = [9.05, 5.4, 24.3];
const DOOR = [33.3, 46.7] as const;

const ORANGE = '#d39a40';
const BROWN = '#6a4b40';
const BLACK = '#3a3631';

function side(pen: SidePen): void {
  pen.fill(0, LENGTH, SOLE, EAVES, ORANGE);
  pen.modelling(0.12);
  const [joint, seams] = [shade(ORANGE, 0.72), mirroredAt(LENGTH, [7.4, 14.5, 21.6, 28.8])];
  for (const y of [6.9, 23.2]) pen.line([[0, y], [LENGTH, y]], 0.12, joint);
  for (const u of seams) pen.line([[u, 6.9], [u, 23.2]], 0.12, joint);
  rivets(pen, shade(ORANGE, 0.6), seams.flatMap((u) => [u - 0.35, u + 1.2]), [6.9, 23.2], [6.6, 23.5]);
  pen.fill(DOOR[0] - 0.4, DOOR[1] + 0.4, 6.4, 23.7, shade(ORANGE, 0.5));
  pen.text('11454', 11, 13, 1.9, BLACK, undefined, 'latin');
  stencils(pen, ['CAPY 81000', 'LD LMT 81600', 'LT WT 60400'], 11, 10.9, 0.72, BLACK);
  pen.text('REFRIGERATOR', 61.9, 17, 2, BLACK, 13.6, 'latin');
  stencils(pen, ['EX W 10-4 H 3-7', 'EW 9-6 H 12-10', 'IL 33-2', 'IW 8-3', 'IH 7-4', 'CU FT 2022'], 55, 13.3, 0.66, BLACK);
  stencils(pen, ['BLT 5-57'], 62, 8.4, 0.66, BLACK);
  // the board for the notes of the inspectors
  pen.fill(67.2, 71.6, 7.7, 10, BLACK);
  pen.quiet(67.2, 71.6, 7.7, 10);
}

/** The door between two rails, thick as the wall that it is pushed into, with the rods and the lever that lock it, a step below it, and the hatches for the ice. */
function fittings(half: Half): void {
  const [coat, dark] = [paint(ORANGE), paint(shade(ORANGE, 0.72))];
  const [d0, d1] = DOOR;
  half.plate(coat, d0, d1, 6.9, 23.3, WIDE - 0.1, WIDE + 0.24);
  half.wall(d0, d1, 6.9, 23.3, WIDE + 0.26, (pen) => {
    pen.fill(0, pen.width, 6.9, 23.3, ORANGE);
    pen.seam(0.15, pen.width - 0.15, 7.1, 23.1, shade(ORANGE, 0.6), 0.18);
    for (const y of [11, 19.2]) pen.line([[0.3, y], [pen.width - 0.3, y]], 0.12, shade(ORANGE, 0.72));
    pen.line([[8.2, 6.9], [8.2, 23.3]], 0.16, shade(ORANGE, 0.55));
    for (const y of [10.5, 15.4, 20.6]) pen.fill(pen.width - 0.8, pen.width - 0.15, y - 0.8, y + 0.8, shade(ORANGE, 0.6));
  });
  const on = onSide(half, dark, WIDE);
  on(23.1, 47.4, 23.55, 23.95, -0.1, 0.5);
  on(22.3, 47, 6, 6.45, -0.1, 0.5);
  for (const u of [d0 + 0.5, d0 + 6.4, d0 + 9.5]) on(u - 0.12, u + 0.12, 6.4, 23.6, 0.2, 0.45);
  // the lever that locks the door, and its links to the rods
  const link = (u: number, y: number, z: number): Point => [half.x(u), y, WIDE + z];
  const hub = link(36.2, 9.6, 0.85);
  half.add(dark, bar(link(36.2, 6.4, 0.95), link(36.2, 11.6, 0.95), 0.3), bar(link(36.2, 9.6, 0.1), link(36.2, 9.6, 1.05), 0.6));
  for (const u of [d0 + 0.5, d0 + 6.4]) half.add(dark, bar(hub, link(u, 10.6, 0.4), 0.3));
  half.add(dark, bar(link(d0 + 6.4, 9.6, 0.5), link(d0 + 9.5, 10.6, 0.4), 0.3));
  step(half, 41, 46, SOLE + 0.1, 2.6, WIDE - 0.3);
  half.add(M.steel, bar(link(41.1, 4, -0.15), link(45.95, 4, -0.15), 0.22));
  for (const u of [5, LENGTH - 5]) half.add(paint(BROWN), box(4.4, 0.7, 3.8, half.x(u), 25.2, 4.8)).add(paint(shade(BROWN, 0.8)), box(4.7, 0.2, 0.3, half.x(u), 25.6, 3.9), box(4.7, 0.2, 0.3, half.x(u), 25.6, 5.7));
}

export function reefer(): Car {
  const brown = paint(BROWN);
  return house(
    { wide: WIDE, sole: SOLE, eaves: EAVES, ridge: 25.35, sides: paint(ORANGE), ends: brown, roof: paint(shade(BROWN, 1.1)), ribs: rising(6.8, 1.75, 10), rungs: rising(6.6, 2.56, 7), bay: 6.35 },
    side,
    fittings,
  );
}
