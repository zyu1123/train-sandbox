import * as THREE from 'three';
import { type Assembly, box, facePolygon, once, shade } from '../../../drawing/build';
import { paint } from '../../../drawing/ink';
import { Car, FacePen, Half, SidePen, underneath } from '../../kit';
import { emblem } from '../coaches';
import { LETTERS, mark, notes } from './lettering';

/** X70 5249278, a flat car for two containers of twenty feet. */
const X70 = { length: 78.1, floor: 7.1 };
const TWENTY = { length: 37.86, half: 7.62, height: 16.19 };

/** What a container looks like: its colours, and its number. Nothing on it says whose it is. */
interface Look {
  body: string;
  roof: string;
  letters: string;
  number: string;
}

const LOOKS: Record<string, Look> = {
  blue: { body: '#4f70a9', roof: '#d9d6ca', letters: '#eceade', number: '265690 3' },
  white: { body: '#d8d5c8', roof: '#cfccbf', letters: '#3a5a9c', number: '351240 7' },
  red: { body: '#b25243', roof: '#a94e40', letters: '#eceade', number: '389416 2' },
};

/** One side of a container, with its left end `u` along the wagon, and the end of it at the right. */
function flank(half: Half, u: number, y: number, look: Look, doors: boolean): void {
  const { length: L, half: wide, height } = TWENTY;
  const { body, letters, number } = look;
  const [coat, dark] = [paint(body), shade(body, 0.72)];
  const folds = (pen: { fill(x0: number, x1: number, y0: number, y1: number, c: string): void }, from: number, to: number): void => {
    for (let v = from; v + 1.7 < to; v += 1.74) {
      pen.fill(v, v + 0.5, 0, height, shade(body, 0.9));
      pen.fill(v + 0.87, v + 1.37, 0, height, shade(body, 1.07));
    }
  };
  const pen = new SidePen(L, 0, height, false, 16);
  pen.fill(0, L, 0, height, body);
  folds(pen, 1.3, L - 1.2);
  pen.quiet(0, L, 0, height);
  notes(pen, [number, '22G1'], L - 6.5, 14.2, 0.95, 1.2, letters);
  for (const [a, b] of [[11.3, 13.5], [24.2, 26.4]]) pen.fill(a, b, 0.2, 1.2, dark);
  half.paste(pen.canvas, new THREE.PlaneGeometry(L, height).translate(half.x(u + L / 2), y + height / 2, wide - 0.12));
  // the frame, which stands out by the depth of the folds
  for (const v of [0.4, L - 0.4]) half.plate(coat, u + v - 0.4, u + v + 0.4, y, y + height, wide - 0.8, wide);
  half.plate(coat, u, u + L, y + height - 0.6, y + height, wide - 0.8, wide);
  half.plate(coat, u, u + L, y + 0.02, y + 0.25, wide - 0.8, wide);
  for (const v of [0.5, L - 0.5]) for (const h of [0.38, height - 0.32]) half.plate(paint(shade(body, 0.85)), u + v - 0.56, u + v + 0.56, y + h - 0.38, y + h + 0.38, wide - 0.9, wide + 0.06);
  // the end at the right: two leaves with their bars, or folds like the side
  const face = new FacePen(wide, 0, height, 16);
  face.fill(-wide, wide, 0, height, body);
  if (doors) {
    face.line([[0, 0], [0, height]], 0.2, dark);
    for (const a of [-5.4, -2.2, 2.2, 5.4]) face.fill(a - 0.15, a + 0.15, 0.4, height - 0.5, '#c9c9c0');
    face.text(number, 3.8, 13.6, 0.8, letters, 5.4, 'hei');
  } else folds(face, -6.6, 6.6);
  const right = half.x(u + L);
  half.paste(face.canvas, facePolygon([[-wide, 0], [wide, 0], [wide, height], [-wide, height]], right).translate(0, y, 0));
}

/** The top of a container with its middle at `x`, and its two ends. */
function lid(kit: Assembly, x: number, floor: number, { body, roof }: Look): void {
  const { length, half, height } = TWENTY;
  kit.add(paint(roof), box(length - 0.4, 0.4, half * 2 - 0.5, x, floor + height - 0.42, 0));
  const fold = paint(shade(roof, 0.92));
  for (let u = 2.2; u < length - 1.6; u += 3.4) kit.add(fold, box(1.4, 0.14, half * 2 - 2.2, x - length / 2 + u, floor + height - 0.18, 0));
  for (const s of [-1, 1]) kit.add(paint(body), box(0.3, height - 0.1, half * 2 - 0.2, x + s * (length / 2 - 0.2), floor + height / 2, 0));
}

/** One by itself, with the middle of its floor at its origin: `blue`, `white` or `red`. */
export const container = (kind: string): Assembly =>
  once(`container-20:${kind}`, () => {
    const kit = new Car();
    for (const angle of [0, Math.PI]) {
      const half = new Half(TWENTY.length);
      flank(half, 0, 0, LOOKS[kind], !angle);
      kit.include(half, new THREE.Matrix4().makeRotationY(angle));
    }
    lid(kit, 0, 0, LOOKS[kind]);
    return kit.keep();
  });

const LOADS: Record<string, [string, string]> = { 'flat-0': ['blue', 'blue'], 'flat-1': ['red', 'white'], 'flat-2': ['white', 'blue'] };

export function containers(load: string): Car {
  const { length: L, floor } = X70;
  const body = '#8e4a3c';
  const coat = paint(body);
  const half = new Half(L);
  half.wall(0, L, 4.6, 7, 9.35, (pen) => {
    pen.fill(0, L, 4.6, 7, body);
    pen.line([[0, 6.75], [L, 6.75]], 0.14, shade(body, 0.6));
    pen.line([[0, 4.85], [L, 4.85]], 0.14, shade(body, 0.6));
    emblem(pen, 21.2, 5.8, 0.72, LETTERS);
    mark(pen, 'X', '70', 22.6, 5.7, 1.5);
    pen.text('5249278', 28.9, 5.7, 1.65, LETTERS, 6.9, 'hei');
    pen.text('X70型 集装箱专用平车', 46.2, 5.8, 1.1, LETTERS, 10.4, 'hei');
    notes(pen, ['载重 70t  自重 22t', '换长 1.2'], 69, 6.15, 0.6, 0.75);
    for (const [a, b] of [[18.6, 19.8], [58, 59.1]]) pen.seam(a, b, 5.2, 6.4, shade(body, 0.55));
  });
  half.plate(coat, 0, L, 6.7, floor, 7.4, 9.4);
  half.plate(coat, 0, L, 4.6, 4.9, 8.4, 9.4);
  half.add(coat, box(0.5, 2.4, 18.6, L / 2 - 0.25, 5.8, 0));
  half.ladder(75.4, 77.4, 2.4, 5, 9.1, 2);
  const [near, far] = LOADS[load];
  const starts = [1, 1.38 + TWENTY.length];
  // from the other side the two change places
  const kit = new Car();
  for (const [angle, order] of [[0, [near, far]], [Math.PI, [far, near]]] as const) {
    const loaded = new Half(L);
    order.forEach((name, i) => flank(loaded, starts[i], floor, LOOKS[name], i === 1));
    for (const part of [half, loaded]) kit.include(part, new THREE.Matrix4().makeRotationY(angle));
  }
  [near, far].forEach((name, i) => lid(kit, half.x(starts[i] + TWENTY.length / 2), floor, LOOKS[name]));
  for (const s of [-1, 1]) kit.add(coat, box(L - 1, 0.35, 1.6, 0, floor - 0.2, s * 3.6));
  for (const u of [6, 14, 26, 39.05, 52.1, 64.1, 72.1]) kit.add(coat, box(0.9, 1.1, 16.8, half.x(u), floor - 0.85, 0));
  underneath(kit, L, 6.6, 6.1);
  return kit;
}
