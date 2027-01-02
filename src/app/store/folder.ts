import type { Moved } from '../../../desktop/bridge';
import { type LayoutFile, type Unreadable, fileNameOf, parseFile, serializeFile, tidyName } from '../../core/save';
import { t } from '../../lang';
import { type Kept, freshName } from './kept';

/**
 * The folder in which the application keeps one's own layouts, each of them as a file that can be
 * copied, renamed and sent on without it. In a browser there is none.
 */

/** Where that is. It is `shut` if it cannot be opened now, because the disk is not there or somebody has put it elsewhere. */
export interface Place {
  path: string;
  shut: boolean;
}

/** What the files said the last time. What has not changed is not read again, and stays the same object. */
const known = new Map<string, { text: string; layout: LayoutFile | Unreadable }>();

function layoutIn(file: string, text: string): LayoutFile | Unreadable {
  const before = known.get(file);
  if (before?.text === text) return before.layout;
  const layout = parseFile(text);
  known.set(file, { text, layout });
  return layout;
}

/** Goes up whenever something is changed there, because whatever is being read at that time is out of date. */
let edition = 0;
/** All of it is on its way to another folder. */
let moving = false;

const alike = (a: string, b: string): boolean => a.normalize().toLowerCase() === b.normalize().toLowerCase();

/** What is in the folder, and how much there is besides that this version cannot read. Null if there is no folder. */
export async function readFolder(): Promise<(Place & { kept: Kept[]; sealed: number }) | null> {
  const folder = globalThis.layoutFolder;
  if (!folder || moving) return null;
  let found, before;
  do {
    before = edition;
    found = await folder.read();
  } while (before !== edition);

  const all = found.files.flatMap(({ name: file, text }) => {
    const layout = text === null ? 'broken' : layoutIn(file, text);
    const stem = file.replace(/\.json$/i, '').normalize();
    return typeof layout === 'string' ? [] : [{ file, stem, layout, called: fileNameOf(layout.name) }];
  });
  // of those that have been copied there the first one comes first, which is still called as it was
  all.sort((a, b) => Number(alike(b.stem, b.called)) - Number(alike(a.stem, a.called)));
  const kept: Kept[] = [];
  for (const { file, stem, layout, called } of all) {
    // it may have a number to tell it from another one. Any other name has been given to it by somebody, and that counts
    const own = alike(stem, called) || alike(stem.replace(/ \d+$/, ''), called);
    const name = freshName((own && layout.name) || tidyName(stem) || t('布局|一张没有名字的布局'), kept);
    const id = [layout.id, `file:${stem}`, `file:${file}`].find((one) => one && !kept.some((k) => k.id === one)) ?? file;
    kept.push({ id, name, time: layout.time, data: layout.data, file });
  }
  return { path: found.path, shut: found.shut, kept, sealed: found.files.length - kept.length };
}

/** Write one of them into its file, or into a new one. Returns it as it is there, or null if that could not be done. */
export function putInFolder({ file, ...layout }: Kept): Kept | null {
  if (moving) return null;
  edition++;
  const text = serializeFile(layout);
  const got = globalThis.layoutFolder?.write(`${fileNameOf(layout.name)}.json`, text, file) ?? null;
  if (got === null) return null;
  known.set(got, { text, layout });
  return { ...layout, file: got };
}

/** Returns whether it is gone. */
export function takeFromFolder(file: string): boolean {
  if (moving) return false;
  edition++;
  return globalThis.layoutFolder?.remove(file) ?? false;
}

/** Have another folder chosen, and take all of them there. */
export async function moveFolder(): Promise<Moved | null> {
  if (moving) return null;
  moving = true;
  edition++;
  try {
    return (await globalThis.layoutFolder?.move()) ?? null;
  } finally {
    moving = false;
    edition++;
  }
}
