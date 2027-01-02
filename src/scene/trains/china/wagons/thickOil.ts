import { type Point, bar, box, pipe, rod, shade } from '../../../drawing/build';
import { paint } from '../../../drawing/ink';
import { type Barrel, type Car, Half, M, beside, halfBarrel, handbrake, prism, underneath } from '../../kit';
import { emblem } from '../coaches';
import { mark, notes } from './lettering';

/** Tank wagons on a frame that goes from end to end: G17BK, black, for oil that has to be warmed before it flows, and GHK, silvery, for chemicals. */
const G17 = { length: 69, half: 8.4, sill: 6.9 };
const BARREL: Barrel = { from: 5.6, to: 63.4, deep: 3.6, low: 6.6, high: 24.6, at: () => ({ r: 8.9, y: 15.6 }) };

const COATS = {
  black: { body: '#57534c', ink: '#e9e4d6', letter: 'G', figures: '17BK', number: '6274512', what: '粘油' },
  silver: { body: '#c6c8c2', ink: '#3f4243', letter: 'GH', figures: 'K', number: '0264915', what: '化工' },
};

export function thickOil(which: keyof typeof COATS): Car {
  const { length: L, half: hz, sill } = G17;
  const { body, ink, letter, figures, number, what } = COATS[which];
  const half = new Half(L);
  halfBarrel(half, BARREL, (pen, at) => {
    pen.fill(0, pen.width, pen.low, pen.high, body);
    pen.modelling(0.2);
    for (const u of [5.6, 24.8, 44.2, 63.4]) pen.line([[at(u), pen.low], [at(u), pen.high]], 0.15, shade(body, 0.7));
    pen.line([[0, 15.4], [pen.width, 15.4]], 0.12, shade(body, 0.75));
    emblem(pen, at(14.6), 19.6, 0.95, ink);
    mark(pen, letter, figures, at(16.2), 19.4, 1.7, ink);
    pen.number(number, at(18.4), 17, 1.7, ink, 6.4);
    pen.text(what, at(52.4), 19.2, 1.5, ink, undefined, 'hei');
    notes(pen, ['载重 60t', '自重 20.5t', '容积 60m³', '换长 1.1'], at(52.4), 16.6, 0.75, 1, ink);
  });
  const frame = paint('#5a554e');
  half.plate(frame, 0, L, 5.1, sill, hz - 0.5, hz);
  half.wall(L - 13, L - 5, 5.2, sill - 0.1, hz + 0.03, (pen) => {
    pen.fill(0, 8, 5, sill, '#5a554e');
    pen.text(`${letter}${figures}`, 2.3, 6, 0.85, '#e9e4d6', 2.4, 'hei');
    pen.number(number, 5.3, 6, 0.85, '#e9e4d6', 3.2);
  });
  for (const u of [0.6, L - 3]) half.ladder(u, u + 2.2, 2.6, sill, hz, 2);
  // the straps that hold it down at both of its saddles, with the bolts that draw them tight
  for (const u of [11.7, L - 11.7]) {
    half.plate(frame, u - 2.2, u + 2.2, sill, 9.4, hz - 1.1, hz - 0.2);
    for (const d of [-0.7, 0.7]) half.add(M.steel, bar([half.x(u + d), 9, hz - 0.1], [half.x(u + d), 14.6, beside(BARREL, u, 14.6, 0.25)], 0.3));
  }

  const kit = half.whole();
  for (const s of [-1, 1]) {
    const v = (u: number): number => s * (L / 2 - u);
    kit.add(frame, box(0.8, 2.4, 2 * hz + 0.4, v(0.4), 5.9, 0), box(9, 0.4, 2 * hz - 0.4, v(5), sill - 0.2, 0));
    kit.add(frame, prism([[hz - 0.6, sill], [hz - 0.6, 9.8], [5, 7.6], [-5, 7.6], [0.6 - hz, 9.8], [0.6 - hz, sill]], Math.min(v(9.8), v(13.6)), Math.max(v(9.8), v(13.6))));
    // hoops right round it over the saddles
    const hoop = Array.from({ length: 13 }, (_, i): Point => {
      const a = (Math.PI * (i - 1)) / 10;
      return [v(11.7), 15.6 + 9.05 * Math.sin(a), 9.05 * Math.cos(a)];
    });
    kit.add(M.steel, ...pipe(hoop, 0.3));
  }
  kit.add(frame, box(L - 2, 1.9, 3, 0, 5.8, 0));
  crown(kit, L, shade(body, which === 'black' ? 1.1 : 0.85));
  for (const [x, z] of [[-9, 2.8], [-7, 2.8], [7.4, -2.8], [10.6, -2.8]]) kit.add(M.dark, box(0.6, 0.6, 3, x, 5, z));
  kit.add(M.dark, rod(0.9, 2.6, 'y', 0, 5.6, 0, 14), box(3, 2.6, 3.2, -8, 4.4, 4.6), rod(1.2, 5.4, 'x', 9, 4, -4, 14));
  underneath(kit, L, 0, 5.9);
  handbrake(kit, L / 2 + 0.2, 13.2, -5.6, sill);
  return kit;
}

/** On top: the dome with its lid, the walk to both sides of it with a railing, and ladders up from the frame. */
function crown(kit: Car, L: number, colour: string): void {
  const coat = paint(colour);
  const thin = paint(shade(colour, 0.7), 'bare');
  kit.add(coat, rod(2.4, 1.7, 'y', 0, 24.8, 0, 20), rod(2.8, 0.4, 'y', 0, 25.7, 0, 20), rod(1, 1.4, 'y', 5, 24.8, 0, 14), rod(0.8, 1.6, 'y', -5, 24.8, 0, 12));
  const [foot, rail, reach] = [24, 27, 11.4];
  const heights = Array.from({ length: 10 }, (_, i) => 7.4 + i * 1.78);
  for (const s of [-1, 1]) {
    kit.add(coat, box(2 * reach, 0.3, 3.8, 0, foot, s * 4.6));
    for (const x of [-reach, -reach / 2.4, reach / 2.4, reach]) kit.add(thin, bar([x, foot, s * 6.3], [x, rail, s * 6.3], 0.26), bar([x, foot, s * 6.3], [x, 21.6, s * 6.7], 0.32));
    kit.add(thin, bar([-reach, rail, s * 6.3], [reach, rail, s * 6.3], 0.26), bar([-reach, rail - 1.4, s * 6.3], [reach, rail - 1.4, s * 6.3], 0.18));
    // the ladder stands off the barrel, at one end of the walk
    const out = (y: number): number => (y < 15.6 ? 9.5 : beside(BARREL, L / 2, y, 0.6));
    const x = s * (reach + 1.4);
    heights.slice(1).forEach((y, i) => {
      for (const d of [-1.1, 1.1]) kit.add(thin, bar([x + d, heights[i], s * out(heights[i])], [x + d, y, s * out(y)], 0.28));
    });
    for (const y of heights) kit.add(thin, bar([x - 1.1, y, s * out(y)], [x + 1.1, y, s * out(y)], 0.22));
  }
  for (const x of [-reach, reach]) kit.add(thin, bar([x, rail, -6.3], [x, rail, 6.3], 0.26));
}
