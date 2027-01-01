import { type Point, bar, box, facePolygon, pipe, rod, shade, skin } from '../../../../drawing/build';
import { paint } from '../../../../drawing/ink';
import { type Car, FacePen, Half, M, type SidePen, prism } from '../../../kit';
import { WOOD, brakeWheel, irons, onEnd, rivets, underframe, walk } from './parts';

/**
 * A caboose of steel: 3786, built in 1942 for the trains that these engines
 * pulled, after photographs of it and of one like it. The men in it kept an
 * eye on the train from the cupola on its roof.
 */
const [L, WIDE, SOLE, EAVES] = [68.6, 9.6, 6.55, 19.95];
const INSET = 14.5;
/** Half the length of its walls, beyond which are the platforms, and of the cupola. */
const [ROOM, LOOKOUT] = [29, 5.9];
const FLOOR = 7.4;

const YELLOW = '#dcab43';
const RED = '#a9483a';
const BROWN = '#7b4a40';
const [coat, red, brown] = [paint(YELLOW), paint(RED), paint(BROWN)];

/** The roof as (across, height), from the right-hand eaves to the left-hand ones, and that of the cupola. */
const gable = (half: [number, number][]): [number, number][] => [...half, ...half.slice(0, -1).map(([z, y]): [number, number] => [-z, y]).reverse()];
const ROOF = gable([[10.05, 20.5], [6, 22], [0, 22.65]]);
const TOP = gable([[WIDE + 0.3, 27.95], [4.8, 28.95], [0, 29.25]]);

const plate = (outline: [number, number][], thick: number): [number, number][] => [[outline[0][0], outline[0][1] - thick], ...outline, [-outline[0][0], outline[0][1] - thick]];

/** A window that slides up: its lower half stands a little behind the upper one. */
function sash(pen: SidePen | FacePen, x0: number, x1: number, y0: number, y1: number): void {
  pen.pane(x0, x1, y0, y1, 0.1, shade(YELLOW, 0.62), 0.24);
  pen.fill(x0, x1, y0 + (y1 - y0) * 0.6, y0 + (y1 - y0) * 0.6 + 0.3, '#c9ccc4');
}

function side(pen: SidePen): void {
  pen.fill(0, pen.width, SOLE, EAVES, YELLOW);
  pen.modelling(0.12);
  rivets(pen, shade(YELLOW, 0.62), [0.4, 1.4, 5.3, 13.4, 24.2, 34.6, 41.4, 46.4, 56.6, 57.6], [SOLE, EAVES], [SOLE + 0.5, EAVES - 0.5]);
  sash(pen, 6.9, 9.6, 12.6, 16.8);
  sash(pen, 19.2, 21.8, 12.6, 16.8);
  sash(pen, 48.6, 51.5, 12.6, 17.1);
  pen.text('3786', 30.4, 11.3, 1.7, RED, undefined, 'latin');
}

/** The side of the cupola, on top of that of the car, and one of its ends. */
function cupola(half: Half): void {
  half.wall(L / 2 - LOOKOUT, L / 2 + LOOKOUT, EAVES, 27.8, WIDE, (pen) => {
    pen.fill(0, pen.width, EAVES, 27.8, YELLOW);
    rivets(pen, shade(YELLOW, 0.62), [0.4, 11.4], [EAVES, 27.8], [21.4], 0.7);
    pen.pane(2.2, 9.6, 23.5, 27.2, 0.1, shade(YELLOW, 0.62), 0.28);
    pen.fill(5.75, 6.05, 23.5, 27.2, '#c9ccc4');
  });
  const end = new FacePen(WIDE, EAVES, 29.1, 16);
  end.fill(-WIDE, WIDE, EAVES, 29.1, YELLOW);
  for (const a of [-8.7, 4.1]) end.pane(a, a + 4.6, 23.7, 27.3, 0.1, shade(YELLOW, 0.62), 0.28);
  half.paste(end.canvas, facePolygon([[-WIDE, EAVES], [WIDE, EAVES], [WIDE, 27.8], [4.8, 28.8], [0, 29.1], [-4.8, 28.8], [-WIDE, 27.8]], LOOKOUT));
  half.add(red, ...pipe([[-LOOKOUT, 28.65, 9.1], [LOOKOUT, 28.65, 9.1], [LOOKOUT, 29.85, 0], [LOOKOUT, 28.65, -9.1]], 0.2));
  for (const [x, z, y] of [[LOOKOUT, 9.1, 28.4], [0, 9.1, 28.4], [LOOKOUT, 0, 29.5]]) half.add(red, box(0.2, 0.7, 0.2, x, y, z));
}

/** The wall at the right-hand end, with the door between two windows. */
function endWall(half: Half): void {
  half.add(coat, box(0.3, EAVES - SOLE, WIDE * 2 - 0.1, ROOM - 0.2, (EAVES + SOLE) / 2, 0));
  const end = new FacePen(WIDE, SOLE, EAVES, 16);
  end.fill(-WIDE, WIDE, SOLE, EAVES, YELLOW);
  end.modelling(0.12);
  end.seam(-1.9, 1.9, FLOOR, 19.4, shade(YELLOW, 0.55), 0.24);
  end.pane(-1.1, 1.1, 13.4, 18.2, 0.1, shade(YELLOW, 0.62), 0.24);
  for (const a of [-7.9, 5.1]) sash(end, a, a + 2.8, 12.5, 16.6);
  half.paste(end.canvas, facePolygon([[-WIDE, SOLE], [WIDE, SOLE], [WIDE, EAVES], [-WIDE, EAVES]], ROOM));
}

/** The platform at the right-hand end: its steps on both sides, its rails, and as one looks at it from outside the hand brake on the left and on the right the ladder that bends over the edge of the roof. */
function platform(half: Half): void {
  half.add(M.dark, box(L / 2 - ROOM - 0.1, 0.4, 13, (ROOM + L / 2 - 0.1) / 2, FLOOR - 0.2, 0)).add(coat, box(0.9, 2, 19, L / 2 - 0.45, 6.2, 0));
  const treads: [number, number][] = [[FLOOR - 0.2, 7], [5.6, 7.7], [3.9, 8.4], [2.2, 9.1]];
  for (const s of [-1, 1]) {
    treads.forEach(([y, z], i) => {
      half.add(red, box(4.1, 0.24, 1.5, ROOM + 2.25, y, s * z));
      if (i) half.add(coat, box(4, 1.5, 0.14, ROOM + 2.25, y + 0.85, s * (z - 0.25)));
    });
    const stringer: [number, number][] = [[6.2, FLOOR - 0.05], [6.2, 6], [8, 2], [9.9, 2], [9.9, 3], [8.6, FLOOR - 0.05]];
    for (const x of [ROOM + 0.05, ROOM + 4.25]) half.add(coat, prism(s === 1 ? stringer : stringer.map(([z, y]): [number, number] => [-z, y]).reverse(), x, x + 0.2));
    half.add(red, ...pipe([[ROOM - 0.05, 11.4, s * 2.8], [ROOM + 0.5, 11.4, s * 2.8], [ROOM + 0.5, 11.4, s * 9.3], [ROOM + 0.5, 7.8, s * 9.3], [ROOM - 0.05, 7.8, s * 9.3]], 0.24));
  }
  irons(onEnd(half, red, ROOM), 5, 8.8, [18.5]);
  irons(onEnd(half, red, ROOM), -8.8, -5, [18.5]);

  const x = L / 2 - 0.3;
  const rail = (heights: readonly [number, number][]): Point[] => heights.map(([y, z]) => [x, y, z]);
  half.add(red, ...pipe(rail([[FLOOR, -5.4], [13.7, -5.4], [13.7, -7.1], [13, -7.8], [FLOOR - 0.4, -7.8]]), 0.28), bar([x, FLOOR, -1.7], [x, 13.7, -1.7], 0.24), bar([x, 13.6, -1.7], [x, 13.6, -5.4], 0.24));
  const line: [number, number][] = [[x, FLOOR - 0.3], [x, 13.6], [L / 2 + 0.45, 15.2], [L / 2 + 0.45, 25.1], [L / 2 + 0.1, 26.1], [L / 2 - 0.8, 26.6], [L / 2 - 1.7, 26.1], [L / 2 - 3.6, 22]];
  for (const z of [-2.5, -4.8]) half.add(red, ...pipe(line.map(([a, y]): Point => [a, y, z]), 0.32));
  for (const [a, y] of [[x, 9.5], [x, 11.6], [L / 2 + 0.45, 15.8], [L / 2 + 0.45, 17.9], [L / 2 + 0.45, 20.1]]) half.add(red, bar([a, y, -2.5], [a, y, -4.8], 0.2));

  // the hand brake, whose wheel is turned towards the platform
  const z = 4.7;
  brakeWheel(half, L / 2 - 1.5, 14, z, red, -1);
  half.add(red, box(0.6, 3.2, 1.9, x, 13, z), ...[-1, 1].map((s) => bar([x, 12, z + s * 0.7], [x, FLOOR - 0.2, z + s * 1.6], 0.4)));
  half.add(red, bar([x, FLOOR - 0.2, 7.8], [x, 21.3, 7.3], 0.32), bar([x, 12, z], [x, 12, 7.7], 0.24), bar([x, 9.7, z + 1], [x, 9.7, 7.8], 0.24));
}

/** A rail that hangs in a bow from the corner of a side, for those who jumped on. `s` is -1 at the left-hand end. */
function bow(half: Half, s: -1 | 1): void {
  const line = [[1.5, 12.9], [1.6, 12], [2.3, 9.7], [4.2, 8], [6.6, 7.4]].map(([u, y]): Point => [s * (ROOM - u), y, WIDE + 0.4]);
  half.add(red, ...pipe(line, 0.24));
  for (const [x, y] of [line[0], line[line.length - 1]]) half.add(red, box(0.4, 0.4, 0.6, x, y, WIDE + 0.25));
}

export function caboose(): Car {
  const half = new Half(L);
  half.wall(L / 2 - ROOM, L / 2 + ROOM, SOLE, EAVES, WIDE, side);
  cupola(half);
  endWall(half);
  platform(half);
  bow(half, -1);
  bow(half, 1);
  // half of the roof, as far as the cupola
  const over = ROOM + 5.4;
  half.add(brown, prism(plate(ROOF, 0.6), LOOKOUT - 0.1, over)).add(coat, prism(plate(ROOF, 0.75), over, over + 0.14));
  for (const x of [9.6, 15.6, 21.6, 27.6, 33.4]) half.add(paint(shade(BROWN, 0.85), 'bare'), skin(ROOF.map(([z, y]) => [z * 1.005, y + 0.07]), x - 0.25, x + 0.25));
  // the planks end on two brackets beyond the roof, and beside them are boards at the head of the ladder
  walk(half, LOOKOUT, over + 2, 22.65, [9.6, 15.6, 21.6, 27.6, 33.4]);
  for (const z of [-1.2, 1.2]) half.add(M.black, bar([over + 1.8, 23.05, z], [over, 21.5, z], 0.26));
  half.add(WOOD, box(1.4, 0.17, 3.6, over - 0.6, 22.9, -3.35)).add(coat, box(0.14, 0.9, 3.8, over + 0.1, 22.4, -3.4));

  const kit = half.whole();
  kit.add(brown, prism(plate(TOP, 0.3), -LOOKOUT - 0.35, LOOKOUT + 0.35));
  kit.add(M.dark, box(ROOM * 2 - 0.5, 0.5, WIDE * 2 - 0.4, 0, SOLE + 0.35, 0), rod(0.55, 3.4, 'y', 13, 23, -4.6, 12), rod(0.8, 0.35, 'y', 13, 24.7, -4.6, 12));
  underframe(kit, L, SOLE, INSET);
  // the lamps that end the train, on brackets at the corners
  for (const z of [-WIDE - 0.35, WIDE + 0.35]) kit.add(M.black, box(1, 1.2, 0.9, ROOM + 0.4, 17.6, z)).lamp('tail', 0.42, ROOM + 1.05, 17.6, z);
  return kit;
}
