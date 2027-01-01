import { type Ears, type Spot, hear } from './hearing';

/** Nobody can tell more trains than this from each other by their sound, and each of them is work. */
export const MOST_HEARD = 12;
/** One that stands is heard so much less than one that goes by. */
const STANDING = 0.3;
/** One that is heard already has to be so much softer than another one before it makes room for that: they would come and go all the time otherwise. */
const STAYS = 1.25;
/** Louder than any of them can be. */
const ALWAYS = 9;

/** What decides whether a train is heard. */
export interface Hearable {
  /** Where the middle of it is, if it is to be seen at all. */
  spot: Spot | undefined;
  goes: boolean;
  /** Is it heard already? */
  heard: boolean;
  /** Does somebody drive it, or sit in it? That one is never left out. */
  own: boolean;
}

/** Which of them are heard: all, or only the nearest if there are too many for that. */
export function nearest<T>(all: readonly T[], ears: Ears, about: (one: T) => Hearable): readonly T[] {
  if (all.length <= MOST_HEARD) return all;
  const loudness = ({ spot, goes, heard, own }: Hearable): number =>
    own ? ALWAYS : spot ? hear(ears, spot).gain * (goes ? 1 : STANDING) * (heard ? STAYS : 1) : 0;
  const worth = all.map((one) => ({ one, loud: loudness(about(one)) }));
  return worth.sort((a, b) => b.loud - a.loud).slice(0, MOST_HEARD).map(({ one }) => one);
}
