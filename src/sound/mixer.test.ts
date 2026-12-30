import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Mixer } from './mixer';

/** One of the sources, which cannot play what it is given after it has been started: that is how it is in Chrome. */
class Source {
  static all: Source[] = [];
  buffer: AudioBuffer | null = null;
  heard: AudioBuffer | null = null;
  isStopped = false;
  playbackRate = { value: 1 };

  constructor() {
    Source.all.push(this);
  }

  connect<T>(to: T): T {
    return to;
  }

  start(): void {
    this.heard = this.buffer;
  }

  stop(): void {
    if (!this.heard) throw new Error('It has never been started.');
    this.isStopped = true;
  }
}

/** Any other part, which only has to be there. */
class Part {
  gain = { value: 1 };

  connect<T>(to: T): T {
    return to;
  }
}

const somewhere = new Part() as unknown as AudioNode;

const made = {} as AudioBuffer;
let now = 0;
let tell: (sound: AudioBuffer) => void;
const mixer = (): Mixer => {
  const ctx = new Proxy({}, { get: (_, name) => (name === 'currentTime' ? now : () => (name === 'createBufferSource' ? new Source() : new Part())) });
  const shelf = { take: (_: string, told: typeof tell) => ((tell = told), null) };
  return new Mixer(ctx as BaseAudioContext, shelf as ConstructorParameters<typeof Mixer>[1]);
};

beforeEach(() => {
  now = 0;
  Source.all = [];
  vi.stubGlobal('DynamicsCompressorNode', Part);
});

afterEach(() => vi.unstubAllGlobals());

describe('a sound that has to be made first', () => {
  it('goes on for as long as it is wanted, from when it has been made', () => {
    const noise = mixer().loop('noise', somewhere);
    tell(made);
    expect(Source.all[0].heard).toBe(made);
    noise.stop();
    expect(Source.all[0].isStopped).toBe(true);
  });

  it('is never begun if nobody wants it any more by then', () => {
    mixer().loop('noise', somewhere).stop();
    tell(made);
    expect(Source.all[0].heard).toBeNull();
  });

  it('is played a little late, but not when it is over and done with', () => {
    const desk = mixer();
    desk.play('press', 'desk');
    now = 0.1;
    tell(made);
    expect(Source.all).toHaveLength(1);
    desk.play('press', 'desk');
    now = 1;
    tell(made);
    expect(Source.all).toHaveLength(1);
  });
});
