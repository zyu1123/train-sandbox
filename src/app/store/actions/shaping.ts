import { gradeOf } from '../../../core/gradient';
import { Following } from '../../../core/grading';
import type { Layout } from '../../../core/layout';
import { settled } from '../../../core/scenery';
import { touched } from '../../../core/terrain/brush';
import { crowdedOut, damming, displaced } from '../../../core/terrain/changes';
import { type Ground, groundOf } from '../../../core/terrain/ground';
import { t } from '../../../lang';
import { jot } from '../../memo';
import { dropCursor } from '../cursor';
import type { Slice, State, Tool } from '../state';
import { hanging, remember, toast, withLayout, withPast } from '../table';

/** The table as it was when somebody began to work on its ground, as it is by now, and how high the ground was under the brush. */
interface Stroke {
  before: Layout;
  was: Ground;
  now: Layout;
  start: number;
  /** The track on it, if that goes along. */
  following: Following | null;
}

/** Where it is kept whether the track goes along with the ground. */
export const FOLLOWS = 'train-sandbox:follows';

/** Ground that track is to lie on is levelled at a height that is one of these steps: the bed of a track reaches a little above it, and whoever begins there must not make all of it higher every time. */
const STEP = 0.5;

const DAMMED = t('河遇到了普通轨道，先留着一段路堤：把那一段换成铁路桥，河就通了');
const putAway = (n: number): string => t('有 {n} 样场景没地方站了，先收起来了：撤销就回来', { n });

/** What a hand does to the ground of the table. */
export const shaping: Slice<'pickBrush' | 'setBrushSize' | 'setFollows' | 'regrade' | 'stroke' | 'endStroke' | 'levelAll'> = (set, get) => {
  let stroke: Stroke | null = null;
  /** The table as it came to be when its slopes were last laid anew. Whoever does that again still has the same step to undo. */
  let regraded: Layout | null = null;

  /** Everything that has to follow once the ground is another one than `before`, and perhaps the track too. */
  const settle = (s: State, before: Layout, was: Ground): Partial<State> => {
    const { layout } = s;
    const now = groundOf(layout);
    const gone = new Set([...displaced(layout, was, now), ...crowdedOut(layout, was, now), ...hanging(layout, s.topo)]);
    const count = before.scenery.length - layout.scenery.length + gone.size;
    const known = new Set(damming(before.terrain, before.pieces).map(({ id }) => id));
    const dammed = damming(layout.terrain, layout.pieces).some(({ id }) => !known.has(id));
    const told = [count ? putAway(count) : '', dammed ? DAMMED : ''].filter(Boolean).join('。');
    const scenery = gone.size ? settled(layout.scenery.filter((item) => !gone.has(item))) : null;
    return { ...(scenery && withLayout({ ...layout, scenery }, s)), ...(told && { toast: toast(told) }) };
  };

  /** The table once something else has become of its ground or its track, all in one step. */
  const changed = (s: State, next: Layout, step: Partial<State>): void => {
    const there = { ...step, ...withLayout(next, s) };
    set({ ...there, ...settle({ ...s, ...there }, s.layout, groundOf(s.layout)) });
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

    setFollows: (follows) => {
      jot(FOLLOWS, follows ? 'on' : 'off');
      set({ follows });
    },

    regrade: (gradient) => {
      get().setGradient(gradient);
      const s = get();
      const { mode, follows, layout, topo } = s;
      const following = mode === 'build' && follows ? Following.again(layout, topo, gradeOf(s.gradient)) : null;
      const next = following?.on(layout.terrain);
      if (!next || next.pieces === layout.pieces) return;
      following!.done();
      changed(s, next, layout === regraded ? {} : remember(s));
      regraded = get().layout;
    },

    stroke: (from, to, seconds) => {
      const s = get();
      const { mode, tool, layout, topo, brushSize: size } = s;
      if (mode !== 'build' || tool.type !== 'terrain') return;
      // something else may have changed the table since, and then this is another stroke
      if (stroke?.now !== layout) {
        const was = groundOf(layout);
        // a river flows under a bridge, or round whatever lies on the ground
        const following = s.follows && tool.brush !== 'river' ? new Following(layout, topo, gradeOf(s.gradient)) : null;
        const start = was.at(from.x, from.y);
        stroke = { before: layout, was, now: layout, start: following ? Math.floor(start / STEP) * STEP : start, following };
      }
      const touch = { brush: tool.brush, size, from, to, seconds, start: stroke.start };
      const terrain = touched(layout.terrain, touch);
      const { terrain: _, ...rest } = layout;
      const next = stroke.following?.on(terrain, touch) ?? (terrain ? { ...rest, terrain } : rest);
      if (terrain === layout.terrain && next.pieces === layout.pieces) return;
      const isMoved = next.pieces !== layout.pieces || next.scenery !== layout.scenery;
      set(isMoved ? { ...withLayout(next, s, false), shaping: true } : { layout: next });
      stroke.now = get().layout;
    },

    endStroke: () => {
      const s = get();
      const done = stroke;
      stroke = null;
      const shaping = false;
      if (!done || done.now !== s.layout || done.now === done.before) return void (s.shaping && set({ shaping }));
      done.following?.done();
      set({ shaping, ...withPast(s, { layout: done.before }), ...settle(s, done.before, done.was) });
    },

    levelAll: () => {
      const s = get();
      const { terrain, ...level } = s.layout;
      if (s.mode !== 'build' || !terrain) return;
      stroke = null;
      const following = s.follows ? new Following(s.layout, s.topo, gradeOf(s.gradient)) : null;
      const next = following?.on(undefined) ?? level;
      following?.done();
      changed(s, next, remember(s));
    },
  };
};
