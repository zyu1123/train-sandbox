import * as THREE from 'three';
import { box, rod, shade } from '../../../../drawing/build';
import { papered } from '../../../china/modern';
import { type Car, FacePen, GASKET, SidePen, loft, tapered } from '../../../kit';
import type { Point, Spot } from '../../kit/papered';
import { DARK } from './lightweight';
import { COAT, LINE, STEEL, board, plate, ribbed, steel } from './stainless';

/**
 * The lounge with a dome of glass, of which there were six from 1950 on. Measured with two cameras fitted at once: to 504, which stands in a
 * museum in Arizona, and to another of them in a train at Joliet. Below the dome the stairs lead down to a bar. d runs from the end that led.
 */

const FRAME = shade(STEEL, 1.02);

/** The dome in section, from its foot over the edge above the windows to the middle of its ceiling, as (a, height), and how far each of these is along the glass. */
const SECTION: Point[] = [[9.44, 21.7], [7.56, 26.2], [5.3, 27.35], [2.4, 28.1], [0, 28.3]];
const UP = SECTION.map((_, i) => SECTION.slice(1, i + 1).reduce((sum, [a, h], k) => sum + Math.hypot(a - SECTION[k][0], h - SECTION[k][1]), 0));
/** The posts between the windows, the first of them at the front. */
const POSTS = [47.6, 57.1, 63.7, 70, 76.6, 83.4, 91.9];
const [FIRST, LAST] = [POSTS[0], POSTS[POSTS.length - 1]];
/** Beyond them the glass comes down to the roof, and is so far out when it gets there; and the places where it does, as (a, height). */
const SLOPE = 4.3;
const FEET: Point[] = [[7.25, 23.7], [2.2, 25.3], [0, 25.5]];

/** How far along the glass a height is, as a part of the whole. */
function along(h: number): number {
  const i = Math.max(SECTION.findIndex(([, top]) => h <= top + 1e-6), 1);
  return UP[i - 1] + ((UP[i] - UP[i - 1]) * (h - SECTION[i - 1][1])) / (SECTION[i][1] - SECTION[i - 1][1]);
}

/** One side of the dome flattened out, from its front to its rear, with the windows at either end that have the shape of a triangle. */
function side(): HTMLCanvasElement {
  const pen = new SidePen(LAST - FIRST + 2 * SLOPE, 0, UP[4], false, 14);
  pen.fill(0, pen.width, 0, UP[4], FRAME);
  const at = (d: number): number => LAST + SLOPE - d;
  POSTS.slice(1).forEach((d, i) => {
    const [x0, x1] = [at(d) + 0.28, at(POSTS[i]) - 0.28];
    pen.pane(x0, x1, 0.35, UP[1] - 0.45, 0.35, GASKET, 0.1);
    pen.pane(x0, x1, UP[1] + 0.35, UP[3] - 0.5, 0.3, GASKET, 0.1);
  });
  const foot = along(FEET[0][1]);
  for (const [x, way] of [[at(FIRST), 1], [at(LAST), -1]]) pen.glazed([[x + way * 0.4, 0.8], [x + way * 0.4, UP[1] - 0.9], [x + way * (SLOPE - 0.9), foot]], GASKET, 0.1);
  return pen.canvas;
}

/** What is seen of an end from ahead: three windows that lean back. */
const FACE = { half: 8, low: 23.4, high: 28.4 };
function face(): HTMLCanvasElement {
  const { half, low, high } = FACE;
  const pen = new FacePen(half, low, high, 16);
  pen.fill(-half, half, low, high, FRAME);
  pen.glazed([[-1.5, 25.7], [1.5, 25.7], [1.6, 27.85], [-1.6, 27.85]], GASKET, 0.1);
  for (const s of [1, -1]) pen.glazed([[s * 2.6, 25.5], [s * 6.6, 24.35], [s * 6.9, 26.1], [s * 5.2, 26.85], [s * 2.6, 27.65]], GASKET, 0.1);
  return pen.canvas;
}

function dome(kit: Car, at: (d: number) => number): void {
  const [flank, end] = [side(), face()];
  const long = LAST - FIRST + 2 * SLOPE;
  const onFlank = (x: number, h: number): [number, number] => [(x - at(LAST + SLOPE)) / long, along(h) / UP[4]];
  for (const s of [1, -1]) {
    const rows = [...SECTION].reverse().map(([a, h]): Spot[] => {
      const row = [LAST, FIRST].map((d): Spot => [at(d), h, s * a]);
      return s > 0 ? row : row.reverse();
    });
    kit.paste(flank, papered(loft(rows, 0.3), onFlank));
  }
  for (const [d, way] of [[FIRST, 1], [LAST, -1]] as const) {
    const [upright, foot] = [at(d), at(d) + way * SLOPE];
    const across = (line: readonly Point[], x: number): Spot[] => {
      const half = line.map(([a, h]): Spot => [x, h, way * a]);
      return [...half, ...half.slice(0, -1).map(([, h, z]): Spot => [x, h, -z]).reverse()];
    };
    kit.paste(end, papered(loft([across([SECTION[1], SECTION[3], SECTION[4]], upright), across(FEET, foot)], 0.3), (_x, h, z) => [0.5 - (way * z) / (2 * FACE.half), (h - FACE.low) / (FACE.high - FACE.low)]));
    for (const s of [1, -1]) {
      const three: Spot[] = [[upright, SECTION[0][1], s * SECTION[0][0]], [foot, FEET[0][1], s * FEET[0][0]], [upright, SECTION[1][1], s * SECTION[1][0]]];
      const pane = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute((s * way > 0 ? three : three.reverse()).flat(), 3));
      pane.computeVertexNormals();
      kit.paste(flank, papered(pane, onFlank));
    }
  }
}

/** The wire of the wireless on its posts, before the dome and behind it. */
function wire(kit: Car, at: (d: number) => number, posts: readonly number[]): void {
  const [first, last] = [posts[0], posts[posts.length - 1]];
  kit.add(COAT, box(last - first, 0.18, 0.18, at((first + last) / 2), 28.1, 0), ...posts.map((d) => box(0.18, 2.7, 0.18, at(d), 26.8, 0)));
}

export const domeCar = (): Car =>
  steel({
    side(pen, at) {
      ribbed(pen);
      // the room for private dinners at one end, and the lounge at the other
      for (const [d0, d1] of [[148.2, 154.9], [140.4, 147.2], [130, 139], [118.8, 128.3], [107.8, 117.4], [98.2, 103.7], [27, 36.9], [13.8, 23.7]]) pen.pane(at(d1), at(d0), 13, 16.6, 0.6);
      pen.pane(at(8.5), at(4.6), 14.2, 16.6, 0.6);
      pen.louvre(at(97.4), at(95.4), 14.3, 16.3, 6, '#565c5b', '#a5aaa7');
      pen.fill(at(80.3), at(55.1), 7.5, 12.4, STEEL);
      for (const [d0, d1] of [[69.7, 76.3], [59, 65.8]]) pen.pane(at(d1), at(d0), 7.95, 11.9, 0.6);
      board(pen, at(94.9), at(45.8));
      plate(pen, at(25), 9.6, 4.2, '504');
      plate(pen, at(131), 9.5, 9);
    },
    fit(kit, at) {
      dome(kit, at);
      wire(kit, at, [4.8, 16, 27.2, 38.5]);
      wire(kit, at, [113.2, 124.2, 135.3, 146.5, 157.4]);
      // the floor of the bar lies low between the trucks
      const floor = (d0: number, d1: number, half: number): [number, number][] => [[at(d1), half], [at(d0), half], [at(d0), -half], [at(d1), -half]];
      kit.add(COAT, tapered(floor(44.4, 94.2, 8.7), floor(42.2, 99.3, 9.3), 2.9, LINE.foot + 0.1));
      kit.add(DARK, box(3.4, 3, 12, at(40.4), 5.1, 0), box(9, 2.6, 12, at(106), 5.3, 0));
      // what cools the air, on the right shoulder of the roof: a grating, a bulge and a hood
      kit.add(DARK, rod(1.95, 3.7, 'x', at(13.7), 21.95, 7.9, 14));
      kit.add(COAT, rod(2.1, 4.9, 'x', at(9.1), 21.9, 7.9, 14), box(2.9, 2.2, 3.4, at(4.3), 23.1, 7.5));
      kit.add(DARK, box(1.5, 0.9, 0.3, at(4.8), 22.9, 9.15));
    },
  });
