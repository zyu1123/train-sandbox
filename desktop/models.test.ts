import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { fromBytes, toBytes } from '../src/core/own/bytes.ts';
import type { ModelOnDisk } from './bridge.d.ts';

/** The parts of Electron that the folder needs: channels to be called, and a place for what is kept. */
const electron = vi.hoisted(() => ({ root: '', opened: '', channels: new Map<string, (event: object, ...args: unknown[]) => unknown>() }));

vi.mock('electron', () => {
  const listen = (channel: string, act: (event: object, ...args: unknown[]) => unknown) => void electron.channels.set(channel, act);
  return {
    app: { getPath: () => electron.root },
    ipcMain: { on: listen, handle: listen },
    shell: { openPath: async (path: string) => void (electron.opened = path) },
  };
});

const folder = () => join(electron.root, 'models');
const there = () => readdirSync(folder()).sort();
/** A model as far as the folder can tell: words, and a long list of numbers behind them. */
const model = (name: string) => toBytes({ name, body: new Float32Array(100_000) });
const nameIn = (bytes: unknown) => (fromBytes(new Uint8Array(bytes as Uint8Array)) as { name: string }).name;

const ask = (channel: string, ...args: unknown[]) => electron.channels.get(channel)!({}, ...args);
const write = (...args: [name: string, bytes: Uint8Array, old?: string]) => ask('models:write', ...args);
/** What the page is told at its beginning, for which it waits. */
const all = () => new Promise<ModelOnDisk[]>((answer) => void electron.channels.get('models:all')!({ set returnValue(value: ModelOnDisk[]) { answer(value); } }));

beforeEach(async () => {
  electron.root = realpathSync(mkdtempSync(join(tmpdir(), 'train-sandbox-')));
  (await import('./models.ts')).serveModels();
});

afterEach(() => rmSync(electron.root, { recursive: true }));

describe('the folder for the models', () => {
  it('is not there before there is one to be kept', async () => {
    expect(await all()).toEqual([]);
    expect(existsSync(folder())).toBe(false);
    expect(await write('小站.tsm', model('小站'))).toBe('小站.tsm');
    expect(there()).toEqual(['小站.tsm']);
  });

  it('tells the words of each, and hands out all of it when it is asked for', async () => {
    await write('小站.tsm', model('小站'));
    const [{ file, words }, ...others] = await all();
    expect([file, JSON.parse(words).name, others]).toEqual(['小站.tsm', '小站', []]);
    const bytes = (await ask('models:read', '小站.tsm')) as Uint8Array;
    expect(bytes).toEqual(model('小站'));
    // and nothing that lies beside it in the memory
    expect(bytes.buffer.byteLength).toBe(bytes.length);
    expect(await ask('models:read', '没有.tsm')).toBeNull();
  });

  it('never writes over another one, but in place of its own', async () => {
    await write('小站.tsm', model('甲'));
    expect(await write('小站.tsm', model('乙'))).toBe('小站 2.tsm');
    expect(await write('大站.tsm', model('丙'), '小站.tsm')).toBe('大站.tsm');
    expect(await write('大站.tsm', model('丁'), '大站.tsm')).toBe('大站.tsm');
    expect(there()).toEqual(['大站.tsm', '小站 2.tsm'].sort());
    expect(nameIn(readFileSync(join(folder(), '大站.tsm')))).toBe('丁');
    expect(await ask('models:remove', '大站.tsm')).toBe(true);
    expect(there()).toEqual(['小站 2.tsm']);
  });

  it('leaves alone whatever is no model, and everything outside of it', async () => {
    await write('小站.tsm', model('小站'));
    writeFileSync(join(folder(), 'other.tsm'), 'nothing of ours');
    writeFileSync(join(folder(), 'empty.tsm'), '');
    writeFileSync(join(folder(), '._小站.tsm'), model('小站'));
    mkdirSync(join(folder(), 'folder.tsm'));
    expect((await all()).map(({ file }) => file)).toEqual(['小站.tsm']);
    writeFileSync(join(electron.root, 'mine.tsm'), 'x');
    for (const name of ['../mine.tsm', join(electron.root, 'mine.tsm'), 'mine.txt', '..']) {
      expect(await write(name, model('小站'))).toBeNull();
      expect(await write('大站.tsm', model('大站'), name)).toBeNull();
      expect(await ask('models:remove', name)).toBe(false);
      expect(await ask('models:read', name)).toBeNull();
    }
    expect(readFileSync(join(electron.root, 'mine.tsm'), 'utf8')).toBe('x');
  });

  it('is opened for whoever wants to see it, even if there is nothing in it yet', async () => {
    ask('models:show');
    await vi.waitFor(() => expect(electron.opened).toBe(folder()));
  });
});
