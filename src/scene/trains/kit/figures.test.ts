import { describe, expect, it } from 'vitest';
import { further, numbersOf, placeOf } from './figures';

describe('the number of a vehicle', () => {
  it('is another one for each of them in a train', () => {
    expect(new Set(Array.from({ length: 20 }, (_, i) => placeOf(i))).size).toBe(20);
    expect(further('00044', 7)).toBe('00051');
    expect(further('999', 2)).toBe('001');
  });

  it('stays within its room, on either side', () => {
    for (const way of [1, -1] as const) {
      const { geometry } = numbersOf([{ text: '352470', at: [10, 9, way * 9.6], way, size: 1.25, color: '#ffffff', max: 4 }], 3);
      geometry.computeBoundingBox();
      const { min, max } = geometry.boundingBox!;
      expect(max.x - min.x).toBeLessThan(4);
      expect((max.x + min.x) / 2).toBeCloseTo(10, 0);
      expect(geometry.attributes.normal.getZ(0) * way).toBeGreaterThan(0);
    }
  });
});
