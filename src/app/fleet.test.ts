import { describe, expect, it } from 'vitest';
import { getDef, tightestOf } from '../core/pieces';
import { SAMPLES } from '../core/samples';
import { MOST_WAGONS, TRAINS } from '../data/trains';
import { normalSpec, shorter, turningOf } from './fleet';

const turning = (type: string, cars?: number) => turningOf(normalSpec({ type, livery: '', cars: cars ?? TRAINS.find(({ id }) => id === type)!.cars.usual }));

describe('the tightest curve of a train', () => {
  it('is that which the makers of models allow it', () => {
    // short cars go round the small curves, coaches of 20 m round 140, and those of the fast lines need real ones
    const allows = (type: string, radius: number, not: number) => {
      expect(turning(type).easy, type).toBeLessThanOrEqual(radius);
      expect(turning(type).easy, type).toBeGreaterThan(not);
    };
    allows('enoden300', 103, 0);
    allows('metro1000', 103, 0);
    allows('103', 140, 117);
    allows('d51', 140, 117);
    for (const type of ['e5', 'n700', 's500', 'cr400af', 'crh2a']) allows(type, 243, 183);
  });

  it('lets every one of them round the usual curves, however long it is', () => {
    for (const { id, cars } of TRAINS) {
      for (const count of [cars.min, cars.max]) expect(turning(id, count).easy, id).toBeLessThanOrEqual(280);
    }
  });

  it('is tighter still for one that creeps, though not as tight as those for trams', () => {
    for (const { id, cars } of TRAINS) {
      const { least, easy } = turning(id, cars.max);
      expect(least, id).toBeLessThanOrEqual(easy);
      // the smallest curve of the boxes for beginners is one that everything gets round somehow
      expect(least, id).toBeLessThanOrEqual(140);
    }
    for (const type of ['e5', 'n700', 'cr400af']) expect(turning(type).least, type).toBeGreaterThan(103);
  });

  it('is no less usual for one with any other wagons', () => {
    for (const { id, goods } of TRAINS) {
      if (!goods) continue;
      const most = Math.max(191, turning(id).easy);
      for (const model of goods.wagons.flatMap(({ models }) => models)) {
        expect(turningOf(normalSpec({ type: id, livery: '', cars: 0, load: [model, model, model] })).easy, `${model} behind ${id}`).toBeLessThanOrEqual(most);
      }
    }
  });

  it('is on the table of every sample for the trains that come with it', () => {
    for (const { id, build } of SAMPLES) {
      const { layout, trains } = build();
      const tightest = Math.min(...layout.pieces.map(({ def }) => tightestOf(getDef(def))));
      // a yard may have a tight set of points that some of them never use, but no table is all too tight for one of its own
      for (const { type, cars } of trains) expect(turning(type, cars).easy, `${type} on ${id}`).toBeLessThanOrEqual(Math.max(tightest, 280));
    }
  });
});

describe('what a train is asked to be', () => {
  it('comes with wagons if it hauls goods, and with as many as it has been given', () => {
    expect(normalSpec({ type: 'df4b', livery: '', cars: 0 })).toMatchObject({ cars: 7, load: expect.objectContaining({ length: 6 }) });
    // a table from before there was a choice says only how many there are
    expect(normalSpec({ type: 'df4b', livery: '', cars: 4 })).toMatchObject({ cars: 4, load: expect.objectContaining({ length: 3 }) });
    expect(normalSpec({ type: 'df4b', livery: '', cars: 4, load: ['tank', 'zeppelin', 'army-tank'] })).toMatchObject({ cars: 3, load: ['tank', 'army-tank'] });
    expect(normalSpec({ type: 'df4b', livery: '', cars: 1, load: Array.from({ length: 400 }, () => 'tank') })).toMatchObject({ cars: 1 + MOST_WAGONS });
    expect(normalSpec({ type: 'df4b', livery: '', cars: 5, load: [] })).toMatchObject({ cars: 1, load: [] });
    expect(normalSpec({ type: 'e5', livery: '', cars: 0, load: ['tank'] })).not.toHaveProperty('load');
    // before 1.3 there was no choice of coaches either
    expect(normalSpec({ type: 'hxd3d', livery: '', cars: 4 })).toMatchObject({ cars: 4, load: ['green25-seat', 'green25-soft', 'green25-sleeper'] });
  });

  it('keeps its wagons when it has to be shorter', () => {
    const spec = normalSpec({ type: 'qj', livery: '', cars: 0, load: ['tank', 'army-tank', 'caboose'] });
    expect(shorter(spec).map(({ load }) => load)).toEqual([['tank', 'army-tank', 'caboose'], ['tank', 'caboose'], ['tank'], []]);
  });
});
