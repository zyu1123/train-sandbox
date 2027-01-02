import { type Paint, atWindow, homely, paint } from '../../drawing/ink';
import { here } from './country';
import type { SignPen } from './pen';
import { type Drawing, drawing } from './sheet';
import type { Site, Spot } from './site';
import { TOWN } from './town';

/** What many buildings have: windows, roofs, and all that hangs on walls and stands on pavements. */

export const P = {
  glass: homely('#7f9297'),
  pane: paint('#7f9297', 'bare'), // the same without a room behind it
  dim: paint('#5b696c', 'bare'), // glass with nobody behind it
  curtain: paint('#dcd0b6', 'blind'),
  white: paint('#f1ecdf'),
  ivory: paint('#e8dfca'),
  alu: paint('#aeb0aa', 'bare'),
  bronze: paint('#6d5848', 'bare'),
  steel: paint('#92979a'),
  iron: paint('#5d5f5e', 'bare'),
  dark: paint('#46403a', 'bare'),
  timber: paint('#8a6340'),
  brown: paint('#5b4331'),
  concrete: paint('#bfb7a6'),
  pavement: paint('#b3aa98'),
  roofing: paint('#a29d92'),
  leaves: paint('#66763f', 'leaves'),
  hedge: paint('#5f7040', 'leaves'),
  pine: paint('#56693f', 'leaves'),
  pot: paint('#a8613f'),
  crate: paint('#c79a5b', 'boards'),
  box: paint('#c6a06b'),
} as const;

// ---------------------------------------------------------------------------
// Openings

export interface Sash {
  frame?: Paint;
  glass?: Paint;
  /** Leaves that slide past each other. */
  leaves?: number;
  /** A curtain drawn back to one side, or to both, or a blind half way down. */
  inside?: 'one' | 'both' | 'blind';
  sill?: Paint;
}

/** A window with sliding leaves, its lower edge in the middle at (u, v). */
export function sash(b: Site, u: number, v: number, width: number, height: number, { frame = P.alu, glass = P.glass, leaves = 2, inside, sill }: Sash = {}): void {
  const h = width / 2;
  const curtain = atWindow(P.curtain, u, v);
  b.rect(frame, u - h - 0.4, u + h + 0.4, v - 0.4, v + height + 0.4, 0.15);
  b.rect(atWindow(glass, u, v), u - h, u + h, v, v + height, 0.3);
  if (inside === 'blind') b.rect(curtain, u - h, u + h, v + height * 0.5, v + height, 0.4);
  if (inside === 'one' || inside === 'both') b.rect(curtain, u - h, u - h + width * 0.2, v, v + height, 0.4);
  if (inside === 'both') b.rect(curtain, u + h - width * 0.2, u + h, v, v + height, 0.4);
  for (let i = 1; i < leaves; i++) {
    const x = u - h + (width * i) / leaves;
    b.rect(frame, x - 0.18, x + 0.18, v, v + height, 0.55);
  }
  if (sill) b.block(sill, u - h - 0.7, u + h + 0.7, v - 0.9, v - 0.4, 0, 0.9);
}

/** Slim frames of metal, and what is drawn down behind the glass. */
export const FRAME = paint('#b4b5ad', 'bare', 0.6);
const SHADE = paint('#dcd0b6', 'blind');
/** No room has more panes than this. */
const ROOMY = 6;

/**
 * A band of windows. `shades` says for every pane whether there is a blind in
 * front of it: b all of it, h half, c a curtain at the side. Panes side by side
 * belong to one room, so there is one lamp behind them all.
 */
export function ribbon(b: Site, u0: number, u1: number, v: number, high: number, panes: number, shades = '', { frame = FRAME, glass = P.glass, w = 0 }: { frame?: Paint; glass?: Paint; w?: number } = {}): void {
  const each = (u1 - u0) / panes;
  const rooms = Math.ceil(panes / ROOMY);
  b.rect(frame, u0 - 0.4, u1 + 0.4, v - 0.4, v + high + 0.4, w + 0.15);
  for (let i = 0; i < panes; i++) {
    const [x, shade] = [u0 + i * each, shades[i % Math.max(shades.length, 1)]];
    const room = u0 + Math.floor((i * rooms) / panes) * ROOMY * each;
    const blind = atWindow(SHADE, room, v);
    b.rect(atWindow(glass, room, v), x, x + each, v, v + high, w + 0.3);
    if (i) b.rect(frame, x - 0.2, x + 0.2, v, v + high, w + 0.6);
    if (shade === 'b') b.rect(blind, x, x + each, v, v + high, w + 0.45);
    if (shade === 'h') b.rect(blind, x, x + each, v + high * 0.45, v + high, w + 0.45);
    if (shade === 'c') b.rect(blind, x, x + each * 0.3, v, v + high, w + 0.45);
  }
}

/** Upright bars across an opening, or a railing in front of it. */
export function bars(b: Site, coat: Paint, u0: number, u1: number, v0: number, v1: number, w: number, count: number, thick = 0.25): void {
  for (let i = 0; i <= count; i++) {
    const x = u0 + ((u1 - u0) * i) / count;
    b.rect(coat, x - thick / 2, x + thick / 2, v0, v1, w);
  }
}

/** Bars before a window, which two rails hold to the wall, or to whatever is `from` that far in front of it. */
export function guard(b: Site, coat: Paint, u0: number, u1: number, v0: number, v1: number, w: number, count: number, thick = 0.28, from = 0): void {
  bars(b, coat, u0, u1, v0, v1, w, count, thick);
  for (const v of [v0, v1 - 0.35]) b.block(coat, u0 - thick / 2, u1 + thick / 2, v, v + 0.35, from, w - 0.05, false);
}

/** A balcony with a solid front, or with a railing. */
export function balcony(b: Site, floor: Paint, front: Paint, u0: number, u1: number, v: number, deep: number, high = 6.4, railing?: Paint): void {
  b.block(floor, u0, u1, v - 0.9, v, 0, deep);
  if (!railing) {
    b.block(front, u0, u1, v, v + high, deep - 0.7, deep);
    b.block(front, u0, u0 + 0.7, v, v + high, 0, deep - 0.7).block(front, u1 - 0.7, u1, v, v + high, 0, deep - 0.7);
    return;
  }
  b.block(railing, u0, u1, v + high - 0.5, v + high, deep - 0.5, deep);
  for (const u of [u0, u1 - 0.5]) b.block(railing, u, u + 0.5, v + high - 0.5, v + high, 0, deep - 0.5);
  bars(b, railing, u0 + 0.2, u1 - 0.2, v, v + high - 0.5, deep - 0.2, Math.round((u1 - u0) / 1.6), 0.35);
}

/** Bedding hung over the front of a balcony to air: a flowered quilt, with the white of its cover turned over the top. */
export function bedding(b: Site, u: number, v: number, w: number, colour: string, width = 5): void {
  const quilt = drawing(`quilt:${colour}`, 5, 4.4, (pen) => {
    pen.ground(colour);
    for (let i = 0; i < 9; i++) {
      const [x, y] = [0.8 + (i % 3) * 1.7, 0.8 + Math.floor(i / 3) * 1.45];
      for (const [dx, dy] of [[0.28, 0], [-0.28, 0], [0, 0.28], [0, -0.28]]) pen.disc(x + dx, y + dy, 0.24, '#f3ead6');
      pen.disc(x, y, 0.17, '#d9a441');
    }
  }, 12);
  const h = width / 2;
  b.block(paint(colour), u - h, u + h, v - 4.4, v + 0.4, w, w + 0.45).drawn(quilt, u, v - 4.4, w + 0.5, width, 4.4);
  b.block(P.white, u - h - 0.1, u + h + 0.1, v - 1.3, v + 0.55, w - 1.4, w + 0.6);
}

const CLOTHES = ['#f0ead9', '#7fa0b4', '#c9705a', '#f0ead9', '#d9b75f', '#8fa77a'];

/**
 * A line of washing on a pole. It lies on two arms that come out of the wall, or
 * on two posts if there is a balcony for them to stand on, at the height of
 * `foot`. With null for that it lies on something which is there already.
 */
export function washing(b: Site, u0: number, u1: number, v: number, w: number, from = 0, foot?: number | null): void {
  b.block(P.steel, u0, u1, v, v + 0.3, w, w + 0.3);
  if (foot !== null) {
    for (const u of [u0 + 0.3, u1 - 0.6]) {
      if (foot === undefined) b.block(P.steel, u, u + 0.3, v - 0.3, v, 0, w + 0.5, false);
      else b.block(P.steel, u, u + 0.3, foot, v, w, w + 0.3, false);
    }
  }
  for (let x = u0 + 0.8, i = from; x < u1 - 2; i++) {
    const [wide, long] = [[2.4, 3.6], [1.5, 2.4], [2, 3], [3.4, 2.6], [1.3, 2]][i % 5];
    const [end, coat] = [Math.min(x + wide, u1), paint(CLOTHES[i % CLOTHES.length], 'plain', 0.7)];
    b.rect(coat, x, end, v - long, v, w + 0.4).facet(coat, [[end, v - long, w - 0.1], [x, v - long, w - 0.1], [x, v, w - 0.1], [end, v, w - 0.1]], false);
    x += wide + 0.7;
  }
}

// ---------------------------------------------------------------------------
// Roofs. These are given in the model's own axes: turn to `facing(0)` first.

export interface RoofPlan {
  /** Of the walls under it. */
  width: number;
  depth: number;
  eave: number;
  rise: number;
  over?: number;
  x?: number;
  z?: number;
  thick?: number;
  /** Colour of the wall under a gable, and of the board along its edge. */
  wall?: Paint;
  verge?: Paint;
  /** Rounded tiles along the ridge, with a larger one at either end. */
  ridge?: Paint;
}

const ridgeTiles = (b: Site, coat: Paint, a: Spot, c: Spot): void => {
  b.rod(coat, a, c, 0.95, { sides: 6, casts: true });
};

/** A roof with two slopes and its ridge along x. */
export function gable(b: Site, tiles: Paint, { width, depth, eave, rise, over = 2.4, x = 0, z = 0, thick = 1, wall, verge = tiles, ridge = tiles }: RoofPlan): void {
  const half = depth / 2;
  const pitch = rise / half;
  const [X, Z] = [width / 2 + over, half + over];
  const [top, low] = [eave + rise + thick, eave - over * pitch + thick];
  for (const s of [1, -1]) {
    const at = (px: number, y: number, pz: number): Spot => [x + s * px, y, z + s * pz];
    b.facet(tiles, [at(-X, low, Z), at(X, low, Z), at(X, top, 0), at(-X, top, 0)]);
    b.facet(verge, [at(-X, low - thick, Z), at(X, low - thick, Z), at(X, low, Z), at(-X, low, Z)]);
    b.facet(verge, [at(X, low - thick, Z), at(-X, low - thick, Z), at(-X, top - thick, 0), at(X, top - thick, 0)]);
    b.facet(verge, [at(X, low - thick, Z), at(X, top - thick, 0), at(X, top, 0), at(X, low, Z)]);
    b.facet(verge, [at(-X, top - thick, 0), at(-X, low - thick, Z), at(-X, low, Z), at(-X, top, 0)]);
    if (wall) b.facet(wall, [[x + (s * width) / 2, eave, z + s * half], [x + (s * width) / 2, eave, z - s * half], [x + (s * width) / 2, eave + rise, z]]);
  }
  ridgeTiles(b, ridge, [x - X - 0.3, top + 0.1, z], [x + X + 0.3, top + 0.1, z]);
}

/** A roof that slopes to all four sides. `flat` is the length of its ridge. */
export function hip(b: Site, tiles: Paint, { width, depth, eave, rise, over = 2.6, x = 0, z = 0, thick = 1, verge = tiles, ridge = tiles }: RoofPlan, flat = Math.max(width - depth, 0)): void {
  const [X, Z, r] = [width / 2 + over, depth / 2 + over, flat / 2];
  const [low, top] = [eave - (over * rise) / (depth / 2) + thick, eave + rise + thick];
  for (const s of [1, -1]) {
    const at = (px: number, y: number, pz: number): Spot => [x + s * px, y, z + s * pz];
    b.facet(tiles, r ? [at(-X, low, Z), at(X, low, Z), at(r, top, 0), at(-r, top, 0)] : [at(-X, low, Z), at(X, low, Z), at(0, top, 0)]);
    b.facet(tiles, [at(X, low, Z), at(X, low, -Z), at(r, top, 0)]);
    b.facet(verge, [at(-X, low - thick, Z), at(X, low - thick, Z), at(X, low, Z), at(-X, low, Z)]);
    b.facet(verge, [at(X, low - thick, Z), at(X, low - thick, -Z), at(X, low, -Z), at(X, low, Z)]);
    for (const side of [1, -1]) ridgeTiles(b, ridge, at(X - 0.2, low + 0.1, side * (Z - 0.2)), at(r, top, 0));
  }
  b.facet(verge, [[x - X, low - thick, z - Z], [x + X, low - thick, z - Z], [x + X, low - thick, z + Z], [x - X, low - thick, z + Z]]);
  if (r) ridgeTiles(b, ridge, [x - r - 0.6, top + 0.25, z], [x + r + 0.6, top + 0.25, z]);
}

/** A hipped roof with a small gable at either end of its ridge, as on temples, bath houses and old farms. */
export function hippedGable(b: Site, tiles: Paint, plan: RoofPlan, flat: number): void {
  const { width, depth, eave, rise, over = 2.6, x = 0, z = 0, thick = 1, wall = P.ivory, verge = tiles, ridge = tiles } = plan;
  const [X, Z] = [width / 2 + over, depth / 2 + over];
  const pitch = rise / (depth / 2);
  const [low, top] = [eave - over * pitch + thick, eave + rise + thick];
  const g = flat / 2; // where the gables stand
  const inner = Math.min(X - g, Z * 0.62); // how far up the hips come
  const [mid, m] = [low + inner * pitch, Z - inner];
  for (const s of [1, -1]) {
    const at = (px: number, y: number, pz: number): Spot => [x + s * px, y, z + s * pz];
    b.facet(tiles, [at(-X, low, Z), at(X, low, Z), at(X - inner, mid, m), at(inner - X, mid, m)]);
    const e = X - inner + 0.9; // the upper roof runs out a little over its gables
    b.facet(tiles, [at(-e, mid, m), at(e, mid, m), at(e, top, 0), at(-e, top, 0)]);
    b.facet(tiles, [at(X, low, Z), at(X, low, -Z), at(X - inner, mid, -m), at(X - inner, mid, m)]);
    b.facet(wall, [at(X - inner, mid, m), at(X - inner, mid, -m), at(X - inner, top - 0.5, 0)]);
    b.facet(verge, [at(e, mid - 0.9, m), at(e, top - 0.9, 0), at(e, top, 0), at(e, mid, m)]);
    b.facet(verge, [at(e, top - 0.9, 0), at(e, mid - 0.9, -m), at(e, mid, -m), at(e, top, 0)]);
    b.facet(verge, [at(-X, low - thick, Z), at(X, low - thick, Z), at(X, low, Z), at(-X, low, Z)]);
    b.facet(verge, [at(X, low - thick, Z), at(X, low - thick, -Z), at(X, low, -Z), at(X, low, Z)]);
    for (const side of [1, -1]) ridgeTiles(b, ridge, at(X - 0.2, low + 0.1, side * (Z - 0.2)), at(X - inner, mid + 0.2, side * m));
  }
  b.facet(verge, [[x - X, low - thick, z - Z], [x + X, low - thick, z - Z], [x + X, low - thick, z + Z], [x - X, low - thick, z + Z]]);
  ridgeTiles(b, ridge, [x - X + inner - 1.5, top + 0.4, z], [x + X - inner + 1.5, top + 0.4, z]);
  for (const s of [1, -1]) b.block(ridge, x + s * (X - inner + 1.2) - 0.5, x + s * (X - inner + 1.2) + 0.5, top - 0.4, top + 2.2, z - 1.2, z + 1.2);
}

/** A little roof along a wall: over a shop front, a door or a row of windows. Given as seen from in front of the wall. */
export function pent(b: Site, tiles: Paint, u0: number, u1: number, v: number, out: number, drop: number, thick = 0.8, edge = tiles): void {
  const [low, under] = [v - drop, v - thick];
  b.facet(tiles, [[u0, low, out], [u1, low, out], [u1, v, 0], [u0, v, 0]]);
  b.facet(edge, [[u0, low - thick, out], [u1, low - thick, out], [u1, low, out], [u0, low, out]]);
  b.facet(edge, [[u1, low - thick, out], [u0, low - thick, out], [u0, under, 0], [u1, under, 0]]);
  b.facet(edge, [[u1, low - thick, out], [u1, under, 0], [u1, v, 0], [u1, low, out]]);
  b.facet(edge, [[u0, under, 0], [u0, low - thick, out], [u0, low, out], [u0, v, 0]]);
}

/** A flat roof behind a low wall. */
export function parapet(b: Site, wall: Paint, width: number, depth: number, height: number, z = 0, high = 2.4, coping = P.concrete): void {
  const [x, d] = [width / 2, depth / 2];
  b.block(P.roofing, -x + 0.6, x - 0.6, height, height + 0.4, z - d + 0.6, z + d - 0.6, false);
  for (const s of [-1, 1]) {
    b.block(wall, -x, x, height, height + high, z + s * (d - 0.6) - 0.6, z + s * (d - 0.6) + 0.6);
    b.block(wall, s * (x - 0.6) - 0.6, s * (x - 0.6) + 0.6, height, height + high, z - d + 1.2, z + d - 1.2);
    b.block(coping, -x - 0.2, x + 0.2, height + high, height + high + 0.5, z + s * (d - 0.6) - 0.8, z + s * (d - 0.6) + 0.8, false);
    b.block(coping, s * (x - 0.6) - 0.8, s * (x - 0.6) + 0.8, height + high, height + high + 0.5, z - d + 1.4, z + d - 1.4, false);
  }
}

// ---------------------------------------------------------------------------
// Shop fronts

/** A cloth awning: striped or plain on top, with a scalloped edge hanging from it. `v` is where it meets the wall. */
export function awning(b: Site, colours: readonly [string, string?], u0: number, u1: number, v: number, out: number, drop: number, scallops = Math.round((u1 - u0) / 2.6)): void {
  const [one, two = one] = colours;
  const low = v - drop;
  const plain = paint(one);
  b.facet(plain, [[u0, low, out], [u1, low, out], [u1, v, 0], [u0, v, 0]]);
  b.facet(plain, [[u1, low - 0.3, out], [u0, low - 0.3, out], [u0, v - 0.3, 0], [u1, v - 0.3, 0]]);
  for (const [u, s] of [[u1, 1], [u0, -1]]) {
    const side: Spot[] = [[u, low - 0.6, out], [u, v - 0.6 - drop * 0.2, 0], [u, v, 0], [u, low, out]];
    b.facet(plain, s > 0 ? side : side.reverse());
  }
  const each = (u1 - u0) / scallops;
  for (let i = 0; i < scallops; i++) {
    const [a, c] = [u0 + i * each, u0 + (i + 1) * each];
    const coat = paint(i % 2 ? two : one, 'plain', 0.6);
    if (two !== one) b.facet(coat, [[a, low + 0.08, out], [c, low + 0.08, out], [c, v + 0.08, 0], [a, v + 0.08, 0]], false);
    b.shape(coat, [[a, low], [a, low - 1.1], [a + each * 0.2, low - 1.6], [a + each * 0.5, low - 1.85], [a + each * 0.8, low - 1.6], [c, low - 1.1], [c, low]], out + 0.02);
  }
}

/** A short curtain over the door, which says that the place is open. `v` is its upper edge. */
export function noren(b: Site, cloth: Drawing, u: number, v: number, w: number): void {
  b.block(P.brown, u - cloth.width / 2 - 0.8, u + cloth.width / 2 + 0.8, v - 0.15, v + 0.3, w - 0.25, w + 0.2);
  b.drawn(cloth, u, v - cloth.height, w + 0.3);
}

/** What a noren looks like: cloth cut into `cuts` strips, with a letter or a few across them. */
export const cloth = (name: string, width: number, height: number, cuts: number, colour: string, draw: (pen: SignPen) => void): Drawing =>
  drawing(`noren:${name}`, width, height, (pen) => {
    pen.ground(colour);
    draw(pen);
    for (let i = 1; i < cuts; i++) pen.fill((width * i) / cuts - 0.09, (width * i) / cuts + 0.09, 0, height * 0.86, '#00000055');
  });

/** Paper with a light in it. */
const GLOWING = paint('#ffffff', 'lamp');
const paperLantern = (red: boolean, text: string): Drawing =>
  drawing(`lantern:${red}:${text}`, 9, 4, (pen) => {
    const [paper, ink] = red ? ['#cf3a28', '#2a1c16'] : ['#f2e7cd', '#2a2420'];
    pen.ground(paper);
    for (let y = 0.4; y < 4; y += 0.42) pen.fill(0, 9, y, y + 0.07, red ? '#a32a1c' : '#d3c5a4');
    if (text.length === 1) pen.text(text, 4.5, 2, 2.3, ink, { type: 'clerk' });
    else pen.down(text, 4.5, 3.6, 1.55, ink, { type: 'clerk', max: 3.2 });
  }, 20);

/** A paper lantern just below `v`. Its string goes up to `top`, where there is a roof, or whatever it hangs from. */
export function lantern(b: Site, u: number, v: number, w: number, text: string, red: boolean, r: number, h: number, top: number): void {
  b.rod(P.dark, [u, v - 0.4, w], [u, top, w], 0.12, { sides: 3 });
  b.ball(GLOWING, u, v - h - 0.4, w, r, h, r, { on: paperLantern(red, text), round: 10, rows: 5 });
  b.shine([u, v - h - 0.4, w], 22, { hue: red ? [1, 0.5, 0.3] : [1, 0.8, 0.5], strong: 0.7, air: 0.25 });
  b.block(P.dark, u - r * 0.5, u + r * 0.5, v - 0.75, v - 0.3, w - r * 0.5, w + r * 0.5);
  b.block(P.dark, u - r * 0.5, u + r * 0.5, v - 2 * h - 0.5, v - 2 * h - 0.1, w - r * 0.5, w + r * 0.5);
}

/** A tall banner on a pole, standing on the pavement. */
export function banner(b: Site, u: number, w: number, colour: string, ink: string, text: string, turn = 0): void {
  const flag = drawing(`banner:${text}:${colour}`, 3.6, 13, (pen) => {
    pen.ground(colour).fill(0, 3.6, 0, 0.7, ink).fill(0, 3.6, 12.3, 13, ink);
    pen.down(text, 1.8, 11.9, 2.5, ink, { max: 10.8 });
  });
  b.at(u, 0, w, () => {
    b.rod(P.white, [-1.9, 0.3, 0], [-1.9, 15.4, 0], 0.18, { sides: 5 });
    b.block(P.white, -1.9, 1.9, 15, 15.25, -0.1, 0.1);
    b.drawn(flag, 0.05, 1.9, 0.1);
    b.at(0, 0, 0, () => b.drawn(flag, -0.05, 1.9, 0.1), Math.PI);
    b.block(P.concrete, -2.8, -1, 0.3, 1.1, -0.9, 0.9);
  }, turn);
}

/** A board that folds open on the pavement. */
export function easel(b: Site, what: Drawing, u: number, w: number, frame: Paint = P.brown): void {
  for (const turn of [0, Math.PI]) {
    b.at(u, 0.15, w, () => b.at(0, 0, 1.1, () => b.board(what, frame, 0, 0.5, -0.4, 0.4), 0, 0.17), turn);
  }
}

// ---------------------------------------------------------------------------
// On walls, roofs and pavements

const fan = (): Drawing =>
  drawing('fan', 5, 3.7, (pen) => {
    pen.ground('#ded8c8').round(0.3, 3.7, 0.25, 3.45, 0.4, '#cbc5b5');
    pen.disc(2, 1.85, 1.45, '#8b877d').disc(2, 1.85, 0.4, '#d5cfbf');
    for (const r of [0.75, 1.1]) pen.ring(2, 1.85, r, 0.1, '#c5bfae');
    for (let y = 0.7; y < 3.3; y += 0.45) pen.fill(4.1, 4.7, y, y + 0.16, '#a8a294');
  }, 18);

/** The outdoor half of an air conditioner, with its pipe up the wall if that is given a length. */
export function airCon(b: Site, u: number, v: number, w = 0.3, pipe = 0): void {
  b.block(P.ivory, u - 2.7, u + 2.7, v, v + 3.9, w - 0.3, w + 2.1);
  b.drawn(fan(), u, v + 0.1, w + 2.15);
  if (pipe) b.block(P.white, u + 2.9, u + 3.35, v + 0.8, v + pipe, 0, 0.45);
}

const cans = (colour: string): Drawing =>
  drawing(`vending:${colour}`, 6.6, 11.8, (pen) => {
    const LABELS = ['#c0392b', '#2f6fb0', '#e0a92e', '#3f8a4e', '#6a4a2f', '#f1ead8', '#d9692b'];
    pen.ground(colour).round(0.5, 6.1, 5.4, 11.2, 0.25, '#e9e6da');
    for (let row = 0; row < 3; row++) {
      const y = 9.5 - row * 1.85;
      for (let i = 0; i < 7; i++) pen.round(0.78 + i * 0.74, 1.32 + i * 0.74, y, y + 1.3, 0.12, LABELS[(i * 3 + row * 2) % 7]);
      pen.fill(0.6, 6, y - 0.32, y - 0.12, row === 2 ? '#c0392b' : '#2f6fb0');
    }
    pen.text(colour === '#e9e4d6' ? here('つめた〜い', '冰镇饮料', 'ICE COLD') : here('DRINK', '汽水 茶', 'DRINKS'), 3.3, 4.75, 0.85, colour === '#e9e4d6' ? '#2f6fb0' : '#f6f1e2', { type: 'round', max: 5.4 });
    pen.round(4.5, 5.9, 2.6, 4.1, 0.15, '#cfcabb').fill(4.8, 5.6, 3.6, 3.75, '#4a4641').disc(5.2, 3.05, 0.22, '#4a4641');
    pen.round(0.9, 4.1, 1, 2.3, 0.15, '#3c3a37').fill(1.1, 3.9, 1.95, 2.1, '#77726a');
  }, 18);

/** A vending machine: without it, it would not be Japan. */
export function vending(b: Site, u: number, w: number, colour = '#c03a2c'): void {
  b.block(paint(colour), u - 3.5, u + 3.5, 0.6, 12.8, w, w + 4.8);
  b.drawn(cans(colour), u, 0.9, w + 4.85);
}

/** A shrub. */
export const bush = (b: Site, u: number, v: number, w: number, r: number, high = 0.85, coat = P.leaves): void => {
  b.ball(coat, u, v + r * high * 0.75, w, r, r * high, r, { round: 9, rows: 5, casts: r > 2, rough: 0.09 });
};

/** A small tree in a garden or along a street, with a crown of a few lumps. */
export function sapling(b: Site, u: number, v: number, w: number, high: number, r: number, coat = P.leaves): void {
  b.rod(P.brown, [u, v, w], [u, v + high - r * 0.6, w], r * 0.12, { to: r * 0.08, sides: 6 });
  for (const [x, y, z, k] of [[0, 0, 0, 1], [0.55, -0.35, 0.25, 0.68], [-0.5, -0.45, -0.2, 0.72]]) {
    b.ball(coat, u + x * r, v + high + y * r, w + z * r, r * k, r * k * 0.95, r * k, { round: 9, rows: 6, casts: true, rough: 0.11 });
  }
}

/** A pine that somebody has trained for years: a bent trunk with a cushion of needles at the end of each branch. */
export function pine(b: Site, u: number, v: number, w: number, high: number, lean = 1): void {
  const at = (t: number, side: number): Spot => [u + lean * high * (0.16 * Math.sin(t * 5) + side), v + high * t, w];
  for (const [a, c] of [[0, 0.35], [0.35, 0.68], [0.68, 0.95]]) b.rod(P.brown, at(a, 0), at(c, 0), high * 0.045 * (1.2 - a), { to: high * 0.045 * (1.2 - c), sides: 6 });
  for (const [t, side, r] of [[0.96, 0, 0.24], [0.7, 0.26, 0.21], [0.62, -0.22, 0.2], [0.42, 0.3, 0.17]]) {
    const [x, y, z] = at(t, side);
    b.rod(P.brown, at(t - 0.08, 0), [x, y, z], high * 0.02, { sides: 4, open: true });
    b.ball(P.pine, x, y + high * 0.03, z, high * r, high * r * 0.42, high * r * 0.8, { round: 9, rows: 4, casts: true, rough: 0.1 });
  }
}

/** A plant in a pot. */
export function potted(b: Site, u: number, w: number, r = 1.3, pot = P.pot, v = 0.5): void {
  b.rod(pot, [u, v, w], [u, v + 1.7, w], r * 0.6, { to: r * 0.8, sides: 8 });
  b.ball(P.leaves, u, v + 1.7 + r * 0.8, w, r, r * 1.1, r, { round: 7, rows: 4, rough: 0.1 });
}

/** A bunch of flowers, or a box full of them: a mound of leaves with blossoms all over the side that is seen. */
export function posy(b: Site, u: number, v: number, w: number, r: number, colours: readonly string[], wide = r): void {
  b.ball(P.leaves, u, v + r * 0.5, w, wide, r * 0.8, r, { round: 7, rows: 3 });
  const blossoms = (rows: readonly (readonly number[])[], size: number): void => {
    let i = 0;
    for (const [up, ...sides] of rows) {
      for (const side of sides) {
        const [x, z] = [Math.sin(side) * Math.cos(up), Math.cos(side) * Math.cos(up)];
        b.at(u + x * wide, v + r * (0.5 + 0.8 * Math.sin(up)), w + z * r, () => b.disc(paint(colours[i++ % colours.length], 'bare'), 0, 0, r * size, 0.08, 6), side, up);
      }
    }
  };
  // from further off a few large ones look like many small ones
  b.afar(1, () => blossoms([[0.2, -1, -0.34, 0.34, 1], [0.8, -0.66, 0, 0.66], [1.3, -0.5, 0.6]], 0.37), () => b.dear(3, () => blossoms([[0.5, -0.6, 0.6], [1.3, 0]], 0.62)));
}

/** Ivy on a wall: patches that run into each other. */
export function ivy(b: Site, patches: readonly (readonly [u: number, v: number, r: number])[], w = 0.2): void {
  patches.forEach(([u, v, r], i) => {
    const points = Array.from({ length: 11 }, (_, k): [number, number] => {
      const [a, reach] = [(k / 11) * Math.PI * 2, r * (k % 2 ? 0.8 : 1.08) * (0.92 + 0.16 * Math.abs(Math.sin(i * 7 + k * 5)))];
      return [u + reach * Math.cos(a), v + reach * Math.sin(a)];
    });
    b.shape(P.leaves, points, w);
  });
}

/** A cardboard box with what is in it printed on its side. */
export function carton(b: Site, u: number, v: number, w: number, text: string, colour: string, white = false): void {
  const print = drawing(`carton:${text}`, 5, 3.4, (pen) => {
    pen.ground(white ? '#eee8d8' : '#c6a06b').fill(0, 5, 0.3, 0.75, colour).disc(0.95, 2.05, 0.65, colour);
    pen.text(text, 3.15, 2.05, 1.2, colour, { type: 'round', max: 2.8 });
  }, 16);
  b.block(white ? P.white : P.box, u - 2.6, u + 2.6, v, v + 3.5, w - 1.9, w + 1.9, false).drawn(print, u, v + 0.05, w + 1.95);
}

const plate = (text: string): Drawing => drawing(`plate:${text}`, 1.7, 4.6, (pen) => pen.ground('#dfe3da').down(text, 0.85, 4.3, 0.95, '#2c5a44', { type: 'plain', max: 4 }), 16);

/** A power pole: cross-arms, a transformer if there is one, and the wire that leads to the building. */
export function powerPole(b: Site, u: number, w: number, { high = 70, transformer = true, wire, address = here(`${TOWN}町三丁目`, '前进路12', 'MILL LANE') }: { high?: number; transformer?: boolean; wire?: Spot; address?: string } = {}): void {
  b.afar(1.4, () => b.rod(P.concrete, [u, 0, w], [u, high, w], 1.05, { to: 0.7, sides: 8, casts: true }), () => b.block(P.concrete, u - 0.9, u + 0.9, 0, high, w - 0.9, w + 0.9));
  for (const [v, long] of [[high - 3, 6], [high - 9, 4.6]]) {
    b.block(P.steel, u - long, u + long, v, v + 0.6, w - 0.9, w - 0.3);
    for (const s of [-0.92, -0.45, 0.45, 0.92]) b.rod(P.white, [u + s * long, v + 0.5, w - 0.6], [u + s * long, v + 1.9, w - 0.6], 0.42, { to: 0.3, sides: 6 });
  }
  if (transformer) {
    b.rod(P.steel, [u + 2.5, high - 18, w], [u + 2.5, high - 11.5, w], 1.9, { sides: 10, casts: true });
    b.block(P.steel, u, u + 2.5, high - 13, high - 12.4, w - 0.3, w + 0.3);
  }
  b.drawn(plate(address), u, 9, w + 1.05);
  b.rect(paint('#d9b23a'), u - 0.8, u + 0.8, 2.2, 5.4, w + 1.05);
  if (wire) slack(b, [u, high - 16, w], wire);
}

/** A wire that hangs a little. */
export function slack(b: Site, a: Spot, c: Spot, sag = 2.2, thick = 0.16): void {
  const at = (t: number): Spot => [a[0] + (c[0] - a[0]) * t, a[1] + (c[1] - a[1]) * t - sag * 4 * t * (1 - t), a[2] + (c[2] - a[2]) * t];
  for (let i = 0; i < 5; i++) b.rod(P.dark, at(i / 5), at((i + 1) / 5), thick, { sides: 3, open: true });
}

/** An aerial on the roof, for television. */
export function aerial(b: Site, u: number, v: number, w: number, high = 9): void {
  b.rod(P.iron, [u, v, w], [u, v + high, w], 0.2, { sides: 4 });
  b.block(P.iron, u - 3, u + 3, v + high - 1.4, v + high - 1.15, w - 0.12, w + 0.12);
  for (let i = 0; i < 6; i++) {
    const x = u - 2.8 + i * 1.12;
    b.block(P.iron, x - 0.1, x + 0.1, v + high - 1.2, v + high - 1, w - 1.6 + i * 0.12, w + 1.6 - i * 0.12);
  }
}

/** The hut over the head of the stairs or the lift, with its door towards the back. */
export function hut(b: Site, wall: Paint, u: number, v: number, w: number, wide = 11, deep = 9, high = 11): void {
  const [x, z] = [wide / 2, deep / 2];
  b.block(wall, u - x, u + x, v, v + high, w - z, w + z).block(P.concrete, u - x - 0.4, u + x + 0.4, v + high, v + high + 0.7, w - z - 0.4, w + z + 0.4, false);
  b.rect(P.bronze, u - 2.6, u + 2.6, v + 0.4, v + 8, w + z + 0.15);
}

const fanTop = (): Drawing =>
  drawing('fan:top', 8, 8, (pen) => {
    pen.ground('#c3c0b2').disc(4, 4, 3.4, '#7f7d74').disc(4, 4, 0.8, '#c3c0b2');
    for (let i = 0; i < 5; i++) pen.line([[4, 4], [4 + 3 * Math.cos(i * 1.257), 4 + 3 * Math.sin(i * 1.257)]], 0.7, '#aeab9d');
    pen.ring(4, 4, 3.4, 0.25, '#a19d8f').ring(4, 4, 2.2, 0.18, '#a19d8f');
  });

/** Machines that cool a whole building, in a row. */
export function chillers(b: Site, u: number, v: number, w: number, count = 1): void {
  for (let i = 0; i < count; i++) {
    const x = u + i * 8.6;
    b.block(paint('#c3c0b2', 'boards'), x - 4, x + 4, v + 1, v + 7, w - 4, w + 4).at(x, v + 7.05, w, () => b.drawn(fanTop(), 0, -4, 0), 0, Math.PI / 2);
    for (const s of [-2.8, 2.8]) b.block(P.iron, x + s - 0.4, x + s + 0.4, v, v + 1, w - 3.7, w + 3.7, false);
  }
}

/** A water tank on legs. */
export function waterTank(b: Site, u: number, v: number, w: number, round = false): void {
  for (const [x, z] of [[-2.8, -2.4], [2.8, -2.4], [-2.8, 2.4], [2.8, 2.4]]) b.block(P.steel, u + x - 0.35, u + x + 0.35, v, v + 3.4, w + z - 0.35, w + z + 0.35);
  if (round) {
    b.rod(P.ivory, [u, v + 3.4, w], [u, v + 9.6, w], 3.7, { sides: 14, casts: true });
    b.rod(P.ivory, [u, v + 9.6, w], [u, v + 11, w], 3.7, { to: 0.8, sides: 14, casts: true });
    return;
  }
  b.block(P.ivory, u - 4.4, u + 4.4, v + 3.4, v + 9.4, w - 3.4, w + 3.4);
  // it is made of pressed panels
  for (const [turn, half] of [[0, 4.4], [Math.PI, 4.4], [Math.PI / 2, 3.4], [-Math.PI / 2, 3.4]]) {
    b.at(u, v + 3.4, w, () => {
      for (const x of half > 4 ? [-1.45, 1.45] : [0]) b.rect(P.concrete, x - 0.14, x + 0.14, 0.2, 5.8, (half > 4 ? 3.4 : 4.4) + 0.08);
      b.rect(P.concrete, -half + 0.2, half - 0.2, 2.9, 3.18, (half > 4 ? 3.4 : 4.4) + 0.08);
    }, turn);
  }
}

/** A bicycle leaning on its stand, seen from the side. */
export function bicycle(b: Site, u: number, w: number, colour: string, turn = 0): void {
  const frame = paint(colour, 'bare');
  // from further off it is two dark spots and one in the colour of its frame
  const roughly = (): void => {
    for (const side of [0, Math.PI]) {
      b.at(0, 0, 0, () => {
        for (const x of [-3.4, 3.4]) b.disc(P.dark, x, 2.1, 2.1, 0.1, 6);
        b.shape(frame, [[-2.4, 2.4], [2.4, 2.4], [2.6, 5.4], [-2.6, 5.4]], 0.2);
      }, side);
    }
  };
  b.at(u, 0.5, w, () => b.afar(1.4, () => {
    for (const x of [-3.4, 3.4]) {
      for (const [r, coat, z] of [[2.1, P.dark, 0], [1.65, P.pavement, 0.04]] as const) {
        b.disc(coat, x, 2.1, r, z, 10);
        b.at(0, 0, 0, () => b.disc(coat, -x, 2.1, r, z, 10), Math.PI);
      }
    }
    for (const [a, c] of [[[-3.4, 2.1], [-1.2, 4.6]], [[-1.2, 4.6], [2.4, 4.9]], [[-0.6, 1.8], [2.4, 4.9]], [[-0.6, 1.8], [-1.4, 5.6]], [[3.4, 2.1], [2.2, 6.2]]] as [number, number][][]) {
      b.rod(frame, [a[0], a[1], 0], [c[0], c[1], 0], 0.22, { sides: 3, open: true });
    }
    b.rod(P.dark, [-2.2, 5.7, 0], [-0.5, 5.7, 0], 0.42, { sides: 3 }).rod(P.dark, [2.2, 6.2, -1.5], [2.2, 6.2, 1.5], 0.25, { sides: 3 });
    b.block(P.steel, 2.9, 4.7, 4.6, 5.9, -0.9, 0.9); // a basket
  }, () => b.dear(1.6, roughly)), turn);
}
