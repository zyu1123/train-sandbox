import { type Assembly, bar, box, rod, shade } from '../../../../drawing/build';
import { paint } from '../../../../drawing/ink';
import { papered } from '../../../china/modern';
import { type BogieStyle, SidePen, slabUp } from '../../../kit';
import type { Point } from '../../kit/papered';

/**
 * What a GG1 runs on: two frames of cast steel that meet in the middle under the cab, each with three driving axles, and a guiding truck with two axles
 * before either of them. Every group finds its own way along the track. `x` runs from the middle of a group towards its end of the engine.
 */

const STEEL = '#4b5150';
const [DARK, LID] = [paint('#383d3c'), paint('#5d6462')];
const [LINE, HOLE, EDGE] = ['rgba(18, 22, 21, 0.8)', '#262b2a', shade(STEEL, 1.35)];
const WHEELS = ['#666a66', '#434847', '#383d3c'] as const;

/** The side of a frame: a plate on either side of the wheels, with one drawing for both. */
function plates(kit: Assembly, outline: readonly Point[], z: number, [low, high]: Point, draw: (pen: SidePen, at: (x: number) => number) => void): void {
  const xs = outline.map(([x]) => x);
  const [back, front] = [Math.min(...xs), Math.max(...xs)];
  const pen = new SidePen(front - back, low, high, false, 14);
  pen.fill(0, pen.width, low, high, STEEL);
  draw(pen, (x) => x - back);
  for (const s of [1, -1]) kit.paste(pen.canvas, papered(slabUp(outline, 0.24, s * z), (x, y) => [(x - back) / pen.width, (y - low) / (high - low)]));
}

/** The middle of a guiding truck stands so far behind the coupler; its axles, and the outline of its frame round both of them. */
const GUIDE = { axle: 7.62, wheel: 2.86 };
const GUIDE_FRAME: Point[] = [[11.2, 3.8], [11.05, 4.8], [10.6, 5.4], [10.1, 5.72], [5.5, 5.66], [3.9, 4.9], [2.8, 4.73], [-2.5, 4.78], [-4.5, 5.74], [-8.7, 5.72], [-10.2, 5.45], [-11.1, 4.9], [-11.25, 3.6], [-10.9, 1.5], [-9.75, 1.5], [-9.7, 4.1], [-9, 4.8], [-6.3, 4.8], [-5.6, 4.1], [-5.5, 1.5], [-4.7, 1.5], [-4.4, 2.6], [-2.6, 2.84], [3.8, 2.86], [4.6, 2.6], [5, 1.5], [5.5, 1.5], [5.5, 4.2], [6.2, 4.95], [8.8, 4.95], [9.5, 4.3], [9.55, 1.5], [10.4, 1.5]];

function guide(kit: Assembly, way: 1 | -1): void {
  const outline = way > 0 ? GUIDE_FRAME : GUIDE_FRAME.map(([x, h]): Point => [-x, h]).reverse();
  plates(kit, outline, 7.35, [1.4, 5.8], (pen, at) => {
    const place = (points: readonly Point[]): Point[] => points.map(([x, h]) => [at(way * x), h]);
    // the flanges along its edges, and holes that make it lighter
    pen.line(place([[11, 3.4], [10.8, 4.8], [10, 5.45], [5.5, 5.4], [3.8, 4.62], [-2.4, 4.52], [-4.6, 5.46], [-8.7, 5.46], [-10.1, 5.2], [-10.9, 4.6], [-11, 3.2]]), 0.12, EDGE);
    pen.line(place([[4.9, 1.8], [5.05, 4.3], [6, 5.25], [9, 5.25], [9.9, 4.5], [10.1, 1.8]]), 0.12, EDGE);
    pen.line(place([[-4.95, 1.8], [-5.15, 4.2], [-6.1, 5.1], [-9.1, 5.1], [-10.1, 4.3], [-10.3, 1.8]]), 0.12, EDGE);
    for (const e of [1, -1]) {
      pen.poly(place([[e * 4.35, 4.4], [e * 3.45, 4.1], [e * 3.5, 3.4], [e * 4.5, 3.35]]), HOLE);
      for (const x of [2.55, 1.85]) pen.disc(at(way * e * x), 3.8, 0.24, HOLE);
    }
    pen.round(at(-1), at(1), 3.3, 4.3, 0.4, shade(STEEL, 0.8));
  });
  kit.add(DARK, box(20.4, 1.3, 9, 0, 4.6, 0), box(1, 1, 14.2, way * 10.5, 4.6, 0), box(1, 1, 14.2, way * -10.5, 4.6, 0), box(3, 1.8, 14.2, 0, 3.9, 0));
  for (const s of [1, -1]) {
    for (const e of [1, -1]) {
      const x = e * GUIDE.axle;
      kit.add(DARK, box(3.4, 2.9, 1.3, x, 3.05, s * 6.75));
      kit.add(LID, rod(1.15, 0.5, 'z', x, GUIDE.wheel, s * 7.6, 18), rod(0.5, 0.3, 'z', x, GUIDE.wheel, s * 7.95, 6));
    }
    // the cylinder of the brake with its rod
    kit.add(LID, rod(0.62, 2.7, 'x', way * -1.7, 1.95, s * 7.35, 14), rod(0.72, 0.24, 'x', way * -0.45, 1.95, s * 7.35, 14), rod(0.72, 0.24, 'x', way * -2.95, 1.95, s * 7.35, 14));
    kit.add(LID, rod(0.18, 3.2, 'x', way * 1.2, 1.95, s * 7.35, 8)).add(DARK, box(1.4, 1.2, 0.4, way * -1.7, 2.6, s * 7));
  }
}

const DRIVERS = { axles: [13.02, 0, -13.02], wheel: 4.525 };
const DRIVERS_FRAME: Point[] = [[24.3, 7.45], [24.1, 6.4], [23, 5.7], [21.6, 5.35], [19.4, 5.5], [18, 4.9], [16.7, 3.6], [15.8, 3.4], [15.7, 2.55], [10.3, 2.55], [10.2, 3.4], [2.8, 3.4], [2.7, 2.55], [-2.7, 2.55], [-2.8, 3.4], [-10.2, 3.4], [-10.3, 2.55], [-15.7, 2.55], [-15.8, 3.4], [-16.7, 3.6], [-18, 4.6], [-21.8, 4.8], [-21.8, 7.45]];

function drivers(kit: Assembly, way: 1 | -1): void {
  const outline = way > 0 ? DRIVERS_FRAME : DRIVERS_FRAME.map(([x, h]): Point => [-x, h]).reverse();
  plates(kit, outline, 7.66, [2.45, 7.5], (pen, at) => {
    const place = (points: readonly Point[]): Point[] => points.map(([x, h]) => [at(way * x), h]);
    for (const c of DRIVERS.axles) {
      const off = (points: readonly Point[]): Point[] => place(points.map(([x, h]) => [c + x, h]));
      pen.poly(off([[-1.75, 3.1], [-1.75, 5.75], [-1.4, 6], [1.4, 6], [1.75, 5.75], [1.75, 3.1]]), HOLE);
      for (const e of [1, -1]) {
        // the ribs that go up from either side of the bearing, over holes between two wheels
        pen.poly(off([[e * 3.3, 4.9], [e * 4.4, 5.3], [e * 5.9, 5.3], [e * 6.3, 4.6], [e * 5.9, 4], [e * 3.9, 4]]), HOLE);
        pen.line(off([[e * 2.1, 3.2], [e * 2.5, 4], [e * 3.4, 5.1], [e * 5.3, 5.7]]), 0.34, EDGE);
        pen.line(off([[e * 2.4, 3], [e * 2.8, 3.9], [e * 3.7, 4.9], [e * 5.4, 5.45]]), 0.1, LINE);
        // the ends of the springs, and holes
        pen.disc(at(way * (c + e * 3.35)), 6.3, 0.75, LINE);
        pen.disc(at(way * (c + e * 3.35)), 6.3, 0.62, shade(STEEL, 1.15));
        pen.disc(at(way * (c + e * 0.85)), 6.85, 0.32, HOLE);
        pen.disc(at(way * (c + e * 5.75)), 6.3, 0.42, HOLE);
      }
      pen.line(off([[-2.1, 5.7], [-1.6, 6.3], [1.6, 6.3], [2.1, 5.7]]), 0.16, EDGE);
    }
  });
  // the motors between the wheels, and beams from side to side
  kit.add(DARK, box(42, 2.4, 8.6, way * 1, 6, 0));
  for (const x of [23.2, 6.5, -6.5, -20.8]) kit.add(DARK, box(1, 1.4, 14.9, way * x, 6.4, 0));
  for (const s of [1, -1]) {
    for (const x of DRIVERS.axles) {
      kit.add(DARK, box(3, 2.7, 0.9, x, 4.5, s * 7.7));
      kit.add(LID, rod(1.12, 0.4, 'z', x, DRIVERS.wheel, s * 8.2, 18), rod(0.3, 0.16, 'z', x, DRIVERS.wheel - 0.55, s * 8.42, 8));
    }
    kit.add(DARK, bar([way * 19.7, 6, s * 7.5], [way * 17.9, 1.2, s * 5.3], 0.34));
  }
}

const style = ({ axles, wheel }: { axles: number[]; wheel: number }, own: (kit: Assembly) => void): BogieStyle => ({ base: axles[0] - axles[axles.length - 1], axles, wheel, frame: 'none', wheels: WHEELS, own });
const pair = { axles: [GUIDE.axle, -GUIDE.axle], wheel: GUIDE.wheel };

/** The groups from end to end. */
export const WHEELS_GG1: BogieStyle[] = [style(pair, (kit) => guide(kit, 1)), style(DRIVERS, (kit) => drivers(kit, 1)), style(DRIVERS, (kit) => drivers(kit, -1)), style(pair, (kit) => guide(kit, -1))];
