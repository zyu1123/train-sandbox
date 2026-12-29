import { describe, expect, it } from 'vitest';
import { BOARD } from '../board';
import { type Brush, type Spot, touched } from './brush';
import { type Terrain, WATER, keyOf, madeAt } from './field';
import { readTerrain, writeTerrain } from './save';

/** Drawn over the ground in steps as a hand would. */
function drawn(terrain: Terrain | undefined, brush: Brush, from: Spot, to: Spot, seconds: number): Terrain | undefined {
  const count = Math.ceil(seconds * 30);
  const spot = (i: number): Spot => ({ x: from.x + ((to.x - from.x) * i) / count, y: from.y + ((to.y - from.y) * i) / count });
  for (let i = 0; i < count; i++) terrain = touched(terrain, { brush, size: 2, from: spot(i), to: spot(i + 1), seconds: seconds / count, start: 0 });
  return terrain;
}

const mountain = drawn(undefined, 'raise', { x: -500, y: 100 }, { x: 100, y: -50 }, 6);
const both = drawn(mountain, 'river', { x: 300, y: -600 }, { x: 420, y: 600 }, 1)!;

/** The corners of the usual table, and what is beyond them. */
function* corners(): Iterable<[a: number, b: number]> {
  for (let a = -160; a <= 160; a++) for (let b = -100; b <= 100; b++) yield [a, b];
}

describe('the ground as text', () => {
  const text = JSON.stringify(writeTerrain(both));
  const back = readTerrain(JSON.parse(text), BOARD)!;

  it('is the same again when it is read, but for what nobody can see', () => {
    expect([...back.keys()].sort()).toEqual([...both.keys()].sort());
    let most = 0;
    for (const [a, b] of corners()) most = Math.max(most, Math.abs(madeAt(both, a, b) - madeAt(back, a, b)));
    expect(most).toBeLessThanOrEqual(1 / 16);
    expect(Math.max(...[...back.values()].map(({ top }) => top))).toBeGreaterThan(100);
    expect(Math.min(...[...back.values()].map(({ low }) => low))).toBeLessThan(WATER);
    // and it does not change any more from then on
    expect(JSON.stringify(writeTerrain(back))).toBe(text);
  });

  it('is short', () => {
    expect(text.length / (both.size * 256)).toBeLessThan(1.4);
  });

  it('is level wherever it is damaged', () => {
    const [name, tile] = Object.entries(writeTerrain(both))[0];
    for (const odd of [undefined, null, 'high', 7, [], [tile], {}, { [name]: 7 }, { [name]: '' }, { [name]: tile.slice(1) }, { [name]: `${tile}A` }, { [name]: tile.replace(/^./, '*') }, { [name]: `${'_'.repeat(9)}A` }, { here: tile }, { '1.5,2': tile }, { '1,2,3': tile }]) {
      expect(readTerrain(odd, BOARD), JSON.stringify(odd)?.slice(0, 40)).toBeUndefined();
    }
    // too high for anybody to have piled it up
    expect(readTerrain({ '0,0': `${'g'}${'gB'}${'A'.repeat(254)}` }, BOARD)).toBeUndefined();
  });

  it('is left out where no table could reach', () => {
    const tile = Object.values(writeTerrain(both))[0];
    const read = readTerrain({ '2,3': tile, '400,3': tile, '2,-9999999': tile }, BOARD)!;
    expect([...read.keys()]).toEqual([keyOf(2, 3)]);
  });
});
