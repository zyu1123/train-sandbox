import { zipSync } from 'three/addons/libs/fflate.module.js';
import { describe, expect, it } from 'vitest';
import { filesIn, packed, unpacked } from './archive';

const bytes = (text: string): Uint8Array => new TextEncoder().encode(text);
const zip = (name: string, all: Record<string, string>): File => new File([zipSync(Object.fromEntries(Object.entries(all).map(([path, text]) => [path, bytes(text)]))) as Uint8Array<ArrayBuffer>], name);
const isWanted = (name: string): boolean => /\.(glb|gltf|png|json|zip)$/.test(name);
const namesOf = (files: readonly File[] | null) => files?.map(({ name }) => name);

/** An archive with one empty file in it, the name of which is written in these bytes and nothing said about how to read them. */
function badlyNamed(name: Uint8Array): File {
  const archive = zipSync({ [String.fromCharCode(...name.map((code) => (code < 128 ? code : 120)))]: new Uint8Array(0) });
  // it stands in there twice: before the file, and in the list at the end
  for (let at = 0; at < archive.length - name.length; at++) {
    if (name.every((code, i) => archive[at + i] === (code < 128 ? code : 120))) archive.set(name, at);
  }
  return new File([archive as Uint8Array<ArrayBuffer>], 'a.zip');
}

/** What the browser hands out for something that is let go of over the window. */
const file = (name: string): FileSystemEntry => ({ name, isFile: true, isDirectory: false, file: (done: (one: File) => void) => done(new File(['x'], name)) }) as unknown as FileSystemEntry;
const folder = (name: string, all: FileSystemEntry[]): FileSystemEntry =>
  ({
    name,
    isFile: false,
    isDirectory: true,
    createReader: () => {
      const left = [...all];
      return { readEntries: (done: (some: FileSystemEntry[]) => void) => done(left.splice(0, 2)) };
    },
  }) as unknown as FileSystemEntry;
const letGo = (entries: FileSystemEntry[]): DataTransfer =>
  ({ files: entries.map(({ name }) => new File(['x'], name)), items: entries.map((entry) => ({ webkitGetAsEntry: () => entry })) }) as unknown as DataTransfer;

describe('an archive', () => {
  it('is opened, and what is wanted of it is there with the other files', async () => {
    const files = await unpacked([new File(['x'], 'b.glb'), zip('车.zip', { 'scene.gltf': '{}', 'textures/': '', 'textures/漆.png': 'p', 'read me.txt': 'r', '__MACOSX/._scene.gltf': 'm' })], isWanted);
    expect(namesOf(files)).toEqual(['b.glb', 'scene.gltf', '漆.png']);
    expect(await files![1].text()).toBe('{}');
  });

  it('has the right names in it, whoever has written them', async () => {
    expect(namesOf(await unpacked([badlyNamed(bytes('模型/房子.png'))], isWanted))).toEqual(['房子.png']);
    // as Chinese Windows does
    expect(namesOf(await unpacked([badlyNamed(Uint8Array.of(0xb7, 0xbf, 0xd7, 0xd3, 0x2e, 0x70, 0x6e, 0x67))], isWanted))).toEqual(['房子.png']);
  });

  it('may be in another one', async () => {
    const inner = new Uint8Array(await zip('inner.zip', { 'b.glb': 'b' }).arrayBuffer());
    const outer = new File([(await packed({ 'source/inner.zip': inner, 'a.png': bytes('a') })) as Uint8Array<ArrayBuffer>], 'outer.zip');
    expect(namesOf(await unpacked([outer], isWanted))).toEqual(['b.glb', 'a.png']);
  });

  it('may be one that nobody can open here', async () => {
    expect(await unpacked([new File(['no archive at all'], 'a.zip')], isWanted)).toBeNull();
    expect(await unpacked([new File(['x'], 'a.RAR'), new File(['x'], 'b.glb')], isWanted)).toBeNull();
  });

  it('holds what has been put into it', async () => {
    const files = await unpacked([new File([await packed({ '小镇.json': bytes('{"a":1}'), 'b.glb': bytes('b') })], 'c.zip')], isWanted);
    expect(namesOf(files)).toEqual(['小镇.json', 'b.glb']);
    expect(await files![0].text()).toBe('{"a":1}');
  });
});

describe('a folder', () => {
  it('is looked through, however deep down things are', async () => {
    const model = folder('车', [file('scene.gltf'), file('license.txt'), file('.hidden.png'), folder('textures', [file('a.png'), file('b.png'), file('c.png')])]);
    expect(namesOf(await filesIn(letGo([model, file('notes.txt')]), isWanted))).toEqual(['scene.gltf', 'a.png', 'b.png', 'c.png', 'notes.txt']);
  });

  it('is nothing to somebody who only brings files', async () => {
    expect(namesOf(await filesIn(letGo([file('a.txt'), file('b.glb')]), isWanted))).toEqual(['a.txt', 'b.glb']);
  });
});
