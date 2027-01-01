import { beforeEach, describe, expect, it } from 'vitest';
import { EAST, Track, placeOn } from '../core/samples/kit';
import type { Run, SampleTrain } from '../core/samples/kit';
import { pose } from '../core/math';
import { getDef } from '../core/pieces';
import { carPoses, trainFits } from '../core/train';
import { modelSpeedToKmh, trainType, unlit } from '../data/trains';
import { parseSave, serializeSave } from '../core/save';
import { isLoose, normalSpec, rowOf, topSpeedOf, trainLength, unitsOf } from './fleet';
import { canShunt, cutName, isStill, jointName, jointsHere, partnerOf, sidesOf } from './shunting';
import { useStore } from './store';
import { saveOf, tableFrom } from './store/saved';
import { withLayout } from './store/table';
import { drive, front, lay, moving, pass, rear, seeded, touching, until } from './testing';

const s = () => useStore.getState();
const train = (id: number) => s().trains.find((one) => one.id === id)!;
const said = () => s().toast?.text ?? '';
const [A, B] = [101, 102];

/** Trains on a line between two buffer stops, each with its front so far along the n-th piece of it. */
function onLine(plan: string, ...trains: [type: string, cars: number, n: number, along: number, back?: boolean][]): Run {
  const track = new Track();
  const run = track.line(pose(0, 0, EAST), plan);
  lay(
    { layout: { pieces: track.pieces, scenery: [], board: { west: -2400, east: 2400, south: -1200, north: 1200 } } } as unknown as Parameters<typeof lay>[0],
    trains.map(([type, cars, n, along, back]): SampleTrain => ({ type, livery: '', cars, at: placeOn(run, n, along, back) })),
  );
  return run;
}

/** Every vehicle on the table and where it is, whatever it is coupled to and whichever way it faces. */
const vehicles = () =>
  s()
    .trains.flatMap(({ id, spec }) => {
      const units = unitsOf(spec);
      return carPoses(s().topo, moving(id).at, units, trainType(spec.type).gap).map(({ body }, i) => ({ model: unlit(units[i].model), x: body.x, y: body.y }));
    })
    .sort((a, b) => a.x - b.x || a.y - b.y);

/** Nothing on the table has moved by itself, and everything is somewhere where it can be. */
function expectUnmoved(before: ReturnType<typeof vehicles>, by = 0.01): void {
  const now = vehicles();
  expect(now.map(({ model }) => model)).toEqual(before.map(({ model }) => model));
  now.forEach(({ x, y }, i) => expect(Math.hypot(x - before[i].x, y - before[i].y), before[i].model).toBeLessThanOrEqual(by));
  for (const { id, spec } of s().trains) {
    expect(moving(id).at.length).toBeCloseTo(trainLength(spec), 6);
    expect(trainFits(s().topo, moving(id).at)).toBe(true);
  }
}

beforeEach(() => s().shunt(false));

describe('a train that is taken apart', () => {
  it('stays where it is, and what has no engine gets a letter', () => {
    onLine('END S280*12 END', ['ef210', 9, 10, 100]);
    const before = vehicles();
    s().uncouple(1, 4);
    expectUnmoved(before);
    expect(s().trains.map(({ id, spec }) => [id, rowOf(spec).length])).toEqual([[1, 4], [A, 5]]);
    expect(s().chosen).toBe(1);
    expect(said()).toBe('摘开了：5 节留在这里，是 A 组车厢');
    // and the wagons can be taken apart once more
    s().uncouple(A, 2);
    expectUnmoved(before);
    expect(s().trains.map(({ id, spec }) => [id, rowOf(spec).length])).toEqual([[1, 4], [A, 2], [B, 3]]);
    expect(s().chosen).toBe(1);
  });

  it('is only so while it stands, and only between its vehicles', () => {
    onLine('END S280*12 END', ['ef210', 9, 8, 100]);
    s().uncouple(1, 0);
    s().uncouple(1, 9);
    s().uncouple(7, 1);
    expect(s().trains).toHaveLength(1);
    drive(1, 0.3);
    pass(0.5);
    s().uncouple(1, 4);
    expect(s().trains).toHaveLength(1);
    expect(said()).toBe('停稳了才能摘开');
  });

  it('is two trains if there is an engine in either part', () => {
    onLine('END S280*12 END', ['d51', 5, 10, 100]);
    s().setDouble(true);
    const before = vehicles();
    s().uncouple(1, 1);
    expectUnmoved(before);
    expect(s().trains.map(({ id }) => id)).toEqual([1, 2]);
    expect(train(1).spec).toMatchObject({ type: 'd51', cars: 2 });
    expect(train(2).spec).toMatchObject({ type: 'd51', cars: 5 });
    expect(said()).toBe('摘开了：分出来的是 2 号车');
  });

  it('cannot be a multiple unit', () => {
    onLine('END S280*12 END', ['e235', 6, 10, 100]);
    s().shunt(true);
    expect(s().shunting).toBe(false);
    expect(said()).toContain('拆不开');
    s().uncouple(1, 3);
    expect(s().trains).toHaveLength(1);
  });
});

describe('an engine in a yard', () => {
  it('goes off without its wagons, comes back, and is coupled to them as before', () => {
    onLine('END S280*12 END', ['ef210', 9, 8, 100]);
    const [before, spec] = [vehicles(), train(1).spec];
    s().uncouple(1, 1);
    s().shunt(true);
    drive(1, 0.5);
    until(() => front(1).x > 2900);
    drive(1, 0);
    until(() => !moving(1).v);
    drive(1, 0.8, -1);
    let last = 0;
    until(() => s().trains.length === 1, 60, () => {
      if (s().trains.length === 2) last = Math.abs(moving(1).v);
      expect(touching()).toBeNull();
    });
    expect(modelSpeedToKmh(last, 150)).toBeGreaterThan(4);
    expect(modelSpeedToKmh(last, 150)).toBeLessThan(14);
    expect(train(1)).toMatchObject({ throttle: 0, direction: -1, spec });
    expect(train(1).spec).toEqual(spec);
    expect(said()).toBe('挂上了，现在一共 9 节');
    expectUnmoved(before);
  });

  it('stops before the wagons if nobody is shunting', () => {
    onLine('END S280*12 END', ['ef210', 9, 8, 100]);
    s().uncouple(1, 1);
    drive(1, 0.5);
    until(() => front(1).x > 2900);
    drive(1, 0.5, -1);
    until(() => !moving(1).v && train(1).direction < 0 && !!s().waiting[1]);
    expect(s().trains).toHaveLength(2);
    expect(s().waiting[1]).toBe(A);
    expect(rear(1).x - front(A).x).toBeGreaterThan(25);
    // and goes on as soon as it is to be coupled to them
    s().shunt(true);
    until(() => s().trains.length === 1, 20);
  });

  it('pushes what it has come up to from behind', () => {
    onLine('S280*4 L317*4 S280*4 L317*4', ['ef210', 5, 2, 200]);
    const wagons = rowOf(train(1).spec).slice(1);
    s().uncouple(1, 1);
    s().shunt(true);
    drive(1, 1);
    until(() => s().trains.length === 1, 60);
    expect(rowOf(train(1).spec)).toEqual([...wagons, 'ef210:momotaro/engine']);
    expect(train(1)).toMatchObject({ direction: 1, throttle: 0 });
    const at = front(1);
    drive(1, 0.4);
    pass(2);
    expect(Math.hypot(front(1).x - at.x, front(1).y - at.y)).toBeGreaterThan(20);
  });

  it('is coupled to one that looks the other way', () => {
    onLine('END S280*12 END', ['ef210', 3, 3, 100], ['dd51', 4, 7, 100, true]);
    s().shunt(true);
    drive(1, 0.6);
    until(() => s().trains.length === 1, 60);
    const row = rowOf(train(1).spec);
    expect(row.map((name) => name.split('/')[1].replace(/-\d+$/, ''))).toHaveLength(7);
    expect([row[3].startsWith('<dd51'), row[4]]).toEqual([true, 'ef210:momotaro/engine']);
    expect(train(1).direction).toBe(1);
    // the first of them can be parted from it again, and looks where it is to go
    s().uncouple(1, 4);
    expect(s().trains.map(({ id }) => id)).toEqual([1, 2]);
    expect(rowOf(train(2).spec)[0]).toMatch(/^dd51:/);
    expect(front(2).x).toBeLessThan(rear(2).x);
  });

  it.each(['c62', 'j3a'])('is coupled nose to nose to one like it, though the couplers of %s sit so deep that the two reach into each other', (type) => {
    onLine('END S280*12 END', [type, 1, 3, 100], [type, 1, 7, 100, true]);
    for (const id of [1, 2]) s().uncouple(id, 1);
    s().trains.filter(({ id }) => isLoose(id)).forEach(({ id }) => s().removeTrain(id));
    s().chooseTrain(1);
    s().shunt(true);
    drive(1, 0.6);
    until(() => s().trains.length === 1, 60);
    expect(rowOf(train(1).spec)).toHaveLength(2);
    // they are found again as they stand, by the next click and in what has been put away
    s().uncouple(1, 1);
    expect(front(1).x).toBeGreaterThan(front(2).x);
    expect(jointsHere(s())).toMatchObject([{ id: 1, end: 1, partner: { id: 2, end: 1 } }]);
    const places = [moving(1).at, moving(2).at];
    useStore.setState(tableFrom(parseSave(serializeSave(saveOf(s())))!));
    expect([moving(1).at, moving(2).at]).toEqual(places);
    s().coupleUp(1, 1, 2, 1);
    expect(s().trains).toHaveLength(1);
  });

  it('finds what there is to be coupled to on its way, and nothing beside that', () => {
    onLine('END S280*12 END', ['ef210', 3, 3, 100], ['ss8', 3, 8, 100]);
    const { rest, at, ...partner } = partnerOf(train(1), 1, s())!;
    expect(partner).toEqual({ id: 2, end: -1 });
    expect(at).toBeCloseTo(rear(2).x - front(1).x, 1);
    expect(at - rest).toBeGreaterThan(0.5);
    expect(at - rest).toBeLessThan(6);
    expect(partnerOf(train(1), -1, s())).toBeNull();
    drive(2, 0.3);
    expect(partnerOf(train(1), 1, s())).toBeNull();
  });
});

describe('two trains next to each other', () => {
  it('are made one with a click, and one again with the next', () => {
    onLine('END S280*12 END', ['ef210', 9, 10, 100]);
    const [before, { spec }] = [vehicles(), train(1)];
    s().uncouple(1, 4);
    s().uncouple(A, 2);
    expect(jointsHere(s()).map(({ id, end, partner }) => [id, end, partner.id, partner.end])).toEqual([[1, -1, A, 1], [A, -1, B, 1]]);
    // wagons to wagons, which stay wagons
    s().coupleUp(A, -1, B, 1);
    expect(s().trains.map(({ id }) => id)).toEqual([1, A]);
    expectUnmoved(before);
    s().coupleUp(A, 1, 1, -1);
    expect(s().trains.map(({ id }) => id)).toEqual([1]);
    expect(train(1).spec).toEqual(spec);
    expectUnmoved(before);
    expect(jointsHere(s())).toEqual([]);
  });

  it('are told from one, and how long they are and would be', () => {
    onLine('END S280*12 END', ['ef210', 9, 10, 100]);
    expect(sidesOf(s(), cutName(1, 4))).toEqual({ coupled: true, ahead: 4, behind: 5 });
    s().uncouple(1, 4);
    const [joint] = jointsHere(s());
    expect(sidesOf(s(), jointName(joint))).toEqual({ coupled: false, ahead: 4, behind: 5 });
    // whatever else the mouse may be over, and what there is no longer
    expect([null, 'train:1', 'joint:1:1', 'cut:7:1'].map((name) => sidesOf(s(), name))).toEqual([null, null, null, null]);
  });

  it('stay two if one of them could not go where the other one stands', () => {
    // no coach of this kind gets round such a curve, but the engine does, and is still in it when it has come up to them
    const before = 10 + trainLength(normalSpec({ type: 'ss8', livery: '', cars: 7 }));
    onLine('END S140 L103-60*2 S280*6 END', ['ss8', 7, 4 + Math.floor(before / 280), before % 280], ['ef210', 1, 2, 90]);
    s().uncouple(1, 1);
    s().removeTrain(1);
    s().chooseTrain(2);
    s().shunt(true);
    s().dismissToast(s().toast!.id);
    drive(2, 0.5);
    until(() => !!said(), 30);
    expect(said()).toMatch(/^这里的弯太急，挂在一起以后再慢也要半径 1[12]\d mm 以上的弯才过得去$/);
    expect(s().trains.map(({ id, throttle }) => [id, throttle])).toEqual([[2, 0], [A, 0]]);
    expect(touching()).toBeNull();
  });

  it('stay two if that would be longer than anybody has use for', () => {
    onLine('END S280*110 END', ['ef210', 100, 50, 100], ['ef210', 100, 102, 100]);
    s().shunt(true);
    drive(1, 1);
    until(() => !!said(), 60);
    expect(said()).toBe('太长了，一列最多 160 节');
    expect(s().trains).toHaveLength(2);
    expect(moving(1).v).toBe(0);
  });

  it('keep their numbers and their letters', () => {
    onLine('END S280*16 END', ['ef210', 5, 5, 100], ['d51', 6, 12, 100]);
    s().uncouple(1, 1);
    s().uncouple(2, 1);
    expect(s().trains.map(({ id }) => id)).toEqual([1, 2, A, B]);
    s().removeTrain(A);
    expect(s().trains.map(({ id }) => id)).toEqual([1, 2, B]);
    // the next ones get the letter that is free
    s().uncouple(B, 1);
    expect(s().trains.map(({ id }) => id)).toEqual([1, 2, A, B]);
    expect(s().trains.filter(({ id }) => isLoose(id))).toHaveLength(2);
  });
});

describe('wagons without an engine', () => {
  const parted = (after: number): void => {
    onLine('END S280*12 END', ['ef210', 9, 10, 100]);
    s().uncouple(1, after);
  };

  it('can be chosen, but not driven', () => {
    parted(4);
    s().chooseTrain(A);
    s().setThrottle(0.5);
    s().setDirection(-1);
    expect(train(A)).toMatchObject({ throttle: 0, direction: 1 });
    expect(said()).toBe('A 组车厢没有机车，自己开不动：点一列有机车的，开过来挂上');
    expect(partnerOf(train(A), 1, s())).toMatchObject({ id: 1, end: -1 });
    // one can go along with them, but there is nothing like a cab
    s().setSeat('beside');
    expect(s().seat).toBe('beside');
    s().setSeat('cab');
    expect(s().seat).toBe('table');
  });

  it('get fewer and more, as far as there is room, and one of them always stays', () => {
    parted(4);
    s().chooseTrain(A);
    s().setCars(3);
    expect(train(A).spec.cars).toBe(3);
    s().setCars(0);
    expect(train(A).spec.cars).toBe(1);
    s().setCars(6);
    expect(train(A).spec.cars).toBe(6);
    // the train that they have been parted from cannot get any longer, but it can get shorter
    s().chooseTrain(1);
    s().setCars(6);
    expect(said()).toBe('A 组车厢离得太近，挂不上更多车厢');
    expect(train(1).spec.cars).toBe(4);
    s().setCars(2);
    expect(train(1).spec.cars).toBe(2);
    expect(touching()).toBeNull();
  });

  it('do not grow into the engine that they have been parted from, if the track ends behind them', () => {
    onLine('END S280*12 END', ['ef210', 5, 2, 170]);
    s().uncouple(1, 1);
    s().chooseTrain(A);
    s().setCars(6);
    expect(said()).toBe('1 号车离得太近，挂不上更多车厢');
    expect(train(A).spec.cars).toBe(4);
    // there is room as soon as it is gone
    s().chooseTrain(1);
    drive(1, 0.5);
    until(() => front(1).x > 1800);
    s().stopAll();
    until(() => !moving(1).v);
    s().chooseTrain(A);
    s().setCars(6);
    expect(train(A).spec.cars).toBe(6);
    expect(touching()).toBeNull();
  });

  it('never go into the box, and are not exchanged for a train', () => {
    parted(4);
    s().removeTrain(A);
    expect(s().boxed.type).toBe('ef210');
    expect(s().boxed.row).toBeUndefined();
    parted(4);
    const { boxed } = s();
    s().chooseTrain(A);
    s().removeTrain();
    expect([s().boxed, s().chosen]).toEqual([boxed, 1]);
    parted(1);
    s().chooseTrain(A);
    s().setTrainType('dd51');
    expect(s().trains.map(({ id, spec }) => [id, spec.type])).toEqual([[1, 'ef210'], [2, 'dd51'], [A, 'ef210']]);
    expect(s().chosen).toBe(2);
  });

  it('can be turned round and put down somewhere else', () => {
    parted(4);
    s().chooseTrain(A);
    const before = front(A);
    s().turnTrain();
    expect(front(A).x).toBeLessThan(before.x);
    const [first] = s().layout.pieces.slice(3);
    s().putTrain({ piece: first.id, path: 0, s: 100 });
    expect(said()).not.toContain('放不下');
    expect(front(A).x).toBeLessThan(front(1).x);
  });

  it('are in the way of any other train until somebody means to couple them', () => {
    parted(1);
    drive(1, 0.5);
    until(() => front(1).x > 3000);
    drive(1, 0.5, -1);
    until(() => !!said() && s().toast!.text.startsWith('A 组'));
    expect(said()).toBe('A 组车厢停在前面，挡着路：想挂上它，按 X 开始摘挂，再往前开');
  });

  it('are there again with everything else after the table has been put away', () => {
    parted(4);
    s().uncouple(A, 2);
    const [trains, before] = [s().trains, vehicles()];
    const text = serializeSave(saveOf(s()));
    expect(JSON.parse(text).version).toBe(8);
    const table = tableFrom(parseSave(text)!);
    expect(table.trains).toEqual(trains);
    useStore.setState(table);
    expectUnmoved(before);
    // one version before cannot know what to make of a letter, and of a file that has been tampered with nothing comes that could not be
    const data = parseSave(text)!;
    const swapped = data.trains.map((one) => ({ ...one, id: one.id === 1 ? 105 : one.id === A ? 2 : one.id }));
    useStore.setState(tableFrom({ ...data, trains: swapped }));
    expect(s().trains.map(({ id }) => id)).toEqual([B]);
  });

  it('are taken off the table with the track under them', () => {
    parted(4);
    const under = moving(A).at.route[0].piece;
    s().setMode('build');
    useStore.setState((now) => withLayout({ ...now.layout, pieces: now.layout.pieces.filter(({ id }) => id !== under) }, now));
    expect(s().trains.map(({ id }) => id)).toEqual([1]);
    expect(said()).toBe('脚下的轨道变了，A 组车厢已收回盒子');
  });
});

describe('a train of one\'s own', () => {
  /** An engine with its wagons before it, and a coach of another one behind it. */
  function mixed(): void {
    onLine('END S280*14 END', ['d51', 4, 3, 100], ['ef210', 5, 8, 100]);
    s().uncouple(1, 1);
    s().uncouple(2, 1);
    s().shunt(true);
    // wagons of both, and only one of the engines
    s().chooseTrain(2);
    s().removeTrain();
    drive(1, 0.6);
    until(() => s().trains.length === 2, 60);
  }

  it('can be changed like any other', () => {
    mixed();
    const own = train(1).spec;
    expect(rowOf(own).map((name) => name.split('/')[1])).toEqual(['container-0', 'container-1', 'container-2', 'container-3', 'engine+tender']);
    s().chooseTrain(1);
    s().setLivery('blue');
    expect(rowOf(train(1).spec).at(-1)).toMatch(/^d51:/);
    s().setDouble(true);
    expect(train(1).spec).not.toHaveProperty('double');
    s().setCars(4);
    expect(rowOf(train(1).spec)).toHaveLength(3);
    expect(rowOf(train(1).spec).at(-1)).toContain('engine');
    expect(trainLength(train(1).spec)).toBeCloseTo(moving(1).at.length, 6);
    s().setTrainType('d51');
    expect(train(1).spec.row).toBeUndefined();
  });

  it('goes as fast as its engine', () => {
    mixed();
    expect(topSpeedOf(train(1).spec)).toBe(trainType('d51').maxSpeedKmh);
    drive(1, 1);
    pass(3);
    expect(moving(1).v).toBeGreaterThan(0);
  });
});

describe('whatever is done in a yard', () => {
  it.each(['yard', 'hub', 'old-town', 'branch'].map((sample, i) => [sample, i + 1] as const))('nothing gets lost, and nothing stands in anything else, on the table "%s"', (sample, seed) => {
    const random = seeded(seed);
    const pick = <T>(list: readonly T[]): T | undefined => list[Math.floor(random() * list.length)];
    s().loadSample(sample);
    for (const { id } of s().trains) s().removeTrain(id);
    for (const type of ['c62', 'ef210', 'j3a', 'hxd1']) s().addTrain(type);
    const points = s().layout.pieces.filter(({ def }) => getDef(def).states);
    const all = () => s().trains.flatMap(({ spec }) => rowOf(spec).map((name) => name.replace('<', ''))).sort();
    const before = all();
    const deeds = [
      () => {
        const own = pick(s().trains.filter((one) => canShunt(one) && rowOf(one.spec).length > 1));
        if (own) s().uncouple(own.id, 1 + Math.floor(random() * (rowOf(own.spec).length - 1)));
      },
      () => {
        const joint = pick(jointsHere(s()));
        if (joint) s().coupleUp(joint.id, joint.end, joint.partner.id, joint.partner.end);
      },
      () => {
        s().chooseTrain(pick(s().trains)!.id);
        s().turnTrain();
      },
      () => s().toggleSwitch(pick(points)?.id ?? ''),
      () => {
        drive(pick(s().trains.filter(({ id }) => !isLoose(id)))!.id, 0.3 + random() * 0.7, random() < 0.5 ? 1 : -1);
        pass(1 + random() * 5);
      },
    ];
    for (let deed = 0; deed < 150; deed++) {
      s().shunt(true);
      pick(deeds)!();
      expect(all(), `deed ${deed}`).toEqual(before);
      if (random() < 0.3) continue;
      s().stopAll();
      until(() => s().trains.every(isStill));
      // there is a place for all of them just where they are, or some would not come back from what is put away
      const places = () => s().trains.map(({ id, spec }) => ({ id, spec, route: moving(id).at.route, front: moving(id).at.front }));
      const here = places();
      useStore.setState(tableFrom(parseSave(serializeSave(saveOf(s())))!));
      expect(places(), `deed ${deed}`).toEqual(here);
    }
  });
});
