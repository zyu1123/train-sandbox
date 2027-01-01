import { describe, expect, it } from 'vitest';
import type { SceneryItem } from '../layout';
import { pose } from '../math';
import { isEverywhere, isSceneryKind, regionOf } from './catalogue';
import { ONLY_IN_JAPAN, regionAt } from './country';

const stand = (...things: [kind: string, x: number, y: number][]): SceneryItem[] => things.map(([kind, x, y], i) => ({ id: `c${i}`, kind, pose: pose(x, y), variant: 0 }));

describe('in which part of the world a spot of the table is', () => {
  it('is told by the nearest of those things that stand only in one', () => {
    const table = stand(['house', -500, 0], ['courtyard-cn', 500, 0]);
    expect([-600, -100, 100, 600].map((x) => regionAt(table, x, 0))).toEqual(['japan', 'japan', 'china', 'china']);
  });

  it('goes by the edge of a thing, and not by the middle of it', () => {
    // the courtyard is wide, and the pagoda round
    const table = stand(['courtyard-cn', 0, 0], ['torii', 100, 0]);
    expect(regionAt(table, 60, 0)).toBe('china');
  });

  it('is not told by what there is everywhere, nor by trees and roads', () => {
    expect(regionAt([], 0, 0)).toBeNull();
    expect(regionAt(stand(['platform', 0, 0], ['taxi-cn', 50, 0], ['tree', 90, 0], ['road', 200, 0]), 0, 0)).toBeNull();
  });

  it('is told a car by another one in the same street, so that they do not meet head on', () => {
    const table = stand(['taxi', 0, 0], ['courtyard-cn', 100, 0]);
    expect([regionAt(table, 60, 60, true), regionAt(table, 60, 60)]).toEqual(['japan', 'china']);
    expect(regionAt(table, 900, 0, true)).toBe('china');
    // a tank may be the same kind of thing there as here
    expect(regionAt(stand(['army-tank', 0, 0], ['courtyard-cn', 100, 0]), 60, 60, true)).toBe('china');
  });

  it('knows only things that there are, and nowhere else', () => {
    expect(ONLY_IN_JAPAN.filter((kind) => !isSceneryKind(kind) || isEverywhere(kind) || regionOf(kind) !== 'japan')).toEqual([]);
  });
});
