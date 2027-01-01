import { describe, expect, it } from 'vitest';
import { fromBytes, toBytes, wordsIn } from './bytes';
import { make } from './made';
import { block, disc } from './shapes';
import { AS_IT_IS, type Soup, facesIn, together } from './soup';

const thing = { name: '我的小站', body: { at: Float32Array.of(1.5, -2, 3), paint: Uint8Array.of(1, 2, 3), order: Uint32Array.of(0, 1, 2), empty: new Int8Array(0) }, size: [1, 2, 3] };

describe('the file of a model', () => {
  it('gives back what has been written into it', () => {
    const bytes = toBytes(thing);
    expect(fromBytes(bytes)).toEqual(thing);
    // wherever in a larger lump of memory it lies
    const lump = new Uint8Array(bytes.length + 7);
    lump.set(bytes, 3);
    expect(fromBytes(lump.subarray(3, 3 + bytes.length))).toEqual(thing);
  });

  it('tells its words by its first part alone', () => {
    const bytes = toBytes({ name: '甲', list: new Uint8Array(5000) });
    expect(JSON.parse(wordsIn(bytes.subarray(0, 200))!)).toMatchObject({ name: '甲' });
  });

  it('is none if there is anything wrong with it', () => {
    const bytes = toBytes(thing);
    expect(fromBytes(bytes.subarray(0, 40))).toBeNull();
    expect(fromBytes(bytes.subarray(0, bytes.length - 8))).toBeNull();
    expect(fromBytes(Uint8Array.from([1, 2, 3]))).toBeNull();
  });
});

describe('a model that is made', () => {
  const wheel = (x: number): Soup[] => [disc(x, 0.43, -0.7, 0.43, 0.13), disc(x, 0.43, 0.7, 0.43, 0.13)];
  // a coach in metres, twenty of them long
  const coach = together([block([0.6, 1, -1.45], [20.6, 3.9, 1.45]), ...[2.4, 4.5, 16.7, 18.8].flatMap(wheel)]);

  it('has the length that somebody has said, and trucks where its wheels are', () => {
    const { size, body, trucks } = make(coach, { turn: AS_IT_IS, long: 133.333, lift: 0 }, { as: 'vehicle', hasTrucks: true, isDraft: false });
    expect(size.map((part) => +part.toFixed(2))).toEqual([133.33, 19.33, 26]);
    expect(trucks.map(({ at }) => Math.round(at))).toEqual([47, -47].map((x) => expect.closeTo(x, -1)));
    expect(trucks.every(({ pair, frame }) => pair && !frame)).toBe(true);
    expect(body.levels[0]).toEqual({ speck: 0, start: 0, count: 36 });
  });

  it('is in one piece if it is no vehicle', () => {
    const { body, trucks } = make(coach, { turn: AS_IT_IS, long: 133.333, lift: 0 }, { as: 'thing', hasTrucks: false, isDraft: false });
    expect(trucks).toEqual([]);
    expect(body.levels[0].count).toBe(3 * facesIn(coach));
    // from far off nobody sees the wheels
    expect(body.levels.at(-1)!.count).toBeLessThan(0.3 * body.levels[0].count);
    expect(Math.max(...body.order)).toBeLessThan(body.position.length / 3);
  });
});
