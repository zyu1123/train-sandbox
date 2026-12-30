import { beforeEach, describe, expect, it } from 'vitest';
import { SAMPLES, laidOut } from '../core/samples';
import { stepSim } from './sim';
import { useStore } from './store';
import { saveOf } from './store/saved';

const s = () => useStore.getState();

/** Nobody can change anything about it from now on without being caught. */
function freeze(thing: unknown): void {
  if (typeof thing !== 'object' || !thing || Object.isFrozen(thing) || ArrayBuffer.isView(thing)) return;
  Object.freeze(thing);
  for (const part of thing instanceof Map ? thing.values() : Object.values(thing)) freeze(part);
}

/** All that there is on a sample, written down. */
const written = (sample: (typeof SAMPLES)[number]): string => {
  const { layout: { board, pieces, scenery, terrain }, trains } = laidOut(sample);
  return JSON.stringify([board, pieces, scenery, trains, [...(terrain ?? [])].map(([key, { heights, top, low }]) => [key, Array.from(heights), top, low])]);
};

/** Press, go from one place to the other, and let go. */
function stroke(x0: number, y0: number, x1: number, y1: number): void {
  const spot = (i: number) => ({ x: x0 + ((x1 - x0) * i) / 20, y: y0 + ((y1 - y0) * i) / 20 });
  for (let i = 0; i < 20; i++) s().stroke(spot(i), spot(i + 1), 1 / 30);
  s().endStroke();
}

describe('a sample on the table', () => {
  beforeEach(() => useStore.setState({ kept: [], past: [], future: [] }));

  it.each(SAMPLES.map((sample) => [sample.id, sample] as const))('stays as it was, whatever somebody makes of it: %s', (id, sample) => {
    const before = written(sample);
    freeze(laidOut(sample));
    s().loadSample(id);
    const own = s().layout;
    expect(own).not.toBe(laidOut(sample).layout);
    s().setMode('build');

    // something is taken away, something moved and changed, and something put down
    const [piece] = s().layout.pieces;
    const things = s().layout.scenery.filter(({ kind }) => /tree|house|building|conifer/.test(kind));
    s().clickPiece(piece.id, piece.pose.x, piece.pose.y);
    s().deleteSelected();
    for (const { id: thing } of things.slice(0, 3)) {
      s().clickScenery(thing);
      s().deleteSelected();
    }
    expect(s().layout.scenery.length).toBeLessThan(own.scenery.length);
    s().pickScenery({ kind: 'tree' });
    for (const [x, y] of [[-1100, -550], [1100, 550], [0, 580]]) {
      s().pointerAt(x, y);
      s().clickTable(x, y);
    }
    s().cancel();
    // the ground is shaped, everything is moved, and the table gets another size
    s().pickBrush('raise');
    stroke(-300, -500, 300, -480);
    s().pickBrush('river');
    stroke(-900, -560, -900, 560);
    s().levelAll();
    s().cancel();
    s().takeAll();
    s().centre();
    s().setDown();
    s().setBoard({ west: -1600, east: 1600, south: -900, north: 900 });
    // and a train goes round, throwing points and leaving signals behind it
    s().setMode('run');
    for (const { id: train } of s().trains) {
      s().chooseTrain(train);
      s().setThrottle(0.8);
    }
    for (let i = 0; i < 200; i++) stepSim(1 / 30);
    for (const { id: one } of s().topo.pieces.values()) s().toggleSwitch(one);
    for (let i = 0; i < 4; i++) s().undo();
    for (let i = 0; i < 2; i++) s().redo();
    s().clearTable();
    expect(written(sample)).toBe(before);

    // and it can be put up again as it was
    s().loadSample(id);
    expect(s().layout).toEqual(laidOut(sample).layout);
    expect(saveOf(s()).trains.length).toBe(laidOut(sample).trains.length);
  });

  it('is laid out only once', () => {
    for (const sample of SAMPLES) expect(laidOut(sample)).toBe(laidOut(sample));
  });
});
