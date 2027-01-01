import { bar, box, rod } from '../../../../drawing/build';
import { paint } from '../../../../drawing/ink';
import { DARK, IRON, type Point, SIDES, WHITE, type Works, belt, drawn, pierced, turned } from '../../../china/engines';
import { type Car, type FacePen, M } from '../../../kit';

/**
 * What the two engines under the boiler of a Big Boy have in common. It is
 * 4014 as it has been running since 2019, measured with cameras fitted to six
 * photographs of it at once. Places along it are millimetres behind its leading axle.
 */

/** What the smokebox and the firebox are painted with, the sheets that people walk on, polished lids, and rods brown with oil. */
export const GRAPHITE = paint('#8b857d');
export const TREAD = paint('#77726a');
export const LID = paint('#b0aa9d');
export const STEEL = paint('#a99d8a', 'bare');
export const CAP = paint('#cbc6b9'); // the lids of roller bearings

/** White letters with their middles so far apart, on a board whose middle is at 0. */
export function spaced(pen: FacePen, text: string, apart: number, y: number, size: number): void {
  [...text].forEach((letter, i) => pen.text(letter, (i - (text.length - 1) / 2) * apart, y, size, WHITE, apart * 1.1, 'gill'));
}

/** One of the two: where its first driving axle is in its own frame, and how far ahead of that the casing of its cylinders begins and ends. */
export interface Half {
  first: number;
  casing: readonly [rear: number, front: number];
}

/** From one driving axle to the next, and the heights of the pistons and of the valves above them. */
const [STEP, BORE, CHEST] = [11.589, 5.77, 9.3];

export const works = ({ first, casing: [rear, front] }: Half): Works => ({
  wheel: 5.4, // 68 inches across
  axles: [0, 1, 2, 3].map((i) => first - i * STEP),
  main: 2,
  crank: 2.54,
  rod: 21.97,
  bore: BORE,
  cylinder: [first + rear, first + front],
  slide: 7.5,
  link: [first - 11.2, 9.05],
  eccentric: 11.87,
  spindle: [first + 2.4, CHEST],
  reach: { foot: 2.7, back: 1.25, trail: 1.5, union: [3.3, -2.1], out: { wheel: 5.1, coupling: 6.55, main: 7.5, cross: 7.5, eccentric: 8.35, link: 8.55, lever: 8.9 } },
  // ten openings that grow narrower towards the crank
  cuts: [
    ...[30, 330].map((angle) => ({ angle, at: 3.6, long: 0.85, wide: 0.85 })),
    ...[60, 88, 117, 243, 272, 300].map((angle) => ({ angle, at: 3.25, long: 1.95, wide: 1.4 })),
    ...[147, 180, 213].map((angle) => ({ angle, at: 2.85, long: 1.3, wide: 1.15 })),
  ],
  mainCuts: [35, 63, 90, 270, 297, 325].map((angle) => ({ angle, at: 3.35, long: 1.5, wide: 1.2 })),
  weights: [0.9, 3.45],
  hub: 1.3,
  bars: { coupling: { high: 1.3, channel: 0.8, eye: 1 }, main: { high: 1.3, channel: 0.8, eye: 1.1 } },
  joints: { at: [first - STEP - 1.6, first - 2 * STEP - 1.9], size: 0.62 },
  colours: { disc: '#6b665f', tyre: '#968f83', hub: '#7f7a71', rods: '#a99d8a', groove: '#887d6c' },
});

/** A dark lid in a bright ring, with its face at x and `long` thick. */
function lid(kit: Car, r: number, x: number, long: number, y: number, z: number): void {
  kit.add(LID, turned([[r * 0.78, x], [r * 0.93, x], [r, x - 0.25], [r, x - long]], y, z, 22));
  kit.add(IRON, rod(r * 0.8, long, 'x', x - long / 2 - 0.08, y, z, 16));
}

/** The cylinders, each with its valve above it under one casing. */
export function cylinders(kit: Car, { first, casing }: Half): void {
  const [rear, front] = casing.map((ahead) => first + ahead);
  const middle = (rear + front) / 2;
  kit.add(M.dark, box(front - rear - 1, 9.8, 12, middle, 8.1, 0));
  for (const side of SIDES) {
    const [z, up] = [side * 7.45, side * 8.3];
    kit.add(IRON, drawn(belt([7.45, BORE, 2.72], [8.3, CHEST, 1.78]).map(([a, y]): Point => [side * a, y]), rear, front));
    // in front a lid on either of them, and behind the gland of the piston and the guide of the valve's rod
    lid(kit, 2.32, front + 1.5, 1.45, BORE, z);
    kit.add(IRON, rod(1.5, 1.2, 'x', front + 0.5, CHEST, up, 16));
    lid(kit, 1.64, front + 2.05, 0.95, CHEST, up);
    kit.add(IRON, rod(2.3, 0.4, 'x', rear - 0.15, BORE, z, 18), rod(0.95, 1.1, 'x', rear - 0.7, BORE, z, 10));
    kit.add(LID, rod(1.6, 0.9, 'x', rear - 0.4, CHEST, up, 16));
    // the cocks under it
    kit.add(M.steel, bar([rear + 0.4, 2.5, z], [front - 0.4, 2.5, z], 0.26));
    for (const x of [rear + 0.7, middle, front - 0.7]) kit.add(M.dark, box(0.5, 1.2, 0.5, x, 2.6, z));
  }
}

/** The bar over the crosshead, the bracket of the expansion link, and the shaft that lifts the rod in it. */
export function guides(kit: Car, { first }: Half): void {
  const at = (back: number): number => first - back;
  for (const side of SIDES) {
    const [bar1, z] = [side * 7.5, side * 8.9];
    kit.add(STEEL, box(11.2, 1.2, 1.1, at(-0.4), 7.5, bar1), box(2.4, 0.55, 0.7, at(6.2), 7.6, bar1));
    for (let i = 0; i < 6; i++) kit.add(M.steel, box(0.34, 0.34, 0.2, at(-4.6 + i * 1.7), 7.5, side * 8.1));
    kit.add(IRON, box(0.7, 2.3, 0.8, at(7.2), 8.5, bar1), box(0.7, 0.8, 4, at(7.2), 9.4, side * 5.8));
    const arm: Point[] = [[17.5, 10.1], [12.6, 10.2], [11.4, 9.95], [10.8, 9.1], [11.4, 8.75], [17.5, 8.75]];
    const holes: Point[][] = [[[16.7, 9.75], [14.7, 9.75], [14.7, 9.1], [16.7, 9.1]], [[14, 9.75], [12.7, 9.75], [12.4, 9.1], [14, 9.1]]];
    kit.add(IRON, pierced(arm.map(([d, y]) => [at(d), y]), holes.map((hole) => hole.map(([d, y]) => [at(d), y])), 0.22, z));
    kit.add(IRON, box(0.9, 1.35, 4.8, at(17), 9.42, side * 6.5), rod(0.5, 0.5, 'z', at(11.2), 9.05, z, 14));
    // the lubricators on a shelf behind it
    kit.add(IRON, box(5.4, 0.4, 2.8, at(19.6), 10.35, side * 7.2), box(2.5, 1.4, 1.7, at(20.5), 11.2, side * 7.6), box(2.1, 0.24, 1.9, at(20.5), 11.95, side * 7.6));
    kit.add(IRON, rod(0.55, 5, 'z', at(6.2), 11.55, side * 6.6, 14), box(2.4, 2.4, 2.2, at(6), 11.5, side * 5.2));
    kit.add(STEEL, rod(0.75, 0.5, 'z', at(6.2), 11.55, z, 16), bar([at(6.2), 11.55, z], [at(9.5), 11.5, z], 0.7));
    for (const off of [-0.32, 0.32]) kit.add(STEEL, bar([at(9.3), 11.5, z + off], [at(9.1), 9.2, z + off], 0.22));
  }
}

/** The frame with everything between the wheels, as far back as `rear` behind the first axle, and the brakes. */
export function frame(kit: Car, { first, casing }: Half, rear: number): void {
  const [x0, x1] = [first - rear, first + casing[1] - 0.8];
  const [long, middle] = [x1 - x0, (x0 + x1) / 2];
  kit.add(M.dark, box(long, 3, 8.2, middle, 7.1, 0));
  kit.add(DARK, box(long, 4.2, 6.6, middle, 10.7, 0));
  for (let i = 0; i < 4; i++) {
    const x = first - i * STEP;
    for (const side of SIDES) {
      kit.add(M.dark, box(1, 7.8, 0.4, x - STEP / 2, 5.3, side * 5.85), box(0.8, 1, 2.2, x - STEP / 2, 9.4, side * 5));
      // leaf springs over the axles
      kit.add(M.dark, box(6.4, 0.42, 1, x, 11.1, side * 3.95), box(4.4, 0.42, 1, x, 10.66, side * 3.95));
    }
  }
}
