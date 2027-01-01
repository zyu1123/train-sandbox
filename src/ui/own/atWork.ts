import { create } from 'zustand';
import { keepModel } from '../../app/own';
import { setDraft } from '../../app/own/known';
import { specAtHand, useStore } from '../../app/store';
import type { OwnModel, OwnWords, Role } from '../../core/own/model';
import { boundsOf } from '../../core/own/soup';
import { tidyName } from '../../core/save';
import { trainType } from '../../data/trains';
import { t } from '../../lang';
import { type AtWork, type Understood, begun, draftOf, finished, understood } from '../../scene/own/bench';
import { type Raw, bring } from '../../scene/own/raw';
import { Unreadable } from '../../scene/own/read';

/** What somebody is making of the files that they have brought along. It stays as it is when the drawer is shut, until they are done with it. */

/** What is written on the card of a train or of a thing, and how it runs or stands. */
export type Words = Pick<AtWork, 'name' | 'about' | 'like' | 'top' | 'hauls' | 'free'>;

interface Bench {
  work: AtWork | null;
  /** The part of it that is being seen to. */
  role: Role;
  /** What it looks like so far, and what is to be said of its vehicles. */
  draft: OwnModel | null;
  likes: Partial<Record<Role, Understood | null>>;
  /** What is being done just now, and why the last thing could not be done. */
  doing: string | null;
  trouble: string | null;
  /** One that is there already, of which somebody is changing the words. */
  changing: OwnWords | null;
  /** The last one that has been made or taken in: that is what they want to see now. */
  fresh: string | null;
}

export const useBench = create<Bench>(() => ({ work: null, role: 'head', draft: null, likes: {}, doing: null, trouble: null, changing: null, fresh: null }));

/** With more faces than this one of them is more than the table can bear. */
const MOST = 40_000;
/** So many milliseconds after the last change the picture is taken again. */
const SETTLED = 140;

/** Only the last thing that somebody has asked for counts. */
let asked = 0;
let timer: ReturnType<typeof setTimeout> | undefined;

function draw(): void {
  const { work } = useBench.getState();
  if (!work) return;
  try {
    const draft = draftOf(work);
    setDraft(draft);
    useBench.setState({ draft, likes: Object.fromEntries((Object.keys(work.parts) as Role[]).map((role) => [role, understood(work, role)])) });
  } catch (error) {
    console.error(error);
    useBench.setState({ trouble: t('这样做不成，换个方向或者尺寸试试') });
  }
}

/** Go on with it as it is to be now. */
export function change(changes: Partial<AtWork>, role?: Role): void {
  const { work: before } = useBench.getState();
  if (!before) return;
  const work = { ...before, ...changes };
  useBench.setState({ work, trouble: null, ...(role && { role }) });
  // what is only written on its card does not change what it looks like
  if (work.parts === before.parts && work.like === before.like) return;
  clearTimeout(timer);
  timer = setTimeout(draw, SETTLED);
}

/** Write something else on the card of one that is there already. */
export const beginChanging = (words: OwnWords): void => useBench.setState({ changing: words, trouble: null, fresh: null });

/** Look after another part of it. */
export const turnTo = (role: Role): void => useBench.setState({ role, trouble: null });

/** Have done with it, whether something has come of it or not. */
export function putAway(): void {
  asked++;
  clearTimeout(timer);
  setDraft(null);
  useBench.setState({ work: null, role: 'head', draft: null, likes: {}, doing: null, trouble: null, changing: null });
}

/** Do something that takes a while, and say what it is meanwhile, or why it could not be done. */
async function busy<T>(task: (tell: (doing: string) => void) => Promise<T>): Promise<T | null> {
  const mine = ++asked;
  const isMine = (): boolean => mine === asked;
  try {
    const done = await task((doing) => isMine() && useBench.setState({ doing, trouble: null }));
    return isMine() ? done : null;
  } catch (error) {
    if (!(error instanceof Unreadable)) console.error(error);
    if (isMine()) useBench.setState({ trouble: error instanceof Unreadable ? error.message : t('这个模型处理不了，换一种格式导出再试试') });
    return null;
  } finally {
    if (isMine()) useBench.setState({ doing: null });
  }
}

/** Something so much longer than it is wide and high is a train, as a rule. */
const LONG = 2.8;
function looksLikeTrain({ soup }: Raw): boolean {
  const { min, max } = boundsOf(soup);
  const [longest, next] = max.map((far, k) => far - min[k]).sort((a, b) => b - a);
  return longest > LONG * next;
}

/** The one of ours that the train at hand is, or that it runs like. */
const likeAtHand = (): string => {
  const { id, like } = trainType(specAtHand(useStore.getState()).type);
  return like ?? id;
};

/** Read these files, for the part that is being seen to if there is something at work already, or for something new: a train or a thing, or whatever it looks like. */
export async function bringFiles(files: readonly File[], what?: OwnWords['what']): Promise<void> {
  useBench.setState({ changing: null, fresh: null });
  const raw = await busy((tell) => bring(files, MOST, tell));
  if (!raw) return;
  const { work, role } = useBench.getState();
  if (work) {
    change({ parts: { ...work.parts, [role]: begun(raw, role, work.like) } });
    return;
  }
  const [kind, like] = [what ?? (looksLikeTrain(raw) ? 'train' : 'thing'), likeAtHand()];
  const name = tidyName(files.find(({ name: one }) => !/\.(mtl|bin|png|jpe?g|webp|bmp|gif)$/i.test(one))?.name.replace(/\.[^.]*$/, '') ?? '');
  useBench.setState({ work: { what: kind, parts: {}, name, about: '', like, hauls: false, free: false } });
  const first = kind === 'train' ? 'head' : 'thing';
  change({ parts: { [first]: begun(raw, first, like) } }, first);
}

/** It is to be a train after all, or a thing. */
export function makeOf(what: OwnWords['what']): void {
  const { work, role } = useBench.getState();
  const raw = work && (work.parts[role] ?? work.parts.head ?? work.parts.thing)?.raw;
  if (!raw || work.what === what) return;
  const first = what === 'train' ? 'head' : 'thing';
  change({ what, parts: { [first]: begun(raw, first, work.like) } }, first);
}

/** There is no such part after all. */
export function leaveOut(role: Role): void {
  const { work } = useBench.getState();
  if (!work) return;
  const { [role]: _, ...parts } = work.parts;
  change({ parts }, 'head');
}

/** It is done: make it for good, and put it with the others. Returns whether that went well. */
export async function finish(): Promise<boolean> {
  const { work } = useBench.getState();
  if (!work) return false;
  const model = await busy(async (tell) => {
    const made = await finished(work, tell);
    return (await keepModel(made)) ? made : null;
  });
  if (!model) return false;
  putAway();
  useBench.setState({ fresh: model.id });
  return true;
}
