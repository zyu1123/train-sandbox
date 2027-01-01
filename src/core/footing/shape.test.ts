import { describe, expect, it } from 'vitest';
import { pose } from '../math';
import { type Ground, overlap } from '../scenery/patches';
import { legAt, takenBy } from './shape';

/** So much more room than its foot takes a leg wants round it. */
const SPARE = 0.5;

describe('where a leg cannot stand', () => {
  it('is just where its foot would overlap with something', () => {
    let seed = 7;
    const random = (from: number, to: number): number => {
      seed = (seed * 16807) % 2147483647;
      return from + (seed / 2147483647) * (to - from);
    };
    let taken = 0;
    for (let n = 0; n < 400; n++) {
      const on = pose(random(-50, 50), random(-50, 50), random(-4, 4));
      const h = n % 5 ? random(-4, 4) : on.h + (n % 4) * (Math.PI / 2);
      const patch: Ground = { x: random(-90, 90), y: random(-90, 90), r: n % 3 ? 0 : random(1, 30), w: random(1, 60), d: random(1, 20), c: Math.cos(h), s: Math.sin(h) };
      const [from, to] = takenBy(patch, on, SPARE) ?? [0, 0];
      for (let at = -120; at <= 120; at += 0.5) {
        // right at the edge of it either answer will do
        if (from < to && Math.min(Math.abs(at - from), Math.abs(at - to)) < 1e-3) continue;
        const foot = legAt(on, at);
        const isTaken = overlap({ ...foot, w: foot.w + SPARE, d: foot.d + SPARE }, patch);
        expect(at > from && at < to, `${n} at ${at}`).toBe(isTaken);
        if (isTaken) taken++;
      }
    }
    expect(taken).toBeGreaterThan(5000);
  });
});
