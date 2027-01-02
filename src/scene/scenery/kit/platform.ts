import { FLIGHT, HALF_LENGTH as LONG, HALF_WIDTH as WIDE, PLATFORM_TOP as TOP, columnsOf, flightWidth, rowOf } from '../../../core/scenery';
import { type Paint, paint } from '../../drawing/ink';
import { P } from './parts';
import type { Drawing } from './sheet';
import { Site } from './site';
import { LINE, entrySign, exitSign } from './station';

/**
 * What platforms are built of: a floor on solid ground, or on columns beside a
 * viaduct, stairs that lead down through it, and roofs. The track runs along
 * the side at -z, and beside an island there is another one at +z.
 */

/** What a platform is made to: how wide it is, how high the line lies that it is beside, and whether trains call at both its sides. */
export interface Size {
  wide: number;
  level: number;
  island: boolean;
}

/** The edge stands out over the wall below it. */
export const [WALL, EDGE] = [paint('#bfb49c', 'bricks'), paint('#cbc1aa')];
/** How thick the floor is. */
export const SLAB = 1.6;
export const [ASPHALT, STONE] = [paint('#a59c8c', 'plain', 0.4), paint('#d8d0bb', 'plain', 0.6)];
/** From the edge inwards: coping stones, the white line, and the yellow strip for those who cannot see it. */
const STRIPS: readonly (readonly [from: number, to: number, coat: Paint])[] = [
  [0, 2.4, STONE], [2.4, 2.8, ASPHALT], [2.8, 3.4, paint('#f3ecd8', 'plain', 0.4)], [3.4, 4.5, ASPHALT], [4.5, 6.2, paint('#dcae3a', 'plain', 0.6)],
];
const INSIDE = 6.2;
const YELLOW = paint('#dcae3a', 'bare');

/** Part of the floor, along the platform and across it. */
type Patch = [x0: number, x1: number, z0: number, z1: number];

/** What is left of a part of the floor round a hole in it. */
function around(hole: Patch | null, [x0, x1, z0, z1]: Patch): Patch[] {
  if (!hole || z1 <= hole[2] || z0 >= hole[3]) return [[x0, x1, z0, z1]];
  const all: Patch[] = [[x0, hole[0], z0, z1], [hole[1], x1, z0, z1], [hole[0], hole[1], z0, hole[2]], [hole[0], hole[1], hole[3], z1]];
  return all.filter(([a, b, c, d]) => b - a > 0.01 && d - c > 0.01);
}

interface Floor {
  from?: number;
  to?: number;
  hole?: Patch | null;
  /** Where its columns stand, if it is on any. */
  columns?: readonly number[];
  /** What the middle of it is paved with. */
  paving?: Paint;
}

/** The floor of a platform and what carries it. Leaves off standing on it, with the track in front. */
export function floor(size: Size, { from = -LONG, to = LONG, hole = null, columns = columnsOf('', to - from), paving = ASPHALT }: Floor = {}): Site {
  const { wide, level, island } = size;
  const b = new Site().facing(0);
  const [half, top] = [wide / 2, level + TOP];
  for (const [x0, x1, z0, z1] of around(hole, [from, to, -half, half])) b.block(EDGE, x0, x1, top - SLAB, top - 0.02, z0, z1);
  if (level) underneath(b, size, from, to, columns, !!hole);
  else for (const [x0, x1, z0, z1] of around(hole, [from, to, 1 - half, island ? half - 1 : half])) b.block(WALL, x0, x1, 0, TOP - SLAB, z0, z1);
  b.facing(0);
  const strip = (coat: Paint, near: number, far: number): void => {
    for (const [x0, x1, z0, z1] of around(hole, [from, to, near, far])) b.facet(coat, [[x0, top, z1], [x1, top, z1], [x1, top, z0], [x0, top, z0]], false);
  };
  for (const [a, c, coat] of STRIPS) {
    strip(coat, a - half, c - half);
    if (island) strip(coat, half - c, half - a);
  }
  strip(paving, INSIDE - half, island ? half - INSIDE : half);
  return b.facing(Math.PI, 0, top, 0);
}

/** How far the deck of a viaduct reaches at the most under the edge of a platform, and how much higher than the bed of its track the arms pass over its wall. */
const [DECK, OVER] = [12.2, 8.4];

/** A row of columns, each with arms that carry the floor, and beams from one to the next. The arms are thin where they pass over the wall of the deck. */
function underneath(b: Site, { wide, level, island }: Size, from: number, to: number, columns: readonly number[], open: boolean): void {
  const [half, under, z] = [wide / 2, level + TOP - SLAB, -rowOf(island)];
  /** Up to so far from the row, to the front (1) or to the back (-1). */
  const arm = (way: 1 | -1, tip: number, knee: number): void => {
    const parts: [number, number][][] = [
      [[2.5, level + 5], [knee, level + OVER], [knee, under], [2.5, under]],
      [[knee, level + OVER], [tip, level + 9.9], [tip, under], [knee, under]],
    ];
    for (const part of parts) b.prism(P.concrete, way > 0 ? part : part.map(([u, v]): [number, number] => [-u, v]).reverse(), -1.7, 1.7);
  };
  for (const x of columns) {
    b.facing(0, x, 0, z).block(P.concrete, -4, 4, 0, 1.6, -3.5, 3.5).block(P.concrete, -2.75, 2.75, 1.6, under, -2.5, 2.5);
    // seen from the end of the platform, with the track to the right
    b.facing(Math.PI / 2, x, 0, z);
    const [reach, knee] = [half + z - 1, Math.max(half + z - DECK, 4)];
    arm(1, reach, knee);
    if (island) arm(-1, reach, knee);
    else b.prism(P.concrete, [[-4.85, level + 9.4], [-2.5, level + 8], [-2.5, under], [-4.85, under]], -1.7, 1.7);
  }
  b.facing(0);
  const beam = (z0: number, z1: number, low: number): void => void b.block(P.concrete, from, to, level + low, under, z0, z1);
  beam(2 - half, 3.4 - half, 9.3);
  if (island) beam(half - 3.4, half - 2, 9.3);
  else beam(half - 1.05, half - 0.1, 9.3);
  if (!open) beam(z - 1.2, z + 1.2, 8.2);
}

interface Back {
  from?: number;
  to?: number;
  /** Where the first of its posts is. */
  first?: number;
  /** What hangs there, by its middle and its width. */
  adverts?: readonly (readonly [what: Drawing, u: number, width: number])[];
}

/** Along the back of a platform with trains on one side only: posts and rails, or high up a wall that keeps the wind off. */
export function back(b: Site, { level }: Size, { from = -LONG, to = LONG, first = from + 9.5, adverts = [] }: Back = {}): Site {
  const [post, top] = [paint('#ddd3bd'), level + TOP];
  b.facing(0);
  if (level) {
    b.block(P.concrete, from, to, top - 0.02, top + 8.8, WIDE - 1, WIDE - 0.1).block(P.steel, from, to, top + 8.8, top + 9.4, WIDE - 1.2, WIDE + 0.06, false);
  } else {
    for (let x = first; x < to; x += 20) b.block(post, x, x + 1, top, top + 7.4, WIDE - 1, WIDE - 0.2, false);
    for (const v of [2.6, 5.6]) b.block(post, from, to, top + v, top + v + 0.7, WIDE - 0.9, WIDE - 0.4, false);
  }
  b.facing(Math.PI, 0, 0, WIDE - 1);
  for (const [what, x, width] of adverts) {
    const high = (what.height * width) / what.width;
    b.block(paint('#d3cab4'), x - width / 2 - 0.3, x + width / 2 + 0.3, top + 1.2, top + 1.8 + high, 0, 0.4, false).drawn(what, x, top + 1.5, 0.45, width, high, true);
  }
  return b.facing(Math.PI, 0, top, 0);
}

// ---------------------------------------------------------------------------
// Stairs

/** A step is 300 mm deep. On the ground they lead down to a passage under the track, where it is dark after so many of them. */
const [TREAD, BELOW] = [2, 10];
/** Up to a raised platform they begin on a bit of floor, and go on in a casing that is so high inside. The steps are so thick with what carries them. */
const [LANDING, HEAD, DEEP] = [8.5, 15, 3.2];
/** The wall round the hole in the floor, and that of the casing. */
const SHELL = 0.8;

/** Where the lowest step is at the furthest, and how steep they are at the least and at the most. */
const FURTHEST = FLIGHT.from + LANDING + 0.5;
const [GENTLE, STEEP] = [0.6, 0.75];

/** How high each step is, and how many can be seen from above. They are no steeper than they have to be to reach the ground. */
function flight(level: number): { rise: number; count: number } {
  const rise = TREAD * Math.min(Math.max((level + TOP - 0.5) / (FLIGHT.to - FURTHEST), GENTLE), STEEP);
  return { rise, count: level ? Math.ceil((HEAD + SLAB) / rise) : BELOW };
}

/** The hole that stairs go down through. */
export function stairwell({ wide, level, island }: Size): Patch {
  const [z, half] = [-rowOf(island), flightWidth(wide, island) / 2 - SHELL];
  return [FLIGHT.to - flight(level).count * TREAD, FLIGHT.to, z - half, z + half];
}

/** Stairs down through that hole, with a wall round it, and the way out over them. Beside a viaduct they go on to the ground. */
export function stairs(b: Site, size: Size): Site {
  const { level } = size;
  const [x0, x1, z0, z1] = stairwell(size);
  const { rise, count } = flight(level);
  const [top, middle, wide] = [level + TOP, (z0 + z1) / 2, z1 - z0];
  b.facing(0);
  for (let i = 0; i < count; i++) {
    const [x, v] = [x1 - (i + 1) * TREAD, top - (i + 1) * rise];
    b.block(STONE, x, x + TREAD, Math.max(v - 1.8, 0), v, z0, z1, false);
    b.facet(YELLOW, [[x, v + 0.06, z1], [x + 0.4, v + 0.06, z1], [x + 0.4, v + 0.06, z0], [x, v + 0.06, z0]], false);
  }
  const bottom = top - count * rise;
  for (const z of [z0 + 0.2, z1 - 0.2]) b.rod(P.steel, [x1, top + 5.4, z], [x0, bottom + 5.4, z], 0.25, { sides: 5 });
  // the dark that they lead into
  b.facing(Math.PI / 2, x0, 0, middle).rect(P.dark, -wide / 2, wide / 2, bottom, top - SLAB, 0.06).facing(0);
  const wall = paint('#e9e1cd');
  for (const [xa, xb, za, zb] of [[x0 - SHELL, x1, z0 - SHELL, z0], [x0 - SHELL, x1, z1, z1 + SHELL], [x0 - SHELL, x0, z0, z1]]) b.block(wall, xa, xb, top - 0.02, top + 7, za, zb);
  for (const z of [z0 - SHELL / 2, z1 + SHELL / 2]) b.block(P.steel, x1 - 0.7, x1, top + 7, top + 17.3, z - 0.3, z + 0.3, false);
  b.block(P.dark, x1 - 0.76, x1 + 0.06, top + 14.1, top + 17.1, z0 - SHELL / 2, z1 + SHELL / 2, false);
  const sign = exitSign();
  const [across, high] = [Math.min(wide + 0.4, sign.width), Math.min(((wide + 0.4) * sign.height) / sign.width, sign.height)];
  for (const turn of [Math.PI / 2, -Math.PI / 2]) b.facing(turn, x1 - 0.35, 0, middle).drawn(sign, 0, top + 15.6 - high / 2, 0.46, across, high);
  if (level) casing(b, size);
  return b.facing(Math.PI, 0, top, 0);
}

const [SKIN, COVER] = [paint('#e3dcc8', 'ribs'), paint('#8d9a8e', 'ribs')];

/** The covered stairs from the ground up to a platform on columns. If that is very high, the lower part of the way up is in a tower. */
function casing(b: Site, size: Size): void {
  const { level, island } = size;
  const [x0, x1, z0, z1] = stairwell(size);
  const { rise, count } = flight(level);
  const [top, slope, under] = [level + TOP, rise / TREAD, level + TOP - SLAB];
  const nose = (x: number): number => top - (x1 - x) * slope;
  const high = count * rise - SLAB;
  /** Where the first step is, where the underside of the steps comes out of the ground, and where the landing begins. */
  const [foot, low] = [Math.max(x1 - (top - 0.5) / slope, FURTHEST), x1 - (top - DEEP) / slope];
  const [end, eave] = [foot - LANDING, nose(foot) + high];
  const [za, zb] = [z0 - SHELL, z1 + SHELL];
  // closed up to where one looks into it from above, and from there on two walls with a floor between them
  const below: [number, number][] = low > foot ? [[foot, 0], [low, 0]] : [[foot, nose(foot) - DEEP]];
  b.facing(0).block(SKIN, end, foot, 0, eave, za, zb).prism(SKIN, [...below, [x0, nose(x0) - DEEP], [x0, under], [foot, eave]], za, zb);
  const side: [number, number][] = [[x0, nose(x0) - DEEP], [x1, top - DEEP], [x1, under], [x0, under]];
  b.prism(SKIN, side, za, z0).prism(SKIN, side, z1, zb).prism(SKIN, [[x0, nose(x0) - DEEP], [x1, top - DEEP], [x1, top - DEEP + 1], [x0, nose(x0) - DEEP + 1]], z0, z1);
  b.block(COVER, end - 0.4, foot, eave, eave + 0.5, za - 0.4, zb + 0.4).prism(COVER, [[foot, eave], [x0, under], [x0 - 0.5 / slope, under], [foot, eave + 0.5]], za - 0.4, zb + 0.4);
  for (const way of [1, -1]) {
    b.facing(way > 0 ? 0 : Math.PI, 0, 0, way > 0 ? zb : za);
    /** Something on the wall that goes up with the steps. */
    const slanted = (coat: Paint, xa: number, xb: number, v0: number, v1: number, w: number): void => {
      const corners = ([[xa, v0], [xb, v0], [xb, v1], [xa, v1]] as const).map(([x, v]): [number, number] => [way * x, nose(x) + v]);
      b.shape(coat, way > 0 ? corners : corners.reverse(), w);
    };
    slanted(paint(LINE), foot, x0, 2.2, 3.4, 0.1);
    const panes = Math.floor((x0 - foot - 3) / 8);
    for (let i = 0; i < panes; i++) slanted(P.pane, foot + 3 + i * 8, foot + 9.2 + i * 8, 6.2, 11.4, 0.12);
    // the way in, from under the line only if there is one on both sides
    if (way < 0 && !island) continue;
    const [u0, u1] = way > 0 ? [end + 1, end + 7.4] : [-end - 7.4, -end - 1];
    b.rect(P.dark, u0, u1, 0.2, 11, 0.1).block(P.steel, u0 - 0.4, u1 + 0.4, 11, 11.6, 0, 0.6, false);
    for (const u of [u0 - 0.2, u1 + 0.2]) b.block(P.steel, u - 0.2, u + 0.2, 0, 11, 0, 0.5, false);
    const middle = way * (end + LANDING / 2);
    b.block(P.dark, middle - 4.1, middle + 4.1, 12.4, 14.5, 0, 0.4, false).drawn(entrySign(), middle, 12.4, 0.46, 8.2, 2.1);
    for (let v = 20; v < eave - 9; v += 13) b.rect(P.glass, u0 + 0.6, u1 - 0.6, v, v + 7, 0.12);
  }
}

// ---------------------------------------------------------------------------
// Roofs

const [ROOF, TRIM] = [paint('#8d9a8e', 'ribs'), paint('#e4dac2')];
export const FRAME = paint('#7f8f8a');
/** What lets some light through a roof, and where that is. */
const CLEAR = paint('#b7c4bf', 'ribs');
const BAYS = [-58.3, -35, -11.7, 11.7, 35, 58.3] as const;
/** How high the eave of a roof is above the floor. */
export const EAVE = 21;
/** What runs along under it ends a hair's breadth before it does. */
const BEAM = LONG - 0.08;

type Edge = readonly [w: number, v: number];

/** Part of a roof on a slope: from one edge of its underside to the other, which is further to the front. */
export function leaf(b: Site, u0: number, u1: number, [w0, v0]: Edge, [w1, v1]: Edge, coat = ROOF, thick = 0.7): void {
  const [back, front]: [Edge, Edge] = [[w0, v0 + thick], [w1, v1 + thick]];
  const quad = (on: Paint, corners: readonly (readonly [u: number, edge: Edge])[]): void => void b.facet(on, corners.map(([u, [w, v]]) => [u, v, w] as const));
  quad(coat, [[u0, front], [u1, front], [u1, back], [u0, back]]);
  quad(TRIM, [[u0, [w0, v0]], [u1, [w0, v0]], [u1, [w1, v1]], [u0, [w1, v1]]]);
  quad(TRIM, [[u0, [w1, v1]], [u1, [w1, v1]], [u1, front], [u0, front]]);
  quad(TRIM, [[u1, [w0, v0]], [u0, [w0, v0]], [u0, back], [u1, back]]);
  quad(TRIM, [[u1, [w1, v1]], [u1, [w0, v0]], [u1, back], [u1, front]]);
  quad(TRIM, [[u0, [w0, v0]], [u0, [w1, v1]], [u0, front], [u0, back]]);
}

/** The edges of the underside of a roof: over a platform with trains on one side it slopes gently to the back, so that nobody who gets out is dripped on, and over an island to the middle. */
const slopeOf = ({ wide, island }: Size): [Edge, Edge] => (island ? [[0, EAVE + 0.6], [wide / 2 + 0.6, EAVE + 1.4 + wide / 32]] : [[-11.6, EAVE + 0.7], [10.2, EAVE + 2.2]]);

/** How high its underside is so far in front of the middle. */
export function roofAt(size: Size, w: number): number {
  const [[w0, v0], [w1, v1]] = slopeOf(size);
  return v0 + ((v1 - v0) * (w - w0)) / (w1 - w0);
}

/** A roof for either sort of platform, with posts at these places. */
export const roof = (b: Site, size: Size, posts: readonly number[]): void => (size.island ? wings : sideRoof)(b, size, posts);

function sideRoof(b: Site, size: Size, posts: readonly number[]): void {
  for (const u of posts) {
    b.block(FRAME, u - 0.7, u + 0.7, 0, EAVE + 0.6, -2.7, -1.3);
    for (const [w, v] of [[7.4, EAVE + 1.9], [-10, EAVE + 0.7]] as const) b.rod(FRAME, [u, EAVE - 5.4, -2], [u, v, w], 0.45, { sides: 4, open: true });
  }
  b.block(FRAME, -BEAM, BEAM, EAVE + 0.1, EAVE + 1.4, -2.4, -1.6);
  leaf(b, -LONG, LONG, ...slopeOf(size));
}

/** From the middle of an island to a row of the posts of its roof: 0 if there is one row in the middle, as there is on a narrow one. */
export const rowsOf = (wide: number): number => (wide < 36 ? 0 : Math.min(Math.max(wide / 2 - 11, 9.4), 14));

/** Like the wings of a butterfly, with a gutter where they meet. */
function wings(b: Site, size: Size, posts: readonly number[]): void {
  const slope = slopeOf(size);
  const [[, low], [edge]] = slope;
  const under = (w: number): number => roofAt(size, Math.abs(w));
  const row = rowsOf(size.wide);
  const rows = row ? [-row, row] : [0];
  for (const u of posts) {
    for (const w of rows) {
      b.block(FRAME, u - 0.7, u + 0.7, 0, under(w) + 0.2, w - 0.7, w + 0.7);
      for (const s of row ? [Math.sign(w)] : [-1, 1]) b.rod(FRAME, [u, EAVE - 5, w], [u, under(edge - 3), s * (edge - 3)], 0.45, { sides: 4, open: true });
    }
    // a tie from one row to the other
    if (row) b.block(FRAME, u - 0.45, u + 0.45, EAVE - 3.2, EAVE - 2.3, -row, row, false);
  }
  for (const w of rows) if (w) b.block(FRAME, -BEAM, BEAM, under(w) - 1.2, under(w) + 0.1, w - 0.4, w + 0.4);
  b.block(FRAME, -BEAM, BEAM, low - 0.9, low + 0.4, -0.9, 0.9);
  // from above one sees the gutter, and in every bay a sheet that lets light through
  b.block(FRAME, -BEAM, BEAM, low + 0.6, low + 1.05, -1.1, 1.1, false);
  const [w0, w1] = [edge * 0.3, edge * 0.82];
  for (const turn of [0, Math.PI]) {
    b.at(0, 0, 0, () => {
      leaf(b, -LONG, LONG, ...slope);
      for (const u of BAYS) b.facet(CLEAR, [[u - 3, under(w1) + 0.8, w1], [u + 3, under(w1) + 0.8, w1], [u + 3, under(w0) + 0.8, w0], [u - 3, under(w0) + 0.8, w0]], false);
    }, turn);
  }
}

/** Modern: a flat white slab on slim posts, with panes in it, and light all along its underside. */
export function canopy(b: Site, { wide, island }: Size, posts: readonly number[]): void {
  const [white, light] = [paint('#e6e4da'), paint('#f7edc4', 'lamp')];
  const [near, far] = [wide / 2 + 0.4, island ? wide / 2 + 0.4 : wide / 2 - 0.8];
  const row = island ? rowsOf(wide) : -4;
  b.block(white, -LONG, LONG, EAVE + 0.8, EAVE + 2.6, -far, near);
  const [pane, back] = island ? [wide / 6, -wide / 6] : [2.5, -4.5];
  for (const u of BAYS) b.block(P.steel, u - 9.4, u + 9.4, EAVE + 2.6, EAVE + 3, back - 0.5, pane + 0.5, false).block(P.pane, u - 9, u + 9, EAVE + 3, EAVE + 3.2, back, pane, false);
  for (const w of row > 0 ? [-row, row] : [row]) {
    b.block(FRAME, -BEAM, BEAM, EAVE - 0.4, EAVE + 0.8, w - 0.5, w + 0.5);
    for (const u of posts) {
      b.rod(P.steel, [u, 0, w], [u, EAVE - 0.4, w], 0.75, { sides: 10, casts: true });
      for (const s of [-1, 1]) b.block(P.steel, u - 0.35, u + 0.35, EAVE - 0.2, EAVE + 0.8, w + s * 0.5, w + s * 4.4, false);
    }
  }
  for (const w of island ? [near - 4, 4 - near] : [near - 4]) b.block(light, -LONG + 1, LONG - 1, EAVE + 0.5, EAVE + 0.82, w - 0.6, w + 0.6, false);
}
