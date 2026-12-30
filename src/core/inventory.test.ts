import { describe, expect, it } from 'vitest';
import { partsOf, partsUsed, stepOf, trackLength } from './inventory';
import { pose } from './math';
import { PIECES, getDef } from './pieces';
import { Track } from './samples/kit';

const count = (pieces: Track['pieces']) => partsUsed(pieces).map(({ part, count: n }) => [part, n]);

describe('the parts of a layout', () => {
  it('are counted in the order that they lie in the box', () => {
    const track = new Track();
    track.line(pose(), 'L317*2 S140 S280*3 R280 S140 END');
    expect(count(track.pieces)).toEqual([['S280', 3], ['S140', 2], ['C317-45', 2], ['C280-45', 1], ['E70', 1]]);
    expect(count([])).toEqual([]);
  });

  it('are the same on a slope as on the level', () => {
    const track = new Track();
    track.line(pose(), 'S280 S280+*3 L280-45+ S280-');
    expect(count(track.pieces)).toEqual([['S280', 5], ['C280-45', 1]]);
  });

  it('are those that lie on a deck or in a tunnel, and each knows where', () => {
    const laid = ['HDS280', 'DS280', 'TN280-2', 'TC317-45-2', 'TN140', 'S280'].map((def, i) => ({ id: `p${i}`, def, pose: pose(0, 100 * i) }));
    expect(partsUsed(laid)).toEqual([
      { part: 'S280', count: 3, pieces: ['p2', 'p5'] },
      { part: 'S140', count: 1, pieces: ['p4'] },
      { part: 'C317-45', count: 1, pieces: ['p3'] },
      { part: 'C280-45', count: 1, pieces: ['p3'] },
      { part: 'DS280', count: 2, pieces: ['p0', 'p1'] },
    ]);
  });

  it('are all things that one can have, each by itself', () => {
    for (const def of PIECES) {
      for (const part of partsOf(def)) {
        expect(getDef(part).model ?? getDef(part).made, `${def.id} takes ${part}`).toBeTruthy();
        expect(partsOf(getDef(part)), part).toEqual([part]);
      }
      // what lies in it is as long as itself
      const taken = partsOf(def).map((part) => ({ id: part, def: part, pose: pose() }));
      expect(trackLength(taken), def.id).toBeCloseTo(trackLength([{ id: '', def: def.id, pose: pose() }]), 6);
    }
  });

  it('are so long together, by one way through each of the points', () => {
    const track = new Track();
    const { on } = track.split('L', pose());
    track.line(on, 'S280 DS140');
    expect(trackLength(track.pieces)).toBe(140 + 280 + 2 * 140);
    expect(trackLength([{ id: 'x', def: 'PX280', pose: pose() }])).toBe(560);
  });
});

describe('the piers', () => {
  it('grow by 5 mm from the lowest to those of a viaduct', () => {
    expect([2, 5, 7, 8, 30, 55, 60].map((z) => stepOf({ z }))).toEqual([1, 1, 1, 2, 6, 11, 11]);
  });
});
