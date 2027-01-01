import { describe, expect, it, vi } from 'vitest';
import { pose } from '../../core/math';
import { type Region, SCENERY, regionOf } from '../../core/scenery';
import { variantsOf, wholeLook } from './looks';

// Nothing is drawn here: this pen only notes down what it is asked to write.
const written = vi.hoisted(() => {
  const words: string[] = [];
  const pen: unknown = new Proxy(() => undefined, {
    get: (_, key) => (key === Symbol.toPrimitive ? () => 1 : key === 'fillText' ? (text: string) => void words.push(text) : pen),
    set: () => true,
    apply: () => pen,
  });
  Object.assign(globalThis, { document: { createElement: () => ({ getContext: () => pen }) } });
  return words;
});

/** Whatever is written with such letters on anything in one part of the world. What is alike everywhere is only drawn for the first of them. */
function foundIn(region: Region, letters: RegExp): string[] {
  const found: string[] = [];
  for (const { id } of SCENERY.filter((def) => regionOf(def.id) === region)) {
    for (const [look, variant] of variantsOf(id)) {
      written.length = 0;
      void wholeLook({ kind: id, variant, pose: pose(0, 0) }).model.geometry;
      for (const words of written) if (letters.test(words)) found.push(`${id} ${look}: ${words}`);
    }
  }
  return found;
}

describe('what is written in the scenery', () => {
  it('is neither Japanese nor Chinese in Europe and America', () => {
    expect(foundIn('west', /[\u3040-\u30ff\u3400-\u9fff\uff00-\uffef]/)).toEqual([]);
  });

  it('is not Japanese in China', () => {
    expect(foundIn('china', /[\u3040-\u30ff]/)).toEqual([]);
  });
});
