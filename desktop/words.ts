import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { app, ipcMain } from 'electron';
import { CHINESE, type LanguageFile, type Speaker, choose, speaker } from '../src/lang/words.ts';

/**
 * What the application says itself, in its menus and in the windows that the system opens for it. The words are in the same files as
 * those of the page, which tells what language it speaks. Until then it is the one of the computer.
 */
const FOLDER = join(import.meta.dirname, '../src/lang');

let say: Speaker = speaker(CHINESE);

/** Says a text that is written in Chinese. */
export const t: Speaker = (text, values) => say(text, values);

/** Take up the first of these languages that there is a file for, or else Chinese. */
function speak(wished: readonly string[]): void {
  const there = readdirSync(FOLDER).flatMap((name) => (name.endsWith('.json') && name !== 'template.json' ? [name.slice(0, -5)] : []));
  const language = choose(wished, [CHINESE, ...there]) ?? CHINESE;
  say = speaker(language, there.includes(language) ? (JSON.parse(readFileSync(join(FOLDER, `${language}.json`), 'utf8')) as LanguageFile) : undefined);
}

/** Begin with the language of the computer, and follow the page as soon as there is one. `changed` is for what has been said by then. */
export function serveWords(changed: () => void): void {
  const system = app.getPreferredSystemLanguages();
  speak(system);
  ipcMain.on('languages:system', (event) => {
    event.returnValue = system;
  });
  ipcMain.on('languages:speak', (_, language: string) => {
    speak([language]);
    changed();
  });
}
