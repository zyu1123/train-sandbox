/**
 * A model that somebody has brought along, as it comes out of a file: faces
 * with three corners each, and nothing else that could be relied on. Later on
 * its x runs to its front, y up from what it stands on, and z to its right,
 * and it is measured in model millimetres.
 */
export interface Soup {
  /** Three numbers to a corner. */
  position: Float32Array<ArrayBuffer>;
  normal: Float32Array<ArrayBuffer>;
  /** Four bytes to a corner: its colour, and what it is made of. */
  paint: Uint8Array<ArrayBuffer>;
  /** Where on the sheet with all the pictures a corner is, two numbers to each, or less than nought if it is nowhere on it. Null if there is no such sheet. */
  uv: Float32Array<ArrayBuffer> | null;
  /** Three corners to a face. */
  order: Uint32Array<ArrayBuffer>;
}

/** What something can be made of that matters to the pen or at night. */
export const STUFF = { plain: 0, glass: 1, lamp: 2, leaves: 3 } as const;
/** To the number for glass there is added so many times this who lives behind it, from 0 to 3. */
export const HOME = 8;

export const facesIn = ({ order }: Soup): number => order.length / 3;

export interface Bounds {
  min: [x: number, y: number, z: number];
  max: [x: number, y: number, z: number];
}

const NOTHING = (): Bounds => ({ min: [Infinity, Infinity, Infinity], max: [-Infinity, -Infinity, -Infinity] });

/** How far those corners reach that belong to a face, or to one of these faces. */
export function boundsOf({ position, order }: Soup, faces?: ArrayLike<number>): Bounds {
  const bounds = NOTHING();
  const take = (corner: number): void => {
    for (let k = 0; k < 3; k++) {
      const v = position[3 * corner + k];
      if (v < bounds.min[k]) bounds.min[k] = v;
      if (v > bounds.max[k]) bounds.max[k] = v;
    }
  };
  if (faces) for (let i = 0; i < faces.length; i++) for (let k = 0; k < 3; k++) take(order[3 * faces[i] + k]);
  else for (let i = 0; i < order.length; i++) take(order[i]);
  return bounds;
}

/** Three rows of three numbers: how a model is turned, and made larger or smaller. */
export type Turn = readonly [number, number, number, number, number, number, number, number, number];
export const AS_IT_IS: Turn = [1, 0, 0, 0, 1, 0, 0, 0, 1];

/** First the one, then the other. */
export const both = (a: Turn, b: Turn): Turn => Array.from({ length: 9 }, (_, i) => [0, 1, 2].reduce((sum, k) => sum + b[3 * Math.floor(i / 3) + k] * a[3 * k + (i % 3)], 0)) as unknown as Turn;

/** A quarter turn to the left as seen from above, over its front, and over its side. */
export const QUARTER: Readonly<Record<'round' | 'over' | 'aside', Turn>> = {
  round: [0, 0, 1, 0, 1, 0, -1, 0, 0],
  over: [0, -1, 0, 1, 0, 0, 0, 0, 1],
  aside: [1, 0, 0, 0, 0, -1, 0, 1, 0],
};

/** The same model turned like that, `size` times as large, and moved by so much afterwards. */
export function moved(soup: Soup, turn: Turn, size = 1, [dx, dy, dz]: readonly [number, number, number] = [0, 0, 0]): Soup {
  const { position, normal } = soup;
  const [at, facing] = [new Float32Array(position.length), new Float32Array(normal.length)];
  for (let i = 0; i < position.length; i += 3) {
    for (let k = 0; k < 3; k++) {
      const [a, b, c] = [turn[3 * k], turn[3 * k + 1], turn[3 * k + 2]];
      at[i + k] = (a * position[i] + b * position[i + 1] + c * position[i + 2]) * size;
      facing[i + k] = a * normal[i] + b * normal[i + 1] + c * normal[i + 2];
    }
    at[i] += dx;
    at[i + 1] += dy;
    at[i + 2] += dz;
  }
  return { ...soup, position: at, normal: facing };
}

/** What there is of a list, so much to a corner, for these corners only. */
export const keeping = (kept: readonly number[]) => <T extends Float32Array | Uint8Array>(from: T, each: number): T => {
  const to = new (from.constructor as new (length: number) => T)(kept.length * each);
  kept.forEach((corner, i) => {
    for (let k = 0; k < each; k++) to[i * each + k] = from[corner * each + k];
  });
  return to;
};

/** Only these faces of it, with no more corners than they need. */
export function pickedFrom({ position, normal, paint, uv, order }: Soup, faces: ArrayLike<number>): Soup {
  const numbers = new Int32Array(position.length / 3).fill(-1);
  const kept: number[] = [];
  const few = new Uint32Array(3 * faces.length);
  for (let i = 0; i < faces.length; i++) {
    for (let k = 0; k < 3; k++) {
      const corner = order[3 * faces[i] + k];
      if (numbers[corner] < 0) numbers[corner] = kept.push(corner) - 1;
      few[3 * i + k] = numbers[corner];
    }
  }
  const take = keeping(kept);
  return { position: take(position, 3), normal: take(normal, 3), paint: take(paint, 4), uv: uv && take(uv, 2), order: few };
}

/** Several of them as one. */
export function together(soups: readonly Soup[]): Soup {
  const sum = (count: (soup: Soup) => number): number => soups.reduce((all, soup) => all + count(soup), 0);
  const corners = sum(({ position }) => position.length / 3);
  const all: Soup = {
    position: new Float32Array(3 * corners),
    normal: new Float32Array(3 * corners),
    paint: new Uint8Array(4 * corners),
    uv: soups.some(({ uv }) => uv) ? new Float32Array(2 * corners).fill(-1) : null,
    order: new Uint32Array(sum(({ order }) => order.length)),
  };
  let [corner, at] = [0, 0];
  for (const { position, normal, paint, uv, order } of soups) {
    all.position.set(position, 3 * corner);
    all.normal.set(normal, 3 * corner);
    all.paint.set(paint, 4 * corner);
    if (uv) all.uv!.set(uv, 2 * corner);
    for (let i = 0; i < order.length; i++) all.order[at + i] = order[i] + corner;
    corner += position.length / 3;
    at += order.length;
  }
  return all;
}

/**
 * Numbers the places at which there are corners, those that are as good as
 * the same as one: in most files a corner is there once for every face that
 * meets there. Returns the number of the place for every corner, and how many
 * places there are.
 */
export function places({ position }: Pick<Soup, 'position'>, near: number): { of: Uint32Array; count: number } {
  const corners = position.length / 3;
  const of = new Uint32Array(corners);
  const known = new Map<string, number>();
  const key = (i: number): string => `${Math.round(position[3 * i] / near)},${Math.round(position[3 * i + 1] / near)},${Math.round(position[3 * i + 2] / near)}`;
  for (let i = 0; i < corners; i++) {
    const name = key(i);
    let place = known.get(name);
    if (place === undefined) known.set(name, (place = known.size));
    of[i] = place;
  }
  return { of, count: known.size };
}

/** The faces in groups that hang together at the places given, each group as the numbers of its faces: a wheel, a lamp, the shell of a body. */
export function pieces({ order }: Soup, { of, count }: ReturnType<typeof places>): Uint32Array[] {
  const parents = Uint32Array.from({ length: count }, (_, i) => i);
  const root = (i: number): number => {
    while (parents[i] !== i) i = parents[i] = parents[parents[i]];
    return i;
  };
  for (let i = 0; i < order.length; i += 3) {
    const [a, b, c] = [root(of[order[i]]), root(of[order[i + 1]]), root(of[order[i + 2]])];
    parents[b] = a;
    parents[root(c)] = a;
  }
  const groups = new Map<number, number[]>();
  for (let i = 0; i < order.length; i += 3) {
    const own = root(of[order[i]]);
    const group = groups.get(own);
    if (group) group.push(i / 3);
    else groups.set(own, [i / 3]);
  }
  return [...groups.values()].map((group) => Uint32Array.from(group));
}

/** Corners that are alike in everything as one, and none that belongs to no face. */
export function welded({ position, normal, paint, uv, order }: Soup): Soup {
  const corners = position.length / 3;
  const words = [new Uint32Array(position.buffer, position.byteOffset, position.length), new Uint32Array(paint.buffer.slice(paint.byteOffset, paint.byteOffset + paint.byteLength))];
  // what two corners differ in by less than anybody could see is the same to them
  const facing = Int32Array.from(normal, (v) => Math.round(v * 127));
  const spots = uv && Int32Array.from(uv, (v) => Math.round(v * 32767));
  const lists: [ArrayLike<number>, number][] = [[words[0], 3], [words[1], 1], [facing, 3], ...(spots ? ([[spots, 2]] as [ArrayLike<number>, number][]) : [])];
  let size = 2;
  while (size < corners * 2) size *= 2;
  const met = new Int32Array(size).fill(-1);
  const numbers = new Int32Array(corners).fill(-1);
  const kept: number[] = [];
  const isSame = (a: number, b: number): boolean => lists.every(([list, each]) => Array.from({ length: each }, (_, k) => k).every((k) => list[a * each + k] === list[b * each + k]));
  const next = new Uint32Array(order.length);
  for (let n = 0; n < order.length; n++) {
    const corner = order[n];
    if (numbers[corner] < 0) {
      let hash = 0;
      for (const [list, each] of lists) {
        for (let k = corner * each; k < (corner + 1) * each; k++) {
          hash = Math.imul(hash ^ list[k], 0x9e3779b1);
          hash ^= hash >>> 16;
        }
      }
      let at = hash & (size - 1);
      while (met[at] >= 0 && !isSame(met[at], corner)) at = (at + 1) & (size - 1);
      if (met[at] < 0) {
        met[at] = corner;
        numbers[corner] = kept.push(corner) - 1;
      } else numbers[corner] = numbers[met[at]];
    }
    next[n] = numbers[corner];
  }
  const take = keeping(kept);
  return { position: take(position, 3), normal: take(normal, 3), paint: take(paint, 4), uv: uv && take(uv, 2), order: next };
}
