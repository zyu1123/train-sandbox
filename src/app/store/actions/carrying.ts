import { carriedOver, NOWHERE, slidUnder, wayFor, wayToMiddle } from '../../../core/carry';
import { isBare } from '../../../core/layout';
import { t } from '../../../lang';
import { type Slice, carryingNow } from '../state';
import { withLayout, withPast } from '../table';

/** Everything on the table taken in hand at once, and moved over it. */
export const carrying: Slice<'takeAll' | 'carry' | 'setDown' | 'centre'> = (set, get) => ({
  takeAll: () => {
    const { layout, tool, setMode, notify } = get();
    if (tool.type !== 'all' && isBare(layout)) {
      notify(t('桌上还没有东西可以搬'));
      return;
    }
    // with nothing else in hand, and no drawer open
    setMode('build');
    if (tool.type !== 'all') set({ tool: { type: 'all' } });
  },

  carry: (wanted) =>
    set((s) => {
      const held = carryingNow(s);
      const before = held?.before ?? s.layout;
      const way = wayFor(before, wanted);
      const was = held?.way ?? NOWHERE;
      if (way.x === was.x && way.y === was.y) return s;
      const layout = { ...before, board: slidUnder(before.board, way) };
      return { layout, carrying: { way, before, layout } };
    }),

  setDown: () =>
    set((s) => {
      const held = carryingNow(s);
      if (!held) return s.carrying ? { carrying: null } : s;
      const { way, before } = held;
      // it may have come back to where it was
      if (!way.x && !way.y) return { layout: before, carrying: null };
      return { ...withPast(s, { layout: before }), ...withLayout(carriedOver(before, way), s), carrying: null };
    }),

  centre: () => {
    const { layout, carry, setDown } = get();
    carry(wayToMiddle(layout));
    setDown();
  },
});
