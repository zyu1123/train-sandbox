import type * as THREE from 'three';
import { type Livery, isEngine } from '../../data/trains';
import type { BogieStyle, Car } from './kit';

/** Where smoke or steam leaves a vehicle, in its own frame. */
export interface Stack {
  /** The chimney of a steam engine, the exhaust of a diesel, or the cocks that let the water out of cold cylinders. */
  kind: 'steam' | 'diesel' | 'cocks';
  at: [x: number, y: number, z: number];
  /** Millimetres that a steam engine goes from one beat of its exhaust to the next: a quarter of the way round a driving wheel. */
  beat?: number;
  /** How thick the smoke of a diesel is, as a multiple of what is usual. */
  thick?: number;
}

/** How the vehicles of a type are built and what they run on, for each of the kinds that the type's units name. */
export interface Stock {
  body(kind: string, livery: Livery): THREE.Group;
  /** The kinds that have the same drawings on them as another one, which is named here: what tells them apart is on the roof or under the floor. */
  alike?: Readonly<Record<string, string>>;
  /** The kind that looks like this one and takes less work, as what is behind its windows is only drawn. Null if there is none. */
  drawn?(kind: string): string | null;
  /** The front bogie, the rear bogie, then any other trucks. Null where the wheels belong to the body. */
  trucks(kind: string, liveryId: string): (BogieStyle | null)[];
  /** Where a body has wheels and rods of its own: what puts them where they are after so many millimetres of travel. */
  gear?(kind: string, body: THREE.Object3D): ((travelled: number) => void) | undefined;
  /** And how far ahead of the middle of the body each of those axles is. */
  axles?(kind: string): number[];
  /** The chimneys and exhausts of a vehicle that has any. */
  stacks?(kind: string): Stack[];
}

/** A type whose vehicles are all built by one function and run on one kind of bogie. */
export const set = (build: (kind: string, livery: Livery) => Car, bogie: BogieStyle, alike?: Stock['alike']): Stock => ({
  body: (kind, livery) => build(kind, livery).body(),
  alike,
  trucks: () => [bogie, bogie],
});

/** An engine on trucks of its own. */
export const engine = (build: (livery: Livery) => Car, under: BogieStyle[]): Stock => ({ body: (_kind, livery) => build(livery).body(), trucks: () => under });

/** The same engine with something to pull, and what that runs on. */
export const pulling = (first: Stock, load: (kind: string, livery: Livery) => Car, under: (kind: string) => BogieStyle): Stock => ({
  ...first,
  body: (kind, livery) => (isEngine(kind) ? first.body(kind, livery) : load(kind, livery).body()),
  trucks: (kind, liveryId) => (isEngine(kind) ? first.trucks(kind, liveryId) : [under(kind), under(kind)]),
  // only the engine has exhausts
  stacks: (kind) => (isEngine(kind) ? (first.stacks?.(kind) ?? []) : []),
});

/** The exhausts of a diesel, which are the same on every trip of the engine. */
export const fumes = (at: (kind: string) => Stack['at'][], thick?: number) => (kind: string): Stack[] => at(kind).map((spot) => ({ kind: 'diesel', at: spot, thick }));

/** The chimney of a steam engine, and the drain cocks of its two cylinders. */
export const steam = (chimney: Stack['at'], beat: number, [x, y, z]: Stack['at']) => (kind: string): Stack[] =>
  kind === 'engine'
    ? [{ kind: 'steam', at: chimney, beat }, { kind: 'cocks', at: [x, y, z] }, { kind: 'cocks', at: [x, y, -z] }]
    : [];
