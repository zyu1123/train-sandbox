import { bar, box, rod, shade } from '../../../drawing/build';
import { type Paint, paint } from '../../../drawing/ink';
import { type Barrel, type Car, Half, M, halfBarrel, handbrake, prism, sagging, underneath } from '../../kit';
import { emblem } from '../coaches';
import { notes } from './lettering';

/** GQ70 6611245, a tank wagon for light oil. */
const GQ70 = { length: 70.4 };
const BARREL: Barrel = { from: 4.8, to: 65.6, deep: 5.5, low: 6.7, high: 27.4, at: sagging(4.8, 65.6, 27.3, 10.2, 9.95) };

export function tankWagon(): Car {
  const { length: L } = GQ70;
  const { from, to } = BARREL;
  const body = '#c9c7bd';
  const half = new Half(L);
  const white = '#efece1';
  const black = '#3c3f40';
  halfBarrel(half, BARREL, (pen, at) => {
    const { width, low, high } = pen;
    pen.fill(0, width, low, high, body);
    pen.modelling(0.2);
    pen.fill(0, width, 16.2, 18.15, '#c9604b');
    for (let i = 0; i <= 6; i++) pen.line([[at(from + (i * (to - from)) / 6), low], [at(from + (i * (to - from)) / 6), high]], 0.16, shade(body, 0.72));
    for (const [a, b, y0, y1] of [[7.8, 10.6, 18.35, 21.1], [11.8, 19.3, 15.9, 20.6], [52, 57.2, 11.2, 20.1]]) pen.round(at(a), at(b), y0, y1, 0.2, white);
    emblem(pen, at(9.2), 19.7, 0.85, black);
    pen.text('GQ', at(13.2), 19.2, 1.7, black, 2.2, 'hei');
    pen.text('70', at(15), 18.9, 1.05, black, 1.4, 'hei');
    pen.number('6611245', at(15.1), 17.3, 1.75, black, 6);
    pen.text('轻油', at(54.6), 19.1, 1.3, black, 3, 'hei');
    pen.text('易燃', at(54.6), 17.3, 1.3, black, 3, 'hei');
    notes(pen, ['载重 70t', '自重 23.4t', '容积 78.7m³', '换长 1.1'], at(54.6), 15.6, 0.78, 1.05, black);
    pen.poly([[at(46.7), 14.1], [at(48.2), 15.6], [at(49.7), 14.1], [at(48.2), 12.6]], '#c9604b');
    pen.disc(at(48.2), 14.1, 0.45, black);
  });

  // what it lies on: two short frames, each with a bolster and the ends of the strap that holds the barrel down
  const sill = paint('#8d8c86');
  for (const s of [0, 1]) {
    const v = (u: number): number => (s ? L - u : u);
    const plate = (coat: Paint, a: number, b: number, y0: number, y1: number, z0: number, z1: number): void => half.plate(coat, Math.min(v(a), v(b)), Math.max(v(a), v(b)), y0, y1, z0, z1);
    plate(s ? paint(white) : sill, s ? 4.6 : 0, 11.3, 6.05, 7.15, 9.2, 9.75);
    if (s) plate(sill, 0, 4.6, 6.05, 7.15, 9.2, 9.75);
    else half.wall(L - 11.3, L - 4.6, 6.05, 7.15, 9.78, (on) => {
      on.fill(0, on.width, 6, 7.2, white);
      on.text('GQ70', on.width / 2 - 2, 6.6, 0.95, black, 1.9, 'hei');
      on.number('6611245', on.width / 2 + 1.1, 6.6, 0.95, black, 3.5);
    });
    plate(sill, 3.3, 4.6, 5.75, 7.2, 9.3, 9.95);
    half.add(paint('#b9b7ad'), bar([half.x(v(9.3)), 7.1, 9.75], [half.x(v(9.25)), 12, 9.75], 0.8));
    // steps, and something to hold on to
    half.ladder(Math.min(v(0.5), v(2.9)), Math.max(v(0.5), v(2.9)), 3.1, 6.1, 9.5, 2);
    for (const u of [0.5, 1.9]) half.add(M.steel, bar([half.x(v(u)), 7, 9.4], [half.x(v(u)), 9.4, 9.4], 0.2));
    half.add(M.steel, bar([half.x(v(0.5)), 9.4, 9.4], [half.x(v(1.9)), 9.4, 9.4], 0.2));
  }
  const kit = half.whole();
  // the manhole under its lid, and the valves beside it
  const cover = paint('#a9a79e');
  kit.add(cover, rod(2.15, 1.7, 'y', half.x(34), 27.8, 0, 20), rod(2.5, 0.35, 'y', half.x(34), 28.6, 0, 20));
  for (let i = 0; i < 8; i++) kit.add(M.steel, rod(0.22, 0.6, 'y', half.x(34) + 2.15 * Math.cos((i * Math.PI) / 4), 28.7, 2.15 * Math.sin((i * Math.PI) / 4), 6));
  kit.add(cover, rod(1.1, 1.4, 'y', half.x(38.4), 27.8, 0, 16), rod(1.45, 0.3, 'y', half.x(38.4), 28.4, 0, 16), rod(0.6, 1.3, 'y', half.x(30.4), 27.8, 0, 12));
  for (const s of [-1, 1]) {
    const v = (u: number): number => s * (L / 2 - u);
    kit.add(sill, box(0.7, 2, 19.4, v(0.35), 5.95, 0), box(12.5, 1.5, 2.8, v(6.25), 5.9, 0), box(3.4, 1.7, 18.6, v(10.2), 6.2, 0), box(3.2, 0.3, 17, v(1.9), 7, 0));
    kit.add(sill, prism([[3.5, 6.5], [6.4, 6.5], [6.4, 9.3], [3.5, 7.7], [-3.5, 7.7], [-6.4, 9.3], [-6.4, 6.5], [-3.5, 6.5]], Math.min(v(8.4), v(12)), Math.max(v(8.4), v(12))));
  }
  // a walk along either side of the crown, with a railing round it that is open at the ladders
  const [near, gap, post, far] = [25.8, 33, 37.9, 42.8].map(half.x);
  const [ladder0, ladder1] = [half.x(28.4), half.x(31.2)];
  const out = (y: number): number => Math.max(y < 15 ? 9.9 : 0, Math.sqrt(Math.max(10.95 ** 2 - (y - 17.1) ** 2, 0)));
  const heights = Array.from({ length: 11 }, (_, i) => 3.6 + i * 2.31);
  const rail = 29.4;
  for (const s of [-1, 1]) {
    kit.add(M.dark, box(far - near, 0.3, 4.1, (near + far) / 2, 26.7, s * 4.65));
    for (const x of [near, gap, post, far]) kit.add(M.steel, bar([x, 25, s * 6.7], [x, rail, s * 6.7], 0.26)).add(M.dark, bar([x, 26.5, s * 6.4], [x, 24.4, s * 7.2], 0.35));
    kit.add(M.steel, bar([gap, rail, s * 6.7], [far, rail, s * 6.7], 0.24));
    for (const [x, end, beside] of [[ladder0, near, -0.45], [ladder1, gap, 0.45]]) {
      // the railing bends outwards and down beside the ladder, to hold on to while climbing
      const bend: [number, number, number][] = [[end, rail, 6.7], [x + beside * 1.6, 29, 6.9], [x + beside, 27.4, 8], [x + beside, 24.6, 10.2], [x + beside, 22.7, 10.6], [x, 22.2, 9.6]];
      bend.slice(1).forEach(([a, y, z], i) => kit.add(M.steel, bar([bend[i][0], bend[i][1], s * bend[i][2]], [a, y, s * z], 0.24)));
      heights.slice(1).forEach((y, i) => kit.add(M.steel, bar([x, heights[i], s * out(heights[i])], [x, y, s * out(y)], 0.28)));
    }
    for (const y of heights) kit.add(M.steel, bar([ladder0, y, s * out(y)], [ladder1, y, s * out(y)], 0.22));
  }
  for (const x of [near, far]) kit.add(M.steel, bar([x, rail, -6.7], [x, rail, 6.7], 0.24));
  // the outlet under the lowest point and the pipes to it
  kit.add(M.dark, rod(0.9, 2.8, 'y', 0, 5.6, 0, 14), rod(0.35, 13, 'z', 0, 4.8, 0, 8), rod(0.28, 45, 'x', 0, 5.6, 3.4, 8), box(2.6, 3.4, 3.4, -9.7, 5.2, 1.4), rod(1.1, 4.6, 'x', 16, 5.6, -2.4, 14), ...[14.6, 17.4].map((x) => box(0.5, 2.4, 1.9, x, 6.6, -2.4)));
  for (const s of [-1, 1]) kit.add(M.dark, bar([s * 6, 6.9, 3.4], [s * 6, 5.4, 3.4], 0.3), bar([s * 15, 7, 3.4], [s * 15, 5.4, 3.4], 0.3));
  underneath(kit, L, 0, 5.9);
  handbrake(kit, L / 2 + 0.7, 13.4, 5.4, 6.6);
  kit.add(sill, box(1.4, 0.35, 3.6, L / 2 + 0.5, 6.6, 5.4));
  return kit;
}
