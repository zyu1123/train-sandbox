import { describe, expect, it } from 'vitest';
import { biteOf, screamOf } from './screech';

describe('the brakes of a steam engine', () => {
  it('are silent as long as it brakes gently, or pulls', () => {
    for (const effort of [1, 0, -0.3, -0.45]) expect(biteOf({ kmh: 60, effort })).toBe(0);
  });

  it('screech when it brakes hard, and the harder the louder', () => {
    expect(biteOf({ kmh: 60, effort: -0.625 })).toBeCloseTo(0.5);
    expect(biteOf({ kmh: 60, effort: -1 })).toBe(1);
  });

  it('are silent again when it stands', () => {
    expect(biteOf({ kmh: 1.5, effort: -1 })).toBeCloseTo(0.5);
    expect(biteOf({ kmh: 0, effort: -1 })).toBe(0);
  });

  it('scream the louder, the slower the wheels turn', () => {
    expect(screamOf(10)).toBeGreaterThan(screamOf(50));
    expect(screamOf(50)).toBeGreaterThan(screamOf(100));
    expect(screamOf(200)).toBeGreaterThan(0);
  });
});
