/**
 * What is said is written in Chinese where it is said, and the same text is the key to what it is in another language.
 * The page has its words from here, and so has the application around it (see desktop/words.ts).
 */

/** A text in another language, or one for each of the forms that its number `{n}` asks for: 1 поезд, 2 поезда, 5 поездов. */
export type Said = string | Partial<Record<Intl.LDMLPluralRule, string>>;

/** The file of a language: headings, and under each of them the texts. What else is at its head is for whoever writes it. */
export type LanguageFile = Readonly<Record<string, string | readonly (string | Said)[] | Readonly<Record<string, Said>>>>;

/** What stands in the places of a text that are marked with `{…}`. */
export type Values = Readonly<Record<string, string | number>>;

/** The language that everything is written in, which needs no file. */
export const CHINESE = 'zh-Hans';

/** Says a text with its values. Where one Chinese word means two things, a note after a `|` tells them apart, which is never shown. */
export type Speaker = (text: string, values?: Values) => string;

/** Everything that a file has in it, without the headings. */
export function wordsOf(file: LanguageFile): Record<string, Said> {
  const parts = Object.values(file).filter((part): part is Readonly<Record<string, Said>> => typeof part === 'object' && !Array.isArray(part));
  return Object.assign({}, ...parts);
}

/** Speaks a language. What its file does not have, or has not got yet, is said in Chinese. */
export function speaker(language: string, file: LanguageFile = {}): Speaker {
  const words = wordsOf(file);
  const numbers = new Intl.PluralRules(language);
  return (text, values) => {
    const found = words[text];
    const said = typeof found === 'object' ? (found[numbers.select(Number(values?.n))] ?? found.other) : found;
    const plain = said || text.split('|', 1)[0];
    return values ? plain.replace(/\{(\w+)\}/g, (_, name: string) => `${values[name]}`) : plain;
  };
}

/**
 * The first of the languages wished for that there is, if need be the way it is spoken elsewhere. English is what most of those
 * will read who know none of them.
 */
export function choose(wished: readonly string[], there: readonly string[]): string {
  const plain = (code: string): string => code.split('-')[0];
  for (const wish of [...wished, 'en']) {
    const found = there.find((one) => one === wish) ?? there.find((one) => plain(one) === plain(wish));
    if (found) return found;
  }
  return CHINESE;
}
