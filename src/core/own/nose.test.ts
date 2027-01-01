import { describe, expect, it } from 'vitest';
import { frontOf } from './nose';
import { block } from './shapes';
import { QUARTER, STUFF, type Soup, both, moved, together } from './soup';

const round = (soup: Soup): Soup => moved(soup, both(QUARTER.round, QUARTER.round));
/** What an end is taken for, whichever way the vehicle stands. */
function front(...parts: Soup[]): number {
  const all = together(parts);
  const [one, other] = [frontOf(all), frontOf(round(all))];
  expect(other).toBe(one ? -one : 0);
  return one;
}

const coach = block([-65, 4, -9], [65, 26, 9]);
/** The last step of a nose has to be seen past the ones before it. */
const nose = [1, 2, 3, 4, 5].map((step) => block([65, 4, -9 + step], [65 + 6 * step, 26 - 3 * step, 9 - step]));
const gangway = (x: number): Soup => block([x, 6, -2.5], [x + 1.6, 23, 2.5]);
const pane = (from: number, to: number): Soup => {
  const own = block([from, 15, -8], [to, 22, 8]);
  for (let i = 3; i < own.paint.length; i += 4) own.paint[i] = STUFF.glass;
  return own;
};

describe('the front of a vehicle', () => {
  it('is where its nose is, or its boiler', () => {
    expect(front(coach, ...nose)).toBe(1);
    // a cab as wide as it may be, and before it something long and round
    expect(front(block([-60, 4, -9], [-30, 26, 9]), block([-30, 6, -5], [60, 20, 5]))).toBe(1);
  });

  it('is not where people walk over to the next one', () => {
    expect(front(coach, gangway(-66.6))).toBe(1);
    expect(front(coach, gangway(-66.6), gangway(65))).toBe(0);
  });

  it('has more glass than the rear', () => {
    expect(front(coach, pane(64.9, 65.1))).toBe(1);
    // that of the sides does not count
    expect(front(coach, pane(20, 21))).toBe(0);
  });

  it('may be at either end', () => expect(front(coach)).toBe(0));
});
