import { labelled, parseFile, serializeFile } from '../../core/save';
import { t } from '../../lang';
import { type Kept, inOrder, newId } from './kept';

/**
 * What the page keeps by itself. Each layout has a place of its own there, and what is there is just
 * what a file of it says.
 */

const KEY = 'train-sandbox:layout:';

/** A page may keep five million characters. The last of them are for the table itself, which is written down all the time. */
const ROOM = 4_000_000;

const keysOf = (store: Storage): string[] => Array.from({ length: store.length }, (_, i) => store.key(i) ?? '');

/** All of them, and how many there are besides that this version cannot read. */
export function readShelf(): { kept: Kept[]; sealed: number } {
  try {
    const files = keysOf(localStorage)
      .filter((key) => key.startsWith(KEY))
      .map((key) => ({ id: key.slice(KEY.length), file: parseFile(localStorage.getItem(key) ?? '') }));
    const kept = files.flatMap(({ id, file }) => (typeof file === 'string' ? [] : [{ ...file, name: file.name || t('布局|一张没有名字的布局'), id }]));
    return { kept: inOrder(kept), sealed: files.length - kept.length };
  } catch {
    // there is nowhere to keep anything, as in the tests
    return { kept: [], sealed: 0 };
  }
}

/** Write one of them down, and throw away those that are to `go` for it. Returns whether there was room for it. If not, all of them are as they were. */
export function putOnShelf({ id, ...layout }: Kept, go: readonly Kept[] = []): boolean {
  try {
    const text = serializeFile(layout);
    const going = new Set([id, ...go.map((k) => k.id)].map((one) => KEY + one));
    const others = keysOf(localStorage).filter((key) => key.startsWith(KEY) && !going.has(key));
    if (others.reduce((sum, key) => sum + (localStorage.getItem(key) ?? '').length, text.length) > ROOM) return false;
    localStorage.setItem(KEY + id, text);
  } catch {
    return false;
  }
  for (const k of go) takeOffShelf(k.id);
  return true;
}

/** Put something with the others that this version cannot read. A later one may be able to, and will find it there. */
export const seal = (text: string, name: string): void => localStorage.setItem(KEY + newId(), labelled(text, { name, time: Date.now() }));

export function takeOffShelf(id: string): void {
  try {
    localStorage.removeItem(KEY + id);
  } catch {
    // then it is not there anyway
  }
}
