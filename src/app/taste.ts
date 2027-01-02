import { create } from 'zustand';
import { jot, recall } from './memo';

/** How whoever plays likes to have things shown, which is kept for the next time. How finely they are drawn is in scene/drawing/pacing.ts. */

const POINTS = 'train-sandbox:points';
const LIGHTING = 'train-sandbox:lighting';
const FOLDED = 'train-sandbox:folded';

/** What stands along the bottom of the window, and can be folded away: the line that says what the mouse and the keys do, and the controller. */
export type Foldable = 'hints' | 'controller';

/** Drawn in washes on paper, as it was from the beginning, or in light as it is outdoors. Either of them has its hours and its weather: see air.ts. */
export const LIGHTINGS = ['studio', 'real'] as const;
export type Lighting = (typeof LIGHTINGS)[number];

interface Taste {
  /** The way that points are set is marked so boldly that it can be told from the other end of the table. */
  boldPoints: boolean;
  setBoldPoints(on: boolean): void;
  lighting: Lighting;
  setLighting(lighting: Lighting): void;
  folded: readonly Foldable[];
  fold(what: Foldable, away: boolean): void;
}

export const useTaste = create<Taste>()((set) => ({
  boldPoints: recall(POINTS) !== 'faint',
  setBoldPoints: (on) => {
    jot(POINTS, on ? 'bold' : 'faint');
    set({ boldPoints: on });
  },
  lighting: LIGHTINGS.find((one) => one === recall(LIGHTING)) ?? (recall(LIGHTING) === 'night' ? 'real' : 'studio'),
  setLighting: (lighting) => {
    jot(LIGHTING, lighting);
    set({ lighting });
  },
  folded: (['hints', 'controller'] as const).filter((one) => recall(FOLDED)?.split(' ').includes(one)),
  fold: (what, away) =>
    set(({ folded }) => {
      const now = [...folded.filter((one) => one !== what), ...(away ? [what] : [])];
      jot(FOLDED, now.join(' '));
      return { folded: now };
    }),
}));
