import { open, rename, rm, writeFile } from 'node:fs/promises';
import { basename, extname, join, parse } from 'node:path';
import { setTimeout } from 'node:timers/promises';

/** How files are written that somebody cares about: none of them half, and none over another one by mistake. */

/** What the system calls the reason why something has gone wrong. */
export const codeOf = (error: unknown): string => (error instanceof Error && 'code' in error ? String(error.code) : '');

/** Write a file that is not there yet. If there is one, that fails with EEXIST. */
export async function create(path: string, what: string | Uint8Array): Promise<void> {
  const file = await open(path, 'wx');
  try {
    await file.writeFile(what);
    await file.sync();
  } catch (error) {
    await file.close();
    await rm(path, { force: true });
    throw error;
  }
  await file.close();
}

/** On Windows whatever looks for viruses, or takes copies to a cloud, may hold on to a file for a moment. */
async function patiently(act: () => Promise<void>): Promise<void> {
  for (let tries = 1; ; tries++) {
    try {
      return await act();
    } catch (error) {
      if (tries === 10 || !['EPERM', 'EACCES', 'EBUSY'].includes(codeOf(error))) throw error;
      await setTimeout(50);
    }
  }
}

/** Take a file away, if it is there. */
export const takeAway = (path: string): Promise<void> => patiently(() => rm(path, { force: true }));

/** Write a file in place of the one that is there. If that goes wrong, the one that was there is as it was. */
export async function replace(path: string, what: string | Uint8Array): Promise<void> {
  const draft = `${path}.tmp`;
  try {
    await writeFile(draft, what, { flush: true });
    await patiently(() => rename(draft, path));
  } catch (error) {
    await rm(draft, { force: true });
    throw error;
  }
}

/** The path of a file in a folder, and never one outside of it, or of another kind than those that are kept there. */
export function within(folder: string, name: string, ending: string): string {
  if (basename(name) !== name || extname(name).toLowerCase() !== ending) throw new Error(`not the name of a file that is kept here: ${name}`);
  return join(folder, name);
}

/** Have a file made under this name, or as long as `make` fails because there is one, with a number after it. Returns the name that it has got. */
export async function underFreeName(name: string, make: (name: string) => Promise<void>): Promise<string> {
  const { name: stem, ext } = parse(name);
  for (let number = 1; ; number++) {
    const free = number === 1 ? name : `${stem} ${number}${ext}`;
    try {
      await make(free);
      return free;
    } catch (error) {
      if (codeOf(error) !== 'EEXIST') throw error;
    }
  }
}

/** Most systems take names for the same that differ only in this. */
const alike = (a: string, b: string): boolean => a.normalize().toLowerCase() === b.normalize().toLowerCase();

/** Write a file under this name, or with a number after it if another one goes by that name. It takes the place of the `old` one, if there is any. Returns the name that it has got. */
export async function put(pathOf: (name: string) => string, name: string, what: string | Uint8Array, old?: string): Promise<string> {
  if (old === undefined) return underFreeName(name, (free) => create(pathOf(free), what));
  const before = pathOf(old);
  const got = await underFreeName(name, (free) => (alike(free, old) ? replace(before, what) : create(pathOf(free), what)));
  if (alike(got, old)) return old;
  // if it cannot be taken away, it is there twice, which is better than not at all
  await takeAway(before).catch(() => undefined);
  return got;
}
