import { describe, expect, it } from 'vitest';
import { cabinLight, extrasOf, isCabBuilt, trainType, TRAINS } from '.';

describe('the light of the passengers', () => {
  it('is in coaches, and not in engines or goods wagons', () => {
    const train = trainType('ivh');
    expect(['engine', 'tender'].map((model) => cabinLight(train, model))).toEqual([null, null]);
    expect(cabinLight(train, 'a')).toBeTruthy();
    expect(extrasOf(train)).toContain('saloon');
    expect(extrasOf(trainType('qj'))).not.toContain('saloon');
  });

  it('can be lit in the cab of every engine that has one', () => {
    for (const type of TRAINS.filter(({ family }) => /机车|蒸汽/.test(family))) expect(extrasOf(type).includes('cab'), type.id).toBe(isCabBuilt(type));
    expect(extrasOf(trainType('e5'))).not.toContain('cab');
  });

  it('can be lit beside the diesel where there is a passage, which a bonnet has not', () => {
    for (const id of ['df4b', 'df11', 'df11g']) expect(extrasOf(trainType(id)), id).toContain('hall');
    for (const id of ['ss9', 'qj', 'ivh', 'e5', 'hokutosei']) expect(extrasOf(trainType(id)), id).not.toContain('hall');
  });

  it('is white in newer trains and yellow in older ones', () => {
    expect(cabinLight(trainType('115'), 'x')!.hue).not.toBe(cabinLight(trainType('n700s'), 'x')!.hue);
  });
});
