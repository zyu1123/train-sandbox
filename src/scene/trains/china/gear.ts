import * as THREE from 'three';
import { bar, box, rod, shade } from '../../drawing/build';
import { type Paint, paint } from '../../drawing/ink';
import { type Car, FacePen, GASKET, M, type SidePen, slab, slabUp } from '../kit';
import type { Point, Spot } from './shell';

/** Small things that the big Chinese diesels have in common. */

type Pen = FacePen | SidePen;

/** A pipe bent at each of the points that it runs through. */
export const pipe = (thick: number, ...points: Spot[]): THREE.BufferGeometry[] => points.slice(1).map((to, i) => bar(points[i], to, thick));

/** A hose that hangs from one point to another, drawn towards a third. */
export function hose(from: Spot, by: Spot, to: Spot, thick = 0.42): THREE.BufferGeometry[] {
  const curve = new THREE.QuadraticBezierCurve3(new THREE.Vector3(...from), new THREE.Vector3(...by), new THREE.Vector3(...to));
  return pipe(thick, ...curve.getPoints(7).map((p): Spot => [p.x, p.y, p.z]));
}

/** The brush-written name of the class with its small number, and the number of the engine, from one point of the sheet to another. */
export function dongfeng(pen: Pen, type: string, number: number, from: number, to: number, y: number, size: number, color: string): void {
  const [at, wide] = [(t: number): number => from + (to - from) * t, Math.abs(to - from)];
  pen.text('东', at(0.09), y, 1.16 * size, color, wide * 0.18, 'xing');
  pen.text('风', at(0.28), y - 0.02 * size, 1.1 * size, color, wide * 0.18, 'xing');
  pen.text(type, at(0.408), y - 0.33 * size, 0.42 * size, color, wide * 0.09, 'hei');
  pen.text(String(number).padStart(4, '0'), at(0.725), y, 1.24 * size, color, wide * 0.55, 'hei');
}

/** The badge of the Chinese railways, the front of an engine round the section of a rail: `r` is the radius of its ring, whose middle is at (x, y). */
export function crest(pen: Pen, x: number, y: number, r: number, color: string): void {
  const ring = Array.from({ length: 33 }, (_, i): Point => {
    const t = ((-50 + (280 * i) / 32) * Math.PI) / 180;
    return [x + r * Math.cos(t), y + r * Math.sin(t)];
  });
  pen.line(ring, r * 0.31, color);
  pen.fill(x - r * 0.18, x + r * 0.18, y + r, y + r * 1.29, color);
  pen.round(x - r * 0.46, x + r * 0.46, y - r * 0.17, y + r * 0.24, r * 0.12, color);
  const right: Point[] = [[0.15, -0.1], [0.15, -0.92], [0.32, -1.12], [0.86, -1.19], [0.86, -1.41]];
  pen.poly([...right, ...right.map(([a, b]): Point => [-a, b]).reverse()].map(([a, b]): Point => [x + a * r, y + b * r]), color);
  pen.quiet(x - r * 1.3, x + r * 1.3, y - r * 1.5, y + r * 1.4);
}

/** The warning on engines that run under wires, with a flash of lightning between its words, `tall` over all. */
export function warning(pen: Pen, x: number, y0: number, y1: number, size: number, wide: number, color: string, tall = y1 - y0): void {
  const s = 'far' in pen && pen.far ? -1 : 1;
  for (const [words, y] of [['电化 区段', y1], ['严禁 攀登', y0]] as const) pen.text(words, x, y, size, color, wide, 'song');
  const m = (y0 + y1) / 2;
  const flash: Point[] = [[0.05, 0.62], [-0.22, -0.08], [-0.02, -0.02], [-0.06, -0.62], [0.22, 0.12], [0.02, 0.06]];
  pen.poly(flash.map(([a, b]): Point => [x + s * a * tall * 0.8, m + b * tall * 0.8]), color);
}

/** An outline with its corners rounded off. */
export function eased(corners: readonly Point[], r: number): Point[] {
  return corners.flatMap(([x, y], i): Point[] => {
    const [px, py] = corners[(i + corners.length - 1) % corners.length];
    const [nx, ny] = corners[(i + 1) % corners.length];
    const [before, after] = [Math.hypot(px - x, py - y), Math.hypot(nx - x, ny - y)];
    const from: Point = [x + ((px - x) * r) / before, y + ((py - y) * r) / before];
    const to: Point = [x + ((nx - x) * r) / after, y + ((ny - y) * r) / after];
    return [0, 0.25, 0.5, 0.75, 1].map((t): Point => {
      const [a, b, c] = [(1 - t) ** 2, 2 * t * (1 - t), t * t];
      return [a * from[0] + b * x + c * to[0], a * from[1] + b * y + c * to[1]];
    });
  });
}

const [DEEP, SKY] = ['#46514e', '#909d9a'].map((c) => new THREE.Color(c));

/** A window that is not a rectangle, with a frame `rim` wide: dark at the bottom and pale at the top, like the others. */
export function glass(pen: Pen, corners: readonly Point[], r = 0.5, frame = GASKET, rim = 0.18): void {
  const outline = eased(corners, r);
  pen.line([...outline, outline[0], outline[1]], rim * 2, frame);
  const heights = outline.map(([, y]) => y);
  const [low, high] = [Math.min(...heights), Math.max(...heights)];
  // the colour changes in steps, each laid over the ones below it
  const steps = 14;
  for (let i = 0; i < steps; i++) {
    const part = above(outline, low + ((high - low) * i) / steps);
    if (part.length > 2) pen.poly(part, `#${DEEP.clone().lerp(SKY, i / (steps - 1)).getHexString()}`);
  }
  pen.shineThrough(outline);
}

/** The part of an outline that lies above a height. */
function above(outline: readonly Point[], level: number): Point[] {
  return outline.flatMap(([x, y], i): Point[] => {
    const [nx, ny] = outline[(i + 1) % outline.length];
    const cut: Point[] = y < level !== ny < level ? [[x + ((nx - x) * (level - y)) / (ny - y), level]] : [];
    return y >= level ? [[x, y], ...cut] : cut;
  });
}

/** A fan under its shutters, which stand open: slats that run lengthwise in a frame, on either side of a beam. */
export function shutters(kit: Car, x: number, y: number, long: number, half: number, coat: Paint): void {
  const pen = new FacePen(long / 2, -half, half, 14);
  pen.fill(-long / 2, long / 2, -half, half, '#3b3d3d');
  const r = Math.min(half, long / 2) * 0.96;
  pen.disc(0, 0, r, '#2f3131');
  for (let i = 0; i < 8; i++) {
    const at = (d: number, t: number): Point => [d * r * Math.cos(t), d * r * Math.sin(t)];
    const from = (i * Math.PI) / 4;
    pen.poly([at(0.2, from), at(0.95, from + 0.1), at(0.95, from + 0.5), at(0.2, from + 0.55)], '#6d7172');
  }
  pen.disc(0, 0, r * 0.22, '#8b9091');
  kit.paste(pen.canvas, new THREE.PlaneGeometry(long, half * 2).rotateX(-Math.PI / 2).translate(x, y + 0.03, 0));
  for (const s of [1, -1]) {
    kit.add(coat, box(long + 0.5, 0.42, 0.36, x, y + 0.1, s * half), box(0.36, 0.42, half * 2, x + (s * long) / 2, y + 0.1, 0));
    for (const t of [0.27, 0.51, 0.75]) kit.add(coat, box(long, 0.6, 0.11, x, y + 0.34, s * half * t));
  }
  kit.add(coat, box(long, 0.42, 0.5, x, y + 0.1, 0));
}

/** A handle on the roof, a loop that stands along the engine. */
export const loop = (x: number, y: number, z: number, r = 0.42): THREE.BufferGeometry => new THREE.TorusGeometry(r, 0.07, 4, 7, Math.PI).translate(x, y, z);

/** A flat handle bent from a bar, by which a part of the roof is lifted off. */
export const grip = (x: number, y: number, z: number): THREE.BufferGeometry =>
  slabUp([[-0.72, 0], [-0.67, 0.2], [-0.55, 0.32], [0.55, 0.32], [0.67, 0.2], [0.72, 0], [0.58, 0], [0.54, 0.13], [0.48, 0.19], [-0.48, 0.19], [-0.54, 0.13], [-0.58, 0]], 0.07, z).translate(x, y, 0);

/** The big automatic coupler: its head with the knuckle, and the shank behind it. Two of them meet at x. */
export function janney(kit: Car, x: number, y: number): void {
  const iron = paint('#6f6055');
  const cut = (points: Point[], tall: number) => slab(points.map(([d, z]): Point => [x + d, z]), y - tall, y + tall);
  kit.add(iron, cut([[-0.15, 1.05], [-1.3, 1.25], [-1.9, 0.6], [-1.9, -0.75], [-1.2, -1.2], [-0.5, -1.15], [0.35, -0.75], [0.1, -0.35], [-0.75, 0.1], [-0.75, 0.55]], 1.1));
  kit.add(paint('#54483f'), cut([[-0.75, 0.1], [-0.75, 0.75], [-0.2, 1], [0.25, 0.75], [0.2, 0.2]], 0.95));
  kit.add(iron, rod(0.24, 0.6, 'y', x - 0.75, y + 1.3, 0.3, 8), box(1.6, 1.3, 1.1, x - 2.5, y, 0));
}

/** The frame that carries the shank of such a coupler. */
export const yoke = (kit: Car, x: number, y: number): Car => kit.add(M.dark, box(0.7, 0.4, 2.7, x - 2.1, y + 1.45, 0), box(0.7, 0.4, 2.7, x - 2.1, y - 1.1, 0));

/** A row of slits in sheet metal: a drawing `wide` by `tall`. */
export function slits(wide: number, tall: number, count: number, color: string): HTMLCanvasElement {
  const pen = new FacePen(wide / 2, 0, tall, 18);
  pen.fill(-wide / 2, wide / 2, 0, tall, color);
  pen.louvre(-wide / 2 + 0.2, wide / 2 - 0.2, 0.2, tall - 0.2, count, shade(color, 0.42), shade(color, 1.08));
  return pen.canvas;
}
