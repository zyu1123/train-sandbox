import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Places } from './places';

/** Any node: it is written down which ones there are, and where they lead to. */
class Node {
  static all: Node[] = [];
  readonly context = {};
  to: unknown[] = [];

  constructor(_?: unknown, readonly how: Readonly<Record<string, number | string>> = {}) {
    Node.all.push(this);
  }

  connect(to: unknown): unknown {
    this.to.push(to);
    return to;
  }

  disconnect(): void {
    this.to = [];
  }
}

class Panner extends Node {}

beforeEach(() => {
  Node.all = [];
  vi.stubGlobal('BiquadFilterNode', Node);
  vi.stubGlobal('GainNode', Node);
  vi.stubGlobal('StereoPannerNode', Panner);
});

afterEach(() => vi.unstubAllGlobals());

describe('the places that sounds come from', () => {
  const section = new Node();
  const tunnel = new Node();
  const places = (): Places => new Places(section as unknown as AudioNode, tunnel as unknown as AudioNode);
  const panners = (): Panner[] => Node.all.filter((node) => node instanceof Panner);

  it('are the same if nobody can tell them apart', () => {
    const all = places();
    const one = all.at({ pan: 0.3, dull: 5000 }, 0, 1);
    expect(all.at({ pan: 0.32, dull: 4900 }, 0, 1)).toBe(one);
    expect(all.at({ pan: 0.5, dull: 5000 }, 0, 1)).not.toBe(one);
    expect(all.at({ pan: 0.3, dull: 9000 }, 0, 1)).not.toBe(one);
    expect(all.at({ pan: 0.3, dull: 5000 }, 0.5, 1)).not.toBe(one);
    // what echoes goes two ways, and the rest only one
    expect(panners().map(({ to }) => to.length)).toEqual([1, 1, 1, 2]);
  });

  it('are where they should be', () => {
    places().at({ pan: -0.8, dull: 1300 }, 0, 1);
    const { frequency, pan } = Object.assign({}, ...Node.all.map(({ how }) => how)) as Record<string, number>;
    expect(pan).toBe(-0.8);
    expect(Math.abs(Math.log2(frequency / 1300))).toBeLessThan(0.1);
  });

  it('are left alone when the last sound there is over', () => {
    const all = places();
    const one = all.at({ pan: 0, dull: 5000 }, 0, 1);
    all.at({ pan: 0, dull: 5000 }, 0, 3);
    all.step(2.9);
    expect(all.at({ pan: 0, dull: 5000 }, 0, 1)).toBe(one);
    all.step(4);
    expect(panners()[0].to).toEqual([]);
    expect(all.at({ pan: 0, dull: 5000 }, 0, 5)).not.toBe(one);
  });
});
