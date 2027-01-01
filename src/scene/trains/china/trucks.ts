import { type Assembly, bar, box, rod } from '../../drawing/build';
import { type Paint, paint } from '../../drawing/ink';
import { type BogieStyle, M, slab, slabUp } from '../kit';
import type { Point, Spot } from './shell';

/**
 * The trucks under the big Chinese diesels, with three driven axles each, after
 * straight photographs of one of a DF4B and one of a DF11, whose wheels give
 * the scale. Places are told by `v`, the distance from the middle of the truck
 * towards its cab, the height, and the distance `a` from the centre line. Both
 * sides are alike, and so are both trucks: `way` turns one round for the rear.
 */

const WHEEL = 3.28;
const FRAME = paint('#6f7983');
const DARK = paint('#454a50');
/** The dampers under a DF11 are painted blue. */
const BLUE = paint('#43506a');

/** One side of a truck. */
export class Flank {
  constructor(
    private readonly kit: Assembly,
    private readonly way: 1 | -1,
    private readonly s: 1 | -1,
  ) {}

  private at([v, h, a]: Spot): Spot {
    return [v * this.way, h, a * this.s];
  }

  /** An outline of (v, height) as thick as from a0 to a1. */
  plate(coat: Paint, line: readonly Point[], a0: number, a1: number): this {
    this.kit.add(coat, slabUp(line.map(([v, h]) => [v * this.way, h]), (a1 - a0) / 2, (this.s * (a0 + a1)) / 2));
    return this;
  }

  /** An outline of (v, a) seen from above, between two heights. */
  shelf(coat: Paint, line: readonly Point[], h0: number, h1: number): this {
    this.kit.add(coat, slab(line.map(([v, a]) => [v * this.way, a * this.s]), h0, h1));
    return this;
  }

  block(coat: Paint, [v0, v1]: Point, [h0, h1]: Point, [a0, a1]: Point): this {
    const [x, y, z] = this.at([(v0 + v1) / 2, (h0 + h1) / 2, (a0 + a1) / 2]);
    this.kit.add(coat, box(Math.abs(v1 - v0), h1 - h0, a1 - a0, x, y, z));
    return this;
  }

  /** A cylinder round a point; one that points outwards may taper to `tip`. */
  round(coat: Paint, r: number, long: number, axis: 'x' | 'y' | 'z', at: Spot, tip = r, sides = 16): this {
    const out = axis !== 'z' || this.s > 0;
    this.kit.add(coat, rod(out ? r : tip, long, axis, ...this.at(at), sides, out ? tip : r));
    return this;
  }

  line(coat: Paint, thick: number, ...points: Spot[]): this {
    this.kit.add(coat, ...points.slice(1).map((to, i) => bar(this.at(points[i]), this.at(to), thick)));
    return this;
  }

  /** A coil spring between two heights. */
  coil(v: number, a: number, h0: number, h1: number, r: number, turns = 4): this {
    this.round(DARK, r * 0.74, h1 - h0, 'y', [v, (h0 + h1) / 2, a], undefined, 10);
    const step = (h1 - h0) / turns;
    for (let i = 0; i < turns; i++) this.round(FRAME, r, step * 0.56, 'y', [v, h0 + (i + 0.5) * step, a], undefined, 14);
    return this;
  }

  /** An upright damper: the wide sleeve above, the tube below, and an eye at either end. */
  damper(v: number, a: number, h0: number, h1: number, r = 0.35, coat = DARK): this {
    const [low, high] = [h0 + 0.35, h1 - 0.35];
    const joint = low + (high - low) * 0.4;
    this.round(coat, r * 0.86, joint - low, 'y', [v, (low + joint) / 2, a], undefined, 12);
    this.round(coat, r, high - joint, 'y', [v, (joint + high) / 2, a], undefined, 12);
    return this.round(DARK, 0.17, h1 - h0, 'y', [v, (h0 + h1) / 2, a], undefined, 8);
  }

  /** A brake cylinder that lies along the frame. */
  cylinder(v0: number, v1: number, h: number, a: number, r: number): this {
    this.round(FRAME, r, Math.abs(v1 - v0), 'x', [(v0 + v1) / 2, h, a]);
    for (const v of [v0, v1]) this.round(FRAME, r + 0.08, 0.2, 'x', [v, h, a]);
    return this;
  }
}

/** The box round the end of an axle and what holds it, by the distance `u` from the axle towards the higher of its two springs. */
interface Box {
  casting: Point[];
  /** The leg of the frame that guides it, and the post on the other side that stands on the lower spring. */
  leg: Point[];
  post: Point[];
  /** Where the springs stand: their distance and between which heights. */
  low: Spot;
  high: Spot;
}

const SPRING = 0.75;

function axle(f: Flank, at: number, to: 1 | -1, { casting, leg, post, low, high }: Box): void {
  const line = (points: Point[]): Point[] => points.map(([u, h]) => [at + to * u, h]);
  f.plate(FRAME, line(casting), 6.2, 7.2).plate(FRAME, line(leg), 6.3, 7.5).plate(FRAME, line(post), 6.3, 7.5);
  for (const [u, h0, h1] of [low, high]) f.coil(at + to * u, 7, h0, h1, SPRING);
}

/** Motors between the wheels, each from one place to another, and cross beams. */
function inside(kit: Assembly, base: number, end: number, motors: Point[]): void {
  for (const [v0, v1] of motors) kit.add(M.dark, box(v1 - v0, 3.6, 8.2, (v0 + v1) / 2, 3.5, 0));
  for (const v of [-1, 1]) kit.add(M.dark, box(end - base - 1.8, 2.2, 8.2, v * (end + base + 1.4) * 0.5, 4.9, 0));
  for (const v of [-end, -base * 0.5, base * 0.5, end]) kit.add(FRAME, box(1, 1.2, 12.4, v, 6.1, 0));
}

const BOX4: Box = {
  casting: [[1.16, 2.86], [2.7, 2.83], [2.28, 2.68], [1.43, 1.87], [1.03, 2.06], [0.52, 1.85], [0.03, 1.42], [-0.44, 1.18], [-1.58, 1.19], [-2.47, 1.73], [-2.5, 1.85], [-1.28, 1.84], [-1.27, 3.7], [-1.45, 4.56], [-1.07, 4.56], [-0.72, 4.85], [0.09, 4.5], [0.58, 4.37], [1, 4.01]],
  leg: [[2.96, 5.3], [2.96, 3.41], [2.72, 2.9], [2.27, 2.6], [2.27, 1.93], [3.03, 1.93], [3.68, 2.62], [3.78, 3.03], [4.03, 4.45], [4.05, 5.3]],
  post: [[-3.22, 5.3], [-3.22, 4.38], [-2.22, 4.38], [-2.22, 3.88], [-1.56, 3.88], [-1.4, 5.3]],
  low: [-1.88, 1.85, 3.88],
  high: [1.97, 2.85, 5.2],
};

function truck4(kit: Assembly, way: 1 | -1): void {
  for (const s of [1, -1] as const) {
    const f = new Flank(kit, way, s);
    f.plate(FRAME, [[16.6, 6.77], [12.1, 7.35], [-12.1, 7.35], [-16.6, 6.84], [-16.7, 5.26], [16.7, 5.26]], 5.9, 7.2);
    f.block(FRAME, [-7.4, -4], [4.46, 5.3], [6.3, 7.5]).line(M.steel, 0.16, [14.4, 5.47, 7.3], [-11.9, 5.47, 7.3]);
    for (const [v, to] of [[11.25, -1], [0, -1], [-11.25, 1]] as const) {
      axle(f, v, to, BOX4);
      f.round(FRAME, 0.94, 0.6, 'z', [v, WHEEL, 7.45], undefined, 20);
      if (!v) {
        f.round(FRAME, 0.34, 0.7, 'z', [v, WHEEL, 8], undefined, 12);
        continue;
      }
      f.round(FRAME, 0.94, 0.42, 'z', [v, WHEEL, 7.94], 0.55, 20);
      f.block(FRAME, [v - 0.5, v + 0.5], [6.6, 6.82], [7.1, 8.95]).block(FRAME, [v - 1, v + 0.6], [3.78, 3.96], [7.1, 8.9]);
      f.damper(v, 8.5, 3.9, 7.05, 0.38);
    }
    // the rod that pulls the body: a fork round a pin on an arm of the frame, and an eye behind the bracket of the body
    f.shelf(FRAME, [[8.4, 7.3], [7, 7.3], [5.75, 8.7], [5.8, 9.45], [6.7, 9.6]], 4.32, 4.8);
    for (const h of [4.06, 4.82]) f.shelf(FRAME, [[6.6, 9.65], [7, 9.2], [6.6, 8.55], [5.2, 8.55], [4.7, 8.75], [4.7, 9.25], [5.2, 9.65]], h, h + 0.24);
    f.block(FRAME, [4.6, 5.5], [4.06, 5.06], [8.65, 9.3]).round(FRAME, 0.4, 1.2, 'y', [6.25, 4.58, 9.1]);
    f.round(FRAME, 0.29, 4.6, 'x', [2.6, 4.57, 8.95], undefined, 12).round(FRAME, 0.55, 0.7, 'z', [0.2, 4.57, 8.9]);
    // brake cylinders before the slots through which their rods go
    for (const [v0, v1] of [[-5.3, -7.4], [-16.4, -18.55]]) {
      f.cylinder(v0, v1, 6.3, 8.4, 0.6).round(M.bright, 0.18, 0.7, 'x', [v0 + 0.4, 6.3, 8.4], undefined, 8);
      f.block(FRAME, [v0 - 0.3, v1 + 0.3], [5.95, 6.65], [7.1, 8]).block(DARK, [v0 + 0.2, v0 + 1.6], [6.1, 6.5], [7.1, 7.24]);
    }
    f.block(DARK, [14.9, 16.2], [6.1, 6.5], [7.1, 7.24]);
    f.line(DARK, 0.3, [-4.24, 5.2, 6], [-3.84, 2.6, 6], [-4.12, 0.93, 6]);
    f.line(M.steel, 0.13, [4.35, 7.3, 8.4], [4.17, 4, 8.6], [3.53, 2.75, 8.6], [2, 2.4, 8.5], [0.4, 3.25, 8.4]);
  }
  inside(kit, 11.25, 16.4, [[-8.55, -2.7], [2.7, 8.55]]);
}

const BOX11: Box = {
  casting: [[1.38, 3.17], [2.7, 3.15], [1.64, 2.34], [0.93, 2.3], [0.39, 1.52], [0.06, 1.32], [-1.66, 1.3], [-2.12, 1.49], [-2.8, 1.98], [-1.47, 1.96], [-1.28, 2.33], [-1.27, 3.28], [-1.33, 3.64], [-1.69, 3.95], [-1.68, 4.1], [-1.15, 4.31], [-0.48, 4.41], [0.67, 4.39], [0.96, 4.14], [1.16, 3.78], [1.27, 3.29]],
  leg: [[3.08, 5.1], [3.06, 3.38], [2.9, 3.18], [2.54, 2.83], [2.54, 2.32], [3.31, 2.29], [3.9, 2.92], [3.96, 3.34], [4.2, 5.1]],
  post: [[-3.39, 5.1], [-3.39, 4.1], [-2.45, 4.08], [-2.44, 3.58], [-1.78, 3.58], [-1.75, 5.1]],
  low: [-2.05, 1.95, 3.58],
  high: [2.15, 3.15, 5.05],
};

function truck11(kit: Assembly, way: 1 | -1): void {
  for (const s of [1, -1] as const) {
    const f = new Flank(kit, way, s);
    f.plate(FRAME, [[18.5, 6.2], [15.9, 6.72], [13, 7.05], [11, 7.2], [-11, 7.2], [-13.1, 6.9], [-20.3, 6.5], [-20.3, 5.5], [-19.2, 5.5], [-18.2, 5.05], [18.5, 5.05]], 5.9, 7.2);
    f.line(M.steel, 0.16, [16, 5.2, 7.3], [-18, 5.2, 7.3], [-19, 5.8, 7.3], [-20.3, 5.85, 7.3]);
    for (const [v, to] of [[12.5, -1], [0, -1], [-12.5, 1]] as const) {
      axle(f, v, to, BOX11);
      f.round(FRAME, 1, 0.5, 'z', [v, 3.33, 7.35], undefined, 20).round(FRAME, 0.94, 0.5, 'z', [v, 3.33, 7.8], 0.66, 20);
      if (!v) continue;
      f.damper(v + 0.1, 8.3, 4.2, 7.1, 0.35, BLUE).block(FRAME, [v - 0.55, v + 0.65], [4.05, 4.6], [7.1, 8.15]).block(FRAME, [v - 0.55, v + 0.65], [6.6, 7], [7.1, 8.05]);
    }
    f.shelf(FRAME, [[8.6, 7.3], [7.2, 7.3], [6.4, 8.6], [6.4, 9.5], [7.4, 9.5]], 4, 4.5);
    for (const h of [3.76, 4.52]) f.shelf(FRAME, [[7.3, 9.6], [7.65, 9.1], [7.3, 8.5], [5.8, 8.5], [5.3, 8.7], [5.3, 9.2], [5.8, 9.6]], h, h + 0.24);
    f.block(FRAME, [5.2, 6], [3.78, 4.74], [8.6, 9.25]).round(FRAME, 0.42, 1.25, 'y', [6.87, 4.25, 9.05]);
    f.round(FRAME, 0.26, 5, 'x', [2.9, 4.24, 8.9], undefined, 12).round(FRAME, 0.55, 0.7, 'z', [0.3, 4.24, 8.9]);
    // short dampers between the frame and the body, and one that lies along it against the yawing
    for (const v of [9.08, -4.72]) f.damper(v, 8.3, 5.8, 7.3, 0.31, BLUE).block(FRAME, [v - 0.6, v + 0.6], [5.3, 5.8], [7.1, 8.7]);
    f.round(BLUE, 0.33, 3.4, 'x', [-7.7, 6.35, 8.7], undefined, 12).round(DARK, 0.29, 0.9, 'y', [-5.55, 6.35, 8.7], undefined, 10).block(FRAME, [-5.85, -5.25], [6.2, 6.5], [7.1, 8.5]);
    // the brakes between the wheels, and a little tank for air
    f.block(FRAME, [-3.4, -4.4], [1.9, 4.8], [6.2, 7.2]).block(FRAME, [-4.4, -6], [3.3, 4.8], [6.2, 7.1]).block(DARK, [-4.8, -5.7], [3.45, 4.15], [7, 7.13]).block(FRAME, [-6, -6.95], [1.9, 4.5], [6.2, 7.2]);
    f.round(FRAME, 0.52, 1.5, 'x', [-5.2, 2.65, 7]).block(FRAME, [7.4, 8.3], [1.9, 3.75], [6.2, 7.2]).round(FRAME, 0.45, 0.7, 'x', [7.1, 2.65, 7]);
    f.block(FRAME, [-15.45, -16.5], [2, 5.1], [6.2, 7.2]).round(FRAME, 0.45, 0.7, 'x', [-16.85, 2.65, 7]);
    f.round(FRAME, 0.56, 1.35, 'y', [14.6, 5.8, 8]).round(DARK, 0.14, 0.8, 'y', [14.6, 6.8, 8], undefined, 8);
  }
  // one can look through between the first and the second axle
  inside(kit, 12.5, 17.9, way > 0 ? [[-9.5, -3], [6.9, 9.5]] : [[-9.5, -6.9], [3, 9.5]]);
}

/** Those of the front and of the rear, under a DF4B and under a DF11 and its kin. */
const style = (arm: number, own: (kit: Assembly) => void): BogieStyle => ({ base: arm * 2, wheel: WHEEL, frame: 'none', axles: [arm, 0, -arm], own });
export const TRUCKS4: BogieStyle[] = [style(11.25, (kit) => truck4(kit, 1)), style(11.25, (kit) => truck4(kit, -1))];
export const TRUCKS11: BogieStyle[] = [style(12.5, (kit) => truck11(kit, 1)), style(12.5, (kit) => truck11(kit, -1))];
