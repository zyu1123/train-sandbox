import { coachIn, trainType } from '../../../data/trains';
import { isLoose, unitsOf } from '../../fleet';
import { dropCursor } from '../cursor';
import { type Drawer, type Seat, type Slice, type State, carNow, chosenTrain, shownNow, seatsIn } from '../state';
import { EMPTY_HANDS, toast } from '../table';

/** Another drawer, or none. Whoever has set the size of the table, and for that has seen all of it from further off, comes back to what has been built. */
const open = (drawer: Drawer | null, { drawer: before, view }: State): Partial<State> => ({
  drawer,
  ...(before === 'size' && drawer !== 'size' && { view: { preset: view.preset, nonce: view.nonce + 1 } }),
});

/** The same with none of them open. */
export const closed = (s: State): Partial<State> => open(null, s);

/** What changes only what is seen: building or running, from where, which drawer is open, what is pointed out, and what is said. */
export const looking: Slice<'setMode' | 'cancel' | 'notify' | 'dismissToast' | 'setView' | 'setSeat' | 'standUp' | 'setCar' | 'admire' | 'toggleDrawer' | 'point'> = (set, get) => ({
  setMode: (mode) => {
    dropCursor();
    set((s) => ({ mode, seat: 'table', hovered: null, shunting: false, ...EMPTY_HANDS, ...closed(s) }));
  },

  cancel: () => {
    if (get().admiring) {
      get().admire(false);
      return;
    }
    // what has been picked up is put back first of all, and then whatever was picked out is let go
    if (get().tool.type === 'lift') {
      get().putDown(false);
      return;
    }
    if (get().drawer) {
      set(closed);
      return;
    }
    if (get().seat !== 'table') {
      set({ seat: 'table' });
      return;
    }
    const { tool, endRoad } = get();
    if (tool.type === 'scenery' && tool.begun) {
      endRoad();
      return;
    }
    dropCursor();
    set((s) => {
      if (s.placingTrain) return { placingTrain: false };
      if (s.tool.type === 'area' && s.tool.picked.length) return { tool: { type: 'area', picked: [] } };
      if (s.tool.type !== 'select') return { tool: { type: 'select' }, ghost: null, prop: null };
      if (s.shunting) return { shunting: false, hovered: null };
      return { selected: null };
    });
  },

  notify: (text, fine) => set({ toast: toast(text, fine) }),

  dismissToast: (id) => {
    if (get().toast?.id === id) set({ toast: null });
  },

  setView: (preset, whole) => set((s) => ({ seat: 'table', view: { preset, nonce: s.view.nonce + 1, whole: whole ?? s.drawer === 'size' } })),

  setSeat: (wanted) => {
    const { chosen } = get();
    // there is no cab where there is no engine
    const seat = (wanted === 'cab' || wanted === 'drive') && chosen !== null && isLoose(chosen) ? 'table' : wanted;
    if (chosen === null || !seatsIn(get()).includes(seat)) return;
    // nobody builds from a seat in the train
    if (seat !== 'table' && get().mode === 'build') get().setMode('run');
    // whoever sits down somewhere is in that coach, and goes along with it afterwards
    const s = get();
    const train = seat === 'saloon' && chosenTrain(s);
    const goesIn = (one: Seat): boolean => one === 'saloon' || one === 'works';
    set({ seat, ...(goesIn(seat) && !goesIn(s.seat) && { stood: { seat: s.seat, car: s.car } }), ...(train && { car: coachIn(trainType(train.spec.type), unitsOf(train.spec), carNow(s)) }) });
  },

  standUp: () => {
    const { stood } = get();
    if (!stood || !seatsIn(get()).includes(stood.seat)) set({ seat: 'table' });
    else set(stood);
  },

  setCar: (car) => {
    const s = get();
    const train = chosenTrain(s);
    if (!train) return;
    const units = unitsOf(train.spec);
    const next = ((car % units.length) + units.length) % units.length;
    // from the table one goes there, and from a seat as well if there is none in that one
    const stays = s.seat === 'beside' || s.seat === 'orbit' || s.seat === 'along' || (s.seat === 'saloon' && coachIn(trainType(train.spec.type), units, next) === next);
    set({ car: next });
    if (!stays) get().setSeat('beside');
  },

  admire: (on) => {
    dropCursor();
    // what has been said meanwhile was not to be seen, and is old news
    set((s) => ({ admiring: on, hovered: null, toast: null, ...(on && { shunting: false, ...EMPTY_HANDS, ...closed(s) }) }));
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
