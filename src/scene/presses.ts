import type { ThreeEvent } from '@react-three/fiber';

/** Hears that the mouse has gone down on something on the table, or on none of it. */
type Press = (id: string | null, e: ThreeEvent<PointerEvent>) => void;

let taker: Press | null = null;
let spent = false;

/**
 * What comes of it when the mouse goes down on the table depends on what is in
 * hand, and whatever lies there does not know that. It only passes it on to
 * whoever has a use for it at the moment.
 */
export const presses = {
  tell: (id: string | null, e: ThreeEvent<PointerEvent>): void => {
    spent = false;
    taker?.(id, e);
  },

  /** From now on this one has a use for it. Returns what puts an end to that. */
  take: (press: Press): (() => void) => {
    taker = press;
    return () => {
      if (taker === press) taker = null;
    };
  },

  /** The mouse has done something since it went down: that it comes up again is no click. */
  spend: (): void => {
    spent = true;
  },
  get spent(): boolean {
    return spent;
  },
};
