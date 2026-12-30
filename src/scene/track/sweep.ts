import * as THREE from 'three';
import { DEG, type Pose } from '../../core/math';
import { type PathDef, pathPoseAt } from '../../core/path';
import { type Net, type Ring, grid, madeUp, ringFrom } from '../drawing/makeup';

/**
 * A cross-section, as (u, v) points: u millimetres to the left of the centre
 * line, v millimetres up. Listed counter-clockwise, so faces point outwards.
 */
export type Profile = ReadonlyArray<readonly [number, number]>;

/** A bend is made of flat pieces that turn by no more than this. */
const TURN = 2.5 * DEG;

/** Places along part of a path, near enough to each other for its bends to look round. Beyond its end a path runs on the way it was going. */
export function placesOn(path: PathDef, from = 0, to = path.len): Pose[] {
  const at = [from];
  for (const { from: begins, len, k } of path.bends) {
    const [lo, hi] = [Math.max(begins, from), Math.min(begins + len, to)];
    if (hi - lo < 1e-6) continue;
    const steps = Math.max(1, Math.ceil((Math.abs(k) * (hi - lo)) / TURN));
    for (let i = 1; i <= steps; i++) at.push(lo + ((hi - lo) * i) / steps);
  }
  if (to - at[at.length - 1] > 1e-6) at.push(to);
  return at.map((s) => pathPoseAt(path, s));
}

/** Where a point of a cross-section is, in the axes of the scene. */
const across = ({ x, y, z, h }: Pose, u: number, v: number): [number, number, number] => [x - Math.sin(h) * u, z + v, -(y + Math.cos(h) * u)];

/** Drag a cross-section along part of a path. The result is in the piece's own frame, in scene axes. */
export function sweep(path: PathDef, profile: Profile, from = 0, to = path.len): THREE.BufferGeometry {
  const frames = placesOn(path, from, to);
  const steps = frames.length - 1;
  const position: number[] = [];
  const normal: number[] = [];
  const index: number[] = [];
  const count = profile.length;
  const [nets, rings]: [Net[], Ring[]] = [[], []];

  // One strip per edge of the cross-section, each with its own normals, so the
  // edges stay crisp while the sweep itself shades smoothly round a curve.
  for (let e = 0; e < count; e++) {
    const [u0, v0] = profile[e];
    const [u1, v1] = profile[(e + 1) % count];
    const edge = Math.hypot(u1 - u0, v1 - v0);
    const nu = (v1 - v0) / edge;
    const nv = -(u1 - u0) / edge;
    const base = position.length / 3;
    nets.push(grid(base, steps, 1));
    for (const f of frames) {
      position.push(...across(f, u0, v0), ...across(f, u1, v1));
      for (let i = 0; i < 2; i++) normal.push(-Math.sin(f.h) * nu, nv, -Math.cos(f.h) * nu);
    }
    for (let i = 0; i < steps; i++) {
      const a = base + i * 2;
      index.push(a, a + 1, a + 3, a, a + 3, a + 2);
    }
  }

  const cap = (f: Pose, facing: 1 | -1): void => {
    const base = position.length / 3;
    rings.push(ringFrom(base, count));
    for (const [u, v] of profile) {
      position.push(...across(f, u, v));
      normal.push(Math.cos(f.h) * facing, 0, -Math.sin(f.h) * facing);
    }
    for (let i = 1; i < count - 1; i++) {
      if (facing > 0) index.push(base, base + i, base + i + 1);
      else index.push(base, base + i + 1, base + i);
    }
  };
  cap(frames[0], -1);
  cap(frames[steps], 1);

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
  geometry.setAttribute('normal', new THREE.Float32BufferAttribute(normal, 3));
  geometry.setIndex(index);
  return madeUp(geometry, { nets, rings });
}

/** A skin turned round an upright line at the origin, after an outline of (how far out, how high) points. It faces to the right of whoever goes along that. */
export function turned(outline: Profile, sides = 72): THREE.BufferGeometry {
  const position: number[] = [];
  const normal: number[] = [];
  const index: number[] = [];
  const nets: Net[] = [];
  outline.slice(1).forEach(([r1, v1], e) => {
    const [r0, v0] = outline[e];
    const edge = Math.hypot(r1 - r0, v1 - v0);
    const [out, up] = [(v1 - v0) / edge, (r0 - r1) / edge];
    const base = position.length / 3;
    nets.push(grid(base, sides, 1));
    for (let i = 0; i <= sides; i++) {
      const [c, s] = [Math.cos((i * 2 * Math.PI) / sides), -Math.sin((i * 2 * Math.PI) / sides)];
      position.push(r0 * c, v0, r0 * s, r1 * c, v1, r1 * s);
      normal.push(out * c, up, out * s, out * c, up, out * s);
      const a = base + i * 2;
      if (i < sides) index.push(a, a + 2, a + 3, a, a + 3, a + 1);
    }
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(normal, 3));
  g.setIndex(index);
  return madeUp(g, { nets });
}

/** A skin over ribs of the same number of points, one at each place along a line. It faces outwards if every rib runs from the left over the top to the right. */
export function loft(places: readonly Pose[], ribs: readonly Profile[]): THREE.BufferGeometry {
  const count = ribs[0].length;
  const position = places.flatMap((at, k) => ribs[k].flatMap(([u, v]) => across(at, u, v)));
  const index: number[] = [];
  for (let k = 0; k < places.length - 1; k++) {
    for (let i = 0; i < count - 1; i++) {
      const a = k * count + i;
      const c = a + count;
      index.push(a, a + 1, c, a + 1, c + 1, c);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
  g.setIndex(index);
  g.computeVertexNormals();
  return madeUp(g, { nets: [grid(0, places.length - 1, count - 1)] });
}

/** A rectangle as a cross-section: so wide to either side of `centre`, from `bottom` up to `top`. */
export const box = (halfWidth: number, bottom: number, top: number, centre = 0): Profile => [
  [centre - halfWidth, bottom],
  [centre + halfWidth, bottom],
  [centre + halfWidth, top],
  [centre - halfWidth, top],
];

/** The same given by its two sides. */
export const between = (right: number, left: number, bottom: number, top: number): Profile => box((left - right) / 2, bottom, top, (left + right) / 2);

/** Wider at its foot than on top, as a bank is. */
export const bank = (foot: number, crown: number, bottom: number, top: number, centre = 0): Profile => [
  [centre - foot, bottom],
  [centre + foot, bottom],
  [centre + crown, top],
  [centre - crown, top],
];

/** A solid made in the frame of a path, x along it and z to its right, moved to a place on it. */
export const moveTo = (g: THREE.BufferGeometry, { x, y, z, h }: Pose): THREE.BufferGeometry => g.rotateY(h).translate(x, z, -y);
