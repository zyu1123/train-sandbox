import { describe, expect, it } from 'vitest';
import { BRUSHES, type Brush, SIZES, type Size, type Touch, touched } from './brush';
import { CELL, DEEPEST, HIGHEST, type Terrain, WATER, columnOf, keyOf, madeAt, madeOn, plotOf, putBack, rowOf } from './field';

/** Hold a brush over a spot for so many seconds, or draw it from there to another one, sixty times in a second. */
function held(terrain: Terrain | undefined, brush: Brush, size: Size, x: number, y: number, seconds: number, to = { x, y }): Terrain | undefined {
  const start = terrain ? madeOn(terrain, x, y) : 0;
  const steps = Math.round(seconds * 60);
  const spot = (i: number) => ({ x: x + ((to.x - x) * i) / steps, y: y + ((to.y - y) * i) / steps });
  for (let i = 0; i < steps; i++) terrain = touched(terrain, { brush, size, from: spot(i), to: spot(i + 1), seconds: 1 / 60, start });
  return terrain;
}

/** The steepest step from any corner of the grid to the next one, as so many millimetres on each. */
function steepest(terrain: Terrain, reach: number): number {
  let most = 0;
  for (let b = -reach; b < reach; b++) {
    for (let a = -reach; a < reach; a++) {
      const h = madeAt(terrain, a, b);
      most = Math.max(most, Math.abs(madeAt(terrain, a + 1, b) - h) / CELL, Math.abs(madeAt(terrain, a, b + 1) - h) / CELL);
    }
  }
  return most;
}

describe('the ground', () => {
  it('has a tile for every place, on either side of the middle', () => {
    for (const [column, row] of [[0, 0], [-1, -1], [15, -15], [-15, 15], [-16, -16]]) {
      expect([columnOf(keyOf(column, row)), rowOf(keyOf(column, row))]).toEqual([column, row]);
    }
  });

  it('is not there at all as long as it is level', () => {
    const plot = plotOf(undefined, -100, -100, 100, 100);
    expect([plot.a, plot.b, plot.wide, plot.deep]).toEqual([-10, -10, 21, 21]);
    expect(putBack(undefined, plot)).toBeUndefined();
    plot.heights[0] = 5;
    const made = putBack(undefined, plot)!;
    expect(made.size).toBe(1);
    expect(madeAt(made, -10, -10)).toBe(5);
    expect(madeOn(made, -95, -100)).toBe(2.5);
    plot.heights[0] = 0;
    expect(putBack(made, plot)).toBeUndefined();
  });

  it('keeps the tiles that nobody has touched', () => {
    const one = held(undefined, 'raise', 0, 80, 80, 0.5)!;
    const two = held(one, 'raise', 0, 2000, 80, 0.5)!;
    expect(two.size).toBeGreaterThan(one.size);
    for (const [key, tile] of one) expect(two.get(key)).toBe(tile);
    // and is the same if nothing has come of it
    expect(held(one, 'clear', 0, -900, -900, 0.5)).toBe(one);
    expect(held(undefined, 'smooth', 2, 0, 0, 0.5)).toBeUndefined();
  });

  it('is no higher and no deeper than it may be', () => {
    const plot = plotOf(undefined, 0, 0, 10, 10);
    plot.heights.set([999, -999, 0.01, 1]);
    const made = putBack(undefined, plot)!;
    expect([madeAt(made, 0, 0), madeAt(made, 1, 0)]).toEqual([HIGHEST, DEEPEST]);
    expect(made.get(keyOf(0, 0))).toMatchObject({ top: HIGHEST, low: DEEPEST });
  });
});

describe('the brushes', () => {
  it('pile up a mountain that comes to rest', () => {
    for (const size of [0, 1, 2] as const) {
      const hill = held(undefined, 'raise', size, 0, 0, 2)!;
      const top = madeOn(hill, 0, 0);
      expect(top).toBeGreaterThan(size ? 60 : 40);
      expect(steepest(hill, 60)).toBeLessThan(1.4);
      // more of it makes it higher, until it is as high as can be
      const higher = held(hill, 'raise', size, 0, 0, 8)!;
      expect(madeOn(higher, 0, 0)).toBeGreaterThan(top);
      for (const { top: highest } of higher.values()) expect(highest).toBeLessThanOrEqual(HIGHEST);
    }
  });

  it('come out alike however often the mouse is looked at', () => {
    const slow = touched(undefined, { brush: 'raise', size: 1, from: { x: 0, y: 0 }, to: { x: 0, y: 0 }, seconds: 0.5, start: 0 })!;
    const quick = held(undefined, 'raise', 1, 0, 0, 0.5)!;
    expect(madeOn(slow, 0, 0) / madeOn(quick, 0, 0)).toBeCloseTo(1, 1);
  });

  it('dig a pit, and fill it up no further than the table', () => {
    const pit = held(undefined, 'dig', 1, 0, 0, 3)!;
    expect(madeOn(pit, 0, 0)).toBe(DEEPEST);
    expect(steepest(pit, 40)).toBeLessThan(1.7);
    const filled = held(pit, 'raise', 1, 0, 0, 5)!;
    expect(madeOn(filled, 0, 0)).toBe(0);
    for (const { top } of filled.values()) expect(top).toBe(0);
    // and take a mountain off in the same way
    const hill = held(undefined, 'raise', 1, 0, 0, 2)!;
    expect(madeOn(held(hill, 'dig', 1, 0, 0, 5)!, 0, 0)).toBeCloseTo(0);
  });

  it('draw a river of one width that is under water all along, through a mountain as well', () => {
    const hill = held(undefined, 'raise', 2, 300, 0, 3)!;
    for (const size of [0, 1, 2] as const) {
      const river = held(hill, 'river', size, 0, 0, 0.3, { x: 600, y: 0 })!;
      const { bed } = SIZES[size];
      for (let x = 0; x <= 600; x += 20) {
        for (const y of [0, bed - 5, 5 - bed]) expect(madeOn(river, x, y)).toBeLessThan(WATER - 1);
        for (const side of [1, -1]) expect(madeOn(river, x, side * (bed + 25))).toBeGreaterThan(-2);
      }
    }
  });

  it('level the ground to the height where they were put down, and to the table', () => {
    const hill = held(undefined, 'raise', 2, 0, 0, 2)!;
    const start = madeOn(hill, 0, 0);
    const flat = held(hill, 'level', 1, 0, 0, 2, { x: 100, y: 0 })!;
    for (const x of [0, 40, 80]) expect(madeOn(flat, x, 0)).toBeCloseTo(start, 0);
    let gone: Terrain | undefined = hill;
    for (let y = -240; y <= 240; y += 60) gone = held(gone, 'clear', 2, -240, y, 3, { x: 240, y });
    expect(gone).toBeUndefined();
  });

  it('take the edges off what they smooth', () => {
    const hill = held(held(undefined, 'raise', 0, 0, 0, 1), 'dig', 0, 60, 0, 1)!;
    const before = steepest(hill, 20);
    expect(steepest(held(hill, 'smooth', 2, 30, 0, 1)!, 20)).toBeLessThan(before * 0.75);
  });

  it('do nothing beyond their reach', () => {
    const at: Omit<Touch, 'brush'> = { size: 1, from: { x: 0, y: 0 }, to: { x: 0, y: 0 }, seconds: 0.2, start: 0 };
    const hill = held(undefined, 'raise', 1, 0, 0, 1)!;
    for (const brush of BRUSHES) {
      for (const terrain of [undefined, hill]) {
        const made = touched(terrain, { ...at, brush });
        for (const [x, y] of [[600, 0], [0, -600], [400, 400]]) expect(made ? madeOn(made, x, y) : 0).toBe(0);
      }
    }
  });
});
