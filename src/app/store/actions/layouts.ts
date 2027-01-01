import { isBare } from '../../../core/layout';
import { sampleById } from '../../../core/samples';
import { type LayoutFile, type SaveData, type Unreadable, parseFile, tidyName } from '../../../core/save';
import { language, t } from '../../../lang';
import { broughtBy, ownOn } from '../../own/known';
import { dropCursor } from '../cursor';
import { moveFolder } from '../folder';
import { type Kept, freshName, inOrder, newId, surplus } from '../kept';
import { saveOf, tableFrom } from '../saved';
import { type Slice, type State, homeOf } from '../state';
import { putAway, takeStock, throwAway } from '../stock';
import { EMPTY_HANDS, type Table, remember, setTable, toast, withLayout } from '../table';

/** Layouts are put away, and others are put up: samples, those that have been put away, and those that come as files. */

const FULL = t('存满了：先删掉几张，或者导出成文件以后再删');
const REFUSED = t('没存进去：存布局的文件夹打不开，或者写不进去。在“我的布局”里可以换个位置');

const UNREADABLE: Record<Unreadable, (file: string) => string> = {
  newer: (file) => t('“{file}”是更新的版本存的，更新火车沙盘以后才打得开', { file }),
  broken: (file) => t('“{file}”不是火车沙盘的布局，或者已经损坏了', { file }),
};

/** The day and the time, as the name of a table to which nobody has given one. */
const today = (time: number): string => new Date(time).toLocaleString(language, { month: 'long', day: 'numeric', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });

/** What there is to say if there are models on a table that somebody else has brought along, and that are not here. */
function strangersOn(data: SaveData): string | null {
  const { trains, things } = ownOn(data);
  const missing = (ids: string[]): number => ids.filter((id) => !broughtBy(id)).length;
  const [lost, n] = [missing(trains), missing(things)];
  if (lost && n) return t('里面有自带的列车和场景，你这里没有：列车先没放上来，场景先用木桩围着位置。向做它的人要 .tsm 文件，拖进窗口，再打开一次这张布局就好了');
  if (lost) return t('里面有 {n} 种自带的列车，你这里没有，先没放上来。向做它的人要 .tsm 文件，拖进窗口，再打开一次这张布局就好了', { n: lost });
  return n ? t('里面有 {n} 种自带的场景，你这里没有，先用木桩围着位置。向做它的人要 .tsm 文件，拖进窗口就会换上', { n }) : null;
}

/** Would nothing be left of the table if it were cleared now? */
function isUnkept(s: State): boolean {
  const from = homeOf(s) ?? (s.origin && sampleById(s.origin.id));
  return !isBare(s.layout) && !(from && s.origin?.layout === s.layout);
}

type Doings = 'clearTable' | 'loadSample' | 'keep' | 'openKept' | 'renameKept' | 'discard' | 'bringIn' | 'setNaming' | 'lookAgain' | 'movePlace';

export const layouts: Slice<Doings> = (set, get) => {
  /** Write one down, in place of the one with its id if there is one, and of those that are to `go` for it. Returns whether that could be done. */
  const store = (entry: Kept, go: readonly Kept[] = []): boolean => {
    const put = putAway(entry, go);
    if (!put) return false;
    set((s) => ({ kept: inOrder([put, ...s.kept.filter((k) => k.id !== put.id && !go.includes(k))]) }));
    return true;
  };

  /** Why it could not. */
  const refusal = (): string => (globalThis.layoutFolder ? REFUSED : FULL);

  /** The table is about to be cleared for `opened`, or for nothing. Put it away if nobody has. Returns what there is to say of that, after the `change` itself. */
  const rescue = (change: string, opened?: string): State['toast'] => {
    const s = get();
    if (!isUnkept(s)) return toast(t('{change}，可以撤销', { change }), true);
    const [time, home] = [Date.now(), homeOf(s)];
    // it may have been put away like this before, and come back since. If it is to be put up again as it was then, that must not be lost either
    const id = home?.spare && home.id !== opened ? home.id : newId();
    const others = s.kept.filter((k) => k.id !== id);
    const entry: Kept = { id, name: freshName(today(time), others), time, spare: true, data: saveOf(s) };
    if (!store(entry, surplus([entry, ...others], opened))) return toast(t('{change}。原来那张没存过，而“我的布局”满了，没能留下：还想要的话，马上撤销', { change }));
    set({ origin: { id, layout: s.layout } });
    return toast(t('{change}。原来那张没存过，替你留在“我的布局”里了', { change }), true);
  };

  /** Clear the table for another one. `make` puts its trains on the track. */
  const putUp = (id: string, name: string, make: () => Table): void => {
    dropCursor();
    const told = rescue(t('桌面换成了“{name}”', { name }), id);
    const s = get();
    const history = remember(s, true);
    const table = make();
    set({
      ...history,
      ...table,
      ...EMPTY_HANDS,
      origin: { id, layout: table.layout },
      hovered: null,
      waiting: {},
      drawer: null,
      naming: null,
      seat: 'table',
      view: { preset: 'angled', nonce: s.view.nonce + 1 },
      toast: told,
    });
  };

  return {
    clearTable: () => {
      dropCursor();
      if (isBare(get().layout)) return;
      const told = rescue(t('桌面已清空'));
      set((s) => ({
        ...remember(s, true),
        ...withLayout({ board: s.layout.board, pieces: [], scenery: [] }, s),
        origin: null,
        toast: told,
      }));
    },

    loadSample: (id) => {
      const sample = sampleById(id);
      if (sample) putUp(id, t(sample.name), () => setTable(sample));
    },

    keep: (anew = false) => {
      const s = get();
      if (isBare(s.layout)) {
        s.notify(t('桌面还是空的，没有什么可存'));
        return;
      }
      const home = homeOf(s);
      const old = anew ? undefined : home;
      // one that was put away by nobody gets a name now
      const unnamed = !old || !!old.spare;
      const sample = s.origin && sampleById(s.origin.id);
      const model = home && !home.spare ? home.name : t(sample?.name ?? '布局 1');
      const name = unnamed ? freshName(model, s.kept) : old.name;
      const id = old?.id ?? newId();
      if (!store({ id, name, time: Date.now(), data: saveOf(s), file: old?.file })) {
        s.notify(refusal());
        return;
      }
      set({ origin: { id, layout: s.layout }, toast: toast(t('存好了：“{name}”', { name }), true) });
      if (unnamed) set({ drawer: 'mine', naming: id });
    },

    openKept: (id) => {
      const found = get().kept.find((k) => k.id === id);
      if (!found) return;
      putUp(id, found.name, () => tableFrom(found.data));
      const told = strangersOn(found.data);
      // unless there is something to be saved first
      if (told && get().toast?.fine) get().notify(told);
    },

    renameKept: (id, wanted) => {
      const { kept, notify } = get();
      const old = kept.find((k) => k.id === id);
      const name = tidyName(wanted);
      set({ naming: null });
      if (!old || !name || (name === old.name && !old.spare)) return;
      // whoever gives one a name wants to keep it
      const { spare: _, ...rest } = old;
      const others = kept.filter((k) => k.id !== id);
      if (!store({ ...rest, name: freshName(name, others) })) notify(refusal());
    },

    discard: (id) => {
      const gone = get().kept.find((k) => k.id === id);
      if (!gone) return;
      if (!throwAway(gone)) {
        get().notify(t('没能删掉：存布局的文件夹打不开，或者不让改'));
        return;
      }
      set(({ kept }) => ({ kept: kept.filter((k) => k.id !== id), naming: null, toast: toast(t('删掉了“{name}”', { name: gone.name }), true) }));
    },

    bringIn: (files) => {
      // there is something to be said about it
      if (get().admiring) get().admire(false);
      const taken: string[] = [];
      let trouble: string | undefined;
      for (const { name: fileName, text } of files) {
        const file: LayoutFile | Unreadable = parseFile(text);
        if (typeof file === 'string') {
          trouble ??= UNREADABLE[file](fileName);
          continue;
        }
        // it comes right out of the folder
        const known = file.id && get().kept.find(({ id, time }) => id === file.id && time === file.time);
        if (known) {
          taken.push(known.id);
          continue;
        }
        const name = file.name || tidyName(fileName.replace(/\.json$/i, '')) || t('布局 1');
        const id = newId();
        // what somebody has sent is there to be kept
        if (store({ id, name: freshName(name, get().kept), time: Date.now(), data: file.data })) taken.push(id);
        else trouble ??= refusal();
      }
      const { openKept, notify } = get();
      if (files.length === 1 && taken.length) openKept(taken[0]);
      else if (taken.length) {
        set({ drawer: 'mine' });
        const n = taken.length;
        notify(trouble ? t('导入了 {n} 张，其余的不行：{trouble}', { n, trouble }) : t('导入了 {n} 张', { n }), true);
      } else if (trouble) notify(trouble);
    },

    setNaming: (id) => set({ naming: id }),

    lookAgain: async () => {
      const stock = await takeStock();
      if (stock) set(stock);
    },

    movePlace: async () => {
      const moved = await moveFolder();
      if (!moved) return;
      const { lookAgain, notify } = get();
      await lookAgain();
      if ('trouble' in moved) {
        notify(t('没有搬：{trouble}', { trouble: moved.trouble }));
        return;
      }
      const { path, count: n } = moved;
      notify(n ? t('以后布局都存在“{path}”里，原来的 {n} 张也搬过去了', { path, n }) : t('以后布局都存在“{path}”里', { path }), true);
    },
  };
};
