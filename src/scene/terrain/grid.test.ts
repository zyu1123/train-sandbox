import type * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { tableOf } from '../../core/board';
import { keyOf } from '../../core/terrain/field';
import { gridLines } from '../ground';
import { gridBeside, gridOver } from './grid';

const BOARD = tableOf(2400, 1200);

/** The lines of a grid, each as where it begins and ends on the layout and how high. */
function linesOf(g: THREE.BufferGeometry | null): number[][] {
  const { array } = g!.attributes.position;
  return Array.from({ length: array.length / 6 }, (_, i) => Array.from(array.slice(6 * i, 6 * i + 6)));
}
const long = (g: THREE.BufferGeometry | null): number => (g ? linesOf(g).reduce((sum, [x0, y0, z0, x1, y1, z1]) => sum + Math.hypot(x1 - x0, y1 - y0, z1 - z0), 0) : 0);

describe('the grid', () => {
  it('is what it always was on a table that is level', () => {
    expect(long(gridBeside(BOARD, new Set()))).toBeCloseTo(long(gridLines(BOARD)), 3);
  });

  it('leaves out what is drawn tile by tile, and that is all there', () => {
    const part = { a: 0, b: 0, cells: 48, height: () => 0, isRuled: () => true };
    const drawn = new Set([0, 1, 2].flatMap((column) => [0, 1, 2].map((row) => keyOf(column, row))));
    expect(long(gridBeside(BOARD, drawn)) + long(gridOver(part, BOARD))).toBeCloseTo(long(gridLines(BOARD)), 3);
  });

  it('lies on the ground, in pieces that are as long as it is as steep', () => {
    // it rises to the east from the middle on
    const slope = gridOver({ a: 0, b: 0, cells: 48, height: (i) => Math.max(i - 24, 0) * 5, isRuled: () => true }, BOARD);
    const across = linesOf(slope).filter(([, , z0, , , z1]) => z0 === z1);
    expect(across.filter(([, , z0]) => z0 === 0).map(([x0, y0, , x1, y1]) => [x0, y0, x1, y1])).toEqual([[0, 0, 240, 0], [240, 0, 480, 120]]);
  });
});
