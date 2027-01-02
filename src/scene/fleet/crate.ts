import * as THREE from 'three';
import { attribute } from '../drawing/attribute';
import { type Figures, sheetOf, solidMesh } from '../drawing/build';
import { INK } from '../drawing/ink';
import { type Arranged, levelled, levelsOf } from '../drawing/levels';
import { printOf } from '../drawing/print';
import { type Drawn, Sheet } from '../drawing/sheets';
import { lens } from '../trains/kit';

/** The body of a vehicle on its way from where it has been made to the page. There is nothing in it but numbers. */
export interface Crate {
  solids: Solid[];
  parts: Part[];
  /** The numbers on it. */
  figures?: Figures[];
  /** What is drawn on it, and how many pixels to a millimetre there are in that. */
  drawn: (Drawn & { density: number }) | null;
}

type Numbers = Float32Array<ArrayBuffer> | Int8Array<ArrayBuffer> | Uint8Array<ArrayBuffer> | Int16Array<ArrayBuffer> | Uint16Array<ArrayBuffer> | Uint32Array<ArrayBuffer>;

interface Solid {
  corners: { name: string; numbers: Numbers; each: number; normalized: boolean }[];
  order: Numbers;
  /** Null if there is only one way to draw it. */
  levels: Omit<Arranged, 'faces'> | null;
  round: [x: number, y: number, z: number, r: number];
  /** From where to where it goes, which nobody can find out once its numbers are on the graphics card. */
  box: readonly [least: readonly number[], most: readonly number[]];
}

/** One of the things that a body consists of: a solid, which may be there more than once, and where that is. */
interface Part {
  name: string;
  solid: number;
  wears: 'ink' | 'drawing' | 'lens';
  at: [x: number, y: number, z: number];
  isHidden: boolean;
  /** What has to be known to move it: see trains/kit/moving.ts. */
  turn?: readonly number[];
  /** Where the shine of a lamp comes from that is made of rows of small ones. */
  rows?: readonly (readonly [x: number, y: number, z: number])[];
}

const stretchOf = ({ drawRange: { start, count } }: THREE.BufferGeometry): { start: number; count: number } => ({ start, count });

function packedSolid(geometry: THREE.BufferGeometry): Solid {
  const { list, shade } = levelsOf(geometry);
  if (!geometry.boundingSphere) geometry.computeBoundingSphere();
  if (!geometry.boundingBox) geometry.computeBoundingBox();
  const { min, max } = geometry.boundingBox!;
  const { center: { x, y, z }, radius } = geometry.boundingSphere!;
  return {
    // whoever has made it may still need it for others
    corners: Object.entries(geometry.attributes).map(([name, { array, itemSize, normalized }]) => ({ name, numbers: array.slice() as Numbers, each: itemSize, normalized })),
    order: geometry.index!.array.slice() as Numbers,
    levels: shade === list[0] ? null : { levels: list.map(({ speck, geometry: one }) => ({ speck, ...stretchOf(one) })), shade: stretchOf(shade.geometry) },
    round: [x, y, z, radius],
    box: [min.toArray(), max.toArray()],
  };
}

/** Pack up a body. What is drawn on it can be left out if they have that already where it goes. */
export function packed(body: THREE.Object3D, isDrawn: boolean): Crate {
  const meshes = body.children as THREE.Mesh<THREE.BufferGeometry, THREE.Material>[];
  const solids = [...new Set(meshes.map(({ geometry }) => geometry))];
  const sheet = sheetOf(body);
  const parts = meshes.map(({ name, geometry, material, position: { x, y, z }, userData }): Part => ({
    name,
    solid: solids.indexOf(geometry),
    wears: material === INK ? 'ink' : material === sheet?.material ? 'drawing' : 'lens',
    at: [x, y, z],
    isHidden: !!userData.hidden,
    ...(userData.turn && { turn: userData.turn as number[] }),
    ...(userData.rows && { rows: userData.lamps as [number, number, number][] }),
  }));
  const figures = body.userData.figures as Figures[] | undefined;
  return { solids: solids.map(packedSolid), parts, ...(figures && { figures }), drawn: sheet && isDrawn ? { size: sheet.size, small: printOf(sheet.canvas!, 4), density: sheet.density } : null };
}

/** All that need not be copied when a crate is sent. */
export const contentsOf = ({ solids, drawn }: Crate): ArrayBuffer[] => [
  ...solids.flatMap(({ corners, order }) => [order.buffer, ...corners.map(({ numbers }) => numbers.buffer)]),
  ...(drawn ? [drawn.small.pixels.buffer] : []),
];

/** Bytes that there are in it, which is what a body takes up on the graphics card. Here nothing stays of it. */
export const bytesIn = (crate: Crate): number => contentsOf(crate).reduce((sum, { byteLength }) => sum + byteLength, 0);

function solidOf({ corners, order, levels, round: [x, y, z, r], box: [least, most] }: Solid): THREE.BufferGeometry {
  const geometry = new THREE.BufferGeometry();
  for (const { name, numbers, each, normalized } of corners) geometry.setAttribute(name, attribute(numbers, each, normalized));
  geometry.setIndex(attribute(order, 1));
  geometry.boundingSphere = new THREE.Sphere(new THREE.Vector3(x, y, z), r);
  geometry.boundingBox = new THREE.Box3(new THREE.Vector3(...least), new THREE.Vector3(...most));
  return levels ? levelled(geometry, levels) : geometry;
}

/** The body that is in a crate. `theirs` is a sheet that there is already with the same drawings on it. */
export function unpacked({ solids, parts, figures, drawn }: Crate, theirs: Sheet | null): { model: THREE.Group; sheet: Sheet | null } {
  const sheet = theirs ?? (drawn && new Sheet(drawn, drawn.density));
  const geometries = solids.map(solidOf);
  const model = new THREE.Group();
  if (figures) model.userData.figures = figures;
  for (const { name, solid, wears, at, isHidden, turn, rows } of parts) {
    const { [solid]: geometry } = geometries;
    const mesh = wears === 'lens' ? lens(name, geometry, isHidden, rows?.map((one) => new THREE.Vector3(...one))) : solidMesh(geometry, wears === 'ink' ? INK : sheet!.material);
    mesh.name = name;
    if (wears !== 'lens') mesh.visible = !isHidden;
    mesh.position.set(...at);
    if (turn) mesh.userData.turn = turn;
    model.add(mesh);
  }
  return { model, sheet };
}
