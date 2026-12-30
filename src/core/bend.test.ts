import { describe, expect, it } from 'vitest';
import { type Box, CRAWLING, EASY, leastOf, pinchOn, reachOn } from './bend';

/** A coach of 20 m and a tram of 12, to scale. */
const coach: Box = { length: 133, width: 19, insets: [20, 20] };
const tram: Box = { length: 78, width: 16, insets: [18, 18] };
const RADII = [103, 140, 177, 243, 280];

describe('what a curve asks of a vehicle', () => {
  it('is more the tighter it is: the middle hangs over to the inside, and the ends to the outside', () => {
    const reach = RADII.map((radius) => reachOn(radius, coach));
    expect(reach).toEqual([...reach].sort((a, b) => b - a));
    // on next to no curve at all it is half its width
    expect(reachOn(1e6, coach)).toBeCloseTo(9.5, 2);
    // bogies at the very ends leave nothing to swing out, so that all of it is inside
    const long: Box = { length: 133, width: 19, insets: [0, 0] };
    expect(reachOn(280, long)).toBeCloseTo(280 - Math.sqrt(280 ** 2 - 66.5 ** 2) + 9.5, 9);
  });

  it('does not count a nose, which is thin where it swings out furthest', () => {
    const nosed: Box = { length: 170, width: 21, insets: [44, 20] };
    expect(reachOn(280, nosed, 'lead')).toBeLessThan(reachOn(280, nosed));
    // turned round, it is the other end that has it
    expect(reachOn(280, { ...nosed, insets: [20, 44] }, 'trail')).toBeCloseTo(reachOn(280, nosed, 'lead'), 9);
  });

  it('brings the corners of two coupled vehicles together', () => {
    const pinch = (radius: number) => pinchOn(radius, coach, coach, 4);
    expect(pinch(1e6)).toBeCloseTo(-4, 2);
    expect(pinch(140)).toBeGreaterThan(pinch(280));
    expect(pinchOn(140, tram, tram, 4)).toBeLessThan(pinch(140));
  });

  it('decides the tightest curve that a train gets round', () => {
    const train = (car: Box, gap = 4) => Array.from({ length: 4 }, () => ({ ...car, gap }));
    const least = leastOf(train(coach), EASY);
    expect(least).toBeGreaterThan(117);
    expect(least).toBeLessThan(140);
    expect(leastOf(train(tram), EASY)).toBeLessThan(103);
    // it is just the one at which it still fits
    const asks = (radius: number) => reachOn(radius, coach) <= EASY.reach && pinchOn(radius, coach, coach, 4) <= EASY.pinch;
    expect([asks(least - 1), asks(least)]).toEqual([false, true]);
    // the longest of its vehicles counts, wherever it runs
    expect(leastOf([...train(tram), { ...coach, gap: 4 }], EASY)).toBeGreaterThan(least - 5);
    // and there is always an answer, if only that of the widest curve
    expect(leastOf(train({ length: 260, width: 21, insets: [30, 30] }), EASY)).toBe(280);
    // at a crawl it gets round tighter ones
    expect(leastOf(train(coach), CRAWLING)).toBeLessThan(least);
  });
});
