import { type Board, holds } from '../board';
import { clamp } from '../math';
import { CELL, SPAN, type Terrain, columnOf, madeAt, rowOf } from './field';

/** Lines along which the ground is as high everywhere, as a map has them. */

export type Ring = [x: number, y: number][];

/** The line crosses a side of a square of the grid, and leads on to the next one. */
interface Crossing {
  at: Ring[number];
  to: number;
}

/** The corners of a square, once round it. */
const ROUND = [[0, 0], [1, 0], [1, 1], [0, 1]] as const;

/**
 * Round all the ground of a table that is higher than `level`, or lower if
 * that is below the table: closed lines, with that ground to the left of them.
 */
export function contours(terrain: Terrain, board: Board, level: number): Ring[] {
  const way = level < 0 ? -1 : 1;
  const over = (a: number, b: number): number => (holds(board, a * CELL, b * CELL) ? way * (madeAt(terrain, a, b) - level) : -Infinity);
  const crossings = new Map<number, Crossing>();

  /** The square to the north-east of a corner, by the heights at its own: the line goes from every side by which one leaves the ground in question to the last one by which one came upon it. */
  const cross = (a: number, b: number, heights: readonly number[]): void => {
    const corners = ROUND.map(([i, j]) => [a + i, b + j] as const);
    const isEnd = (i: number): boolean => heights[i] > 0 && heights[(i + 1) % 4] <= 0;
    const isStart = (i: number): boolean => heights[i] <= 0 && heights[(i + 1) % 4] > 0;
    // the sides are shared with the squares beyond, and called by the corner that they lie to the east or to the north of
    const side = (i: number): number => ((a + (i === 1 ? 1 : 0) + 4096) * 8192 + b + (i === 2 ? 1 : 0) + 4096) * 2 + (i % 2);
    for (let i = 0; i < 4; i++) {
      if (!isEnd(i)) continue;
      let to = i;
      do to = (to + 3) % 4;
      while (!isStart(to));
      const next = (i + 1) % 4;
      const [[px, py], [qx, qy]] = [corners[i], corners[next]];
      // where the table ends, so does the ground
      const part = heights[next] === -Infinity ? 1 : heights[i] / (heights[i] - heights[next]);
      const x = clamp((px + (qx - px) * part) * CELL, board.west, board.east);
      const y = clamp((py + (qy - py) * part) * CELL, board.south, board.north);
      crossings.set(side(i), { at: [x, y], to: side(to) });
    }
  };

  for (const [key, { top, low }] of terrain) {
    if (way > 0 ? top <= level : low >= level) continue;
    const [a0, b0] = [columnOf(key) * SPAN, rowOf(key) * SPAN];
    for (let b = b0 - 1; b < b0 + SPAN; b++) {
      let [sw, nw] = [over(a0 - 1, b), over(a0 - 1, b + 1)];
      for (let a = a0 - 1; a < a0 + SPAN; a++) {
        const [se, ne] = [over(a + 1, b), over(a + 1, b + 1)];
        // most squares lie all on one side of the line
        const isOver = sw > 0;
        if ((se > 0) !== isOver || (ne > 0) !== isOver || (nw > 0) !== isOver) cross(a, b, [sw, se, ne, nw]);
        [sw, nw] = [se, ne];
      }
    }
  }

  const rings: Ring[] = [];
  for (const [first] of crossings) {
    const ring: Ring = [];
    let on = first;
    for (let here = crossings.get(on); here; here = crossings.get(on)) {
      ring.push(here.at);
      crossings.delete(on);
      on = here.to;
    }
    if (ring.length > 2) rings.push(ring);
  }
  return rings;
}
