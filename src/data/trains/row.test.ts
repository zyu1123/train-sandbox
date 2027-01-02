import { describe, expect, it } from 'vitest';
import { TRAINS, type TrainType, type Unit, doubled, isHauled, trainType, turnedAbout } from '.';
import { LONGEST_ROW, type Row, blocksOf, enginesOf, knownRow, leaderOf, lengthsIn, resizedRow, rowFrom, sizesOf, turnedRow, unitsInRow } from './row';

const HAULED = TRAINS.filter(isHauled);

/** Trains of a type in all kinds of lengths, with whatever they can have behind them, and with two engines if they ever had that. */
function* trainsOf(type: TrainType): Generator<Unit[]> {
  const { goods, cars: { min, max, step = 1 } } = type;
  for (const double of type.pairs ? [false, true] : [false]) {
    const made = (units: Unit[]): Unit[] => (double ? doubled(type, units) : units);
    if (goods) for (const { load } of goods.makeUps) for (const count of [0, 1, 2, 5, 31]) yield made(type.units(goods.engine.length + count, load(count)));
    else for (let count = min; count <= max; count += step) yield made(type.units(count));
  }
}

/** With every gap written down, except for that behind the last vehicle, where there is none. */
const spaced = (units: readonly Unit[], type: TrainType): Unit[] => units.map((unit, i) => ({ ...unit, gap: i + 1 < units.length ? (unit.gap ?? type.gap) : undefined }));

describe('a row of blocks', () => {
  it('is the same train again, for every train that there is', () => {
    for (const type of HAULED) {
      for (const livery of type.liveries) {
        for (const units of trainsOf(type)) {
          const row = rowFrom(type, livery.id, units);
          expect(unitsInRow(row, type, livery.id), row.join()).toEqual(spaced(units, type));
          expect(knownRow(row)).toEqual(row);
        }
      }
    }
  });

  it('has blocks that nobody can take apart', () => {
    const sizes = (id: string, count: number): number[] => blocksOf(trainType(id).units(count)).map(({ length }) => length);
    // engines with their tenders or their other halves
    expect(sizes('d51', 4)).toEqual([2, 1, 1]);
    expect(sizes('hxd1', 4)).toEqual([2, 1, 1]);
    expect(sizes('croc', 5)).toEqual([3, 1, 1]);
    expect(sizes('bigboy', 5)).toEqual([4, 1]);
    // and coaches that share a bogie
    expect(sizes('a4', 7)).toEqual([2, 1, 2, 2]);
    expect(sizes('gs4', 9)).toEqual([2, 1, 2, 1, 1, 1, 1]);
    // engines that only run together can be parted
    expect(sizes('sd70', 3)).toEqual([1, 1, 1]);
    expect(sizes('f7', 7)).toEqual([1, 1, 1, 1, 1, 1, 1]);
    expect(blocksOf(doubled(trainType('qj'), trainType('qj').units(3))).map(({ length }) => length)).toEqual([2, 2, 1]);
  });

  it('can be turned round, and back', () => {
    for (const [id, count] of [['d51', 6], ['a4', 9], ['gs4', 9], ['df4b', 8], ['hxd1', 6], ['croc', 9]] as const) {
      const type = trainType(id);
      const livery = type.liveries[0].id;
      const row = rowFrom(type, livery, type.units(count));
      const turned = turnedRow(row);
      expect(turnedRow(turned)).toEqual(row);
      // whichever way round the last of these old coaches stood, it has to show its lamps
      const plain = (units: Unit[]): Unit[] => units.map((unit) => ({ ...unit, model: unit.model.replace(/-last.*/, ''), nth: undefined, ...(/oha35/.test(unit.model) && { turned: undefined }) }));
      expect(plain(unitsInRow(turned, type, livery)), id).toEqual(plain(turnedAbout(unitsInRow(row, type, livery)).map((unit, i, all) => (i + 1 < all.length ? unit : { ...unit, gap: undefined }))));
    }
  });
});

describe('a train of one\'s own', () => {
  const row = (...names: string[]): Row => names;

  it('says whose its vehicles are where that is not the engine that leads', () => {
    const mixed = row('ef65:blue/engine', 'd51/brown-oha35', 'ef210/container-0', '<dd51:jnr/engine');
    expect(knownRow(mixed)).toEqual(mixed);
    const leader = leaderOf(mixed)!;
    expect([leader.type.id, leader.livery, leader.pulls, leader.ahead]).toEqual(['ef65', 'blue', true, true]);
    expect(unitsInRow(mixed, leader.type, leader.livery).map(({ model, of, turned }) => [model, of?.type, !!turned])).toEqual([
      ['engine', undefined, false], ['brown-oha35', undefined, false], ['container-0', 'ef210', false], ['engine', 'dd51', true],
    ]);
    expect(enginesOf(mixed).map(({ id }) => id)).toEqual(['ef65', 'dd51']);
  });

  it('is led by the engine that stands forwards, and by its first wagon without any', () => {
    expect(leaderOf(row('<ef65:blue/engine', 'ef210/yo', 'd51:blue/engine+tender'))).toMatchObject({ type: { id: 'd51' }, livery: 'blue', ahead: true });
    expect(leaderOf(row('ef210/yo', '<d51:blue/engine+tender'))).toMatchObject({ type: { id: 'd51' }, pulls: true, ahead: false });
    expect(leaderOf(row('d51/navy-oha35', 'ef210/yo'))).toMatchObject({ type: { id: 'd51' }, pulls: false });
    expect(leaderOf([])).toBeNull();
  });

  it('has its lamps on at the end if an engine pulls it, and is dark without one', () => {
    const last = (...names: string[]): string => unitsInRow(names, trainType('ss8'), 'beijing').at(-1)!.model;
    expect(last('ss8:beijing/engine', 'ss8/red25-seat', 'ss8/red25-seat')).toBe('red25-seat-last');
    expect(last('ss8:beijing/engine', 'ss8/red25-seat', '<ss8/red25-seat')).toBe('red25-seat-last-turned');
    expect(last('ss8/red25-seat', 'ss8/red25-seat')).toBe('red25-seat');
    // whoever pushes has lamps too
    expect(last('ss8/red25-seat', 'ss8:beijing/engine')).toBe('engine');
    expect(last('glacier:red/engine', 'glacier:red/service')).toBe('service-last');
  });

  it('leaves out what nobody knows any more', () => {
    expect(knownRow(['ef65:blue/engine', 'own-gone:v1/own-head', 'ef210/spaceship', 'e235:yamanote/cab', 'nonsense', 'ef65:pink/sleeper'])).toEqual(['ef65:blue/engine', 'd51/blue-sleeper']);
  });

  it('knows coaches by the names that they had before every engine could have them', () => {
    const before = ['d51:blue/engine+tender', 'd51:blue/coach', '<d51:brown/coach', 'c62:niseko/coach', 'tsubame:tsubame/observation', 'ef65:blue/sleeper-tail', 'ef81:twilight/suite-tail', 'hokutosei:hokutosei/power-500'];
    expect(knownRow(before)).toEqual(['d51:blue/engine+tender', 'd51/navy-oha35', '<d51/brown-oha35', 'd51/navy-suha45', 'd51/brown-observation', 'd51/blue-sleeper', 'd51/twilight-suite', 'd51/hokutosei-power-500']);
  });

  it('gets longer by more of its last wagon and shorter without that, and never loses an engine', () => {
    const own = row('ef210:momotaro/engine', 'ef210/yo', 'ef210/hoki', '<ef210:momotaro/engine');
    expect(resizedRow(own, 6)).toEqual(['ef210:momotaro/engine', 'ef210/yo', 'ef210/hoki', 'ef210/hoki', 'ef210/hoki', '<ef210:momotaro/engine']);
    expect(resizedRow(own, 3)).toEqual(['ef210:momotaro/engine', 'ef210/yo', '<ef210:momotaro/engine']);
    expect(resizedRow(own, 0)).toEqual(['ef210:momotaro/engine', '<ef210:momotaro/engine']);
    expect(resizedRow(['ef210/yo', 'ef210/hoki'], 0)).toEqual(['ef210/yo']);
    // two coaches on one bogie come and go together
    const pairs = row('a4:garter/engine+tender', 'a4:garter/brake+kitchen');
    expect([5, 6, 7].map((cars) => sizesOf(resizedRow(pairs, cars)).reduce((a, b) => a + b))).toEqual([4, 6, 6]);
  });

  it('says how long it can be that way', () => {
    expect(lengthsIn(row('ef210:momotaro/engine', 'ef210/yo', '<ef210:momotaro/engine'))).toEqual({ min: 2, max: LONGEST_ROW, step: 1 });
    expect(lengthsIn(row('a4:garter/engine+tender', 'a4:garter/brake+kitchen'))).toEqual({ min: 2, max: LONGEST_ROW, step: 2 });
    expect(lengthsIn(row('ef210/yo', 'ef210/hoki'))).toEqual({ min: 1, max: LONGEST_ROW, step: 1 });
    // there is nothing to have more of behind engines alone
    expect(lengthsIn(row('d51:brown/engine+tender', 'dd51:jnr/engine'))).toEqual({ min: 3, max: 3, step: 1 });
  });
});
