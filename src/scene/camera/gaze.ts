import { clamp } from '../../core/math';
import { CLICK_SLOP } from '../crowds';

/**
 * Where somebody looks who sits at the front of a train. Their head turns with
 * the mouse and with the keys, as far as back along the train, and it stays as
 * it is while the train goes on: whoever looks out at the side has the land go
 * by there.
 */

/** How far the head is turned to the right, and how far up, in radians. Both are nothing while it looks straight ahead. */
export interface Look {
  right: number;
  up: number;
}
const WAYS = ['right', 'up'] as const;

/** The furthest it turns to either side, up and down. */
export const ROUND = 2.8;
const [UP, DOWN] = [0.8, 0.6];
/** The mouse turns it by so much if it is drawn as far as the window is high. */
const SWEEP = 2.8;
/** Let go so near to straight ahead, it does look straight ahead. */
const NEARLY = 0.07;
/** Seconds in which it follows the hand, more or less, and in which it turns back to the front by itself. */
const [FOLLOWING, RETURNING] = [0.07, 0.15];
/** Nobody sees less than this. */
const STILL = 1e-4;

export class Gaze {
  readonly now: Look = { right: 0, up: 0 };
  /** Where it is turning to. */
  private readonly aim: Look = { right: 0, up: 0 };
  private held = false;
  private returning = false;

  /** Turns the head by so much more. */
  turn(right: number, up: number): void {
    this.returning = false;
    this.aim.right = clamp(this.aim.right + right, -ROUND, ROUND);
    this.aim.up = clamp(this.aim.up + up, -DOWN, UP);
  }

  /** Has it turn back to the front. */
  ahead(): void {
    this.returning = true;
  }

  /** What was on the right is on the left: the train goes the other way now, and is driven from its other end. */
  mirror(): void {
    this.now.right *= -1;
    this.aim.right *= -1;
  }

  /** Looks straight ahead from the start, and then wherever the mouse draws the picture on the `page`. Calls `moved` whenever there is something to do for `step`. Returns what ends that. */
  listen(page: HTMLElement, moved: () => void): () => void {
    Object.assign(this.now, { right: 0, up: 0 });
    Object.assign(this.aim, this.now);
    this.held = this.returning = false;
    let hand: Pick<PointerEvent, 'pointerId' | 'clientX' | 'clientY'> | null = null;
    /** How far the hand has gone since it went down, in pixels. */
    let gone = 0;
    const ended = new AbortController();
    const { signal } = ended;
    const letGo = ({ pointerId }: PointerEvent): void => {
      if (hand?.pointerId !== pointerId) return;
      hand = null;
      this.held = false;
      moved();
    };
    page.addEventListener(
      'pointerdown',
      (e) => {
        if (hand && hand.pointerId !== e.pointerId) return;
        hand = e;
        gone = 0;
        this.held = true;
        page.setPointerCapture(e.pointerId);
      },
      { signal },
    );
    page.addEventListener(
      'pointermove',
      (e) => {
        if (hand?.pointerId !== e.pointerId) return;
        // the button may have come up where nobody heard of it
        if (!e.buttons) return letGo(e);
        const [x, y] = [e.clientX - hand.clientX, e.clientY - hand.clientY];
        const angle = SWEEP / page.clientHeight;
        // the picture goes along with the hand, and so the head goes the other way
        this.turn(-x * angle, y * angle);
        gone += Math.hypot(x, y);
        hand = e;
        moved();
      },
      { signal },
    );
    for (const end of ['pointerup', 'pointercancel'] as const) page.addEventListener(end, letGo, { signal });
    page.addEventListener(
      'dblclick',
      () => {
        // whoever draws the picture on again and again does not want to go back
        if (gone > CLICK_SLOP) return;
        this.ahead();
        moved();
      },
      { signal },
    );
    page.addEventListener('contextmenu', (e) => e.preventDefault(), { signal });
    return () => ended.abort();
  }

  /** Moves the head on by `dt` seconds. Returns whether it is still on its way. `steered` tells that somebody holds a key for it. */
  step(dt: number, steered: boolean): boolean {
    const { now, aim } = this;
    for (const way of WAYS) {
      if (this.returning) aim[way] *= Math.exp(-dt / RETURNING);
      if (!this.held && !steered && Math.abs(aim[way]) < NEARLY) aim[way] = 0;
      const rest = aim[way] - now[way];
      now[way] = Math.abs(rest) < STILL ? aim[way] : now[way] + rest * (1 - Math.exp(-dt / FOLLOWING));
    }
    if (this.returning && !aim.right && !aim.up) this.returning = false;
    return this.returning || WAYS.some((way) => now[way] !== aim[way]);
  }
}
