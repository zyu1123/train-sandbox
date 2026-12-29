import * as THREE from 'three';
import type { Board } from '../../core/board';
import { SPAN, columnOf, keyOf, rowOf } from '../../core/terrain/field';
import type { Cut, Ground } from '../../core/terrain/ground';
import { CELLS, Patch, TILES } from './patch';

/**
 * The ground where it is not level, in patches of which only those are made
 * again that have changed. All the rest of the table is a few large
 * rectangles: see tabletop.ts.
 */

/** The tiles where the ground has to be drawn as it is: those that are not level, and those whose far sides rise or fall to one that is not. */
export function drawnTiles(ground: Ground): Set<number> {
  const drawn = new Set<number>();
  for (const key of ground.uneven()) {
    const [column, row] = [columnOf(key), rowOf(key)];
    const [west, south, corner] = bordersOf(ground.tile(key)!);
    drawn.add(key);
    if (west) drawn.add(keyOf(column - 1, row));
    if (south) drawn.add(keyOf(column, row - 1));
    if (corner) drawn.add(keyOf(column - 1, row - 1));
  }
  return drawn;
}

const borders = new WeakMap<Float32Array, readonly [west: boolean, south: boolean, corner: boolean]>();

/** Is a tile uneven along its western side, along its southern one, and where they meet? */
function bordersOf(heights: Float32Array): readonly [boolean, boolean, boolean] {
  let known = borders.get(heights);
  if (!known) {
    let [west, south] = [false, false];
    for (let i = 0; i < SPAN; i++) {
      west ||= heights[i * SPAN] !== 0;
      south ||= heights[i] !== 0;
    }
    borders.set(heights, (known = [west, south, heights[0] !== 0]));
  }
  return known;
}

/** All the patches of a table. */
export class Patches {
  readonly group = new THREE.Group();
  private readonly patches = new Map<number, Patch>();
  private board: Board | null = null;

  /** Show the ground where it is `drawn`, and the grid on it if it is `ruled`. */
  show(ground: Ground, board: Board, drawn: ReadonlySet<number>, ruled: boolean): void {
    if (this.board !== board) this.dispose();
    this.board = board;
    const wanted = new Set<number>();
    for (const key of drawn) wanted.add(keyOf(Math.floor(columnOf(key) / TILES), Math.floor(rowOf(key) / TILES)));
    const cuts = new Map<number, Cut[]>();
    for (const cut of ground.cutSquares()) {
      // the corners of one that lies on the border of a patch belong to the next one as well
      const keys = new Set([[0, 0], [1, 0], [0, 1], [1, 1]].map(([i, j]) => keyOf(Math.floor((cut.a + i) / CELLS), Math.floor((cut.b + j) / CELLS))));
      for (const key of keys) cuts.set(key, [...(cuts.get(key) ?? []), cut]);
    }
    for (const [key, patch] of this.patches) {
      if (wanted.has(key)) continue;
      patch.dispose();
      this.group.remove(patch.group);
      this.patches.delete(key);
    }
    for (const key of wanted) {
      let patch = this.patches.get(key);
      if (!patch) {
        this.patches.set(key, (patch = new Patch(columnOf(key), rowOf(key))));
        this.group.add(patch.group);
      }
      const inIt = cuts.get(key) ?? [];
      if (patch.differs(ground, drawn, inIt)) patch.make(ground, board, drawn, inIt);
      patch.rule(board, ruled);
    }
  }

  dispose(): void {
    for (const patch of this.patches.values()) patch.dispose();
    this.patches.clear();
    this.group.clear();
  }
}
