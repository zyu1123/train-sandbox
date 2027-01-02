import type * as THREE from 'three';
import { bar, box, facePolygon, pipe, rod } from '../../../drawing/build';
import { paint } from '../../../drawing/ink';
import { type Point, SIDES, type Side, type Spot, lathed, turned } from '../../china/engines';
import { atEnd, ribbed, tubes, wallOf } from '../../china/modern';
import { type Car, M, type Way, loft, slab } from '../../kit';
import type { Coat } from './croc-coat';

/**
 * The roof over the cab of the Crocodile, with what stands on it. On the right it is open in the middle, where the
 * transformer comes up through it; on the left it goes on from end to end. Distances are from the middle of the cab,
 * whose two ends are alike when seen from in front.
 */

/** Its highest line, and the radius that it is bent to. */
const [TOP, BOW] = [23.65, 24.71];
export const crownAt = (a: number): number => TOP - BOW + Math.sqrt(BOW ** 2 - a ** 2);

/** The corners of the cab are cut off aslant, between the end of a side and the edge of a front. */
export const CORNER = { side: 16.45, wide: 9.05, front: 19.57, half: 6.15 };
const cutAt = (a: number): number => CORNER.side + ((CORNER.wide - a) * (CORNER.front - CORNER.side)) / (CORNER.wide - CORNER.half);

/** Where the roof is round between the side and the crown, from the seam upwards. */
export const SHOULDER: readonly Point[] = [[9.05, 21.1], [8.99, 21.5], [8.81, 21.86], [8.53, 22.12], [8.2, crownAt(8.2)]];
/** The edge of it over a front, which juts out like the peak of a cap: how far out it is, and how wide there. */
const EAVES: readonly Point[] = [[17.1, 8.2], [17.8, 8.2], [19, 7.05], [19.9, 7], [21, 6.75], [21.6, 6.2], [21.8, 5.4]];
const THICK = 0.25;
/** The opening, from end to end, and how far over to the left it reaches. */
const OPEN = { rear: -4.5, front: 3.6, left: -5.2, foot: 21.05 };

const SHEET = paint('#b0ac9e');
const WOOD = paint('#9d7e64');
const METAL = paint('#bfbbb0', 'bare');
const GLAZE = paint('#6b5148');
const GREEN = paint('#5d6c5e');
const LIVE = paint('#cb7146');
const TANK = paint('#959b8e');
const WARNING = paint('#dcae35');

/** A line across the crown, `down` below its surface. */
const across = (e: number, from: number, to: number, down = 0, steps = 12): Spot[] =>
  Array.from({ length: steps + 1 }, (_, i) => {
    const a = from + ((to - from) * i) / steps;
    return [e, crownAt(a) - down, a];
  });

function shoulder(side: Side, from: (a: number) => number, to: (a: number) => number): THREE.BufferGeometry {
  const row = (e: (a: number) => number): Spot[] => {
    const line = SHOULDER.map(([a, y]): Spot => [e(a), y, side * a]);
    return side > 0 ? line : line.reverse();
  };
  return loft([row(from), row(to)]);
}

/** The sheets of the roof: grey above, and painted like the cab at its sides, along its edges and from below. */
function sheets(kit: Car, { skin }: Coat): void {
  const { rear, front, left, foot } = OPEN;
  const [ahead, behind] = [cutAt, (a: number): number => -cutAt(a)];
  const edge: Point[] = [...EAVES, ...across(21.8, 5.4, -5.4).slice(1, -1).map(([e, , a]): Point => [e, a]), ...EAVES.map(([e, a]): Point => [e, -a]).reverse()];
  const hem = (down: number): Spot[] => edge.map(([e, a]) => [e, crownAt(a) - down, a]);
  for (const [end, from] of [[1, front], [-1, -rear]] as const) {
    kit.add(SHEET, atEnd(end, loft([across(from, 8.2, -8.2), ...EAVES.map(([e, half]) => across(e, half, -half))])));
    kit.add(skin, atEnd(end, loft(EAVES.map(([e, half]) => across(e, -half, half, THICK)))), atEnd(end, loft([hem(0), hem(THICK)])));
  }
  kit.add(SHEET, loft([across(rear, left, -8.2, 0, 3), across(front, left, -8.2, 0, 3)]));
  kit.add(skin, shoulder(-1, behind, ahead), shoulder(1, behind, () => rear), shoulder(1, () => front, ahead));

  // the strip that covers the seam
  for (const side of SIDES) kit.add(skin, box(2 * CORNER.side, 0.2, 0.16, 0, 21.16, side * 9.07));

  // where it is cut open
  const section: Point[] = [[left, foot], [9.05, foot], ...SHOULDER, ...across(0, 8.2, left).slice(1).map(([, y, a]): Point => [a, y])];
  kit.add(skin, facePolygon(section, -front).rotateY(Math.PI), facePolygon(section.map(([a, y]): Point => [-a, y]).reverse(), rear));
  kit.add(skin, wallOf([[rear, foot], [front, foot], [front, crownAt(left)], [rear, crownAt(left)]], left, 1));
}

/** The transformer in the opening: its lid, and the bushings through which the current comes in. */
function transformer(kit: Car): void {
  const { rear, front, left } = OPEN;
  kit.add(M.dark, box(front - rear, 0.2, 9 - left, (front + rear) / 2, 21.06, (9 + left) / 2));
  kit.add(M.black, ...Array.from({ length: 6 }, (_, i) => box(0.24, 0.5, 1.5, 0.55 + i * 0.5, 21.4, 8.05)));
  kit.add(TANK, box(7.2, 1.5, 9.3, -0.4, 21.9, -0.2), box(7.5, 0.18, 9.6, -0.4, 22.55, -0.2), box(2.7, 0.7, 1.7, -2.1, 22.95, -3.2), box(2.7, 0.7, 1.7, 1.4, 22.95, -3.2));
  kit.add(GREEN, ...ribbed(-1.05, 21.1, 23.4, 7.4, 1.25, 3), ...ribbed(0.75, 22.6, 23.5, 3.6, 0.95, 2));
  kit.add(LIVE, rod(0.42, 0.7, 'y', -1.05, 23.7, 7.4, 10), rod(0.36, 0.9, 'y', 0.75, 23.85, 3.6, 10), bar([0.75, 24.1, 3.6], [1.8, 22.9, 3], 0.26), bar([-1.05, 23.85, 7.4], [-1.5, 23.8, 3.4], 0.2));
  kit.add(TANK, rod(0.85, 1.4, 'x', -1.5, 23.45, 2.6, 14)).add(LIVE, rod(0.5, 1.9, 'x', -1.5, 23.45, 2.6, 10));
  kit.add(M.insulator, ...ribbed(2.7, 22.6, 23.15, 5.6, 0.5, 2), ...tubes([[-1.95, 21.1, 6.4], [-1.95, 22.3, 6.4], [-2.2, 22.8, 6.4], [-2.8, 22.95, 6.4], [-3.35, 22.6, 6.4], [-3.45, 21.1, 6.4]], 0.42));
  kit.add(LIVE, rod(0.42, 0.5, 'y', 2.7, 23.3, 5.6, 10)).add(TANK, box(1.1, 1.6, 1.1, 2.7, 21.9, 5.6));
}

/** Planks to walk on, along the right of the roof as far as it is closed and all along its left, and a row of ventilators at either end of the opening. */
function walkways(kit: Car): void {
  const plank = (from: number, to: number, side: Side): void => {
    for (const a of [6.66, 7.56]) kit.add(WOOD, box(to - from, 0.2, 0.84, (from + to) / 2, 23.05, side * a));
    const feet = Math.round((to - from) / 5.5) + 1;
    for (let i = 0; i < feet; i++) kit.add(M.dark, box(0.3, 0.7, 1.6, from + 0.7 + ((to - from - 1.4) * i) / (feet - 1), 22.62, side * 7.1));
  };
  plank(5.15, 17.1, 1);
  plank(-17.1, -5.15, 1);
  plank(-17.1, 17.1, -1);
  for (const end of SIDES) {
    for (const a of [-4.5, -1.5, 1.5, 4.5]) kit.add(SHEET, lathed([[0.6, crownAt(a) - 0.2], [0.6, crownAt(a) + 0.3], [1.2, crownAt(a) + 0.32], [1.05, crownAt(a) + 0.58], [0, crownAt(a) + 0.72]], end * 6.4, a, 14));
    // the whistle, on the right of whoever looks out ahead there
    kit.add(M.brass, atEnd(end, lathed([[0.16, 22.6], [0.16, 23.3], [0.36, 23.4], [0.36, 23.85], [0.24, 24.1], [0, 24.2]], 18.3, 6, 10)));
  }
  // the line that joins the two pantographs
  kit.add(LIVE, rod(0.15, 25.6, 'x', 0, 24, -5.5, 6)).add(GLAZE, ...[-9, -3, 3, 9].flatMap((e) => ribbed(e, crownAt(5.5) - 0.1, 23.95, -5.5, 0.32, 2)));
}

/** A tray of wire netting under the insulators at each corner of the roof. */
function trays(kit: Car): void {
  const level = (a: number): number => 23.2 - (a - 3.6) * 0.14;
  const edge: Point[] = [[20.3, 3.6], [23.3, 3.9], [23.5, 5.6], [22.7, 7.1], [20.3, 7.2]];
  for (const end of SIDES) {
    for (const side of SIDES) {
      const spot = ([e, a]: Point): Spot => [end * e, level(a), side * a];
      const wires = (thick: number, ...lines: [Point, Point][]): THREE.BufferGeometry[] => lines.map(([from, to]) => bar(spot(from), spot(to), thick));
      kit.add(M.black, ...wires(0.2, ...edge.map((from, i): [Point, Point] => [from, edge[(i + 1) % edge.length]])));
      kit.add(M.black, ...wires(0.09, [[20.9, 3.7], [20.9, 7.1]], [[21.5, 3.7], [21.5, 7.1]], [[22.1, 3.8], [22.1, 7.1]], [[22.7, 3.8], [22.7, 7]], [[20.4, 4.4], [23.3, 4.5]], [[20.4, 5.2], [23.4, 5.2]], [[20.4, 6], [23.2, 6]], [[20.4, 6.6], [22.9, 6.6]]));
      // the bracket that carries the outer foot of a pantograph
      const plate: Point[] = [[20.6, 4.7], [22.95, 4.7], [22.95, 6.1], [20.6, 6.1]];
      const seen = plate.map(([e, a]): Point => [end * e, side * a]);
      kit.add(M.dark, slab(end * side > 0 ? seen.reverse() : seen, 22.72, 22.94));
    }
  }
}

/** An insulator that lies lengthwise, held in its middle by a foot. */
function lying(kit: Car, e: number, a: number, foot: number): void {
  const y = 24.7;
  for (const way of SIDES) {
    const ribs = [0.4, 0.88, 1.36].flatMap((d): [number, number][] => [[0.36, e + way * d], [0.62, e + way * (d + 0.24)]]);
    kit.add(GLAZE, turned(way > 0 ? [...ribs, [0.3, e + 1.9] as [number, number]].reverse() : [...ribs, [0.3, e - 1.9] as [number, number]], y, a, 9));
  }
  kit.add(METAL, rod(0.24, 4.4, 'x', e, y, a, 6), rod(0.5, 0.7, 'x', e, y, a, 8), lathed([[0.72, foot - 0.1], [0.42, foot + 0.3], [0.34, y - 0.3]], e, a, 8));
}

/** How far the lower arms of a pantograph lean when it is down, in radians. */
const LEAN = 0.02;

/** One of the two pantographs, whose arms make a diamond when it is up. */
function pantograph(kit: Car, middle: number, way: Way): void {
  const at = (d: number, y: number, a: number): Spot => [middle + d, y, a];
  const [knee, joint, head, top] = [12.4, 29.3, 34, 35.6];
  const SHAFT = 25.25;
  for (const a of [-5.4, 5.4]) {
    kit.add(METAL, rod(0.26, 6.6, 'x', ...at(0, 24.7, a), 8));
    for (const way of SIDES) {
      const [e] = at(way * 4.85, 0, 0);
      lying(kit, e, a, Math.abs(e) > 20 ? 22.9 : crownAt(a));
    }
  }
  for (const way of SIDES) kit.add(METAL, box(0.46, 0.44, 11.2, ...at(way * 2.9, 24.4, 0)), rod(0.34, 11.2, 'z', ...at(way * 1.85, SHAFT, 0), 10));
  kit.add(METAL, rod(0.46, 7, 'x', ...at(0, 24.98, 0), 10)).add(M.steel, ...[-1.6, 1.6].map((a) => rod(0.3, 6.6, 'x', ...at(0, 24.85, a), 8)));

  // either half of the diamond folds by itself, until its lower arm lies nearly level
  for (const e of SIDES) {
    const on = (d: number, y: number): [number, number] => [middle + e * d, y];
    const spot = (d: number, y: number, a: number): Spot => at(e * d, y, a);
    const own = { shaft: on(1.85, SHAFT), knee: on(knee, joint), tip: on(0.3, head) };
    const lower = Math.hypot(knee - 1.85, joint - SHAFT);
    const [flat, upper] = [1.85 + lower * Math.cos(LEAN), Math.hypot(knee - 0.3, head - joint)];
    const down = on(0.3, SHAFT + lower * Math.sin(LEAN) + Math.sqrt(upper ** 2 - (flat - 0.3) ** 2));
    kit.arm(way, { ...own, down }, METAL, {
      lower: (one) => {
        // each of the lower arms is a pair of tubes
        for (const side of SIDES) for (const lift of [-0.24, 0.24]) one.add(METAL, bar(spot(1.85, SHAFT + lift, side * 3.8), spot(knee, joint + lift * 0.5, side * 3.8), 0.2));
        one.add(METAL, rod(0.17, 8.1, 'z', ...spot(knee, joint, 0), 8));
        // the outer end of either one says that it is alive
        if (e === Math.sign(middle)) one.add(WARNING, box(0.08, 0.74, 2.3, ...spot(knee + 0.2, joint, 0)));
      },
      upper: (one) => {
        // with a brace from corner to corner
        const high = head - (head - joint) * 0.14;
        for (const side of SIDES) one.add(METAL, bar(spot(knee, joint + 0.26, side * 3.8), spot(0.3, head, side * 3.1), 0.24), bar(spot(knee - 0.7, joint + 0.35, side * 3.7), spot(2, high, -side * 3.2), 0.11));
      },
      head: (one) => {
        if (e > 0) one.add(METAL, rod(0.16, 8.3, 'z', ...at(0, head, 0), 8));
        const bow: Point[] = [[4.1, head], [4.02, head + (top - head) * 0.5], [3.66, head + (top - head) * 0.86], [3, top]];
        for (const side of SIDES) one.add(METAL, bar(at(0, head, side * 4.1), spot(0.85, head, side * 4.1), 0.16), ...pipe(bow.map(([a, y]) => spot(0.85, y, side * a)), 0.18));
        one.add(METAL, box(0.44, 0.26, 6.1, ...spot(0.85, top, 0)));
      },
    }, false, e < 0);
  }
}

export function roof(kit: Car, coat: Coat): void {
  sheets(kit, coat);
  transformer(kit);
  walkways(kit);
  trays(kit);
  pantograph(kit, 17.4, 'back');
  pantograph(kit, -17.4, 'ahead');
}
