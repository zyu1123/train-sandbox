import { describe, expect, it } from 'vitest';
import { Frames, timesOf } from './frames';

describe('the pictures of a while', () => {
  /** Sixty of them a second for so many seconds, from `start` on. */
  function run(frames: Frames, start: number, seconds: number): number {
    const count = Math.round(60 * seconds);
    for (let i = 0; i < count; i++) frames.add(start + (i * 1000) / 60, i ? 1000 / 60 : null, 2);
    return start + 1000 * seconds;
  }

  it('are counted by the second', () => {
    const frames = new Frames();
    const end = run(frames, 0, 3);
    expect(frames.rate(end)).toBeGreaterThanOrEqual(59);
    expect(frames.rate(end)).toBeLessThanOrEqual(60);
    expect(frames.rate(end + 500)).toBeCloseTo(30, -1);
    expect(frames.rate(end + 5000)).toBe(0);
  });

  it('are not late because nothing has moved in between', () => {
    const frames = new Frames();
    const end = run(frames, 0, 1);
    run(frames, end + 20_000, 1);
    expect(frames.long).toBe(0);
    expect(timesOf(frames.gaps)!.most).toBeCloseTo(16.7, 1);
  });

  it('are late when the next one takes long', () => {
    const frames = new Frames();
    const end = run(frames, 0, 1);
    frames.add(end + 120, 120, 100);
    frames.add(end + 160, 40, 3);
    expect(frames.long).toBe(1);
    expect(timesOf(frames.gaps)).toMatchObject({ most: 120 });
    expect(timesOf(frames.works)).toMatchObject({ most: 100, p95: 2 });
  });

  it('are forgotten after ten seconds, but not how many were late', () => {
    const frames = new Frames();
    frames.add(0, 300, 280);
    run(frames, 1000, 11);
    expect(timesOf(frames.gaps)!.most).toBeLessThan(17);
    expect(frames.long).toBe(1);
  });
});

describe('a list of times', () => {
  it('has a middle, an end, and hardly anything beyond the 95th of a hundred', () => {
    const list = Array.from({ length: 100 }, (_, i) => i + 1).reverse();
    expect(timesOf(list)).toEqual({ mean: 50.5, p95: 95, most: 100 });
    expect(timesOf([7])).toEqual({ mean: 7, p95: 7, most: 7 });
    expect(timesOf([])).toBeNull();
  });
});
