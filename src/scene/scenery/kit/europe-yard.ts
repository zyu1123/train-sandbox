import { type Paint, paint } from '../../drawing/ink';
import { CAST_IRON, GREEN, LAMPLIGHT, PAINTED, type Point, TRIM, lathe } from './europe';
import { P, posy } from './parts';
import type { Site } from './site';

/** What stands about in the streets, yards and gardens of Europe. */

/** A lantern with six sides, wider at the top, its foot at v, and how far its light reaches. */
export function lantern(b: Site, u: number, v: number, w: number, k = 1, reach = 40): void {
  b.shine([u, v + 1.6 * k, w], reach);
  b.rod(LAMPLIGHT, [u, v, w], [u, v + 3.2 * k, w], 0.8 * k, { to: 1.35 * k, sides: 6 }).rod(CAST_IRON, [u, v + 3.2 * k, w], [u, v + 5 * k, w], 1.65 * k, { to: 0.12 * k, sides: 6 });
}

/** A lamp on a post of cast iron. */
export function streetLamp(b: Site, u: number, w: number, high = 25, v = 0.5): void {
  const top = v + high - 5.3;
  b.rod(CAST_IRON, [u, v, w], [u, v + 4.2, w], 1.1, { to: 0.5, sides: 6 }).rod(CAST_IRON, [u, v + 4.2, w], [u, top, w], 0.44, { to: 0.34, sides: 6 });
  b.block(CAST_IRON, u - 1.9, u + 1.9, top - 2.2, top - 1.85, w - 0.18, w + 0.18, false);
  lantern(b, u, top, w, 1, 66);
}

/** The same lantern on an arm that comes out of a wall. */
export function wallLantern(b: Site, u: number, v: number, out = 3.4): void {
  b.block(CAST_IRON, u - 0.2, u + 0.2, v - 0.4, v, 0, out + 0.4, false).rod(CAST_IRON, [u, v - 3.4, 0], [u, v - 0.8, out * 0.8], 0.18, { sides: 4 });
  lantern(b, u, v, out, 0.85);
}

/** A bench of slats, facing the viewer at turn 0. */
export function bench(b: Site, u: number, w: number, { long = 10, turn = 0, v = 0.5, coat = GREEN }: { long?: number; turn?: number; v?: number; coat?: Paint } = {}): void {
  const h = long / 2;
  b.at(u, v, w, () => {
    b.block(coat, -h, h, 2.7, 3.1, -1.2, 1.3, false).block(coat, -h, h, 3.9, 6.2, -1.8, -1.4, false);
    for (const s of [-1, 1]) b.block(CAST_IRON, s * (h - 1.2) - 0.3, s * (h - 1.2) + 0.3, 0, 5.6, -1.4, -0.9, false).block(CAST_IRON, s * (h - 1.2) - 0.3, s * (h - 1.2) + 0.3, 0, 2.7, 0.4, 0.9, false);
  }, turn);
}

/** A barrel standing on its end, with two hoops round it. */
export function barrel(b: Site, u: number, w: number, { r = 1.9, high = 4.6, v = 0.5, coat = P.timber }: { r?: number; high?: number; v?: number; coat?: Paint } = {}): void {
  lathe(b, coat, [[r * 0.82, v], [r, v + high / 2], [r * 0.82, v + high]], u, w);
  b.rod(coat, [u, v + high - 0.6, w], [u, v + high - 0.3, w], r * 0.84, { sides: 9 });
  for (const k of [0.2, 0.74]) b.rod(P.iron, [u, v + high * k, w], [u, v + high * (k + 0.07), w], r * 0.96, { sides: 9, open: true });
}

/** A round table on one leg, with something on it, and as many chairs of cane round it. */
export function cafeTable(b: Site, u: number, w: number, chairs: readonly number[], { top = TRIM, cane = paint('#c08a4a', 'boards') }: { top?: Paint; cane?: Paint } = {}): void {
  b.rod(CAST_IRON, [u, 0.5, w], [u, 5, w], 0.8, { to: 0.25, sides: 5 }).rod(top, [u, 5, w], [u, 5.4, w], 2.2, { sides: 10 });
  b.rod(paint('#5f7f5a', 'bare'), [u + 0.6, 5.4, w - 0.5], [u + 0.6, 7.2, w - 0.5], 0.38, { to: 0.16, sides: 5 }).rod(PAINTED, [u - 0.7, 5.4, w + 0.4], [u - 0.7, 6.1, w + 0.4], 0.42, { sides: 5 });
  for (const turn of chairs) chair(b, u + 3.9 * Math.sin(turn), w + 3.9 * Math.cos(turn), turn + Math.PI, cane);
}

/** A chair whose sitter looks at the viewer at turn 0. */
export function chair(b: Site, u: number, w: number, turn: number, coat: Paint): void {
  b.at(u, 0.5, w, () => {
    b.block(coat, -1.2, 1.2, 2.6, 3.1, -1.1, 1.2, false).block(coat, -1.2, 1.2, 0, 6, -1.4, -1.1, false).block(coat, -1.1, 1.1, 0, 2.6, 0.7, 1, false);
  }, turn);
}

/** A fence of pales from u0 to u1, to be seen from both sides. */
export function pales(b: Site, coat: Paint, u0: number, u1: number, w: number, high = 5.4, v = 0.5): void {
  for (const y of [1.4, high - 1.9]) b.block(coat, u0, u1, v + y, v + y + 0.5, w - 0.25, w, false);
  const count = Math.max(2, Math.round((u1 - u0) / 1.9));
  for (let i = 0; i < count; i++) {
    const pale: Point[] = [[-0.5, v], [0.5, v], [0.5, v + high - 0.7], [0, v + high], [-0.5, v + high - 0.7]];
    b.at(u0 + 0.6 + (i * (u1 - u0 - 1.2)) / (count - 1), 0, w, () => b.shape(coat, pale, 0.12).at(0, 0, -0.25, () => b.shape(coat, pale, 0.12), Math.PI));
  }
}

/** Firewood stacked against a wall, the ends of the logs towards the viewer. */
export function woodpile(b: Site, u0: number, u1: number, high: number, deep = 3.6, v = 0.5): void {
  const [bark, ends] = [paint('#7d5f42'), [paint('#cfa66e'), paint('#bd9058'), paint('#d6b27e')]];
  b.block(bark, u0, u1, v, v + high, 0, deep);
  const [across, up] = [Math.round((u1 - u0) / 1.75), Math.round(high / 1.75)];
  b.afar(1.2, () => {
    for (let row = 0; row < up; row++) for (let i = 0; i < across; i++) b.disc(ends[(i * 2 + row) % 3], u0 + ((i + 0.5) * (u1 - u0)) / across, v + ((row + 0.5) * high) / up, 0.78, deep + 0.1, 7);
  }, () => b.rect(ends[1], u0 + 0.3, u1 - 0.3, v + 0.3, v + high - 0.3, deep + 0.1));
}

/** A bed of flowers from u0 to u1. */
export function border(b: Site, u0: number, u1: number, w: number, colours: readonly string[], r = 1.9, v = 0.7): void {
  const count = Math.max(1, Math.round((u1 - u0) / (r * 2.5)));
  const each = (u1 - u0) / count;
  for (let i = 0; i < count; i++) posy(b, u0 + (i + 0.5) * each, v, w + (i % 2 ? 0.2 : -0.2) * r, r, i % 2 ? [...colours].reverse() : colours, each * 0.52);
}

/** A row of lavender from u0 to u1. */
export function lavender(b: Site, u0: number, u1: number, w: number, r = 1.5, v = 0.5): void {
  const count = Math.max(1, Math.round((u1 - u0) / (r * 2.1)));
  const each = (u1 - u0) / count;
  for (let i = 0; i < count; i++) {
    const u = u0 + (i + 0.5) * each;
    b.rod(P.leaves, [u, v, w], [u, v + r * 0.8, w], r * 0.5, { to: r * 0.92, sides: 7, open: true });
    b.ball(paint(i % 2 ? '#8f7db8' : '#a08ec6', 'needles'), u, v + r, w, each * 0.54, r * 0.85, r, { round: 7, rows: 3, rough: 0.04 });
  }
}

/** A fir so young that it still stands in somebody's garden. */
export function fir(b: Site, u: number, w: number, high: number, r: number, v = 0.5): void {
  b.rod(P.brown, [u, v, w], [u, v + high * 0.2, w], r * 0.14, { sides: 5, open: true });
  for (const [k, from, to] of [[1, 0.13, 0.55], [0.78, 0.38, 0.78], [0.5, 0.62, 1]]) b.rod(P.pine, [u, v + high * from, w], [u, v + high * to, w], r * k, { to: 0.01, sides: 8, casts: k === 1 });
}

/** Daisies, dandelions and clover, which flower in the grass without being asked: a patch at each of these places. In the axes of the facing. */
export function wildflowers(b: Site, spots: readonly (readonly [u: number, w: number])[], v = 0.5): void {
  const colours = ['#efe6d2', '#e2b83a', '#efe6d2', '#d08a9a'].map((colour) => paint(colour, 'bare'));
  spots.forEach(([u, w], i) => {
    b.at(u, v + 0.05, w, () => {
      for (let k = 0; k < 5; k++) b.disc(colours[(i + (k === 4 ? 1 : 0)) % 4], 0.65 * k * Math.cos(k * 2.4 + i), 0.65 * k * Math.sin(k * 2.4 + i), 0.6 - (k % 2) * 0.12, 0, 5);
    }, 0, Math.PI / 2);
  });
}

/** A hen looking for something, to the viewer's right at turn 0. */
export function hen(b: Site, u: number, w: number, turn = 0, colour = '#a5643a', v = 0.5): void {
  const [coat, red] = [paint(colour, 'bare'), paint('#cf3d34', 'bare')];
  b.at(u, v, w, () => {
    b.ball(coat, 0, 1.6, 0, 1.3, 0.95, 0.85, { round: 7, rows: 4 }).ball(coat, 1.15, 2.7, 0, 0.5, 0.6, 0.45, { round: 5, rows: 3 });
    b.facet(coat, [[-0.8, 1.4, 0], [-0.7, 2.2, 0], [-2, 3.1, 0]]).facet(coat, [[-2, 3.1, 0], [-0.7, 2.2, 0], [-0.8, 1.4, 0]]);
    b.block(red, 0.9, 1.5, 3.1, 3.6, -0.1, 0.1, false).rod(P.box, [1.5, 2.7, 0], [2.1, 2.5, 0], 0.18, { to: 0.03, sides: 3 });
    for (const s of [-0.35, 0.35]) b.rod(P.box, [0, 0, s], [0, 0.9, s], 0.13, { sides: 3, open: true });
  }, turn);
}

/** One of the thin dark trees of the south. */
export function cypress(b: Site, u: number, w: number, high: number, r: number, v = 0.5): void {
  b.rod(P.brown, [u, v, w], [u, v + 3, w], r * 0.3, { sides: 5, open: true });
  lathe(b, paint('#556b45', 'needles'), [[0.01, v + 1.5], [r * 0.6, v + 1.9], [r, v + high * 0.18], [r * 0.92, v + high * 0.45], [r * 0.56, v + high * 0.76], [0.01, v + high]], u, w);
}

/** What somebody wears over their clothes who sells or cooks. It goes where the figure is. */
export function apron(b: Site, u: number, w: number, turn = 0, coat: Paint = PAINTED, v = 0.5): void {
  b.at(u, v, w, () => b.shape(coat, [[-1.1, 2.4], [1.1, 2.4], [1.2, 7.8], [-1.2, 7.8]], 0.95), turn);
}

/** A churn for milk, with its lid on. */
export function churn(b: Site, u: number, w: number, v = 0.5): void {
  b.rod(P.steel, [u, v, w], [u, v + 3.4, w], 1.15, { sides: 8 }).rod(P.steel, [u, v + 3.4, w], [u, v + 4.3, w], 1.15, { to: 0.7, sides: 8, open: true }).rod(P.alu, [u, v + 4.3, w], [u, v + 5, w], 0.95, { sides: 8 });
}

/** One of the birds that wait for crumbs. */
export function sparrow(b: Site, u: number, w: number, turn = 0, v = 0.5, coat: Paint = paint('#8a7460', 'bare')): void {
  b.at(u, v, w, () => {
    b.ball(coat, 0, 0.75, 0, 0.85, 0.6, 0.55, { round: 6, rows: 3 }).ball(coat, 0.65, 1.3, 0, 0.42, 0.4, 0.38, { round: 5, rows: 3 });
    b.facet(coat, [[-0.4, 0.9, 0.3], [-0.4, 0.9, -0.3], [-1.7, 1.1, 0]]).rod(P.dark, [0, 0, 0], [0, 0.5, 0], 0.2, { sides: 3, open: true });
  }, turn);
}
