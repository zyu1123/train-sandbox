import * as THREE from 'three';
import type { Board } from '../../core/board';
import { clamp } from '../../core/math';
import { CELL, SPAN, WATER, keyOf } from '../../core/terrain/field';
import type { Cut, Ground } from '../../core/terrain/ground';
import { seenFromGate } from '../../core/terrain/shape';
import { solidMesh } from '../drawing/build';
import { GROUND_INK } from '../drawing/ink';
import { MAT, PAINT } from '../drawing/look';
import { RIM } from '../ground';
import { divide } from './cutting';
import { OVER, gridOver } from './grid';
import { mesher } from './mesher';

/** A patch of ground, three tiles by three, and the water in it. It is made again whenever it has changed, and only then. */

export const TILES = 3;
/** So many squares of the grid along the side of a patch, so many corners, and so many with one more on either side. */
export const CELLS = TILES * SPAN;
const LINE = CELLS + 1;
const WIDE = LINE + 2;

/** Ground this far under water cannot be seen. */
const SUNK = 0.5;

/** The heights that a patch is made of, and one more on every side. */
const work = new Float32Array(WIDE * WIDE);
/** How high the corners across from each are for its own side of a portal, by its number: east, west, north, south. */
const across = new Map<number, number[]>();
/** The numbers that corners of the ground and of the water have got. */
const [onGround, onWater] = [new Int32Array(LINE * LINE), new Int32Array(LINE * LINE)];

/** Is what is being worked on just as high as that everywhere? */
function isAsHigh(heights: Float32Array): boolean {
  for (let i = 0; i < work.length; i++) if (work[i] !== heights[i]) return false;
  return true;
}

export class Patch {
  readonly group = new THREE.Group();
  private mesh: THREE.Mesh | null = null;
  private lines: THREE.LineSegments | null = null;
  /** The lines are of what it is made of now. */
  private isRuled = false;
  /** The squares that have no lines on them, because a portal stands there: by the number of their corner. */
  private bare: ReadonlySet<number> = new Set();
  /** What it has been made of: tiles first, and if any of them is another one, how high the ground is. */
  private tiles: (Float32Array | null)[] = [];
  private shown = '';
  private heights: Float32Array | null = null;
  /** Where the edges of its table were, as far as it has to do with them. */
  private edges: readonly number[] = [];
  private readonly a0: number;
  private readonly b0: number;

  constructor(private readonly column: number, private readonly row: number) {
    this.a0 = column * CELLS;
    this.b0 = row * CELLS;
  }

  /** Is it cut off in another way by the edges of this table? One edge is as good as another that is anywhere beyond it on the same side. */
  private isCutAnew({ west, east, south, north }: Board): boolean {
    const [x, y] = [this.a0 * CELL, this.b0 * CELL];
    const near = (edge: number, from: number): number => clamp(edge, from - CELL, from + (CELLS + 1) * CELL);
    const edges = [near(west, x), near(east, x), near(south, y), near(north, y)];
    const same = edges.every((edge, i) => edge === this.edges[i]);
    this.edges = edges;
    return !same;
  }

  /** Is it other than it was? `drawn` are the tiles that are not level, and `cuts` the squares in it that portals stand in. */
  differs(ground: Ground, board: Board, drawn: ReadonlySet<number>, cuts: readonly Cut[]): boolean {
    const anew = this.isCutAnew(board);
    const tiles: (Float32Array | null)[] = [];
    let shown = '';
    for (let row = -1; row <= TILES; row++) {
      for (let column = -1; column <= TILES; column++) {
        const key = keyOf(this.column * TILES + column, this.row * TILES + row);
        tiles.push(ground.tile(key));
        if (column >= 0 && column < TILES && row >= 0 && row < TILES) shown += drawn.has(key) ? '1' : '0';
      }
    }
    for (const { a, b, gate, front, back } of cuts) shown += ` ${a} ${b} ${gate.x} ${gate.y} ${gate.h} ${front} ${back}`;
    const same = this.heights && shown === this.shown && tiles.every((tile, i) => tile === this.tiles[i]);
    if (same) return anew;
    this.tiles = tiles;
    this.fill(ground);
    if (this.heights && shown === this.shown && isAsHigh(this.heights)) return anew;
    this.shown = shown;
    (this.heights ??= new Float32Array(WIDE * WIDE)).set(work);
    return true;
  }

  /** Take the heights out of the tiles. */
  private fill(ground: Ground): void {
    const [a1, b1] = [this.a0 - 1, this.b0 - 1];
    for (let row = b1 >> 4; row <= (b1 + WIDE - 1) >> 4; row++) {
      for (let column = a1 >> 4; column <= (a1 + WIDE - 1) >> 4; column++) {
        const tile = ground.tile(keyOf(column, row));
        const [at, bt] = [column * SPAN, row * SPAN];
        const [from, to] = [Math.max(a1, at), Math.min(a1 + WIDE, at + SPAN)];
        for (let b = Math.max(b1, bt); b < Math.min(b1 + WIDE, bt + SPAN); b++) {
          const line = (b - b1) * WIDE - a1;
          if (tile) for (let a = from; a < to; a++) work[line + a] = tile[(b - bt) * SPAN + a - at];
          else work.fill(0, line + from, line + to);
        }
      }
    }
  }

  /** Make it again, of the heights that it was last asked about. `beside` are the squares in it and along its borders that portals stand in. */
  make(ground: Ground, board: Board, drawn: ReadonlySet<number>, beside: readonly Cut[]): void {
    const heights = this.heights!;
    const { a0, b0 } = this;
    const cuts = beside.filter(({ a, b }) => a >= a0 && a < a0 + CELLS && b >= b0 && b < b0 + CELLS && drawn.has(keyOf(a >> 4, b >> 4)));
    const { west, east, south, north } = board;
    onGround.fill(-1);
    onWater.fill(-1);
    across.clear();
    mesher.paint(PAINT.turf);
    for (const cut of beside) this.look(cut);

    const within = (mm: number, least: number, most: number): number => Math.min(Math.max(mm, least), most);
    const numberOf = (i: number, j: number): number => {
      const at = j * LINE + i;
      if (onGround[at] >= 0) return onGround[at];
      const k = (j + 1) * WIDE + i + 1;
      const own = across.get(at);
      const [e, w, n, s] = own ?? [heights[k + 1], heights[k - 1], heights[k + WIDE], heights[k - WIDE]];
      const [x, y] = [(a0 + i) * CELL, (b0 + j) * CELL];
      const [px, py] = [within(x, west + RIM, east - RIM), within(y, south + RIM, north - RIM)];
      const z = px === x && py === y ? heights[k] : ground.at(px, py);
      return (onGround[at] = mesher.corner(px, py, z, (w - e) / (2 * CELL), (s - n) / (2 * CELL), 1));
    };
    const depthOf = (i: number, j: number): number => {
      const at = j * LINE + i;
      if (onWater[at] >= 0) return onWater[at];
      const [x, y] = [(a0 + i) * CELL, (b0 + j) * CELL];
      const [px, py] = [within(x, west, east), within(y, south, north)];
      const z = px === x && py === y ? heights[(j + 1) * WIDE + i + 1] : ground.at(px, py);
      return (onWater[at] = mesher.corner(px, py, WATER, 0, 0, 1, WATER - z));
    };

    const isCut = new Set(cuts.map(({ a, b }) => (b - b0) * LINE + a - a0));
    for (let j = 0; j < CELLS; j++) {
      const y = (b0 + j) * CELL;
      if (y + CELL <= south || y >= north) continue;
      for (let i = 0; i < CELLS; i++) {
        const x = (a0 + i) * CELL;
        if (x + CELL <= west || x >= east) continue;
        if (!drawn.has(keyOf((a0 + i) >> 4, (b0 + j) >> 4))) {
          i |= 15; // all of this tile is level
          continue;
        }
        const k = (j + 1) * WIDE + i + 1;
        const [sw, se, nw, ne] = [heights[k], heights[k + 1], heights[k + WIDE], heights[k + WIDE + 1]];
        if (Math.min(sw, se, nw, ne) < WATER) mesher.quad(depthOf(i, j), depthOf(i + 1, j), depthOf(i + 1, j + 1), depthOf(i, j + 1));
        const inside = x + CELL > west + RIM && x < east - RIM && y + CELL > south + RIM && y < north - RIM;
        if (!inside || Math.max(sw, se, nw, ne) < WATER - SUNK || isCut.has(j * LINE + i)) continue;
        // folded the same way as in heightIn
        if (Math.abs(sw - ne) <= Math.abs(se - nw)) mesher.quad(numberOf(i, j), numberOf(i + 1, j), numberOf(i + 1, j + 1), numberOf(i, j + 1));
        else mesher.quad(numberOf(i + 1, j), numberOf(i + 1, j + 1), numberOf(i, j + 1), numberOf(i, j));
      }
    }
    for (const cut of cuts) divide(cut, board);
    this.show(mesher.solid());
    this.bare = new Set(beside.map(({ a, b }) => (b - b0) * LINE + a - a0));
    this.rule(board, false);
  }

  /** Draw the grid on it, or have it without one. */
  rule(board: Board, on: boolean): void {
    if (on === this.isRuled) return;
    this.isRuled = on;
    this.lines?.geometry.dispose();
    const { heights, shown, bare } = this;
    const grid = on ? gridOver({
      a: this.a0,
      b: this.b0,
      cells: CELLS,
      height: (i, j) => heights![(j + 1) * WIDE + i + 1],
      isRuled: (i, j) => shown[(j >> 4) * TILES + (i >> 4)] === '1' && !bare.has(j * LINE + i) && !bare.has(j * LINE + i - 1) && !bare.has((j - 1) * LINE + i),
    }, board) : null;
    if (this.lines) this.group.remove(this.lines);
    this.lines = grid && new THREE.LineSegments(grid, MAT.grid);
    if (!this.lines) return;
    this.lines.position.y = OVER;
    this.group.add(this.lines);
  }

  /** Corners beside a portal lean as the ground does on their own side of it. */
  private look({ a, b, gate, front, back }: Cut): void {
    const [i, j] = [a - this.a0, b - this.b0];
    [[i, j], [i + 1, j], [i, j + 1], [i + 1, j + 1]].forEach(([ci, cj], corner) => {
      if (ci < 0 || cj < 0 || ci >= LINE || cj >= LINE) return;
      const own = seenFromGate(gate, (this.a0 + ci) * CELL, (this.b0 + cj) * CELL)[0] >= 0 ? front : back;
      const k = (cj + 1) * WIDE + ci + 1;
      const { heights } = this;
      const beside = across.get(cj * LINE + ci) ?? [heights![k + 1], heights![k - 1], heights![k + WIDE], heights![k - WIDE]];
      beside[corner & 1 ? 1 : 0] = own[corner ^ 1];
      beside[corner & 2 ? 3 : 2] = own[corner ^ 2];
      across.set(cj * LINE + ci, beside);
    });
  }

  private show(solid: THREE.BufferGeometry | null): void {
    this.mesh?.geometry.dispose();
    if (this.mesh && solid) {
      this.mesh.geometry = solid;
      return;
    }
    if (this.mesh) this.group.remove(this.mesh);
    this.mesh = solid && solidMesh(solid, GROUND_INK);
    if (!this.mesh) return;
    this.mesh.renderOrder = 1; // like the rest of the table
    this.group.add(this.mesh);
  }

  dispose(): void {
    this.mesh?.geometry.dispose();
    this.lines?.geometry.dispose();
  }
}
