import { bar, box, rod, shade } from '../../../drawing/build';
import { paint } from '../../../drawing/ink';
import { type Car, Half, M, handbrake, heaped, mirroredAt, underneath } from '../../kit';
import { emblem } from '../coaches';
import { LETTERS, mark, notes } from './lettering';

/** C64K 4874720, a gondola 13.4 m over the couplers. */
const C64 = { length: 78.1, sole: 5.4, top: 20.6 };
const COAL = paint('#45433f');

/** The middles of the flaps that it is emptied by, and the two leaves of the door, from and to. */
const FLAPS = mirroredAt(C64.length, [7.5, 17.7, 27.8]);
const LEAVES = [[34, 38.75], [39.35, 44.1]];

export function gondola(): Car {
  const { length: L, sole, top } = C64;
  const body = '#665d54';
  const [coat, edge, sunk] = [paint(body), paint(shade(body, 1.12)), paint(shade(body, 0.86))];
  const half = new Half(L);
  half.wall(0, L, sole, top - 0.8, 9.4, (pen) => {
    pen.fill(0, L, sole, top, body);
    pen.modelling(0.16);
    pen.line([[0, 7], [L, 7]], 0.16, shade(body, 0.6));
    const dark = shade(body, 0.55);
    for (const u of FLAPS) pen.seam(u - 3.85, u + 3.85, 6.95, 13.2, dark, 0.24);
    for (const [u0, u1] of LEAVES) pen.seam(u0 - 0.1, u1 + 0.1, 7.25, 19.3, dark, 0.24);
    mark(pen, 'C', '64K', 1.4, 17.4, 1.75);
    pen.number('4874720', 2.4, 15.05, 1.55, LETTERS, 2.2, [0, 2]);
    pen.number('4874720', 7.35, 15.05, 1.5, LETTERS, 4, [2, 7]);
    emblem(pen, 7.5, 17.25, 0.72, LETTERS);
    notes(pen, ['61t', '22.7t', '73.3m³', '1.2'], 71.1, 16.9, 0.62, 0.8);
    notes(pen, ['载重', '自重', '容积', '换长'], 69.5, 16.9, 0.62, 0.8);
    pen.text('C64K', 35.6, 6.2, 0.85, LETTERS, 1.7, 'hei');
    pen.number('4874720', 38.3, 6.2, 0.85, LETTERS, 3.1);
    notes(pen, ['17.06 京', '24.12 广'], 2.2, 12, 0.5, 0.65);
  });
  half.plate(coat, 0, L, sole, top - 0.4, 9.05, 9.38);
  half.plate(edge, 0, L, top - 0.8, top, 9, 10.05);
  for (const u of mirroredAt(L, [0.45, 12.25, 22.8, 33.25])) half.plate(coat, u - 0.45, u + 0.45, sole + 0.2, top - 0.8, 9.38, 10);

  for (const u of FLAPS) {
    // each has a plate pressed into it and hangs on two hinges, below a pair of braces
    half.plate(coat, u - 3.75, u + 3.75, 7.05, 13.1, 9.38, 9.66);
    half.plate(edge, u - 2.5, u + 2.5, 7.9, 12.4, 9.6, 9.82);
    half.plate(sunk, u - 1.75, u + 1.75, 8.7, 11.7, 9.7, 9.9);
    for (const s of [-1, 1]) {
      half.plate(edge, u + s * 3 - 0.3, u + s * 3 + 0.3, 7.05, 13.4, 9.6, 9.85);
      half.add(coat, rod(0.32, 1.3, 'x', half.x(u + s * 2.9), 13.5, 9.75, 8), bar([half.x(u + s * 3.9), 13.7, 9.6], [half.x(u + s * 0.35), top - 1, 9.6], 0.42));
    }
  }
  for (const [u0, u1] of LEAVES) {
    half.plate(coat, u0, u1, 7.35, 19.2, 9.38, 9.7);
    half.plate(sunk, u0 + 0.9, u1 - 0.9, 8.3, 18.2, 9.66, 9.84);
    for (const y of [9.2, 13.2, 17.2]) half.plate(edge, u0 - 0.2, u1 + 0.2, y - 0.2, y + 0.2, 9.6, 9.95);
  }
  half.add(M.steel, bar([half.x(39.05), 7.6, 9.95], [half.x(39.05), 18.9, 9.95], 0.35));
  // the end that is at the right from this side, with its ribs
  half.add(coat, box(0.4, top - sole - 0.4, 18.6, L / 2 - 0.2, (top + sole) / 2 - 0.2, 0));
  half.add(edge, box(1, 0.8, 20.1, L / 2 - 0.1, top - 0.4, 0));
  for (const y of [17.1, 13.8, 10.4]) half.add(coat, box(0.95, 1.15, 18.7, L / 2 + 0.45, y, 0));
  half.ladder(75.6, 77.6, 2.6, 19.6, 10.15, 9);

  const kit = half.whole();
  kit.add(COAL, heaped(-L / 2 + 0.5, L / 2 - 0.5, 9.05, 18.4, 3.4, 3));
  kit.add(M.dark, box(L - 0.6, 0.6, 18.2, 0, sole + 0.5, 0));
  underneath(kit, L, sole, 5.9);
  handbrake(kit, L / 2 + 1.2, 17.6, -5.6, 7);
  return kit;
}
