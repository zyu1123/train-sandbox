import * as THREE from 'three';
import { type Assembly, bar, box, rod } from '../../drawing/build';
import { type Paint, paint } from '../../drawing/ink';
import { type Car, M, type Way, downOf, loft, slab } from '../kit';
import { RAISED } from '../kit/gear';
import { type Spot, tube } from './shaoshan';

/** What the modern electric engines share: bodies of flat sheets with cut-off corners, and the gear on their roofs. */

type Row = [number, number, number][];
export type Place = (d: number, y: number, a: number) => [number, number, number];

/**
 * A front that is flat across, with its corners cut off aslant: at a height, how far
 * back the face lies, half its width there, and how far back the side begins; then
 * how far out that is, where the side has not yet reached its full width.
 */
export type Edge = readonly [y: number, face: number, half: number, side: number, wide?: number];

/** Lay a drawing on a surface: `on` tells where on the sheet, from 0 to 1, each point of it comes to lie. */
export function papered(surface: THREE.BufferGeometry, on: (x: number, y: number, z: number) => [number, number]): THREE.BufferGeometry {
  const at = surface.attributes.position;
  const uv = new Float32Array(at.count * 2);
  for (let i = 0; i < at.count; i++) uv.set(on(at.getX(i), at.getY(i), at.getZ(i)), i * 2);
  return surface.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
}

/** Where on the drawing of a side the points of a wall, and of the corners next to it, lie. */
export const onSide = (length: number, low: number, high: number, side: 1 | -1) => (x: number, y: number): [number, number] =>
  [0.5 + (side * x) / length, (y - low) / (high - low)];

/** Where on the drawing of a front the points of the face lie: at the front end, or at the rear one. */
export const onFace = (half: number, low: number, high: number, end: 1 | -1) => (_x: number, y: number, z: number): [number, number] =>
  [0.5 - (end * z) / (2 * half), (y - low) / (high - low)];

/** A flat wall of any outline of (x, y) points, standing lengthwise `half` to one side and facing outwards. */
export function wallOf(outline: readonly (readonly [number, number])[], half: number, side: 1 | -1): THREE.BufferGeometry {
  const flat = new THREE.ShapeGeometry(new THREE.Shape(outline.map(([x, y]) => new THREE.Vector2(side * x, y))));
  return (side > 0 ? flat : flat.rotateY(Math.PI)).translate(0, 0, side * half);
}

/** The flat middle of a front, and the two corners beside it, for an end that faces forwards. */
export function faceOf(edges: readonly Edge[], length: number): THREE.BufferGeometry {
  return loft([...edges].reverse().map(([y, back, half]): Row => [[length / 2 - back, y, half], [length / 2 - back, y, -half]]));
}
export function cornerOf(edges: readonly Edge[], length: number, wide: number, side: 1 | -1): THREE.BufferGeometry {
  return loft([...edges].reverse().map(([y, face, half, back, out = wide]): Row => {
    const row: Row = [[length / 2 - back, y, side * out], [length / 2 - face, y, side * half]];
    return side > 0 ? row : row.reverse();
  }), 1.5);
}

const TURN = new THREE.Matrix4().makeRotationY(Math.PI);

/** The same thing at the other end, turned round to face backwards. */
export const atEnd = (end: 1 | -1, solid: THREE.BufferGeometry): THREE.BufferGeometry => (end > 0 ? solid : solid.applyMatrix4(TURN));

/** An outline of (z, y) points stretched along x, closed at both ends. */
export function stretched(outline: readonly (readonly [number, number])[], x0: number, x1: number): THREE.BufferGeometry {
  const shape = new THREE.Shape(outline.map(([z, y]) => new THREE.Vector2(-z, y)));
  return new THREE.ExtrudeGeometry(shape, { depth: Math.abs(x1 - x0), bevelEnabled: false }).rotateY(Math.PI / 2).translate(Math.min(x0, x1), 0, 0);
}

/** An insulator with its sheds, standing up from y0 to y1. */
export function ribbed(x: number, y0: number, y1: number, z: number, r: number, ribs: number): THREE.BufferGeometry[] {
  const step = (y1 - y0) / ribs;
  return [
    rod(r * 0.5, y1 - y0, 'y', x, (y0 + y1) / 2, z, 8),
    ...Array.from({ length: ribs }, (_, i) => rod(r, step * 0.42, 'y', x, y0 + (i + 0.5) * step, z, 12, r * 0.72)),
  ];
}

/** A tube bent through a row of points. */
export const pipe = (points: readonly (readonly [number, number, number])[], thick: number): THREE.BufferGeometry[] =>
  points.slice(1).map((to, i) => bar(points[i], to, thick));

/** The same of round tubes, for those thick enough to be more than a line. */
export const tubes = (points: readonly Spot[], r: number): THREE.BufferGeometry[] => points.slice(1).map((to, i) => tube(points[i], to, r));

/** A flat ring standing lengthwise, such as the brake disc on the face of a wheel. */
export function ring(inner: number, outer: number, thick: number, x: number, y: number, z: number): THREE.BufferGeometry {
  const shape = new THREE.Shape().absarc(0, 0, outer, 0, 2 * Math.PI, false);
  shape.holes.push(new THREE.Path().absarc(0, 0, inner, 0, 2 * Math.PI, true));
  return new THREE.ExtrudeGeometry(shape, { depth: thick, bevelEnabled: false, curveSegments: 16 }).translate(x, y, z - thick / 2);
}

/** An outline of (x, y) points moved to x, and turned end for end if `way` is -1. */
export const placed = (line: readonly (readonly [number, number])[], x: number, way = 1): [number, number][] => line.map(([dx, y]) => [x + way * dx, y]);

const ARM = paint('#4a4f57', 'bare');
const SHOE = paint('#6d6a63', 'bare');

/** A single-arm pantograph: where its shaft, its knee and its head are, as (d, y), and half the width of the head. */
export interface Arm {
  shaft: readonly [number, number];
  knee: readonly [number, number];
  head: readonly [number, number];
  half: number;
}

/** Put one on an engine, with `at` telling where a point d back from the end of the engine is. Its lower arm leans by two degrees when it is down. The frame that it stands on is not part of it. */
export function singleArm(kit: Car, way: Way, at: Place, { shaft: [s, sy], knee: [k, ky], head: [h, hy], half }: Arm, low: number, metal: Paint = ARM): void {
  const away = Math.sign(k - s);
  const on = (d: number, y: number): [number, number] => [at(d, y, 0)[0], y];
  const own = { shaft: on(s, sy), knee: on(k, ky), tip: on(h, hy - 0.5) };
  // the rod that lifts the upper arm runs below the lower one
  const rig = { foot: at(s + away * 3.4, sy - 0.75, 0.5), holds: at(k + away * 0.5, ky - 1.1, 0.5), thick: 0.2 };
  kit.arm(way, { ...own, down: downOf(own, 2, low - 0.5), rod: rig }, metal, {
    lower: (one) => void one.add(metal, rod(0.62, 3.6, 'z', ...at(s, sy, 0), 12), bar(at(s, sy, 0), at(k, ky, 0), 0.62), rod(0.3, 2.3, 'z', ...at(k, ky, 0), 10)),
    upper: (one) => {
      one.add(metal, bar(at(k, ky, 0.5), at(k + away * 0.5, ky - 1.1, 0.5), 0.24));
      for (const z of [-1, 1]) one.add(metal, bar(at(k, ky, z * 1.05), at(h, hy - 0.5, z * 2.2), 0.42));
    },
    head: (one) => {
      one.add(metal, rod(0.16, 4.6, 'z', ...at(h, hy - 0.5, 0), 8));
      for (const z of [-1, 1]) one.add(SHOE, box(3.2, 0.18, 0.18, ...at(h, hy - 0.35, z * 2.6)));
      for (const d of [h - 1.5, h + 1.5]) {
        one.add(SHOE, box(0.36, 0.26, half * 1.28, ...at(d, hy, 0)));
        // the horns turn down at the ends
        for (const z of [-1, 1]) one.add(SHOE, ...pipe([at(d, hy, z * half * 0.64), at(d, hy - 0.3, z * half * 0.8), at(d, hy - 0.95, z * half * 0.94), at(d, hy - 1.7, z * half)], 0.22));
      }
    },
  });
}

/** Draw one that stays up, whichever way the train goes. */
export function raisedArm(kit: Assembly, at: Place, { shaft: [s, sy], knee: [k, ky], head: [h, hy], half }: Arm, metal: Paint = ARM): void {
  kit.dear(RAISED, () => {
    const away = Math.sign(k - s);
    kit.add(
      metal,
      rod(0.62, 3.6, 'z', ...at(s, sy, 0), 12),
      bar(at(s, sy, 0), at(k, ky, 0), 0.62),
      rod(0.3, 2.3, 'z', ...at(k, ky, 0), 10),
      // the rod that lifts the upper arm runs below the lower one
      bar(at(s + away * 3.4, sy - 0.75, 0.5), at(k + away * 0.5, ky - 1.1, 0.5), 0.2),
      bar(at(k, ky, 0.5), at(k + away * 0.5, ky - 1.1, 0.5), 0.24),
      rod(0.16, 4.6, 'z', ...at(h, hy - 0.5, 0), 8),
    );
    for (const z of [-1, 1]) {
      kit.add(metal, bar(at(k, ky, z * 1.05), at(h, hy - 0.5, z * 2.2), 0.42));
      kit.add(SHOE, box(3.2, 0.18, 0.18, ...at(h, hy - 0.35, z * 2.6)));
    }
    for (const d of [h - 1.5, h + 1.5]) {
      kit.add(SHOE, box(0.36, 0.26, half * 1.28, ...at(d, hy, 0)));
      // the horns turn down at the ends
      for (const z of [-1, 1]) kit.add(SHOE, ...pipe([at(d, hy, z * half * 0.64), at(d, hy - 0.3, z * half * 0.8), at(d, hy - 0.95, z * half * 0.94), at(d, hy - 1.7, z * half)], 0.22));
    }
  });
}

const IRON = paint('#4b5057');

/** The head of an automatic coupler with its jaw open, seen from above: `tip` is as far as it reaches. */
export function knuckle(kit: Assembly, tip: number, end: 1 | -1, y: number): void {
  const jaw = [[2.6, 0.7], [2.2, 1.1], [1, 1.2], [0.15, 1.1], [0.35, 0.75], [1.05, 0.45], [1.05, -0.05], [0.5, -0.15], [0.05, -0.45], [0.1, -0.95], [0.9, -1.15], [2.1, -1.05], [2.6, -0.7]];
  kit.add(IRON, slab(jaw.map(([back, a]) => [tip - end * back, end * a] as const), y - 1, y + 1));
}

/** A hose that hangs from a cock and ends in a coupling, given where it starts and how far down and forwards it reaches. */
export function hose(kit: Assembly, at: Place, d: number, y: number, a: number, drop: number, cock: Paint): void {
  kit.add(cock, box(0.55, 0.7, 0.5, ...at(d - 0.2, y, a)), bar(at(d - 0.4, y + 0.45, a), at(d - 0.4, y + 0.1, a + Math.sign(a) * 1.1), 0.18));
  kit.add(M.black, ...pipe([at(d - 0.3, y - 0.2, a), at(d - 0.8, y - drop * 0.35, a), at(d - 0.75, y - drop * 0.75, a), at(d - 0.4, y - drop, a)], 0.24));
}
