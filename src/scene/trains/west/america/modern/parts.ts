import * as THREE from 'three';
import type { Lit } from '../../../../../data/trains/kinds';
import { type Assembly, type Point, bar, box, pipe } from '../../../../drawing/build';
import { type Paint, paint } from '../../../../drawing/ink';
import type { BogieStyle, Car, SidePen } from '../../../kit';
import { knuckle } from '../knuckle';

/**
 * What the goods wagons of America today have alike. Each of them is drawn
 * after photographs of one wagon, whose number it has, in the sizes that are
 * published of its kind. Everything is told in its own frame: x from the
 * middle to the end that leads, y up from the rail head, z to its right.
 */

/** Trucks with castings for sides, on wheels of 36 inches, and on wheels of 28 for the wagons with a low floor. */
export const TRUCK: BogieStyle = { base: 11.11, wheel: 2.857, frame: 'freight', wheels: ['#9b8f83', '#7d6253', '#5f564f'] };
export const LOW_TRUCK: BogieStyle = { ...TRUCK, base: 10.5, wheel: 2.222 };

export const IRON = paint('#55534f', 'bare');
const HOSE = paint('#4b4a48', 'bare');
export const UNDER = paint('#5b5954');
export const INK = '#33383b';
export const AMBER = '#d99a35';

/**
 * A coupler at either end with its face `face` from the middle, and the hose of
 * the brake beside it. There are no cabooses any more: on the last wagon of a
 * train a box with a red lamp stands on the coupler.
 */
export function coupled(kit: Car, face: number, floor: number, lit: Lit): void {
  for (const way of [1, -1] as const) {
    knuckle(kit, way * face, way, floor);
    const at = (back: number, y: number, z: number): Point => [way * (face - back), y, way * z];
    kit.add(HOSE, ...pipe([at(5.2, 5.1, -1.2), at(3.4, 4.5, -2.2), at(1.8, 2.8, -2.2), at(0.5, 2.3, -1.8)], 0.34));
  }
  if (!lit) return;
  const at = (back: number, y: number, z: number): Point => [lit * (face - back), y, lit * z];
  kit.add(paint('#c9a24a'), box(1, 2.2, 1.7, lit * (face - 1.2), 7.6, 0));
  kit.add(HOSE, ...pipe([at(1.3, 7, 0.8), at(1.1, 4.6, 2), at(0.6, 2.4, 1.8)], 0.3));
  kit.lamp(lit > 0 ? 'tail' : 'rear-tail', 0.5, lit * (face - 0.62), 8, 0);
}

/** The wheel of the hand brake on its housing, at one end. */
export function brakeWheel(kit: Car, x: number, y: number, z: number, foot: number, coat: Paint): void {
  const [r, back] = [1.7, -Math.sign(x)];
  const wheel = [new THREE.TorusGeometry(r, 0.17, 5, 18).rotateY(Math.PI / 2), ...[0, 60, 120].map((turn) => box(0.16, 2 * r, 0.22).rotateX((turn * Math.PI) / 180))];
  kit.add(IRON, ...wheel.map((part) => part.translate(x, y, z)));
  kit.add(coat, box(1.1, 2.4, 1.5, x + back * 0.6, y, z), box(0.5, y - foot, 0.8, x + back * 0.8, (y + foot) / 2, z));
}

/** A step of bent iron under the sill, or whatever else hangs from two ends. */
export const stirrup = (x0: number, x1: number, top: number, low: number, z: number): THREE.BufferGeometry[] =>
  pipe([[x0, top, z], [x0, low, z], [x1, low, z], [x1, top, z]], 0.26);

/** A rung that stands off a side on its two bent ends. */
export const staple = (x0: number, x1: number, y: number, skin: number, out: number): THREE.BufferGeometry[] => [
  bar([x0 - 0.1, y, out], [x1 + 0.1, y, out], 0.2),
  ...[x0, x1].map((x) => box(0.2, 0.2, out - skin + 0.1, x, y, (out + skin) / 2 - 0.05)),
];

/** The lever by which somebody beside the wagon opens the coupler. */
export const lever = (kit: Assembly, x: number, face: number, y: number, z: number): void => {
  kit.add(IRON, ...pipe([[x, y, z], [(x + face - 1) / 2, y - 0.5, z * 0.7], [face - 1.2, 6.2, 0.9]], 0.2));
};

/** A strip that shines in the lights of a car. */
export const reflector = (pen: SidePen, x: number, y0: number, y1: number, wide = 0.7): void => pen.stripe(x - wide / 2, x + wide / 2, y0, y1, AMBER);

/** The black boxes with the dates of the inspections. */
export function dates(pen: SidePen, x: number, y: number, size = 2.4): void {
  pen.fill(x, x + size, y, y + size, '#e9e6dc');
  for (const [a, b, c, d] of [[0.07, 0.48, 0.32, 0.93], [0.53, 0.93, 0.32, 0.93], [0.07, 0.93, 0.07, 0.26]]) pen.fill(x + a * size, x + b * size, y + c * size, y + d * size, '#33363a');
  pen.quiet(x, x + size, y, y + size);
}

/** Small lines of lettering one below the other. */
export const lines = (pen: SidePen, x: number, y: number, size: number, rows: readonly string[], color = INK): void =>
  rows.forEach((row, i) => pen.text(row, x, y - i * size * 1.45, size, color, undefined, 'narrow'));
