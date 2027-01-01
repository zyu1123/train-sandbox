import { describe, expect, it } from 'vitest';
import { GRADIENTS, LEAST, STEEPEST, USUAL, gradeOf, gradientOf, nextGradient } from './gradient';
import { GRADE, PIECES, canSlope, sloped, steepnessOf } from './pieces';

describe('how steep a slope is', () => {
  it('is told in thousandths, and the usual one is a step of the piers for every 140 mm', () => {
    expect(gradeOf(USUAL)).toBe(GRADE);
    expect(gradeOf(80)).toBe(0.08);
    for (const one of [...GRADIENTS, 66.7, 12.3]) expect(gradientOf(gradeOf(one))).toBe(one);
  });

  it('goes up and down by steps, the usual one among them, and not beyond the last', () => {
    const walk = (from: number, way: 1 | -1): number[] => {
      const all = [from];
      while (nextGradient(all.at(-1)!, way) !== all.at(-1)) all.push(nextGradient(all.at(-1)!, way));
      return all;
    };
    expect(walk(LEAST, 1)).toEqual(GRADIENTS);
    expect(walk(STEEPEST, -1)).toEqual([...GRADIENTS].reverse());
    // whoever has written a number of their own goes on from there
    expect([nextGradient(66.7, 1), nextGradient(66.7, -1), nextGradient(37, -1), nextGradient(35, 1)]).toEqual([70, 65, USUAL, USUAL]);
  });

  it('is as great for every piece, whatever its length', () => {
    for (const gradient of [LEAST, USUAL, 66.7, STEEPEST]) {
      for (const flat of PIECES.filter(canSlope)) {
        const [up, down] = [sloped(flat, 0, 1, 20, gradeOf(gradient)), sloped(flat, 1, -1, 35, gradeOf(gradient))];
        if (flat.paths[0].len * gradeOf(gradient) > 35) continue;
        expect([up, down].map((def) => gradientOf(steepnessOf(def))), `${flat.id} at ${gradient}`).toEqual([gradient, gradient]);
        expect(up.rise).toBeGreaterThan(0);
        // laid by its far end, one that falls from there climbs from its first end to its second
        expect(down.rise).toBe(up.rise);
      }
    }
  });
});
