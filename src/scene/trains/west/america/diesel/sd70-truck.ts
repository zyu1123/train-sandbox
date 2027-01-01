import { type Assembly, box } from '../../../../drawing/build';
import { paint } from '../../../../drawing/ink';
import type { Point } from '../../../china/shell';
import { Flank } from '../../../china/trucks';
import { type BogieStyle, M } from '../../../kit';
import { LOOKS } from './sd70-shape';

/**
 * The trucks of an SD70ACe, whose outer axles turn into the curves, measured on
 * the right rear one of 9004. Places are told by the distance from the middle
 * axle towards the end of the engine, the height, and the distance from the
 * centre line.
 */

const WHEEL = 3.33;
const AXLES = [12.69, 0, -13.35];

/** The side of the frame, humped at both ends and cut out over the axles, and the ends of it that hang down. */
const FRAME: Point[] = [
  [13, 6.05], [10.8, 5.6], [9.1, 6.3], [8.3, 6.35], [7.3, 5.85], [1.7, 6.3], [-3.3, 6.1], [-10.1, 6.35], [-10.95, 7.15], [-16, 7.2], [-16.7, 6.25], [-18.6, 6.25],
  [-18.85, 4.95], [-18.55, 3.9], [-17.4, 3.86], [-17.3, 4.45], [-16.8, 4.88], [-12.2, 4.83], [-11.55, 4.44], [-4.3, 4.38], [-2.9, 4.8], [0.8, 4.74], [1.9, 4.26], [9.85, 4.3], [10.75, 4.83], [13, 4.85],
];
const OUTER_END: Point[] = [[15.1, 7.05], [13, 7.1], [13, 4.75], [14, 4.7], [14.05, 4.15], [15.1, 4.1]];

/** The box round the end of an axle, by the distance from it. */
const CASTING: Point[] = [[1.5, 3.95], [0.85, 4.05], [0.6, 4.65], [-0.6, 4.65], [-0.85, 4.05], [-1.5, 3.95], [-1.45, 2.75], [-1.1, 2.3], [1.1, 2.3], [1.45, 2.75]];

function truck(kit: Assembly, way: 1 | -1, coat: string): void {
  const [frame, dark, light] = [paint(coat), paint('#5c5853'), paint('#9d9388')];
  for (const s of [1, -1] as const) {
    const f = new Flank(kit, way, s);
    f.plate(frame, FRAME, 6.1, 7.2).plate(frame, OUTER_END, 6.1, 7.15);
    for (const v of AXLES) {
      f.plate(frame, CASTING.map(([u, h]): Point => [v + u, h]), 6.4, 7.45).round(dark, 1.02, 0.3, 'z', [v, WHEEL, 7.5], undefined, 18);
      f.round(dark, 0.5, 1.6, 'z', [v, WHEEL, 5.9], undefined, 10).round(light, 0.66, 0.5, 'z', [v, WHEEL, 7.62], undefined, 14).block(frame, [v - 1.35, v + 1.35], [2.05, 2.3], [6.5, 7.6]);
    }
    // brackets hang from the frame, and rods between dampers hold the axles to them
    for (const [v0, v1, h] of [[7.7, 8.6, 5], [-5.4, -4.4, 5.2]]) f.block(frame, [v0, v1], [2.83, h], [6.6, 7.65]);
    f.round(light, 0.33, 2.2, 'x', [5.85, 3.38, 7.35], undefined, 12).round(frame, 0.2, 7, 'x', [4.9, 3.38, 7.35], undefined, 8).block(frame, [4, 4.9], [2.7, 4], [6.6, 7.6]);
    f.round(light, 0.33, 2.2, 'x', [-7.2, 3.45, 7.35], undefined, 12).round(frame, 0.2, 7.4, 'x', [-8.6, 3.4, 7.35], undefined, 8).block(frame, [-8.95, -8.15], [2.9, 4.1], [6.6, 7.6]);
    f.round(frame, 0.2, 3.4, 'x', [10.2, 3.3, 7.3], undefined, 8);
    // upright dampers at both ends
    for (const [v, h] of [[14.25, 6.2], [-15.1, 6.25]]) f.damper(v, 7.95, 3.3, h, 0.36, frame).block(frame, [v - 0.45, v + 0.45], [h - 0.35, h + 0.05], [7, 8.2]).block(frame, [v - 0.4, v + 0.4], [3.2, 3.6], [6.6, 8.2]);
    // brake cylinders on the frame, with the pipe that feeds them
    for (const [v0, v1, h, r] of [[13.75, 10.85, 6.45, 0.56], [0.3, -1.95, 6.66, 0.68]]) {
      f.round(frame, r, v0 - v1, 'x', [(v0 + v1) / 2, h, 7.75], undefined, 18).round(frame, r * 0.8, 0.6, 'x', [v1 - 0.3, h, 7.75], undefined, 12).round(M.bright, 0.16, 1.3, 'x', [v1 - 0.9, h, 7.75], undefined, 8);
      f.block(frame, [v0 - 0.3, v1 + 0.3], [h - r - 0.35, h - r + 0.3], [6.9, 7.9]);
    }
    f.line(M.steel, 0.14, [13.4, 7.05, 8.1], [10.8, 6.9, 8.1], [9, 6.5, 7.6], [6.9, 6.35, 7.4], [0.3, 6.7, 7.9]);
    // the body rests on stacks of rubber
    for (const v of [5.6, -7.3]) f.block(dark, [v - 1.35, v + 1.35], [7.62, 7.9], [4.4, 7.1]).block(dark, [v - 1.3, v + 1.3], [6, 6.45], [4.6, 7]);
    for (const v of [5.6, -7.3]) for (const h of [6.6, 6.92, 7.24, 7.52]) f.round(paint('#4d4b48'), 1.12, 0.2, 'y', [v, h, 5.9], undefined, 16);
    for (const v of [5.6, -7.3]) f.round(dark, 0.95, 1.4, 'y', [v, 7, 5.9], undefined, 12);
  }
  for (const [v0, v1] of [[8.8, 2.2], [-3.4, -9.6]]) kit.add(M.dark, box(v0 - v1, 3.6, 8.2, (way * (v0 + v1)) / 2, 3.5, 0));
  for (const v of [14.2, 6, -7, -17.6]) kit.add(dark, box(1.6, 1.2, 12.4, way * v, 5.4, 0));
}

/** The two trucks of an engine, front and rear, which mirror each other. */
const styles = (coat: string): BogieStyle[] =>
  ([1, -1] as const).map((way) => ({ base: 26, wheel: WHEEL, frame: 'none', axles: AXLES.map((v) => way * v), wheels: ['#968e84', '#6d655e', '#58524d'], own: (kit) => truck(kit, way, coat) }));

export const TRUCKS_70: Record<string, BogieStyle[]> = { yellow: styles(LOOKS.yellow.truck), orange: styles(LOOKS.orange.truck) };
