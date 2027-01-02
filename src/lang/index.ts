import { jot, recall } from '../app/memo';
import { CHINESE, type LanguageFile, choose, speaker } from './words';

/**
 * The language in which everything is said. Chinese needs no file. For each of the others there is one in this folder, which is found
 * by itself and offered in the settings. How to make another one is written at the head of template.json.
 */
const FILES = import.meta.glob<LanguageFile>(['./*.json', '!./template.json'], { import: 'default' });

export const LANGUAGES: readonly string[] = [CHINESE, ...Object.keys(FILES).map((path) => path.slice(2, -5))];

const CHOICE = 'train-sandbox:language';
/** The table from the last time, see app/store/saved.ts. */
const TABLE = 'train-sandbox';

/**
 * The one that has been chosen, or an empty one. Versions that spoke only Chinese wrote nothing down here, so whoever has a table from
 * one of them goes on in Chinese, whatever the computer speaks.
 */
function chosen(): string {
  const before = recall(CHOICE);
  if (before !== null) return before;
  const choice = recall(TABLE) === null ? '' : CHINESE;
  jot(CHOICE, choice);
  return choice;
}

/** That one, or else the one that the computer speaks. It stays the same as long as the page is there. */
export const language: string =
  // the tests have no page, and read what is written
  typeof document === 'undefined' ? CHINESE : choose([chosen(), ...(globalThis.languages?.system ?? navigator.languages)], LANGUAGES);

/** Begin again in another one. What is on the table is still there afterwards. */
export function setLanguage(code: string): void {
  jot(CHOICE, code);
  location.reload();
}

/** What a language is called by those who speak it. */
export function nameOfLanguage(code: string): string {
  const name = new Intl.DisplayNames([code], { type: 'language' }).of(code) ?? code;
  return name[0].toLocaleUpperCase(code) + name.slice(1);
}

const file = await FILES[`./${language}.json`]?.();

/** Whoever has translated it, if there is a name in the file. */
export const translator = typeof file?.translator === 'string' ? file.translator : '';

/** Says a text, which is written in Chinese, in the language of whoever plays. It is not for names that somebody has given to something. */
export const t = speaker(language, file);

/** Several things in a row. */
export const listed = (things: readonly (string | number)[]): string => things.join(t('、|列举几样东西，中间用的顿号'));

/** Several sentences, one after the other. Those of Chinese and Japanese have no space between them. */
export const together = (...sentences: (string | false | undefined)[]): string => sentences.filter(Boolean).join(/^(zh|ja)\b/.test(language) ? '' : ' ');
