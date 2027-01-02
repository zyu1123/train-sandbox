import { beforeEach, describe, expect, it, vi } from 'vitest';

const kept = new Map<string, string>();
/** What there is when the application is opened. */
const opened = async () => {
  vi.resetModules();
  return (await import('./taste')).useTaste.getState();
};

beforeEach(() => {
  kept.clear();
  vi.stubGlobal('localStorage', { getItem: (key: string) => kept.get(key) ?? null, setItem: (key: string, text: string) => void kept.set(key, text) });
});

describe('the lighting', () => {
  it('is a drawing until somebody wants that of the sun, and stays as it was left', async () => {
    const taste = await opened();
    expect(taste.lighting).toBe('studio');
    taste.setLighting('real');
    expect((await opened()).lighting).toBe('real');
    kept.set('train-sandbox:lighting', 'moon');
    expect((await opened()).lighting).toBe('studio');
  });
});

describe('what stands along the bottom', () => {
  it('is there until it is folded away, each by itself, and stays as it was left', async () => {
    const taste = await opened();
    expect(taste.folded).toEqual([]);
    taste.fold('hints', true);
    taste.fold('controller', true);
    taste.fold('controller', true);
    expect((await opened()).folded).toEqual(['hints', 'controller']);
    (await opened()).fold('hints', false);
    expect((await opened()).folded).toEqual(['controller']);
  });
});

describe('the marks on the points', () => {
  it('are bold until somebody turns them off, and stay as they were left', async () => {
    const taste = await opened();
    expect(taste.boldPoints).toBe(true);
    taste.setBoldPoints(false);
    expect((await opened()).boldPoints).toBe(false);
    (await opened()).setBoldPoints(true);
    expect((await opened()).boldPoints).toBe(true);
  });

  it('can be changed where nothing may be kept', async () => {
    vi.stubGlobal('localStorage', undefined);
    const { useTaste } = await import('./taste');
    useTaste.getState().setBoldPoints(false);
    expect(useTaste.getState().boldPoints).toBe(false);
  });
});
