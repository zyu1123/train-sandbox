import { describe, expect, it } from 'vitest';
import { normalSpec } from '../../app/fleet';
import { TRAINS, liveryOf, mateOf, normalWords, trainType, wordsOf, worded, writable } from '.';

describe('what can be written on a train', () => {
  it('is cut to what there is room for', () => {
    expect(writable('service', ' z17 次')).toBe('Z17');
    expect(writable('number', 'HXD3D-0055')).toBe('0055');
    expect(writable('number', '7')).toBe('0007');
    expect(writable('number', '0000')).toBe('');
    expect(writable('depot', ' 武局南段 ')).toBe('武局南段');
    expect(writable('to', '呼和浩特东站')).toBe('呼和浩特');
  });

  it('stays with the train, but only what its type has', () => {
    const words = { service: 'T109', depot: '武局南段', to: '上海', horn: 'x', number: 12 };
    expect(normalSpec({ type: 'hxd3d', livery: '', cars: 0, words: words as never }).words).toEqual({ service: 'T109', depot: '武局南段', to: '上海' });
    expect(normalWords(trainType('ss1'), words)).toEqual({ service: 'T109', depot: '武局南段' });
    expect(normalSpec({ type: '103', livery: '', cars: 0, words: { depot: 'x' } }).words).toBeUndefined();
  });

  it('is there from the beginning on all that have it, as in the photographs', () => {
    for (const type of TRAINS) for (const word of wordsOf(type)) if (word !== 'service') {
      for (const livery of type.liveries) expect(livery[word], `${type.id} ${livery.id}: ${word}`).toBeTruthy();
    }
  });

  it('gives the second of two engines the next number', () => {
    const type = trainType('ss1');
    expect(mateOf(type, worded(liveryOf(type, 'tangshan'), { number: '0300' })).number).toBe(301);
  });
});
