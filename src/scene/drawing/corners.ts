/**
 * What the corners of a finished model carry besides where they are. There are
 * hundreds of thousands of them on a table, so it is written down as small as
 * it can be without anybody seeing it: how much a corner faces along each axis
 * in a byte, for a picture has no more room for that either (see ink.ts), and
 * where on a sheet it is in two bytes each way, which is less than a pixel.
 * Where nothing at all is drawn on a model, it does not say so for every corner.
 */

const BYTE = 127;
const WORD = 32767;

/** Which way each of the corners faces: three numbers to each become four, as a card reads them four at a time. The last one is nothing. */
export function facings(normals: ArrayLike<number>): Int8Array<ArrayBuffer> {
  const small = new Int8Array((normals.length / 3) * 4);
  for (let from = 0, to = 0; from < normals.length; from += 3, to += 4) {
    for (let k = 0; k < 3; k++) small[to + k] = Math.round(normals[from + k] * BYTE);
  }
  return small;
}

/** The same the other way round. */
export function unfolded(facing: ArrayLike<number>): Float32Array<ArrayBuffer> {
  const normals = new Float32Array((facing.length / 4) * 3);
  for (let from = 0, to = 0; from < facing.length; from += 4, to += 3) {
    for (let k = 0; k < 3; k++) normals[to + k] = facing[from + k] / BYTE;
  }
  return normals;
}

/** What a corner has instead of a place on a sheet if nothing is drawn there. */
export const NOWHERE = -1;

/** Where on a sheet each of the corners is, as parts of it. Nothing lies beyond its edge. */
export function spots(uvs: ArrayLike<number>): Int16Array<ArrayBuffer> {
  const small = new Int16Array(uvs.length);
  for (let i = 0; i < uvs.length; i++) small[i] = Math.round(Math.max(NOWHERE, Math.min(uvs[i], 1)) * WORD);
  return small;
}

/** Is there anything drawn on any of them? */
export const isDrawnOn = (small: Int16Array): boolean => small.some((part) => part !== NOWHERE * WORD);
