import * as THREE from 'three';
import { TessellateModifier } from 'three/addons/modifiers/TessellateModifier.js';
import { toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js';
import { type Assembly, rod } from '../../drawing/build';
import { paint } from '../../drawing/ink';
import { SKIN, cells, madeUp } from '../../drawing/makeup';
import { M } from './materials';

/**
 * Wheels that one can look through: discs with openings in them, and spokes.
 * They turn about z, and the side that is seen is at +z if `side` is 1.
 */

type Point = [number, number];
type Side = 1 | -1;

/** How far out the back of a disc is, from the middle of the wheel. */
export const BACK = -0.3;

/** A solid turned about an upright line: points are (radius, y), from the foot upwards on the outside. */
export const spun = (line: THREE.Vector2[], sides: number): THREE.BufferGeometry =>
  madeUp(toCreasedNormals(new THREE.LatheGeometry(line, sides), 0.6), { nets: [cells(0, sides, line.length - 1, [0, 1, 3, 2])], play: SKIN });

type Circle = [z: number, y: number, r: number];

/** The outline of a belt laid round two circles, with so many corners less one round each. */
export function belt([z0, y0, r0]: Circle, [z1, y1, r1]: Circle, steps = 18): Point[] {
  const way = Math.atan2(y1 - y0, z1 - z0);
  const open = Math.acos((r0 - r1) / Math.hypot(z1 - z0, y1 - y0));
  const arc = (z: number, y: number, r: number, from: number, to: number): Point[] =>
    Array.from({ length: steps + 1 }, (_, i) => {
      const a = from + ((to - from) * i) / steps;
      return [z + r * Math.cos(a), y + r * Math.sin(a)];
    });
  return [...arc(z0, y0, r0, way + open, way + 2 * Math.PI - open), ...arc(z1, y1, r1, way - open, way + open)];
}

/** A flat shape out of an outline of points, with openings in it. */
export function cut(outline: Point[], holes: Point[][]): THREE.Shape {
  const line = (points: Point[]): THREE.Vector2[] => points.map(([a, b]) => new THREE.Vector2(a, b));
  const shape = new THREE.Shape(line(outline));
  shape.holes.push(...holes.map((hole) => new THREE.Path(line(hole))));
  return shape;
}

/** An opening in the disc of a driver, seen with the crank pin at angle 0: where, how long outwards from the hub and how wide. */
export type Cut = { angle: number; at: number; long: number; wide: number };

/** The outline of an opening in such a disc. It is wider towards the rim than towards the hub. */
export function opening({ angle, at, long, wide }: Cut): Point[] {
  const [outer, inner] = [wide / 2, wide * (long > wide * 1.1 ? 0.31 : 0.5)];
  const turn = (angle * Math.PI) / 180;
  const ends = long > wide * 1.1 ? [at - long / 2 + inner, at + long / 2 - outer] : [at - 0.01, at + 0.01];
  return belt([ends[0], 0, inner], [ends[1], 0, outer], 8).map(([x, y]) => [x * Math.cos(turn) - y * Math.sin(turn), x * Math.sin(turn) + y * Math.cos(turn)]);
}

/** A disc from one radius to another that one can look through: `deep` says how far out its face is at a distance from the axle. */
export function cast(inner: number, outer: number, holes: Point[][], side: Side, deep: (r: number) => number): THREE.BufferGeometry {
  const circle = (r: number): Point[] => Array.from({ length: 44 }, (_, i) => [r * Math.cos((i * Math.PI) / 22), r * Math.sin((i * Math.PI) / 22)]);
  const flat = new THREE.ShapeGeometry(cut(circle(outer), [circle(inner), ...holes]));
  // its corners are all along its edges, and a cone wants some in between
  const { position } = new TessellateModifier(1, 6).modify(flat).attributes;
  const [places, normals]: [number[], number[]] = [[], []];
  const corner = (x: number, y: number, z: number, nx: number, ny: number, nz: number): void => {
    places.push(x, y, side * z);
    normals.push(nx, ny, side * nz);
  };
  /** Three corners that run anticlockwise for somebody looking at the face of the disc. */
  const face = (draw: ((i: number) => void), a: number, b: number, c: number): void => [a, ...(side > 0 ? [b, c] : [c, b])].forEach(draw);
  const front = (i: number): void => {
    const [x, y] = [position.getX(i), position.getY(i)];
    const r = Math.hypot(x, y);
    const fall = (deep(r - 0.05) - deep(r + 0.05)) / 0.1;
    const n = new THREE.Vector3((fall * x) / r, (fall * y) / r, 1).normalize();
    corner(x, y, deep(r), n.x, n.y, n.z);
  };
  const back = (i: number): void => corner(position.getX(i), position.getY(i), BACK, 0, 0, -1);
  for (let i = 0; i < position.count; i += 3) {
    face(front, i, i + 1, i + 2);
    face(back, i, i + 2, i + 1);
  }
  for (const hole of holes) {
    // round each opening goes a wall, as thick as the disc is there
    const line = THREE.ShapeUtils.area(hole.map(([x, y]) => new THREE.Vector2(x, y))) > 0 ? hole : [...hole].reverse();
    const inwards = line.map((_, i): Point => {
      const [[x0, y0], [x1, y1]] = [line.at(i - 1) as Point, line[(i + 1) % line.length]];
      const long = Math.hypot(x1 - x0, y1 - y0);
      return [(y0 - y1) / long, (x1 - x0) / long];
    });
    const wall = (i: number): void => {
      const at = (i >> 1) % line.length;
      const [x, y] = line[at];
      corner(x, y, i % 2 ? BACK : deep(Math.hypot(x, y)), ...inwards[at], 0);
    };
    for (let i = 0; i < line.length; i++) {
      const [a, b, c, d] = [2 * i, 2 * i + 1, 2 * i + 2, 2 * i + 3];
      face(wall, a, c, b);
      face(wall, c, d, b);
    }
  }
  const g = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(places, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  return g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array((places.length / 3) * 2), 2));
}

/** The tyre of a wheel whose middle is at `z`, with its face painted. */
function tyre(kit: Assembly, r: number, inner: number, color: string, side: Side, z: number): void {
  const round = (...line: Point[]): THREE.BufferGeometry => spun(line.map(([at, out]) => new THREE.Vector2(at, out)), 44).rotateX((side * Math.PI) / 2).translate(0, 0, z);
  kit.add(M.tyre, round([inner, 0.4], [inner, -0.45], [r, -0.45], [r, 0.4], [r * 0.985, 0.4]));
  kit.add(paint(color, 'bare'), round([r * 0.985, 0.2], [r * 0.985, 0.45], [inner, 0.45], [inner, 0.2]));
}

/** Half the depth of a spoke. */
const SPOKE = 0.43;

/** A wheel with thin spokes, which are `thin` to either side at the hub and taper towards the rim. Its tyre begins at `rim` of its radius. */
export function spoked(kit: Assembly, { r, spokes, hub, thin, rim = 0.9 }: { r: number; spokes: number; hub: number; thin: number; rim?: number }, [outer, inner]: readonly [tyre: string, disc: string, hub?: string], side: Side, z = 0): void {
  const coat = paint(inner);
  tyre(kit, r, r * rim, outer, side, z);
  const felloe: Point[] = [[rim - 0.07, 0.42], [rim - 0.07, -0.42], [rim + 0.005, -0.42], [rim + 0.005, 0.42], [rim - 0.07, 0.42]];
  kit.add(coat, spun(felloe.map(([at, out]) => new THREE.Vector2(at * r, out)), 44).rotateX((side * Math.PI) / 2).translate(0, 0, z));
  kit.add(coat, rod(hub, 1.05, 'z', 0, 0, z + side * 0.07, 24));
  const [from, to] = [hub * 0.85, r * (rim - 0.05)];
  // they are nearly as deep as the tyre is wide, and become narrower towards the rim but hardly any flatter
  const spoke = new THREE.CylinderGeometry(thin * 0.72, thin, to - from, 8).scale(1, 1, SPOKE / thin);
  const { position } = spoke.attributes;
  for (let i = 0; i < position.count; i++) if (position.getY(i) > 0) position.setZ(i, (position.getZ(i) / 0.72) * 0.93);
  spoke.translate(0, (from + to) / 2, 0);
  for (let i = 0; i < spokes; i++) kit.add(coat, spoke.clone().rotateZ((i * 2 * Math.PI) / spokes).translate(0, 0, z));
}

/** A small wheel whose disc has so many openings in it. */
export function holed(kit: Assembly, r: number, holes: number, [outer, disc]: readonly [tyre: string, disc: string, hub?: string], side: Side, z = 0): void {
  tyre(kit, r, r * 0.86, outer, side, z);
  const wide = Math.min((3.4 / holes) * r * 0.6, r * 0.34);
  const cuts = Array.from({ length: holes }, (_, i) => opening({ angle: (i * 360) / holes, at: r * 0.58, long: r * 0.44, wide }));
  kit.add(paint(disc), cast(r * 0.2, r * 0.87, cuts, side, (at) => 0.42 - 0.12 * Math.min(at / r, 1)).translate(0, 0, z));
}
