import { describe, expect, it } from 'vitest';
import { painted } from './coat';
import { block, disc } from './shapes';
import { type Soup, boundsOf, facesIn, together } from './soup';

const COAT = { walls: [200, 30, 30], roof: [120, 120, 120], under: [40, 40, 40] } as const;

/** How far up and down what has this colour reaches. */
function reach(soup: Soup, [r]: readonly number[]): [number, number] {
  const faces = Array.from({ length: facesIn(soup) }, (_, face) => face).filter((face) => soup.paint[4 * soup.order[3 * face]] === r);
  const { min, max } = boundsOf(soup, faces);
  return [min[1], max[1]].map((v) => +v.toFixed(2)) as [number, number];
}

describe('a model without any colours', () => {
  it('has a roof in one line along a train, dark trucks, and its walls between them', () => {
    // its sides are leaning in above the gutter
    const body = together([block([-60, 7, -9], [60, 22, 9]), block([-60, 22, -9], [60, 26, 9])]);
    const coach = painted(together([body, disc(40, 2.9, 5, 2.9, 1), disc(-40, 2.9, 5, 2.9, 1), block([10, 26, -4], [20, 28, 4])]), COAT, true);
    expect(reach(coach, COAT.walls)[1]).toBeLessThanOrEqual(26);
    expect(reach(coach, COAT.roof)[1]).toBe(28);
    expect(reach(coach, COAT.under)[0]).toBeCloseTo(0, 1);
    expect(reach(coach, COAT.under)[1]).toBe(7);
  });

  it('has a roof on a house wherever it looks up, and stands on something', () => {
    const house = painted(together([block([-30, 0, -20], [30, 1, 20]), block([-25, 1, -15], [25, 40, 15])]), COAT, false);
    expect(reach(house, COAT.roof)).toEqual([40, 40]);
    expect(reach(house, COAT.under)).toEqual([0, 1]);
    expect(reach(house, COAT.walls)).toEqual([1, 40]);
  });

  it('keeps its size and what is drawn on it', () => {
    const one = block([-10, 0, -5], [10, 20, 5]);
    const drawn = { ...one, uv: new Float32Array((one.position.length / 3) * 2).fill(0.25) };
    const done = painted(drawn, COAT, true);
    expect(boundsOf(done)).toEqual(boundsOf(one));
    expect([...new Set(done.uv)]).toEqual([0.25]);
  });
});
