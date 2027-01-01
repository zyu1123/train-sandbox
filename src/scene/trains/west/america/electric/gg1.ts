import * as THREE from 'three';
import type { Livery } from '../../../../../data/trains';
import { box, pipe, rod } from '../../../../drawing/build';
import { paint } from '../../../../drawing/ink';
import { atEnd } from '../../../china/modern';
import { Car, prism, slab, tapered } from '../../../kit';
import { type Paper, type Point, type Spot, papered } from '../../kit/papered';
import { knuckle } from '../knuckle';
import { BOARD, SHEET, board, face, side, top } from './gg1-paint';
import { horn, pantograph } from './gg1-roof';
import { FOOT, MIDDLE, ahead, skin } from './gg1-shape';

/**
 * The GG1: one smooth welded skin over two cabs back to back, with a hood before either of them. Its second half is the first one
 * turned round, and so only one of them is made. Measured on 4935 in the museum at Strasburg. Distances `d` run backwards from the face of the coupler.
 */

const IRON = paint('#434846');
const DARK = paint('#373c3b');
const RAIL = paint('#59605d');

const X = (d: number): number => MIDDLE - d;
const spot = (d: number, a: number, h: number): Spot => [X(d), h, a];
const rail = (thick: number, ...points: Spot[]): THREE.BufferGeometry[] => pipe(points.map(([d, a, h]) => spot(d, a, h)), thick);

/** The skin of one half, with the drawings on it. */
function shell(kit: Car, body: string, number: string): void {
  const { first, broad, low, side: up, high } = SHEET;
  const long = 2 * (MIDDLE - first);
  const papers: Paper[] = [
    { canvas: top(body), at: ([x, , z]) => [x / MIDDLE, 0.5 + z / (2 * broad)], shows: (way) => way.y > 0.72 },
    { canvas: side(body, number), at: ([x, y, z]) => [0.5 + (Math.sign(z) * x) / long, (y - low) / (up - low)], shows: (way) => Math.abs(way.z) > 0.8 * Math.hypot(way.x, way.z) },
    { canvas: face(body, number), at: ([, y, z]) => [0.5 - z / (2 * broad), (y - low) / (high - low)], shows: () => true },
  ];
  const rows = skin().map((line) => {
    const right = line.map(([d, a, h]) => spot(d, a, h));
    return [...right, ...right.slice(0, -1).map(([x, y, z]): Spot => [x, y, -z]).reverse()];
  });
  papered(kit, rows, papers);
  // the floor closes it below
  const plan = rows[0].filter((_, i) => i % 3 === 0).map(([x, , z]): Point => [x, z * 0.985]);
  kit.add(DARK, slab(plan.reverse(), FOOT + 0.05, FOOT + 0.3));
}

/** The lamp in the nose, the door round it with its rungs and rails, and the housings beside the hood. */
function nose(kit: Car, body: string, number: string): void {
  const coat = paint(body);
  const lamp = { d: ahead(0, 20.29)[0], h: 20.29 };
  kit.add(coat, rod(1.33, 0.9, 'x', X(lamp.d + 0.15), lamp.h, 0, 22), new THREE.TorusGeometry(1.22, 0.12, 6, 24).rotateY(Math.PI / 2).translate(X(lamp.d - 0.3), lamp.h, 0));
  kit.add(paint('#59625e', 'bare'), rod(1.15, 0.1, 'x', X(lamp.d - 0.32), lamp.h, 0, 22));
  for (const s of [1, -1]) {
    kit.add(RAIL, ...rail(0.17, ...[20.7, 18, 15, 12].map((h): Spot => [ahead(1.98, h)[0] - 0.32, s * 1.98, h])));
    for (const h of [20.5, 12.2]) kit.add(RAIL, ...rail(0.17, [ahead(1.98, h)[0] - 0.32, s * 1.98, h], [ahead(1.98, h)[0] + 0.1, s * 1.98, h]));
    // the housing begins where the hood goes round to the front, and lies along it from there on
    const wide = (a: number): number => s * a;
    const section: Point[] = [[wide(4.4), 22.24], [wide(6), 22.24], [wide(6.24), 22], [wide(6.24), 21.12], [wide(6), 20.88], [wide(4.4), 20.82]];
    kit.add(coat, prism(s > 0 ? [...section].reverse() : section, X(BOARD.first + BOARD.long), X(BOARD.first)));
    const sheet = new THREE.PlaneGeometry(BOARD.long, BOARD.high - BOARD.low);
    kit.paste(board(body, number, s as 1 | -1), (s > 0 ? sheet : sheet.rotateY(Math.PI)).translate(X(BOARD.first + BOARD.long / 2), (BOARD.high + BOARD.low) / 2, s * 6.28));
    kit.add(paint('#c3c6bf'), rod(0.38, 0.16, 'z', X(7.4), 21.57, s * 6.3, 14));
    kit.add(paint(s > 0 ? '#c3c6bf' : '#a34a40'), rod(0.38, 0.2, 'x', X(BOARD.first), 21.57, s * 5.6, 14));
  }
  // two springs across the door serve as rungs, and below it there is a step
  for (const h of [15.9, 13.1]) kit.add(RAIL, rod(0.17, 3.96, 'z', X(ahead(0, h)[0] - 0.4), h, 0, 8));
  kit.add(RAIL, box(1.3, 0.16, 3.1, X(2.65), 11.15, 0));
  for (const s of [1, -1]) kit.add(RAIL, ...rail(0.14, [ahead(1.98, 12.3)[0] - 0.3, s * 1.9, 12.3], [2.1, s * 1.5, 11.15]));
}

/** The end of the frame that comes out under the nose: a deck with steps on either side, a plate before the wheels, coupler, hoses and rails. */
function pilot(kit: Car): void {
  kit.add(IRON, box(4.4, 0.5, 15.2, X(5.45), 7.55, 0), box(0.3, 1.5, 14, X(3.5), 6.6, 0), box(1.2, 1, 3.6, X(2.95), 7.1, 0));
  for (const s of [1, -1]) {
    const at = (points: readonly Point[]): Point[] => points.map(([d, a]) => [X(d), s * a]);
    // the plate before the wheels
    kit.add(IRON, tapered(at([[3.5, 1.5], [3.95, 3.4], [5.05, 6.02], [5.3, 6.02], [4.2, 3.4], [3.75, 1.5]]), at([[3.42, 1.5], [3.45, 4], [3.5, 6.9], [3.75, 6.9], [3.7, 4], [3.67, 1.5]]), 1.15, 5.95));
    kit.add(IRON, box(0.9, 2.6, 0.35, X(3.3), 6.2, s * 1.65));
    // a shield before the steps, which stands on two legs with the step between them
    kit.add(IRON, tapered(at([[4.15, 7.4], [4.15, 8.85], [4.4, 8.85], [4.4, 7.4]]), at([[3.2, 7.05], [3.2, 8], [3.45, 8], [3.45, 7.05]]), 2.6, 7.7));
    kit.add(IRON, tapered(at([[5.85, 8.72], [5.85, 8.96], [6.45, 8.96], [6.45, 8.72]]), at([[5.1, 7.76], [5.1, 8], [5.7, 8], [5.7, 7.76]]), 2.6, 7.7), tapered(at([[3.5, 8.18], [3.5, 8.38], [5.8, 8.38], [5.8, 8.18]]), at([[3.3, 7.78], [3.3, 7.98], [5.5, 7.98], [5.5, 7.78]]), 5.7, 7.65));
    kit.add(RAIL, box(2.1, 0.2, 1.5, X(5.3), 2.8, s * 8.12));
    // sockets for the cables of a second engine
    for (const a of [3.8, 5.05, 6.3]) kit.add(DARK, rod(0.58, 0.3, 'x', X(3.25), 6.5, s * a, 10));
    kit.add(RAIL, ...rail(0.2, [3.6, s * 7.45, 7.7], [3.6, s * 7.45, 9.2], [3.8, s * 7.45, 9.35], [5.5, s * 7.55, 9.35], [5.7, s * 7.55, 9.2], [5.7, s * 7.55, 7.7]));
    kit.add(RAIL, ...rail(0.16, [2.55, s * 1.7, 7.4], [2.55, s * 6.3, 7.5], [2.6, s * 6.75, 7.2], [2.9, s * 6.75, 5.4]), box(1, 0.14, 0.2, X(3), 7.45, s * 5.8));
  }
  kit.add(IRON, box(0.3, 1, 3.4, X(3.6), 1.5, 0));
  kit.add(RAIL, ...rail(0.16, [2.55, -1.7, 7.4], [1.9, -1.2, 7.05], [1.9, 1.2, 7.05], [2.55, 1.7, 7.4]));
  // the hose for the brake, and the pipe of the signal beside it
  kit.add(DARK, ...rail(0.46, [3.4, -3.1, 5.9], [2.5, -3.05, 5.75], [2, -2.85, 4.6], [1.6, -2.5, 3], [1.1, -2.05, 1.7]), ...rail(0.36, [3.5, 3.7, 3.7], [2.1, 3.7, 3.6], [1.95, 3.7, 1.3], [1.8, 1.4, 1.3]));
  knuckle(kit, X(0), 1, 7.4);
  // the frame above the guiding truck
  kit.add(DARK, box(25, 1.7, 8.4, X(18.5), 7.15, 0));
}

/** Everything that is the same at both ends, on the front one. */
function half(body: string, number: string): Car {
  const kit = new Car();
  shell(kit, body, number);
  nose(kit, body, number);
  pilot(kit);
  horn(kit, X(38.6), 3.1);
  // the roof over the machines is taken off in pieces
  kit.add(paint('#5d544d'), box(X(48.6), 0.7, 11.6, X(48.6) / 2, 27.05, 0), box(0.9, 0.7, 1.6, X(47.3), 27.4, 0));
  for (const d of [55, 62, 69]) kit.add(paint('#48413c'), box(0.16, 0.12, 11.6, X(d), 27.42, 0));
  for (const s of [1, -1]) {
    // ladders under the doors of the cab, and rails beside them
    kit.add(RAIL, ...rail(0.22, [55.95, s * 9.7, 8.4], [55.95, s * 9.7, 3.25], [58.85, s * 9.7, 3.25], [58.85, s * 9.7, 8.4]));
    for (const h of [3.35, 5.1, 6.9]) kit.add(RAIL, box(2.7, 0.18, 0.7, X(57.4), h, s * 9.5));
    for (const d of [55.65, 59.05]) kit.add(RAIL, ...rail(0.15, [d, s * 9.7, 14.6], [d, s * 10.15, 14.6], [d, s * 10.15, 20.2], [d, s * 9.7, 20.2]));
    // the wiper of the windscreen
    const [foot, tip] = [[43.75, 9.2, 23.05], [42.45, 7.2, 21.95]] as Spot[];
    kit.add(DARK, ...rail(0.12, [foot[0] - 0.25, s * foot[1], foot[2]], [tip[0] - 0.2, s * tip[1], tip[2]]));
  }
  return kit;
}

export function gg1({ body, number }: Livery): Car {
  const kit = new Car();
  const one = half(body, `${number ?? ''}`);
  for (const end of [1, -1] as const) {
    kit.include(one, end > 0 ? new THREE.Matrix4() : new THREE.Matrix4().makeRotationY(Math.PI));
    // the one behind is up, as was usual
    pantograph(kit, end * X(24.35), end < 0);
    const [lamp, red] = end > 0 ? (['head', 'tail'] as const) : (['rear-head', 'rear-tail'] as const);
    kit.lens(lamp, atEnd(end, rod(1.06, 0.06, 'x', X(ahead(0, 20.29)[0] - 0.4), 20.29, 0, 24)));
    kit.lens(red, atEnd(end, rod(0.3, 0.06, 'x', X(BOARD.first - 0.13), 21.57, -5.6, 14)));
  }
  return kit;
}
