import { describe, expect, it } from 'vitest';
import { LOOPS } from './recipes';
import { HALL, KEYS, make } from './sounds';
import { type Samples, loudness, peakOf } from './tape';

/** The furthest that a sound jumps from one sample to the next. */
const steepest = (x: Samples): number => x.reduce((most, v, i) => (i ? Math.max(most, Math.abs(v - x[i - 1])) : 0), 0);

describe('the sounds', () => {
  it('are all as loud as can be, and end in silence', { timeout: 30_000 }, () => {
    const single = KEYS.filter((key) => key !== HALL && !(key in LOOPS));
    expect(single.length).toBeGreaterThan(100);
    for (const key of single) {
      const [x] = make(key);
      expect(Number.isFinite(loudness(x)), key).toBe(true);
      expect(peakOf(x), key).toBeGreaterThan(0.95);
      expect(peakOf(x), key).toBeLessThanOrEqual(1.0001);
      expect(Math.abs(x[x.length - 1]), key).toBeLessThan(0.001);
      expect(loudness(x.slice(-Math.round(x.length / 50))), key).toBeLessThan(0.05);
    }
  });

  it('that go on for ever are all of one loudness, and go round without a click', () => {
    for (const key of Object.keys(LOOPS)) {
      const [x] = make(key);
      expect(loudness(x), key).toBeCloseTo(1, 5);
      expect(Math.abs(x[0] - x[x.length - 1]), key).toBeLessThanOrEqual(steepest(x));
    }
  });

  it('come out the same every time', () => {
    for (const key of ['joint:0', 'car:1', HALL]) expect(make(key)).toEqual(make(key));
    expect(make('joint:0')).not.toEqual(make('joint:1'));
  });

  it('have a different echo for each ear', () => {
    const [left, right] = make(HALL);
    expect(left.length).toBe(right.length);
    expect(left).not.toEqual(right);
  });
});
