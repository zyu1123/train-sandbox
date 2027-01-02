import { type Point, bar, box, pipe, rod, shade } from '../../../drawing/build';
import { type Paint, paint } from '../../../drawing/ink';
import { loop } from '../../china/gear';
import { type Place, papered, tubes } from '../../china/modern';
import { type Car, FacePen, M, RAISED, type Way, downOf, loft, tapered } from '../../kit';

/** What stands on the roof of a class 103: the hood over the resistors of the brake, the two pantographs, and what joins them. */

const SLATE = '#5b666e';
const HOOD = paint(SLATE);
const OXIDE = paint('#84403b');
const GLAZE = paint('#4d4441');
const ARM = paint('#743a37', 'bare');
const SHOE = paint('#4b4f52', 'bare');
const LOOP = paint('#d8cba6', 'bare');
const BAR = paint('#8b4640', 'bare');
const GREY = paint('#8d938f');

/** The hood: where it stands on the roof and how far its flat top reaches, as distances back from the first cab, and half the width of each. */
const FOOT = [35, 86.9, 6.87, 23.86] as const;
const TOP = [43.8, 78.1, 5, 26.15] as const;

function hood(kit: Car, at: Place): void {
  const plan = ([d0, d1, half]: readonly [number, number, number, number]): [number, number][] =>
    ([[d0, half], [d0, -half], [d1, -half], [d1, half]] as const).map(([d, a]) => [at(d, 0, 0)[0], a]);
  kit.add(HOOD, tapered(plan(FOOT), plan(TOP), FOOT[3], TOP[3]), tapered(plan(TOP), plan([44.4, 77.5, 0.6, 0]), TOP[3], 26.35));

  // five shutters in each of its long sides
  const high = Math.hypot(FOOT[2] - TOP[2], TOP[3] - FOOT[3]);
  const [from, to] = [at(78, 0, 0)[0], at(44, 0, 0)[0]];
  const pen = new FacePen((to - from) / 2, 0, high, 14);
  pen.fill(-17, 17, 0, high, SLATE);
  for (let i = 0; i < 5; i++) {
    const x = -13.35 + i * 6.68;
    const edge = (grow: number): [number, number][] => [[x - 2.6 - grow, 0.75 - grow], [x + 2.6 + grow, 0.75 - grow], [x + 2.15 + grow, 2.3 + grow], [x - 2.15 - grow, 2.3 + grow]];
    pen.poly(edge(0.22), shade(SLATE, 1.35));
    pen.poly(edge(0.08), shade(SLATE, 0.62));
    pen.poly(edge(-0.08), shade(SLATE, 0.86));
  }
  const out = 0.03;
  for (const s of [1, -1]) {
    const row = (half: number, y: number): [number, number, number][] => {
      const line: [number, number, number][] = [[from, y + out, s * (half + out)], [to, y + out, s * (half + out)]];
      return s > 0 ? line : line.reverse();
    };
    kit.paste(pen.canvas, papered(loft([row(TOP[2], TOP[3]), row(FOOT[2], FOOT[3])]), (x, y) => [0.5 + (s * (x - (from + to) / 2)) / (to - from), (y - out - FOOT[3]) / (TOP[3] - FOOT[3])]));
  }
}

/** A brown insulator on a red foot, with a red cap on it, from the roof at `foot` up to `top`. */
function insulator(kit: Car, [x, foot, z]: Point, top: number, r = 0.72, cap: Paint = OXIDE): void {
  const [low, high] = [foot + (top - foot) * 0.2, top - (top - foot) * 0.32];
  const step = (high - low) / 3;
  kit.add(cap, rod(r * 0.62, low - foot + 0.2, 'y', x, (foot + low) / 2 - 0.1, z, 10, r * 0.45), rod(r * 0.46, top - high, 'y', x, (top + high) / 2, z, 10));
  kit.add(GLAZE, rod(r * 0.48, high - low, 'y', x, (high + low) / 2, z, 8));
  for (let i = 0; i < 3; i++) kit.add(GLAZE, rod(r * (0.84 + 0.08 * i), step * 0.5, 'y', x, low + (i + 0.55) * step, z, 14, r * 0.62));
}

/** Where the joints of a pantograph are when it is up, as (d, y): the knee, the end behind it that the lifting rod pulls at, and the head. And how high the end of the upper arm is when it is down. */
const UP = { knee: [15.6, 31.5], heel: [13.7, 30.4], head: [25.7, 36] } as const;
const FOLDED = 26.8;
/** The shaft that its lower arm turns on, which stays where it is. */
const SHAFT = [24, 26.55] as const;
/** The end of a horn from where it leaves the strip, as (a, how far down). */
const HORN = [[3.5, 0], [4.4, 0.16], [5.4, 0.75], [6, 1.5], [6.1, 2.25]];

/** A pantograph with a single arm, on a frame of two beams that cross. */
function pantograph(kit: Car, at: Place, way: Way): void {
  const { knee: [k, ky], heel: [h, hy], head: [t, ty] } = UP;
  for (const d of [18.15, 27.1]) for (const a of [-5.1, 5.1]) insulator(kit, at(d, 24.02, a), 26.2);
  kit.dear(RAISED, () => {
    for (const s of [-1, 1]) {
      const [front, rear] = [at(18.9, 25.8, s * 4.6), at(26.35, 25.8, -s * 4.6)];
      for (const y of [-0.17, 0.17]) kit.add(OXIDE, bar([front[0], front[1] + y, front[2]], [rear[0], rear[1] + y, rear[2]], 0.3));
      kit.add(OXIDE, bar(at(18.15, 26.12, s * 5.1), front, 0.22), bar(at(27.1, 26.12, -s * 5.1), rear, 0.22));
      kit.add(M.black, bar(at(22.4, 26.5, s * 0.9), at(18.8, 25.75, s * 0.9), 0.22));
    }
    const [d, y] = SHAFT;
    kit.add(OXIDE, box(3.4, 0.75, 1.5, ...at(23, 25.95, 0)), box(0.7, 0.6, 2.4, ...at(d, 26.25, 0)), rod(0.36, 2.8, 'z', ...at(d, y, 0), 12));
  });
  const on = (d: number, y: number): [number, number] => [at(d, 0, 0)[0], y];
  const own = { shaft: on(...SHAFT), knee: on(k, ky), tip: on(t, ty - 0.62) };
  kit.arm(way, { ...own, down: downOf(own, 2, FOLDED), rod: { foot: at(19.6, 25.95, 0), holds: at(h, hy, 0), thick: 0.24 } }, ARM, {
    lower: (one) => void one.add(ARM, ...tubes([at(...SHAFT, 0), at(k, ky, 0)], 0.34), rod(0.24, 2.1, 'z', ...at(k, ky, 0), 10)),
    // the two tubes of the upper arm spread towards the head
    upper: (one) => void one.add(ARM, bar(at(k, ky, 0), at(h, hy, 0), 0.32), rod(0.16, 0.5, 'z', ...at(h, hy, 0), 8), ...[-1, 1].map((s) => bar(at(k, ky + 0.1, s * 0.92), at(t, ty - 0.62, s * 2.45), 0.26))),
    head: (one) => {
      for (const s of [-1, 1]) one.add(ARM, box(1.8, 0.16, 0.2, ...at(t, ty - 0.3, s * 2.6)), box(1.8, 0.14, 0.16, ...at(t, ty - 0.55, s * 4.95)));
      one.add(SHOE, rod(0.12, 5.1, 'z', ...at(t, ty - 0.6, 0), 8));
      for (const e of [-0.78, 0.78]) {
        one.add(SHOE, box(0.34, 0.24, 7, ...at(t + e, ty - 0.12, 0)));
        for (const s of [-1, 1]) one.add(SHOE, ...pipe(HORN.map(([a, down]) => at(t + e, ty - 0.12 - down, s * a)), 0.2));
      }
    },
  });
}

/** The bar that joins the two pantographs, the main switch behind the hood, and the smaller things beside them. */
function current(kit: Car, at: Place): void {
  for (const d of [43.4, 60.8, 78.1]) insulator(kit, at(d, 26.2, -1.3), 28.05, 0.62);
  kit.add(BAR, bar(at(42.6, 27.72, -1.3), at(78.6, 27.72, -1.3), 0.17), bar(at(27.1, 26, 5.1), at(39.3, 26.55, 0.45), 0.17), bar(at(70, 27.45, 0.9), at(94.4, 26.15, 0.6), 0.16));
  insulator(kit, at(39.3, 24.55, 0.45), 26.7, 0.55);
  kit.add(M.black, ...pipe([at(39.3, 26.6, 0.45), at(40.2, 27.5, -0.2), at(41.4, 27.9, -0.9), at(42.7, 27.72, -1.3)], 0.12));
  kit.add(OXIDE, rod(0.42, 1.8, 'x', ...at(31, 24.6, -0.95), 12), rod(0.16, 1.3, 'y', ...at(70, 26.9, 0.9), 8));
  // the switch lies on two posts
  insulator(kit, at(79.4, 25.7, 1.2), 27.3, 0.5);
  insulator(kit, at(84.2, 24.5, 0.1), 27, 0.6);
  kit.add(GLAZE, rod(0.42, 3.4, 'x', ...at(82.4, 27.2, 0.3), 12), ...[81.4, 82.1, 82.8, 83.5].map((d) => rod(0.62, 0.3, 'x', ...at(d, 27.2, 0.3), 14)));
  insulator(kit, at(86.9, 23.95, -2.75), 26.6, 0.62);
  insulator(kit, at(87.4, 24.1, -0.6), 27.2, 0.45, GLAZE);
  kit.add(GREY, box(0.8, 1.7, 1, ...at(87.05, 24.6, -5.15)), rod(0.4, 2.4, 'x', ...at(89, 24.55, 1.6), 12));
  kit.add(M.black, ...pipe([at(84.1, 27.2, 0.3), at(85.6, 27.6, -0.2), at(87.4, 27.15, -0.6)], 0.12), ...pipe([at(87.4, 27.15, -0.6), at(87.3, 27.1, -1.7), at(86.9, 26.55, -2.75)], 0.12));
}

/** All of it. `at` tells where a point is by its distance back from either end. */
export function roofGear(kit: Car, at: (end: 1 | -1) => Place): void {
  const whole = at(1);
  hood(kit, whole);
  pantograph(kit, at(1), 'back');
  pantograph(kit, at(-1), 'ahead');
  current(kit, whole);
  // the roof is lifted off by these
  for (const s of [-1, 1]) {
    for (const [d, y, a] of [[20, 23.94, 6.3], [33.1, 23.94, 6.3], [88.6, 23.94, 6.3], [101.9, 23.94, 6.3], [51.4, 23.82, 7.05], [70.4, 23.82, 7.05]]) kit.add(LOOP, loop(whole(d, 0, 0)[0], y - 0.05, s * a, 0.36));
  }
}
