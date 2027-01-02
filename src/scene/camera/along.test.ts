import { beforeEach, describe, expect, it } from 'vitest';
import { type TrainSpec, normalSpec, rowOf, specFrom, unitsOf } from '../../app/fleet';
import { chosenTrain, useStore } from '../../app/store';
import { drive, lay, moving, until } from '../../app/testing';
import { pose } from '../../core/math';
import { type SampleTrain, Stage, Track, placeOn } from '../../core/samples/kit';
import { type CarPose, carPoses } from '../../core/train';
import { TRAINS, trainType } from '../../data/trains';
import { type Company, along } from './along';

const s = () => useStore.getState();

/** A train on a ring. */
function onRing(type: string, cars: number): void {
  const track = new Track();
  const ring = track.line(pose(0, 0, 0), 'S280*4 L317*4 S280*4 L317*4');
  lay(new Stage(track.pieces, 1), [{ type, livery: '', cars, at: placeOn(ring, 2, 200) } satisfies SampleTrain]);
}

/** The chosen train as it is drawn now, and as it would be in the next picture if nothing is done about it. */
function drawn() {
  const { id, spec } = chosenTrain(s())!;
  const units = unitsOf(spec);
  return { spec, units, poses: carPoses(s().topo, moving(id).at, units, trainType(spec.type).gap) };
}

/** A train on a straight line, with its rear always at the same spot. */
function standing(spec: TrainSpec) {
  const units = unitsOf(spec);
  let x = units.reduce((sum, { length }) => sum + length, 0);
  return { spec, units, poses: units.map(({ length }) => ({ body: pose((x -= length) + length / 2, 0) }) as CarPose) };
}

/** What somebody goes along with who was with that one before: its model, its place in the train, and how far it is from there. */
function seen(before: Company | null) {
  const train = drawn();
  const now = along(train, before);
  return { now, model: train.units[now.car].model, car: now.car, of: train.units.length, off: before ? Math.hypot(now.x - before.x, now.y - before.y) : 0 };
}

beforeEach(() => s().shunt(false));

describe('whoever goes along with a train', () => {
  it.each(['ef65', 'd51', 'hxd1', 'croc'])('stays with its engine when that leaves its coaches, goes round and is coupled to the last of them: %s', (type) => {
    onRing(type, 6);
    const alone = seen(null);
    expect(alone.car).toBe(0);
    s().uncouple(1, 1);
    let last = seen(alone.now);
    expect(last).toMatchObject({ car: 0, model: alone.model });
    expect(last.off).toBeLessThan(0.01);
    s().shunt(true);
    drive(1, 1);
    until(() => s().trains.length === 1, 60, () => {
      last = seen(last.now);
      // in every picture it is the same one, which has gone on a little
      expect(last.model).toBe(alone.model);
      expect(last.off).toBeLessThan(12);
    });
    expect(last.of).toBe(unitsOf(s().trains[0].spec).length);
    expect(last.car).toBeGreaterThan(0);
    // somebody who joins it now is with an engine as well, and not with its tender
    expect(seen(null).model).toMatch(/^(engine|half)/);
    // and it goes on by itself again
    s().uncouple(1, 5);
    expect(seen(last.now).model).toBe(alone.model);
    expect(seen(last.now).off).toBeLessThan(0.01);
  });

  it('stays with the engine that they were with when another one is coupled to the front', () => {
    const [engine, ...wagons] = rowOf(normalSpec({ type: 'ef210', livery: '', cars: 5 }));
    const [other] = rowOf(normalSpec({ type: 'dd51', livery: '', cars: 5 }));
    const [pushed, both] = [[...wagons, engine], [other, ...wagons, engine]].map((row) => standing(specFrom(row)!));
    const before = along(pushed, null);
    expect(before.car).toBe(4);
    expect(along(both, before).car).toBe(5);
    // whoever comes only now is with the first one
    expect(along(both, null).car).toBe(0);
  });

  it('is with the first vehicle of every train that there is', () => {
    for (const type of TRAINS) {
      for (const cars of [type.cars.min, type.cars.usual, type.cars.max]) {
        const units = type.units(cars);
        const poses = units.map((_, i) => ({ body: pose(-150 * i, 0) }) as CarPose);
        const train = { spec: { type: type.id, livery: type.liveries[0].id, cars }, units, poses };
        expect(along(train, null).car, `${type.id} with ${cars}`).toBe(0);
        expect(along(train, { units: [], car: 0, x: 0, y: 0 }).car, `${type.id} with ${cars}`).toBe(0);
      }
    }
  });
});
