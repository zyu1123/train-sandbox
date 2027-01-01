import { create } from 'zustand';
import { fromBytes } from '../../core/own/bytes';
import { type OwnModel, type OwnWords, modelFrom, wordsFrom } from '../../core/own/model';
import type { SaveData } from '../../core/save';
import { DRAFT, dropOwnDef, isOwn, ownDef, setOwnDef } from '../../core/scenery/own';
import { bringTrain, dropTrain } from '../../data/trains';
import { typesIn } from '../../data/trains/row';
import { folder } from './folder';

/**
 * The trains and the things that players have brought along. What there is to
 * know about them is known from the start, because they may be on the table;
 * what they look like is only read when somebody wants to see one.
 */

export interface Brought {
  /** What its file is called. */
  file: string;
  words: OwnWords;
}

/** All of them, those that have been brought or changed last first. */
export const useOwn = create<{ all: Brought[] }>(() => ({ all: [] }));

/** From now on there is one like that. */
function enter(words: OwnWords): void {
  if (words.what === 'train') bringTrain(words);
  else setOwnDef(ownDef(words.id, words.parts.thing!.size, words.free));
}

const inOrder = (all: Brought[]): Brought[] => all.sort((a, b) => b.words.time - a.words.time);

/** A file with this in it lies in the folder now. It takes the place of the one from before. `model` is all of it, if somebody has that at hand. */
export function take(brought: Brought, model?: OwnModel): void {
  enter(brought.words);
  if (model) put(model.id, model);
  else read.delete(brought.words.id);
  useOwn.setState(({ all }) => ({ all: inOrder([brought, ...all.filter(({ words }) => words.id !== brought.words.id)]) }));
}

export function drop(id: string): void {
  dropTrain(id);
  dropOwnDef(id);
  read.delete(id);
  useOwn.setState(({ all }) => ({ all: all.filter(({ words }) => words.id !== id) }));
}

export const broughtBy = (id: string): Brought | undefined => useOwn.getState().all.find(({ words }) => words.id === id);

/** The models on a table that somebody has brought along, by their ids: those of its trains, and those of the things beside the track. They need not be here. */
export function ownOn({ trains, scenery }: Pick<SaveData, 'trains' | 'scenery'>): { trains: string[]; things: string[] } {
  const own = (ids: string[]): string[] => [...new Set(ids.filter(isOwn))];
  return { trains: own(trains.flatMap(({ spec: { type, behind, row = [] } }) => [type, ...(behind ? [behind.type] : []), ...typesIn(row)])), things: own(scenery.map(({ kind }) => kind)) };
}

function parsed(text: string): OwnWords | null {
  try {
    return wordsFrom(JSON.parse(text));
  } catch {
    return null;
  }
}

// ---------------------------------------------------------------------------
// All of a model

/** So many milliseconds after somebody has looked at one it goes, for by then it has been made of it what they wanted. */
const KEPT = 10_000;

const read = new Map<string, { model: OwnModel | null; timer: ReturnType<typeof setTimeout> | undefined }>();
const coming = new Map<string, Promise<OwnModel | null>>();

function put(id: string, model: OwnModel | null): void {
  clearTimeout(read.get(id)?.timer);
  // the one that somebody is at work on stays until they are done
  read.set(id, { model, timer: id === DRAFT ? undefined : setTimeout(() => read.delete(id), KEPT) });
}

/** All of the model with this id if it has been read. Null if there is nothing to be read. */
export function modelNow(id: string): OwnModel | null | undefined {
  const one = read.get(id);
  if (one) put(id, one.model);
  return one?.model;
}

/** Have it read. It is there now, or somebody is reading it by the time that this is over. */
export function fetchModel(id: string): Promise<OwnModel | null> {
  const now = modelNow(id);
  if (now !== undefined) return Promise.resolve(now);
  let own = coming.get(id);
  if (!own) {
    const file = broughtBy(id)?.file;
    own = (file === undefined ? Promise.resolve(null) : folder.read(file))
      .then((bytes) => bytes && modelFrom(fromBytes(bytes)), () => null)
      .then((model) => {
        coming.delete(id);
        put(id, model?.id === id ? model : null);
        return modelNow(id)!;
      });
    coming.set(id, own);
  }
  return own;
}

for (const { file, words: text } of folder.all) {
  const words = parsed(text);
  // of one that has been copied there the newest counts
  const other = words && broughtBy(words.id);
  if (words && (!other || other.words.time < words.time)) take({ file, words });
}

/** The one that somebody is at work on, or null when they are done with it. */
export function setDraft(model: OwnModel | null): void {
  if (model) {
    enter(model);
    put(DRAFT, model);
    return;
  }
  dropTrain(DRAFT);
  dropOwnDef(DRAFT);
  read.delete(DRAFT);
}
