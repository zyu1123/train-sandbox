import type { Livery, TrainType } from './kinds';

/**
 * What can be written on a train by whoever plays: the number and the depot of
 * its engine; and of the train behind it, which is another thing, the number
 * that it goes by in the timetable, from where to where it runs, and the depot
 * of its coaches. Each of them is there as long as it says something;
 * without it the train has what its colours had in the photographs.
 */

/** Those on the engine, and those of the train that it pulls. */
export const ON_ENGINE = ['number', 'depot'] as const;
export const ON_TRAIN = ['service', 'home', 'from', 'to'] as const;
export const WORDS = [...ON_ENGINE, ...ON_TRAIN] as const;
export type Word = (typeof WORDS)[number];
export type Words = Partial<Record<Word, string>>;

/** How long each of them may be. */
export const LONGEST_WORD: Record<Word, number> = { service: 6, from: 4, to: 4, number: 4, depot: 6, home: 6 };

/** The engines with goods wagons behind them, whose trains have no boards that say where they go. */
const GOODS: readonly Word[] = ['number', 'depot', 'service'];
const COACHES: readonly Word[] = WORDS;
const WRITTEN: Readonly<Record<string, readonly Word[]>> = {
  hxd1: GOODS, ss1: GOODS, df4b: GOODS, qj: GOODS,
  hxd3d: COACHES, ss8: COACHES, ss9: COACHES, df4bk: COACHES, df11: COACHES, df11g: COACHES,
  // no depot is written on this one
  rm: ['number', ...ON_TRAIN],
};

/** What can be written on a type of train. */
export const wordsOf = ({ id }: TrainType): readonly Word[] => WRITTEN[id] ?? [];

/** One of them as it can be written, whatever has been typed. It is empty if nothing is left of it. */
export function writable(word: Word, text: string): string {
  const plain = text.normalize('NFKC').replace(/[\p{C}\s]/gu, '');
  const longest = LONGEST_WORD[word];
  if (word === 'number') {
    const figures = plain.replace(/\D/g, '').slice(-longest);
    return Number(figures) ? String(Number(figures)).padStart(longest, '0') : '';
  }
  return [...(word === 'service' ? plain.toUpperCase().replace(/[^A-Z0-9/]/g, '') : plain)].slice(0, longest).join('');
}

/** All that can be written of it on a train of that type, or nothing. */
export function normalWords(type: TrainType, words: unknown): Words | undefined {
  if (typeof words !== 'object' || !words) return undefined;
  const all = words as Record<string, unknown>;
  const kept = wordsOf(type).flatMap((word) => {
    const text = typeof all[word] === 'string' ? writable(word, all[word]) : '';
    return text ? [[word, text] as const] : [];
  });
  return kept.length ? Object.fromEntries(kept) : undefined;
}

/** What an engine and its coaches wear with that written on them. */
export function worded(livery: Livery, { number, ...rest }: Words): Livery {
  if (!number) return { ...livery, ...rest };
  // the second engine has the next number then
  return { ...livery, ...rest, number: Number(number), ...(livery.mate && { mate: { livery: livery.mate.livery } }) };
}
