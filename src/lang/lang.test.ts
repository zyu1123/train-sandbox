import { afterEach, describe, expect, it, vi } from 'vitest';
import { t } from '.';
import { gather } from './gather';
import template from './template.json';
import { type LanguageFile, choose, speaker, wordsOf } from './words';

const FILES = import.meta.glob<LanguageFile>(['./*.json', '!./template.json'], { import: 'default', eager: true });

/** The places in a text for its values. */
const placesIn = (text: string): string[] => [...new Set(text.split('|', 1)[0].match(/\{\w+\}/g))].sort();

describe('what is said', () => {
  it('is what the code has written: this is Chinese', () => {
    expect(t('车库')).toBe('车库');
    expect(t('{n} 节|车厢', { n: 4 })).toBe('4 节');
  });

  it('is all in the file that a new language begins with. If not, `npm run lang` puts it there', () => {
    expect(Object.keys(wordsOf(template))).toEqual([...gather().texts.values()].flat());
  });

  it('has a heading in there, wherever it is said', () => {
    expect(gather().strays).toEqual([]);
  });

  it('goes through `t`, but for the names that makers have given to their piers, and those by which the code tells trains apart', () => {
    expect(gather().loose).toEqual(['新干线', 'ステップ', '複線PC橋脚', '複線橋脚 No.5']);
  });
});

describe('another language', () => {
  const ru = speaker('ru', { translator: 'a', how: ['b'], one: { 车库: 'Депо', '{n} 节|车厢': { one: '{n} вагон', few: '{n} вагона', many: '{n} вагонов' } }, two: { '{a} 和 {b}': '{b} и {a}', 全选: '' } });

  it('has its own words, and Chinese where it has none', () => {
    expect([ru('车库'), ru('全选'), ru('布局'), ru('列车|一列')]).toEqual(['Депо', '全选', '布局', '列车']);
  });

  it('has the values where it wants them', () => {
    expect(ru('{a} 和 {b}', { a: 1, b: 'E5' })).toBe('E5 и 1');
  });

  it('has the form that goes with a number', () => {
    expect([1, 3, 8, 21].map((n) => ru('{n} 节|车厢', { n }))).toEqual(['1 вагон', '3 вагона', '8 вагонов', '21 вагон']);
  });

  it('is the first one that is wished for, spoken where it may', () => {
    const there = ['zh-Hans', 'ru', 'pt-BR', 'zh-TW'];
    expect(choose(['', 'uk', 'ru-RU', 'zh-CN'], there)).toBe('ru');
    expect([choose(['zh-CN'], there), choose(['zh-TW'], there), choose(['pt-PT'], there)]).toEqual(['zh-Hans', 'zh-TW', 'pt-BR']);
  });
});

describe('the language to begin with', () => {
  afterEach(() => vi.unstubAllGlobals());

  /** What is spoken on a computer that knows these languages, and what it keeps of that. */
  async function begin(system: string[], kept: Record<string, string> = {}): Promise<[language: string, choice: string]> {
    vi.stubGlobal('document', {});
    vi.stubGlobal('languages', { system });
    vi.stubGlobal('localStorage', { getItem: (key: string) => kept[key] ?? null, setItem: (key: string, text: string) => (kept[key] = text) });
    vi.resetModules();
    return [(await import('.')).language, kept['train-sandbox:language']];
  }

  it('is the one of the computer, and English where there is no file for that one', async () => {
    expect(await begin(['zh-Hans-CN', 'en-US'])).toEqual(['zh-Hans', '']);
    expect(await begin(['zh-TW'])).toEqual(['zh-Hans', '']);
    expect(await begin(['en-GB', 'zh-Hans-CN'])).toEqual(['en', '']);
    expect(await begin(['is-IS'])).toEqual(['en', '']);
  });

  it('is still that one the next time, when there is a table', async () => {
    expect(await begin(['en-US'], { 'train-sandbox': '{}', 'train-sandbox:language': '' })).toEqual(['en', '']);
  });

  it('is the one that has been chosen, if any has', async () => {
    expect(await begin(['zh-Hans-CN'], { 'train-sandbox:language': 'en' })).toEqual(['en', 'en']);
    expect(await begin(['en-US'], { 'train-sandbox:language': 'zh-Hans' })).toEqual(['zh-Hans', 'zh-Hans']);
  });

  it('is Chinese for whoever has a table from the time when there was no other', async () => {
    expect(await begin(['en-US'], { 'train-sandbox': '{}' })).toEqual(['zh-Hans', 'zh-Hans']);
  });
});

describe.each(Object.entries(FILES))('%s', (path, file) => {
  const all = Object.entries(wordsOf(file));
  const words = all.flatMap(([text, said]) => (typeof said === 'string' ? [[text, said]] : Object.values(said).map((form) => [text, form])));

  it('has left the Chinese texts alone. If they are not said any more, `npm run lang` takes them out', () => {
    const said = wordsOf(template);
    expect(all.map(([text]) => text).filter((text) => !(text in said))).toEqual([]);
  });

  it('has a form for every number, where it has forms at all', () => {
    const numbers = new Intl.PluralRules(path.slice(2, -5));
    const wanted = new Set(Array.from({ length: 200 }, (_, n) => numbers.select(n)));
    for (const [text, said] of all) {
      if (typeof said === 'string') continue;
      expect(['zero', 'one', 'two', 'few', 'many', 'other'], text).toEqual(expect.arrayContaining(Object.keys(said)));
      if (!said.other) expect(Object.keys(said), text).toEqual(expect.arrayContaining([...wanted]));
    }
  });

  it('keeps the places for numbers and names as they are', () => {
    for (const [text, said] of words) if (said) expect(placesIn(said), `${text} → ${said}`).toEqual(placesIn(text));
  });

  it('leaves the notes out', () => {
    for (const [text, said] of words) if (text.includes('|')) expect(said, text).not.toContain('|');
  });
});
