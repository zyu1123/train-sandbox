import type { Drive } from '../drives';

/** What makes the trains of Europe go, and what they warn with, by the id of their type. */
export const EUROPEAN_DRIVES: Record<string, Drive> = {
  ivh: { steam: true, horn: 'baden' },
};
