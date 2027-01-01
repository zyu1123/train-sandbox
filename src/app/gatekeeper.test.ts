import { describe, expect, it } from 'vitest';
import { crossedBy, crossingsOf } from '../core/crossings';
import { pose } from '../core/math';
import { Stage, Track, placeOn } from '../core/samples/kit';
import { getSceneryDef, throughPose } from '../core/scenery';
import { trackUnder } from '../core/traffic';
import { trainLength } from './fleet';
import { useStore } from './store';
import { drive, lay, moving, pass, until } from './testing';

const s = () => useStore.getState();

/** A ring of 3.4 m with a crossing in the middle of its far side, a train on the near one, and a second one that stands on the crossing. */
function ring(trains = 1): string {
  const track = new Track();
  const run = track.line(pose(-420, -280), 'S280*3 L280*4 S280*3 L280*4');
  const stage = new Stage(track.pieces, 1);
  expect(stage.put('crossing', throughPose(track.pieces, 0, 280, getSceneryDef('crossing'), 30))).toBe(true);
  lay(stage, [
    { type: '103', livery: 'yamanote', cars: 3, at: placeOn(run, 1, 260) },
    { type: '115', livery: 'shonan', cars: 3, at: placeOn(run, 8, 200) },
  ].slice(0, trains));
  return stage.items[0].id;
}

/** Whether a train is on the crossing now. */
const occupied = (): boolean => s().trains.some(({ id }) => crossedBy(crossingsOf(s().layout), trackUnder(s().topo, moving(id).at)).length > 0);

describe('a level crossing', () => {
  it('is closed in time before a train comes, and opened once it has gone', () => {
    const id = ring();
    pass(0.2);
    expect(s().closed).toEqual([]);
    drive(1, 0.6);
    until(() => s().closed.length > 0);
    expect(s().closed).toEqual([id]);
    expect(occupied()).toBe(false);
    // the bell rings alone for a moment, and then all the barriers have to come down
    const notice = until(occupied);
    expect(notice).toBeGreaterThan(3.2);
    expect(notice).toBeLessThan(5);
    const { v } = moving(1);
    const over = until(() => !occupied());
    expect(over).toBeCloseTo(trainLength(s().trains[0].spec) / v, 0);
    expect(s().closed).toEqual([id]);
    expect(until(() => !s().closed.length)).toBeLessThan(0.6);
  });

  it('is closed for trains that go backwards too', () => {
    ring();
    drive(1, 0.6, -1);
    until(() => s().closed.length > 0);
    expect(occupied()).toBe(false);
    expect(until(occupied)).toBeGreaterThan(3.2);
    until(() => !occupied());
    expect(until(() => !s().closed.length)).toBeLessThan(0.6);
  });

  it('stays closed while a train stands on it, and is open to the road if one stands before it', () => {
    ring();
    drive(1, 0.6);
    until(occupied);
    drive(1, 0);
    until(() => moving(1).v === 0);
    pass(5);
    expect(s().closed).toHaveLength(1);
    // back again to where the platform might be
    drive(1, 0.4, -1);
    until(() => !occupied());
    pass(1);
    drive(1, 0, -1);
    until(() => moving(1).v === 0);
    pass(0.3);
    expect(s().closed).toEqual([]);
    // and the same list for as long as nothing changes
    const { closed } = s();
    pass(1);
    expect(s().closed).toBe(closed);
  });

  it('is closed by either of two trains', () => {
    ring(2);
    pass(0.2);
    expect(s().closed).toHaveLength(1);
    drive(2, 0.5);
    until(() => !s().closed.length);
    drive(2, 0);
    drive(1, 0.5);
    until(() => s().closed.length > 0);
    expect(occupied()).toBe(false);
  });
});
