import { type Paint, paint } from '../../drawing/ink';
import { P, bars } from './parts';
import type { SignPen } from './pen';
import { type Drawing, drawing } from './sheet';
import { INKS } from './shell';
import type { Site } from './site';

/** What Chinese buildings are made of and hung with: grey brick, red pillars, painted beams, and red paper round the doors. */

export const RED = '#c2392b';
export const LACQUER = paint('#a83b2c');
export const GREY = paint('#8d9089', 'bricks');
export const GREY_DARK = paint('#74776f');
export const TILES = paint('#6d7270', 'pantiles');
export const VERGE = paint('#585c5a');
export const STONE = paint('#b9b1a0');
export const PAVING = paint('#b3aa98', 'setts');
export const CREAM = paint('#e6dcc3');
export const GREEN = paint('#4f7a68');
export const BLUE = paint('#4a6f8c');
export const GILT = paint('#d9b04a');

export const sign = (name: string, width: number, height: number, draw: (pen: SignPen) => void, px = 14): Drawing => drawing(`china:${name}`, width, height, draw, px);

const silk = paint(RED, 'lamp', 0.4);

/** A lantern of red silk. Its string goes up to `top`, which has to be something: if there is nothing, `arm` puts an arm there that comes out of the wall. */
export function lantern(b: Site, u: number, v: number, w: number, r = 1.7, top = v + r * 1.7, arm = false): void {
  if (arm) b.block(P.dark, u - 0.2, u + 0.2, top, top + 0.4, 0, w + 0.4, false);
  b.rod(P.dark, [u, v + r * 0.9, w], [u, top, w], 0.14, { sides: 4 }).ball(silk, u, v, w, r, r * 0.86, r, { round: 11, rows: 6 });
  b.shine([u, v, w], 24, { hue: [1, 0.5, 0.3], strong: 0.7, air: 0.25 });
  for (const y of [-0.82, 0.76]) b.rod(GILT, [u, v + y * r, w], [u, v + (y + 0.16) * r, w], r * 0.5, { sides: 9 });
  b.rod(GILT, [u, v - r * 0.8, w], [u, v - r * 1.8, w], 0.24, { to: 0.4, sides: 5 });
}

/** Lines of luck in red paper on both sides of a door and above it, and luck itself on the door. */
export function couplets(b: Site, u: number, v: number, half: number, high: number, w: number): void {
  const LINES = [['一帆风顺年年好', '万事如意步步高'], ['迎春接福家家乐', '辞旧迎新户户欢']];
  const [left, right] = LINES[Math.abs(Math.round(u)) % 2];
  const strip = (text: string): Drawing => sign(`couplet:${text}`, 1.5, 8.6, (pen) => pen.ground(RED).down(text, 0.75, 8.4, 1.12, '#2e211c', { type: 'kai', max: 8.1 }), 18);
  b.drawn(strip(left), u - half - 1.1, v + high - 9.2, w).drawn(strip(right), u + half + 1.1, v + high - 9.2, w);
  b.drawn(sign('couplet:over', 5.4, 1.5, (pen) => pen.ground(RED).text('吉祥如意', 2.7, 0.75, 1.2, '#2e211c', { type: 'kai', apart: 0.05 }), 18), u, v + high + 0.4, w);
}
export const luck = (): Drawing => sign('luck', 2.6, 2.6, (pen) => pen.ground(RED).text('福', 1.3, 1.3, 1.9, INKS.gold, { type: 'kai' }), 18);

const PAPERED = paint('#e6dcc3', 'window');
/** A window with bars of wood in it, as they were before there was glass. */
export function lattice(b: Site, u: number, v: number, width: number, height: number, wood: Paint): void {
  const h = width / 2;
  b.rect(wood, u - h - 0.5, u + h + 0.5, v - 0.5, v + height + 0.5, 0.1).rect(PAPERED, u - h, u + h, v, v + height, 0.2);
  bars(b, wood, u - h, u + h, v, v + height, 0.3, Math.round(width / 1.2), 0.28);
  for (const k of [1, 2]) b.rect(wood, u - h, u + h, v + (k * height) / 3 - 0.14, v + (k * height) / 3 + 0.14, 0.4);
}

/** Water that the sun warms on a flat roof: tubes that lean towards the front, and the tank at their upper ends. Given in the model's own axes. */
export function sunHeater(b: Site, x: number, y: number, z: number, half = 3.4): void {
  b.facet(paint('#4a5a72', 'ribs'), [[x + half, y + 0.6, z - 5], [x - half, y + 0.6, z - 5], [x - half, y + 5.6, z - 0.4], [x + half, y + 5.6, z - 0.4]]);
  b.rod(P.white, [x - half - 0.6, y + 6.2, z], [x + half + 0.6, y + 6.2, z], 1.3, { sides: 10, casts: true });
  for (const s of [-1, 1]) b.rod(P.steel, [x + s * (half - 0.4), y, z], [x + s * (half - 0.4), y + 5.6, z], 0.25, { sides: 4 });
}
