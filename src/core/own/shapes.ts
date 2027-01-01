import type { Soup } from './soup';

/** Plain solids: what is added to models from elsewhere, and what there is to try things out with. */

function soup(corners: number[][], faces: number[][], color: readonly number[]): Soup {
  const [position, normal, paint, order]: number[][] = [[], [], [], []];
  for (const face of faces) {
    const [a, b, c] = face.map((i) => corners[i]);
    const [u, v] = [[0, 1, 2].map((k) => b[k] - a[k]), [0, 1, 2].map((k) => c[k] - a[k])];
    const across = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
    const long = Math.hypot(...across) || 1;
    const first = position.length / 3;
    for (const i of face) {
      position.push(...corners[i]);
      normal.push(...across.map((part) => part / long));
      paint.push(...color, 0);
    }
    for (let k = 1; k + 1 < face.length; k++) order.push(first, first + k, first + k + 1);
  }
  return { position: Float32Array.from(position), normal: Float32Array.from(normal), paint: Uint8Array.from(paint), uv: null, order: Uint32Array.from(order) };
}

/** A box, by two of its corners. */
export function block([x0, y0, z0]: readonly number[], [x1, y1, z1]: readonly number[], color: readonly number[] = [180, 180, 180]): Soup {
  const corners = [x0, x1].flatMap((x) => [y0, y1].flatMap((y) => [z0, z1].map((z) => [x, y, z])));
  return soup(corners, [[0, 1, 3, 2], [4, 6, 7, 5], [0, 4, 5, 1], [2, 3, 7, 6], [0, 2, 6, 4], [1, 5, 7, 3]], color);
}

/** A disc standing on the track, by its middle. */
export function disc(x: number, y: number, z: number, r: number, thick: number, color: readonly number[] = [90, 90, 90], sides = 20): Soup {
  const ring = (at: number): number[][] => Array.from({ length: sides }, (_, i) => [x + r * Math.cos((2 * Math.PI * i) / sides), y + r * Math.sin((2 * Math.PI * i) / sides), at]);
  const corners = [...ring(z - thick / 2), ...ring(z + thick / 2)];
  const round = Array.from({ length: sides }, (_, i) => i);
  return soup(corners, [[...round].reverse(), round.map((i) => i + sides), ...round.map((i) => [i, (i + 1) % sides, sides + ((i + 1) % sides), sides + i])], color);
}
