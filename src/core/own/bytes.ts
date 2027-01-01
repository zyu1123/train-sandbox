/**
 * How an own model is written down: words first, as JSON, and then all the
 * long lists of numbers that there are among them. In their places the words
 * say where in the file each of them is.
 */

export type Numbers = Float32Array<ArrayBuffer> | Int8Array<ArrayBuffer> | Uint8Array<ArrayBuffer> | Int16Array<ArrayBuffer> | Uint16Array<ArrayBuffer> | Uint32Array<ArrayBuffer>;

const KINDS = { f4: Float32Array, i1: Int8Array, u1: Uint8Array, i2: Int16Array, u2: Uint16Array, u4: Uint32Array } as const;
type Kind = keyof typeof KINDS;

/** What the file of a model begins with. */
export const MARK = 'TSMODEL1';
/** After it comes how long the words are. */
const WORDS_AT = MARK.length + 4;
const evened = (length: number): number => Math.ceil(length / 4) * 4;

export function toBytes(what: object): Uint8Array<ArrayBuffer> {
  const lists: Numbers[] = [];
  let end = 0;
  const words = new TextEncoder().encode(
    JSON.stringify(what, (_, value: unknown) => {
      if (!ArrayBuffer.isView(value)) return value;
      const list = value as Numbers;
      const [kind] = Object.entries(KINDS).find(([, type]) => list instanceof type)!;
      const place = { $: [kind, end, list.length] };
      lists.push(list);
      end = evened(end + list.byteLength);
      return place;
    }),
  );
  const start = evened(WORDS_AT + words.length);
  const bytes = new Uint8Array(start + end);
  bytes.set(new TextEncoder().encode(MARK));
  new DataView(bytes.buffer).setUint32(MARK.length, words.length, true);
  bytes.set(words, WORDS_AT);
  let at = start;
  for (const list of lists) {
    bytes.set(new Uint8Array(list.buffer, list.byteOffset, list.byteLength), at);
    at = evened(at + list.byteLength);
  }
  return bytes;
}

/** The words of a file as they are written there, or null if it is none. The first part of a file will do, if they are in there. */
export function wordsIn(bytes: Uint8Array): string | null {
  if (bytes.length < WORDS_AT || new TextDecoder().decode(bytes.subarray(0, MARK.length)) !== MARK) return null;
  const length = new DataView(bytes.buffer, bytes.byteOffset).getUint32(MARK.length, true);
  if (WORDS_AT + length > bytes.length) return null;
  return new TextDecoder().decode(bytes.subarray(WORDS_AT, WORDS_AT + length));
}

/** All that is in a file, with its lists where they belong, or null if it is damaged. */
export function fromBytes(bytes: Uint8Array<ArrayBuffer>): unknown {
  const words = wordsIn(bytes);
  if (words === null) return null;
  // lists of numbers have to begin where four bytes do
  const own = bytes.byteOffset % 4 ? bytes.slice() : bytes;
  const start = own.byteOffset + evened(WORDS_AT + new TextEncoder().encode(words).length);
  try {
    return JSON.parse(words, (_, value: unknown) => {
      const place = (value as { $?: unknown } | null)?.$;
      if (!Array.isArray(place)) return value;
      const [kind, at, length] = place as [Kind, number, number];
      if (start + at + length * KINDS[kind].BYTES_PER_ELEMENT > own.byteOffset + own.byteLength) throw new RangeError('there is a part missing');
      return new KINDS[kind](own.buffer, start + at, length);
    }) as unknown;
  } catch {
    return null;
  }
}
