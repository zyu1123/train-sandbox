import { describe, expect, it } from 'vitest';
import { tiled } from './tiles';

const area = ([a, b, c]: readonly { of: readonly number[] }[]): number => {
  const [[, ax, ay], [, bx, by], [, cx, cy]] = [a.of, b.of, c.of];
  return Math.abs((bx - ax) * (cy - ay) - (by - ay) * (cx - ax));
};

describe('a picture that comes again and again', () => {
  it('leaves a face alone that has only one of it, and moves it to the first', () => {
    const [whole, ...others] = tiled([[3.1, 7.2], [3.9, 7.2], [3.9, 7.9]])!;
    expect(others).toEqual([]);
    expect(whole.map(({ of }) => of)).toEqual([[1, 0, 0], [0, 1, 0], [0, 0, 1]]);
    expect(whole[1].u).toBeCloseTo(0.9, 6);
    expect(whole[2].v).toBeCloseTo(0.9, 6);
  });

  it('cuts one with several of it, so that nothing is missing and nothing is there twice', () => {
    const parts = tiled([[-1.5, 0], [2.5, 0], [2.5, 3]])!;
    expect(parts.reduce((sum, part) => sum + area(part), 0)).toBeCloseTo(1, 6);
    for (const { of: [a, b, c], u, v } of parts.flat()) {
      const [at, up] = [-1.5 * a + 2.5 * b + 2.5 * c, 3 * c];
      expect(Math.abs(Math.sin(Math.PI * (at - u)))).toBeCloseTo(0, 5);
      expect(Math.abs(Math.sin(Math.PI * (up - v)))).toBeCloseTo(0, 5);
      expect(Math.min(u, v)).toBeGreaterThanOrEqual(0);
      expect(Math.max(u, v)).toBeLessThanOrEqual(1);
    }
  });

  it('gives up where there are hundreds of it', () => {
    expect(tiled([[0, 0], [40, 0], [40, 40]])).toBeNull();
    expect(tiled([[0, 0], [NaN, 0], [1, 1]])).toBeNull();
  });
});
