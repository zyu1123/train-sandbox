import * as THREE from 'three';
import { Assembly, type Figures } from '../../drawing/build';
import { paint } from '../../drawing/ink';

/**
 * The numbers of coaches and wagons. Those of one kind are all made alike, and
 * share one drawing, but no two of them have the same number. So it is not in
 * the drawing: its figures are laid on the side of each of them by itself.
 */

type Line = readonly (readonly [x: number, y: number])[];

/** Part of an oval round (x, y), from one angle to another, in degrees. */
const oval = (x: number, y: number, rx: number, ry: number, from: number, to: number, steps = 10): Line =>
  Array.from({ length: steps + 1 }, (_, i): [number, number] => {
    const a = ((from + ((to - from) * i) / steps) * Math.PI) / 180;
    return [x + rx * Math.cos(a), y + ry * Math.sin(a)];
  });

/** The middle line of every figure, in a box that is one wide and one high, its own middle being at (0, 0). */
const SHAPES: readonly (readonly Line[])[] = [
  [[...oval(0, 0.18, 0.5, 0.32, 0, 180), ...oval(0, -0.18, 0.5, 0.32, 180, 360), [0.5, 0.18]]],
  [[[-0.3, 0.3], [0.08, 0.5], [0.08, -0.5]]],
  [[...oval(0, 0.22, 0.48, 0.28, 165, -35), [-0.5, -0.5], [0.52, -0.5]]],
  [[...oval(-0.02, 0.25, 0.44, 0.25, 150, -90), ...oval(-0.02, -0.25, 0.5, 0.25, 90, -150)]],
  [[[0.55, -0.24], [-0.55, -0.24], [0.22, 0.5], [0.22, -0.5]]],
  [[[0.44, 0.5], [-0.34, 0.5], [-0.42, 0.04], ...oval(-0.02, -0.18, 0.5, 0.32, 130, -150)]],
  [[[0.3, 0.5], [-0.36, 0.02], ...oval(0, -0.2, 0.48, 0.3, 160, -200)]],
  [[[-0.5, 0.5], [0.5, 0.5], [-0.12, -0.5]]],
  [oval(0, 0.26, 0.42, 0.24, -90, 270, 14), oval(0, -0.24, 0.5, 0.26, 90, 450, 14)],
  [[[-0.3, -0.5], [0.36, -0.02], ...oval(0, 0.2, 0.48, 0.3, -20, 340)]],
];
/** How high and how wide they are for the size that letters are set in, how far apart, and how thick their strokes. */
const [HIGH, WIDE, STEP, THICK] = [0.64, 0.38, 0.56, 0.11];

/** A flat stroke along a line, as triangles that are seen from in front. */
function stroke(line: Line, thick: number, put: (x: number, y: number) => void): void {
  const sides = line.map(([x, y], i) => {
    const [[ax, ay], [bx, by]] = [line[Math.max(i - 1, 0)], line[Math.min(i + 1, line.length - 1)]];
    const along = (px: number, py: number, qx: number, qy: number): [number, number] => {
      const far = Math.hypot(qx - px, qy - py) || 1;
      return [(qx - px) / far, (qy - py) / far];
    };
    const [[ux, uy], [vx, vy]] = [i ? along(ax, ay, x, y) : along(x, y, bx, by), i < line.length - 1 ? along(x, y, bx, by) : along(ax, ay, x, y)];
    const [mx, my] = along(0, 0, ux + vx, uy + vy);
    // in a corner it is thicker, but a sharp one is cut off
    const off = thick / 2 / Math.max(mx * ux + my * uy, 0.55);
    return [[x - my * off, y + mx * off], [x + my * off, y - mx * off]] as const;
  });
  for (let i = 1; i < sides.length; i++) {
    const [[a, b], [c, d]] = [sides[i - 1], sides[i]];
    for (const [x, y] of [a, b, d, a, d, c]) put(x, y);
  }
}

/** A number some places further on, with as many figures. */
export const further = (text: string, by: number): string => String((Number(text) + by) % 10 ** text.length).padStart(text.length, '0');

const made = new Map<string, THREE.BufferGeometry>();

/** All that is written on a vehicle whose number is `by` further on than that of the first of its kind. */
export function numbersOf(list: readonly Figures[], by: number): THREE.Mesh {
  const kit = new Assembly();
  for (const { text, part: [from, to] = [0, text.length], at: [x, y, z], way, size, color, max = Infinity } of list) {
    const figures = further(text, by).slice(from, to);
    const narrow = Math.min(1, max / (figures.length * STEP * size));
    const position: number[] = [];
    [...figures].forEach((figure, i) => {
      const middle = (i - (figures.length - 1) / 2) * STEP * size * narrow;
      for (const line of SHAPES[Number(figure)]) {
        const real = line.map(([u, v]) => [u * WIDE * size * narrow, v * HIGH * size] as const);
        stroke(real, THICK * size, (u, v) => void position.push(x + way * (middle + u), y + v, z));
      }
    });
    const solid = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
    solid.setIndex(Array.from({ length: position.length / 3 }, (_, i) => i));
    solid.computeVertexNormals();
    kit.add(paint(color, 'bare'), solid);
  }
  const key = JSON.stringify([list, by]);
  const mesh = kit.mesh();
  const like = made.get(key);
  if (like) mesh.geometry = like;
  else made.set(key, mesh.geometry);
  mesh.name = 'number';
  return mesh;
}

/** So much further on than the first is the number of a vehicle in a train, by its place in it: near by, but not one after the other. */
export const placeOf = (vehicle: number): number => (vehicle * 7) % 23;
