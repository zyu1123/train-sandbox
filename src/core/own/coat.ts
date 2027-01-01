import { type Soup, boundsOf, pieces, places } from './soup';

/** Most models that have been made for a printer have no colours at all. These are painted here, by where a face is and which way it looks. */

export type Colour = readonly [r: number, g: number, b: number];
/** What they are painted in: their walls, their roof, and what is under their floor. */
export interface Coat {
  walls: Colour;
  roof: Colour;
  under: Colour;
}

/** What is no higher than this above the rails is under the floor of a vehicle, if it is a piece by itself. */
const FLOOR = 8.2;
/** A roof looks up at least so much, as a cosine, and what looks down so much belongs to the floor. */
const [UP, DOWN] = [0.35, -0.5];
/** The roof of a train begins in the upper half of it, where so much is below that looks up: that much of it is steps and ledges. */
const [UPPER, LEDGES] = [0.5, 0.03];
/** The roof of a house may begin lower, and what is lower than this is what it stands on. Both are parts of its height. */
const [EAVES, FOOT] = [0.35, 0.04];

interface Face {
  corners: number[][];
  /** The cosine of the angle between where it looks and straight up. */
  up: number;
  area: number;
  middle: number;
}

/** So many numbers to a corner: where it is, which way it looks, its colour and what it is made of, and where it is on the sheet. */
const EACH = 12;

function faceOf(corners: number[][]): Face {
  const [a, b, c] = corners;
  const [u, v] = [[0, 1, 2].map((k) => b[k] - a[k]), [0, 1, 2].map((k) => c[k] - a[k])];
  const across = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
  const area = Math.hypot(...across);
  return { corners, area, up: across[1] / (area || 1), middle: (a[1] + b[1] + c[1]) / 3 };
}

/** A face as what there is of it above and below a height. */
function split(face: Face, height: number): Face[] {
  const above = face.corners.map((corner) => corner[1] - height);
  if (above.every((far) => far > -1e-3) || above.every((far) => far < 1e-3)) return [face];
  return [1, -1].flatMap((side) => {
    const shape = face.corners.flatMap((corner, i) => {
      const [next, from, to] = [face.corners[(i + 1) % 3], side * above[i], side * above[(i + 1) % 3]];
      const own = from >= 0 ? [corner] : [];
      if (from < 0 === to < 0) return own;
      const part = from / (from - to);
      return [...own, corner.map((v, k) => v + part * (next[k] - v))];
    });
    return shape.slice(2).map((_, i) => faceOf([shape[0], shape[i + 1], shape[i + 2]]));
  });
}

/** How high the roof of a train begins. */
function gutterOf(faces: readonly Face[], high: number): number {
  const up = faces.filter(({ up, middle }) => up > UP && middle > UPPER * high).sort((a, b) => a.middle - b.middle);
  let left = LEDGES * up.reduce((sum, { area }) => sum + area, 0);
  return Math.min(...(up.find(({ area }) => (left -= area) < 0)?.corners.map((corner) => corner[1]) ?? [high]));
}

/** A model that stands on the track or on the ground, painted. */
export function painted(soup: Soup, { walls, roof, under }: Coat, isVehicle: boolean): Soup {
  const high = boundsOf(soup).max[1];
  const corner = (i: number): number[] => [
    ...[0, 1, 2].map((k) => soup.position[3 * i + k]), ...[0, 1, 2].map((k) => soup.normal[3 * i + k]), ...[0, 1, 2, 3].map((k) => soup.paint[4 * i + k]), ...[0, 1].map((k) => soup.uv?.[2 * i + k] ?? -1),
  ];
  const all = pieces(soup, places(soup, 0.01)).map((piece) => ({ top: boundsOf(soup, piece).max[1], faces: [...piece].map((face) => faceOf([0, 1, 2].map((k) => corner(soup.order[3 * face + k])))) }));
  const gutter = isVehicle ? gutterOf(all.flatMap(({ faces }) => faces), high) : 0;
  const colourOf = ({ up, middle }: Face): Colour => {
    if (isVehicle) return middle > gutter ? roof : up < DOWN && middle < FLOOR ? under : walls;
    return up > UP && middle > EAVES * high ? roof : walls;
  };
  const done = all.flatMap(({ top, faces }) => {
    if (top < (isVehicle ? FLOOR : FOOT * high)) return faces.map((face) => [face, under] as const);
    return faces.flatMap((face) => (isVehicle ? split(face, gutter) : [face])).map((face) => [face, colourOf(face)] as const);
  });
  const made: Soup = {
    position: new Float32Array(9 * done.length),
    normal: new Float32Array(9 * done.length),
    paint: new Uint8Array(12 * done.length),
    uv: soup.uv && new Float32Array(6 * done.length),
    order: Uint32Array.from({ length: 3 * done.length }, (_, i) => i),
  };
  done.forEach(([{ corners }, colour], face) => {
    corners.forEach((own, k) => {
      const i = 3 * face + k;
      made.position.set(own.slice(0, 3), 3 * i);
      made.normal.set(own.slice(3, 6), 3 * i);
      made.paint.set([...colour, own[9]], 4 * i);
      made.uv?.set(own.slice(10, EACH), 2 * i);
    });
  });
  return made;
}
