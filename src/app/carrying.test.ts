import { beforeEach, describe, expect, it } from 'vitest';
import { contentsOf } from '../core/resize';
import { eventsOf } from '../sound/events';
import { carryingNow, useStore } from './store';
import { front } from './testing';

const s = () => useStore.getState();
const first = () => s().layout.pieces[0].pose;

beforeEach(() => {
  s().loadSample('eight');
  s().setBoard({ west: -1600, east: 1600, south: -900, north: 900 });
  s().takeAll();
});

describe('everything in hand', () => {
  it('goes with the mouse and is set down as one step', () => {
    const [before, { x, y }, steps, at] = [s().layout, first(), s().past.length, front(1)];
    for (const far of [10, 60, 140]) s().carry({ x: far, y: -far / 2 });
    // it is the table that has gone the other way so far
    expect(first()).toEqual({ ...first(), x, y });
    expect(s().layout.board).toEqual({ west: -1740, east: 1460, south: -830, north: 970 });
    expect(carryingNow(s())?.way).toEqual({ x: 140, y: -70 });
    s().setDown();
    expect(s().layout.board).toEqual(before.board);
    expect([first().x, first().y]).toEqual([x + 140, y - 70]);
    expect(s().past.length).toBe(steps + 1);
    // the trains with it
    expect(s().trains.length).toBe(2);
    expect(front(1).x).toBeCloseTo(at.x + 140, 9);
    expect(front(1).y).toBeCloseTo(at.y - 70, 9);

    s().undo();
    expect(s().layout).toBe(before);
    expect(front(1)).toEqual(at);
    s().redo();
    expect(first().x).toBe(x + 140);
  });

  it('is no step if it has come back to where it was', () => {
    const [before, steps] = [s().layout, s().past.length];
    s().carry({ x: 50, y: 0 });
    s().carry({ x: 0, y: 0 });
    s().setDown();
    expect(s().layout).toBe(before);
    expect(s().past.length).toBe(steps);
  });

  it('stays as it is if the table becomes another one meanwhile', () => {
    s().carry({ x: 50, y: 0 });
    s().undo();
    const { layout } = s();
    expect(carryingNow(s())).toBeNull();
    s().setDown();
    expect(s().layout).toBe(layout);
    expect(s().carrying).toBeNull();
  });

  it('is put away with any other tool, and has nothing to hold on a bare table', () => {
    expect(s().tool.type).toBe('all');
    s().takeAll();
    expect(s().tool.type).toBe('select');
    s().setMode('run');
    s().takeAll();
    expect([s().mode, s().tool.type]).toEqual(['build', 'all']);
    s().clearTable();
    s().takeAll();
    expect(s().tool.type).toBe('select');
    expect(s().toast?.fine).toBeUndefined();
  });

  it('goes to the middle', () => {
    s().carry({ x: 300, y: 200 });
    s().setDown();
    s().centre();
    const { west, east, south, north } = contentsOf(s().layout)!;
    expect(Math.abs(west + east) / 2).toBeLessThanOrEqual(5.5);
    expect(Math.abs(south + north) / 2).toBeLessThanOrEqual(5.5);
    expect(carryingNow(s())).toBeNull();
  });

  it('is heard once, when it is set down', () => {
    const heard: string[] = [];
    const end = useStore.subscribe((now, before) => heard.push(...eventsOf(now, before).map(({ name }) => name)));
    s().carry({ x: 100, y: 0 });
    s().carry({ x: 150, y: 0 });
    expect(heard).toEqual([]);
    s().setDown();
    expect(heard).toEqual(['layBig']);
    end();
  });
});
