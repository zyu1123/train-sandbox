import * as THREE from 'three';
import { NOWHERE, facings, isDrawnOn, spots, unfolded } from './corners';

/** The order of its corners. Stock solids have one, and most of the hand-made ones do not: there it is one after the other. */
export function orderOf({ index, attributes }: THREE.BufferGeometry): THREE.BufferAttribute {
  if (index) return index;
  const order = new Uint32Array(attributes.position.count);
  for (let i = 0; i < order.length; i++) order[i] = i;
  return new THREE.BufferAttribute(order, 1);
}

/** One of the things that corners have on them, such as where they are, as whole numbers: so many of them to each corner. */
interface Words {
  words: Uint32Array;
  each: number;
}

/**
 * Numbers the corners anew as they come in an order, those that are alike in
 * everything as one. The order is changed to the new numbers. Returns for each
 * of these a corner that has it.
 */
function renumber(order: Uint32Array, lists: readonly Words[], corners: number): Uint32Array {
  let size = 2;
  while (size < corners * 2) size *= 2;
  /** The first corner of each sort that has been met, wherever its hash and those before it have left room. */
  const met = new Int32Array(size).fill(-1);
  const numbers = new Int32Array(corners).fill(-1);
  const kept = new Uint32Array(corners);
  let count = 0;
  const alike = (a: number, b: number): boolean => {
    for (const { words, each } of lists) for (let k = 0; k < each; k++) if (words[a * each + k] !== words[b * each + k]) return false;
    return true;
  };
  for (let n = 0; n < order.length; n++) {
    const i = order[n];
    if (numbers[i] < 0) {
      let hash = 0;
      for (const { words, each } of lists) {
        for (let k = i * each; k < (i + 1) * each; k++) {
          hash = Math.imul(hash ^ words[k], 0x9e3779b1);
          hash ^= hash >>> 16;
        }
      }
      let at = hash & (size - 1);
      while (met[at] >= 0 && !alike(met[at], i)) at = (at + 1) & (size - 1);
      if (met[at] < 0) {
        met[at] = i;
        kept[count] = i;
        numbers[i] = count++;
      } else numbers[i] = numbers[met[at]];
    }
    order[n] = numbers[i];
  }
  return kept.subarray(0, count);
}

/** All the corners of several solids, one solid after the other: where they are, which way they face, and the number of the first corner of each solid. */
type Pick = (corners: { position: ArrayLike<number>; normal: ArrayLike<number> }, first: readonly number[]) => Uint32Array;

/** What is written down smaller than it comes, by its name. */
const SMALLER: Readonly<Record<string, { write: typeof facings | typeof spots; each: number }>> = { normal: { write: facings, each: 4 }, uv: { write: spots, each: 2 } };

/** One of the things on the corners of all these solids, as a finished model has it. Some of them may have been finished before. */
function gathered(solids: readonly THREE.BufferGeometry[], name: string, corners: number) {
  const { itemSize, normalized } = solids.find(({ attributes }) => name in attributes)!.attributes[name];
  const smaller = SMALLER[name];
  const each = smaller?.each ?? itemSize;
  const lists = solids.map(({ attributes: { position, [name]: own } }) => {
    const { array, normalized: isFinished } = own ?? { array: new Float32Array(position.count * itemSize).fill(NOWHERE), normalized: false };
    return smaller && !isFinished ? smaller.write(array) : array;
  });
  const all = new (lists[0].constructor as typeof Float32Array)(corners * each);
  let at = 0;
  for (const list of lists) {
    all.set(list, at);
    at += list.length;
  }
  // minus nought is written in another way, and is the same
  if (all instanceof Float32Array) for (let i = 0; i < all.length; i++) if (all[i] === 0) all[i] = 0;
  return { name, all, itemSize: each, normalized: normalized || !!smaller, words: new Uint32Array(all.buffer), each: (each * all.BYTES_PER_ELEMENT) / 4 };
}

/** Which way all the corners of these solids face, in full. */
function facing(solids: readonly THREE.BufferGeometry[], corners: number): Float32Array {
  const all = new Float32Array(corners * 3);
  let at = 0;
  for (const { attributes: { normal: { array, normalized } } } of solids) {
    const own = normalized ? unfolded(array) : array;
    all.set(own, at);
    at += own.length;
  }
  return all;
}

/**
 * Solids made into one. All of them have the same things on their corners.
 * Corners that are alike in everything become one as well: where faces run
 * smoothly into each other, a card would otherwise work out the same corner
 * again for each of the faces that meet there. All the faces are taken over,
 * unless `pick` says which there are to be.
 */
export function joined(solids: readonly THREE.BufferGeometry[], pick?: Pick): THREE.BufferGeometry {
  const sum = (count: (solid: THREE.BufferGeometry) => number): number => solids.reduce((all, solid) => all + count(solid), 0);
  const corners = sum(({ attributes }) => attributes.position.count);
  // of a solid on which nothing is drawn it is not said where on a sheet it is
  const names = [...new Set(solids.flatMap(({ attributes }) => Object.keys(attributes)))];
  const parts = names.map((name) => gathered(solids, name, corners)).filter(({ name, all }) => name !== 'uv' || isDrawnOn(all as unknown as Int16Array));
  let count = 0;
  const first = solids.map(({ attributes }) => (count += attributes.position.count) - attributes.position.count);
  let order: Uint32Array;
  if (pick) order = pick({ position: parts.find(({ name }) => name === 'position')!.all, normal: facing(solids, corners) }, first);
  else {
    order = new Uint32Array(sum(({ index }) => index!.count));
    let at = 0;
    for (const [i, { index }] of solids.entries()) for (const corner of index!.array) order[at++] = first[i] + corner;
  }

  const kept = renumber(order, parts, corners);
  const g = new THREE.BufferGeometry();
  for (const { name, all, itemSize, normalized, words, each } of parts) {
    const few = new (all.constructor as typeof Float32Array)(kept.length * itemSize);
    const into = new Uint32Array(few.buffer);
    kept.forEach((corner, i) => {
      for (let k = 0; k < each; k++) into[i * each + k] = words[corner * each + k];
    });
    g.setAttribute(name, new THREE.BufferAttribute(few, itemSize, normalized));
  }
  return g.setIndex(new THREE.BufferAttribute(kept.length > 65535 ? order : Uint16Array.from(order), 1));
}
