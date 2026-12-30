import * as THREE from 'three';
import type { Board } from '../../core/board';
import { CELL, TILE, keyOf, tileAt } from '../../core/terrain/field';
import { attribute } from '../drawing/attribute';
import { GRID } from '../ground';

/** The grid on ground that is not level. Its lines run along the corners of the ground, so that they lie on it everywhere. */

const EVERY = GRID / CELL;
/** It lies so high above the ground. */
export const OVER = 0.2;

const lines = (points: number[]): THREE.BufferGeometry | null => (points.length ? new THREE.BufferGeometry().setAttribute('position', attribute(Float32Array.from(points), 3)) : null);

/** What there is of it on the level parts of a table, between all that is `drawn` tile by tile. */
export function gridBeside({ west, east, south, north }: Board, drawn: ReadonlySet<number>): THREE.BufferGeometry | null {
  const points: number[] = [];
  const along = (from: number, to: number, isDrawn: (tile: number) => boolean, add: (begin: number, end: number) => void): void => {
    let begun: number | null = null;
    for (let tile = tileAt(from); tile * TILE < to; tile++) {
      const here = Math.max(tile * TILE, from);
      if (!isDrawn(tile)) begun ??= here;
      else if (begun !== null) {
        add(begun, here);
        begun = null;
      }
    }
    if (begun !== null) add(begun, to);
  };
  for (let x = Math.ceil(west / GRID) * GRID; x <= east; x += GRID) along(south, north, (row) => drawn.has(keyOf(tileAt(x), row)), (from, to) => points.push(x, 0, -from, x, 0, -to));
  for (let y = Math.ceil(south / GRID) * GRID; y <= north; y += GRID) along(west, east, (column) => drawn.has(keyOf(column, tileAt(y))), (from, to) => points.push(from, 0, -y, to, 0, -y));
  return lines(points);
}

/** A part of the ground: so many squares along each side, from the corner (a, b) on, how high each corner of it is, counted from there, and which squares have lines on their borders. */
export interface Part {
  a: number;
  b: number;
  cells: number;
  height(i: number, j: number): number;
  isRuled(i: number, j: number): boolean;
}

/** What there is of it on such a part. Where a line goes on just as steep it is one piece. */
export function gridOver({ a, b, cells, height, isRuled }: Part, { west, east, south, north }: Board): THREE.BufferGeometry | null {
  const points: number[] = [];
  const run = (first: number, least: number, most: number, at: (n: number) => number, ruled: (n: number) => boolean, add: (from: number, z0: number, to: number, z1: number) => void): void => {
    let [begun, z0, end, z1] = [0, 0, -Infinity, 0];
    for (let n = 0; n < cells; n++) {
      const [from, to] = [(first + n) * CELL, (first + n + 1) * CELL];
      if (to <= least || from >= most || !ruled(n)) continue;
      const [low, high] = [at(n), at(n + 1)];
      // the table may end anywhere in a square
      const [f, t] = [Math.max(from, least), Math.min(to, most)];
      const rise = (high - low) / CELL;
      const [zf, zt] = [low + (f - from) * rise, low + (t - from) * rise];
      if (f === end && Math.abs((z1 - z0) / (end - begun) - rise) < 1e-4) {
        [end, z1] = [t, zt];
        continue;
      }
      if (end > begun) add(begun, z0, end, z1);
      [begun, z0, end, z1] = [f, zf, t, zt];
    }
    if (end > begun) add(begun, z0, end, z1);
  };
  const firstOf = (corner: number): number => Math.ceil(corner / EVERY) * EVERY - corner;
  for (let i = firstOf(a); i < cells; i += EVERY) {
    const x = (a + i) * CELL;
    if (x >= west && x <= east) run(b, south, north, (j) => height(i, j), (j) => isRuled(i, j), (from, z0, to, z1) => points.push(x, z0, -from, x, z1, -to));
  }
  for (let j = firstOf(b); j < cells; j += EVERY) {
    const y = (b + j) * CELL;
    if (y >= south && y <= north) run(a, west, east, (i) => height(i, j), (i) => isRuled(i, j), (from, z0, to, z1) => points.push(from, z0, -y, to, z1, -y));
  }
  return lines(points);
}
