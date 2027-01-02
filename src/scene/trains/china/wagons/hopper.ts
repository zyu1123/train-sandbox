import { type Point, bar, box, pipe, shade } from '../../../drawing/build';
import { paint } from '../../../drawing/ink';
import { type Car, Half, handbrake, heaped, tapered, underneath } from '../../kit';
import { emblem } from '../coaches';
import { LETTERS, mark, notes } from './lettering';

/** KM70 and K18: hopper wagons that carry coal from a mine to one power station and back, and let it out through doors below the sill. */
const HOPPER = { length: 84.1, half: 9.3, sill: 6.4 };
/** Where the sides of the hopper are along the wagon, and the two rows of doors. */
const SIDE = [8.2, 75.9] as const;
const DOORS = [[20.2, 38.8], [45.3, 63.9]] as const;

const COATS = {
  blue: { body: '#5a93b8', top: 22.6, letter: 'KM', figures: '70', number: '00044' },
  black: { body: '#5b564e', top: 21.6, letter: 'K', figures: '18AK', number: '0620156' },
};

export function hopper(which: keyof typeof COATS): Car {
  const { length: L, half: hz, sill } = HOPPER;
  const { body, top, letter, figures, number } = COATS[which];
  const [from, to] = SIDE;
  const steel = paint(body);
  const dark = paint(shade(body, 0.8));
  const half = new Half(L);
  half.wall(from, to, sill, top - 0.6, hz, (pen) => {
    pen.fill(0, pen.width, sill, top, body);
    pen.modelling(0.18);
    mark(pen, letter, figures, 1, top - 3.6, 1.7);
    pen.number(number, 3.6, top - 5.8, 1.55, LETTERS, 5.4);
    emblem(pen, pen.width / 2 + 3.4, 15.4, 1, LETTERS);
    pen.text('卸空后关好车门', pen.width / 2 - 10.2, 14.2, 1.1, LETTERS, undefined, 'hei');
    notes(pen, ['载重 70t', '自重 23.8t', '容积 75m³', '换长 1.3'], pen.width - 3.4, top - 4, 0.62, 0.85);
  });
  // ribs from the sill to the rim, and the rim, which runs on to the ends of the wagon
  for (let i = 0; i <= 10; i++) {
    const u = from + 0.35 + (i * (to - from - 0.7)) / 10;
    half.plate(steel, u - 0.35, u + 0.35, sill, top - 0.4, hz - 0.3, hz + 0.65);
  }
  half.plate(steel, 1.2, L - 1.2, top - 0.7, top, hz - 0.6, hz + 0.8);
  half.plate(steel, 0, L, 4.4, sill, hz - 0.6, hz + 0.1);
  for (const [a, b] of DOORS) {
    half.plate(dark, a, b, 1.6, 4.4, hz - 2.4, hz - 0.7);
    half.plate(steel, a - 0.4, b + 0.4, 3.7, 4.3, hz - 1.4, hz - 0.2);
    half.plate(steel, a - 0.4, b + 0.4, 1.2, 1.8, hz - 2.2, hz - 0.5);
    for (let i = 0; i <= 3; i++) half.plate(steel, a + (i * (b - a)) / 3 - 0.3, a + (i * (b - a)) / 3 + 0.3, 1.4, 4.4, hz - 1, hz - 0.3);
  }
  // struts from the frame up to the ends of the rim, and a ladder between them at one of its corners
  const thin = paint(shade(body, 0.7), 'bare');
  half.add(thin, bar([half.x(1.6), sill, hz - 0.4], [half.x(1.6), top - 0.6, hz - 0.2], 0.45), bar([half.x(L - 1.6), sill, hz - 0.4], [half.x(L - 1.6), top - 0.6, hz - 0.2], 0.45));
  half.add(thin, bar([half.x(1.8), sill + 0.4, hz - 0.6], [half.x(from + 0.4), top - 1.4, hz - 0.6], 0.4), bar([half.x(L - 1.8), sill + 0.4, hz - 0.6], [half.x(to - 0.4), top - 1.4, hz - 0.6], 0.4));
  half.ladder(L - 3.6, L - 1.6, 2.4, top - 0.6, hz + 0.35, 9, thin);

  const kit = half.whole();
  // the hopper: its ends slope inwards under the rim down to a ridge between the doors
  const rect = (x0: number, x1: number, z: number): [number, number][] => [[x1, z], [x1, -z], [x0, -z], [x0, z]];
  const [a, b] = [half.x(from), half.x(to)];
  kit.add(dark, tapered(rect(a + 9, b - 9, hz - 0.3), rect(a - 5.6, b + 5.6, hz - 0.3), sill, top - 1.8));
  for (const s of [-1, 1]) {
    kit.add(steel, box(0.6, 0.8, 2 * hz, s * (L / 2 - 1.5), top - 0.4, 0), box(0.8, 2.2, 2 * hz, s * (L / 2 - 0.4), 5.4, 0));
    kit.add(thin, ...pipe([[s * (L / 2 - 0.5), sill, s * -8.6], [s * (L / 2 - 0.5), 11.8, s * -8.6], [s * (L / 2 - 0.5), 11.8, s * -1.6], [s * (L / 2 - 0.5), sill, s * -1.6]] as Point[], 0.3));
  }
  kit.add(steel, box(L, 0.5, 2 * hz - 0.4, 0, sill - 0.2, 0));
  kit.add(paint('#4a4742'), heaped(half.x(2), half.x(L - 2), hz - 0.4, top - 0.9, 2.2, 4));
  underneath(kit, L, 5.2, 5.9);
  handbrake(kit, L / 2 - 1.4, 13, 5.6, sill);
  return kit;
}
