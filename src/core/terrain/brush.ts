import { clamp } from '../math';
import { CELL, DEEPEST, HIGHEST, type Plot, type Terrain, grained, plotOf, putBack, roughness, topOf } from './field';

/** What a hand does to the ground: it piles it up, digs, draws a river, and smooths over what it has done. */

/** The last two make it as high as it is where they were put down, and as level as the table was. */
export const BRUSHES = ['raise', 'dig', 'river', 'smooth', 'level', 'clear'] as const;
export type Brush = (typeof BRUSHES)[number];

/** How far each of the sizes reaches from the middle, and half the bed of a river. */
export const SIZES = [
  { reach: 45, bed: 11 },
  { reach: 80, bed: 21 },
  { reach: 130, bed: 36 },
] as const;
export type Size = 0 | 1 | 2;

export interface Spot {
  x: number;
  y: number;
}

/** One stretch of a stroke: from where the mouse was to where it is now, and how long that took. */
export interface Touch {
  brush: Brush;
  size: Size;
  from: Spot;
  to: Spot;
  seconds: number;
  /** How high the ground was where the stroke began. */
  start: number;
}

/** Millimetres in a second, right under the brush. */
const [PILING, DIGGING] = [62, 46];
/** What is piled up slides down where it is steeper than this, and so do the sides of a pit. Rock stands steeper here and less so there. */
const SLIDES = 1.02;
const BANK = 1.2;
/** The bed of a river winds a little by itself. */
const MEANDER = 7;
/** Whoever begins that far above the table or below it wants the ground level again, and stops there. */
const OFF_LEVEL = 2;

/** How much a brush piles up here and there, and how steep the ground can stand there: neither is the same all over. */
const LUMPS = grained((at) => 0.6 + 0.5 * at(5) + 0.3 * at(2));
const HOLDS = grained((at) => 0.72 + 0.56 * at(4));
/** However long somebody goes on, the top of a mountain does not come out as level as a table: it stays so much lower here and there. */
const CROWN = grained((at) => 30 * at(16) + 12 * at(5));

/** Loose ground comes to rest: it slides from the corners that a brush has `touched` until nothing stands steeper than `slope`, downhill (`way` 1) or into a pit (-1). */
function slide({ wide, deep, heights, a, b }: Plot, touched: number[], way: 1 | -1, slope: number): void {
  const waiting = new Uint8Array(heights.length);
  for (const at of touched) waiting[at] = 1;
  for (let next = 0; next < touched.length; next++) {
    const at = touched[next];
    waiting[at] = 0;
    const [i, j] = [at % wide, Math.floor(at / wide)];
    for (let dj = j ? -1 : 0; dj < 2 && j + dj < deep; dj++) {
      for (let di = i ? -1 : 0; di < 2 && i + di < wide; di++) {
        const beside = at + dj * wide + di;
        const step = CELL * (di && dj ? Math.SQRT2 : 1) * slope * HOLDS(a + i + di, b + j + dj);
        const least = way * heights[at] - step;
        if (least <= way * heights[beside] + 0.02) continue;
        heights[beside] = way * least;
        if (!waiting[beside]) touched.push(beside);
        waiting[beside] = 1;
      }
    }
  }
}

/** From a corner of the grid to the stretch that the mouse has gone. */
function distance(x: number, y: number, { from, to }: Touch): number {
  const [dx, dy] = [to.x - from.x, to.y - from.y];
  const long = dx * dx + dy * dy;
  const t = long ? clamp(((x - from.x) * dx + (y - from.y) * dy) / long, 0, 1) : 0;
  return Math.hypot(x - from.x - dx * t, y - from.y - dy * t);
}

/** How much of the brush reaches a spot so far from its middle, as a part of how far it reaches at all. */
const soft = (part: number): number => (part < 1 ? (1 - part * part) ** 2 : 0);
/** The same for a brush that is as strong all over, but for its rim. */
const even = (part: number): number => (part < 0.6 ? 1 : part < 1 ? soft((part - 0.6) / 0.4) : 0);

function pileUp(plot: Plot, touch: Touch, way: 1 | -1): void {
  const { size, seconds, start } = touch;
  const { reach } = SIZES[size];
  const touched: number[] = [];
  // what lies below the table is filled up, and what stands on it is taken off
  const level = way * start < -OFF_LEVEL;
  const pace = way > 0 ? PILING : DIGGING;
  under(plot, touch, reach, (at, x, y, off) => {
    const end = level ? 0 : way > 0 ? HIGHEST - CROWN(x / CELL, y / CELL) : DEEPEST;
    if (way * (end - plot.heights[at]) <= 0) return;
    const more = pace * seconds * soft(off / reach) * LUMPS(x / CELL, y / CELL);
    plot.heights[at] = way * Math.min(way * plot.heights[at] + more, way * end);
    touched.push(at);
  });
  slide(plot, touched, way, way > 0 ? SLIDES : BANK);
}

/** All the corners that are nearer than `far` to the way that the mouse has gone, and how near they are. */
function under({ a, b, wide, deep }: Plot, touch: Touch, far: number, act: (at: number, x: number, y: number, off: number) => void): void {
  const { from, to } = touch;
  const [west, south] = [Math.min(from.x, to.x) - far, Math.min(from.y, to.y) - far].map((mm) => Math.ceil(mm / CELL));
  const [east, north] = [Math.max(from.x, to.x) + far, Math.max(from.y, to.y) + far].map((mm) => Math.floor(mm / CELL));
  for (let j = Math.max(south - b, 0); j < Math.min(north - b + 1, deep); j++) {
    for (let i = Math.max(west - a, 0); i < Math.min(east - a + 1, wide); i++) {
      const [x, y] = [(a + i) * CELL, (b + j) * CELL];
      const off = distance(x, y, touch);
      if (off < far) act(j * wide + i, x, y, off);
    }
  }
}

/** The river has cut its way down to its bed at once, however high the ground is. Nothing changes further off than `far`. */
function cutThrough(plot: Plot, touch: Touch, far: number): void {
  const { bed } = SIZES[touch.size];
  under(plot, touch, far, (at, x, y, off) => {
    const winding = (roughness(x, y, 60) - 0.5) * MEANDER;
    plot.heights[at] = Math.min(plot.heights[at], DEEPEST + Math.max(off - bed - winding, 0) * BANK);
  });
}

/** Towards what is round about, or towards one height. */
function evenOut(plot: Plot, touch: Touch, height: number | null): void {
  const { reach } = SIZES[touch.size];
  const { wide, deep, heights } = plot;
  const before = heights.slice();
  under(plot, touch, reach, (at, _x, _y, off) => {
    const part = (height === null ? soft : even)(off / reach);
    let wanted = height ?? 0;
    if (height === null) {
      const [i, j] = [at % wide, Math.floor(at / wide)];
      const [w, e, s, n] = [Math.max(i - 1, 0), Math.min(i + 1, wide - 1), Math.max(j - 1, 0), Math.min(j + 1, deep - 1)];
      for (const row of [s, j, n]) for (const column of [w, i, e]) wanted += before[row * wide + column] / 9;
    }
    const missing = wanted - before[at];
    const gone = 1 - Math.exp(-touch.seconds * (height === null ? 16 : 11) * part);
    // it is there in the end, and not only almost
    heights[at] = Math.abs(missing) < 0.25 * part ? wanted : before[at] + missing * gone;
  });
}

/** Ground that a brush may change beyond its own rim: all of a mountain slides when more is put on its top. */
const BEYOND: Record<Brush, number> = { raise: HIGHEST + 60, dig: (HIGHEST - DEEPEST) / BANK + 40, river: (HIGHEST - DEEPEST) / BANK + 20, smooth: CELL, level: CELL, clear: CELL };

/** How far from the way of the mouse the ground may change. A river has its banks as far away as the ground there is high. */
function farOf(terrain: Terrain | undefined, { brush, size, from, to }: Touch): number {
  if (brush !== 'river') return SIZES[size].reach + BEYOND[brush];
  const near = SIZES[size].bed + MEANDER;
  const most = near + BEYOND.river;
  return near + (topOf(terrain, Math.min(from.x, to.x) - most, Math.min(from.y, to.y) - most, Math.max(from.x, to.x) + most, Math.max(from.y, to.y) + most) - DEEPEST) / BANK;
}

/** The ground after a touch of a brush. It is the same one if nothing has come of that, and none if there is nothing left but the level table. */
export function touched(terrain: Terrain | undefined, touch: Touch): Terrain | undefined {
  const { brush, from, to } = touch;
  const far = farOf(terrain, touch);
  const plot = plotOf(terrain, Math.min(from.x, to.x) - far, Math.min(from.y, to.y) - far, Math.max(from.x, to.x) + far, Math.max(from.y, to.y) + far);
  if (brush === 'raise') pileUp(plot, touch, 1);
  else if (brush === 'dig') pileUp(plot, touch, -1);
  else if (brush === 'river') cutThrough(plot, touch, far);
  else evenOut(plot, touch, brush === 'smooth' ? null : brush === 'level' ? touch.start : 0);
  return putBack(terrain, plot);
}
