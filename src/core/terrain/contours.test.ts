import { describe, expect, it } from 'vitest';
import { tableOf } from '../board';
import { type Touch, touched } from './brush';
import { type Ring, contours } from './contours';
import { type Terrain, WATER } from './field';

const BOARD = tableOf(1200, 600);

const area = (ring: Ring): number => ring.reduce((sum, [x, y], i) => sum + (x * ring[(i + 1) % ring.length][1] - ring[(i + 1) % ring.length][0] * y) / 2, 0);
const stroke = (terrain: Terrain | undefined, touch: Partial<Touch>): Terrain | undefined => touched(terrain, { brush: 'raise', size: 1, from: { x: 0, y: 0 }, to: { x: 0, y: 0 }, seconds: 1.5, start: 0, ...touch });

describe('lines round the hills', () => {
  it('go once round a hill, with it on their left, and closer to its top higher up', () => {
    const hill = stroke(undefined, {})!;
    const [low, high] = [contours(hill, BOARD, 10), contours(hill, BOARD, 50)];
    expect([low.length, high.length]).toEqual([1, 1]);
    expect(area(high[0])).toBeGreaterThan(1000);
    expect(area(low[0])).toBeGreaterThan(area(high[0]));
  });

  it('leave a pit in a hill out', () => {
    let ground = stroke(undefined, { size: 2, seconds: 1.6 });
    ground = stroke(ground, { brush: 'clear', size: 0, seconds: 9 });
    const rings = contours(ground!, BOARD, 20).map(area);
    expect(rings).toHaveLength(2);
    expect(rings.filter((one) => one < 0)).toHaveLength(1);
  });

  it('go round the water of a river, and end with the table', () => {
    const river = stroke(undefined, { brush: 'river', from: { x: 100, y: -900 }, to: { x: 100, y: 900 } })!;
    const rings = contours(river, BOARD, WATER);
    expect(rings).toHaveLength(1);
    const ys = rings[0].map(([, y]) => y);
    expect([Math.min(...ys), Math.max(...ys)]).toEqual([-300, 300]);
    expect(area(rings[0]) / 600).toBeGreaterThan(40);
    expect(area(rings[0]) / 600).toBeLessThan(75);
  });

  it('are none on level ground', () => {
    expect(contours(new Map(), BOARD, 10)).toEqual([]);
    expect(contours(stroke(undefined, { brush: 'dig', seconds: 0.1 })!, BOARD, WATER)).toEqual([]);
  });
});
