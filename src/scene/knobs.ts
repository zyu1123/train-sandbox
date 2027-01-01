import * as THREE from 'three';
import type { Ground } from '../core/terrain/ground';
import { once } from './drawing/build';

/** Round knobs that lie on the table to take hold of something by. They are as large on the page wherever the camera is: these are pixels. */
export const KNOB = 15;
/** Near enough to take hold of one. */
export const GRASP = 23;

/** They lie so high above the table. */
export const LIFT = 1.5;

const flat = (g: THREE.BufferGeometry): THREE.BufferGeometry => g.rotateX(-Math.PI / 2);

export const disc = (radius = KNOB): THREE.BufferGeometry => once(`knob ${radius}`, () => flat(new THREE.CircleGeometry(radius, 40)));

/** How far from the middle of a knob its arrows have their tips and their necks, and half the width of a head and of a shaft. */
const [TIP, NECK, WIDE, THIN] = [10.5, 4.6, 5.2, 1.3];

/** Arrows from the middle of a knob to either side, lying along x. */
export const twoWays = (): THREE.BufferGeometry =>
  once('knob two ways', () => {
    const right: [number, number][] = [[NECK, -THIN], [NECK, -WIDE], [TIP, 0], [NECK, WIDE], [NECK, THIN]];
    const outline = [...right, ...right.map(([x, y]): [number, number] => [-x, -y])];
    return flat(new THREE.ShapeGeometry(new THREE.Shape(outline.map(([x, y]) => new THREE.Vector2(x, y)))));
  });

/** Arrows from either side to the middle of a knob, lying along x. */
export const inwards = (): THREE.BufferGeometry =>
  once('knob inwards', () => {
    const [tip, neck] = [1.3, 1.3 + TIP - NECK];
    const right: [number, number][] = [[tip, 0], [neck, -WIDE], [neck, -THIN], [TIP + 1, -THIN], [TIP + 1, THIN], [neck, THIN], [neck, WIDE]];
    const shapes = [1, -1].map((side) => new THREE.Shape(right.map(([x, y]) => new THREE.Vector2(side * x, side * y))));
    return flat(new THREE.ShapeGeometry(shapes));
  });

/** Arrows to all four sides, with smaller heads: there has to be room between them. */
export const allWays = (): THREE.BufferGeometry =>
  once('knob all ways', () => {
    const [neck, wide] = [NECK + 1.7, WIDE - 1.6];
    const right: [number, number][] = [[THIN, -THIN], [neck, -THIN], [neck, -wide], [TIP + 0.8, 0], [neck, wide], [neck, THIN]];
    const outline = [0, 1, 2, 3].flatMap((quarter) => right.map(([x, y]) => new THREE.Vector2(x, y).rotateAround(new THREE.Vector2(), (quarter * Math.PI) / 2)));
    return flat(new THREE.ShapeGeometry(new THREE.Shape(outline)));
  });

/** The highest ground under a knob that reaches so far round a spot of the scene. */
export function under(ground: Ground, { x, z }: THREE.Vector3, r: number): number {
  let top = 0;
  if (!ground.isLevel) for (const [a, b] of [[0, 0], [1, 0], [0, 1], [-1, 0], [0, -1]]) top = Math.max(top, ground.at(x + a * r, b * r - z));
  return top;
}
