import type * as THREE from 'three';
import { bar, box, rod } from '../../drawing/build';
import { type Paint, paint } from '../../drawing/ink';
import { Car, FacePen, M, laidOn, loft, mirrored, oval, slab } from '../kit';
import { CAST, CASTING, DARK, HOLLOW, HOOD, HOSE, IRON, PALE, RED, SLATES } from './hxd1d-paint';
import { L, POCKET, backAt, facing, type Line, outAt, read, sided, skin } from './hxd1d-shape';
import { type Place, atEnd, papered, pipe } from './modern';
import type { Spot } from './shaoshan';

/** What the front of the HXD1D carries: lamps, wipers, sockets, hoses, and the plough. */
const CROWN = paint(RED);
const LAMPS = { 1: ['head', 'tail'], '-1': ['rear-head', 'rear-tail'] } as const;

export function front(kit: Car, end: 1 | -1): void {
  const at = facing(end);
  const [head, tail] = LAMPS[end];
  const lamp = (name: typeof head | typeof tail, x: number, y: number, r: number, tall = r): void => {
    kit.lens(name, laidOn((a, h) => skin(at, a, h, 0.09), oval(x, y, r, tall, 16), 0.6));
  };
  for (const s of [-1, 1]) {
    lamp(tail, s * 5.76, 13.4, 0.5);
    lamp(head, s * 5.15, 12.03, 0.8);
    // two behind the window in the crown, which leans far back
    lamp(head, s * 0.66, 23.45, 0.5, 0.3);
    wiper(kit, at, s);
    const rail = (points: Spot[], coat: Paint): void => { kit.add(coat, ...pipe(points, 0.24)); };
    rail([skin(at, s * 3.14, 10.29), skin(at, s * 3.2, 10.29, 0.35), skin(at, s * 6.18, 10.29, 0.35), skin(at, s * 6.24, 10.29)], PALE);
    rail([skin(at, s * 7.4, 11.9), at(0.4, 11.65, s * 7.5), at(0.36, 9.6, s * 7.55), at(0.95, 7.5, s * 7.6), at(1.4, 7.28, s * 7.4)], CROWN);
    const edge = (y: number, out: number): Spot => at(4.45, y, s * (outAt(y, 4.45) + out));
    rail([edge(13.85, 0), edge(13.6, 0.35), edge(9, 0.35), edge(8.75, 0)], CROWN);
    // here the engine is fed while it stands in the shed
    const lid = outAt(8.68, 7.96);
    kit.add(IRON, rod(0.64, 0.5, 'z', ...at(7.96, 8.68, s * (lid - 0.05)), 14)).add(CASTING, box(1.05, 0.2, 0.2, ...at(7.7, 8.72, s * (lid + 0.26))));
    sockets(kit, at, s);
    corner(kit, end, s);
  }
  pocket(kit, end, at);
  hoses(kit, at);
  plough(kit, end);
}

function wiper(kit: Car, at: Place, s: number): void {
  const [foot, joint] = [skin(at, s * 3.5, 16.05, 0.3), skin(at, s * 0.82, 19.07, 0.3)];
  kit.add(IRON, box(0.5, 0.4, 0.5, ...skin(at, s * 3.5, 16.05, 0.15)), bar(foot, joint, 0.18));
  kit.add(IRON, bar(skin(at, s * 0.88, 20.45, 0.2), skin(at, s * 0.95, 17.13, 0.2), 0.2));
}

/** What is plugged in on either side of the coupler: the current for the coaches, the control lines, the brake. */
function sockets(kit: Car, at: Place, s: number): void {
  kit.add(IRON, rod(0.88, 1.2, 'x', ...at(1.2, 6.13, s * 6.31), 14));
  kit.add(HOOD, rod(0.84, 0.45, 'x', ...at(0.45, 6.13, s * 6.31), 14), rod(0.6, 0.3, 'x', ...at(0.1, 6.13, s * 6.25), 12));
  kit.add(HOOD, ...pipe([at(0.45, 6.4, s * 7.1), at(-0.7, 5, s * 7.2), at(-0.7, 5, s * 5.75), at(0.45, 6.4, s * 5.7)], 0.17));
  kit.add(IRON, box(0.9, 0.62, 0.95, ...at(0.1, 9.2, s * 6.14)), box(0.12, 1.75, 1.05, ...at(0.45, 8.9, s * 6.3)));
  kit.add(IRON, ...pipe([at(-0.1, 9, s * 5.74), at(-0.15, 8.4, s * 5.8), at(-0.15, 8.4, s * 6.48), at(-0.1, 9, s * 6.54)], 0.14));
  kit.add(HOOD, rod(0.55, 0.5, 'x', ...at(0.2, 9.57, s * 5.19), 12)).add(CAST, rod(0.36, 0.8, 'x', ...at(-0.3, 9.57, s * 5.12), 10));
  // the beam ends in boxes from which the hoses hang
  kit.add(DARK, box(1.5, 0.6, 1.95, ...at(0.4, 6.43, s * 3.9)));
}

/** A pocket in the lower part of the front, with a beam before it, and in the beam the coupler. */
function pocket(kit: Car, end: 1 | -1, at: Place): void {
  const rim = mirrored([[3.75, 3.9], ...POCKET.map(([y, a]) => [a, y] as const)]);
  const wall = [1.65, 0].map((deep) => rim.map(([a, y]): [number, number, number] => [L / 2 - (deep || backAt(y, a)), y, -a]));
  kit.add(HOLLOW, atEnd(end, loft(wall)));
  kit.add(SLATES, box(0.9, 0.9, 4.1, ...at(0.45, 6.64, -0.25))).add(IRON, box(0.7, 1, 6, ...at(0.75, 6.55, 0)));
  // the knuckle, the guard arm beside it with two holes, and the body of the coupler behind them
  kit.add(CAST, box(1.4, 1.76, 1.2, ...at(-1.2, 5.24, -1.8)), box(1.2, 1.98, 1.13, ...at(-0.8, 5.55, -0.15)));
  kit.add(IRON, box(2, 2.1, 2.3, ...at(0.35, 5.35, -0.7)), box(0.8, 1.1, 0.7, ...at(-0.2, 4.1, -1.5)), box(1.2, 1.7, 0.5, ...at(0.9, 5.3, 1.6)));
  kit.add(M.grille, ...[5.05, 5.85].map((y) => box(0.06, 0.5, 0.4, ...at(-1.42, y, -0.1))));
  // the rod that lifts its pin, with the handle on the left
  kit.add(IRON, ...pipe([at(-0.3, 4.1, -1.9), at(0, 3.95, -2.8), at(0.8, 4.22, -7.2), at(1, 4.24, -8.06), at(1, 2.37, -8.5)], 0.2), box(0.5, 1, 0.3, ...at(1, 4.4, -7.3)));
}

function hoses(kit: Car, at: Place): void {
  const hose = (line: [d: number, y: number, x: number][], thick: number): void => {
    const [from, next] = line;
    kit.add(CAST, bar(at(from[0] + 0.7, from[1] + 0.35, from[2]), at(...from), thick + 0.12), box(0.5, 0.5, 0.5, ...at(from[0] + 0.7, from[1] + 0.35, from[2])));
    kit.add(HOSE, ...pipe([from, next, ...line.slice(2)].map((p) => at(...p)), thick));
  };
  hose([[-0.7, 5.8, -4.11], [-1.45, 4.9, -4], [-1.35, 3.63, -4.11], [-0.6, 2.88, -4.03], [0.2, 2.52, -3.77], [1, 2.36, -2.97]], 0.3);
  hose([[-0.7, 5.85, 3.45], [-1.45, 5.05, 3.5], [-1.35, 3.84, 3.49], [-0.6, 3.1, 3.46], [0.4, 2.5, 3.8], [1.1, 2.35, 5.26]], 0.3);
  hose([[-0.2, 4.89, 2.18], [-0.8, 4.24, 1.9], [-1.2, 3.52, 1.57], [-1.2, 2.86, 1.41], [-0.8, 2.19, 1.61], [-0.2, 1.9, 2.16], [0.9, 1.85, 2.7]], 0.46);
  // a cock with a handle, on the left only
  kit.add(HOOD, rod(0.78, 0.4, 'x', ...at(0.55, 7.78, -4.85), 16)).add(CAST, rod(0.5, 0.8, 'x', ...at(0, 7.78, -4.8), 12), bar(at(-0.2, 7.75, -5.1), at(-0.2, 7.65, -6.4), 0.2));
  // and red taps for the brake pipe on the right
  kit.add(HOOD, bar(at(-0.5, 6.4, 3.8), at(-0.6, 5.88, 4.5), 0.2), bar(at(-0.4, 4.95, 3.2), at(-0.5, 4.27, 3.5), 0.2), bar(at(0.4, 6.2, 3.7), at(-0.5, 6.35, 3.8), 0.2), bar(at(0.6, 5.1, 1.8), at(-0.4, 4.95, 3.2), 0.24));
}

/** The plate below the seam and the blade of the plough, which comes forward from a crease in it. */
function plough(kit: Car, end: 1 | -1): void {
  const crease: Line = [[0, 3.95], [1.65, 3.65], [3.58, 3.29], [4.62, 3.08], [5.7, 2.78], [6.58, 2.55], [7.2, 2.4]];
  const blade: Line = [[0, 0.8], [2.6, 0.86], [4.1, 0.97], [5.65, 1.2], [7.2, 1.7]];
  const [wide, low, high] = [7.2, 1.32, 4.3];
  const pen = new FacePen(wide, low, high, 22);
  pen.fill(-wide, wide, low, high, '#707c8a');
  pen.poly(mirrored([[0, low], [wide, low], ...[...crease].reverse()]), '#3c4550');
  for (const [x0, x1] of [[-6.58, -5.7], [-4.63, -3.6], [-2.6, -1.63], [-0.61, 0.4], [1.63, 2.6], [3.6, 4.63], [5.7, 6.58]]) {
    const top = (x: number): number => (Math.abs(x) < 1 ? 2.1 : read(crease, Math.abs(x)));
    pen.poly([[x0, top(x0)], [x1, top(x1)], [x1, low], [x0, low]], '#d5a92f');
  }
  const columns = [7.2, 6.58, 5.7, 4.62, 3.58, 1.65, 0, -1.65, -3.58, -4.62, -5.7, -6.58, -7.2];
  const seam = (z: number): number => backAt(4.26, z) + 0.08;
  const rows = [
    columns.map((z): [number, number, number] => [L / 2 - seam(z), 4.3, z]),
    columns.map((z): [number, number, number] => [L / 2 - Math.max(1.7, seam(z)), read(crease, Math.abs(z)), z]),
    columns.map((z): [number, number, number] => [L / 2 - read(blade, Math.abs(z)), low, z]),
  ];
  // it can be seen from behind as well
  for (const side of [rows, [...rows].reverse()]) kit.paste(pen.canvas, atEnd(end, papered(loft(side), (_x, y, z) => [0.5 - z / (2 * wide), (y - low) / (high - low)])));
}

/** The steps at the foot of the nose: a tread along the corner with two openings over it, a plate below, and a tray in front for the shunter. */
export function corner(kit: Car, end: 1 | -1, s: number): void {
  const flat = (points: Line, y0: number, y1: number): THREE.BufferGeometry => slab(points.map(([d, a]) => [end * (L / 2 - d), -end * s * a] as const), y0, y1);
  kit.add(IRON, flat([[1.6, 7.85], [2.7, 8.6], [3.65, 9.05], [5.05, 9.4], [5.6, 9.4], [5.6, 7.6], [1.6, 6.9]], 2.72, 3.02));
  kit.add(IRON, flat([[-0.2, 5.95], [-0.2, 6.6], [1.55, 7.95], [2.3, 7.95], [2.3, 5.95]], 1.6, 1.85));
  for (const [d0, d1] of [[2.85, 3.6], [3.75, 5]]) {
    kit.add(HOLLOW, atEnd(end, loft(sided([3.85, 3.1].map((y) => [d1, (d0 + d1) / 2, d0].map((d): Spot => [L / 2 - d, y, outAt(y, d) + 0.06])), -end * s))));
  }
  const plate: Line = [[1.75, 1.55], [2.7, 1.72], [3.65, 1.98], [5.05, 2.5]];
  const hang = (d: number, y: number): Spot => [L / 2 - d, y, read([[1.75, 7.8], [2.7, 8.45], [3.65, 8.85], [5.05, 9.15]], d)];
  const sheet = [plate.map(([d]) => hang(d, 2.75)), plate.map(([d, y]) => hang(d, y))].map((row) => row.reverse());
  for (const face of [sheet, [...sheet].reverse()]) kit.add(CAST, atEnd(end, loft(sided(face, -end * s))));
}
