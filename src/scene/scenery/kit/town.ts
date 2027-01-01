import { here } from './country';
import type { SignPen } from './pen';

/** The town in Japan belongs to the goblins. All that has a name in it, from the school to the lemonade, is called after them. */
export const TOWN = 'ゴブ';

/** A goblin in a stationmaster's cap, with `r` as the size of its head: the mark on whatever the goblins make and sell. */
export function goblin(pen: SignPen, x: number, y: number, r: number, skin = '#7d9a50', ink = '#2f2a24'): SignPen {
  const at = (points: ReadonlyArray<readonly [number, number]>, side = 1): [number, number][] => points.map(([u, v]) => [x + side * u * r, y + v * r]);
  for (const s of [-1, 1]) pen.poly(at([[0.55, 0.5], [1.5, 1.1], [1, -0.12]], s), skin).poly(at([[0.76, 0.42], [1.28, 0.84], [0.96, 0.1]], s), '#c98f7a');
  pen.disc(x, y - 0.06 * r, r, skin, r * 0.94);
  for (const s of [-1, 1]) pen.disc(x + s * 0.42 * r, y + 0.02 * r, 0.24 * r, '#f3e3a0').disc(x + s * 0.38 * r, y - 0.01 * r, 0.12 * r, ink);
  // a wide grin under a long nose
  pen.line(at([[-0.58, -0.42], [-0.24, -0.62], [0.24, -0.62], [0.58, -0.42]]), 0.13 * r, ink);
  pen.poly(at([[-0.17, 0.08], [0.17, 0.08], [0.15, -0.5], [0, -0.66], [-0.15, -0.5]]), '#5f7a3c');
  pen.poly(at([[-0.98, 0.32], [0.98, 0.32], [1.1, 1.08], [-1.1, 1.08]]), '#34506c').poly(at([[-1, 0.28], [1, 0.28], [0.72, 0.12], [-0.72, 0.12]]), ink).poly(at([[-0.98, 0.32], [0.98, 0.32], [1.01, 0.54], [-1.01, 0.54]]), '#b8432f');
  return pen.disc(x, y + 0.68 * r, 0.2 * r, '#e6b23f');
}

/** The mark of whoever owns a place: the goblin where the town is called after it, and in China a plum blossom, light on what is dark. The skin of the goblin is given if the ground is dark. */
export function badge(pen: SignPen, x: number, y: number, r: number, skin?: string): SignPen {
  if (here(true, false, true)) return goblin(pen, x, y, r, skin);
  const petals = skin ? '#f3e3b4' : '#c8503c';
  for (let i = 0; i < 5; i++) pen.disc(x + 0.62 * r * Math.sin((i * 2 * Math.PI) / 5), y + 0.62 * r * Math.cos((i * 2 * Math.PI) / 5), 0.48 * r, petals);
  return pen.disc(x, y, 0.26 * r, '#dba63d');
}
