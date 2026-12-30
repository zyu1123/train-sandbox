import * as THREE from 'three';
import type { PieceDef, Shed } from '../../core/pieces';
import { type Assembly, rod, box as solid } from '../drawing/build';
import { type Paint, paint } from '../drawing/ink';
import { CONCRETE, DECK, GROOVE, PALE } from './coats';

/**
 * An engine shed beside a turntable, after the one at Umekoji: a frame of
 * concrete with a post between any two stalls, glass over the doors, which are
 * always open, a storey more behind that, and a tall duct for the smoke of
 * every engine.
 */

const [FLOOR, LINTEL, GLASS, PARAPET, TOP] = [4, 47, 50.4, 57, 61.6];
/** The upper storey: how high it is, and which part of the depth of the shed it takes. */
const [UPPER, UNDER_ROOF] = [73, { from: 0.3, to: 0.74 }];
/** Two sheds side by side have a gap between them that one does not see. */
const APART = 0.3;
/** The bars of a window are so much shorter than its glass, whose edges would flicker otherwise. */
const SHORT = 0.3;

const YARD = paint('#c6b9a0', 'ground');
const ROOF = paint('#aaa598');
const GLAZING = paint('#6d7c80', 'bare');

type Corner = readonly [far: number, angle: number, aside?: number];

/** A bar of something across a wall, seen from in front: from its middle to the right, and from the ground up. */
type Bar = readonly [right: number, up: number, wide: number, high: number];
/** The numbers over the stalls, in strokes. */
const DIGITS: readonly (readonly Bar[])[] = [
  [[0.2, 0, 0.55, 3], [-0.3, 1.1, 0.55, 0.5]],
  [[0, 1.25, 1.9, 0.5], [0.7, 0.65, 0.5, 1], [0, 0, 1.9, 0.5], [-0.7, -0.65, 0.5, 1], [0, -1.25, 1.9, 0.5]],
  [[0, 1.25, 1.9, 0.5], [0.1, 0, 1.4, 0.5], [0, -1.25, 1.9, 0.5], [0.75, 0, 0.5, 3]],
];

/** Puts a shed over the ends of its tracks, and returns what there is of it on the outside. */
export function shed(kit: Assembly, { system }: PieceDef, { from, doors, back, step, stalls }: Shed): THREE.BufferGeometry[] {
  const outside: THREE.BufferGeometry[] = [];
  /** Things made as if the middle of the turntable were at the origin and x led away from it at such an angle. */
  const put = (coat: Paint, angle: number, ...solids: THREE.BufferGeometry[]): void => void kit.add(coat, ...solids.map((g) => g.rotateY(angle).translate(-from, 0, 0)));
  const wall = (angle: number, ...solids: THREE.BufferGeometry[]): void => {
    put(CONCRETE, angle, ...solids);
    outside.push(...solids);
  };
  /** A block over a patch of the ground that has these corners, counted anticlockwise. */
  const block = (coat: Paint, corners: readonly Corner[], bottom: number, top: number): THREE.BufferGeometry => {
    const shape = new THREE.Shape(corners.map(([far, angle, aside = 0]) => new THREE.Vector2(far * Math.cos(angle) - aside * Math.sin(angle), far * Math.sin(angle) + aside * Math.cos(angle))));
    const g = new THREE.ExtrudeGeometry(shape, { depth: top - bottom, bevelEnabled: false }).rotateX(-Math.PI / 2).translate(0, bottom, 0);
    put(coat, 0, g);
    return g;
  };

  const half = step / 2;
  const deep = back / Math.cos(half);
  /** The lines between the stalls, and those of the two ends of the shed. */
  const lines = Array.from({ length: stalls + 1 }, (_, i) => (i - stalls / 2) * step);
  const bays = lines.slice(1).map((line) => line - half);
  /** The end that a line is at: -1 and 1, and 0 for all that are between two stalls. */
  const endOf = (i: number): number => (i ? (i === stalls ? 1 : 0) : -1);
  /** The whole shed or a part of its depth, so far inside of its ends. */
  const patch = (near: number, far: number, inside: number): Corner[] => {
    const row = (at: number): Corner[] => lines.map((line, i) => [at, line, -endOf(i) * inside]);
    return [...row(far), ...row(near).reverse()];
  };

  // the ground before it, and its floor, which is as high as the sleepers
  const rim = Array.from({ length: 2 * stalls + 1 }, (_, i): Corner => [from + 0.2, lines[stalls] - i * half]);
  block(YARD, [...lines.map((line): Corner => [doors, line]), ...rim], 0, 0.45);
  block(system === 'k' ? PALE : CONCRETE, patch(doors - 2, deep - 0.4, APART + 0.3), 0.2, FLOOR);

  lines.forEach((line, i) => {
    const end = endOf(i);
    const aside = end * (1.8 + APART); // in the frame of the line z runs to the right, and its right is where the other stalls are if it is the last
    wall(line, solid(3.6, TOP + 0.4, 3.6, doors + 0.4, (TOP + 0.4) / 2, aside));
    if (!end) {
      put(CONCRETE, line, ...[0.36, 0.7].map((part) => solid(2.8, PARAPET - FLOOR, 2.8, doors + (deep - doors) * part, (PARAPET + FLOOR) / 2, 0)));
      return;
    }
    const z = end * (1 + APART);
    const long = deep - doors - 3;
    wall(line, solid(long, TOP - 1, 2, doors + 2 + long / 2, (TOP - 1) / 2, z));
    windows(long, 26).forEach((x) => glaze(line, 15, 42, doors + 2 + x, end * APART, 15, -end));
  });

  /** So many windows as go into such a length, evenly spread. */
  function windows(length: number, every: number): number[] {
    const count = Math.max(1, Math.floor(length / every));
    return Array.from({ length: count }, (_, i) => ((i + 0.5) * length) / count);
  }
  /** A window with bars of iron in a wall that runs along x at `z`, on the side of it that faces `out`. */
  function glaze(angle: number, low: number, high: number, x: number, z: number, wide: number, out: number): void {
    const [y, tall] = [(low + high) / 2, high - low];
    put(GLAZING, angle, solid(wide, tall, 0.5, x, y, z));
    put(PALE, angle, solid(wide + 2, 1, 1.4, x, low - 0.5, z + out * 0.3), ...[-1 / 6, 1 / 6].map((part) => solid(0.5, tall - SHORT, 0.5, x + part * wide, y, z + out * 0.15)), ...[0.25, 0.5, 0.75].map((part) => solid(wide - SHORT, 0.5, 0.5, x, low + part * tall, z + out * 0.15)));
  }

  bays.forEach((bay, i) => {
    // its front, from one post to the next
    const [front, wide] = [doors * Math.cos(half), 2 * doors * Math.sin(half)];
    wall(bay, solid(2.4, GLASS - LINTEL, wide - 1, front + 0.6, (GLASS + LINTEL) / 2, 0), solid(2.8, TOP - PARAPET, wide - 1, front + 0.4, (TOP + PARAPET) / 2, 0));
    put(GLAZING, bay, solid(0.6, PARAPET - GLASS, wide - 2, front + 1, (PARAPET + GLASS) / 2, 0));
    put(PALE, bay, ...[-0.5, -1 / 6, 1 / 6, 0.5].map((part) => solid(1.1, PARAPET - GLASS, 1.2, front + 0.8, (PARAPET + GLASS) / 2, part * (wide - 5))), solid(0.9, 0.5, wide - 4, front + 0.8, GLASS + 3.4, 0));
    put(GROOVE, bay, solid(0.4, 4.4, 4.4, front - 0.7, (GLASS + LINTEL) / 2, 0));
    put(PALE, bay, ...DIGITS[(stalls - 1 - i) % DIGITS.length].map(([right, up, w, h]) => solid(0.3, h, w, front - 0.95, (GLASS + LINTEL) / 2 + up, right)));

    // its back
    const across = 2 * back * Math.tan(half);
    wall(bay, solid(2, TOP - 1, across, back - 1, (TOP - 1) / 2, 0));
    const panes = windows(across - 6, 24).map((x) => x - (across - 6) / 2);
    put(GLAZING, bay, ...panes.map((z) => solid(0.5, 27, 13, back, 28.5, z)));
    put(PALE, bay, ...panes.flatMap((z) => [solid(1.4, 1, 15, back + 0.3, 14.5, z), ...[-1 / 6, 1 / 6].map((part) => solid(0.5, 27 - SHORT, 0.5, back + 0.15, 28.5, z + part * 13)), ...[0.25, 0.5, 0.75].map((part) => solid(0.5, 0.5, 13 - SHORT, back + 0.15, 15 + part * 27, z))]));

    // the upper storey looks out over the roof in front of it
    const near = doors + (deep - doors) * UNDER_ROOF.from;
    const [face, broad] = [near * Math.cos(half), 2 * near * Math.sin(half)];
    const above = windows(broad - 8, 15).map((x) => x - (broad - 8) / 2);
    put(GLAZING, bay, ...above.map((z) => solid(0.5, 6.6, 9.6, face, 66.4, z)));
    put(PALE, bay, ...above.flatMap((z) => [solid(1.2, 0.8, 11, face - 0.3, 62.7, z), solid(0.5, 6.6 - SHORT, 0.5, face - 0.15, 66.4, z), solid(0.5, 0.5, 9.6 - SHORT, face - 0.15, 67.4, z)]));

    // where the smoke goes, with a hood that keeps the rain out
    const duct = doors + (deep - doors) * 0.15;
    put(DECK, bay, rod(3.2, 2.4, 'y', duct, 60.2, 0, 14), rod(2, 24, 'y', duct, 71, 0, 14), rod(1.2, 2.6, 'y', duct, 83.8, 0, 8), rod(3.4, 2.2, 'y', duct, 85.6, 0, 14, 0.5));
  });

  const roof = block(ROOF, patch(doors + 1.6, deep - 1.4, APART + 1.4), PARAPET, PARAPET + 2.2);
  const [near, far] = [UNDER_ROOF.from, UNDER_ROOF.to].map((part) => doors + (deep - doors) * part);
  const upper = block(CONCRETE, patch(near, far, APART + 5), PARAPET + 1, UPPER);
  const cover = block(ROOF, patch(near - 1.6, far + 1.6, APART + 3.6), UPPER, UPPER + 1.6);
  return [...outside, roof, upper, cover];
}
