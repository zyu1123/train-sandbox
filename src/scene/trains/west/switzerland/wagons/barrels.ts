import type * as THREE from 'three';
import { bar, box, facePolygon, pipe, shade } from '../../../../drawing/build';
import { paint } from '../../../../drawing/ink';
import { SIDES, turned } from '../../../china/engines';
import { atEnd } from '../../../china/modern';
import { Car, FacePen, M, SidePen, flanked, prism, slab } from '../../../kit';
import { COMMON, FLOOR, IRON, WHITE, slate, steps, underframe } from './frame';

/**
 * Wagon for wine: two great barrels on one frame, and a cab for the brakesman at the rear. After photographs of number
 * 520267, which has been kept. The sign of the cellar that it belongs to now is left out.
 */

const GREY = '#a4b8c6';
const BOARD = '#8c8d8a';
const WOOD = '#8f5b36';
const HOOP = '#3f3d3b';
/** The middles of both, their length and how high they lie, and their radius at the ends and in the middle. */
const MIDDLES = [-10.3, 15.4];
const CASK = { long: 16.6, y: 15.3, end: 5.15, belly: 5.9 };
/** How many boards there are round one, and how many steps its shape has lengthwise. */
const [ROUND, STEPS] = [22, 6];
/** The hoops by their distance from one end, as parts of the length, and half their breadth. */
const HOOPS = [[0.045, 0.042], [0.15, 0.02], [0.25, 0.02], [0.38, 0.02], [0.62, 0.02], [0.75, 0.02], [0.85, 0.02], [0.955, 0.042]];

/** What is painted round a barrel. Its height goes by the steps of the shape, of which the first and the last are the insides of the rims. */
function staves(): HTMLCanvasElement {
  const pen = new SidePen(37, 0, STEPS + 2, false, 12);
  const along = (part: number): number => 1 + part * STEPS;
  pen.fill(0, 37, 0, STEPS + 2, GREY);
  for (let i = 0; i < 2 * ROUND; i++) pen.fill((i * 37) / 44 - 0.04, (i * 37) / 44 + 0.04, 0, STEPS + 2, shade(GREY, i % 2 ? 0.8 : 0.7));
  for (const [part, half] of HOOPS) pen.fill(0, 37, along(part - half), along(part + half), HOOP);
  for (const y of [0, STEPS + 1]) pen.fill(0, 37, y, y + 1, HOOP);
  return pen.canvas;
}

function cask(x: number): THREE.BufferGeometry {
  const { long, y, end, belly } = CASK;
  const row = (i: number): [number, number] => {
    const t = i / STEPS;
    return [belly - (belly - end) * (2 * t - 1) ** 2, x + long * (0.5 - t)];
  };
  const [first, last] = [row(0), row(STEPS)];
  return turned([[end - 0.4, first[1] - 0.6], ...Array.from({ length: STEPS + 1 }, (_, i) => row(i)), [end - 0.4, last[1] + 0.6]], y, 0, ROUND);
}

/** The head of a barrel, of upright boards, in its own colour or painted over. */
function head(color: string, marked: boolean): FacePen {
  const { y, end } = CASK;
  const pen = new FacePen(end, y - end, y + end, 14);
  pen.fill(-end, end, pen.low, pen.high, color);
  for (let a = -4; a < end; a += 1.15) pen.fill(a - 0.05, a + 0.05, pen.low, pen.high, shade(color, 0.72));
  if (marked) {
    pen.text('13', 0, y + 3.3, 0.9, WHITE, undefined, 'roman');
    pen.text('6650', 0, y + 1.6, 0.9, WHITE, undefined, 'roman');
    pen.round(-1.3, 1.3, y - 3.5, y - 2, 0.6, shade(color, 0.6));
    pen.disc(0, y - 4.3, 0.35, '#c9a65a');
  }
  return pen;
}

/** The cab, of grey boards, with a chest before it and a shield round the crank of the brake. */
function cab(kit: Car): void {
  const [x0, x1, half, high] = [-26.9, -21.7, 4.2, 19.4];
  const grey = paint(GREY);
  const line = shade(GREY, 0.68);
  kit.add(grey, box(x1 - x0, high - FLOOR, 2 * half, (x0 + x1) / 2, (high + FLOOR) / 2, 0));
  const top = Array.from({ length: 9 }, (_, i): [number, number] => {
    const t = 1 - i / 4;
    return [t * 4.75, high - 0.2 + 1.05 * (1 - t * t)];
  });
  kit.add(paint('#6d6a64'), prism([...top, ...top.map(([a, y]): [number, number] => [a, y - 0.32]).reverse()], x0 - 0.5, x1 + 0.4));
  kit.add(grey, prism([...top.map(([a, y]): [number, number] => [a * 0.87, y - 0.2]), [-4.1, high - 0.3], [4.1, high - 0.3]], x0 + 0.05, x1 - 0.05));
  kit.add(grey, box(2.8, 6.4, 2 * half - 0.3, x1 + 1.4, FLOOR + 3.2, 0), box(3, 0.22, 2 * half, x1 + 1.5, FLOOR + 6.5, 0));
  flanked(kit, x0 + 0.05, x1 - 0.05, FLOOR + 0.1, high - 0.05, half + 0.04, (pen) => {
    pen.fill(0, pen.width, pen.low, pen.high, GREY);
    for (let x = 0.75; x < pen.width; x += 0.75) pen.fill(x - 0.04, x + 0.04, pen.low, pen.high, shade(GREY, 0.8));
    pen.seam(0.6, pen.width - 0.75, FLOOR + 0.4, high - 0.5, line, 0.12);
    for (const y of [9.4, 17.7]) pen.fill(pen.width - 1.25, pen.width - 0.6, y - 0.25, y + 0.25, HOOP);
    pen.fill(0.7, 1.7, 13.7, 13.95, HOOP);
  });
  const face = new FacePen(half, FLOOR + 0.1, high - 0.05, 16);
  face.fill(-half, half, face.low, face.high, GREY);
  for (let y = FLOOR + 1; y < high; y += 0.95) face.fill(-half, half, y - 0.04, y + 0.04, shade(GREY, 0.8));
  for (const a of [-3, 0.9]) face.pane(a, a + 2.1, 15.9, 18.3, 0.2, line, 0.16);
  kit.paste(face.canvas, atEnd(-1, facePolygon([[-half, face.low], [half, face.low], [half, face.high], [-half, face.high]], 0.04 - x0)));
  const round = Array.from({ length: 9 }, (_, i): [number, number] => {
    const a = (Math.PI * i) / 8;
    return [x0 + 0.02 - 1.7 * Math.sin(a), 3 * Math.cos(a)];
  });
  kit.add(grey, slab(round, 13.4, 15.7));
  kit.add(IRON, bar([x0 - 1, 13.5, 0], [x0 - 1, 5.5, 0], 0.4), box(1.4, 0.4, 0.8, x0 - 0.6, 9, 0));
  for (const s of SIDES) {
    for (const x of [x1 + 0.4, x0 + 0.3]) kit.add(IRON, ...pipe([[x, FLOOR - 0.4, s * 7.9], [x, 13.4, s * 7.9], [x - 0.4, 14.1, s * 7.3], [x - 0.8, 13.9, s * 4.1]], 0.3));
  }
}

export function barrelWagon(): Car {
  const kit = new Car();
  underframe(kit, COMMON);
  const { long, y, end } = CASK;
  const [canvas, bare, painted] = [staves(), head(WOOD, true), head(shade(GREY, 0.86), false)];
  const disc = (at: number): THREE.BufferGeometry => facePolygon(Array.from({ length: ROUND }, (_, i): [number, number] => {
    const a = (2 * Math.PI * i) / ROUND;
    return [(end - 0.38) * Math.cos(a), y + (end - 0.38) * Math.sin(a)];
  }), at);
  for (const x of MIDDLES) {
    kit.paste(canvas, cask(x));
    // their heads are set back between the ends of the staves; those that face each other are of bare wood
    for (const way of SIDES) kit.paste((way * x < 0 ? bare : painted).canvas, atEnd(way, disc(way * x + long / 2 - 0.55)));
    for (const way of SIDES) {
      const at = x + way * 5.6;
      kit.add(IRON, box(1, 3.3, 8.6, at, FLOOR + 1.6, 0), box(1.5, 0.5, 13.4, at, FLOOR + 0.2, 0));
      for (const s of SIDES) kit.add(IRON, bar([at, FLOOR + 0.3, s * 6.4], [at, 12.6, s * 4.9], 0.5), bar([at, 11, s * 5.4], [at, 11, s * 8.05], 0.26));
    }
  }
  for (const [x0, x1, numbered] of [[-16.4, -3.5, false], [9.8, 22, true]] as const) {
    flanked(kit, x0, x1, FLOOR + 0.05, 13.8, 8.24, (pen) => {
      const w = pen.width;
      pen.fill(0, w, pen.low, pen.high, BOARD);
      pen.quiet(0.15, w - 0.15, pen.low + 0.15, pen.high - 0.15);
      if (!numbered) return;
      const X = (x: number): number => (pen.far ? w - x : x);
      pen.text('520267', X(9), 13, 1.25, WHITE, 4.4, 'narrow');
      pen.text('P', X(9), 11.75, 1.15, WHITE, undefined, 'narrow');
      for (const [i, line] of ['WAGON', 'A VIN'].entries()) pen.text(line, X(9), 10.4 - i * 0.95, 0.75, WHITE, undefined, 'narrow');
      for (const [i, line] of ['14.7 t', '10 690 kg', '133 hl'].entries()) pen.text(line, X(1.5), 13.05 - i * 0.95, 0.6, WHITE, 2.2, 'narrow');
      const [a, b] = [X(0.2), X(5.8)].sort((p, q) => p - q);
      slate(pen, a, b, pen.low + 0.1, 10.2);
    });
    for (const s of SIDES) kit.add(paint(BOARD), box(x1 - x0, 13.8 - FLOOR, 0.16, (x0 + x1) / 2, (13.8 + FLOOR) / 2, s * 8.12));
  }

  // the gangway on top, and the ladders up to it, one on either side
  kit.add(paint('#8a6a4c', 'planks'), box(26.6, 0.24, 2.6, 2.5, 21.5, 0));
  for (const s of SIDES) {
    kit.add(IRON, box(27, 0.5, 0.3, 2.5, 21.5, s * 1.45), ...[-3, 8.2].map((x) => box(0.3, 1.2, 0.3, x, 20.9, s * 1.45)));
    const x0 = s > 0 ? 3.1 : -0.7;
    const at = (x: number, part: number): [number, number, number] => [x, FLOOR - 0.6 + part * 14.5, s * (8.4 - part * 6.8)];
    kit.add(IRON, ...[x0, x0 + 2.5].map((x) => bar(at(x, 0), at(x, 1), 0.26)), ...[0.13, 0.27, 0.41, 0.55, 0.69, 0.83].map((part) => bar(at(x0, part), at(x0 + 2.5, part), 0.22)));
  }
  kit.add(paint('#8b7c69', 'planks'), box(53, 0.26, 15.8, 0, FLOOR + 0.1, 0));
  kit.add(M.dark, box(1.4, 1.4, 1, -1, 5.4, 7.6), box(1.4, 1.4, 1, 2, 5.4, -7.6));
  cab(kit);
  steps(kit, -26.7, -22.2, [4.85, 2.95]);
  return kit;
}
