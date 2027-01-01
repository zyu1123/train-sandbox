import { box, pipe } from '../../../../drawing/build';
import { paint } from '../../../../drawing/ink';
import type { Car } from '../../../kit';
import { type Look, type Spot, WHITE } from './sd70-shape';

/** The railings along both walkways of an SD70ACe. Up to the cab the way leads over boxes, and the rail climbs with it. */

const TOP = 17.5;
const FOOT = 10.7;

/** What stands on one side: the posts beside the hood and those on the boxes, and the line of the rail as (x, y). */
interface Railing {
  posts: readonly number[];
  raised: readonly number[];
  /** The top of the boxes, and of the rail over them. */
  from: number;
  to: number;
  line: readonly (readonly [number, number])[];
}

const RIGHT: Railing = {
  posts: [-60.7, -54.71, -48.62, -42.57, -34.92, -26.69, -20.62, -12.93, -5.32, 2.38, 9.97, 17.61],
  raised: [26.83, 32.12, 37.99],
  from: 16.6,
  to: 22.6,
  line: [[-60.7, TOP], [20.1, TOP], [25.1, 22.6], [39.7, 22.6]],
};
const LEFT: Railing = {
  posts: [-60.45, -54.73, -49.02, -41.48, -33.93, -26.39, -18.85, -11.31, -3.77, 3.78, 11.32],
  raised: [15.93, 23.4, 30.67, 38.01],
  from: 21.7,
  to: 27.05,
  line: [[-60.45, TOP], [11.9, TOP], [12.9, 18.3], [12.9, 26.2], [13.7, 27.05], [39.7, 27.05]],
};

export function railings(kit: Car, p: Look): void {
  const [rail, post] = [paint(p.rail, 'bare'), paint(p.post, 'bare')];
  for (const [s, { posts, raised, from, to, line }] of [[1, RIGHT], [-1, LEFT]] as const) {
    for (const x of posts) kit.add(post, box(0.28, TOP - FOOT, 0.26, x, (TOP + FOOT) / 2, s * 9.78), box(0.46, 0.9, 0.16, x, 11.1, s * 9.68));
    for (const x of raised) kit.add(post, box(0.28, to - from, 0.26, x, (to + from) / 2, s * 9.3), box(0.46, 0.8, 0.46, x, from + 0.35, s * 9.2));
    // over the boxes it runs a little further in
    const spot = ([x, y]: readonly [number, number]): Spot => [x, y, s * (y > TOP + 1 ? 9.3 : 9.78)];
    kit.add(rail, ...pipe(line.map(spot), 0.24));
    // at the rear it comes down beside the steps
    const x = line[0][0];
    kit.add(WHITE, ...pipe([[x + 0.1, TOP, s * 9.78], [x - 1.1, TOP, s * 9.78], [x - 1.65, 16.9, s * 9.78], [x - 1.65, 13, s * 9.78], [-62.35, 11.6, s * 9.76], [-62.2, 5.5, s * 9.74], [-62.2, 5.4, s * 9.3]], 0.24));
  }
}
