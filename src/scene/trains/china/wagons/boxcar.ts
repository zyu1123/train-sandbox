import { box, facePolygon, rod, shade, skin } from '../../../drawing/build';
import { paint } from '../../../drawing/ink';
import { type Car, FacePen, Half, M, arched, handbrake, mirroredAt, prism, underneath } from '../../kit';
import { emblem } from '../coaches';
import { LETTERS, mark, notes } from './lettering';

/** P64K 3406784, a boxcar 16.4 m over the couplers. */
const P64 = { length: 96.9, sole: 6.1, eaves: 24.2, half: 9.5 };

export function boxcar(): Car {
  const { length: L, sole, eaves, half: wide } = P64;
  const body = '#575d62';
  const [coat, edge] = [paint(body), paint(shade(body, 1.14))];
  const half = new Half(L);
  const posts = mirroredAt(L, [6.05, 11.55, 17.25, 22.65, 28.1, 33.6, 38.4]);
  half.wall(0, L, sole, eaves, wide + 0.02, (pen) => {
    pen.fill(0, L, sole, eaves, body);
    pen.modelling(0.15);
    const bays = [0, ...posts, L];
    for (let i = 0; i + 1 < bays.length; i++) {
      const [a, b] = [bays[i] + 0.9, bays[i + 1] - 0.9];
      if (b - a > 6) continue; // the doors
      const c = (a + b) / 2;
      const each = Math.min(b - a, 3.7) / 2;
      for (const y of [20.95, 17.45, 13.95, 10.4]) {
        pen.round(c - each, c + each, y - 0.75, y + 0.72, 0.5, shade(body, 0.55));
        pen.round(c - each + 0.1, c + each - 0.16, y - 0.45, y + 0.72, 0.45, shade(body, 1.1));
      }
    }
    for (const u of mirroredAt(L, [8.9, 25.4])) pen.fill(u - 2.6, u + 2.6, 17.2, 20.7, shade(body, 0.6));
    pen.fill(39, 57.9, sole, 22.9, shade(body, 0.5));
    // the lettering, on plain plates
    for (const [u0, u1, y0, y1] of [[12.4, 16.6, 14.4, 20.2], [17.9, 21.8, 14.4, 20.2], [79.9, 85, 13.4, 17.4]]) pen.fill(u0, u1, y0, y1, body);
    mark(pen, 'P', '64K', 12.7, 19, 1.75);
    emblem(pen, 19.8, 18.9, 0.85, LETTERS);
    pen.number('3406784', 14.5, 15.5, 1.75, LETTERS, 3.9, [0, 4]);
    pen.number('3406784', 19.8, 15.5, 1.75, LETTERS, 3, [4, 7]);
    notes(pen, ['载重 60t', '自重 25.8t', '容积 116m³', '换长 1.5'], 82.5, 16.9);
    pen.text('P64K', 81, 7.6, 0.85, LETTERS, 1.6, 'hei');
    pen.number('3406784', 83.2, 7.6, 0.85, LETTERS, 2.7);
  });
  for (const u of posts) half.plate(coat, u - 0.5, u + 0.5, sole, eaves - 0.2, wide, 10);
  for (const u of [0.35, L - 0.35]) half.plate(coat, u - 0.35, u + 0.35, sole, eaves - 0.2, wide, 9.9);
  half.plate(edge, 0, L, eaves - 0.4, eaves + 0.15, wide - 0.2, 9.95);
  half.plate(coat, 0, L, sole - 0.4, sole + 0.5, wide - 0.6, 9.85);

  // hatches under a hood
  for (const u of mirroredAt(L, [8.9, 25.4])) {
    half.plate(edge, u - 2.4, u + 2.4, 17.4, 20.5, wide, 9.75);
    half.add(coat, rod(1, 0.2, 'z', 0, 0, 0, 20).scale(1.7, 1, 1).translate(half.x(u), 18.9, 9.82));
    half.add(coat, prism([[wide, 20.6], [10.2, 20.6], [wide, 21.3]], half.x(u - 2.6), half.x(u + 2.6)));
  }
  // the doors, on wheels along the lower rail
  for (const [u0, u1] of [[39.4, 48.3], [48.6, 57.5]]) {
    half.plate(coat, u0, u1, 6.4, 22.6, wide, 10);
    half.wall(u0, u1, 6.4, 22.6, 10.02, (pen) => {
      pen.fill(0, pen.width, 6.4, 22.6, body);
      for (const y of [20.3, 18.4, 16.45, 14.5, 12.5, 10.6, 8.4]) {
        pen.fill(0.4, pen.width - 0.4, y - 0.42, y - 0.15, shade(body, 0.5));
        pen.fill(0.4, pen.width - 0.4, y - 0.15, y + 0.2, shade(body, 1.15));
      }
      pen.seam(0.3, pen.width - 0.3, 6.7, 22.3, shade(body, 0.5), 0.2);
    });
  }
  half.plate(M.steel, 48.2, 48.7, 12.4, 15.6, 10, 10.35);
  half.plate(edge, 29.6, 67.3, 23.25, 23.7, wide, 10.4);
  half.plate(edge, 38.4, 58.5, 5.35, 5.75, wide - 0.4, 10.2);
  half.ladder(93.4, 95.6, 3.6, 23.4, 10.2, 11);

  const arch = arched(wide, eaves, 2.4);
  // the end at the right: ribs between two posts and the corners
  const end = new FacePen(wide, sole, eaves + 2.4, 16);
  end.fill(-wide, wide, sole, eaves + 2.4, body);
  end.modelling(0.12);
  for (const y of [21.6, 18.6, 15.6, 12.6, 9.6]) for (const [a0, a1] of [[-8.6, -3.9], [-2.7, 2.7], [3.9, 8.6]]) end.round(a0, a1, y - 0.7, y + 0.7, 0.6, shade(body, 0.8));
  const outline: [number, number][] = [[-wide, sole], [wide, sole], ...arch];
  half.paste(end.canvas, facePolygon(outline, L / 2 + 0.02));
  for (const z of [-3.3, 3.3]) half.add(coat, box(0.6, eaves - sole, 0.9, L / 2 + 0.3, (eaves + sole) / 2, z));

  const kit = half.whole();
  const roof = paint('#747876');
  kit.add(roof, skin(arched(wide, eaves, 2.4, 0.12), -L / 2 - 0.2, L / 2 + 0.2));
  const seam = paint('#5f6462', 'bare');
  for (const u of [0, ...posts.filter((_, i) => i % 2 === 0), L]) kit.add(seam, skin(arched(wide, eaves, 2.4, 0.2), u - L / 2 - 0.13, u - L / 2 + 0.13));
  kit.add(M.dark, box(L - 0.4, 0.6, 18.4, 0, sole + 0.1, 0));
  underneath(kit, L, sole, 5.8);
  // the hand brake stands on the step for the man who works it
  handbrake(kit, L / 2 + 1.3, 15.6, -5.6, 7);
  kit.add(edge, box(1.9, 0.35, 5, L / 2 + 0.8, 6.9, -5.6));
  return kit;
}
