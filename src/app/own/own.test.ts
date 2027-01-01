import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { toBytes } from '../../core/own/bytes';
import { type KeptSolid, type OwnModel, type OwnPart, editionOf, written } from '../../core/own/model';
import { serializeFile } from '../../core/save';
import { getSceneryDef } from '../../core/scenery';
import { trainType } from '../../data/trains';
import { sim, trainLength } from '../fleet';
import { chosenTrain, specAtHand, useStore } from '../store';
import { saveOf } from '../store/saved';
import { changeModel, forgetModel, keepModel, takeModels } from '.';
import { broughtBy, fetchModel, modelNow, setDraft, useOwn } from './known';

const s = () => useStore.getState();
const said = () => s().toast?.text ?? '';
const names = () => useOwn.getState().all.map(({ words }) => words.name);

/** One triangle: what they look like does not matter here. */
const body: KeptSolid = {
  position: Float32Array.of(0, 0, 0, 1, 0, 0, 0, 1, 0),
  facing: new Int8Array(12),
  paint: new Uint8Array(12),
  spot: null,
  order: Uint16Array.of(0, 1, 2),
  levels: [{ speck: 0, start: 0, count: 3 }],
};
const part = (long: number, wide = 18, high = 26): OwnPart => ({ size: [long, wide, high], colour: '#884433', lamps: { front: [], rear: [] }, ride: 'whole', ends: 0.17, trucks: [], body, sheet: null });

const train = (id: string, long = 120, changes: Partial<OwnModel> = {}): OwnModel => ({
  id: `own-train${id}`, what: 'train', name: `列车 ${id}`, about: '', time: 1000, train: { like: '103', scale: 150, top: 90, hauls: false }, parts: { head: part(long) }, ...changes,
});
const thing = (id: string, changes: Partial<OwnModel> = {}): OwnModel => ({ id: `own-thing${id}`, what: 'thing', name: `房子 ${id}`, about: '', time: 1000, parts: { thing: part(60, 40, 30) }, ...changes });

/** The same as somebody would send it. */
const sent = (model: OwnModel, name = `${model.name}.tsm`): File => new File([toBytes(written(model))], name);

/** Put one somewhere on the table, as if it had been built there. */
const stand = (kind: string): void => {
  const { layout, topo } = s();
  useStore.setState({ layout: { ...layout, scenery: [...layout.scenery, { id: `${kind}-1`, kind, pose: { x: 0, y: 0, z: 0, h: 0 }, variant: 0.5 }] }, topo });
};

/** Where the page keeps layouts that have been brought in. */
const shelf = new Map<string, string>();

beforeEach(() => {
  shelf.clear();
  vi.stubGlobal('localStorage', {
    get length() {
      return shelf.size;
    },
    key: (i: number) => [...shelf.keys()][i] ?? null,
    getItem: (key: string) => shelf.get(key) ?? null,
    setItem: (key: string, text: string) => void shelf.set(key, text),
    removeItem: (key: string) => void shelf.delete(key),
  });
  s().loadSample('town');
  s().setMode('run');
  useStore.setState({ past: [], future: [], toast: null, kept: [] });
});

afterEach(async () => {
  s().loadSample('town');
  s().removeTrain(1);
  s().removeTrain(2);
  useStore.setState({ past: [], future: [], boxed: { type: '103', livery: '', cars: 0 } });
  for (const { words } of useOwn.getState().all) expect(await forgetModel(words.id)).toBe(true);
});

describe('a model that somebody has made', () => {
  it('can be driven at once, and put on a table that is written down', async () => {
    expect(await keepModel(train('one'))).toBe(true);
    s().chooseTrain(1);
    s().setTrainType('own-trainone');
    expect(chosenTrain(s())!.spec).toMatchObject({ type: 'own-trainone', cars: 1 });
    expect(trainLength(specAtHand(s()))).toBeCloseTo(120);
    s().setCars(3);
    expect(sim.get(1)!.at.length).toBeCloseTo(trainLength(specAtHand(s())));
    // the livery is that of today, so that another one takes its place when it is changed
    expect(saveOf(s()).trains[0].spec).toEqual({ type: 'own-trainone', livery: editionOf({ time: 1000 }), cars: 3 });
  });

  it('takes the place of the one from before, on the table as well', async () => {
    await keepModel(train('two'));
    s().chooseTrain(1);
    s().setTrainType('own-traintwo');
    s().setCars(4);
    const before = sim.get(1)!.at.length;
    await keepModel(train('two', 150, { time: 2000 }));
    expect(names()).toEqual(['列车 two']);
    expect(chosenTrain(s())!.spec.livery).toBe(editionOf({ time: 2000 }));
    // it is longer now, and there is room for all of it
    expect(sim.get(1)!.at.length).toBeCloseTo(before + 4 * 30);
    expect(s().chosen).toBe(1);
  });

  it('gets other words without being made anew', async () => {
    await keepModel(train('three'));
    expect(await changeModel('own-trainthree', { name: '小火车', train: { like: 'e235', scale: 150, top: 45, hauls: false } })).toBe(true);
    expect(trainType('own-trainthree')).toMatchObject({ name: '小火车', maxSpeedKmh: 45, like: 'e235' });
    expect((await fetchModel('own-trainthree'))!.parts.head!.body.order).toHaveLength(3);
    // the last one that has been changed comes first
    await keepModel(thing('late', { time: Date.now() + 5000 }));
    expect(names()).toEqual(['房子 late', '小火车']);
  });

  it('is not thrown away while it is on the table or in hand', async () => {
    await keepModel(train('four'));
    await keepModel(thing('four'));
    s().chooseTrain(1);
    s().setTrainType('own-trainfour');
    stand('own-thingfour');
    expect(await forgetModel('own-trainfour')).toBe(false);
    expect(said()).toContain('先把它收起来');
    expect(await forgetModel('own-thingfour')).toBe(false);
    expect(said()).toContain('先收起来再删');
    s().removeTrain(1);
    // the train is in the box now, which it leaves when there is none like that any more
    expect(await forgetModel('own-trainfour')).toBe(true);
    expect(s().boxed.type).toBe('103');
    expect(broughtBy('own-trainfour')).toBeUndefined();
    expect(modelNow('own-trainfour')).toBeUndefined();
  });

  it('comes back with the table when something is undone, as far as it is still there', async () => {
    await keepModel(train('five'));
    s().chooseTrain(1);
    s().setTrainType('own-trainfive');
    s().clearTable();
    expect(s().trains).toEqual([]);
    await forgetModel('own-trainfive');
    s().undo();
    // the other train is there again, and nothing is where that one was
    expect(s().trains.map(({ id }) => id)).toEqual([2]);
    expect([...sim.keys()]).toEqual([2]);
  });

  it('stays out of the lists for as long as somebody is at work on it', () => {
    setDraft({ ...thing('draft'), id: 'own-draft' });
    expect(getSceneryDef('own-draft')).toMatchObject({ footprint: { shape: 'rect', w: 60, d: 40 }, height: 30 });
    expect(names()).toEqual([]);
    setDraft(null);
    expect(getSceneryDef('own-draft').height).toBe(6);
  });
});

describe('a model that somebody has been sent', () => {
  it('is taken in, unless it is here already or cannot be read', async () => {
    expect(await takeModels([sent(thing('a')), sent(train('a'))])).toMatchObject({ id: 'own-traina' });
    expect(names().sort()).toEqual(['列车 a', '房子 a']);
    expect(await takeModels([sent(thing('a'))])).toMatchObject({ id: 'own-thinga' });
    expect(said()).toContain('已经有了');
    // a later one takes its place
    await takeModels([sent(thing('a', { name: '新房子', time: 5000 }))]);
    expect(names().sort()).toEqual(['列车 a', '新房子']);
    // and one from before does not
    await takeModels([sent(thing('a', { time: 3000 }))]);
    expect(names()).toContain('新房子');
    expect(await takeModels([new File(['nothing of ours'], '坏的.tsm')])).toBeNull();
    expect(said()).toContain('“坏的.tsm”打不开');
  });

  it('is missed when a table is put up that it stands on', async () => {
    await keepModel(thing('b'));
    await keepModel(train('b'));
    stand('own-thingb');
    const bare = saveOf(s());
    s().chooseTrain(1);
    s().setTrainType('own-trainb');
    const full = saveOf(s());
    s().loadSample('town');
    s().removeTrain(1);
    s().loadSample('eight');
    await forgetModel('own-thingb');
    await forgetModel('own-trainb');
    s().bringIn([{ name: 'a.json', text: serializeFile({ name: '甲', time: 0, data: bare }) }]);
    expect(said()).toContain('1 种自带的场景，你这里没有');
    // it keeps its place on the table, and is there as soon as somebody sends it
    const [last] = s().layout.scenery.slice(-1);
    expect([last.kind, getSceneryDef(last.kind).height]).toEqual(['own-thingb', 6]);
    s().bringIn([{ name: 'b.json', text: serializeFile({ name: '乙', time: 0, data: full }) }]);
    expect(said()).toContain('自带的列车和场景，你这里没有');
    expect(s().trains.map(({ id }) => id)).toEqual([2]);
    await takeModels([sent(thing('b')), sent(train('b'))]);
    expect(getSceneryDef(last.kind).height).toBe(30);
    s().openKept(s().kept.find(({ name }) => name === '乙')!.id);
    expect(said()).toContain('桌面换成了“乙”');
    expect(s().trains[0].spec.type).toBe('own-trainb');
  });
});
