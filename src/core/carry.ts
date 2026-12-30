import { type Board, middleOf } from './board';
import type { Layout } from './layout';
import { type Pose, clamp } from './math';
import { contentsOf } from './resize';
import { CELL, TILE, columnOf, movedBy, rowOf } from './terrain/field';

/**
 * Everything on a table carried over it at once: the track, all that stands
 * beside it, and the ground as somebody has shaped it. It goes in steps of the
 * grid that the ground is made on, so that not a hill has to be made anew.
 */

/** How far, to the east and to the north. */
export interface Way {
  x: number;
  y: number;
}

export const NOWHERE: Way = { x: 0, y: 0 };

/** What has to stay on the table: all that stands on it, or the middle of what has been made of its ground if that is all there is. A hill may go over the edge, where it is cut off. */
function held({ pieces, scenery, terrain }: Layout): Board | null {
  const things = contentsOf({ pieces, scenery });
  if (things || !terrain) return things;
  const [columns, rows] = [columnOf, rowOf].map((of) => [...terrain.keys()].map(of));
  const [x, y] = [columns, rows].map((all) => ((Math.min(...all) + Math.max(...all) + 1) / 2) * TILE);
  return { west: x, east: x, south: y, north: y };
}

/** In whole steps, and no further than from `least` to `most`. Where it is it can stay in any case. */
const inSteps = (want: number, least: number, most: number): number => clamp(Math.round(want / CELL), Math.min(Math.ceil(least / CELL), 0), Math.max(Math.floor(most / CELL), 0)) * CELL + 0;

/** As far of a way as everything can go without anything hanging over an edge of the table. */
export function wayFor(layout: Layout, { x, y }: Way): Way {
  const all = held(layout);
  if (!all) return NOWHERE;
  const { west, east, south, north } = layout.board;
  return { x: inSteps(x, west - all.west, east - all.east), y: inSteps(y, south - all.south, north - all.north) };
}

/** The way for all of it to stand in the middle of the table, or as nearly so as can be. */
export function wayToMiddle(layout: Layout): Way {
  const all = held(layout);
  if (!all) return NOWHERE;
  const [[x, y], [x0, y0]] = [middleOf(layout.board), middleOf(all)];
  return wayFor(layout, { x: x - x0, y: y - y0 });
}

/** Is the table so full that nothing can be moved on it? */
export const isFull = (layout: Layout): boolean => [-CELL, CELL].every((step) => !wayFor(layout, { x: step, y: 0 }).x && !wayFor(layout, { x: 0, y: step }).y);

/** The table gone the other way under what stands on it, which looks the same as long as whoever looks at it goes along. */
export const slidUnder = ({ west, east, south, north }: Board, { x, y }: Way): Board => ({ west: west - x, east: east - x, south: south - y, north: north - y });

/** Everything on the table so much further on. The way has to be one in whole steps. */
export function carriedOver({ board, pieces, scenery, terrain }: Layout, { x, y }: Way): Layout {
  const there = <T extends { pose: Pose }>(thing: T): T => ({ ...thing, pose: { ...thing.pose, x: thing.pose.x + x, y: thing.pose.y + y } });
  const ground = terrain && movedBy(terrain, x / CELL, y / CELL);
  return { board, pieces: pieces.map(there), scenery: scenery.map(there), ...(ground && { terrain: ground }) };
}
