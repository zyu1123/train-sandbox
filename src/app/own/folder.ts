import type { ModelFolder } from '../../../desktop/bridge';

/**
 * The folder in which the application keeps the models that players have
 * brought along, each of them as a file that can be sent on. In a browser there
 * is none, and they are gone with the page.
 */

const onPage = new Map<string, Uint8Array<ArrayBuffer>>();

const ofPage: ModelFolder = {
  all: [],
  read: async (file) => onPage.get(file) ?? null,
  write: async (name, bytes, old) => {
    if (old !== undefined) onPage.delete(old);
    let file = name;
    for (let number = 2; onPage.has(file); number++) file = name.replace(/(?=\.[^.]*$)/, ` ${number}`);
    onPage.set(file, bytes);
    return file;
  },
  remove: async (file) => onPage.delete(file),
  show: () => undefined,
};

export const folder: ModelFolder = globalThis.modelFolder ?? ofPage;
