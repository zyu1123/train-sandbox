import { describe, expect, it } from 'vitest';
import { cabinLight, extrasOf, hasColdLamps, trainType, TRAINS } from '.';

describe('the light of the passengers', () => {
  it('is in coaches, and not in engines or goods wagons', () => {
    const train = trainType('ivh');
    expect(['engine', 'tender'].map((model) => cabinLight(train, model))).toEqual([null, null]);
    expect(cabinLight(train, 'a')).toBeTruthy();
    expect(extrasOf(train)).toContain('saloon');
    expect(extrasOf(trainType('qj'))).not.toContain('saloon');
  });

  it('can be lit in the cab of every engine that has one', () => {
    for (const type of TRAINS.filter(({ family }) => /机车|蒸汽/.test(family))) expect(extrasOf(type).includes('cab'), type.id).toBe(true);
    for (const id of ['e5', 'cr400af', '103', 'kiha40']) expect(extrasOf(trainType(id)), id).toContain('cab');
  });

  it('can be lit beside the diesel where there is a passage, which a bonnet has not', () => {
    for (const id of ['df4b', 'df11', 'df11g']) expect(extrasOf(trainType(id)), id).toContain('hall');
    for (const id of ['ss9', 'qj', 'ivh', 'e5', 'hokutosei']) expect(extrasOf(trainType(id)), id).not.toContain('hall');
  });

  it('is white in newer trains and yellow in older ones', () => {
    const warmth = (id: string): number => parseInt(cabinLight(trainType(id), 'x')!.hue.slice(5), 16);
    for (const id of ['crh2a', 'crh380a', 'cr400af', 'cr200j']) expect(warmth(id), id).toBeLessThan(warmth('e5'));
    expect(cabinLight(trainType('115'), 'x')!.hue).not.toBe(cabinLight(trainType('n700s'), 'x')!.hue);
  });

  it('has headlights with a warm light on old trains, and with a cold one on new ones', () => {
    for (const id of ['ivh', 'd51', 'bigboy', 'ss9', 'df11g', 'br103', 'hst']) expect(hasColdLamps(trainType(id)), id).toBe(false);
    for (const id of ['cr400af', 'cr400afz', 'cr300af', 'e8', 'n700s', 'hxd3d']) expect(hasColdLamps(trainType(id)), id).toBe(true);
    // one engine of an older type has got new ones
    const { liveries } = trainType('glacier');
    expect(liveries.map((livery) => hasColdLamps(trainType('glacier'), livery))).toEqual([false, true]);
  });
});
