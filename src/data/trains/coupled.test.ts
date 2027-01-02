import { describe, expect, it } from 'vitest';
import { TRAINS, type TrainType, type Unit, canCouple, doubled, isOpen, joined, lengthsOf, liveryOf, mateOf, plainModel, trainType, turnRound } from '.';

/** All the ways in which two trains can be coupled. */
const PAIRS = TRAINS.flatMap((type) => (type.couples?.with ?? []).map((one) => ({ ...one, type, other: trainType(one.type) })));

const countsOf = (type: TrainType, coupled = false): number[] => {
  const { min, max, step } = lengthsOf(type, type.liveries[0].id, coupled);
  return Array.from({ length: Math.floor((max - min) / step) + 1 }, (_, i) => min + i * step);
};
const part = (id: string, cars: number) => ({ type: trainType(id), livery: trainType(id).liveries[0].id, units: trainType(id).units(cars) });
const names = (units: readonly Unit[]): string => units.map(({ model, turned }) => (turned ? '<' : '') + model).join(' ');
const whole = (units: readonly Unit[], gap: number): number => units.reduce((sum, unit, i) => sum + unit.length + (i < units.length - 1 ? unit.gap ?? gap : 0), 0);

describe('the lengths of the trains', () => {
  it('are as many vehicles as there should be, whichever it is', () => {
    for (const type of TRAINS) for (const count of countsOf(type)) expect(type.units(count), `${type.id} of ${count}`).toHaveLength(count);
  });

  it('include those that the real ones had, and are not more than that where these are known', () => {
    for (const type of TRAINS) {
      for (const { id } of type.liveries) {
        const { min, max, step, runs } = lengthsOf(type, id);
        const cars = runs.map((run) => run.cars);
        expect(cars, type.id).toEqual([...new Set(cars)].sort((a, b) => a - b));
        for (const count of cars) expect(count >= min && count <= max && (count - min) % step === 0, `${type.id} of ${count}`).toBe(true);
      }
    }
    // the ones that ran with sixteen
    const long = TRAINS.filter((type) => type.liveries.some(({ id }) => lengthsOf(type, id).runs.some(({ cars }) => cars === 16)));
    expect(long.map(({ id }) => id)).toEqual(['s0', 's200', 's100', 's300', 's500', 's700', 'n700', 'n700s', 'crh2a', 'crh380a', 'crh380b', 'cr400af', 'cr400bf', 'e373', 'ice1']);
  });

  it('are made up like the real ones', () => {
    // the green cars of the Tokaido trains are the eighth to the tenth, and the last one of the Tohoku trains is of the best class
    for (const id of ['s700', 'n700', 'n700s', 's500']) expect(trainType(id).units(16).map(({ model }) => model.startsWith('green')), id).toEqual(Array.from({ length: 16 }, (_, i) => i > 6 && i < 10));
    expect(names(trainType('e5').units(10))).toBe('cab plain motor plain plain plain motor plain green <gran');
    expect(names(trainType('e7').units(12)).split(' ').slice(-2)).toEqual(['green', '<gran']);
    // a long one of China is the same type with another name
    expect(trainType('crh380a').units(16).every(({ model }) => model.endsWith('-long'))).toBe(true);
    expect(trainType('crh380a').units(8).some(({ model }) => model.endsWith('-long'))).toBe(false);
  });
});

describe('trains that run coupled', () => {
  it('know of each other, and in which colours and lengths they do', () => {
    expect(PAIRS.length).toBeGreaterThan(18);
    for (const { type, other, cars, own } of PAIRS) {
      const which = `${type.id} and ${other.id}`;
      expect(other.couples?.with.some((back) => back.type === type.id), which).toBe(true);
      expect(type.scale, which).toBe(other.scale);
      expect(countsOf(other, true), which).toContain(cars);
      for (const id of own ?? []) expect(liveryOf(type, id).id, which).toBe(id);
      expect(type.liveries.some((l) => other.liveries.some((o) => canCouple(type, l.id, other, o.id))), which).toBe(true);
    }
  });

  it('turn the ends with the couplers to each other', () => {
    const [e5, e6] = [part('e5', 10), part('e6', 7)];
    const ahead = joined(e5, e6);
    expect(names(ahead)).toBe('cab plain motor plain plain plain motor plain green <gran-coupled cab-coupled motor plain plain plain motor <cab');
    expect(ahead.map(({ of }) => of?.type)).toEqual([...Array(10).fill(undefined), ...Array(7).fill('e6')]);
    // the other way round it is the same train seen from its other end
    const back = joined(e6, e5);
    expect(names(back)).toBe(names([...ahead].reverse().map(turnRound)));
    expect(whole(back, 3.1)).toBeCloseTo(whole(ahead, 3.1), 9);
  });

  it('are open only where they are coupled, and a little shorter there', () => {
    for (const { type, other, cars } of PAIRS) {
      const which = `${type.id} and ${other.id}`;
      const first = part(type.id, countsOf(type, true).at(-1)!);
      const units = joined(first, part(other.id, cars));
      const at = first.units.length;
      expect(units, which).toHaveLength(at + cars);
      const opens = (t: TrainType): boolean => !!(t.couples!.nose || t.couples!.opens);
      expect(units.map(({ model }) => isOpen(model)), which).toEqual(units.map((_, i) => (i === at - 1 && opens(type)) || (i === at && opens(other))));
      // every vehicle is one of its type, and stands on its bogies as it did
      units.forEach(({ model, of, length, insets }, i) => {
        const its = trainType(of?.type ?? type.id);
        const own = its.units(of ? cars : at).find((unit) => plainModel(unit.model) === plainModel(model))!;
        const off = isOpen(model) ? its.couples!.nose?.[0] ?? 0 : 0;
        expect(length, `${which}, vehicle ${i + 1}`).toBeCloseTo(own.length - off, 9);
        expect(length - insets[0] - insets[1], `${which}, vehicle ${i + 1}`).toBeCloseTo(own.length - own.insets[0] - own.insets[1], 9);
      });
      expect(units[at - 1].gap, which).toBeGreaterThan(1);
    }
  });

  it('are none that never did', () => {
    const goes = (a: string, b: string): boolean => trainType(a).liveries.some((l) => trainType(b).liveries.some((o) => canCouple(trainType(a), l.id, trainType(b), o.id)));
    expect(goes('e5', 'e5')).toBe(false);
    expect(goes('n700', 'n700')).toBe(false);
    expect(goes('e7', 'e6')).toBe(false);
    expect(goes('crh2a', 'crh380a')).toBe(false);
    expect(lengthsOf(trainType('cr400af'), '', true).max).toBe(8);
    // the trains to Yamagata go with those to Sendai and Morioka that belong to the same company
    expect(canCouple(trainType('e5'), 'hayabusa', trainType('e8'), 'tsubasa')).toBe(true);
    expect(trainType('e5').liveries.filter(({ id }) => canCouple(trainType('e5'), id, trainType('e8'), 'tsubasa')).map(({ id }) => id)).toEqual(['hayabusa']);
  });
});

describe('two engines', () => {
  it('stand one behind the other in front of the same train', () => {
    const d51 = trainType('d51');
    const units = doubled(d51, d51.units(5));
    expect(names(units)).toBe('engine tender engine tender brown-oha35 brown-oha35 <brown-oha35-last');
    expect(units.map(({ mate }) => !!mate)).toEqual([false, false, true, true, false, false, false]);
    expect(units[1].gap).toBe(d51.pairs!.gap);
    // of a type that never had two there is one
    expect(doubled(trainType('hokutosei'), trainType('hokutosei').units(7))).toHaveLength(7);
  });

  it('have numbers of their own', () => {
    const number = (id: string, livery = 0): number | undefined => mateOf(trainType(id), trainType(id).liveries[livery]).number;
    expect(number('c62')).toBe(3);
    for (const type of TRAINS.filter(({ pairs }) => pairs)) type.liveries.forEach(({ number: own }, i) => expect(number(type.id, i), type.id).not.toBe(own));
  });
});
