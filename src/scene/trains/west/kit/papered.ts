import * as THREE from 'three';
import type { Car } from '../../kit';

/** Skins that are bent in every direction, covered with several flat drawings. */

export type Point = [number, number];
export type Spot = [number, number, number];

/** One of the drawings: where on it a point of the skin is, as parts of its width and height, and whether it shows what faces that way. */
export interface Paper {
  canvas: HTMLCanvasElement;
  at(spot: Spot): Point;
  shows(facing: THREE.Vector3): boolean;
}

const UP = new THREE.Vector3(0, 1, 0);

/** Which way a skin faces at each of its points, by the points next to them. */
function facings(rows: Spot[][]): THREE.Vector3[][] {
  const [high, wide] = [rows.length - 1, rows[0].length - 1];
  const point = (r: number, c: number): THREE.Vector3 => new THREE.Vector3(...rows[Math.min(Math.max(r, 0), high)][Math.min(Math.max(c, 0), wide)]);
  return rows.map((row, r) => row.map((_, c) => {
    const way = point(r, c + 1).sub(point(r, c - 1)).cross(point(r + 1, c).sub(point(r - 1, c)));
    // where a whole row is one point, that is the top
    return way.length() > 1e-6 ? way.normalize() : UP.clone();
  }));
}

/**
 * A smooth skin through rows of points, which follow each other upwards; each runs from the rear on the right side round the front to the rear on the left.
 * Every cell of this net is cut from the first of the papers that shows what faces its way.
 */
export function papered(kit: Car, rows: Spot[][], papers: readonly Paper[]): void {
  const facing = facings(rows);
  const cells = papers.map((): [number, number][] => []);
  for (let r = 1; r < rows.length; r++) {
    for (let c = 1; c < rows[0].length; c++) {
      const way = new THREE.Vector3();
      for (const one of [facing[r - 1][c - 1], facing[r - 1][c], facing[r][c], facing[r][c - 1]]) way.add(one);
      cells[papers.findIndex((paper) => paper.shows(way.normalize()))]?.push([r, c]);
    }
  }
  papers.forEach(({ canvas, at }, sheet) => {
    const [position, normal, uv, index]: number[][] = [[], [], [], []];
    const known = new Map<string, number>();
    const corner = (r: number, c: number): number => {
      const key = `${r},${c}`;
      if (!known.has(key)) {
        known.set(key, position.length / 3);
        position.push(...rows[r][c]);
        normal.push(...facing[r][c].toArray());
        uv.push(...at(rows[r][c]));
      }
      return known.get(key)!;
    };
    const apart = ([ar, ac]: Point, [br, bc]: Point): boolean => rows[ar][ac].some((v, i) => Math.abs(v - rows[br][bc][i]) > 1e-4);
    for (const [r, c] of cells[sheet]) {
      // where a row closes up in one point there is only one of the two triangles
      for (const three of [[[r - 1, c - 1], [r - 1, c], [r, c]], [[r - 1, c - 1], [r, c], [r, c - 1]]] as Point[][]) {
        if (three.every((one, i) => apart(one, three[(i + 1) % 3]))) index.push(...three.map(([a, b]) => corner(a, b)));
      }
    }
    if (!index.length) return;
    const skin = new THREE.BufferGeometry();
    skin.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
    skin.setAttribute('normal', new THREE.Float32BufferAttribute(normal, 3));
    skin.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    kit.paste(canvas, skin.setIndex(index));
  });
}

/** Points drawn into a smooth line. */
export function smooth(points: readonly Point[], fine = 4): Point[] {
  const curve = new THREE.CatmullRomCurve3(points.map(([x, y]) => new THREE.Vector3(x, y)), false, 'centripetal');
  return curve.getPoints(points.length * fine).map(({ x, y }): Point => [x, y]);
}

/** A smooth curve through some points, read at x: a cubic spline. `level` has it begin level. */
export function spline(points: readonly Point[], level = false): (x: number) => number {
  const n = points.length;
  const [x, y] = [0, 1].map((k) => points.map((p) => p[k]));
  const [bend, rest]: number[][] = [Array(n).fill(0), Array(n).fill(0)];
  if (level) {
    bend[0] = -0.5;
    rest[0] = (3 * (y[1] - y[0])) / (x[1] - x[0]) ** 2;
  }
  for (let i = 1; i < n - 1; i++) {
    const part = (x[i] - x[i - 1]) / (x[i + 1] - x[i - 1]);
    const p = part * bend[i - 1] + 2;
    bend[i] = (part - 1) / p;
    const turn = (y[i + 1] - y[i]) / (x[i + 1] - x[i]) - (y[i] - y[i - 1]) / (x[i] - x[i - 1]);
    rest[i] = ((6 * turn) / (x[i + 1] - x[i - 1]) - part * rest[i - 1]) / p;
  }
  for (let i = n - 2; i >= 0; i--) bend[i] = bend[i] * bend[i + 1] + rest[i];
  return (at) => {
    let i = 1;
    while (i < n - 1 && at > x[i]) i++;
    const long = x[i] - x[i - 1];
    const [a, b] = [(x[i] - at) / long, (at - x[i - 1]) / long];
    return a * y[i - 1] + b * y[i] + (((a ** 3 - a) * bend[i - 1] + (b ** 3 - b) * bend[i]) * long * long) / 6;
  };
}
