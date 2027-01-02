import { type Paint, atWindow, lamplit, paint } from '../../drawing/ink';
import { P, posy } from './parts';
import type { SignPen } from './pen';
import { type Drawing, drawing } from './sheet';
import type { Site, Spot } from './site';

/** What old towns and villages in Europe have in common: stone and oak, windows with shutters and geraniums, dormers, chimneys with pots, spires and battlements. */

export const SLATE = paint('#6b7683', 'tiles');
export const SLATE_EDGE = paint('#56606c');
export const CLAY = paint('#b8583a', 'tiles');
export const CLAY_EDGE = paint('#98452e');
/** Sandstone, and the same where it is cut to a shape. */
export const STONE = paint('#cdb78c', 'bricks');
export const TRIM = paint('#e4d8ba');
export const COPING = paint('#b5a98f');
export const BRICK = paint('#b0593f', 'bricks');
export const OAK = paint('#6a4630');
export const PAINTED = paint('#f0e8d6');
export const LEAD = paint('#8b949b');
/** Sheets of zinc with standing seams, as on the roofs of Paris. */
export const ZINC = paint('#939ea6', 'ribs');
export const SETTS = paint('#b0a692', 'setts');
export const LAWN = paint('#94a565', 'lawn');
export const GRAVEL = paint('#cfc09c', 'ground');
export const GILT = paint('#d6a63e', 'bare');
export const CAST_IRON = paint('#3f4a48', 'bare');
export const GREEN = paint('#4f7358');
/** What shines in a lantern. */
export const LAMPLIGHT = lamplit('#f6e3a0');

export const GERANIUMS = ['#cf3d34', '#d95a4a', '#e08a92'];
export const ROSES = ['#d9687a', '#efc4bd', '#c8485a'];

export const sign = (name: string, width: number, height: number, draw: (pen: SignPen) => void, px = 13): Drawing => drawing(`europe:${name}`, width, height, draw, px);

export type Point = readonly [u: number, v: number];

// ---------------------------------------------------------------------------
// Walls

/** An arch from its right foot over to its left one: round, flatter than that, or pointed. */
export function arc(u: number, half: number, foot: number, rise = half, { pointed = false, n = 8 }: { pointed?: boolean; n?: number } = {}): Point[] {
  return Array.from({ length: n + 1 }, (_, i): Point => {
    const t = i / n;
    if (!pointed) return [u + half * Math.cos(t * Math.PI), foot + rise * Math.sin(t * Math.PI)];
    // two bows that lean against each other, each drawn round the foot of the other one
    const lean = Math.min(t, 1 - t) * 2 * (Math.PI / 3);
    return [u + Math.sign(0.5 - t) * half * (2 * Math.cos(lean) - 1), foot + (rise * Math.sin(lean)) / Math.sin(Math.PI / 3)];
  });
}

/** The outline of an opening with an arch over it, for painting on a wall. */
export const arched = (u: number, half: number, v: number, foot: number, rise = half, kind: { pointed?: boolean; n?: number } = {}): Point[] => [[u - half, v], [u + half, v], ...arc(u, half, foot, rise, kind)];

interface Arch {
  u: number;
  half: number;
  /** Where the arch springs, and how much higher it reaches. */
  foot: number;
  rise?: number;
  pointed?: boolean;
}

/** A wall from w0 to w1 with real arches through it, each with a ring of cut stone on the faces that are named, and `within` on the inside. */
export function arcade(b: Site, coat: Paint, stone: Paint, [u0, u1]: Point, [v0, v1]: Point, [w0, w1]: Point, arches: readonly Arch[], { ring = 1.3, faces = 'front', n = 10, within = stone }: { ring?: number; faces?: 'front' | 'both'; n?: number; within?: Paint } = {}): void {
  /** A patch on the front, and the same one on the back. */
  const both = (paintOf: Paint, points: readonly Point[], off = 0, back = true): void => {
    b.facet(paintOf, points.map(([u, v]): Spot => [u, v, w1 + off]));
    if (back) b.facet(paintOf, [...points].reverse().map(([u, v]): Spot => [u, v, w0 - off]));
  };
  let from = u0;
  for (const { u, half, foot, rise = half, pointed } of arches) {
    if (u - half > from) both(coat, [[from, v0], [u - half, v0], [u - half, v1], [from, v1]]);
    from = u + half;
    const bow = arc(u, half, foot, rise, { pointed, n });
    const outer = arc(u, half + ring, foot, rise + ring, { pointed, n });
    for (let i = 0; i < n; i++) {
      const [a, c] = [bow[i], bow[i + 1]];
      both(coat, [c, a, [a[0], v1], [c[0], v1]]);
      both(stone, [a, outer[i], outer[i + 1], c], 0.12, faces === 'both');
      b.facet(within, [[a[0], a[1], w1], [a[0], a[1], w0], [c[0], c[1], w0], [c[0], c[1], w1]]);
    }
    for (const s of [-1, 1]) {
      const [near, far] = [u + s * half, u + s * (half + ring)];
      both(stone, s < 0 ? [[far, v0], [near, v0], [near, foot], [far, foot]] : [[near, v0], [far, v0], [far, foot], [near, foot]], 0.12, faces === 'both');
      b.facet(within, s < 0 ? [[near, v0, w1], [near, v0, w0], [near, foot, w0], [near, foot, w1]] : [[near, v0, w0], [near, v0, w1], [near, foot, w1], [near, foot, w0]]);
    }
  }
  both(coat, [[from, v0], [u1, v0], [u1, v1], [from, v1]]);
  for (const s of [-1, 1]) {
    const u = s < 0 ? u0 : u1;
    b.facet(coat, s < 0 ? [[u, v0, w0], [u, v0, w1], [u, v1, w1], [u, v1, w0]] : [[u, v0, w1], [u, v0, w0], [u, v1, w0], [u, v1, w1]]);
  }
}

/** A wall whose edges step or swing in as it goes up, from w0 to w1. Its right-hand edge is given from below, half the width and the height at a time, and both edges are of stone. */
export function shapedWall(b: Site, coat: Paint, stone: Paint, edge: readonly Point[], w0: number, w1: number): void {
  for (let i = 1; i < edge.length; i++) {
    const [[h0, v0], [h1, v1]] = [edge[i - 1], edge[i]];
    if (v1 > v0) b.facet(coat, [[-h0, v0, w1], [h0, v0, w1], [h1, v1, w1], [-h1, v1, w1]]).facet(coat, [[h0, v0, w0], [-h0, v0, w0], [-h1, v1, w0], [h1, v1, w0]]);
    b.facet(stone, [[h0, v0, w1], [h0, v0, w0], [h1, v1, w0], [h1, v1, w1]]).facet(stone, [[-h0, v0, w0], [-h0, v0, w1], [-h1, v1, w1], [-h1, v1, w0]]);
  }
}

/** Something upright from v0 to v1. Its outline is given as seen from above, u to the right and w towards the viewer, beginning at the left. */
export function upright(b: Site, coat: Paint, plan: readonly Point[], v0: number, v1: number, casts = true): void {
  b.at(0, 0, 0, () => b.prism(coat, plan.map(([u, w]): Point => [u, -w]), v0, v1, casts), 0, Math.PI / 2);
}

/** Cut stones up the corner of a house, a long one and a short one by turns, reaching to the right of u or, if `side` says so, to the left. */
export function quoins(b: Site, coat: Paint, u: number, v0: number, v1: number, side: 1 | -1, high = 2.7, long = 2.8): void {
  const count = Math.round((v1 - v0) / high);
  const each = (v1 - v0) / count;
  for (let i = 0; i < count; i++) {
    const far = u + side * (i % 2 ? long * 0.62 : long);
    b.rect(coat, Math.min(u, far), Math.max(u, far), v0 + i * each, v0 + (i + 0.86) * each, 0.12);
  }
}

/** A beam that shows in a wall, from one point to another. */
export function beam(b: Site, coat: Paint, [u0, v0]: Point, [u1, v1]: Point, thick = 1, w = 0.2): void {
  const long = Math.hypot(u1 - u0, v1 - v0);
  const [x, y] = [(-(v1 - v0) * thick) / long / 2, ((u1 - u0) * thick) / long / 2];
  b.shape(coat, [[u0 - x, v0 - y], [u1 - x, v1 - y], [u1 + x, v1 + y], [u0 + x, v0 + y]], w);
}

/** The top of a wall that somebody means to defend, from w0 to w1. */
export function battlements(b: Site, coat: Paint, u0: number, u1: number, v: number, [w0, w1]: Point, { low = 2, high = 3, tooth = 3.4 }: { low?: number; high?: number; tooth?: number } = {}): void {
  b.block(coat, u0, u1, v, v + low, w0, w1);
  const count = Math.max(2, Math.round((u1 - u0 + tooth * 0.7) / (tooth * 1.7)));
  const step = (u1 - u0 - tooth) / (count - 1);
  for (let i = 0; i < count; i++) b.block(coat, u0 + i * step, u0 + i * step + tooth, v + low, v + low + high, w0, w1, false);
}

// ---------------------------------------------------------------------------
// Windows

export interface Casement {
  frame?: Paint;
  glass?: Paint;
  /** Stone, wood or plaster round the opening, and how wide it is. */
  round?: Paint;
  band?: number;
  /** How many panes there are side by side, and one above the other. */
  panes?: Point;
  shutters?: Paint;
  /** Flowers on the sill, in these colours. */
  flowers?: readonly string[];
  /** How much higher than its sides the middle of the window reaches, if it has an arch. */
  arch?: number;
  pointed?: boolean;
  /** With no colour given it has none. */
  sill?: Paint | null;
  curtains?: boolean;
  w?: number;
}

/** A window whose leaves open like doors, its lower edge in the middle at (u, v). The height is that of its sides. */
export function casement(b: Site, u: number, v: number, wide: number, high: number, { frame = PAINTED, glass = P.glass, round, band = 0.9, panes = [2, 3], shutters, flowers, arch = 0, pointed, sill = round ?? TRIM, curtains, w = 0 }: Casement = {}): void {
  const h = wide / 2;
  const flat = (coat: Paint, more: number, out: number): void => {
    if (arch) b.shape(coat, arched(u, h + more, v - more, v + high, arch + more, { pointed, n: pointed ? 8 : 6 }), w + out);
    else b.rect(coat, u - h - more, u + h + more, v - more, v + high + more, w + out);
  };
  if (round) flat(round, band, 0.1);
  flat(frame, 0, round ? 0.2 : 0.12);
  // one lamp behind all of it
  flat(atWindow(glass, u, v), -0.35, 0.3);
  if (curtains) for (const s of [-1, 1]) b.shape(atWindow(P.curtain, u, v), s < 0 ? [[u - h + 0.35, v + 0.35], [u - h * 0.72, v + 0.35], [u - h * 0.4, v + high - 0.35], [u - h + 0.35, v + high - 0.35]] : [[u + h * 0.72, v + 0.35], [u + h - 0.35, v + 0.35], [u + h - 0.35, v + high - 0.35], [u + h * 0.4, v + high - 0.35]], w + 0.4);
  const [across, up] = panes;
  for (let i = 1; i < across; i++) {
    const [x, thick] = [u - h + (wide * i) / across, i * 2 === across ? 0.24 : 0.13];
    b.rect(frame, x - thick, x + thick, v, v + high + arch * (i * 2 === across ? 0.94 : 0.7), w + 0.5);
  }
  for (let i = 1; i < up; i++) b.rect(frame, u - h, u + h, v + (high * i) / up - 0.13, v + (high * i) / up + 0.13, w + 0.5);
  if (arch) b.rect(frame, u - h, u + h, v + high - 0.2, v + high + 0.2, w + 0.5);
  if (shutters) {
    const from = h + (round ? band * 0.6 : 0.2);
    for (const s of [-1, 1]) b.block(shutters, u + (s < 0 ? -from - h * 0.98 : from), u + (s < 0 ? -from : from + h * 0.98), v - 0.2, v + high + 0.2, w, w + 0.45, false);
  }
  if (sill) b.block(sill, u - h - band, u + h + band, v - band - 0.5, v - 0.2, w, w + 1, false);
  if (flowers) flowerBox(b, u, v, wide + 0.6, flowers, w + 0.5);
}

/** A box full of flowers before a window whose lower edge is at v. */
export function flowerBox(b: Site, u: number, v: number, wide: number, colours: readonly string[], w = 0, coat: Paint = OAK): void {
  b.block(coat, u - wide / 2, u + wide / 2, v - 0.9, v + 0.5, w, w + 1.5, false);
  posy(b, u, v + 0.2, w + 1, 1.2, colours, wide / 2);
}

// ---------------------------------------------------------------------------
// Roofs and towers

/** Four slopes between two rectangles, given by half their width and depth: the steep lower part of a roof, or a pointed one. In the model's own axes. */
export function slopes(b: Site, tiles: Paint, [x0, v0, z0]: Spot, [x1, v1, z1]: Spot, x = 0, z = 0, edge?: Paint): void {
  for (const s of [1, -1]) {
    const at = (px: number, v: number, pz: number): Spot => [x + s * px, v, z + s * pz];
    b.facet(tiles, x1 ? [at(-x0, v0, z0), at(x0, v0, z0), at(x1, v1, z1), at(-x1, v1, z1)] : [at(-x0, v0, z0), at(x0, v0, z0), at(0, v1, z1)]);
    b.facet(tiles, z1 ? [at(x0, v0, z0), at(x0, v0, -z0), at(x1, v1, -z1), at(x1, v1, z1)] : [at(x0, v0, z0), at(x0, v0, -z0), at(x1, v1, 0)]);
    if (edge) for (const side of [1, -1]) b.rod(edge, at(x0, v0, side * z0), at(x1, v1, side * z1), 0.5, { sides: 4, open: true });
  }
  if (edge && x1 && !z1) b.rod(edge, [x - x1 - 0.4, v1, z], [x + x1 + 0.4, v1, z], 0.6, { sides: 6 });
}

/** Something with n flat sides whose radius changes with the height, as these pairs say: a tower, a spire, an onion. In the model's own axes. */
export function turned(b: Site, coat: Paint, n: number, outline: ReadonlyArray<readonly [r: number, v: number]>, x = 0, z = 0, turn = 0): void {
  b.skin(coat, outline.length - 1, n, (i, k) => {
    const [r, v] = outline[k];
    const a = (-((i % n) + 0.5) / n) * Math.PI * 2 + turn;
    return [x + r * Math.sin(a), v, z - r * Math.cos(a)];
  });
}

/** Something round whose radius changes with the height, as these pairs say, standing around (u, w). */
export function lathe(b: Site, coat: Paint, outline: ReadonlyArray<readonly [r: number, v: number]>, u: number, w: number, sides = 9): void {
  outline.slice(1).forEach(([to, v], i) => b.rod(coat, [u, outline[i][1], w], [u, v, w], outline[i][0], { to, sides, open: true }));
}

interface Dormer {
  wide: number;
  /** Of its front up to the eaves, and from there to the ridge. */
  high: number;
  rise: number;
  /** How far it runs back, which has to be into the roof. */
  deep: number;
  wall: Paint;
  tiles: Paint;
  over?: number;
  window?: Casement;
}

/** A dormer, its front at w and its foot in the middle at (u, v). */
export function dormer(b: Site, u: number, v: number, w: number, { wide, high, rise, deep, wall, tiles, over = 0.8, window = {} }: Dormer): void {
  const [h, eave, top] = [wide / 2, v + high, v + high + rise];
  b.prism(wall, [[u - h, v], [u + h, v], [u + h, eave], [u, top], [u - h, eave]], w - deep, w);
  const low = eave - (over * rise) / h;
  b.prism(tiles, [[u - h - over, low], [u, top], [u, top + 0.7], [u - h - over, low + 0.7]], w - deep, w + 0.7, false);
  b.prism(tiles, [[u, top], [u + h + over, low], [u + h + over, low + 0.7], [u, top + 0.7]], w - deep, w + 0.7, false);
  casement(b, u, v + 1.4, wide - 2.4, high - 2, { sill: null, panes: [2, 2], ...window, w });
}

/** A small one of metal with a round window, its foot in the middle at (u, v). */
export function roundDormer(b: Site, u: number, v: number, w: number, r: number, deep: number, coat: Paint = LEAD): void {
  const [h, middle] = [r + 0.8, v + r + 0.7];
  b.prism(coat, [[u - h, v], [u + h, v], ...arc(u, h, middle, h, { n: 5 })], w - deep, w);
  b.disc(PAINTED, u, middle, r, w + 0.1, 10).disc(P.glass, u, middle, r - 0.4, w + 0.2, 10).rect(PAINTED, u - 0.13, u + 0.13, middle - r + 0.2, middle + r - 0.2, w + 0.3).rect(PAINTED, u - r + 0.2, u + r - 0.2, middle - 0.13, middle + 0.13, w + 0.3);
}

/** A chimney with a cap of stone, and its pots in a row along the longer side. */
export function chimney(b: Site, coat: Paint, u: number, v0: number, v1: number, w: number, wide: number, deep: number, pots: number, pot: Paint = P.pot): void {
  const [x, z] = [wide / 2, deep / 2];
  b.block(coat, u - x, u + x, v0, v1, w - z, w + z).block(COPING, u - x - 0.45, u + x + 0.45, v1, v1 + 0.8, w - z - 0.45, w + z + 0.45, false);
  for (let i = 0; i < pots; i++) {
    const k = (i + 0.5) / pots - 0.5;
    const [a, c] = wide > deep ? [u + k * wide, w] : [u, w + k * deep];
    b.rod(pot, [a, v1 + 0.8, c], [a, v1 + 3.4, c], 0.85, { to: 0.68, sides: 6 });
  }
}

/** A cock of gilded sheet that turns with the wind, its feet at v. */
export function weathercock(b: Site, u: number, v: number, w: number, k = 1): void {
  for (const part of [[[-0.5, 0], [0.5, 0], [1.3, 1.2], [1, 1.7], [-1, 1.5], [-1.2, 0.9]], [[-1.1, 0.8], [-0.7, 1.5], [-1.1, 2.9], [-2.2, 2.6], [-2.4, 1.7]], [[0.6, 1.3], [1.3, 1.1], [1.9, 2.4], [1.7, 3], [1.1, 2.9]]]) b.prism(GILT, part.map(([x, y]): Point => [u + x * k, v + y * k]), w - 0.13, w + 0.13, false);
}

// ---------------------------------------------------------------------------
// Shops

interface Shopfront {
  /** Panes from here to there, and the same for the door. */
  windows: readonly Point[];
  door?: Point;
  /** Up to the board with the name, and from the pavement to the glass. */
  high?: number;
  sill?: number;
  /** What the panels and the door are painted. */
  panel?: Paint;
}

/** A shop front of painted wood from u0 to u1: panels below, glass over them, and a cornice over the board with the name. What lies in the windows goes to w = 1.2. */
export function shopfront(b: Site, coat: Paint, [u0, u1]: Point, name: Drawing, { windows, door, high = 15.2, sill = 4.6, panel = coat }: Shopfront): void {
  const top = high + name.height + 0.8;
  b.block(coat, u0, u1, 0.5, top, 0, 1).block(coat, u0 - 0.5, u1 + 0.5, top, top + 0.9, 0, 2.4, false).drawn(name, (u0 + u1) / 2, high + 0.4, 1.12);
  for (const [a, c] of windows) {
    b.rect(P.glass, a, c, sill, high - 0.6, 1.1).rect(panel, a, c, 1.4, sill - 0.9, 1.1);
    const panes = Math.max(1, Math.round((c - a) / 4.6));
    for (let i = 1; i < panes; i++) b.rect(coat, a + ((c - a) * i) / panes - 0.16, a + ((c - a) * i) / panes + 0.16, sill, high - 0.6, 1.35);
    b.rect(coat, a, c, high - 3.6, high - 3.2, 1.35);
  }
  if (door) {
    const [a, c] = door;
    b.rect(panel, a, c, 0.6, high - 0.6, 1.1).rect(P.glass, a + 0.8, c - 0.8, 5.6, high - 3.8, 1.2).rect(P.glass, a + 0.4, c - 0.4, high - 2.9, high - 1, 1.2).rect(GILT, c - 0.6, c - 0.3, 5.4, 7.4, 1.35);
  }
  const edges = [u0 + 0.6, u1 - 0.6, ...[...windows, ...(door ? [door] : [])].map(([a]) => a - 0.8).filter((a) => a > u0 + 1.4)];
  for (const u of edges) b.block(coat, u - 0.5, u + 0.5, 0.5, high, 1, 1.7, false);
}

/** A sign that hangs from an iron bar, to be read by whoever comes along the street. */
export function hangingSign(b: Site, what: Drawing, coat: Paint, u: number, v: number, out = 1.4): void {
  const [top, far] = [v + what.height, out + what.width];
  b.flag(what, coat, u, v, out, 0.7, true);
  b.block(CAST_IRON, u - 0.22, u + 0.22, top + 1, top + 1.45, 0, far + 0.5, false).rod(CAST_IRON, [u, top + 4.4, 0], [u, top + 1.3, far * 0.72], 0.18, { sides: 4 });
  for (const w of [out + 0.7, far - 0.7]) b.block(CAST_IRON, u - 0.12, u + 0.12, top, top + 1, w - 0.12, w + 0.12, false);
}
