import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Livery } from '../../data/trains';

/** A worker that waits until it is told to answer. */
class Idle {
  static all: Idle[] = [];
  readonly asked: { kind: string }[] = [];
  onmessage: ((e: { data: unknown }) => void) | null = null;
  onerror: (() => void) | null = null;
  isGone = false;

  constructor() {
    Idle.all.push(this);
  }

  postMessage(order: { kind: string }): void {
    this.asked.push(order);
  }

  terminate(): void {
    this.isGone = true;
  }

  answer(): void {
    this.onmessage!({ data: `made ${this.asked.shift()!.kind}` });
  }
}

const livery = {} as Livery;
const always = (): boolean => true;
/** What has come back so far. */
let back: unknown[] = [];
let orders: typeof import('./orders').orders;

const ask = (kind: string, isWanted = always): void => void orders.body({ type: 'e5', kind, livery, isDrawn: true }, isWanted).then((made) => back.push(made));
const turn = (): Promise<void> => new Promise((done) => queueMicrotask(() => queueMicrotask(done)));
const kinds = (): string[][] => Idle.all.map(({ asked }) => asked.map(({ kind }) => kind));

beforeEach(async () => {
  Idle.all = [];
  back = [];
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
  vi.stubGlobal('Worker', Idle);
  vi.stubGlobal('window', globalThis);
  vi.stubGlobal('navigator', { hardwareConcurrency: 8 });
  vi.resetModules();
  ({ orders } = await import('./orders'));
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe('those who make the bodies', () => {
  it('come one after the other when there is more to do, and never have more than they can start on soon', async () => {
    ask('a');
    expect(kinds()).toEqual([['a']]);
    for (const kind of ['b', 'c', 'd', 'e', 'f']) ask(kind);
    expect(kinds()).toEqual([['a', 'c'], ['b', 'd']]);
    Idle.all[1].answer();
    await turn();
    expect([kinds(), back]).toEqual([[['a', 'c'], ['d', 'e']], ['made b']]);
  });

  it('leave out what nobody wants any more', async () => {
    let isWanted = true;
    for (const kind of ['a', 'b', 'c', 'd']) ask(kind);
    ask('e', () => isWanted);
    ask('f');
    isWanted = false;
    Idle.all[0].answer();
    await turn();
    expect([kinds(), back]).toEqual([[['c', 'f'], ['b', 'd']], ['made a', null]]);
  });

  it('draw first for those who are near', () => {
    for (const kind of ['a', 'b', 'c', 'd', 'e']) ask(kind);
    void orders.drawings({ type: 'e5', kind: 'near', livery, by: 1 });
    Idle.all[0].answer();
    expect(kinds()).toEqual([['c', 'near'], ['b', 'd']]);
  });

  it('go when there has been nothing to do for a while, and come back', async () => {
    ask('a');
    Idle.all[0].answer();
    vi.advanceTimersByTime(9_000);
    ask('b');
    vi.advanceTimersByTime(60_000);
    expect(Idle.all[0].isGone).toBe(false); // it is still at work
    Idle.all[0].answer();
    vi.advanceTimersByTime(60_000);
    expect(Idle.all.map(({ isGone }) => isGone)).toEqual([true]);
    ask('c');
    expect(kinds()).toEqual([[], ['c']]);
  });

  it('are not asked again once one of them has failed', async () => {
    for (const kind of ['a', 'b', 'c', 'd', 'e']) ask(kind);
    Idle.all[1].onerror!();
    await turn();
    expect([back, orders.areTaken, Idle.all.map(({ isGone }) => isGone)]).toEqual([[null, null, null, null, null], false, [true, true]]);
  });
});
