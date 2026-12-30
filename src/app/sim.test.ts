import { beforeEach, describe, expect, it } from 'vitest';
import { buildTopology } from '../core/layout';
import { pose } from '../core/math';
import { getDef } from '../core/pieces';
import { SAMPLES } from '../core/samples';
import { Track } from '../core/samples/kit';
import { PASSING, clearWay, holdOf, isOverItself, trackUnder } from '../core/traffic';
import { trainFits } from '../core/train';
import { TRAINS, kmhToModelSpeed, trainType } from '../data/trains';
import { powerOf, sim } from './fleet';
import { runSim, stepSim } from './sim';
import { chosenTrain, useStore } from './store';
import { DT, between, drive, front, moving, pass, rear, touching, until, withoutSignals } from './testing';

const s = () => useStore.getState();

beforeEach(() => {
  s().loadSample('town');
  s().dismissToast(s().toast!.id);
});

describe('a train by itself', () => {
  it('runs as fast as it is told to, and stands when it is told to', () => {
    s().removeTrain(2);
    const { top } = powerOf({ type: '103' });
    drive(1, 0.5);
    until(() => moving(1).v === top / 2, 6);
    s().setThrottle(0);
    until(() => moving(1).v === 0, 4);
    expect(stepSim(DT)).toBe(false);
    drive(1, 0.3, -1);
    until(() => moving(1).v === -0.3 * top, 6);
  });

  it('stops at the end of the track', () => {
    s().loadSample('branch');
    s().removeTrain(1);
    drive(2, 1, -1); // back against the buffers it stands before
    until(() => chosenTrain(s())!.throttle === 0);
    expect(moving(2).v).toBe(0);
    expect(s().toast?.text).toMatch('前面没有轨道了');
    expect(s().waiting).toEqual({});
    expect(stepSim(DT)).toBe(false);
  });
});

describe('a curve too tight for a train', () => {
  // the wide curve ends 280 mm to the side of where it began, turned by 45 degrees
  const wide = { x: -900 + 1120 + 280 * Math.sin(Math.PI / 4), y: 280 * (1 - Math.cos(Math.PI / 4)) };
  /** A straight, a wide curve and a small one with buffers some way beyond, and how far from the end of the wide one a train stops that is to go round both. */
  const goes = (small: string, type: string, cars: number, watch?: () => void): number => {
    const track = new Track();
    const run = track.line(pose(-900, 0), `S280*4 L280 ${small} S280*3 END`);
    s().clearTable();
    useStore.setState({ layout: { ...s().layout, pieces: track.pieces }, topo: buildTopology({ pieces: track.pieces }) });
    s().addTrain(type);
    s().setCars(cars);
    s().putTrain({ piece: run.laid[1].piece.id, path: 0, s: 140 });
    const { h } = front(1);
    drive(1, 1, Math.cos(h) > 0 ? 1 : -1);
    until(() => chosenTrain(s())!.throttle === 0, 60, watch);
    const [a, b] = [front(1), rear(1)];
    const first = a.x + a.y > b.x + b.y ? a : b;
    return Math.hypot(first.x - wide.x, first.y - wide.y);
  };

  it('is the end of the line for it, though another goes round', () => {
    expect(goes('L103-60', 'e5', 2)).toBeLessThan(6);
    // the tram stops at the buffers beyond
    expect(goes('L103-60', 'enoden300', 2)).toBeGreaterThan(500);
  });

  it('slows it down if it gets round after all, for as long as any of it is there', () => {
    const { top } = powerOf({ type: 'e5' });
    const seen = { before: 0, there: 0, after: 0 };
    let last = Infinity;
    const far = goes('L140-60', 'e5', 4, () => {
      const { v, creeps } = moving(1);
      const pace = Math.abs(v);
      if (creeps) seen.there = Math.max(seen.there, pace);
      else if (seen.there) seen.after = Math.max(seen.after, pace);
      else seen.before = Math.max(seen.before, pace);
      // it neither jumps nor stops dead at either end of the curve
      if (last < Infinity) expect(Math.abs(pace - last)).toBeLessThan(top / 20);
      last = pace;
    });
    expect(far).toBeGreaterThan(500);
    expect(seen.before).toBeGreaterThan(seen.there * 2);
    expect(seen.there).toBeLessThan(kmhToModelSpeed(32, trainType('e5').scale));
    expect(seen.there).toBeGreaterThan(kmhToModelSpeed(20, trainType('e5').scale));
    expect(seen.after).toBeGreaterThan(seen.there * 2);
    // one that has room enough there does not slow down at all
    goes('L140-60', '103', 2, () => expect(moving(1).creeps).toBe(false));
  });

  it('is no place to put it down either', () => {
    const track = new Track();
    track.line(pose(0, 0), 'L103-60*6');
    s().clearTable();
    useStore.setState({ layout: { ...s().layout, pieces: track.pieces }, topo: buildTopology({ pieces: track.pieces }) });
    s().addTrain('e5');
    expect(s().trains).toEqual([]);
    expect(s().toast?.text).toContain('弯');
    s().addTrain('enoden300');
    expect(s().trains).toHaveLength(1);
  });
});

describe('a train that comes up to another', () => {
  beforeEach(withoutSignals);

  /** Train 1 on the main line, and train 2 on the same line a good way ahead of it. */
  const line = (): void => {
    const main = s().layout.pieces.find((p) => p.def === 'S280' && Math.abs(p.pose.y + 280) < 1 && Math.abs(p.pose.x) < 150)!;
    s().chooseTrain(2);
    s().putTrain({ piece: main.id, path: 0, s: 140 });
    expect(Math.abs(front(2).y + 280)).toBeLessThan(1);
  };

  it('stops behind it without touching it, waits, and follows it when it moves off', () => {
    line();
    drive(1, 1);
    until(() => moving(1).v === 0 && s().waiting[1] === 2);
    const gap = Math.hypot(front(1).x - rear(2).x, front(1).y - rear(2).y);
    expect(gap).toBeGreaterThan(PASSING);
    expect(gap).toBeLessThan(PASSING + 8);
    expect(touching()).toBeNull();
    // it is ready to go on, but there is nothing to draw while it waits
    expect(s().trains[0].throttle).toBe(1);
    expect(stepSim(DT)).toBe(false);

    drive(2, 0.4);
    pass(1);
    until(() => moving(1).v > 20, 6);
    // it cannot go any faster than the one ahead, and keeps its distance
    pass(20, () => expect(between(1, 2)).toBe(PASSING));
    expect(moving(1).v).toBeGreaterThan(moving(2).v * 0.9);
    expect(moving(1).v).toBeLessThan(moving(2).v * 1.1);
    expect(s().waiting).toEqual({ 1: 2 });

    // with the line to itself again, it does as it was told
    s().removeTrain(2);
    pass(4);
    expect(s().waiting).toEqual({});
    expect(moving(1).v).toBeGreaterThan(150);
  });

  it('never goes back and forth between waiting and not waiting', () => {
    line();
    drive(2, 0.3);
    drive(1, 0.9);
    let [changes, last] = [0, s().waiting];
    pass(60, () => {
      if (s().waiting !== last) changes++;
      last = s().waiting;
    });
    expect(changes).toBeLessThanOrEqual(4);
  });

  it('stops face to face with it if that comes the other way, and says so once both stand', () => {
    line();
    drive(2, 0.8, -1);
    drive(1, 0.8);
    pass(1);
    until(() => !moving(1).v && !moving(2).v);
    pass(0.2);
    expect(s().waiting).toEqual({ 1: 2, 2: 1 });
    expect(s().toast?.text).toMatch('1 号车和 2 号车互相挡住了');
    expect(touching()).toBeNull();
    const gap = Math.hypot(front(1).x - rear(2).x, front(1).y - rear(2).y);
    expect(gap).toBeGreaterThan(PASSING);
    expect(gap).toBeLessThan(PASSING + 40);
    // one of them has to go back
    s().chooseTrain(1);
    s().setDirection(-1);
    until(() => moving(1).v < -20 && moving(2).v < -20, 10);
  });
});

const asItIs = (): void => undefined;

describe.each([['by themselves', withoutSignals], ['with signals', asItIs]])('two trains that need the same track, %s', (_, prepare) => {
  it('go over a crossing in turns, for as long as you like', () => {
    s().loadSample('eight');
    prepare();
    drive(1, 0.8);
    drive(2, 0.65);
    const crossing = s().layout.pieces.find((p) => p.def === 'X37-90')!.id;
    const times = { 1: 0, 2: 0 };
    const on = { 1: false, 2: false };
    let held = 0;
    pass(200, () => {
      for (const id of [1, 2] as const) {
        const now = moving(id).at.route.some((seg) => seg.piece === crossing);
        if (now && !on[id]) times[id]++;
        on[id] = now;
      }
      if (Object.keys(s().waiting).length) held++;
      expect(between(1, 2)).toBe(PASSING);
    });
    expect(times[1]).toBeGreaterThan(8);
    expect(times[2]).toBeGreaterThan(8);
    expect(held).toBeGreaterThan(0);
  });

  it('pass each other in a loop', () => {
    prepare();
    // the one in the station lets the other by, and leaves after it
    drive(1, 0.7);
    const apart = () => Math.hypot(front(1).x - front(2).x, front(1).y - front(2).y);
    until(() => apart() < 60);
    expect(s().waiting).toEqual({});
    drive(2, 0.5);
    until(() => s().waiting[2] === 1, 20);
    expect(touching()).toBeNull();
    until(() => !s().waiting[2] && Math.abs(front(2).y + 280) < 1, 60, () => expect(touching()).toBeNull());
    // the points had to be pushed over for it
    expect(s().switches[s().layout.pieces.find((p) => p.def === 'PR541-15')!.id]).toBe(1);
    pass(60, () => expect(between(1, 2)).toBe(PASSING));
  });

});

describe('two trains on a table with room for both', () => {
  it('run on the two tracks of a double line without taking any notice of each other', () => {
    s().loadSample('city');
    drive(1, 1);
    drive(2, 1);
    pass(60, () => expect(s().waiting).toEqual({}));
    for (const { id, spec } of s().trains) expect(moving(id).v).toBe(powerOf(spec).top);
  });

  it('can both run at full speed on one great ring', () => {
    s().loadSample('shinkansen');
    drive(1, 1);
    pass(6);
    drive(2, 1);
    pass(60);
    for (const { id, spec } of s().trains) expect(moving(id).v).toBeGreaterThan(powerOf(spec).top * 0.85);
  });
});

describe('whether there are many pictures a second or few', () => {
  /** How far each train of a table has come after half a minute, starting and slowing down, with so many pictures a second. */
  const goes = (sample: string, pictures: number): number[] => {
    s().loadSample(sample);
    const gone = s().trains.map(() => 0);
    s().trains.forEach(({ id }, i) => drive(id, [0.8, 0.5, 0.6][i]));
    for (let i = 0; i < 30 * pictures; i++) {
      if (i === 20 * pictures) for (const { id } of s().trains) drive(id, 0.2);
      const before = s().trains.map(({ id }) => front(id));
      runSim(1 / pictures);
      s().trains.forEach(({ id }, n) => (gone[n] += Math.hypot(front(id).x - before[n].x, front(id).y - before[n].y)));
      expect(touching()).toBeNull();
    }
    return gone;
  };

  it('makes no difference to how fast the trains are', () => {
    const usual = goes('eight', 60);
    expect(Math.min(...usual)).toBeGreaterThan(1500);
    for (const pictures of [144, 30, 15, 8, 4]) {
      const [gone, off] = [goes('eight', pictures), pictures < 10 ? 0.015 : 0.005];
      usual.forEach((way, i) => expect(Math.abs(gone[i] / way - 1), `train ${i + 1} at ${pictures} pictures a second`).toBeLessThan(off));
    }
  });
});

describe('the trains of a sample', () => {
  // in the hills they have to wait for each other where the line has two tracks, and somebody has to see to that
  it.each(SAMPLES.map(({ id }) => id).filter((id) => id !== 'branch'))('can all be set going at once on the table "%s" without ever getting stuck', (id) => {
    s().loadSample(id);
    const gone = new Map(s().trains.map((t) => [t.id, 0]));
    s().trains.forEach((t, i) => {
      s().chooseTrain(t.id);
      s().setThrottle([0.6, 0.8, 0.5, 0.7, 0.4][i]);
    });
    const count = () => {
      for (const [n, { v }] of sim) gone.set(n, gone.get(n)! + Math.abs(v) * DT);
    };
    pass(120, count);
    const half = new Map(gone);
    pass(60, count);
    for (const [n, way] of gone) expect(way - half.get(n)!, `the last minute of ${n}`).toBeGreaterThan(1500);
  });
});

describe('whatever is done to them', () => {
  const seeded = (seed: number) => () => {
    seed = (seed + 0x6d2b79f5) >>> 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };

  /** The types that can be coupled to one, or something that cannot. */
  const partners = (id: string): string[] => trainType(id).couples?.with.map(({ type }) => type) ?? [id];

  /** Drive them about for three minutes, and say how often one of them moved, and how often one had to wait for another. */
  function play(id: string, seed: number): { moved: number; held: number } {
    s().loadSample(id);
    const random = seeded(seed);
    const pick = <T>(list: readonly T[]): T => list[Math.floor(random() * list.length)];
    const points = s().layout.pieces.filter((p) => getDef(p.def).states).map((p) => p.id);
    let [wait, jolts, moved, held] = [0, 0, 0, 0];
    const deeds: [number, () => void][] = [
      [8, () => s().setThrottle(random() < 0.2 ? 0 : random())],
      [2, () => s().setDirection(random() < 0.5 ? 1 : -1)],
      [points.length ? 5 : 0, () => s().toggleSwitch(pick(points))],
      [1, () => s().setCars(chosenTrain(s())!.spec.cars + (random() < 0.5 ? 1 : -1))],
      [0.6, () => s().addTrain(pick(TRAINS).id)],
      [0.5, () => s().trains.length > 2 && s().removeTrain()],
      [0.5, () => s().setTrainType(pick(TRAINS).id)],
      [0.8, () => s().couple(random() < 0.3 ? null : pick(partners(chosenTrain(s())!.spec.type)))],
      [0.3, () => s().setDouble(random() < 0.7)],
      [0.5, () => s().turnTrain()],
    ];
    const total = deeds.reduce((sum, [weight]) => sum + weight, 0);

    for (let step = 0; step < 180 / DT; step++) {
      if ((wait -= DT) <= 0) {
        wait = 0.3 + random() * 1.5;
        s().chooseTrain(pick(s().trains).id);
        let ticket = random() * total;
        deeds.find(([weight]) => (ticket -= weight) < 0)![1]();
      }
      const before = new Map([...sim].map(([n, { v }]) => [n, v]));
      stepSim(DT);
      const { trains, topo, waiting } = s();
      for (const { id: n, spec } of trains) {
        const { v, at } = moving(n);
        if (v) moved++;
        if (waiting[n]) held++;
        // the brakes are always in time for another train, and are never thrown on
        const { brake } = powerOf(spec);
        if (waiting[n] && Math.abs(before.get(n)!) - Math.abs(v) > 2 * brake * DT * 1.05 + 3) jolts++;
        const others = trains.filter((t) => t.id !== n).map((t) => holdOf(topo, {}, t.id, moving(t.id).at, 0));
        const { by } = clearWay(trackUnder(topo, at), others);
        expect(by, `${n} too near to ${by} after ${(step * DT).toFixed(1)} s`).toBeNull();
      }
      if (step % 6 === 0) {
        expect(touching(), `after ${(step * DT).toFixed(1)} s`).toBeNull();
        for (const { id: n } of trains) {
          expect(trainFits(topo, moving(n).at)).toBe(true);
          expect(isOverItself(topo, moving(n).at), `${n} runs into itself after ${(step * DT).toFixed(1)} s`).toBe(false);
        }
      }
    }
    expect(jolts).toBe(0);
    return { moved, held };
  }

  it.each(SAMPLES.map((sample, i) => [sample.id, i] as const))('no two trains ever touch on the table "%s"', (id, i) => {
    let [moved, held] = [0, 0];
    // where nobody happened to get in anybody's way there was nothing to be seen: then once more, another way
    for (let round = 0; round < 4 && held <= 20; round++) {
      const seen = play(id, i + 1 + 100 * round);
      moved += seen.moved;
      held += seen.held;
    }
    expect(moved).toBeGreaterThan(2000);
    expect(held).toBeGreaterThan(20);
  });
});
