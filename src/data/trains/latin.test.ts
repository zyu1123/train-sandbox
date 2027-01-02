import { describe, expect, it } from 'vitest';
import { TRAINS, countryOf, latin } from '.';

describe('the names of stations in Latin letters', () => {
  it('knows towns, and which of their stations it is', () => {
    expect([latin('哈尔滨'), latin('上海南'), latin('北京西'), latin('Berlin'), latin('某处')]).toEqual(['HAERBIN', 'SHANGHAI NAN', 'BEIJING XI', 'BERLIN', '']);
  });
  it('knows every place that a Chinese train goes to by itself', () => {
    const places = TRAINS.flatMap((type) => (countryOf(type) === '中国' ? type.liveries.flatMap(({ from, to }) => [from, to]) : [])).filter((place) => place !== undefined);
    expect(places.length).toBeGreaterThan(0);
    for (const place of places) expect(latin(place), place).not.toBe('');
  });
});
