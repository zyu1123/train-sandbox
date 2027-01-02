import { type Point, bar, box, rod } from '../../../drawing/build';
import { paint } from '../../../drawing/ink';
import { type Place, pipe, ribbed, tubes } from '../../china/modern';
import { type Car, RAISED, type Way, downOf, loft, prism } from '../../kit';

/**
 * The roof of a Ge 4/4 III. Two ridges stand along its edges, and all that carries current is in the trough between them.
 * d is the distance back from the front, a the one to the right.
 */

const SILVER = paint('#b3b8b9');
const FLOOR = paint('#878d8e');
const PLATES = paint('#c9cccb');
const BLACK = paint('#43484b');
const METAL = paint('#5c6265', 'bare');
const SHOE = paint('#4b4f52', 'bare');
const BAR = paint('#a9aeae', 'bare');
const GLAZE = paint('#4d4744');
const HORN = paint('#8f9595');
const PALE = paint('#dcdad2');

type Row = [d: number, y: number, a: number, b: number];

/** The ridges with the ears in which they end over the brow, the inner sides of them, and the floor, which is raised in the middle. */
function trough(kit: Car, at: (end: 1 | -1) => Place): void {
  const strip = (rows: readonly Row[], s: 1 | -1) => loft(rows.map(([d, y, a, b]) => {
    const [x] = at(1)(d, 0, 0);
    return s > 0 ? [[x, y, a], [x, y, b]] : [[x, y, -b], [x, y, -a]];
  }));
  /** The same at both ends, from the rear to the front. */
  const twofold = (rows: Row[]): Row[] => [...rows.map(([d, y, a, b]): Row => [102.5 - d, y, a, b]), ...[...rows].reverse()];
  const side = (rows: readonly (readonly [d: number, top: number, a: number])[], s: 1 | -1) => loft(rows.map(([d, top, a]) => {
    const [x] = at(1)(d, 0, 0);
    const wall: [number, number, number][] = [[x, top, s * a], [x, 22.34, s * 4.8]];
    return s > 0 ? wall : wall.reverse();
  }));
  for (const s of [1, -1] as const) {
    kit.add(SILVER, strip(twofold([[5.45, 21.93, 7.215, 4.8], [7.35, 22.34, 6.917, 4.8], [14.14, 23.81, 5.85, 5.34]]), s));
    kit.add(FLOOR, side([[95.15, 22.35, 4.81], [88.36, 23.81, 5.34], [14.14, 23.81, 5.34], [7.35, 22.35, 4.81]], s));
  }
  const floor: Row[] = [[97.05, 21.93, 4.8, -4.8], [95.15, 22.34, 4.8, -4.8], [62.2, 22.34, 4.8, -4.8], [61.3, 23.24, 5.13, -5.13], [46.4, 23.24, 5.13, -5.13], [45.5, 22.34, 4.8, -4.8], [7.35, 22.34, 4.8, -4.8], [5.45, 21.93, 4.8, -4.8]];
  kit.add(FLOOR, strip(floor, 1));
}

/** Where the joints of a pantograph are when it is up, as (d, y): the knee, the upper end of the rod that pushes it up, the end of the upper arm, which carries the head, and the height of the strips. And how high the end of that arm is when it is down. */
const UP = { knee: [30.69, 28.85], heel: [29.72, 29.83], tip: [21.77, 34.03], top: 34.95 } as const;
const FOLDED = 24.6;
/** What stays where it is: the shaft that the lower arm turns on, and the foot of that rod. */
const SHAFT = [24.1, 24.3] as const;
const FOOT = [20.39, 24.36] as const;

function pantograph(kit: Car, at: Place, way: Way): void {
  const { knee, heel, tip, top } = UP;
  for (const d of [19.4, 25.2]) {
    for (const a of [-3.2, 3.2]) kit.add(GLAZE, ...ribbed(at(d, 0, 0)[0], 22.3, 23.7, at(d, 0, a)[2], 0.55, 3));
  }
  kit.dear(RAISED, () => {
    for (const d of [19.4, 25.2]) kit.add(METAL, box(0.5, 0.36, 7.2, ...at(d, 23.82, 0)));
    for (const a of [-1.3, 1.3]) kit.add(METAL, box(6.3, 0.34, 0.4, ...at(22.3, 23.84, a)));
    kit.add(METAL, rod(0.36, 3.2, 'z', ...at(SHAFT[0], SHAFT[1], 0), 12), rod(0.2, 1, 'z', ...at(FOOT[0], FOOT[1], 0.5), 8));
    for (const a of [-1.2, 1.2]) kit.add(METAL, box(0.6, 0.7, 0.24, ...at(SHAFT[0], 24.15, a)));
    kit.add(METAL, box(0.5, 0.6, 0.24, ...at(FOOT[0], 24.1, 0.85)), box(2.6, 0.24, 0.4, ...at(21.6, 24.02, 0.85)));
  });
  const on = ([d, y]: readonly [number, number]): [number, number] => [at(d, 0, 0)[0], y];
  const own = { shaft: on(SHAFT), knee: on(knee), tip: on(tip) };
  // the lower arm with the rod behind it, and the upper one with a thin rod that keeps the head level
  kit.arm(way, { ...own, down: downOf(own, 3, FOLDED), rod: { foot: at(FOOT[0], FOOT[1], 0.5), holds: at(heel[0], heel[1], 0.5), thick: 0.26 } }, METAL, {
    lower: (one) => void one.add(METAL, ...tubes([at(...SHAFT, 0), at(...knee, 0)], 0.3), rod(0.26, 1.5, 'z', ...at(...knee, 0), 10)),
    upper: (one) => void one.add(METAL, bar(at(knee[0], knee[1], 0.5), at(heel[0], heel[1], 0.5), 0.3), ...tubes([at(...knee, 0), at(...tip, 0)], 0.22), bar(at(knee[0] - 0.8, knee[1], -0.45), at(tip[0] - 0.9, tip[1] - 0.4, -0.45), 0.13)),
    head: (one) => {
      one.add(METAL, rod(0.16, 4.6, 'z', ...at(tip[0], tip[1], 0), 8));
      for (const s of [-1, 1]) one.add(METAL, box(3.1, 0.18, 0.24, ...at(20.5, tip[1] + (top - tip[1]) * 0.45, s * 2.2)), box(0.24, (top - tip[1]) * 0.6, 0.24, ...at(tip[0], tip[1] + (top - tip[1]) * 0.24, s * 2.2)));
      for (const d of [19.1, 21.85]) {
        one.add(SHOE, box(0.34, 0.26, 7.6, ...at(d, top - 0.13, 0)));
        for (const s of [-1, 1]) {
          one.add(SHOE, ...pipe([[3.75, 0], [4.3, 0.16], [4.72, 0.5], [4.9, 0.98]].map(([a, down]) => at(d, top - 0.13 - down, s * a)), 0.2));
          one.add(METAL, box(0.2, (top - tip[1]) * 0.45, 0.24, ...at(d, top - 0.2 - (top - tip[1]) * 0.22, s * 2.2)));
        }
      }
    },
  });
}

/** The bar that joins the two pantographs on its posts, the main switch, the horns and the boxes between them. */
function current(kit: Car, at: Place): void {
  const stand = (d: number, a: number, foot: number, top: number, r = 0.42): void => {
    const [x, , z] = at(d, 0, a);
    kit.add(GLAZE, ...ribbed(x, foot, top, z, r, 4));
  };
  const line: Point[] = [at(24.6, 24.2, -3.3), at(36.1, 24.25, -3.7), at(37.3, 25.15, -3.7), at(65.2, 25.15, -3.7), at(66.4, 24.25, -3.7), at(77.9, 24.2, -3.3)];
  kit.add(BAR, ...pipe(line, 0.26));
  for (const [d, foot] of [[38.55, 22.3], [47.05, 23.2], [48.48, 23.2], [49.97, 23.2], [60.4, 23.2], [64.4, 22.3]]) stand(d, -3.7, foot, 25.05);
  // the switch lies across the trough with a coil on it, joined to the bar and to the lead-in of the transformer
  kit.add(BLACK, box(4.5, 2.3, 2.55, ...at(43.05, 23.4, -1.48)), box(1.9, 1.6, 1.7, ...at(43.05, 23.1, 0.95)));
  for (let i = 0; i < 6; i++) kit.add(HORN, rod(0.34, 0.2, 'x', ...at(42.2 + i * 0.4, 24.88, -1.48), 12));
  kit.add(HORN, rod(0.16, 2.6, 'x', ...at(43.2, 24.88, -1.48), 8));
  for (const d of [41.95, 44.45]) kit.add(HORN, box(0.2, 0.6, 0.24, ...at(d, 24.72, -1.48)));
  kit.add(BAR, ...pipe([at(41.95, 24.95, -1.48), at(41.2, 25.1, -2.6), at(40.6, 25.12, -3.7)], 0.16), ...pipe([at(44.45, 24.9, -1.48), at(48, 24.75, 0.8), at(52.6, 24.55, 3.4)], 0.16));
  kit.add(GLAZE, rod(0.55, 2.7, 'x', ...at(53.75, 24.45, 3.4), 12), ...[52.9, 53.6, 54.3].map((d) => rod(0.78, 0.26, 'x', ...at(d, 24.45, 3.4), 14)));
  for (const d of [53.35, 54.14]) stand(d, 3.4, 23.2, 24.2, 0.32);
  kit.add(PALE, rod(1, 0.3, 'y', ...at(63, 24.05, 0.4), 18)).add(BLACK, rod(0.5, 1.7, 'y', ...at(63, 23.1, 0.4), 12));
  for (const [d, a, way] of [[38.55, 4.1, 1], [64.85, -4, -1]]) {
    // two trumpets side by side, blowing outwards along the roof
    for (const by of [-0.42, 0.42]) kit.add(HORN, rod(0.12, 1.9, 'x', ...at(d - way * by * 0.6, 23.4, a + by), 10, 0.36));
    kit.add(HORN, box(0.6, 1, 1.3, ...at(d, 22.85, a)));
  }
  kit.add(PLATES, box(3.5, 0.7, 1.3, ...at(33.65, 22.65, -3.55)), box(3.6, 0.7, 1.3, ...at(69, 22.65, 3.25)));
}

export function roof(kit: Car, at: (end: 1 | -1) => Place): void {
  trough(kit, at);
  pantograph(kit, at(1), 'back');
  pantograph(kit, at(-1), 'ahead');
  current(kit, at(1));
  // plates to walk on beside the pantographs, which are bent down over the edge of the roof
  const over = [[6.42, 23.24], [5.98, 23.97], [5.1, 23.97], [5.1, 23.78], [5.84, 23.78], [6.26, 23.18]] as const;
  for (const end of [1, -1] as const) {
    const [x0, x1] = [at(end)(24.3, 0, 0)[0], at(end)(18, 0, 0)[0]].sort((a, b) => a - b);
    kit.add(PLATES, prism(over, x0, x1), prism([...over].reverse().map(([z, y]) => [-z, y] as const), x0, x1));
  }
  // an aerial on the slope over the first cab, and a knob behind it
  const front = at(1);
  kit.add(HORN, rod(0.36, 1.1, 'y', ...front(7, 22.75, -0.2), 14)).add(PALE, rod(0.22, 1.3, 'y', ...front(12.6, 22.95, -2), 12), rod(0.62, 0.2, 'y', ...front(12.6, 22.42, -2), 12));
}
