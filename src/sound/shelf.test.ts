import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Made } from './maker';
import { Shelf } from './shelf';

/** Stands in for the worker: it makes a sound when it is told to, and writes down what it has been asked for. */
class Maker {
  static all: Maker[] = [];
  list: string[] = [];
  isGone = false;
  onmessage: (event: { data: Made }) => void = () => undefined;
  onerror: () => void = () => undefined;

  constructor() {
    Maker.all.push(this);
  }

  postMessage(list: string[]): void {
    this.list = [...list];
  }

  terminate(): void {
    this.isGone = true;
  }

  /** So many of them are made, one after the other, each of this many samples. */
  go(count = Infinity, samples = 10): void {
    for (let i = 0; i < count && this.list.length; i++) this.onmessage({ data: [this.list.shift()!, [new Float32Array(samples)]] });
    if (!this.list.length) this.onmessage({ data: null });
  }
}

class Sound {
  readonly length: number;

  constructor(how: { length: number }) {
    this.length = how.length;
  }

  copyToChannel(): void {}
}

let now = 0;
const shelf = (): Shelf => new Shelf(() => now);
const maker = (): Maker => Maker.all.at(-1)!;

beforeEach(() => {
  now = 0;
  Maker.all = [];
  vi.useFakeTimers();
  vi.stubGlobal('Worker', Maker);
  vi.stubGlobal('AudioBuffer', Sound);
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

describe('a sound', () => {
  it('is made beside the page, and whoever wanted it is told', () => {
    const sounds = shelf();
    const told = vi.fn();
    expect(sounds.take('a', told)).toBeNull();
    expect(sounds.take('a', told)).toBeNull();
    maker().go();
    expect(told).toHaveBeenCalledTimes(2);
    expect(sounds.take('a')).toBe(told.mock.calls[0][0]);
    expect(Maker.all).toHaveLength(1);
  });

  it('that somebody waits for comes before those that are only foreseen', () => {
    const sounds = shelf();
    sounds.foresee(['a', 'b', 'c']);
    maker().go(1);
    sounds.take('z');
    expect(maker().list).toEqual(['z', 'b', 'c']);
  });

  it('is made by the page itself if there is nobody else who can', () => {
    const sounds = shelf();
    const told = vi.fn();
    sounds.take('bell:0', told);
    maker().onerror();
    vi.runAllTimers();
    expect(told).toHaveBeenCalledTimes(1);
    expect(sounds.take('bell:0')).not.toBeNull();
  });
});

describe('what is kept', () => {
  it('is what is foreseen, and anything else as long as somebody wants it now and then', () => {
    const sounds = shelf();
    sounds.foresee(['a', 'b']);
    maker().go();
    sounds.foresee(['b', 'c']);
    maker().go();
    for (; now < 1000; now += 60) {
      sounds.look();
      expect(sounds.take('a')).not.toBeNull();
    }
    now += 1000;
    sounds.look();
    expect(sounds.bytes).toBe(2 * 40);
    expect(sounds.take('a')).toBeNull();
  });

  it('goes sooner if it takes up too much room, what has not been wanted for longest first', () => {
    const sounds = shelf();
    sounds.foresee(['a', 'b', 'c']);
    maker().go(3, 3e6);
    now = 1;
    sounds.take('a');
    sounds.foresee(['c']);
    expect(sounds.bytes).toBe(24e6);
    expect(sounds.take('b')).toBeNull();
    expect(sounds.take('a')).not.toBeNull();
  });
});

describe('the worker', () => {
  it('ends when there has been nothing to do for a while, and another one is there when there is', () => {
    const sounds = shelf();
    sounds.foresee(['a']);
    maker().go();
    vi.runAllTimers();
    expect(maker().isGone).toBe(true);
    sounds.foresee(['a', 'b']);
    expect(Maker.all).toHaveLength(2);
    expect(maker().list).toEqual(['b']);
  });
});
