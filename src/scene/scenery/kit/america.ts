import { type Paint, atWindow, lamplit, paint } from '../../drawing/ink';
import { P, type RoofPlan, bars } from './parts';
import type { SignPen } from './pen';
import { type Drawing, drawing } from './sheet';
import type { Site, Spot } from './site';

/** What the towns and farms of America are built with: boards, shingles and pressed tin, windows that slide up, and signs that somebody painted by hand. */

export const [WHITE, CLAPBOARD, SHINGLES, BRICK] = [paint('#ece4d0'), paint('#e9e0c9', 'boards'), paint('#7d7467', 'tiles'), paint('#ab5d45', 'bricks')];
/** Bare iron, zinc and brass. */
export const [IRON, ZINC, BRASS] = [paint('#4d4a47', 'bare'), paint('#a7aea8'), paint('#c9a14a', 'bare')];
/** Hay and straw, and what the cattle and the engines drink. */
export const [HAY, WATER] = [paint('#d8b45c', 'needles'), paint('#86a9a6', 'bare')];
/** The gap between two planks. */
const JOINT = paint('#7c6750', 'bare', 0.4);
/** The globe of a lamp, and tubes of neon. */
export const [LAMP, NEON_RED, NEON_BLUE] = [lamplit('#f3e2b0'), lamplit('#df5a45'), lamplit('#5fa3ad')];
/** The light of a red tube. */
export const REDDISH = [1, 0.36, 0.26] as const;

/** Something painted on boards, on tin or on a wall. */
export const sign = (name: string, width: number, height: number, draw: (pen: SignPen) => void, px = 12): Drawing => drawing(`america:${name}`, width, height, draw, px);

// ---------------------------------------------------------------------------
// Openings

interface Hung {
  frame?: Paint;
  glass?: Paint;
  /** A blind half way down, or lace at both sides. */
  inside?: 'blind' | 'lace';
  /** Upright bars in each of the two sashes. */
  bars?: number;
  /** No board over it, where there is a wall of another make round it. */
  plain?: boolean;
}

/** A window of two sashes that slide up and down, in a casing of boards, its lower edge in the middle at (u, v). */
export function hung(b: Site, u: number, v: number, width: number, height: number, { frame = WHITE, glass = P.glass, inside, bars: upright = 0, plain }: Hung = {}): void {
  const h = width / 2;
  // one lamp behind all of it
  const [pane, curtain] = [atWindow(glass, u, v), atWindow(P.curtain, u, v)];
  b.rect(frame, u - h - 0.7, u + h + 0.7, v - 0.2, v + height + 0.8, 0.15).rect(pane, u - h, u + h, v, v + height, 0.3);
  if (inside === 'blind') b.rect(curtain, u - h, u + h, v + height * 0.62, v + height, 0.42);
  if (inside === 'lace') for (const s of [-1, 1]) b.shape(curtain, s < 0 ? [[u - h, v], [u - h * 0.7, v], [u - h * 0.25, v + height], [u - h, v + height]] : [[u + h * 0.7, v], [u + h, v], [u + h, v + height], [u + h * 0.25, v + height]], 0.42);
  b.rect(frame, u - h, u + h, v + height / 2 - 0.22, v + height / 2 + 0.22, 0.54);
  for (let i = 1; i <= upright; i++) b.rect(frame, u - h + (width * i) / (upright + 1) - 0.13, u - h + (width * i) / (upright + 1) + 0.13, v, v + height, 0.54);
  b.block(frame, u - h - 1, u + h + 1, v - 0.9, v - 0.2, 0, 1, false);
  if (!plain) b.block(frame, u - h - 1, u + h + 1, v + height + 0.8, v + height + 1.4, 0, 0.8, false);
}

interface Door {
  wide?: number;
  high?: number;
  frame?: Paint;
  /** Glass in its upper half, in nearly all of it, or none. */
  glass?: 'half' | 'full' | 'none';
}

/** A door with panels below and mostly glass above, its foot in the middle at (u, v). */
export function door(b: Site, u: number, v: number, coat: Paint, { wide = 5.8, high = 13.2, frame = WHITE, glass = 'half' }: Door = {}): void {
  const h = wide / 2;
  b.rect(frame, u - h - 0.8, u + h + 0.8, v, v + high + 0.9, 0.15).rect(coat, u - h, u + h, v, v + high, 0.3);
  const from = glass === 'none' ? high : high * (glass === 'full' ? 0.2 : 0.48);
  if (glass !== 'none') b.rect(P.glass, u - h + 0.8, u + h - 0.8, v + from, v + high - 0.9, 0.42);
  const panels = glass === 'full' ? [] : glass === 'half' ? [[1, from - 0.8]] : [[1, high * 0.44], [high * 0.5, high - 0.9]];
  for (const [v0, v1] of panels) for (const s of [-1, 1]) b.rect(frame, u + (s * h) / 2 - h * 0.32, u + (s * h) / 2 + h * 0.32, v + v0, v + v1, 0.4).rect(coat, u + (s * h) / 2 - h * 0.24, u + (s * h) / 2 + h * 0.24, v + v0 + 0.3, v + v1 - 0.3, 0.5);
  b.disc(BRASS, u + h - 0.75, v + high * 0.44, 0.36, 0.6, 6);
}

/** A door of boards, in a frame and braced from corner to corner. It hangs `w` in front of the wall. */
export function braced(b: Site, u: number, v: number, wide: number, high: number, coat: Paint, trim: Paint = WHITE, w = 0.1): void {
  const [h, t, face] = [wide / 2, 0.8, w + 0.7];
  b.block(coat, u - h, u + h, v, v + high, w, w + 0.6, false);
  for (const s of [-1, 1]) b.shape(trim, [[u - s * (h - t) - 0.5, v + t], [u - s * (h - t) + 0.5, v + t], [u + s * (h - t) + 0.5, v + high - t], [u + s * (h - t) - 0.5, v + high - t]], face);
  for (const v0 of [v, v + high - t]) b.rect(trim, u - h, u + h, v0, v0 + t, face + 0.05);
  for (const u0 of [u - h, u + h - t]) b.rect(trim, u0, u0 + t, v + t, v + high - t, face + 0.05);
}

interface Closing {
  /** Slopes that close it above, and below if it does not stand on the ground. */
  roof?: readonly [Paint, number];
  foot?: readonly [Paint, number];
}

/** Part of a wall that stands out with three sides. `make` works on each of them in turn, from in front of the middle of its foot, and is told half its width. */
export function bay(b: Site, coat: Paint, u: number, v0: number, v1: number, wide: number, front: number, out: number, make: (half: number, side: -1 | 0 | 1) => void, { roof, foot }: Closing = {}): void {
  const [h, f] = [wide / 2, front / 2];
  const [long, turn] = [Math.hypot(h - f, out), Math.atan2(out, h - f)];
  for (const side of [-1, 0, 1] as const) {
    const half = side ? long / 2 : f;
    b.at(u + (side * (h + f)) / 2, v0, side ? out / 2 : out, () => {
      b.facet(coat, [[-half, 0, 0], [half, 0, 0], [half, v1 - v0, 0], [-half, v1 - v0, 0]]);
      make(half, side);
    }, side * turn);
  }
  for (const [closing, v, way] of [[roof, v1, 1], [foot, v0, -1]] as const) {
    if (!closing) continue;
    const [slope, high] = closing;
    const end = v + way * high;
    const patch = (corners: Spot[]): Site => b.facet(slope, way > 0 ? corners : corners.reverse());
    patch([[u - f, v, out], [u + f, v, out], [u + f, end, 0], [u - f, end, 0]]);
    patch([[u - h, v, 0], [u - f, v, out], [u - f, end, 0]]);
    patch([[u + f, v, out], [u + h, v, 0], [u + f, end, 0]]);
  }
}

// ---------------------------------------------------------------------------
// Roofs and porches

interface Wing extends Omit<RoofPlan, 'depth' | 'x' | 'z'> {
  /** Where its middle is, and how far its wall stands in front of the ridge of the large roof. */
  u: number;
  out: number;
  /** It begins on the slope, and not at the eaves: its walls come up out of the roof. */
  dormer?: boolean;
}

/** A smaller roof that comes out of a slope of a large one towards the viewer, with its gable in front. The large one has its ridge along u, at w = 0. */
export function wing(b: Site, tiles: Paint, large: Pick<RoofPlan, 'depth' | 'eave' | 'rise' | 'thick'>, { u, width, eave, rise, out, over = 1.8, thick = 1, wall, verge = tiles, ridge = tiles, dormer }: Wing): void {
  const half = width / 2;
  const pitch = rise / half;
  const [X, W] = [half + over, out + over];
  const [top, low] = [eave + rise + thick, eave - over * pitch + thick];
  const meets = (v: number): number => (large.depth / 2) * (1 - (v - large.eave - (large.thick ?? 1)) / large.rise);
  const [far, near] = [meets(top), Math.min(meets(low), W)];
  for (const s of [1, -1]) {
    const at = (x: number, v: number, w: number): Spot => [u + s * x, v, w];
    const patch = (coat: Paint, corners: Spot[]): Site => b.facet(coat, s > 0 ? corners : corners.reverse());
    patch(tiles, [at(X, low, W), at(X, low, near), at(0, top, far), at(0, top, W)]);
    patch(verge, [at(X, low - thick, W), at(X, low - thick, near), at(X, low, near), at(X, low, W)]);
    patch(verge, [at(0, top - thick, W), at(0, top - thick, far), at(X, low - thick, near), at(X, low - thick, W)]);
    patch(verge, [at(X, low - thick, W), at(X, low, W), at(0, top, W), at(0, top - thick, W)]);
  }
  if (wall && dormer) {
    const foot = large.eave + (large.thick ?? 1) + large.rise * (1 - (2 * out) / large.depth);
    b.facet(wall, [[u - half, foot, out], [u + half, foot, out], [u + half, eave, out], [u, eave + rise, out], [u - half, eave, out]]);
    b.facet(wall, [[u + half, foot, out], [u + half, eave, meets(eave)], [u + half, eave, out]]).facet(wall, [[u - half, foot, out], [u - half, eave, out], [u - half, eave, meets(eave)]]);
  } else if (wall) b.facet(wall, [[u - half, eave, out], [u + half, eave, out], [u, eave + rise, out]]);
  b.rod(ridge, [u, top + 0.1, W + 0.3], [u, top + 0.1, far], 0.7, { sides: 6, casts: true });
}

/** A wooden knee under a wide eave: a post on the wall, and a strut from its foot to where the eave is `drop` lower than at the wall. */
export function knee(b: Site, coat: Paint, u: number, eave: number, out: number, drop: number, long = 6.4): void {
  b.block(coat, u - 0.45, u + 0.45, eave - long, eave - 0.4, 0, 0.9, false);
  b.rod(coat, [u, eave - long + 0.5, 0.5], [u, eave - drop - 0.5, out], 0.5, { sides: 4, open: true }).rod(coat, [u, eave - 0.5, 0.2], [u, eave - drop - 0.5, out + 0.4], 0.5, { sides: 4 });
}

/** A railing between two posts of a porch: a rail for the hands, one near the floor, and thin bars. */
export function railing(b: Site, coat: Paint, u0: number, u1: number, v: number, w: number, high = 5.6): void {
  b.block(coat, u0, u1, v + high - 0.6, v + high, w - 0.4, w + 0.4, false).block(coat, u0, u1, v + 0.8, v + 1.3, w - 0.3, w + 0.3, false);
  bars(b, coat, u0 + 0.7, u1 - 0.7, v + 1.3, v + high - 0.6, w, Math.max(2, Math.round((u1 - u0) / 1.5)), 0.4);
}

/** A low fence of white pickets along a line, its face towards the viewer. */
export function picketFence(b: Site, u0: number, u1: number, w: number, high = 5.4, v = 0.5): void {
  b.afar(1.6, () => {
    for (const up of [1.4, high - 1.6]) b.block(WHITE, u0, u1, v + up, v + up + 0.5, w - 0.6, w - 0.1, false);
    const count = Math.max(2, Math.round((u1 - u0) / 1.9));
    for (let i = 0; i < count; i++) {
      const u = u0 + ((i + 0.5) * (u1 - u0)) / count;
      b.shape(WHITE, [[u - 0.5, v], [u + 0.5, v], [u + 0.5, v + high - 0.6], [u, v + high], [u - 0.5, v + high - 0.6]], w).at(0, 0, w - 0.7, () => b.shape(WHITE, [[-u - 0.5, v], [-u + 0.5, v], [-u + 0.5, v + high - 0.6], [-u, v + high], [-u - 0.5, v + high - 0.6]], 0), Math.PI);
    }
  }, () => b.block(WHITE, u0, u1, v, v + high - 0.3, w - 0.6, w, false));
}

/** Posts with rails nailed to them, to keep the cattle in. */
export function railFence(b: Site, coat: Paint, u0: number, u1: number, w: number, rails: readonly number[] = [2.2, 4.4], high = 6): void {
  const count = Math.max(1, Math.round((u1 - u0) / 9));
  for (let i = 0; i <= count; i++) b.block(coat, u0 + ((u1 - u0) * i) / count - 0.45, u0 + ((u1 - u0) * i) / count + 0.45, 0.5, high, w - 0.9, w, false);
  for (const v of rails) b.block(coat, u0, u1, v, v + 0.8, w, w + 0.35, false);
}

/** A floor of planks laid from front to back, on whatever holds it. */
export function deck(b: Site, coat: Paint, u0: number, u1: number, v0: number, v1: number, w0: number, w1: number, plank = 3): void {
  b.block(coat, u0, u1, v0, v1, w0, w1, false);
  const count = Math.round((u1 - u0) / plank);
  b.at(0, v1, 0, () => {
    for (let i = 1; i < count; i++) b.rect(JOINT, u0 + ((u1 - u0) * i) / count - 0.09, u0 + ((u1 - u0) * i) / count + 0.09, -w1, -w0, 0.04);
  }, 0, Math.PI / 2);
}

/** A cornice of pressed tin, which stands out further with every moulding, on brackets. */
export function cornice(b: Site, coat: Paint, u0: number, u1: number, v: number, { high = 5, out = 3, brackets = Math.round((u1 - u0) / 4), shade = coat }: { high?: number; out?: number; brackets?: number; shade?: Paint } = {}): void {
  b.block(coat, u0, u1, v, v + high * 0.16, 0, out * 0.35, false).block(shade, u0 + 0.2, u1 - 0.2, v + high * 0.16, v + high * 0.62, 0, out * 0.2, false);
  b.block(coat, u0 - 0.4, u1 + 0.4, v + high * 0.62, v + high * 0.82, 0, out * 0.75, false).block(coat, u0 - 0.8, u1 + 0.8, v + high * 0.82, v + high, 0, out);
  // of a bracket only the sides and the front can be seen
  const [near, far, low, middle, up] = [out * 0.2, out * 0.66, v + high * 0.16, v + high * 0.34, v + high * 0.62];
  for (let i = 0; i <= brackets; i++) {
    const [a, c] = [u0 + 0.25 + ((u1 - u0 - 1.2) * i) / brackets, u0 + 0.95 + ((u1 - u0 - 1.2) * i) / brackets];
    const side = (u: number): Spot[] => [[u, low, near], [u, middle, out * 0.42], [u, up, far], [u, up, near]];
    b.facet(coat, side(a), false).facet(coat, side(c).reverse(), false);
    b.facet(coat, [[a, low, near], [c, low, near], [c, middle, out * 0.42], [a, middle, out * 0.42]], false).facet(coat, [[a, middle, out * 0.42], [c, middle, out * 0.42], [c, up, far], [a, up, far]], false);
  }
}

/**
 * Iron balconies before the windows of so many floors, with a steep ladder from each to the next. The last bit down to the ground is
 * drawn up, so that nobody can come in that way.
 */
export function fireEscape(b: Site, u0: number, u1: number, floors: readonly number[], coat = IRON, deep = 4.6): void {
  const [steps, high] = [paint('#4d4a47', 'boards'), 5];
  floors.forEach((v, i) => {
    b.block(coat, u0, u1, v - 0.4, v, 0, deep, false);
    for (const up of [2.5, high]) {
      b.block(coat, u0, u1, v + up - 0.25, v + up, deep - 0.25, deep, false);
      for (const u of [u0, u1 - 0.25]) b.block(coat, u, u + 0.25, v + up - 0.25, v + up, 0, deep - 0.25, false);
    }
    bars(b, coat, u0 + 0.12, u1 - 0.12, v, v + high, deep - 0.12, Math.round((u1 - u0) / 1.7), 0.22);
    for (const u of [u0 + 0.5, u1 - 0.5]) b.rod(coat, [u, v - 3.6, 0], [u, v - 0.4, deep - 0.5], 0.2, { sides: 3, open: true });
    // up to the next floor, or down as far as it reaches
    const next = floors[i + 1];
    const [a, c, low, top] = next ? (i % 2 ? [u1 - 1, u0 + 2.4, v, next] : [u0 + 1, u1 - 2.4, v, next]) : [0, 0, 0, 0];
    if (next) flight(b, steps, a, c, low, top, deep - 2.4, deep - 0.5);
  });
  const [low, u] = [floors[0], u1 - 2.4];
  for (const x of [u, u + 1.5]) b.rod(coat, [x, low - 7, deep + 0.15], [x, low + 1.4, deep + 0.15], 0.14, { sides: 3 });
  for (let v = low - 6.4; v < low; v += 1.3) b.rod(coat, [u, v, deep + 0.15], [u + 1.5, v, deep + 0.15], 0.1, { sides: 3, open: true });
}

/** Steps so steep that they are half a ladder, from (a, low) to (c, top), between two distances from the wall. */
function flight(b: Site, coat: Paint, a: number, c: number, low: number, top: number, w0: number, w1: number): void {
  const across: Spot[] = [[a, low, w1], [a, low, w0], [c, top, w0], [c, top, w1]];
  if (c > a) across.reverse();
  b.facet(coat, across, false).facet(coat, across.map(([u, v, w]): Spot => [u, v - 0.12, w]).reverse(), false);
  for (const w of [w0, w1]) b.rod(IRON, [a, low, w], [c, top, w], 0.24, { sides: 4, open: true });
  b.rod(IRON, [a, low + 3.6, w1], [c, top + 3.6, w1], 0.14, { sides: 3 }).rod(IRON, [a, low, w1], [a, low + 3.6, w1], 0.14, { sides: 3 });
}

interface Tower {
  /** Half its width at the foot and at the top, and where the one and the other is. */
  foot: number;
  top: number;
  v0: number;
  v1: number;
  bays: number;
  /** How thick a leg is, a girt from one to the next, and a tie from corner to corner. */
  leg: number;
  girt?: number;
  tie?: number;
  /** Each bay is so much lower than the one below it. */
  less?: number;
  /** No ties in front of the lowest bay, so that one can get in. */
  open?: boolean;
  /** Girts and ties of another colour: what is so thin gets nearly black between the lines round it. */
  thin?: Paint;
}

/** Four legs that lean towards each other, with girts all round and ties crossed between them. */
export function tower(b: Site, coat: Paint, { foot, top, v0, v1, bays, leg, girt = leg * 0.6, tie = 0.15, less = 1, open, thin = coat }: Tower): void {
  const heights = [0];
  for (let k = 0; k < bays; k++) heights.push(heights[k] + less ** k);
  const at = (k: number, i: number): Spot => {
    const t = heights[k] / heights[bays];
    const h = foot + (top - foot) * t;
    return [i % 3 ? h : -h, v0 + (v1 - v0) * t, i < 2 ? h : -h];
  };
  for (let i = 0; i < 4; i++) {
    const next = (i + 1) % 4;
    b.rod(coat, at(0, i), at(bays, i), leg, { sides: leg > 0.6 ? 6 : 4, open: true, casts: true });
    for (let k = 0; k < bays; k++) {
      b.rod(thin, at(k + 1, i), at(k + 1, next), girt, { sides: 4, open: true });
      if (!open || k || i) b.rod(thin, at(k, i), at(k + 1, next), tie, { sides: 3, open: true }).rod(thin, at(k, next), at(k + 1, i), tie, { sides: 3, open: true });
    }
  }
}

/** A thin hoop that lies flat round the upright through (0, 0). */
export function hoop(b: Site, coat: Paint, v: number, r: number, thick: number, sides: number): void {
  const at = (i: number): Spot => [r * Math.sin((i / sides) * Math.PI * 2), v, r * Math.cos((i / sides) * Math.PI * 2)];
  for (let i = 0; i < sides; i++) b.rod(coat, at(i), at(i + 1), thick, { sides: 3, open: true });
}

/** A ladder with its foot at (u, v0, w0), leaning as far as (u, v1, w1). */
export function ladder(b: Site, coat: Paint, u: number, v0: number, v1: number, w0: number, w1 = w0, wide = 2, step = 1.9): void {
  const count = Math.round((v1 - v0) / step);
  for (const s of [-1, 1]) b.rod(coat, [u + (s * wide) / 2, v0, w0], [u + (s * wide) / 2, v1, w1], 0.17, { sides: 3 });
  for (let i = 1; i < count; i++) {
    const w = w0 + ((w1 - w0) * i) / count;
    b.rod(coat, [u - wide / 2, v0 + ((v1 - v0) * i) / count, w], [u + wide / 2, v0 + ((v1 - v0) * i) / count, w], 0.12, { sides: 3, open: true });
  }
}

// ---------------------------------------------------------------------------
// What stands about

/** Hay pressed into a block, with two strings round it. */
export function bale(b: Site, u: number, v: number, w: number, turn = 0): void {
  b.at(u, v, w, () => {
    b.block(HAY, -2.6, 2.6, 0, 2.6, -1.4, 1.4, false);
    for (const x of [-1.3, 1.3]) b.block(P.box, x - 0.1, x + 0.1, -0.05, 2.65, -1.45, 1.45, false);
  }, turn);
}

/** A cat that sits and looks. */
export function cat(b: Site, u: number, v: number, w: number, colour: string, turn = 0): void {
  const fur = paint(colour, 'plain', 0.5);
  b.at(u, v, w, () => {
    b.ball(fur, 0, 0.7, 0, 0.6, 0.75, 0.6, { round: 6, rows: 4 }).ball(fur, 0, 1.75, 0.15, 0.5, 0.45, 0.45, { round: 6, rows: 4 });
    for (const s of [-1, 1]) b.shape(fur, [[s * 0.28 - 0.17, 2.05], [s * 0.28 + 0.17, 2.05], [s * 0.34, 2.5]], 0.25);
  }, turn);
}

/** A chair that rocks, to sit out on the porch. */
export function rocker(b: Site, u: number, v: number, w: number, turn: number, coat = WHITE): void {
  b.at(u, v, w, () => {
    for (const s of [-1, 1]) {
      b.rod(coat, [s * 1.4, 0.55, -2.2], [s * 1.4, 0.15, 0], 0.2, { sides: 4, open: true }).rod(coat, [s * 1.4, 0.15, 0], [s * 1.4, 0.45, 2.2], 0.2, { sides: 4 });
      b.block(coat, s * 1.4 - 0.2, s * 1.4 + 0.2, 0.2, 5, 1, 1.4, false).block(coat, s * 1.4 - 0.2, s * 1.4 + 0.2, 0.3, 8.4, -1.6, -1.2, false).block(coat, s * 1.4 - 0.3, s * 1.4 + 0.3, 4.6, 5, -1.4, 1.6, false);
    }
    b.block(coat, -1.6, 1.6, 2.8, 3.2, -1.4, 1.5, false).block(coat, -1.6, 1.6, 7.6, 8.4, -1.65, -1.15, false);
    bars(b, coat, -1, 1, 3.2, 7.6, -1.2, 3, 0.32);
    b.at(0, 0, -1.6, () => bars(b, coat, -1, 1, 3.2, 7.6, 0, 3, 0.32), Math.PI);
  }, turn);
}

/** A chair for the lawn: a shell of painted steel on bent tubes. */
export function lawnChair(b: Site, u: number, v: number, w: number, turn: number, colour: string): void {
  const coat = paint(colour);
  b.at(u, v, w, () => {
    b.block(coat, -1.5, 1.5, 2.4, 2.8, -1.2, 1.6, false).prism(coat, [[-1.5, 2.6], [1.5, 2.6], [1.7, 5], [1, 6.6], [-1, 6.6], [-1.7, 5]], -1.6, -1.2, false);
    for (const s of [-1.5, 1.5]) {
      b.rod(WHITE, [s, 0.15, -1.6], [s, 0.15, 1.4], 0.2, { sides: 3 }).rod(WHITE, [s, 0.15, 1.4], [s, 4, 1.2], 0.2, { sides: 3, open: true }).rod(WHITE, [s, 4, 1.5], [s, 4, -1.5], 0.24, { sides: 3 });
    }
  }, turn);
}

/** A pigeon on a ridge, looking to the right or to the left. */
export function pigeon(b: Site, u: number, v: number, w: number, to: 1 | -1): void {
  const grey = paint('#77797a', 'plain', 0.5);
  b.ball(grey, u, v + 0.6, w, 0.95, 0.6, 0.55, { round: 6, rows: 4 }).ball(grey, u + to * 0.75, v + 1.3, w, 0.38, 0.4, 0.36, { round: 5, rows: 3 });
}

/** A tub of wood on iron legs, as there is one on every roof in a big city: the pressure from the street does not reach so high. */
export function roofTank(b: Site, u: number, v: number, w: number, r = 4.4, legs = 6): void {
  const staves = paint('#96755a', 'ribs');
  b.at(u, v, w, () => {
    tower(b, IRON, { foot: r * 0.72, top: r * 0.72, v0: 0, v1: legs, bays: 1, leg: 0.4, girt: 0.3, tie: 0.14 });
    b.rod(P.brown, [0, legs, 0], [0, legs + 0.7, 0], r + 0.2, { sides: 14 }).rod(staves, [0, legs + 0.7, 0], [0, legs + r * 2, 0], r, { sides: 14, open: true, casts: true }).rod(paint('#7d6a58', 'tiles'), [0, legs + r * 2, 0], [0, legs + r * 2.75, 0], r + 0.5, { to: 0.3, sides: 14, casts: true });
    for (const k of [0.35, 0.8, 1.4]) b.rod(IRON, [0, legs + 0.7 + r * k, 0], [0, legs + 1 + r * k, 0], r + 0.1, { sides: 14, open: true });
  });
}

/** A barrel, or a churn if it has a neck. */
export function barrel(b: Site, coat: Paint, u: number, v: number, w: number, r: number, high: number, hoops: Paint = IRON): void {
  b.rod(coat, [u, v, w], [u, v + high, w], r, { sides: 10 });
  for (const at of [0.16, 0.78]) b.rod(hoops, [u, v + high * at, w], [u, v + high * at + 0.35, w], r + 0.1, { sides: 10, open: true });
}

/** A can of milk on its way to the creamery. */
export function churn(b: Site, u: number, v: number, w: number): void {
  b.rod(ZINC, [u, v, w], [u, v + 3.4, w], 1.1, { sides: 9 }).rod(ZINC, [u, v + 3.4, w], [u, v + 4.5, w], 1.1, { to: 0.6, sides: 9, open: true }).rod(ZINC, [u, v + 4.5, w], [u, v + 5.3, w], 0.62, { to: 0.8, sides: 9 });
}

/** A can for rubbish, with its lid. */
export function trashCan(b: Site, u: number, v: number, w: number): void {
  b.rod(ZINC, [u, v, w], [u, v + 4, w], 1.35, { to: 1.5, sides: 10 }).rod(ZINC, [u, v + 4, w], [u, v + 4.5, w], 1.7, { to: 1.1, sides: 10 });
}

/** Where the firemen get their water. */
export function hydrant(b: Site, u: number, v: number, w: number): void {
  const red = paint('#c2412f');
  b.rod(red, [u, v, w], [u, v + 0.5, w], 1, { sides: 7 }).rod(red, [u, v + 0.5, w], [u, v + 3.4, w], 0.68, { sides: 7, open: true }).ball(red, u, v + 3.5, w, 0.8, 0.9, 0.8, { round: 7, rows: 3 });
  b.rod(red, [u - 1.15, v + 2.5, w], [u + 1.15, v + 2.5, w], 0.36, { sides: 5 }).rod(red, [u, v + 2.2, w], [u, v + 2.2, w + 1.1], 0.45, { sides: 5 });
}

/** What was in the paper today, for whoever holds it, seen from both sides. */
export function newspaper(b: Site, u: number, v: number, w: number, turn = 0): void {
  const page = sign('newspaper', 3.8, 2.6, (pen) => {
    pen.ground('#ebe3cf').fill(1.86, 1.94, 0, 2.6, '#b9ad95');
    for (const x of [0.2, 2.1]) {
      pen.fill(x, x + 1.5, 2.05, 2.35, '#4a4641').fill(x, x + 0.65, 1.2, 1.85, '#a39a86');
      for (let i = 0; i < 6; i++) pen.fill(x + (i < 3 ? 0.8 : 0), x + 1.5, 1.72 - i * 0.26, 1.82 - i * 0.26, '#8f8674');
    }
  });
  b.at(u, v, w, () => b.drawn(page, 0, 0, 0.05).at(0, 0, 0, () => b.drawn(page, 0, 0, 0), Math.PI), turn);
}
