import type { Layout } from '../../../core/layout';
import { sameBoard } from '../../../core/resize';
import { dropCursor } from '../cursor';
import { ghosts } from '../hand';
import type { Slice } from '../state';
import { stepHere, withPast, withStep } from '../table';

/** Going back and forward from one table to the next, and larger and smaller ones. */
export const tables: Slice<'undo' | 'redo' | 'setBoard'> = (set) => {
  /** The layout as it was before somebody took hold of an edge of the table. */
  let unsized: Layout | null = null;

  return {
    undo: () => {
      dropCursor();
      set((s) => {
        const previous = s.past[s.past.length - 1];
        if (!previous) return s;
        const here = stepHere(s, !!previous.setting);
        return { ...withStep(previous, s), past: s.past.slice(0, -1), future: [here, ...s.future] };
      });
    },

    redo: () => {
      dropCursor();
      set((s) => {
        const next = s.future[0];
        if (!next) return s;
        const here = stepHere(s, !!next.setting);
        return { ...withStep(next, s), past: [...s.past, here], future: s.future.slice(1) };
      });
    },

    setBoard: (board, done = true) =>
      set((s) => {
        const { pieces, scenery } = s.layout;
        const before = unsized?.pieces === pieces && unsized.scenery === scenery ? unsized : s.layout;
        unsized = done ? null : before;
        const layout = { ...s.layout, board };
        const history = done && !sameBoard(before.board, board) ? withPast(s, { layout: before }) : {};
        return { layout, ...history, ...ghosts({ ...s, layout }) };
      }),
  };
};
