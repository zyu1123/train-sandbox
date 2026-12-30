import { dropCursor } from '../cursor';
import { type Drawer, type Slice, type State, shownNow } from '../state';
import { EMPTY_HANDS, toast } from '../table';

/** Another drawer, or none. Whoever has set the size of the table, and for that has seen all of it from further off, comes back to what has been built. */
const open = (drawer: Drawer | null, { drawer: before, view }: State): Partial<State> => ({
  drawer,
  ...(before === 'size' && drawer !== 'size' && { view: { preset: view.preset, nonce: view.nonce + 1 } }),
});

/** What changes only what is seen: building or running, from where, which drawer is open, what is pointed out, and what is said. */
export const looking: Slice<'setMode' | 'cancel' | 'notify' | 'dismissToast' | 'setView' | 'setSeat' | 'admire' | 'toggleDrawer' | 'point'> = (set, get) => ({
  setMode: (mode) => {
    dropCursor();
    set((s) => ({ mode, seat: 'table', hovered: null, ...EMPTY_HANDS, ...open(null, s) }));
  },

  cancel: () => {
    if (get().admiring) {
      get().admire(false);
      return;
    }
    if (get().drawer) {
      set((s) => open(null, s));
      return;
    }
    if (get().seat !== 'table') {
      set({ seat: 'table' });
      return;
    }
    dropCursor();
    set((s) => {
      if (s.placingTrain) return { placingTrain: false };
      if (s.tool.type !== 'select') return { tool: { type: 'select' }, ghost: null, prop: null };
      return { selected: null };
    });
  },

  notify: (text, fine) => set({ toast: toast(text, fine) }),

  dismissToast: (id) => {
    if (get().toast?.id === id) set({ toast: null });
  },

  setView: (preset, whole) => set((s) => ({ seat: 'table', view: { preset, nonce: s.view.nonce + 1, whole: whole ?? s.drawer === 'size' } })),

  setSeat: (seat) => {
    if (get().chosen === null) return;
    // nobody builds from a seat in the train
    if (seat !== 'table' && get().mode === 'build') get().setMode('run');
    set({ seat });
  },

  admire: (on) => {
    dropCursor();
    // what has been said meanwhile was not to be seen, and is old news
    set((s) => ({ admiring: on, hovered: null, toast: null, ...(on && { ...EMPTY_HANDS, ...open(null, s) }) }));
  },

  toggleDrawer: (drawer, adding) => {
    const shut = get().drawer === drawer && (adding ?? get().adding) === get().adding;
    set((s) => (shut ? open(null, s) : { ...open(drawer, s), adding: adding ?? false }));
    if (shut || drawer !== 'size') return;
    // whoever wants another table has nothing else in hand, and wants to see all of this one
    dropCursor();
    set(EMPTY_HANDS);
    get().setView(get().view.preset);
  },

  point: (what) =>
    set((s) => {
      if (!s.drawer || shownNow(s)?.key === what.key) return { shown: null };
      return { shown: { ...what, from: s.drawer, layout: s.layout }, seat: 'table' };
    }),
});
