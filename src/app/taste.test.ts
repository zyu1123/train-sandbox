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
