import { mkdir, open, readFile, readdir } from 'node:fs/promises';
import { join } from 'node:path';
import { app, ipcMain, shell } from 'electron';
import { wordsIn } from '../src/core/own/bytes.ts';
import type { ModelOnDisk } from './bridge.d.ts';
import { put, takeAway, within } from './files.ts';

/**
 * The folder in which the models are kept that players have brought along. Each of them is a file as it is
 * sent to others as well, so whoever puts one there by hand has it at the next start.
 */

const place = (): string => join(app.getPath('userData'), 'models');
const pathOf = (file: string): string => within(place(), file, '.tsm');

/** What there is to say about a model stands at the beginning of its file, and is never longer than this. */
const HEAD = 65_536;

async function wordsOf(name: string): Promise<string | null> {
  const file = await open(pathOf(name));
  try {
    const { buffer, bytesRead } = await file.read(new Uint8Array(HEAD), 0, HEAD, 0);
    return wordsIn(buffer.subarray(0, bytesRead));
  } finally {
    await file.close();
  }
}

async function all(): Promise<ModelOnDisk[]> {
  const files = (await readdir(place())).filter((name) => /^[^.].*\.tsm$/i.test(name));
  const found = await Promise.all(files.map(async (file) => ({ file, words: await wordsOf(file).catch(() => null) })));
  return found.filter((one): one is ModelOnDisk => one.words !== null);
}

/** A buffer may be part of a larger one, all of which would be sent. */
const read = async (name: string): Promise<Uint8Array> => new Uint8Array(await readFile(pathOf(name)));

/** The folder is made when it is needed. */
const ready = (): Promise<unknown> => mkdir(place(), { recursive: true });

async function write(name: string, bytes: Uint8Array, old?: string): Promise<string> {
  await ready();
  return put(pathOf, name, bytes, old);
}

const remove = async (name: string): Promise<void> => takeAway(pathOf(name));

async function show(): Promise<void> {
  await ready();
  await shell.openPath(place());
}

/** Lets the page have the folder. Call once, when the application is ready. */
export function serveModels(): void {
  // the page waits for this one before it does anything: some of them may be on the table
  ipcMain.on('models:all', async (event) => {
    event.returnValue = await all().catch(() => []);
  });
  ipcMain.handle('models:read', (_, name: string) => read(name).catch(() => null));
  ipcMain.handle('models:write', (_, name: string, bytes: Uint8Array, old?: string) => write(name, bytes, old).catch(() => null));
  ipcMain.handle('models:remove', (_, name: string) => remove(name).then(() => true, () => false));
  ipcMain.on('models:show', () => void show().catch(() => undefined));
}
