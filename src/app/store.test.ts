import { beforeEach, describe, expect, it } from 'vitest';
import { USUAL } from '../core/gradient';
import { buildTopology, midOf, nearestOnPiece } from '../core/layout';
import { compose, pose } from '../core/math';
import { ADAPTER, getDef } from '../core/pieces';
import { SAMPLES } from '../core/samples';
import { Track } from '../core/samples/kit';
import { parseSave, serializeSave } from '../core/save';
import { inTheWay } from '../core/traffic';
import { poseOnRoute, trainFits } from '../core/train';
import { trainType } from '../data/trains';
import { MOST_TRAINS, othersThan, sim, unitsOf } from './fleet';
import { carNow, chosenTrain, isBuilding, seatsIn, specAtHand, useStore } from './store';
import { saveOf, tableFrom } from './store/saved';

const s = () => useStore.getState();
const own = () => chosenTrain(s())!;
const moving = (id = s().chosen!) => sim.get(id)!;
const said = () => s().toast?.text ?? '';

/** Everything on the table. */
function table() {
  const { layout, switches, trains, chosen, boxed } = s();
  return { layout, switches, trains, chosen, boxed, at: trains.map(({ id }) => sim.get(id)!.at) };
}

/** What has to be true of the trains at any time. */
function sound(): void {
  const { trains, chosen, topo } = s();
  expect([...sim.keys()].sort()).toEqual(trains.map((t) => t.id));
  expect(trains.map((t) => t.id)).toEqual([...new Set(trains.map((t) => t.id))].sort());
  expect(chosen === null).toBe(trains.length === 0);
  if (chosen !== null) expect(trains.some((t) => t.id === chosen)).toBe(true);
  for (const { id } of trains) {
    expect(trainFits(topo, sim.get(id)!.at)).toBe(true);
    expect(inTheWay(topo, sim.get(id)!.at, othersThan(id, s()).map((o) => o.hold))).toBeNull();
  }
}

beforeEach(() => {
  s().loadSample('town');
  s().setMode('run');
  s().dismissToast(s().toast?.id ?? 0);
  useStore.setState({ past: [], future: [] });
});

describe('changing the whole table at once', () => {
  it('can be undone and done again, with the trains and the points as they were', () => {
    s().chooseTrain(2);
    s().setTrainType('e235');
    s().setCars(3);
    s().removeTrain(1);
    s().toggleSwitch('s1');
    const before = table();
    expect(before.trains).toEqual([{ id: 2, spec: { type: 'e235', livery: 'yamanote', cars: 3 }, throttle: 0, direction: 1 }]);
    expect(before.switches.s1).toBe(1);

    s().loadSample('branch');
    const branch = table();
    expect(branch.trains.map((t) => t.spec.type)).toEqual(['d51', 'kiha40']);
    s().clearTable();
    const bare = table();
    expect(bare).toMatchObject({ layout: { pieces: [], scenery: [] }, trains: [], chosen: null, at: [] });
    expect(bare.boxed.type).toBe('d51');

    for (const [go, want] of [['undo', branch], ['undo', before], ['redo', branch], ['redo', bare], ['undo', branch], ['undo', before]] as const) {
      s()[go]();
      expect(table()).toEqual(want);
      sound();
    }
  });

  it('puts the trains back standing, even if they were on the move', () => {
    s().setThrottle(0.6);
    Object.assign(moving(), { v: 90, a: 3, claim: 140 });
    s().loadSample('eight');
    s().undo();
    expect(own().throttle).toBe(0);
    expect(moving()).toMatchObject({ v: 0, a: 0, claim: 0 });
  });

  it('does not touch the trains when only a piece of scenery is put back', () => {
    const { layout } = s();
    s().setMode('build');
    s().clickScenery(layout.scenery[0].id);
    s().deleteSelected();
    expect(s().layout.scenery).toHaveLength(layout.scenery.length - 1);
    const at = { ...moving().at, front: moving().at.front + 5 };
    moving().at = at;
    s().undo();
    expect(s().layout).toBe(layout);
    expect(moving().at).toBe(at);
  });
});

describe('the trains on the table', () => {
  it('each keep their own speed and direction', () => {
    s().setThrottle(0.5);
    s().chooseTrain(2);
    expect(own()).toMatchObject({ id: 2, throttle: 0, direction: 1 });
    s().setThrottle(0.254);
    s().setDirection(-1);
    expect(s().trains).toMatchObject([
      { id: 1, throttle: 0.5, direction: 1 },
      { id: 2, throttle: 0.25, direction: -1 },
    ]);
    s().stopAll();
    expect(s().trains.map((t) => t.throttle)).toEqual([0, 0]);
    s().chooseTrain(5); // there is none
    expect(s().chosen).toBe(2);
  });

  it('can be joined by more, each in a place of its own and with a number of its own', () => {
    s().removeTrain(1);
    s().addTrain('ef210');
    expect(own()).toMatchObject({ id: 1, spec: { type: 'ef210' }, throttle: 0, direction: 1 });
    sound();
    for (const type of ['kiha40', 'e5', '103', 'd51', 'enoden300', 's500', 'e235', 'c62', 'e6', 'dd51', '285', 'ef65']) {
      s().addTrain(type);
      sound();
    }
    expect(s().trains.length).toBeGreaterThanOrEqual(4);
    expect(s().trains.length).toBeLessThanOrEqual(MOST_TRAINS);
    expect(said()).toMatch(/最多|腾不出/);
  });

  it('can be as many as there are numbers of two digits, and are all there again when the table is read back', () => {
    const lines = Array.from({ length: 102 }, (_, i) => [0, 1].map((n) => ({ def: 'S140', pose: pose(140 * n, 40 * i) }))).flat();
    s().clearTable();
    s().setMode('build');
    s().setBoard({ west: -2400, east: 2400, south: -200, north: 4200 }, true);
    expect(s().layAll(lines)).toBe(true);
    for (let i = 0; i < MOST_TRAINS; i++) s().addTrain('kiha40');
    const ids = () => s().trains.map(({ id }) => id);
    const all = Array.from({ length: 99 }, (_, i) => i + 1);
    expect(ids()).toEqual(all);
    expect(new Set(all.map((id) => moving(id).at.route[0].piece)).size).toBe(99);
    s().addTrain('kiha40');
    expect(said()).toMatch(/最多放 99 列车/);
    expect(ids()).toEqual(all);
    // whoever comes next gets the number of one that has gone
    s().removeTrain(50);
    s().addTrain('kiha40');
    expect(own().id).toBe(50);
    expect(ids()).toEqual(all);

    const { trains, chosen } = tableFrom(parseSave(serializeSave(saveOf(s())))!);
    expect(trains.map(({ id }) => id)).toEqual(all);
    expect(chosen).toBe(50);
  });

  it('get other colours if they are of the same type', () => {
    s().addTrain('103');
    expect(own().spec).toMatchObject({ type: '103', livery: trainType('103').liveries[1].id });
    // there is only the one
    s().loadSample('city');
    s().addTrain('e235');
    expect(own().spec.livery).toBe('yamanote');
  });

  it('leave the table one by one, and the last of them waits in the box', () => {
    s().chooseTrain(2);
    s().setSeat('beside');
    s().removeTrain();
    expect(s()).toMatchObject({ chosen: 1, seat: 'table' });
    expect(s().trains.map((t) => t.id)).toEqual([1]);
    s().removeTrain();
    expect(s()).toMatchObject({ chosen: null, trains: [], boxed: { type: '103' } });
    // changes are now about the one in the box
    s().setTrainType('c62');
    s().setCars(4);
    s().setThrottle(0.5);
    const spec = { type: 'c62', livery: 'niseko', cars: 4, load: ['navy-suha45', 'navy-suha45'] };
    expect(specAtHand(s())).toEqual(spec);
    const piece = s().layout.pieces.find((p) => p.def === 'S280')!;
    s().putTrain(nearestOnPiece(piece, piece.pose.x + 100, piece.pose.y));
    expect(own()).toEqual({ id: 1, spec, throttle: 0, direction: 1 });
    sound();
  });

  it('go on being followed when another one is taken off', () => {
    s().setSeat('cab');
    s().removeTrain(2);
    expect(s()).toMatchObject({ chosen: 1, seat: 'cab' });
  });

  it('are gone along with from any of their vehicles, round and round', () => {
    s().setTrainType('ivh');
    s().setCar(3);
    expect(s()).toMatchObject({ car: 3, seat: 'beside' });
    s().setSeat('along');
    s().setCar(2);
    expect(s()).toMatchObject({ car: 2, seat: 'along' });
    s().setCar(3);
    s().setSeat('saloon');
    s().setCar(4);
    expect(s()).toMatchObject({ car: 4, seat: 'saloon' });
    s().setCar(-1);
    // nobody sits in the van, and so the camera goes beside it
    expect(carNow(s())).toBe(7);
    expect(s().seat).toBe('beside');
    // from there one gets into the best coach, and is in that one from then on
    s().setSeat('saloon');
    expect(s()).toMatchObject({ car: 5, seat: 'saloon' });
    // all the coaches can be taken off
    for (let count = 7; count >= 2; count--) s().setCars(count);
    expect(unitsOf(own().spec).map(({ model }) => model)).toEqual(['engine', 'tender']);
    expect(carNow(s())).toBe(1);
    expect(seatsIn(s())).not.toContain('saloon');
    expect(seatsIn(s())).toContain('works');
    s().setTrainType('e5');
    expect(seatsIn(s())).not.toContain('works');
  });

  it('have a seat in a coach only where there is such a coach', () => {
    s().setSeat('saloon');
    expect(s().seat).not.toBe('saloon');
    s().setSeat('drive');
    expect(s().seat).toBe('drive');
    s().setTrainType('ivh');
    s().setSeat('saloon');
    expect(s().seat).toBe('saloon');
  });

  it('can be put somewhere else, but not onto one another', () => {
    const loop = moving(2).at.route.map((seg) => seg.piece);
    const piece = s().topo.pieces.get(loop[1])!;
    const spot = nearestOnPiece(piece, piece.pose.x + 100, piece.pose.y);
    s().setThrottle(0.4);
    s().beginPlacingTrain();
    s().putTrain(spot);
    expect(said()).toMatch('别的车');
    expect(s().placingTrain).toBe(true);
    s().removeTrain(2);
    s().beginPlacingTrain();
    s().putTrain(spot);
    expect(s()).toMatchObject({ placingTrain: false, chosen: 1 });
    expect(own().throttle).toBe(0);
    expect(moving().at.route.some((seg) => seg.piece === loop[1])).toBe(true);
    sound();
  });

  it('can be turned round where they stand', () => {
    const { topo } = s();
    const before = moving().at;
    s().turnTrain();
    const after = moving().at;
    const [front, rear] = [poseOnRoute(topo, after.route, after.front), poseOnRoute(topo, before.route, before.front - before.length)];
    expect(Math.hypot(front.x - rear.x, front.y - rear.y)).toBeLessThan(1e-6);
    sound();
  });

  it('do not grow into each other', () => {
    s().loadSample('eight');
    s().chooseTrain(2);
    let grown = 0;
    for (const type of ['kiha58', 'kiha40', 'kiha58', 'e233']) {
      s().setTrainType(type);
      for (let cars = 2; cars <= 10; cars++) {
        s().setCars(cars);
        sound();
        if (own().spec.cars === cars) grown++;
      }
    }
    expect(grown).toBeGreaterThan(5);
  });

  it('are shortened when they take the place of another and there is no room', () => {
    s().loadSample('start');
    s().chooseTrain(2); // in the siding, which holds hardly more than one car
    s().setTrainType('kiha58');
    sound();
    expect(own().spec).toMatchObject({ type: 'kiha58', cars: 2 });
  });

  it('stay as they are if there is no room at all for the other', () => {
    s().loadSample('start');
    s().removeTrain();
    // nothing but one straight
    const piece = s().layout.pieces.find((p) => p.def === 'S280')!;
    useStore.setState({ past: [{ layout: { ...s().layout, pieces: [piece], scenery: [] } }] });
    s().undo();
    s().setTrainType('kiha40');
    s().setCars(1);
    s().putTrain({ piece: piece.id, path: 0, s: 140 });
    sound();
    s().setTrainType('cr400af');
    expect(said()).toMatch('地方不够');
    expect(own().spec).toMatchObject({ type: 'kiha40', cars: 1 });
    s().setCars(2);
    expect(said()).toMatch('轨道不够长');
    s().addTrain('kiha40');
    expect(said()).toMatch('腾不出');
    s().removeTrain();
    s().addTrain('cr400af');
    expect(said()).toMatch('轨道太短');
    sound();
  });
});

describe('the wagons of a goods train', () => {
  beforeEach(() => {
    s().loadSample('hub');
    for (const { id } of s().trains.slice(1)) s().removeTrain(id);
    s().setTrainType('df4b');
  });
  const load = () => own().spec.load;

  it('are those that were chosen, one by one or a whole train at once', () => {
    expect(own().spec).toMatchObject({ type: 'df4b', cars: 7 });
    s().setLoad(['tank', 'army-tank']);
    expect(own().spec).toMatchObject({ cars: 3, load: ['tank', 'army-tank'] });
    sound();
    const { at } = moving();
    // nothing is done about what is so already
    s().setLoad(['tank', 'army-tank']);
    expect(moving().at).toBe(at);
    s().setLoad(['tank', 'army-tank', 'timber', 'caboose']);
    sound();
    s().setCars(6);
    expect(load()).toEqual(['tank', 'army-tank', 'timber', 'timber', 'caboose']);
    s().setCars(1);
    expect(load()).toEqual([]);
    s().setCars(4);
    expect(load()).toHaveLength(3);
    sound();
  });

  it('are no more than an engine can pull, nor than there is track for', () => {
    s().setLoad(Array.from({ length: 30 }, () => 'tank'));
    expect(own().spec.cars).toBe(31);
    // away from the table there is always room for it
    s().removeTrain();
    const most = trainType('df4b').cars.max;
    s().setLoad(Array.from({ length: most - 1 }, () => 'tank'));
    expect(s().boxed.cars).toBe(most);
    s().setLoad(Array.from({ length: most }, () => 'tank'));
    expect(said()).toMatch(`最多 ${most} 节`);
    expect(s().boxed.cars).toBe(most);
    // on a single straight there is room for one of them
    const piece = s().layout.pieces.find((p) => p.def === 'S280')!;
    useStore.setState({ past: [{ layout: { ...s().layout, pieces: [piece], scenery: [] } }] });
    s().undo();
    s().setLoad(['tank']);
    s().putTrain({ piece: piece.id, path: 0, s: 140 });
    expect(own().spec.load).toEqual(['tank']);
    s().setLoad(['tank', 'boxcar']);
    expect(said()).toMatch('轨道不够长');
    expect(own().spec.load).toEqual(['tank']);
    sound();
  });

  it('stay with it when it is put away, painted or turned', () => {
    s().setLoad(['army-coach', 'army-tank']);
    s().turnTrain();
    s().setLivery('nobody');
    expect(load()).toEqual(['army-coach', 'army-tank']);
    s().removeTrain();
    expect(specAtHand(s()).load).toEqual(['army-coach', 'army-tank']);
    s().setLoad(['tank']);
    expect(s().boxed).toMatchObject({ cars: 2, load: ['tank'] });
  });

  it('are nothing to a train without any', () => {
    s().setTrainType('e5');
    const { spec } = own();
    s().setLoad(['tank']);
    expect(own().spec).toBe(spec);
  });
});

describe('the track under the trains', () => {
  it('cannot be taken away, nor can points be thrown there', () => {
    s().loadSample('yard');
    s().setMode('build');
    s().chooseTrain(1);
    for (const { id } of s().trains) {
      s().clickPiece(moving(id).at.route[0].piece, 0, 0);
      const pieces = s().layout.pieces.length;
      s().deleteSelected();
      expect(said()).toContain(`${id} 号车`);
      expect(s().layout.pieces).toHaveLength(pieces);
    }
  });

  it('takes the trains along that it no longer carries, and no others', () => {
    s().chooseTrain(2);
    const under = moving(1).at.route[0].piece;
    // as when an older table comes back without it
    const { layout } = s();
    useStore.setState({ past: [{ layout: { ...layout, pieces: layout.pieces.filter((p) => p.id !== under) } }] });
    s().undo();
    expect(s().trains.map((t) => t.id)).toEqual([2]);
    expect(s().chosen).toBe(2);
    expect(said()).toMatch('1 号车');
    sound();
  });

  it('has points that a train on its way to them can no longer do without', () => {
    // train 1 comes round to the west points at speed, with another in the loop
    const points = s().layout.pieces.find((p) => p.def === 'PL541-15')!;
    const { route } = moving(1).at;
    s().removeTrain(1);
    s().addTrain('103');
    const id = own().id;
    // its front just before the points, on the piece that leads to them
    const before = s().topo.joints.get(`${points.id}:0`)!.piece;
    s().putTrain({ piece: before, path: 0, s: 60 });
    expect(own().id).toBe(id);
    expect(route.length).toBeGreaterThan(0);
    const ahead = moving(id);
    s().toggleSwitch(points.id);
    expect(s().switches[points.id]).toBe(1);
    s().toggleSwitch(points.id);
    expect(s().switches[points.id]).toBe(0);
    // it needs more track than there is before the other train
    Object.assign(ahead, { v: 180, claim: 900 });
    s().toggleSwitch(points.id);
    expect(s().switches[points.id]).toBe(0);
    expect(said()).toMatch('来不及停');
    // the points at the other end of the loop are behind that train and make no difference
    const others = s().layout.pieces.find((p) => p.def === 'PR541-15')!;
    s().toggleSwitch(others.id);
    expect(s().switches[others.id]).toBe(1);
  });
});

describe('a train held up by another', () => {
  it('is noted, and two that hold each other up are reported', () => {
    s().setWaiting(1, 2);
    expect(s().waiting).toEqual({ 1: 2 });
    expect(said()).toBe('');
    s().setWaiting(2, 1);
    expect(said()).toMatch('1 号车和 2 号车互相挡住了');
    s().setWaiting(1, null);
    expect(s().waiting).toEqual({ 2: 1 });
    s().removeTrain(1);
    expect(s().waiting).toEqual({});
  });

  it('is reported for a ring of three as well', () => {
    s().loadSample('yard');
    s().setWaiting(1, 2);
    s().setWaiting(2, 3);
    expect(said()).not.toMatch('互相挡住');
    s().setWaiting(3, 1);
    expect(said()).toMatch('这几列车互相挡住了');
  });
});

describe('every sample', () => {
  it('sets a sound table, and has room for one train more', () => {
    for (const { id, build } of SAMPLES) {
      s().loadSample(id);
      expect(s().trains).toHaveLength(build().trains.length);
      expect(s().chosen).toBe(1);
      sound();
      s().addTrain('kiha40');
      expect(s().chosen, id).toBe(build().trains.length + 1);
      sound();
    }
    expect(getDef('S280').kind).toBe('straight');
  });
});

describe('pulling something out of the box', () => {
  beforeEach(() => {
    s().setMode('build');
    s().clearTable();
  });

  it('lays it where it is let go, and leaves the hand empty', () => {
    s().pickPart('S280');
    s().pointerAt(-100, 50);
    s().letGo(true);
    expect(s().layout.pieces).toMatchObject([{ def: 'S280', pose: { x: -100, y: 50 } }]);
    expect(s()).toMatchObject({ tool: { type: 'select' }, ghost: null, prop: null });
    s().pickScenery({ kind: 'house' });
    s().pointerAt(-100, 200);
    s().letGo(true);
    expect(s().layout.scenery).toMatchObject([{ kind: 'house', pose: { x: -100, y: 200 } }]);
    expect(s()).toMatchObject({ tool: { type: 'select' }, ghost: null, prop: null });
  });

  it('puts it back if it is let go anywhere else', () => {
    s().pickPart('S280');
    s().pointerAt(-100, 50);
    s().letGo(false);
    expect(s().tool).toEqual({ type: 'select' });
    // the mouse has not been over the table since
    s().pointerLeft();
    s().pickPart('S280');
    s().letGo(true);
    expect(s().tool).toEqual({ type: 'select' });
    expect(s().layout.pieces).toEqual([]);
  });

  it('keeps it in hand where there is no room for it, and says why', () => {
    s().pickPart('S280');
    s().pointerAt(1190, 0);
    s().letGo(true);
    expect(said()).toContain('超出桌面');
    expect(s().tool).toMatchObject({ type: 'place', def: 'S280' });
    expect(s().layout.pieces).toEqual([]);
  });
});

describe('laying the last piece of a ring', () => {
  /** Hold a part over the end of what has been laid. */
  function hold(def: string): void {
    s().cancel();
    s().pickPart(def);
    const { x, y } = s().topo.freePorts.find(({ ref }) => ref.port === 1)?.pose ?? { x: -200, y: -300 };
    s().pointerAt(x, y);
  }
  const click = () => s().clickTable(s().ghost!.piece.pose.x, s().ghost!.piece.pose.y);
  /** All of a ring but the last of its curves, which is in hand, with the straights on its far side as they are given. */
  function almost(...far: string[]): void {
    s().setMode('build');
    s().clearTable();
    for (const def of ['S280', ...Array<string>(4).fill('C280-45'), ...far, ...Array<string>(3).fill('C280-45')]) {
      hold(def);
      click();
    }
    s().dismissToast(s().toast?.id ?? 0);
    hold('C280-45');
  }

  it('pushes the others a little if it does not quite fit, all in one step', () => {
    almost('S140', 'S72.5', 'S70');
    expect(s().ghost).toMatchObject({ snapped: true, blocked: null, closing: { gap: expect.closeTo(2.5, 6), pieces: expect.any(Array) } });
    const before = s().layout;
    click();
    expect(s().topo.freePorts).toEqual([]);
    expect(s().topo.joints.size).toBe(2 * s().layout.pieces.length);
    expect(new Set(s().layout.pieces.map(({ id }) => id)).size).toBe(before.pieces.length + 1);
    expect(s().layout.pieces.some(({ id }) => id === 'ghost')).toBe(false);
    expect(s().toast).toMatchObject({ text: '差的 2.5 mm 匀进了各个接头，接上了', fine: true });
    s().undo();
    expect(s().layout).toEqual(before);
  });

  it('pulls them together as well if it is a little too short', () => {
    almost('S140', 'S72.5', 'S33', 'S33');
    expect(s().ghost).toMatchObject({ blocked: null, closing: { gap: expect.closeTo(1.5, 6), pieces: expect.any(Array) } });
    click();
    expect(s().topo.freePorts).toEqual([]);
  });

  it('bends nothing for more than that, and cuts a piece to measure if it is asked to', () => {
    almost('S140', 'S72.5', 'S72.5');
    expect(s().ghost).toMatchObject({ snapped: true, closing: { gap: expect.closeTo(5, 6), pieces: null, cut: expect.any(Array) } });
    const before = s().layout;
    s().makeFit();
    expect(s().topo.freePorts).toEqual([]);
    const { pieces } = s().layout;
    expect(pieces.slice(0, before.pieces.length)).toEqual(before.pieces);
    expect(pieces.slice(before.pieces.length).every(({ def }) => getDef(def).made)).toBe(true);
    expect(s().ghost).toBeNull();
    expect(s().toast).toMatchObject({ text: expect.stringMatching(/^裁了.块正好的/), fine: true });
    s().undo();
    expect(s().layout).toEqual(before);
    // a gap is said to be there if it is left
    hold('C280-45');
    if (!s().ghost!.blocked) click();
    else s().clickTable(0, 0);
    expect(s().toast?.text).toMatch(/按 T|已经有轨道/);
  });

  it('cuts it for the track that the piece in hand is held by, if that has two', () => {
    s().setMode('build');
    // it may be either of the two that misses by more
    for (const across of [[286, 287], [287, 286]]) {
      s().clearTable();
      const track = new Track();
      track.line(pose(-400, 0), 'DS280');
      const ends = buildTopology({ pieces: track.pieces }).freePorts.map(({ pose: at }) => at).filter(({ x }) => x > -200);
      expect(ends).toHaveLength(2);
      ends.forEach((end, i) => track.line(compose(end, pose(across[i], 0)), 'S280-PC'));
      useStore.setState({ layout: { ...s().layout, pieces: track.pieces }, topo: buildTopology({ pieces: track.pieces }) });
      ends.forEach(({ x, y }, i) => {
        s().cancel();
        s().pickPart('DS280');
        s().pointerAt(x, y);
        expect(s().ghost?.closing).toMatchObject({ pieces: null, cut: [{ def: `OS${across[i]}-PC`, pose: { x: expect.closeTo(x), y: expect.closeTo(y) } }] });
        s().makeFit();
      });
      // those at the far ends are left
      expect(s().topo.freePorts).toHaveLength(4);
    }
  });

  it('takes an adapter in hand where the two systems meet', () => {
    s().setMode('build');
    s().clearTable();
    s().pickPart('S280');
    s().pointerAt(-200, 0);
    s().clickTable(-200, 0);
    s().pickPart('KS248');
    const { x, y } = s().topo.freePorts.find(({ ref }) => ref.port === 1)!.pose;
    s().pointerAt(x, y);
    expect(s().ghost).toMatchObject({ snapped: true, blocked: 'joint' });
    s().makeFit();
    expect(s().ghost).toMatchObject({ snapped: true, blocked: null, piece: { def: ADAPTER.id } });
    s().clickTable(x, y);
    // what goes on from there is of the other system
    s().pickPart('KS248');
    s().pointerAt(x + 62, y);
    expect(s().ghost).toMatchObject({ snapped: true, blocked: null });
  });

  it('says nothing if it fits, and nothing either if it is far from fitting', () => {
    for (const [far, open] of [[['S280'], 0], [['S280', 'S99'], 2]] as const) {
      almost(...far);
      expect(s().ghost?.closing).toBeNull();
      click();
      expect(s().topo.freePorts).toHaveLength(open);
      expect(s().toast).toBeNull();
    }
  });

  it('tells by how much it misses where the others cannot give way', () => {
    almost('S140', 'S72.5', 'S70');
    // something stands right beside every piece of it
    const { layout } = s();
    const posts = layout.pieces.flatMap((piece) => [-1, 1].map((side) => ({ id: `${piece.id}${side}`, kind: 'pole', pose: compose(midOf(piece), pose(0, side * 18.5)), variant: 0.5 })));
    useStore.setState({ layout: { ...layout, scenery: posts } });
    hold('C280-45');
    expect(s().ghost).toMatchObject({ blocked: null, closing: { gap: expect.closeTo(2.5, 6), pieces: null } });
    click();
    expect(s().topo.freePorts).toHaveLength(2);
    expect(said()).toMatch(/^另一头还差 2.5 mm，没有接上：/);
  });
});

describe('laying track on a slope', () => {
  beforeEach(() => {
    s().setMode('build');
    s().clearTable();
    s().setGradient(USUAL);
  });

  it('climbs with every click until it is as high as a viaduct, and goes on level from there', () => {
    s().pickPart('S280');
    s().pointerAt(-1100, -250);
    s().clickTable(-1100, -250);
    s().setSlope(1);
    expect(s().ghost?.piece.def).toBe('S280^10');
    for (let i = 0; i < 6; i++) s().clickTable(-1100, -250);
    expect(s().layout.pieces.map((p) => p.def)).toEqual(['S280', ...Array<string>(5).fill('S280^10'), 'S280^5']);
    expect(s().ghost).toMatchObject({ chained: true, blocked: null, piece: { def: 'S280' } });
    expect(s().ghost?.piece.pose.z).toBeCloseTo(55, 9);
    // and down again with the other arrow, from where it is
    s().setSlope(-1);
    expect(s().ghost?.piece.def).toBe('S280^-10');
    // another piece taken out of the box is laid the same way
    s().pickPart('C317-45');
    expect(s().tool).toMatchObject({ def: 'C317-45', slope: -1 });
    s().undo();
    expect(s().layout.pieces).toHaveLength(6);
  });

  it('climbs as steeply as somebody wants, and is up there all the sooner', () => {
    s().pickPart('S140');
    s().pointerAt(-1100, -250);
    s().setSlope(1);
    expect(s().ghost?.piece.def).toBe('S140^5');
    s().setGradient(100);
    expect(s().ghost?.piece.def).toBe('S140^14');
    for (let i = 0; i < 5; i++) s().clickTable(-1100, -250);
    expect(s().layout.pieces.map((p) => p.def)).toEqual(['S140^14', 'S140^14', 'S140^14', 'S140^13', 'S140']);
    // the next slope is as steep, whatever is taken in hand for it
    s().cancel();
    s().setGradient(66.7);
    s().pickPart('C280-45');
    s().pointerAt(-1100, 250);
    s().setSlope(-1);
    s().pointerAt(-400, -250);
    expect(s().ghost).toMatchObject({ snapped: true, piece: { def: 'C280-45^-14.668' } });
  });

  it('is never so steep that a train could not go over the top, and never next to nothing', () => {
    s().setGradient(500);
    expect(s().gradient).toBe(100);
    s().setGradient(0);
    expect(s().gradient).toBe(10);
  });

  it('T makes what closes a gap as steep as the piece in hand', () => {
    // the other end is 144.5 mm away and lies as much higher as 80 thousandths make on the way there
    const track = new Track();
    track.line(pose(-600, 0), 'S280');
    track.line(pose(-320 + 144.5, 0, 0, 11.56), 'S280');
    s().layAll(track.pieces);
    s().pickPart('S140');
    s().setGradient(80);
    s().setSlope(1);
    s().pointerAt(-320, 0);
    expect(s().ghost).toMatchObject({ snapped: true, piece: { def: 'S140^11.2' }, closing: { pieces: null, cut: [{ def: 'OS144.5^11.56' }] } });
    s().makeFit();
    expect(s().topo.freePorts).toHaveLength(2);
  });

  it('is not for points, viaducts, bridges or tunnels', () => {
    for (const def of ['PL541-15', 'HS280', 'TB280', 'TN280', 'E70']) {
      s().pickPart(def);
      s().setSlope(1);
      expect(said()).toContain('只能平着放');
      expect(s().tool).toMatchObject({ def, slope: 0 });
      s().dismissToast(s().toast?.id ?? 0);
      s().cancel();
    }
  });

  it('a viaduct in hand lies on its piers under the mouse, and a tunnel cannot be joined to it', () => {
    s().pickPart('HS280');
    // the mouse points at it from the front of the table, so that its line of sight meets the table further back
    s().pointerAt(0, 255, { x: 0, y: -1 });
    expect(s().ghost?.piece.pose).toMatchObject({ x: 0, y: 200, z: 55 });
    s().clickTable(0, 255, { x: 0, y: -1 });
    s().pickPart('TN280');
    s().pointerAt(280, 255, { x: 0, y: -1 });
    expect(s().ghost).toMatchObject({ snapped: true, blocked: 'raised' });
    s().clickTable(280, 255, { x: 0, y: -1 });
    expect(said()).toContain('要铺在地面上');
    expect(s().layout.pieces).toHaveLength(1);
  });
});

describe('only looking at the table', () => {
  it('puts everything away that is over it, and leaves the rest as it is', () => {
    s().setMode('build');
    s().pickPart('S280');
    s().pointerAt(0, 0);
    s().hover(s().layout.pieces[0].id);
    const { layout, view } = s();
    s().admire(true);
    expect(s()).toMatchObject({ admiring: true, mode: 'build', tool: { type: 'select' }, ghost: null, selected: null, hovered: null, drawer: null });
    expect(isBuilding(s())).toBe(false);
    s().admire(false);
    expect(s()).toMatchObject({ admiring: false, mode: 'build', tool: { type: 'select' } });
    expect(isBuilding(s())).toBe(true);
    expect(s().layout).toBe(layout);
    expect(s().view).toBe(view);
  });

  it('goes on from any seat, and Esc leaves that before anything else', () => {
    s().setSeat('beside');
    s().toggleDrawer('shed');
    s().admire(true);
    expect(s()).toMatchObject({ seat: 'beside', drawer: null });
    s().setSeat('cab');
    s().setThrottle(0.4);
    s().cancel();
    expect(s()).toMatchObject({ admiring: false, seat: 'cab' });
    expect(s().trains.find(({ id }) => id === s().chosen)?.throttle).toBe(0.4);
    s().cancel();
    expect(s().seat).toBe('table');
  });

  it('has nothing left to say afterwards that nobody could read', () => {
    s().admire(true);
    s().notify('到头了');
    s().admire(false);
    expect(s().toast).toBeNull();
  });

  it('is over when somebody drops a layout on the window', () => {
    s().admire(true);
    s().bringIn([{ name: 'a.json', text: 'nothing' }]);
    expect(s().admiring).toBe(false);
    expect(said()).toContain('a.json');
  });
});

describe('the size of the table', () => {
  const size = () => s().layout.board;

  it('is one step to undo, however long an edge is dragged', () => {
    const before = s().layout;
    const steps = s().past.length;
    for (let east = 1190; east >= 1100; east -= 10) s().setBoard({ ...size(), east }, false);
    expect(s().past).toHaveLength(steps);
    s().setBoard({ ...size(), east: 1100 });
    expect(size().east).toBe(1100);
    expect(s().past).toHaveLength(steps + 1);
    s().undo();
    expect(s().layout).toEqual(before);
    s().redo();
    expect(size().east).toBe(1100);
  });

  it('takes no step for an edge that is put back where it was', () => {
    const steps = s().past.length;
    s().setBoard({ ...size(), west: -1300 }, false);
    s().setBoard({ ...size(), west: -1200 });
    expect(s().past).toHaveLength(steps);
  });

  it('comes with a sample, and is kept when the table is cleared', () => {
    s().loadSample('tram');
    expect(size()).toEqual({ west: -450, east: 450, south: -300, north: 300 });
    s().clearTable();
    expect(size().east).toBe(450);
    s().undo();
    s().undo();
    expect(size().east).toBe(1200);
  });

  it('is looked at as a whole while it is being changed', () => {
    s().setView('top');
    expect(s().view.whole).toBe(false);
    // however it is left, what has been built is looked at from where it was before
    for (const leave of [() => s().toggleDrawer('size'), () => s().cancel(), () => s().toggleDrawer('list'), () => s().setMode('build')]) {
      s().toggleDrawer('size');
      expect(s().view).toMatchObject({ preset: 'top', whole: true });
      const { nonce } = s().view;
      leave();
      expect(s().view).toEqual({ preset: 'top', nonce: nonce + 1 });
      s().toggleDrawer('shed');
      expect(s().view.nonce).toBe(nonce + 1);
    }
  });
});

describe('a look inside the train', () => {
  const s = () => useStore.getState();
  beforeEach(() => {
    s().loadSample('town');
    s().setTrainType('ivh');
  });

  it('ends where one was before, beside the same vehicle', () => {
    s().setSeat('along');
    s().setCar(0);
    s().setSeat('saloon');
    expect(s().car).toBeGreaterThan(0);
    s().setSeat('works');
    s().standUp();
    expect(s()).toMatchObject({ seat: 'along', car: 0 });
  });

  it('ends at the table if the train has no such place any more', () => {
    s().setSeat('works');
    s().standUp();
    expect(s().seat).toBe('table');
  });
});
