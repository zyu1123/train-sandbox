import { describe, expect, it } from 'vitest';
import { EUROPEAN } from '../scene/trains/europe';
import { partOf } from './recordings';
import { beatsOf } from './voices/steam';

describe('recordings of an engine', () => {
  it('are told apart by their names', () => {
    expect(['/sound/ivh/Whistle.wav', '/sound/ivh/chuff-1.wav', '/sound/ivh/chuff12.mp3', '/sound/ivh/boiler.ogg', '/sound/ivh/bell.wav', '/sound/ivh/whistle-end.wav', '/sound/ivh/brake.wav', '/sound/ivh/conductor.wav'].map(partOf)).toEqual([
      { part: 'whistle', n: 0 }, { part: 'chuff', n: 1 }, { part: 'chuff', n: 12 }, { part: 'boiler', n: 0 }, null, { part: 'whistle-end', n: 0 }, { part: 'brake', n: 0 }, { part: 'conductor', n: 0 },
    ]);
  });
});

describe('the exhaust of the IV h', () => {
  it('beats four times for every turn of its driving wheels, at any speed', () => {
    const { beat } = EUROPEAN.ivh.stacks!('engine').find(({ kind }) => kind === 'steam')!;
    const turn = 2 * Math.PI * 6.56;
    for (const step of [0.4, 3, 17]) {
      const which: number[] = [];
      for (let way = step; way <= 10 * turn + 1e-6; way += step) which.push(...beatsOf(way, step, beat!).map((one) => one.which));
      expect(Math.abs(which.length - 40)).toBeLessThanOrEqual(step > beat! ? 2 : 1);
      expect(which.every((one, i) => i === 0 || one === (which[i - 1] + 1) % 4)).toBe(true);
    }
  });
});
