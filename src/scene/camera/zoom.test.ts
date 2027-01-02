import { describe, expect, it } from 'vitest';
import { MOST, NEAREST, distanceAt, nearing, tell, timesAt, useZoom, zoomTo } from './zoom';

describe('the zoom', () => {
  it('is as many times nearer as it says', () => {
    expect(distanceAt(2)).toBeCloseTo(distanceAt(1) / 2);
    expect(timesAt(NEAREST)).toBe(MOST);
  });

  it('stays within what the camera can do', () => {
    tell(3740, 13000);
    zoomTo(1000);
    expect(useZoom.getState().wanted).toBe(MOST);
    zoomTo(0.001);
    expect(useZoom.getState().wanted).toBeCloseTo(3740 / 13000);
  });

  it('gets to where it is set, and no further', () => {
    for (const from of [100, 9000]) {
      let now = { distance: from, there: false };
      for (let i = 0; i < 120 && !now.there; i++) {
        const before = now.distance;
        now = nearing(before, 5, 1 / 60);
        expect(Math.abs(now.distance - distanceAt(5))).toBeLessThan(Math.abs(before - distanceAt(5)));
      }
      expect(now).toEqual({ distance: distanceAt(5), there: true });
    }
  });
});
