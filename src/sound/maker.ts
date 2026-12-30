import { make } from './sounds';
import type { Samples } from './tape';

/** One of the sounds, as it is handed over, or nothing if there is nothing left to do. */
export type Made = readonly [key: string, sides: Samples[]] | null;

/**
 * This runs beside the page, which never stands still for it. It is handed a
 * list of what to make, makes one after the other, and hands each over as soon
 * as it is done. A new list takes the place of what is left of the old one.
 */
let list: string[] = [];
let isAtIt = false;

onmessage = ({ data }: MessageEvent<string[]>) => {
  list = data;
  if (!isAtIt) goOn();
};

function goOn(): void {
  const key = list.shift();
  isAtIt = key !== undefined;
  if (key === undefined) return postMessage(null satisfies Made);
  const sides = make(key);
  postMessage([key, sides] satisfies Made, { transfer: sides.map(({ buffer }) => buffer) });
  // in between it hears whether something else has become more important
  setTimeout(goOn);
}
