import { type Board, MOST } from '../board';
import { DEEPEST, FINE, HIGHEST, SPAN, type Terrain, type Tile, columnOf, keyOf, rowOf, tileAt, tileOf } from './field';

/**
 * The ground as text. A tile is a row of numbers, one for each of its corners:
 * by how much that is higher or lower than it would be if the ground went on
 * evenly from the corners before it. Most of them take a single letter.
 */

/** Heights are rounded to this part of a millimetre, which nobody can see. */
const STEP = 8;

/** The first half of them ends a number, and the other half says that there is more of it. */
const LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';

/** How high a corner would be if the ground went on evenly from those to the west and to the south of it. */
function expected(heights: Int16Array, at: number): number {
  const [west, south] = [at % SPAN > 0, at >= SPAN];
  if (west && south) return heights[at - 1] + heights[at - SPAN] - heights[at - SPAN - 1];
  return west ? heights[at - 1] : south ? heights[at - SPAN] : 0;
}

function write({ heights }: Tile): string {
  const steps = heights.map((h) => Math.round((h * STEP) / FINE));
  let text = '';
  for (let at = 0; at < steps.length; at++) {
    const more = steps[at] - expected(steps, at);
    let rest = more < 0 ? -2 * more - 1 : 2 * more;
    for (; rest > 31; rest >>= 5) text += LETTERS[32 + (rest & 31)];
    text += LETTERS[rest];
  }
  return text;
}

/** Null if that is not a tile, or a level one. */
function read(text: string): Tile | null {
  const steps = new Int16Array(SPAN * SPAN);
  let [at, rest, shift] = [0, 0, 0];
  for (const letter of text) {
    const n = LETTERS.indexOf(letter);
    if (n < 0 || at === steps.length || shift > 15) return null;
    rest += (n & 31) << shift;
    shift += 5;
    if (n > 31) continue;
    const height = expected(steps, at) + (rest & 1 ? -(rest + 1) / 2 : rest / 2);
    if (height > HIGHEST * STEP || height < DEEPEST * STEP) return null;
    steps[at++] = height;
    rest = shift = 0;
  }
  return at === steps.length && !shift ? tileOf(steps.map((h) => (h * FINE) / STEP)) : null;
}

/** What has been written once, because a table is written down after every change to it. */
const written = new WeakMap<Tile, string>();

/** The tiles by their column and their row. */
export function writeTerrain(terrain: Terrain): Record<string, string> {
  const all: Record<string, string> = {};
  for (const [key, tile] of terrain) {
    let text = written.get(tile);
    if (text === undefined) written.set(tile, (text = write(tile)));
    all[`${columnOf(key)},${rowOf(key)}`] = text;
  }
  return all;
}

/** The ground of such a table as it has been written down. Whatever is damaged is level, and so is what lies further off than the table could ever reach. */
export function readTerrain(raw: unknown, { west, east, south, north }: Board): Terrain | undefined {
  if (typeof raw !== 'object' || !raw) return undefined;
  const terrain = new Map<number, Tile>();
  for (const [name, text] of Object.entries(raw)) {
    if (typeof text !== 'string' || !/^-?\d+,-?\d+$/.test(name)) continue;
    const [column, row] = name.split(',').map(Number);
    if (column < tileAt(west - MOST) || column > tileAt(east + MOST) || row < tileAt(south - MOST) || row > tileAt(north + MOST)) continue;
    const tile = read(text);
    if (tile) terrain.set(keyOf(column, row), tile);
  }
  return terrain.size ? terrain : undefined;
}
