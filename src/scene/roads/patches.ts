import * as THREE from 'three';
import { NEAR, cutsOf, partsIn, widest } from '../../core/roads/field';
import type { Strand } from '../../core/roads/strands';
import { CLIMB, type RailLine, climbTo, linesIn } from '../../core/roads/track';
import { CELL, SPAN, columnOf, keyOf, rowOf } from '../../core/terrain/field';
import type { Ground } from '../../core/terrain/ground';
import { solidMesh } from '../drawing/build';
import { INK, type Paint } from '../drawing/ink';
import { mesher } from '../terrain/mesher';
import { ASIDE, type Corner, type Paver, UP, type Ways, pave } from './paving';

/** The drawn roads of a table, in patches of which only those are made again where anything about them has changed. */

/** So many tiles of the ground along the side of a patch, and so many squares. */
const TILES = 3;
const CELLS = TILES * SPAN;
const SIZE = CELLS * CELL;

/** Corners that lie closer together than this are one. */
const FINEST = 1 / 16;

/** Lays it out for the shader, with corners that are shared by all that have the same colour there. */
class Sheet implements Paver {
  private readonly known = new Map<number, number>();
  private readonly coats = new Map<Paint, number>();
  private coat: Paint | null = null;

  constructor(
    private readonly x0: number,
    private readonly y0: number,
    private readonly ground: Ground,
    private readonly lines: readonly RailLine[],
  ) {}

  top(coat: Paint, corners: readonly Corner[], level: boolean): void {
    const numbers = corners.map((corner) => this.corner(coat, corner, level));
    for (let i = 2; i < numbers.length; i++) {
      const [a, b, c] = [numbers[0], numbers[i - 1], numbers[i]];
      if (a !== b && b !== c && c !== a) mesher.triangle(a, b, c);
    }
  }

  side(coat: Paint, from: Corner, to: Corner, down: readonly [number, number]): void {
    this.take(coat);
    const [nx, ny] = [to.y - from.y, from.x - to.x];
    const at = ({ x, y }: Corner, z: number): number => mesher.corner(x, y, z, nx, ny, 0);
    mesher.quad(at(from, down[0]), at(to, down[1]), at(to, to.z), at(from, from.z));
  }

  private take(coat: Paint): void {
    if (coat !== this.coat) mesher.paint((this.coat = coat));
  }

  /** How high the surface is somewhere, but for what is the same everywhere. */
  private high(x: number, y: number, climbs: boolean): number {
    return this.ground.at(x, y) + (climbs ? climbTo(this.lines, x, y) * UP : 0);
  }

  private corner(coat: Paint, { x, y, z, climbs }: Corner, level: boolean): number {
    let number = this.coats.get(coat);
    if (number === undefined) this.coats.set(coat, (number = this.coats.size));
    const key = ((Math.round((x - this.x0) / FINEST) + 64) * 16384 + Math.round((y - this.y0) / FINEST) + 64) * 64 + number;
    let corner = this.known.get(key);
    if (corner === undefined) {
      this.take(coat);
      const isFlat = level || (this.ground.isLevel && !climbs);
      const falls = (dx: number, dy: number): number => (isFlat ? 0 : (this.high(x - dx, y - dy, climbs) - this.high(x + dx, y + dy, climbs)) / (2 * ASIDE));
      corner = mesher.corner(x, y, z, falls(ASIDE, 0), falls(0, ASIDE), 1);
      this.known.set(key, corner);
    }
    return corner;
  }
}

/** Pave the squares of one patch. */
function layPatch(ways: Ways, ground: Ground, column: number, row: number): void {
  const [x0, y0] = [column * SIZE, row * SIZE];
  const lines = linesIn(ways.lines, x0, y0, x0 + SIZE, y0 + SIZE, CLIMB);
  pave(ways, (x, y) => ground.at(x, y), column * CELLS, row * CELLS, CELLS, new Sheet(x0, y0, ground, lines));
}

/** The patches that roads lie in. */
function patchesOf(strands: readonly Strand[]): Set<number> {
  const found = new Set<number>();
  for (const strand of strands) {
    if (strand.laid) continue;
    const { course: { x, y, count } } = strand;
    const far = widest(strand) + 5;
    for (let i = 0; i + 1 < count; i++) {
      const [west, east] = [Math.min(x[i], x[i + 1]) - far, Math.max(x[i], x[i + 1]) + far].map((mm) => Math.floor(mm / SIZE));
      const [south, north] = [Math.min(y[i], y[i + 1]) - far, Math.max(y[i], y[i + 1]) + far].map((mm) => Math.floor(mm / SIZE));
      for (let row = south; row <= north; row++) for (let column = west; column <= east; column++) found.add(keyOf(column, row));
    }
  }
  return found;
}

/** All that a patch is made of, one thing after another: it is the same as long as these are. */
function madeOf(ways: Ways, ground: Ground, column: number, row: number): unknown[] {
  const [x0, y0] = [column * SIZE, row * SIZE];
  const from: unknown[] = [];
  for (const { strand: { course: { x, y, count }, half, surface, ends, tips, mains, laid }, from: first, to: last } of partsIn(ways.strands, x0, y0, x0 + SIZE, y0 + SIZE, NEAR)) {
    from.push(half, surface, !!laid);
    if (!first) from.push(ends[0], tips[0], mains[0]?.side);
    if (last === count - 1) from.push(ends[1], tips[1], mains[1]?.side);
    for (let i = first; i <= last; i++) from.push(x[i], y[i]);
  }
  for (const { x, y, c, s, half } of ways.cuts) if (x > x0 - NEAR && x < x0 + SIZE + NEAR && y > y0 - NEAR && y < y0 + SIZE + NEAR) from.push(x, y, c, s, half);
  for (const line of linesIn(ways.lines, x0, y0, x0 + SIZE, y0 + SIZE, CLIMB)) from.push('line', ...line.map(({ piece }) => piece));
  if (!ground.isLevel) for (let j = -1; j <= TILES; j++) for (let i = -1; i <= TILES; i++) from.push(ground.tile(keyOf(column * TILES + i, row * TILES + j)));
  return from;
}

const isMadeOf = (before: readonly unknown[], now: readonly unknown[]): boolean => before.length === now.length && before.every((one, i) => one === now[i]);

interface Patch {
  mesh: THREE.Mesh | null;
  from: readonly unknown[];
}

export class Patches {
  readonly group = new THREE.Group();
  private readonly patches = new Map<number, Patch>();

  show(ways: Ways, ground: Ground): void {
    const wanted = patchesOf(ways.strands);
    for (const [key, patch] of this.patches) {
      if (wanted.has(key)) continue;
      this.drop(patch);
      this.patches.delete(key);
    }
    for (const key of wanted) {
      const [column, row] = [columnOf(key), rowOf(key)];
      const from = madeOf(ways, ground, column, row);
      const known = this.patches.get(key);
      if (known && isMadeOf(known.from, from)) continue;
      if (known) this.drop(known);
      layPatch(ways, ground, column, row);
      const solid = mesher.solid();
      const mesh = solid && Object.assign(solidMesh(solid, INK), { castShadow: false });
      if (mesh) this.group.add(mesh);
      this.patches.set(key, { mesh, from });
    }
  }

  private drop({ mesh }: Patch): void {
    if (!mesh) return;
    mesh.geometry.dispose();
    this.group.remove(mesh);
  }

  dispose(): void {
    for (const patch of this.patches.values()) this.drop(patch);
    this.patches.clear();
  }
}

export const waysOf = (strands: readonly Strand[], lines: Ways['lines']): Ways => ({ strands, cuts: cutsOf(strands), lines });
