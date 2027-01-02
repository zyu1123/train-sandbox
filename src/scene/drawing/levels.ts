import * as THREE from 'three';
import type { Faces, Part } from './fewer';

/**
 * A model is drawn with the fewer faces the further off it is. All its levels
 * share the same corners. Their faces lie one after the other in one list, so
 * that a level is no more than a stretch of that.
 */

/** Millimetres that a pixel may take in at the least for each of the levels that there can be. */
const SPECKS = [0.5, 0.7, 1, 1.4, 2, 2.8, 4, 5.6, 8];
/** A level is worth having if it has this part of the faces of the one before it, or less. */
const WORTH = 0.75;
/** What throws a shadow is drawn as if pixels were this large: those of the shadows are not much smaller. */
const SHADE_SPECK = 1;
/** What is drawn in one way already goes on like that until pixels are this much too small for it, or it would change for every little step of the camera. */
const HOLD = 1.1;

/** Where in the list of faces something is. */
interface Stretch {
  start: number;
  count: number;
}

/** The faces of a model, level by level, and those that throw its shadow. */
export interface Arranged {
  faces: Uint32Array;
  levels: (Stretch & { speck: number })[];
  shade: Stretch;
}

/** All the faces of a model, first those that are to be seen from near by. */
export function arrange(parts: readonly { part: Part; casts: boolean }[]): Arranged {
  const all: Faces[] = [];
  let end = 0;
  const add = (list: readonly Faces[]): Stretch => {
    const start = end;
    for (const some of list) {
      all.push(some);
      end += some.length;
    }
    return { start, count: end - start };
  };
  const levels = [{ speck: 0, ...add(parts.map(({ part }) => part.at(0))) }];
  for (const speck of SPECKS) {
    const list = parts.map(({ part }) => part.at(speck));
    const count = list.reduce((sum, { length }) => sum + length, 0);
    if (count <= WORTH * levels[levels.length - 1].count) levels.push({ speck, ...add(list) });
  }
  const shade = add(parts.filter(({ casts }) => casts).map(({ part }) => part.at(SHADE_SPECK)));
  const faces = new Uint32Array(end);
  let at = 0;
  for (const some of all) {
    faces.set(some, at);
    at += some.length;
  }
  return { faces, levels, shade };
}

/** One of the ways in which a model can be drawn. */
export interface Level {
  /** It will do where a pixel takes in so many millimetres of the model. */
  speck: number;
  geometry: THREE.BufferGeometry;
  triangles: number;
}

/** A model as it is drawn, the finest way first, and what throws its shadow. */
export interface Levels {
  list: readonly Level[];
  shade: Level;
}

const known = new WeakMap<THREE.BufferGeometry, Levels>();

/** Another list of faces between the same corners. It goes when they do. */
function stretchOf(geometry: THREE.BufferGeometry, { start, count }: Stretch): THREE.BufferGeometry {
  const g = new THREE.BufferGeometry();
  for (const [name, attribute] of Object.entries(geometry.attributes)) g.setAttribute(name, attribute);
  g.setIndex(geometry.index);
  g.setDrawRange(start, count);
  g.boundingSphere = geometry.boundingSphere;
  g.boundingBox = geometry.boundingBox;
  geometry.addEventListener('dispose', () => g.dispose());
  return g;
}

/** Tell the levels of a finished model, whose first one it is by itself. */
export function levelled(geometry: THREE.BufferGeometry, { levels: [first, ...others], shade }: Omit<Arranged, 'faces'>): THREE.BufferGeometry {
  geometry.setDrawRange(first.start, first.count);
  if (!geometry.boundingSphere) geometry.computeBoundingSphere();
  const level = (stretch: Stretch, speck: number): Level => ({ speck, geometry: stretchOf(geometry, stretch), triangles: stretch.count / 3 });
  const levels = { list: [{ speck: 0, geometry, triangles: first.count / 3 }, ...others.map((other) => level(other, other.speck))], shade: level(shade, SHADE_SPECK) };
  for (const { geometry: one } of [...levels.list, levels.shade]) known.set(one, levels);
  return geometry;
}

/** Which of these levels will do where a pixel takes in so many millimetres, if it has been this one `before`. */
export function levelFor(list: readonly Level[], speck: number, before = 0): number {
  let at = Math.min(before, list.length - 1);
  while (at > 0 && list[at].speck > HOLD * speck) at--;
  while (at + 1 < list.length && list[at + 1].speck <= speck) at++;
  return at;
}

/** The levels of a model, whichever of them this is. There is only one if nobody has told them. */
export function levelsOf(geometry: THREE.BufferGeometry): Levels {
  let levels = known.get(geometry);
  if (!levels) {
    const count = Math.min(geometry.index?.count ?? geometry.attributes.position.count, geometry.drawRange.count);
    const only = { speck: 0, geometry, triangles: count / 3 };
    known.set(geometry, (levels = { list: [only], shade: only }));
  }
  return levels;
}
