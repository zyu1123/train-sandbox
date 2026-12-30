import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

/**
 * What a solid is made up of, as far as that helps to draw it with fewer faces
 * when it is seen from further off: see fewer.ts. Corners go by their numbers.
 */

/**
 * Faces in rows and columns between lines of corners, as they are round a
 * pipe. Each of them has four corners, which count from the upper left one
 * down and round.
 */
export interface Net {
  down: number;
  across: number;
  /** The numbers of the corners that the very first of its faces has. */
  corners: readonly [number, number, number, number];
  /** They are so much larger one row further down, and one column further on. */
  row: number;
  column: number;
}

/** A flat face without holes: its corners in the order in which they go round it. */
export type Ring = readonly number[];

/** Every face of the solid is in one of these. */
export interface Makeup {
  nets: readonly Net[];
  rings: readonly Ring[];
  /** How far any part of it may move, however far off it is. Without this it goes by the size of a speck alone. */
  play?: Play;
  /** For what has neither nets nor rings: faces between some of its corners, which will do instead of all from the first level on. */
  sparse?: readonly number[];
  /** So many times as large as it is it counts when it is to be left out for being too small. */
  weight?: number;
}

/** How far a surface may come out from where it was, and how far it may go in. */
export interface Play {
  out: number;
  in: number;
}

/** Windows and stripes lie on the skin of a car like paper. They would sink into it if it came out any further. */
export const SKIN: Play = { out: 0.03, in: Infinity };
/** They themselves would sink into the skin if they went in any further. */
export const LAID: Play = { out: Infinity, in: 0.04 };
/** What may be the one or the other. */
export const SNUG: Play = { out: SKIN.out, in: LAID.in };

/** A net whose corners are numbered one line after the other, as those of stock solids are. */
export const grid = (first: number, down: number, across: number): Net => ({
  down,
  across,
  corners: [first, first + across + 1, first + across + 2, first + 1],
  row: across + 1,
  column: 1,
});

/**
 * A net in which every face has corners of its own, one row after the other:
 * six of them if its two triangles do not share any. `order` says which of
 * these are the upper left one, the lower left one, the lower right one and
 * the upper right one.
 */
export const cells = (first: number, down: number, across: number, [a, b, c, d]: readonly [number, number, number, number], each = 6): Net => ({
  down,
  across,
  corners: [first + a, first + b, first + c, first + d],
  row: each * across,
  column: each,
});

/** So many numbers, one after the other. */
export const ringFrom = (first: number, count: number): Ring => Array.from({ length: count }, (_, i) => first + i);

const known = new WeakMap<THREE.BufferGeometry, Makeup>();

/** Note down what a solid is made up of that has been made by hand. */
export function madeUp<G extends THREE.BufferGeometry>(solid: G, { nets = [], rings = [], ...others }: Partial<Makeup>): G {
  known.set(solid, { nets, rings, ...others });
  return solid;
}

/** The same with all corners counted from `by`. */
const after = ({ nets, rings }: Makeup, by: number): Pick<Makeup, 'nets' | 'rings'> => ({
  nets: nets.map(({ corners: [a, b, c, d], ...net }) => ({ ...net, corners: [by + a, by + b, by + c, by + d] })),
  rings: rings.map((ring) => ring.map((i) => by + i)),
});

/** Several solids as one, which is known to be made up of all that they are. */
export function fused(...solids: THREE.BufferGeometry[]): THREE.BufferGeometry {
  const all = mergeGeometries(solids);
  const [nets, rings]: [Net[], Ring[]] = [[], []];
  const play = { out: Infinity, in: Infinity };
  let first = 0;
  for (const solid of solids) {
    const own = makeupOf(solid);
    if (!own || own.sparse) return all;
    const moved = after(own, first);
    nets.push(...moved.nets);
    rings.push(...moved.rings);
    first += solid.attributes.position.count;
    play.out = Math.min(play.out, own.play?.out ?? Infinity);
    play.in = Math.min(play.in, own.play?.in ?? Infinity);
  }
  return madeUp(all, { nets, rings, play });
}

/** What a box is, whose six faces have four corners each. */
export const BOX: Makeup = { nets: [], rings: Array.from({ length: 6 }, (_, face) => [0, 2, 3, 1].map((i) => 4 * face + i)) };

type Numbers = Readonly<Record<string, number>>;

/** A stock cylinder. Round each of its ends there is one corner more than sides, the last where the first is, and before them there is one in the middle for each side. */
function cylinder({ radialSegments: sides, heightSegments: rows, openEnded, radiusTop, radiusBottom }: Numbers): Makeup {
  const rings: Ring[] = [];
  let first = (rows + 1) * (sides + 1);
  for (const r of openEnded ? [] : [radiusTop, radiusBottom]) {
    if (r <= 0) continue;
    rings.push(ringFrom(first + sides, sides));
    first += 2 * sides + 1;
  }
  return { nets: [grid(0, rows, sides)], rings };
}

/** The outline that a stock solid has been cut out after, in the order in which three.js goes round it, unless there are holes in it. */
function outlineOf(solid: THREE.BufferGeometry): THREE.Vector2[] | null {
  const { shapes, options, curveSegments = options?.curveSegments ?? 12 } = (solid as THREE.ExtrudeGeometry).parameters as { shapes: THREE.Shape; options?: THREE.ExtrudeGeometryOptions; curveSegments?: number };
  if (Array.isArray(shapes) || shapes.holes.length || options?.bevelEnabled) return null;
  const points = shapes.extractPoints(curveSegments).shape;
  return points.filter((point, i) => point.distanceTo(points[(i + 1) % points.length]) > 1e-8);
}

/**
 * An outline drawn out to a plate. Each triangle has three corners of its own:
 * first those of the two flat sides, then six for each side of the outline,
 * beginning with the last one. A corner that lies on a straight line between
 * its neighbours is in none of the triangles of the flat sides.
 */
function plate(solid: THREE.BufferGeometry): Makeup | null {
  const count = outlineOf(solid)?.length ?? 0;
  const { array, count: corners } = solid.attributes.position;
  const lids = corners - 6 * count;
  if (!count || lids <= 0) return null;
  const known = new Map<string, number>();
  const place = (i: number): string => `${array[3 * i]} ${array[3 * i + 1]} ${array[3 * i + 2]}`;
  for (let i = 0; i < lids; i++) known.set(place(i), i);
  // the first of the six is on the one flat side, and the last on the other
  const rings = [0, 5].map((at) => Array.from({ length: count }, (_, i) => known.get(place(lids + 6 * i + at))).filter((i) => i !== undefined));
  return { nets: [cells(lids, count, 1, [0, 1, 4, 5])], rings };
}

const whole = ({ thetaLength }: Numbers): boolean => thetaLength > 2 * Math.PI - 1e-6;

const STOCK: Readonly<Record<string, (sizes: Numbers) => Makeup | null>> = {
  BoxGeometry: ({ widthSegments, heightSegments, depthSegments }) => (widthSegments * heightSegments * depthSegments === 1 ? BOX : null),
  CylinderGeometry: (sizes) => (whole(sizes) || sizes.openEnded ? cylinder(sizes) : null),
  ConeGeometry: (sizes) => (whole(sizes) ? cylinder({ ...sizes, radiusTop: 0, radiusBottom: sizes.radius }) : null),
  SphereGeometry: ({ heightSegments, widthSegments }) => ({ nets: [grid(0, heightSegments, widthSegments)], rings: [] }),
  TorusGeometry: ({ radialSegments, tubularSegments }) => ({ nets: [grid(0, radialSegments, tubularSegments)], rings: [] }),
  TubeGeometry: ({ radialSegments, tubularSegments }) => ({ nets: [grid(0, tubularSegments, radialSegments)], rings: [] }),
  RingGeometry: ({ phiSegments, thetaSegments }) => ({ nets: [grid(0, phiSegments, thetaSegments)], rings: [] }),
  PlaneGeometry: ({ heightSegments, widthSegments }) => ({ nets: [grid(0, heightSegments, widthSegments)], rings: [] }),
  CapsuleGeometry: ({ capSegments, heightSegments, radialSegments }) => ({ nets: [grid(0, 2 * capSegments + heightSegments, radialSegments)], rings: [] }),
  LatheGeometry: ({ segments, points }) => ({ nets: [grid(0, segments, (points as unknown as readonly unknown[]).length - 1)], rings: [] }),
  CircleGeometry: (sizes) => (whole(sizes) ? { nets: [], rings: [ringFrom(1, sizes.segments)] } : null),
};

/** The same for those that begin with an outline. */
const CUT: Readonly<Record<string, (solid: THREE.BufferGeometry) => Makeup | null>> = {
  ExtrudeGeometry: plate,
  ShapeGeometry: (solid) => {
    const outline = outlineOf(solid);
    return outline && { nets: [], rings: [ringFrom(0, outline.length)] };
  },
};

/** Another solid that looks like one, but for a speck of such a size. */
export interface StandIn {
  from: number;
  solid: THREE.BufferGeometry;
}

const standIns = new WeakMap<THREE.BufferGeometry, readonly StandIn[]>();

/** Give a solid others to stand in for it when it is seen from further off, the finest first: they have corners of their own. */
export function withStandIns<G extends THREE.BufferGeometry>(solid: G, others: readonly StandIn[]): G {
  standIns.set(solid, others);
  return solid;
}

export const standInsOf = (solid: THREE.BufferGeometry): readonly StandIn[] => standIns.get(solid) ?? [];

/** What a solid is made up of. Null if nothing is known about it but its faces. */
export function makeupOf(solid: THREE.BufferGeometry): Makeup | null {
  const own = known.get(solid);
  if (own) return own;
  const { parameters } = solid as THREE.BufferGeometry & { parameters?: Numbers };
  if (!parameters) return null;
  return CUT[solid.type]?.(solid) ?? (solid.index && STOCK[solid.type]?.(parameters)) ?? null;
}
