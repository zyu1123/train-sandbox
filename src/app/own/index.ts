import { fromBytes, toBytes } from '../../core/own/bytes';
import { type OwnModel, modelFrom, wordsFrom, written } from '../../core/own/model';
import { fileNameOf } from '../../core/save';
import { typesIn } from '../../data/trains/row';
import { t } from '../../lang';
import { type State, useStore } from '../store';
import { folder } from './folder';
import { broughtBy, drop, fetchModel, take } from './known';

/** What can be done with the models that players have brought along, once they are made. */

/** What the names of their files end with. */
export const ENDING = '.tsm';

const say = (text: string, fine = false): void => useStore.getState().notify(text, fine);

/** Write one down. It takes the place of the one from before, if there is any. Returns whether there was room for it. */
export async function keepModel(model: OwnModel): Promise<boolean> {
  const file = await folder.write(fileNameOf(model.name) + ENDING, toBytes(written(model)), broughtBy(model.id)?.file);
  if (file === null) {
    say(t('模型没有存下来：硬盘可能满了，或者那个文件夹不让写'));
    return false;
  }
  take({ file, words: wordsFrom(written(model))! }, model);
  useStore.getState().renewed(model.id);
  return true;
}

/** Change what is written about one. What it looks like stays as it is. */
export async function changeModel(id: string, changes: Partial<Pick<OwnModel, 'name' | 'about' | 'train' | 'free'>>): Promise<boolean> {
  const model = await fetchModel(id);
  if (model) return keepModel({ ...model, ...changes, time: Math.max(Date.now(), model.time + 1) });
  say(t('这个模型的文件读不出来了，可能已经被删掉'));
  return false;
}

/** Is it on the table, or in somebody's hand? */
const isOut = ({ trains, layout, tool }: State, id: string): boolean =>
  trains.some(({ spec }) => spec.type === id || spec.behind?.type === id || typesIn(spec.row ?? []).includes(id)) || layout.scenery.some(({ kind }) => kind === id) || (tool.type === 'scenery' && tool.kind === id);

/** Throw one away for good. Returns whether that was done. */
export async function forgetModel(id: string): Promise<boolean> {
  const brought = broughtBy(id);
  if (!brought) return false;
  const isTrain = brought.words.what === 'train';
  if (isOut(useStore.getState(), id)) {
    say(isTrain ? t('桌上还有这种车，先把它收起来再删') : t('桌上还摆着它，先收起来再删'));
    return false;
  }
  if (!(await folder.remove(brought.file))) {
    say(t('没有删掉：文件可能正被别的程序占着'));
    return false;
  }
  drop(id);
  if (isTrain) useStore.getState().renewed(id);
  return true;
}

/** All of its file, to be sent to somebody. */
export async function fileOf(id: string): Promise<{ name: string; bytes: Uint8Array<ArrayBuffer> } | null> {
  const brought = broughtBy(id);
  const bytes = brought ? await folder.read(brought.file) : null;
  if (brought && bytes) return { name: brought.words.name + ENDING, bytes };
  say(t('这个模型的文件读不出来了，可能已经被删掉'));
  return null;
}

/** The files of those of them that are here, by names that no two of them have in common. */
export async function filesOf(ids: readonly string[]): Promise<Record<string, Uint8Array>> {
  const files: Record<string, Uint8Array> = {};
  for (const id of ids) {
    const file = broughtBy(id)?.file;
    const bytes = file !== undefined && (await folder.read(file));
    if (bytes) files[file] = bytes;
  }
  return files;
}

/** No model that has been made here is as large as this. */
const TOO_LARGE = 200e6;

/** Take in the files of models that somebody else has made. Returns the last one of those that are there now. */
export async function takeModels(files: readonly File[]): Promise<OwnModel | null> {
  let last: OwnModel | null = null;
  for (const file of files) {
    const bytes = file.size > TOO_LARGE ? null : await file.arrayBuffer().catch(() => null);
    const model = bytes && modelFrom(fromBytes(new Uint8Array(bytes)));
    if (!model) {
      say(t('“{file}”打不开：文件可能坏了，或者是更新的版本存的', { file: file.name }));
      continue;
    }
    // somebody may have changed the one that is here already since they got it
    const mine = broughtBy(model.id)?.words;
    if (mine && mine.time >= model.time) say(t('“{name}”已经有了', { name: mine.name }), true);
    else if (!(await keepModel(model))) return last;
    last = model;
  }
  return last;
}
