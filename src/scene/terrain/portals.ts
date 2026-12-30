import * as THREE from 'three';
import type { Board } from '../../core/board';
import { type Pose, compose, normAngle } from '../../core/math';
import { pathPoseAt } from '../../core/path';
import { getDef, spacingOf } from '../../core/pieces';
import { SHOULDER, WALL } from '../../core/terrain/shape';
import type { Bore, Gate, Mouth, Part } from '../../core/terrain/tunnels';
import { MARGIN } from '../../core/terrain/ways';
import { Assembly, box } from '../drawing/build';
import { DRESSED_STONE, MASONRY, SOOT } from '../track/coats';
import { placesOn } from '../track/sweep';
import { mesher } from './mesher';

/**
 * The tunnels that are there because somebody has piled up a mountain over the
 * track: a portal of brick where they come out, and a lining as far as they go.
 */

/** Where the arch begins on its straight legs, and how high it is. */
const [SPRING, TOP] = [26, 46];
/** The lining lies so far outside the opening of the portal. */
const ROUND = 0.4;
/** Half as thick as the wall of a portal is. */
const HALF = 3;
/** How far the wall goes on into the ground beside it and below. */
const [INTO, DEEP] = [2, 7];
const COPING = 3;
/** What is set into the wall stands out from it by so much, so that no two of them share a face. */
const PROUD = 0.3;
const ARCH = 12;
/** A lining is seen from inside, at a slant: with no more pieces than that, the edges between them would show. */
const VAULT = 24;

type Point = readonly [across: number, up: number];

/** The outline of a bore that is so wide to the left and to the right, from its left foot over the top to its right one. */
function arch(left: number, right: number, grow = 0, steps = ARCH): Point[] {
  const [middle, half] = [(left - right) / 2, (left + right) / 2 + grow];
  return [
    [middle + half, 0],
    ...Array.from({ length: steps + 1 }, (_, i): Point => {
      const t = (Math.PI * i) / steps;
      return [middle + half * Math.cos(t), SPRING + (TOP + grow - SPRING) * Math.sin(t)];
    }),
    [middle - half, 0],
  ];
}

/** A slab standing across the track: an outline and the openings in it, from `back` to `front` along the track. */
function slab(outline: readonly Point[], openings: readonly (readonly Point[])[], back: number, front: number): THREE.BufferGeometry {
  // for whoever stands before it, what is to the left of the track is on the right
  const points = (list: readonly Point[]): THREE.Vector2[] => list.map(([u, v]) => new THREE.Vector2(u, v));
  const shape = new THREE.Shape(points(outline));
  shape.holes.push(...openings.map((opening) => new THREE.Path(points(opening))));
  return new THREE.ExtrudeGeometry(shape, { depth: front - back, bevelEnabled: false }).translate(0, 0, back).rotateY(Math.PI / 2);
}

const poseOf = ({ way: { piece, path }, s }: Pick<Mouth, 'way' | 's'>): Pose => compose(piece.pose, pathPoseAt(path, s));

/** By how much a bore is wider in the plane of its portal, if that is not square to the track. */
export const slantOf = (gate: Gate, mouth: Mouth): number => 1 / Math.max(Math.abs(Math.cos(poseOf(mouth).h - gate.h)), 0.5);

/** A wall that comes to the edge of the table stays so far behind it. */
const SHY = 0.6;

/** From where to where across the track the wall of a portal goes: into the ground on both sides, but not past the edge of the table. */
function reachOf({ x, y, h, mouths }: Gate, board: Board): [from: number, to: number] {
  const reach = Math.max(...mouths.map(({ way }) => way.level)) + SHOULDER + MARGIN + INTO;
  let [from, to] = [mouths[0].t - reach, mouths[mouths.length - 1].t + reach];
  const [c, s] = [Math.cos(h), Math.sin(h)];
  for (const u of [-HALF - 1, HALF + 2]) {
    for (const [at, way, least, most] of [[x + c * u, -s, board.west + SHY, board.east - SHY], [y + s * u, c, board.south + SHY, board.north - SHY]]) {
      if (Math.abs(way) < 1e-6) continue;
      const ends = [(least - at) / way, (most - at) / way];
      from = Math.max(from, Math.min(...ends));
      to = Math.min(to, Math.max(...ends));
    }
  }
  return [from, to];
}

/** What tells a portal from others that look different. */
export function portalKey(gate: Gate, board: Board): string {
  const [from, to] = reachOf(gate, board);
  return [from, to, ...gate.mouths.flatMap((mouth) => [mouth.t, mouth.z - gate.z, mouth.left, mouth.right, slantOf(gate, mouth)])].map((value) => value.toFixed(2)).join(' ');
}

/** The wall that a line comes out of, or several side by side. Out of the mountain is along x, and the lowest of the tracks at height 0. */
export function portal(gate: Gate, board: Board): THREE.BufferGeometry {
  const [from, to] = reachOf(gate, board);
  const mouths = gate.mouths.map((mouth) => ({ t: mouth.t, z: mouth.z - gate.z, left: mouth.left * slantOf(gate, mouth), right: mouth.right * slantOf(gate, mouth) }));
  const top = Math.max(...mouths.map(({ z }) => z)) + WALL;
  const at = ({ t, z }: { t: number; z: number }, points: readonly Point[]): Point[] => points.map(([u, v]) => [u + t, v + z]);
  const openings = mouths.map((mouth) => at(mouth, arch(mouth.left, mouth.right).map(([u, v], i, all) => [u, i && i < all.length - 1 ? v : v - 1])));
  const kit = new Assembly();
  kit.add(MASONRY, slab([[from, -DEEP], [to, -DEEP], [to, top], [from, top]], openings, -HALF, HALF));
  // z of the solids runs to the right of whoever comes out
  const beam = (left: number, right: number, low: number, high: number, front: number): THREE.BufferGeometry => box(front + HALF + 1, high - low, left - right, (front - HALF - 1) / 2, (high + low) / 2, -(left + right) / 2);
  // the course below the coping ends a little before the wall does, whose end may be seen
  kit.add(DRESSED_STONE, beam(to, from, top, top + COPING, HALF + 1.6), beam(to - PROUD, from + PROUD, top - 3.6, top - 2.2, HALF + 0.9));
  mouths.forEach((mouth, i) => {
    const { t, z, left, right } = mouth;
    // a ring round the arch, as thick as there is room for between two of them
    const [before, after] = [mouths[i - 1], mouths[i + 1]];
    const room = Math.min(4.5, before ? (t - right - before.t - before.left) / 2 : Infinity, after ? (after.t - after.right - t - left) / 2 : Infinity);
    const ring = room > 0.6 ? slab([...at(mouth, arch(left, right, room - 0.1))].map(([u, v], n, all): Point => [u, n && n < all.length - 1 ? v : z - DEEP]), [at(mouth, arch(left, right, -PROUD).map(([u, v], n, all) => [u, n && n < all.length - 1 ? v : v - DEEP + 0.5]))], HALF - 0.5, HALF + 1) : null;
    if (ring) kit.add(DRESSED_STONE, ring);
    const middle = t + (left - right) / 2;
    kit.add(DRESSED_STONE, slab([[middle - 1.7, z + TOP - 0.6], [middle + 1.7, z + TOP - 0.6], [middle + 2.6, z + TOP + 6], [middle - 2.6, z + TOP + 6]], [], HALF - 0.5, HALF + 1.8));
  });
  // a pier on either side, where the wall comes out of the ground
  for (const [edge, side] of [[mouths[0].t - mouths[0].right, -1], [mouths[mouths.length - 1].t + mouths[mouths.length - 1].left, 1]]) {
    const [a, b] = [edge + side * 5.6, edge + side * 11.4];
    if (Math.min(a, b) > from && Math.max(a, b) < to) kit.add(MASONRY, beam(Math.max(a, b), Math.min(a, b), -DEEP, top - 3.6, HALF + 1.4));
  }
  return kit.model().geometry;
}

// ---------------------------------------------------------------------------
// Linings

/** A place along a bore, looking the way its parts lead: its cross-section stands there, or in the plane of a portal. */
interface Rib extends Pose {
  /** How much wider it is across, for standing at a slant. */
  slant: number;
}

const hasHill = ({ way: { piece } }: Part): boolean => getDef(piece.def).frame === 'tunnel';
/** How far it is from either track of such a piece to the middle between the two. */
const halfWay = ({ way: { piece } }: Part): number => spacingOf(getDef(piece.def)) / 2;

/** The places along a part of a way. */
function ribsOf({ way: { piece, path }, from, to }: Part): Rib[] {
  const places = placesOn(path, Math.min(from, to), Math.max(from, to)).map((place) => ({ ...compose(piece.pose, place), slant: 1 }));
  return from < to ? places : places.reverse().map((place) => ({ ...place, h: normAngle(place.h + Math.PI) }));
}

/** The table is the floor of a tunnel with a hill of its own, until that lies in a mountain. Then it has one that reaches so far to either side, which is further than its walls. */
const FLOOR = 24;

/** A track that ends inside the mountain has so much of a bore beyond it, or beyond its buffers. */
const BEYOND = 3;

/** The inside of a tunnel, of which a piece with a hill of its own only needs the floor. Null if there is nothing of it. */
export function lining({ parts, left, right, gates }: Bore): THREE.BufferGeometry | null {
  mesher.paint(SOOT);
  const outline = arch(left, right, ROUND, VAULT);
  const middle = (left - right) / 2;
  const half = (left + right) / 2 + ROUND;
  /** Which way the wall faces at each point of the outline: inwards. */
  const inwards = outline.map(([u, v]): Point => {
    if (v <= SPRING) return [u > middle ? -1 : 1, 0];
    const [a, b] = [(u - middle) / half ** 2, (v - SPRING) / (TOP + ROUND - SPRING) ** 2];
    const long = Math.hypot(a, b);
    return [-a / long, -b / long];
  });
  const corner = ({ x, y, z, h, slant }: Rib, [u, v]: Point, ahead: number, [nu, nv]: Point): number => {
    const [c, s] = [Math.cos(h), Math.sin(h)];
    return mesher.corner(x - s * u * slant, y + c * u * slant, z + v, c * ahead - s * nu, s * ahead + c * nu, nv);
  };
  /** A wall across the way, facing on along it (`ahead` 1) or back, with the bore left open in it or not. */
  const close = (at: Rib, wall: readonly Point[], ahead: 1 | -1, open: boolean): void => {
    const [shape, bore] = [wall, outline].map((points) => points.map(([u, v]) => new THREE.Vector2(u, v)));
    const solid = new THREE.Shape(shape);
    if (open) solid.holes.push(new THREE.Path(bore));
    const { index, attributes: { position } } = new THREE.ShapeGeometry(solid);
    const numbers = Array.from({ length: position.count }, (_, i) => corner(at, [position.getX(i), position.getY(i)], ahead, [0, 0]));
    // what is on the left of the way is on the right for whoever it faces
    for (let i = 0; i < index!.count; i += 3) {
      const [a, b, c] = [0, 1, 2].map((k) => numbers[index!.getX(i + k)]);
      if (ahead > 0) mesher.triangle(a, b, c);
      else mesher.triangle(a, c, b);
    }
  };
  /** On which side of a way through a piece with a hill of its own the other track lies: 1 for the left, -1 for the right, and 0 if there is none. */
  const besideIn = ({ way: { piece, path } }: Part, at: Rib): number => {
    const other = getDef(piece.def).paths.find((one) => one !== path);
    if (!other) return 0;
    const ends = [0, other.len].map((s) => compose(piece.pose, pathPoseAt(other, s))).map(({ x, y }) => [x - at.x, y - at.y]);
    const [dx, dy] = Math.hypot(...ends[0]) < Math.hypot(...ends[1]) ? ends[0] : ends[1];
    return Math.sign(dy * Math.cos(at.h) - dx * Math.sin(at.h));
  };
  /** The same at an end of such a piece, whose bore may be wide enough for two tracks. */
  const closeHill = (at: Rib, part: Part, ahead: 1 | -1, open: boolean): void => {
    const beside = besideIn(part, at);
    if (!beside) {
      if (!open) close(at, outline, ahead, false);
      return;
    }
    const [a, b] = beside > 0 ? [Math.max(halfWay(part), left + ROUND + 0.6), -41] : [41, -Math.max(halfWay(part), right + ROUND + 0.6)];
    close(at, [[b, -1], [a, -1], [a, 52], [b, 52]], ahead, open);
  };
  /** What lies under the track in it, as far as the middle between two of them. */
  const pave = (places: readonly Rib[], part: Part): void => {
    const beside = besideIn(part, places[0]);
    const [l, r] = [beside > 0 ? halfWay(part) : FLOOR, beside < 0 ? halfWay(part) : FLOOR];
    const edges = places.map((rib) => [corner(rib, [l, 0], 0, [0, 1]), corner(rib, [-r, 0], 0, [0, 1])]);
    for (let k = 1; k < edges.length; k++) mesher.quad(edges[k - 1][1], edges[k][1], edges[k][0], edges[k - 1][0]);
  };

  let ribs: Rib[] = [];
  const line = (): void => {
    const numbers = ribs.map((rib) => outline.map((point, i) => corner(rib, point, 0, inwards[i])));
    const floor = ribs.map((rib) => [corner(rib, outline[0], 0, [0, 1]), corner(rib, outline[outline.length - 1], 0, [0, 1])]);
    for (let k = 1; k < ribs.length; k++) {
      const [a, b] = [numbers[k - 1], numbers[k]];
      for (let i = 1; i < outline.length; i++) mesher.quad(a[i - 1], b[i - 1], b[i], a[i]);
      mesher.quad(floor[k - 1][1], floor[k][1], floor[k][0], floor[k - 1][0]);
    }
    ribs = [];
  };
  parts.forEach((part, i) => {
    const places = ribsOf(part);
    const [gate, end] = [i ? null : gates[0], i < parts.length - 1 ? null : gates[1]];
    const [before, after] = [parts[i - 1], parts[i + 1]];
    // where there is a portal, the bore begins in the plane of that
    const inPlane = (at: Rib, { h }: Gate, out: number): Rib => ({ ...at, h: normAngle(h + out), slant: 1 / Math.max(Math.abs(Math.cos(at.h - h)), 0.5) });
    if (gate) places[0] = inPlane(places[0], gate, Math.PI);
    if (end) places[places.length - 1] = inPlane(places[places.length - 1], end, 0);
    if (hasHill(part)) {
      if (!before && !gate) closeHill(places[0], part, 1, false);
      if (!after && !end) closeHill(places[places.length - 1], part, -1, false);
      pave(places, part);
      return;
    }
    if (before && hasHill(before)) closeHill(places[0], before, -1, true);
    if (after && hasHill(after)) closeHill(places[places.length - 1], after, 1, true);
    const moved = (at: Rib, by: number): Rib => ({ ...at, x: at.x + Math.cos(at.h) * by, y: at.y + Math.sin(at.h) * by });
    if (!before && !gate) {
      places.unshift(moved(places[0], -BEYOND - part.way.beyond));
      close(places[0], outline, 1, false);
    }
    if (!after && !end) {
      places.push(moved(places[places.length - 1], BEYOND + part.way.beyond));
      close(places[places.length - 1], outline, -1, false);
    }
    // two pieces share the place where they meet
    ribs.push(...(ribs.length ? places.slice(1) : places));
    if (!after || hasHill(after)) line();
  });
  return mesher.solid();
}
