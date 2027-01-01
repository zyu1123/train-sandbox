import { describe, expect, it } from 'vitest';
import type { Ears } from './hearing';
import { type Hearable, MOST_HEARD, nearest } from './nearest';

const from = (x: number): Ears => ({ at: { x, y: 0, z: 0 }, right: { x: 1, y: 0, z: 0 } });
/** So many trains in a row, 100 mm apart, all of them on the move. */
const row = (count: number) => Array.from({ length: count }, (_, i) => i);
const about = (i: number, more: Partial<Hearable> = {}): Hearable => ({ spot: { x: i * 100, y: 0, z: 0 }, goes: true, heard: false, own: false, ...more });
const inOrder = (some: readonly number[]): number[] => [...some].sort((a, b) => a - b);

describe('the trains that are heard', () => {
  it('are all of them as long as these are not too many', () => {
    const all = row(MOST_HEARD);
    expect(nearest(all, from(0), (i) => about(i, { goes: false }))).toBe(all);
  });

  it('are the nearest of many, and among them always the one that somebody drives or sits in', () => {
    const all = row(99);
    expect(inOrder(nearest(all, from(0), (i) => about(i)))).toEqual(row(MOST_HEARD));
    expect(inOrder(nearest(all, from(0), (i) => about(i, { own: i === 98, goes: i !== 98 })))).toEqual([...row(MOST_HEARD - 1), 98]);
  });

  it('are rather those that go than those that stand, and none that is not to be seen', () => {
    const all = row(40);
    const heard = nearest(all, from(0), (i) => about(i, { goes: i % 2 === 0, ...(i === 0 && { spot: undefined }) }));
    expect(heard).not.toContain(0);
    expect(heard.filter((i) => i % 2).length).toBeLessThan(heard.filter((i) => i % 2 === 0).length);
  });

  it('do not come and go with every step that somebody takes', () => {
    const all = row(60);
    let heard = nearest(all, from(3000), (i) => about(i));
    let changes = 0;
    // to and fro between two of them, and no further
    for (let step = 0; step < 50; step++) {
      const now = nearest(all, from(3000 + 50 * (step % 2)), (i) => about(i, { heard: heard.includes(i) }));
      changes += now.filter((i) => !heard.includes(i)).length;
      heard = now;
    }
    expect(changes).toBe(0);
    // but whoever goes to the other end of the row hears those that are there
    expect(inOrder(nearest(all, from(0), (i) => about(i, { heard: heard.includes(i) })))).toEqual(row(MOST_HEARD));
  });
});
