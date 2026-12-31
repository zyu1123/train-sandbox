import type { Layout } from '../../../core/layout';
import { settled } from '../../../core/scenery';
import { touched } from '../../../core/terrain/brush';
import { damming, displaced } from '../../../core/terrain/changes';
import { type Ground, groundOf } from '../../../core/terrain/ground';
import { t } from '../../../lang';
import { dropCursor } from '../cursor';
import type { Slice, State, Tool } from '../state';
import { remember, toast, withLayout, withPast } from '../table';

/** The table as it was when somebody began to work on its ground, as it is by now, and how high the ground was under the brush. */
interface Stroke {
  before: Layout;
  was: Ground;
  now: Layout;
  start: number;
}

const DAMMED = t('河遇到了普通轨道，先留着一段路堤：把那一段换成铁路桥，河就通了');
const putAway = (n: number): string => t('有 {n} 样场景没地方站了，先收起来了：撤销就回来', { n });

/** What a hand does to the ground of the table. */
export const shaping: Slice<'pickBrush' | 'setBrushSize' | 'stroke' | 'endStroke' | 'levelAll'> = (set, get) => {
  let stroke: Stroke | null = null;

  /** Everything that has to follow once the ground is another one than `before`. */
  const settle = (s: State, before: Layout, was: Ground): Partial<State> => {
    const { layout } = s;
    const gone = new Set(displaced(layout, was, groundOf(layout)));
    const known = damming(before.terrain, layout.pieces);
    const dammed = damming(layout.terrain, layout.pieces).some((piece) => !known.includes(piece));
    const told = [gone.size ? putAway(gone.size) : '', dammed ? DAMMED : ''].filter(Boolean).join('。');
    const scenery = gone.size ? settled(layout.scenery.filter((item) => !gone.has(item))) : null;
    return { ...(scenery && withLayout({ ...layout, scenery }, s)), ...(told && { toast: toast(told) }) };
  };

  return {
    pickBrush: (brush) => {
      dropCursor();
      set(({ tool: held }) => {
        const tool: Tool = held.type === 'terrain' && held.brush === brush ? { type: 'select' } : { type: 'terrain', brush };
        return { tool, selected: null, hovered: null, ghost: null, prop: null };
      });
    },

    setBrushSize: (brushSize) => set({ brushSize }),

    stroke: (from, to, seconds) => {
      const { mode, tool, layout, brushSize: size } = get();
      if (mode !== 'build' || tool.type !== 'terrain') return;
      // something else may have changed the table since, and then this is another stroke
      if (stroke?.now !== layout) {
        const was = groundOf(layout);
        stroke = { before: layout, was, now: layout, start: was.at(from.x, from.y) };
      }
      const terrain = touched(layout.terrain, { brush: tool.brush, size, from, to, seconds, start: stroke.start });
      if (terrain === layout.terrain) return;
      const { terrain: _, ...rest } = layout;
      stroke.now = terrain ? { ...rest, terrain } : rest;
      set({ layout: stroke.now });
    },

    endStroke: () => {
      const s = get();
      const done = stroke;
      stroke = null;
      if (!done || done.now !== s.layout || done.now === done.before) return;
      set({ ...withPast(s, { layout: done.before }), ...settle(s, done.before, done.was) });
    },

    levelAll: () => {
      const s = get();
      const { terrain, ...layout } = s.layout;
      if (s.mode !== 'build' || !terrain) return;
      stroke = null;
      set({ ...remember(s), layout, ...settle({ ...s, layout }, s.layout, groundOf(s.layout)) });
    },
  };
};
