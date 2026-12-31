import { randomUUID } from 'node:crypto';
import { access, mkdir, readFile, readdir, realpath, stat } from 'node:fs/promises';
import { basename, dirname, isAbsolute, join, relative, sep } from 'node:path';
import { BrowserWindow, type OpenDialogOptions, app, dialog, ipcMain, shell } from 'electron';
import type { Folder, LayoutOnDisk, Moved } from './bridge.d.ts';
import { codeOf, create, replace, takeAway, underFreeName } from './files.ts';
import { choosePlace, placeFor } from './places.ts';
import { t } from './words.ts';

/**
 * The folder in which the layouts are kept that somebody has put away. Each of them is a file as it is
 * sent to others as well, so they can be copied, and put back, without the application.
 */

/** Unless another one has been chosen. It is one that no system asks for leave to look into. */
const usual = (): string => join(app.getPath('userData'), 'layouts');
const place = (): string => placeFor('layouts') ?? usual();

/** The usual one is made when it is needed. One that somebody has chosen is there, or has been put elsewhere, and then they are to be told. */
async function ready(): Promise<string> {
  const folder = place();
  if (folder === usual()) await mkdir(folder, { recursive: true });
  return folder;
}

/** No layout is as large as this, whatever is on the table. */
const TOO_LARGE = 20_000_000;

/** What the file of a layout begins with. Whatever else lies in the folder is nobody's business. */
const MARK = /^\uFEFF?\s*\{\s*"app"\s*:\s*"train-sandbox"/;

async function textOf(path: string): Promise<string | null> {
  try {
    const about = await stat(path);
    return about.isFile() && about.size < TOO_LARGE ? await readFile(path, 'utf8') : '';
  } catch {
    return null;
  }
}

async function layoutsIn(folder: string): Promise<LayoutOnDisk[]> {
  const names = (await readdir(folder)).filter((name) => /^[^.].*\.json$/i.test(name));
  const files = await Promise.all(names.map(async (name) => ({ name, text: await textOf(join(folder, name)) })));
  return files.filter(({ text }) => text === null || MARK.test(text));
}

async function read(): Promise<Folder> {
  const path = place();
  try {
    return { path, shut: false, files: await layoutsIn(await ready()) };
  } catch {
    return { path, shut: true, files: [] };
  }
}

/** The path of a file in the folder, and never one outside of it. */
function within(folder: string, name: string): string {
  if (basename(name) !== name || !/\.json$/i.test(name)) throw new Error(`not the name of a layout: ${name}`);
  return join(folder, name);
}

/** Most systems take names for the same that differ only in this. */
const alike = (a: string, b: string): boolean => a.normalize().toLowerCase() === b.normalize().toLowerCase();

async function write(name: string, text: string, old?: string): Promise<string> {
  const folder = await ready();
  if (old === undefined) return underFreeName(name, (free) => create(within(folder, free), text));
  const before = within(folder, old);
  const got = await underFreeName(name, (free) => (alike(free, old) ? replace(before, text) : create(within(folder, free), text)));
  if (alike(got, old)) return old;
  // if it cannot be taken away, it is there twice, which is better than not at all
  await takeAway(before).catch(() => undefined);
  return got;
}

async function remove(name: string): Promise<void> {
  const folder = await ready();
  // a disk that is not there would be taken for a file that is gone
  await access(folder);
  await takeAway(within(folder, name));
}

/** The folder that the layouts get if somebody points at one with other things in it. */
const own = (): string => t('火车沙盘布局');

/** Systems leave these behind wherever they have been. */
const LITTER = /^(\..*|desktop\.ini|thumbs\.db)$/i;

/** Where the layouts go if somebody points at a folder: right into it if it is empty, or has layouts in it already, and otherwise into one of their own in there. */
async function roomIn(folder: string): Promise<string> {
  const names = await readdir(folder);
  if (names.every((name) => LITTER.test(name)) || basename(folder) === own() || (await layoutsIn(folder)).length) return folder;
  await mkdir(join(folder, own()), { recursive: true });
  return join(folder, own());
}

function isWithin(folder: string, outer: string): boolean {
  const way = relative(outer, folder);
  return !isAbsolute(way) && way.split(sep)[0] !== '..';
}

/** Take all layouts to another folder. They are taken away here only once every one of them is there. Returns how many there were. */
async function carry(from: string, to: string): Promise<number> {
  // if the disk is gone, there is nothing to take along
  const files = await layoutsIn(from).catch(() => []);
  const made: string[] = [];
  try {
    // for when there are none: can anything be written there?
    const trial = join(to, `.${randomUUID()}.tmp`);
    await create(trial, '');
    await takeAway(trial);
    for (const { name } of files) {
      const what = await readFile(join(from, name));
      // somebody may have copied them there already
      if (await readFile(join(to, name)).then((there) => there.equals(what), () => false)) continue;
      made.push(await underFreeName(name, (free) => create(join(to, free), what)));
    }
    await choosePlace('layouts', to);
  } catch (error) {
    for (const name of made) await takeAway(join(to, name)).catch(() => undefined);
    throw error;
  }
  for (const { name } of files) await takeAway(join(from, name)).catch(() => undefined);
  return files.length;
}

function troubleWith(error: unknown): string {
  const code = codeOf(error);
  switch (code) {
    case 'EACCES':
    case 'EPERM':
      return t('那个文件夹写不进去');
    case 'EROFS':
      return t('那张盘是只读的');
    case 'ENOSPC':
      return t('那张盘满了');
    default:
      return t('出了点问题（{code}）', { code: code || `${error}` });
  }
}

async function move(window: BrowserWindow | null): Promise<Moved | null> {
  const from = place();
  const options: OpenDialogOptions = {
    title: t('布局以后存在哪个文件夹'),
    // on a Mac there is no title
    message: t('选一个文件夹，布局以后都存在里面，现有的会一起搬过去'),
    buttonLabel: t('存在这里'),
    defaultPath: from,
    properties: ['openDirectory', 'createDirectory'],
  };
  const [chosen] = (await (window ? dialog.showOpenDialog(window, options) : dialog.showOpenDialog(options))).filePaths;
  if (!chosen) return null;
  try {
    // all that is in there goes when the application is updated
    if (isWithin(await realpath(chosen), dirname(await realpath(app.getPath('exe'))))) return { trouble: t('那是程序自己的文件夹，更新和卸载的时候会清空') };
    const to = await roomIn(chosen);
    // a folder can have several names, and the disk with the one from before may be gone
    if ((await realpath(to)) === (await realpath(from).catch(() => from))) return { trouble: t('布局本来就存在那里') };
    return { path: to, count: await carry(from, to) };
  } catch (error) {
    return { trouble: troubleWith(error) };
  }
}

/** Lets the page have the folder. Call once, when the application is ready. */
export function serveLayouts(): void {
  ipcMain.handle('layouts:read', read);
  ipcMain.on('layouts:write', async (event, name: string, text: string, old?: string) => {
    event.returnValue = await write(name, text, old).catch(() => null);
  });
  ipcMain.on('layouts:remove', async (event, name: string) => {
    event.returnValue = await remove(name).then(() => true, () => false);
  });
  ipcMain.handle('layouts:move', ({ sender }) => move(BrowserWindow.fromWebContents(sender)));
  ipcMain.on('layouts:show', () => void shell.openPath(place()));
}
