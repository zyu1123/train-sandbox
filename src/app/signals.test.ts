import { describe, expect, it } from 'vitest';
import { pose } from '../core/math';
import { type SampleTrain, Stage, Track, placeOn } from '../core/samples/kit';
import { parseSave, serializeSave } from '../core/save';
import { type Block, STAND_OFF, blockOf, signalsAt } from '../core/signals';
import { PASSING, clearWay, trackUnder } from '../core/traffic';
import { kmhToModelSpeed } from '../data/trains';
import { powerOf, sim } from './fleet';
import { stepSim } from './sim';
import { useStore } from './store';
import { saveOf, tableFrom } from './store/saved';
import { DT, between, drive, front, lay, moving, pass, touching, until } from './testing';

const s = () => useStore.getState();

const fast = (cars: number, at: SampleTrain['at']): SampleTrain => ({ type: '103', livery: 'yamanote', cars, at });
const slow = (cars: number, at: SampleTrain['at']): SampleTrain => ({ type: '115', livery: 'shonan', cars, at });

/** A ring of 3.4 m with signals at the beginnings of these pieces of it, all for the same way round, and trains that stand well apart. Returns the ids of the signals. */
function ring(at: number[], trains = 2): string[] {
  const track = new Track();
  const run = track.line(pose(-420, -280), 'S280*3 L280*4 S280*3 L280*4');
  const stage = new Stage(track.pieces, 1);
  for (const n of at) stage.signal(run, n, 0);
  lay(stage, [fast(3, placeOn(run, 1, 260)), slow(3, placeOn(run, 8, 260)), fast(3, placeOn(run, 4, 200))].slice(0, trains));
  return stage.items.map(({ id }) => id);
}

/** A single line in a ring with one station on it, where there are two tracks, and signals for both ways. */
function station() {
  const track = new Track();
  const west = track.split('L', pose(-560, -280));
  const main = track.line(west.on, 'S280*3');
  const east = track.merge('R', main.end);
  const back = track.line(east.on, 'L280*4 S280*4 L280*4');
  const loop = track.line(west.off, 'R541 S280*2 R541');
  const stage = new Stage(track.pieces, 1);
  const signal = (...args: Parameters<Stage['signal']>): string => {
    stage.signal(...args);
    return stage.items.at(-1)!.id;
  };
  const signals = {
    fromWest: signal(back, 11, 100, { home: true }),
    mainEast: signal(main, 2, 105),
    loopEast: signal(loop, 2, 245),
    fromEast: signal(back, 0, 60, { back: true, home: true }),
    mainWest: signal(main, 0, 175, { back: true }),
    loopWest: signal(loop, 1, 35, { back: true }),
  };
  return { stage, main, loop, back, signals, points: { west: west.piece.id, east: east.piece.id } };
}

/** How many trains there are in a block. */
const inside = ({ inside: track }: Block): number => s().trains.filter(({ id }) => clearWay(track, [{ id, track: trackUnder(s().topo, moving(id).at) }]).by !== null).length;

/** Let time pass, and see how far each of the trains gets in it. */
function ways(seconds: number, watch: () => void = () => undefined): number[] {
  const gone = new Map(s().trains.map(({ id }) => [id, 0]));
  pass(seconds, () => {
    for (const [id, { v }] of sim) gone.set(id, gone.get(id)! + Math.abs(v) * DT);
    watch();
  });
  return [...gone.values()];
}

describe('trains one behind the other on a ring', () => {
  it('each have a block to themselves, and are held up by nothing if there are enough of those', () => {
    ring([0, 2, 5, 7, 9, 12], 3);
    drive(1, 1);
    drive(2, 0.8);
    drive(3, 0.9);
    const way = ways(90, () => {
      for (const id of signalsAt(s().topo)) expect(inside(blockOf(s().topo, s().switches, id)), id).toBeLessThanOrEqual(1);
    });
    for (const far of way) expect(far).toBeGreaterThan(9000);
    expect(s().toast).toBeNull();
  });

  it('get past a red signal one at a time and slowly if there are too few, and somebody is told so once', () => {
    ring([0, 7]);
    drive(1, 1);
    drive(2, 0.8);
    until(() => [...sim.values()].some(({ permit }) => permit), 40);
    expect(s().toast).toMatchObject({ text: expect.stringContaining('信号机太少'), fine: true });
    s().dismissToast(s().toast!.id);
    let leaves = 0;
    let had = true;
    const way = ways(100, () => {
      expect(between(1, 2)).toBe(PASSING);
      const has = [...sim.values()].filter(({ permit }) => permit);
      expect(has.length).toBeLessThan(2);
      if (has.length && !had) leaves++;
      had = has.length > 0;
      for (const { v } of has) expect(v).toBeLessThan(kmhToModelSpeed(45, 150) + 25);
    });
    for (const far of way) expect(far).toBeGreaterThan(6000);
    expect(s().toast).toBeNull();
    expect(leaves).toBeLessThan(12);
  });

  it('go on even if there is one signal only', () => {
    ring([0]);
    drive(1, 1);
    drive(2, 0.8);
    pass(60);
    for (const far of ways(60, () => expect(between(1, 2)).toBe(PASSING))) expect(far).toBeGreaterThan(2000);
  });
});

describe('two trains that come towards each other on a single line', () => {
  it.each([[1, 2], [2, 1]])('pass each other in the station again and again, whatever their numbers are (%i and %i)', (first) => {
    const { stage, main, back } = station();
    const trains = [fast(3, placeOn(main, 1, 200)), slow(3, placeOn(back, 6, 100, true))];
    lay(stage, first === 1 ? trains : trains.reverse());
    drive(1, 0.9);
    drive(2, 0.9);
    let [throws, lie] = [0, s().switches];
    const way = ways(150, () => {
      if (s().switches !== lie) throws++;
      lie = s().switches;
      expect(between(1, 2)).toBe(PASSING);
    });
    for (const far of way) expect(far).toBeGreaterThan(9000);
    // the signals before the station have found a free track for whoever came second
    expect(throws).toBeGreaterThan(5);
    expect(s().toast).toBeNull();
    expect(touching()).toBeNull();
  });

  it('wait in the station of the sample "branch" until the line is free, and both get to where they go', () => {
    s().loadSample('branch');
    s().dismissToast(s().toast!.id);
    drive(1, 1);
    drive(2, 1);
    pass(5);
    // the steam engine has not moved: the other one is on its way down
    expect(moving(1).v).toBe(0);
    expect(s().waiting).toEqual({ 1: 2 });
    until(() => moving(1).v > 0, 60);
    expect(s().waiting[1]).toBeUndefined();
    until(() => s().trains.every(({ throttle }) => !throttle), 90, () => expect(between(1, 2)).toBe(PASSING));
    // the one at the lower end of the line, and the other at the upper
    expect(front(2)).toMatchObject({ x: expect.closeTo(-1137, -1), y: expect.closeTo(-555, 0) });
    expect(front(1).y).toBeGreaterThan(500);
  });
});

describe('the points before a train', () => {
  it('are thrown for it as soon as it may go, and not before', () => {
    const { stage, loop, signals, points } = station();
    lay(stage, [fast(3, placeOn(loop, 2, 200))]);
    // at the other end of the station they lie for the main track
    expect(blockOf(s().topo, s().switches, signals.loopEast).throws).toEqual([{ piece: points.east, state: 1 }]);
    stepSim(DT);
    expect(s().aspects[signals.loopEast]).toBe('stop');
    s().toggleSignal(signals.loopEast);
    drive(1, 0.5);
    pass(5);
    expect(moving(1).v).toBe(0);
    expect(s().switches[points.east] ?? 0).toBe(0);
    s().toggleSignal(signals.loopEast);
    pass(0.2);
    expect(moving(1).v).toBeGreaterThan(0);
    expect(s().switches[points.east]).toBe(1);
  });

  it('lead it to a free track of a station, on which there is room for all of it', () => {
    const { stage, main, back, signals, points } = station();
    // one stands on the main track, and the points lie for that
    lay(stage, [fast(3, placeOn(back, 9, 200)), slow(3, placeOn(main, 2, 80))]);
    drive(1, 0.6);
    until(() => (s().switches[points.west] ?? 0) === 1, 20);
    expect(moving(1).v).toBeGreaterThan(0);
    until(() => moving(1).at.route.some(({ piece }) => piece === points.west), 20);
    expect(touching()).toBeNull();
    // it goes on past the other one, for nothing comes towards it
    until(() => s().switches[points.east] === 1, 20);
    expect(s().waiting).toEqual({});
    expect(s().aspects[signals.fromWest]).toBe('stop');
  });

  it('are thrown for one that waits in a siding when it is its turn, though another runs past all the time', () => {
    s().loadSample('yard');
    s().removeTrain(3);
    drive(2, 1);
    pass(20);
    drive(1, 0.8);
    until(() => moving(1).v > 60, 60);
    pass(60, () => expect(between(1, 2)).toBe(PASSING));
    expect(front(1).y).not.toBeCloseTo(-169, 0);
  });
});

describe('a signal that somebody keeps at red', () => {
  /** How far the front of a train is from a spot of the table. */
  const from = (id: number, signal: string): number => {
    const { pose: at } = s().layout.scenery.find((item) => item.id === signal)!;
    return Math.hypot(front(id).x - at.x, front(id).y - at.y);
  };

  it('stops the train before it, which goes on when it is let go', () => {
    const [, , , last] = ring([0, 4, 7, 11], 1);
    s().toggleSignal(last);
    expect(s().held).toEqual([last]);
    drive(1, 1);
    until(() => s().waiting[1] !== undefined, 20);
    // it is nobody that it waits for
    expect(s().waiting).toEqual({ 1: 0 });
    until(() => moving(1).v === 0, 20);
    // 18 mm beside the track, and so far before
    expect(Math.sqrt(from(1, last) ** 2 - 18.1 ** 2)).toBeGreaterThan(STAND_OFF);
    expect(Math.sqrt(from(1, last) ** 2 - 18.1 ** 2)).toBeLessThan(STAND_OFF + 8);
    expect(stepSim(DT)).toBe(false);
    expect(s().aspects[last]).toBe('stop');
    expect(s().toast).toBeNull();

    s().toggleSignal(last);
    expect(s().held).toEqual([]);
    pass(3);
    expect(moving(1).v).toBeGreaterThan(20);
    expect(s().waiting).toEqual({});
  });

  it('is too late for a train that is almost there, and stops it the next time round', () => {
    const [first, second] = ring([0, 4, 7, 11], 1);
    drive(1, 1);
    until(() => from(1, second) < 60, 20);
    const v = moving(1).v;
    s().toggleSignal(second);
    expect(s().toast?.text).toContain('来不及停');
    pass(1);
    expect(moving(1).v).toBeGreaterThanOrEqual(v);
    until(() => moving(1).v === 0, 60);
    expect(from(1, second)).toBeLessThan(STAND_OFF + 24);
    expect(s().held).toEqual([second]);
    expect(first).not.toBe(second);
  });

  it('takes no notice of a train that comes the other way', () => {
    const [, , , last] = ring([0, 4, 7, 11], 1);
    s().toggleSignal(last);
    drive(1, 0.8, -1);
    pass(40, () => expect(s().waiting).toEqual({}));
    expect(moving(1).v).toBe(-0.8 * powerOf({ type: '103' }).top);
  });
});

describe('the lamps', () => {
  it('are red behind a train and turn yellow and green again one after the other as it gets away', () => {
    const [first, second, third, last] = ring([0, 4, 7, 11], 1);
    stepSim(DT);
    // it stands behind the first of them
    expect(s().aspects).toEqual({ [first]: 'stop', [second]: 'clear', [third]: 'clear', [last]: 'caution' });
    const seen: string[] = [];
    drive(1, 0.7);
    until(() => {
      if (seen.at(-1) !== s().aspects[first]) seen.push(s().aspects[first]);
      return s().aspects[third] === 'stop' && s().aspects[first] === 'clear';
    }, 30);
    expect(seen).toEqual(['stop', 'caution', 'clear']);
  });

  it('stay as they are while nothing changes, so that nothing has to be drawn', () => {
    ring([0, 4, 7, 11], 1);
    stepSim(DT);
    const { aspects } = s();
    expect(Object.keys(aspects)).toHaveLength(4);
    pass(1);
    expect(s().aspects).toBe(aspects);
  });
});

describe('the signals of a table', () => {
  const held = () => s().held;

  it('are let go when another table is put up, and kept at red again when that is undone', () => {
    s().loadSample('town');
    const [one, other] = signalsAt(s().topo);
    s().toggleSignal(one);
    s().toggleSignal(other);
    s().loadSample('eight');
    expect(held()).toEqual([]);
    s().undo();
    expect(held()).toEqual([one, other]);
    s().clearTable();
    expect(held()).toEqual([]);
    stepSim(DT);
    expect(s().aspects).toEqual({});
    s().undo();
    expect(held()).toEqual([one, other]);
  });

  it('go on being kept at red when something else is changed, and not once they are taken away', () => {
    s().loadSample('town');
    s().setMode('build');
    const [one, other] = signalsAt(s().topo);
    s().toggleSignal(one);
    s().toggleSignal(other);
    for (const id of [s().layout.scenery.find(({ kind }) => kind === 'tree')!.id, one]) {
      s().clickScenery(id);
      s().deleteSelected();
    }
    expect(held()).toEqual([other]);
    expect(signalsAt(s().topo)).not.toContain(one);
  });

  it('are thrown by a click when the trains run, and picked out by one when something is built', () => {
    s().loadSample('town');
    s().setMode('run');
    const [one] = signalsAt(s().topo);
    s().clickScenery(one);
    expect(held()).toEqual([one]);
    expect(s().selected).toBeNull();
    s().clickScenery(one);
    expect(held()).toEqual([]);
    s().setMode('build');
    s().clickScenery(one);
    expect(s().selected).toBe(one);
    expect(held()).toEqual([]);
  });

  it('fall with the viaduct that they hang on, and are of no use on the ground without their track', () => {
    s().loadSample('flyover');
    for (const { id } of s().trains) s().removeTrain(id);
    s().setMode('build');
    const raised = s().topo.signals.find(({ pose: at }) => at.z > 40)!;
    const under = (id: string) => [...blockOf(s().topo, s().switches, id).track][0].piece.id;
    s().clickPiece(under(raised.id), 0, 0);
    s().deleteSelected();
    expect(s().layout.scenery.some(({ id }) => id === raised.id)).toBe(false);
    s().undo();
    expect(s().layout.scenery.some(({ id }) => id === raised.id)).toBe(true);

    s().loadSample('town');
    for (const { id } of s().trains) s().removeTrain(id);
    s().setMode('build');
    const [low] = signalsAt(s().topo);
    s().clickPiece(under(low), 0, 0);
    s().deleteSelected();
    expect(s().layout.scenery.some(({ id }) => id === low)).toBe(true);
    expect(signalsAt(s().topo)).not.toContain(low);
    s().toggleSignal(low);
    expect(held()).toEqual([]);
    expect(s().toast?.text).toContain('没有轨道');
  });

  it('are written down with the table, and still at red when that is put up again', () => {
    s().loadSample('town');
    const [, one] = signalsAt(s().topo);
    s().toggleSignal(one);
    const data = parseSave(serializeSave(saveOf(s())))!;
    expect(data.held).toEqual([one]);
    expect(tableFrom(data).held).toEqual([one]);
  });
});
