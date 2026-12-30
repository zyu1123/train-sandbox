import { beforeEach, describe, expect, it } from 'vitest';
import { buildTopology } from '../core/layout';
import { pose } from '../core/math';
import { Track } from '../core/samples/kit';
import { inTheWay, isOverItself } from '../core/traffic';
import { trainFits } from '../core/train';
import { TRAINS, trainType } from '../data/trains';
import { MOST_TRAINS, type TrainSpec, normalSpec, othersThan, powerOf, topSpeedOf, trainLength, turningOf, unitsOf } from './fleet';
import { chosenTrain, specAtHand, useStore } from './store';
import { drive, front, moving, pass, rear, touching, until } from './testing';

const s = () => useStore.getState();
const spec = () => specAtHand(s());
const said = () => s().toast?.text ?? '';

/** A table with one line on it, and a train of a type somewhere on that. */
function lay(line: string, type?: string): void {
  const track = new Track();
  track.line(pose(-600, 0), line);
  s().clearTable();
  s().dismissToast(s().toast?.id ?? 0);
  useStore.setState({ layout: { ...s().layout, pieces: track.pieces }, topo: buildTopology({ pieces: track.pieces }) });
  if (type) s().addTrain(type);
}

/** Room for sixteen vehicles and more, all the way round. */
const RING = 'S280*4 L317*4 S280*4 L317*4';

/** What has to be true of every train on the table. */
function sound(): void {
  const { trains, topo } = s();
  for (const train of trains) {
    const { at } = moving(train.id);
    expect(at.length).toBeCloseTo(trainLength(train.spec), 6);
    expect(trainFits(topo, at)).toBe(true);
    expect(isOverItself(topo, at)).toBe(false);
    expect(inTheWay(topo, at, othersThan(train.id, s()).map((o) => o.hold))).toBeNull();
  }
}

describe('a train that is asked to be coupled', () => {
  const e5: TrainSpec = { type: 'e5', livery: 'hayabusa', cars: 10 };

  it('is so if the real ones were', () => {
    expect(normalSpec({ ...e5, behind: { type: 'e6', livery: '', cars: 7 } })).toEqual({ ...e5, behind: { type: 'e6', livery: 'komachi', cars: 7 } });
    // a type that there is not, two that never met, and one that met only those of the other railway
    expect(normalSpec({ ...e5, behind: { type: 'zeppelin', livery: '', cars: 7 } })).toEqual(e5);
    expect(normalSpec({ ...e5, behind: { type: '103', livery: '', cars: 4 } })).toEqual(e5);
    expect(normalSpec({ ...e5, livery: 'h5', behind: { type: 'e8', livery: '', cars: 7 } })).toEqual({ ...e5, livery: 'h5' });
  });

  it('is no longer than the real ones were together', () => {
    const long = { type: 'cr400af', livery: '', cars: 16 };
    expect(normalSpec(long).cars).toBe(16);
    expect(normalSpec({ ...long, behind: long })).toMatchObject({ cars: 8, behind: { cars: 8 } });
  });

  it('has a second engine only if two of them pulled one train', () => {
    expect(normalSpec({ type: 'd51', livery: '', cars: 5, double: true })).toMatchObject({ cars: 5, double: true });
    expect(normalSpec({ type: 'ef65', livery: '', cars: 5, double: true })).not.toHaveProperty('double');
    expect(unitsOf(normalSpec({ type: 'd51', livery: '', cars: 5, double: true }))).toHaveLength(7);
  });

  it('is as fast as the slower of the two', () => {
    expect(topSpeedOf({ type: 'e5', behind: { type: 'e6', livery: '', cars: 7 } })).toBe(320);
    expect(topSpeedOf({ type: 'e5', behind: { type: 'e8', livery: '', cars: 7 } })).toBe(300);
    expect(powerOf({ type: 'e5', behind: { type: 'e8', livery: '', cars: 7 } }).top).toBeLessThan(powerOf(e5).top);
  });

  it('goes round every curve that both of them go round', () => {
    for (const { id, liveries, couples } of TRAINS) {
      for (const { type, cars } of couples?.with ?? []) {
        const [one, other] = [normalSpec({ type: id, livery: '', cars: 0 }), { type, livery: '', cars }];
        const both = normalSpec({ ...one, behind: other });
        expect(both.behind, `${id} and ${type} in ${liveries[0].id}`).toBeDefined();
        const alone = Math.max(turningOf(one).easy, turningOf(normalSpec(other)).easy);
        // the joint is a wider gap or a narrower one than those between their cars, so it may be a bit more or less
        expect(turningOf(both).easy, `${id} and ${type}`).toBeLessThanOrEqual(Math.max(alone, 243));
      }
    }
  });
});

describe('coupling a train on the table', () => {
  beforeEach(() => lay(RING, 'e5'));

  it('gives it another one behind, as long as the real one if it is so itself', () => {
    expect(spec()).toMatchObject({ type: 'e5', livery: 'hayabusa', cars: 4 });
    s().couple('e6');
    expect(spec().behind).toEqual({ type: 'e6', livery: 'komachi', cars: 4 });
    sound();
    s().couple(null);
    expect(spec()).toEqual({ type: 'e5', livery: 'hayabusa', cars: 4 });
    s().setCars(10);
    s().couple('e6');
    expect(spec()).toEqual({ type: 'e5', livery: 'hayabusa', cars: 10, behind: { type: 'e6', livery: 'komachi', cars: 7 } });
    sound();
    expect(moving(1).at.length).toBeGreaterThan(2500);
  });

  it('leaves its front where it is', () => {
    const before = front(1);
    s().couple('e6');
    expect(Math.hypot(front(1).x - before.x, front(1).y - before.y)).toBeLessThan(0.5);
    s().couple(null);
    expect(Math.hypot(front(1).x - before.x, front(1).y - before.y)).toBeLessThan(0.5);
  });

  it('lets the one behind be longer or shorter, up to its own length', () => {
    s().couple('e6');
    s().setBehind({ cars: 3 });
    expect(spec().behind!.cars).toBe(3);
    s().setBehind({ cars: 99 });
    expect(spec().behind!.cars).toBe(7);
    s().setBehind({ cars: 0 });
    expect(spec().behind!.cars).toBe(2);
    sound();
  });

  it('is only for those that ran so, in colours that they had then', () => {
    s().couple('n700');
    expect(spec()).not.toHaveProperty('behind');
    s().couple('e8');
    expect(spec().behind).toMatchObject({ type: 'e8' });
    // the ones of Hokkaido never ran with it
    s().setLivery('h5');
    expect(spec()).toEqual({ type: 'e5', livery: 'h5', cars: 4 });
    sound();
    s().couple('e8');
    expect(spec()).not.toHaveProperty('behind');
  });

  it('puts the one behind in front if the other is chosen, and turns both round together', () => {
    s().setTrainType('e6');
    s().couple('e5');
    expect(spec()).toMatchObject({ type: 'e6', behind: { type: 'e5', livery: 'hayabusa' } });
    const [ahead, last] = [front(1), rear(1)];
    s().turnTrain();
    expect(Math.hypot(front(1).x - last.x, front(1).y - last.y)).toBeLessThan(0.5);
    expect(Math.hypot(rear(1).x - ahead.x, rear(1).y - ahead.y)).toBeLessThan(0.5);
    sound();
  });

  it('paints the second one too if it was like the first', () => {
    s().setTrainType('e233');
    s().couple('e233');
    expect(spec()).toMatchObject({ livery: 'chuo', behind: { type: 'e233', livery: 'chuo' } });
    s().setLivery('keiyo');
    expect(spec()).toMatchObject({ livery: 'keiyo', behind: { type: 'e233', livery: 'keiyo' } });
    // in the colours of a line that had no such trains it is by itself again
    s().setLivery('yokohama');
    expect(spec()).not.toHaveProperty('behind');
  });

  it('ends where one gets longer than any that was coupled', () => {
    s().setTrainType('cr400af');
    s().setCars(16);
    expect(spec().cars).toBe(16);
    s().couple('cr400af');
    expect(spec()).toMatchObject({ cars: 8, behind: { type: 'cr400af', cars: 8 } });
    sound();
    s().setCars(16);
    expect(spec()).toMatchObject({ cars: 16 });
    expect(spec()).not.toHaveProperty('behind');
    sound();
  });

  it('gives a second engine to those that had one, which is not one of its cars', () => {
    s().setDouble(true);
    expect(spec()).not.toHaveProperty('double');
    s().setTrainType('d51');
    const { length } = moving(1).at;
    s().setDouble(true);
    expect(spec()).toMatchObject({ type: 'd51', cars: 5, double: true });
    expect(moving(1).at.length).toBeGreaterThan(length + 100);
    sound();
    s().setCars(8);
    expect(spec()).toMatchObject({ cars: 8, double: true });
    s().setDouble(false);
    expect(spec()).not.toHaveProperty('double');
    s().setDouble(true);
    s().setTrainType('ef65');
    expect(spec()).not.toHaveProperty('double');
  });

  it('is for the train in the box as well', () => {
    s().removeTrain();
    expect(s().trains).toEqual([]);
    s().couple('e6');
    expect(s().boxed).toMatchObject({ type: 'e5', behind: { type: 'e6' } });
    s().setBehind({ cars: 6 });
    expect(s().boxed.behind!.cars).toBe(6);
    s().putTrain({ piece: s().layout.pieces[0].id, path: 0, s: 140 });
    expect(chosenTrain(s())!.spec).toMatchObject({ type: 'e5', behind: { type: 'e6', cars: 6 } });
    sound();
  });
});

describe('a train that is too long for its table', () => {
  it('gets as much of the other one as there is room for', () => {
    lay('L317*8', 'e5');
    s().setCars(10);
    s().couple('e6');
    expect(spec()).toMatchObject({ cars: 10, behind: { type: 'e6', cars: 2 } });
    sound();
  });

  it('is told so if there is no room for any of it', () => {
    lay('L280*8', 'e5');
    s().setCars(10);
    expect(spec().cars).toBe(10);
    s().couple('e6');
    expect(spec()).not.toHaveProperty('behind');
    expect(said()).toContain('这一圈太短');
    lay('S280*6', 'e5');
    s().setCars(10);
    s().couple('e6');
    expect(spec()).not.toHaveProperty('behind');
    expect(said()).toMatch(/轨道不够长：重联以后整列至少 1\.\d 米/);
  });

  it('stops before its own last cars where the line crosses itself, and says why', () => {
    // a figure of eight, each of its loops as long as about 1.2 m
    s().loadSample('eight');
    while (s().trains.length > 1) s().removeTrain();
    s().dismissToast(s().toast?.id ?? 0);
    s().setTrainType('e5');
    s().setCars(10);
    s().couple('e6');
    sound();
    drive(s().chosen!, 1);
    until(() => chosenTrain(s())!.throttle === 0, 60, () => expect(isOverItself(s().topo, moving(s().chosen!).at)).toBe(false));
    expect(moving(s().chosen!).v).toBe(0);
    expect(said()).toContain('碰到自己的车尾');
    sound();
  });

  it('runs on and on round a ring that is long enough', () => {
    lay(RING, 'n700s');
    s().setCars(16);
    expect(spec().cars).toBe(16);
    drive(1, 1);
    let way = 0;
    pass(30, () => {
      way += Math.abs(moving(1).v) / 30;
      expect(chosenTrain(s())!.throttle).toBe(1);
    });
    expect(way).toBeGreaterThan(2 * 4232);
    sound();
  });
});

describe('two long trains', () => {
  it('keep out of each other\'s way like any others', () => {
    lay('S280*8 L317*4 S280*8 L317*4', 'e5');
    s().setCars(10);
    s().couple('e6');
    s().addTrain('n700');
    s().setCars(16);
    expect(s().trains).toHaveLength(2);
    expect(s().trains.length).toBeLessThanOrEqual(MOST_TRAINS);
    sound();
    drive(1, 0.6);
    drive(2, 0.9);
    pass(60, () => expect(touching()).toBeNull());
    expect(Math.abs(moving(2).v)).toBeGreaterThan(0);
    sound();
  });

  it('have a length that is right for what they are', () => {
    // in metres, and models have a little more room between their cars
    const like = (spec: Pick<TrainSpec, 'type' | 'cars' | 'behind'>, real: number) => {
      const model = trainLength(normalSpec({ livery: '', ...spec })) * trainType(spec.type).scale / 1000;
      expect(model / real, spec.type).toBeGreaterThan(0.99);
      expect(model / real, spec.type).toBeLessThan(1.04);
    };
    like({ type: 'e5', cars: 10, behind: { type: 'e6', livery: '', cars: 7 } }, 253.7 + 148.65);
    like({ type: 'n700s', cars: 16 }, 404.7);
    like({ type: 'cr400af', cars: 8, behind: { type: 'cr400af', livery: '', cars: 8 } }, 2 * 209);
  });
});
