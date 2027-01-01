import { Matrix4 } from 'three';
import { describe, expect, it } from 'vitest';
import { STEEPEST, gradeOf } from '../../core/gradient';
import { whyNot } from '../../core/laying';
import { pose, seenFrom } from '../../core/math';
import { nearestOnPath } from '../../core/path';
import { type Pier, piersUnder } from '../../core/piers';
import { GRADE, LEVEL, PIECES, canSlope, sloped } from '../../core/pieces';
import { pierLook } from './pierModel';
import { trackModel } from './trackModel';

interface Corner {
  x: number;
  y: number;
  high: number;
}

/** The corners of what a piece is made of: where they are in the piece's own frame, and how high. */
function corners(id: string): Corner[] {
  const { position } = trackModel(id).model.geometry.attributes;
  return Array.from({ length: position.count }, (_, i) => ({ x: position.getX(i), y: -position.getZ(i), high: position.getY(i) }));
}

/** What is left of a flat face on that side of a line where `inside` is more than nothing. */
const cut = (face: Corner[], inside: (at: Corner) => number): Corner[] =>
  face.flatMap((a, i) => {
    const b = face[(i + 1) % face.length];
    const [from, to] = [inside(a), inside(b)];
    const part = from / (from - to);
    const between = { x: a.x + (b.x - a.x) * part, y: a.y + (b.y - a.y) * part, high: a.high + (b.high - a.high) * part };
    return [...(from >= 0 ? [a] : []), ...(from * to < 0 ? [between] : [])];
  });

/** How far down a piece reaches right above a pier, whose top goes so far from its middle along the track and across it. */
function lowestOver(id: string, pier: Pier, long: number, wide: number): number {
  const at = corners(id).map(({ x, y, high }) => ({ ...seenFrom(pier, x, y), high }));
  const order = trackModel(id).model.geometry.index!;
  let lowest = Infinity;
  for (let i = 0; i < order.count; i += 3) {
    let face = [0, 1, 2].map((k) => at[order.getX(i + k)]);
    if (face.every(({ high }) => high >= lowest)) continue;
    for (const inside of [(p: Corner) => long - p.x, (p: Corner) => long + p.x, (p: Corner) => wide - p.y, (p: Corner) => wide + p.y]) face = cut(face, inside);
    lowest = Math.min(lowest, ...face.map(({ high }) => high));
  }
  return lowest;
}

/** The usual slope, and the steepest that there can be. */
const SLOPES = [GRADE, gradeOf(STEEPEST)];

describe('track on a slope', () => {
  it('has every part of it as high above the line as on the level', () => {
    for (const flat of PIECES.filter(canSlope)) {
      const level = corners(flat.id);
      for (const grade of SLOPES) {
        for (const [slope, from] of [[1, 0], [-1, LEVEL]]) {
          const { id, paths: [path] } = sloped(flat, 0, slope, from, grade);
          const off = corners(id).map(({ x, y, high }, i) => Math.abs(high - level[i].high - path.grade * nearestOnPath(path, x, y).s));
          expect(off.reduce((a, b) => Math.max(a, b)), id).toBeLessThan(0.3);
        }
      }
    }
  });
});

describe('a pier', () => {
  it('reaches just as far up as what lies on it reaches down', () => {
    const board = { west: -1000, east: 1000, south: -1000, north: 1000 };
    for (const flat of PIECES) {
      const piece = { id: 'raised', def: flat.id, pose: pose(0, 0, 0, LEVEL) };
      if (whyNot(piece, { board, pieces: [], scenery: [] }) === 'raised') continue;
      for (const { id } of canSlope(flat) ? [flat, ...SLOPES.map((grade) => sloped(flat, 0, -1, LEVEL, grade))] : [flat]) {
        for (const pier of piersUnder([{ ...piece, def: id }])) {
          const { model: { geometry }, fit = new Matrix4() } = pierLook(pier);
          geometry.computeBoundingBox();
          const { x: long, y: top, z: wide } = geometry.boundingBox!.max.clone().applyMatrix4(fit);
          expect(Math.abs(LEVEL + lowestOver(id, pier, long, wide) - top), `${id} on its pier`).toBeLessThan(0.6);
        }
      }
    }
  });
});
