import { describe, expect, it } from 'vitest';
import { type Goods, MOST_WAGONS, TRAINS, exchanged, makeUpOf, ranked, resizedLoad, trainType, wagonOf, withWagon } from '.';

const ALL = TRAINS.flatMap((type) => (type.goods ? [{ type, goods: type.goods }] : []));
const HAULERS = ALL.filter(({ goods }) => !goods.coaches);
const EXPRESSES = ALL.filter(({ goods }) => goods.coaches);
/** Those that have certain sidings to choose from, by their names. */
const from = (siding: string): string[] => ALL.filter(({ goods: { wagons } }) => wagons.some((w) => w.siding === siding)).map(({ type }) => type.id).sort();
const { goods } = trainType('df4b') as { goods: Goods };
const wagon = (name: string) => goods.wagons.find((w) => w.name === name)!;
const way = (name: string) => goods.makeUps.find((w) => w.name === name)!;

describe('the wagons there are', () => {
  it('have models of their own, and names', () => {
    for (const { type, goods: { wagons } } of HAULERS) {
      const models = wagons.flatMap((w) => w.models);
      expect(new Set(models).size, type.id).toBe(models.length);
      expect(new Set(wagons.map(({ siding, name, detail }) => `${siding} ${name} ${detail}`)).size, type.id).toBe(wagons.length);
    }
  });

  it('are for goods behind some engines, and coaches of every colour behind others', () => {
    const haulers = ['dd51', 'df4b', 'df4dh', 'ef210', 'hxd1', 'qj', 'ss1'];
    expect(from('军列'), '军列').toEqual(haulers);
    expect(from('货车'), '货车').toEqual(['bigboy', 'croc', ...haulers, 'sd70'].sort());
    for (const siding of ['绿皮', '红皮', '蓝皮', '蓝白']) expect(from(siding), siding).toEqual(['df11', 'df11g', 'df4bk', 'df4d', 'hxd1d', 'hxd3d', 'rm', 'ss8', 'ss9']);
  });

  it('make up trains of any length', () => {
    for (const { type, goods: { engine, makeUps, wagons } } of HAULERS) {
      expect(type.cars.min, type.id).toBe(engine.length);
      expect(new Set(makeUps.map(({ name }) => name)).size, type.id).toBe(makeUps.length);
      for (const { name, load } of makeUps) {
        for (let count = 0; count <= type.cars.max - engine.length; count++) {
          const models = load(count);
          expect(models, `${type.id} ${name}`).toHaveLength(count);
          // a van is only ever behind all the others
          models.forEach((model, i) => {
            const own = wagons.find((w) => w.models.includes(model));
            expect(own, `${type.id} ${name}: ${model}`).toBeDefined();
            if (own?.closes) expect(i, `${type.id} ${name}`).toBe(count - 1);
          });
          expect(type.units(engine.length + count, models)).toHaveLength(engine.length + count);
        }
      }
    }
  });

  it('can be as many as the longest of the real trains had, behind every engine for goods', () => {
    for (const id of from('货车')) expect(trainType(id).cars.max - trainType(id).goods!.engine.length, id).toBe(MOST_WAGONS);
    // ten thousand tons of coal behind one engine, and the boxes of the line along the sea
    for (const [id, wagons] of [['hxd1', 105], ['ef210', 26]] as const) {
      const { cars: { max, runs }, goods: own } = trainType(id);
      expect(runs!.map(({ cars }) => cars - own!.engine.length), id).toEqual([wagons]);
      expect(wagons, id).toBeLessThan(max);
    }
  });

  it('come again and again in a train that is longer than its list, with one van behind them all', () => {
    const { load } = ranked('', [['a', 2], ['b', 1], ['c', 4]], ['van', 3]);
    expect([0, 1, 2, 3, 4, 5, 6, 7, 8, 11].map((count) => load(count).join(' '))).toEqual([
      '', 'b', 'a b', 'a b van', 'a b c van', 'b a b c van', 'a b a b c van', 'a b c a b c van', 'b a b c a b c van', 'b a b c a b c a b c van',
    ]);
    expect(ranked('', [['a', 2], ['b', 1]]).load(5)).toEqual(['b', 'a', 'b', 'a', 'b']);
  });

  it('are different in every kind of train', () => {
    for (const { type, goods: { engine, makeUps } } of HAULERS) {
      const loads = makeUps.map(({ load }) => load(type.cars.usual - engine.length));
      loads.forEach((load, i) => expect(makeUpOf(type.goods!, load), `${type.id} ${makeUps[i].name}`).toBe(makeUps[i]));
    }
  });

  it('meet half way between what each would leave to its own like', () => {
    const units = trainType('df4b').units(4, ['c80', 'tank', 'caboose']);
    const gap = (name: string) => wagon(name).shape.gap;
    expect(units.map((unit) => unit.gap)).toEqual([
      +((3.6 + gap('运煤专用敞车')) / 2).toFixed(3),
      +((gap('运煤专用敞车') + gap('轻油罐车')) / 2).toFixed(3),
      +((gap('轻油罐车') + gap('守车')) / 2).toFixed(3),
      gap('守车'),
    ]);
    // the van has its platform at the rear of the train
    expect(units.map(({ turned }) => !!turned)).toEqual([false, false, false, true]);
    expect(trainType('df4b').units(1, [])).toHaveLength(1);
  });
});

describe('coaches', () => {
  const [engine, own] = [trainType('ss8'), trainType('ss8').goods!];

  it('come in the colour that their engine was known with', () => {
    const colours = ['hxd3d', 'ss8', 'ss9', 'df4bk', 'df11', 'df11g', 'rm'].map((id) => trainType(id).goods!.makeUps[0].name);
    expect(colours).toEqual(['绿皮 25G', '蓝皮 25K', '蓝白 25T', '绿皮 22 型', '红皮 25G', '蓝白 25T', '绿皮 22 型']);
  });

  it('have their lamps on at the end of a train, and nowhere else', () => {
    expect(engine.units(4).map(({ model, turned }) => [model, !!turned])).toEqual([
      ['engine', false], ['blue25-power', false], ['blue25-seat', false], ['blue25-sleeper-last', false],
    ]);
    // one that was the last is like the others with something behind it
    expect(engine.units(5, ['red25-seat', 'red25-seat', 'white25-soft', 'green22-seat']).map(({ model }) => model)).toEqual([
      'engine', 'red25-seat', 'red25-seat', 'white25-soft', 'green22-seat-last',
    ]);
  });

  it('are as many as a real train had, with whatever it needed', () => {
    for (const { name, load } of own.makeUps) {
      expect(load(18), name).toHaveLength(18);
      // only the oldest have no air conditioning, and only those of two kinds get their current from their engine
      const has = (kind: string): boolean => load(18).some((model) => model.endsWith(kind));
      expect(has('power'), name).toBe(name === '红皮 25G' || name === '蓝皮 25K');
    }
  });
});

describe('making up a train', () => {
  it('puts a wagon at the end, but before the van', () => {
    expect(withWagon(goods, [], wagon('棚车'))).toEqual(['boxcar']);
    expect(withWagon(goods, ['tank'], wagon('棚车'))).toEqual(['tank', 'boxcar']);
    expect(withWagon(goods, ['tank', 'caboose'], wagon('棚车'))).toEqual(['tank', 'boxcar', 'caboose']);
    expect(withWagon(goods, ['tank', 'caboose'], wagon('守车'))).toEqual(['tank', 'caboose', 'caboose']);
  });

  it('takes the models of a kind by turns', () => {
    let load: string[] = [];
    for (let i = 0; i < 4; i++) load = withWagon(goods, load, wagon('煤炭漏斗车'));
    expect(load).toEqual(['hopper-blue', 'hopper-black', 'hopper-blue', 'hopper-black']);
    // another one of its own kind in its place is the other of the two
    expect(exchanged(['hopper-blue', 'hopper-blue', 'tank'], 0, wagon('煤炭漏斗车'))).toEqual(['hopper-black', 'hopper-blue', 'tank']);
  });

  it('changes one wagon and leaves the others alone', () => {
    expect(exchanged(['tank', 'boxcar', 'gondola'], 1, wagon('坦克与吉普'))).toEqual(['tank', 'army-tank', 'gondola']);
  });

  it('knows a train that is made up in one of the usual ways', () => {
    expect(makeUpOf(goods, way('军列').load(6))?.name).toBe('军列');
    expect(makeUpOf(goods, ['boxcar', 'army-tank', 'c80'])).toBeUndefined();
  });
});

describe('a longer or a shorter train', () => {
  it('goes on as it was made up', () => {
    expect(resizedLoad(goods, way('军列').load(3), 6)).toEqual(way('军列').load(6));
    expect(resizedLoad(goods, way('石油列车').load(5), 2)).toEqual(['tank', 'tank']);
    // with nothing behind the engine there is nothing to go by
    expect(resizedLoad(goods, [], 3)).toEqual(goods.makeUps[0].load(3));
  });

  it('has more of the last kind, or fewer at its end, if somebody made it up', () => {
    const own = ['boxcar', 'army-tank', 'hopper-blue', 'caboose'];
    expect(resizedLoad(goods, own, 6)).toEqual(['boxcar', 'army-tank', 'hopper-blue', 'hopper-black', 'hopper-blue', 'caboose']);
    expect(resizedLoad(goods, own, 2)).toEqual(['boxcar', 'caboose']);
    expect(resizedLoad(goods, own, 1)).toEqual(['boxcar']);
    expect(resizedLoad(goods, own, 0)).toEqual([]);
    expect(resizedLoad(goods, ['c80', 'army-coach'], 4)).toEqual(['c80', 'army-coach', 'army-coach', 'army-coach']);
    for (const model of resizedLoad(goods, own, 11)) expect(wagonOf(goods, model)).toBeDefined();
  });
});

describe('the coaches there are', () => {
  it('are all those of their country behind every engine, its own set first', () => {
    const behind = (id: string): string[] => trainType(id).goods!.wagons.flatMap(({ models }) => models);
    for (const id of ['ss9', 'hxd3d', 'df4bk', 'df11', 'df11g', 'rm']) expect(behind(id).sort(), id).toEqual(behind('ss8').sort());
    for (const id of ['d51', 'tsubame', 'ef65', 'ef81', 'hokutosei']) expect(behind(id).sort(), id).toEqual(behind('c62').sort());
    expect(trainType('ss9').goods!.wagons[0].siding).toBe('25T 白皮');
    expect(behind('ss8').some((model) => behind('c62').includes(model))).toBe(false);
  });

  it('are numbered by kind, and the last one is turned round to show its lamps', () => {
    const units = trainType('ss9').units(5, ['green22-seat', 'white25-sleeper', 'green22-seat', 'green22-seat']);
    expect(units.map(({ model }) => model)).toEqual(['engine', 'green22-seat', 'white25-sleeper', 'green22-seat', 'green22-seat-last']);
    expect(units.map(({ nth = 0 }) => nth)).toEqual([0, 0, 0, 1, 2]);
    expect(units.map(({ turned }) => !!turned)).toEqual([false, false, false, false, true]);
  });

  it('make up a train of any length, also a longer one than there really was', () => {
    for (const { type, goods } of EXPRESSES) {
      expect(type.cars.min, type.id).toBe(goods.engine.length);
      let load: string[] = [];
      for (let count = 0; count <= type.cars.max - goods.engine.length; count++) expect((load = resizedLoad(goods, load, count)), `${type.id} ${count}`).toHaveLength(count);
      for (let count = load.length; count >= 0; count--) expect((load = resizedLoad(goods, load, count)), `${type.id} ${count}`).toHaveLength(count);
    }
  });
});
