/**
 * The ground as somebody has shaped it: how high it is at the corners of a
 * grid over the table. Only the parts that are not level are there at all, in
 * tiles that are never changed. A table that has been worked on shares all the
 * others with the one before, so that going back a hundred steps costs next to
 * nothing.
 */

/** The corners of the grid are so many millimetres apart, and a tile has so many of them along a side. */
export const CELL = 10;
export const SPAN = 16;
/** How far a tile reaches, in millimetres. */
export const TILE = CELL * SPAN;

/** Nothing is piled up higher than this, or dug deeper: the board under it all is 30 mm thick. */
export const HIGHEST = 160;
export const DEEPEST = -21;
/** Wherever the ground is lower than this there is water. */
export const WATER = -13;

/** Heights are kept in steps of this part of a millimetre: a brush may add very little at a time. */
export const FINE = 64;

export interface Tile {
  /** The heights at its corners in such steps, row by row from the south and each row from the west. Those along its far sides belong to the tiles beyond. */
  readonly heights: Int16Array;
  /** The highest and the lowest of them, in millimetres, but no lower and no higher than the table. */
  readonly top: number;
  readonly low: number;
}

/** The tiles that are not level, by where they are: see `keyOf`. */
export type Terrain = ReadonlyMap<number, Tile>;

/** More tiles than any table reaches from the middle of the first one. */
const FAR = 1024;

/** The name of a tile, by its column and its row. */
export const keyOf = (column: number, row: number): number => (column + FAR) * 2 * FAR + row + FAR;
export const columnOf = (key: number): number => Math.floor(key / (2 * FAR)) - FAR;
export const rowOf = (key: number): number => (key % (2 * FAR)) - FAR;
/** Is there a tile that can be called like this? */
export const isKey = (key: number): boolean => Number.isInteger(key) && key >= 0 && key < (2 * FAR) ** 2;

/** Which tile a millimetre along either side of the table falls in. */
export const tileAt = (mm: number): number => Math.floor(mm / TILE);

/** The numbers of all tiles that are no further than so many millimetres from a spot, to either side. */
export function tilesRound(x: number, y: number, far: number): number[] {
  const keys: number[] = [];
  for (let column = tileAt(x - far); column <= tileAt(x + far); column++) for (let row = tileAt(y - far); row <= tileAt(y + far); row++) keys.push(keyOf(column, row));
  return keys;
}

/** A tile with these heights. Null if all of it is level. */
export function tileOf(heights: Int16Array): Tile | null {
  let [top, low] = [0, 0];
  for (const h of heights) {
    if (h > top) top = h;
    else if (h < low) low = h;
  }
  return top || low ? { heights, top: top / FINE, low: low / FINE } : null;
}

/** How high the ground has been made at a corner of the grid, `a` steps to the east and `b` to the north. */
export function madeAt(terrain: Terrain, a: number, b: number): number {
  const tile = terrain.get(keyOf(a >> 4, b >> 4));
  return tile ? tile.heights[(b & 15) * SPAN + (a & 15)] / FINE : 0;
}

/** The same anywhere on the table, in millimetres. */
export function madeOn(terrain: Terrain, x: number, y: number): number {
  const [a, b] = [Math.floor(x / CELL), Math.floor(y / CELL)];
  const [u, v] = [x / CELL - a, y / CELL - b];
  return (madeAt(terrain, a, b) * (1 - u) + madeAt(terrain, a + 1, b) * u) * (1 - v) + (madeAt(terrain, a, b + 1) * (1 - u) + madeAt(terrain, a + 1, b + 1) * u) * v;
}

/** The highest that the ground is anywhere in the tiles that a rectangle reaches into. */
export function topOf(terrain: Terrain | undefined, west: number, south: number, east: number, north: number): number {
  let top = 0;
  if (terrain) for (let row = tileAt(south); row <= tileAt(north); row++) for (let column = tileAt(west); column <= tileAt(east); column++) top = Math.max(top, terrain.get(keyOf(column, row))?.top ?? 0);
  return top;
}

/** Part of the grid taken out to be worked on, in millimetres: `wide` by `deep` corners, from (a, b) on. */
export interface Plot {
  a: number;
  b: number;
  wide: number;
  deep: number;
  heights: Float32Array;
}

/** The part of the grid that reaches so far round a rectangle, in millimetres. */
export function plotOf(terrain: Terrain | undefined, west: number, south: number, east: number, north: number): Plot {
  const [a, b] = [Math.floor(west / CELL), Math.floor(south / CELL)];
  const [wide, deep] = [Math.ceil(east / CELL) - a + 1, Math.ceil(north / CELL) - b + 1];
  const heights = new Float32Array(wide * deep);
  if (terrain) {
    for (let row = b >> 4; row <= (b + deep - 1) >> 4; row++) {
      for (let column = a >> 4; column <= (a + wide - 1) >> 4; column++) {
        const tile = terrain.get(keyOf(column, row));
        if (!tile) continue;
        const [a0, b0] = [column * SPAN, row * SPAN];
        for (let j = Math.max(b, b0); j < Math.min(b + deep, b0 + SPAN); j++) {
          for (let i = Math.max(a, a0); i < Math.min(a + wide, a0 + SPAN); i++) heights[(j - b) * wide + i - a] = tile.heights[(j - b0) * SPAN + i - a0] / FINE;
        }
      }
    }
  }
  return { a, b, wide, deep, heights };
}

/** The ground with a part of it put back that has been worked on. What has not changed stays the same object, and there is none at all if everything is level. */
export function putBack(terrain: Terrain | undefined, { a, b, wide, deep, heights }: Plot): Terrain | undefined {
  let next: Map<number, Tile> | null = null;
  for (let row = b >> 4; row <= (b + deep - 1) >> 4; row++) {
    for (let column = a >> 4; column <= (a + wide - 1) >> 4; column++) {
      const key = keyOf(column, row);
      const before = terrain?.get(key);
      const [a0, b0] = [column * SPAN, row * SPAN];
      let changed: Int16Array | null = null;
      for (let j = Math.max(b, b0); j < Math.min(b + deep, b0 + SPAN); j++) {
        for (let i = Math.max(a, a0); i < Math.min(a + wide, a0 + SPAN); i++) {
          const at = (j - b0) * SPAN + i - a0;
          const h = Math.round(Math.min(Math.max(heights[(j - b) * wide + i - a], DEEPEST), HIGHEST) * FINE);
          if (h === (before ? before.heights[at] : 0)) continue;
          changed ??= before ? before.heights.slice() : new Int16Array(SPAN * SPAN);
          changed[at] = h;
        }
      }
      if (!changed) continue;
      next ??= new Map(terrain);
      const tile = tileOf(changed);
      if (tile) next.set(key, tile);
      else next.delete(key);
    }
  }
  if (!next) return terrain;
  return next.size ? next : undefined;
}

/** The same ground `a` steps of the grid further to the east and `b` to the north. */
export function movedBy(terrain: Terrain, a: number, b: number): Terrain | undefined {
  const [columns, rows] = [columnOf, rowOf].map((of) => [...terrain.keys()].map(of));
  const [west, east, south, north] = [Math.min(...columns), Math.max(...columns) + 1, Math.min(...rows), Math.max(...rows) + 1].map((tile) => tile * TILE);
  const all = plotOf(terrain, west, south, east - CELL, north - CELL);
  return putBack(undefined, { ...all, a: all.a + a, b: all.b + b });
}

/** A random value between 0 and 1 that is always the same for the same two numbers. */
function valueAt(a: number, b: number): number {
  let n = Math.imul(a, 374761393) + Math.imul(b, 668265263);
  n = Math.imul(n ^ (n >>> 13), 1274126177);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
}

/** What is between four of them, `u` of the way to the east and `v` to the north, without a crease. */
function blend(sw: number, se: number, nw: number, ne: number, u: number, v: number): number {
  const [e, n] = [u * u * (3 - 2 * u), v * v * (3 - 2 * v)];
  return (sw * (1 - e) + se * e) * (1 - n) + (nw * (1 - e) + ne * e) * n;
}

/** A field of such values that changes over so many millimetres. */
export function roughness(x: number, y: number, size: number): number {
  const [a, b] = [Math.floor(x / size), Math.floor(y / size)];
  return blend(valueAt(a, b), valueAt(a + 1, b), valueAt(a, b + 1), valueAt(a + 1, b + 1), x / size - a, y / size - b);
}

/** So many corners on, what is random at the corners of the grid begins again. Every field that is put together there has to fit into it. */
const AGAIN = 80;

/**
 * Something random at every corner of the grid, put together from fields that
 * change over so many corners. It is worked out once, and only when it is
 * first wanted.
 */
export function grained(value: (at: (corners: 2 | 4 | 5 | 16) => number) => number): (a: number, b: number) => number {
  let known: Float32Array | null = null;
  const make = (): Float32Array =>
    Float32Array.from({ length: AGAIN * AGAIN }, (_, k) => {
      const [i, j] = [k % AGAIN, Math.floor(k / AGAIN)];
      return value((corners) => {
        const [a, b, count] = [Math.floor(i / corners), Math.floor(j / corners), AGAIN / corners];
        const of = (di: number, dj: number): number => valueAt(((a + di) % count) + corners * 1000, (b + dj) % count);
        return blend(of(0, 0), of(1, 0), of(0, 1), of(1, 1), i / corners - a, j / corners - b);
      });
    });
  const within = (n: number): number => ((n % AGAIN) + AGAIN) % AGAIN;
  return (a, b) => (known ??= make())[within(b) * AGAIN + within(a)];
}
