import { describe, expect, it, vi } from 'vitest';
import { Valve } from './valve';

describe('a valve', () => {
  it('lets a sound through at once, and shuts when it has died away', () => {
    const from = { connect: vi.fn(), disconnect: vi.fn() };
    const to = {};
    const valve = new Valve(from as unknown as AudioNode, to as AudioNode);
    expect(valve.let(false, 0)).toBe(false);
    expect(from.connect).not.toHaveBeenCalled();

    expect(valve.let(true, 1)).toBe(true);
    expect(valve.let(true, 2)).toBe(true);
    expect(from.connect.mock.calls).toEqual([[to]]);

    expect(valve.let(false, 2.5)).toBe(true);
    expect(from.disconnect).not.toHaveBeenCalled();
    expect(valve.let(false, 3.1)).toBe(false);
    expect(from.disconnect.mock.calls).toEqual([[to]]);
  });
});
