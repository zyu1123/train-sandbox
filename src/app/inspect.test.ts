import { describe, expect, it } from 'vitest';
import { tableOf } from '../core/board';
import { compose, pose } from '../core/math';
import { SAMPLES } from '../core/samples';
import { Stage, Track, placeOn } from '../core/samples/kit';
import { sim } from './fleet';
import { reportOn } from './inspect';
import { shownNow, useStore } from './store';
import { lay } from './testing';

const s = () => useStore.getState();
const kinds = () => reportOn(s()).faults.map(({ kind }) => kind);

describe('what is said about a layout', () => {
  it.each(SAMPLES.map(({ id }) => id))('finds nothing wrong with the sample "%s"', (id) => {
    s().loadSample(id);
    const { faults, real } = reportOn(s());
    expect(faults).toEqual([]);
    // these have two lines that are not joined to each other
    expect(real.map(({ kind }) => kind)).toEqual(['alps', 'hub', 'red-rock'].includes(id) ? ['feeds'] : []);
  });

  it('is asked again once something has changed, and not before', () => {
    s().loadSample('start');
    const before = reportOn(s());
    s().setView('top');
    expect(reportOn(s())).toBe(before);
    useStore.setState({ trains: [], chosen: null });
    s().setMode('build');
    const curve = s().layout.pieces.find(({ def }) => def === 'C280-45')!;
    s().clickPiece(curve.id, 0, 0);
    s().deleteSelected();
    expect(kinds()).toEqual(['gap']);
    s().undo();
    expect(kinds()).toEqual([]);
  });

  it('knows which of the trains does not get round', () => {
    const track = new Track();
    const run = track.line(pose(-280, -177), 'S280*2 L177-60*3 S280*2 L177-60*3');
    const stage = new Stage(track.pieces, 1);
    lay(stage, [{ type: '103', livery: 'yamanote', cars: 3, at: placeOn(run, 1, 270) }, { type: 's500', livery: '', cars: 3, at: placeOn(run, 6, 270) }]);
    expect(reportOn(s()).faults).toMatchObject([{ kind: 'tight', trains: [2], slowly: true, radii: [177], pieces: track.pieces.filter(({ def }) => def === 'C177-60').map(({ id }) => id) }]);
  });

  it('knows a signal from which the track has been taken away', () => {
    const track = new Track();
    const run = track.line(pose(-280, -280), 'S280*2 L280*4 S280*2 L280*4');
    const stage = new Stage(track.pieces, 1);
    stage.signal(run, 1, 100);
    lay(stage, [{ type: '103', livery: 'yamanote', cars: 2, at: placeOn(run, 7, 200) }]);
    expect(kinds()).toEqual([]);
    s().setMode('build');
    s().clickPiece(run.laid[1].piece.id, 0, 0);
    s().deleteSelected();
    expect(reportOn(s()).faults).toMatchObject([{ kind: 'gap', mend: [{ def: 'S280' }] }, { kind: 'dark', signal: stage.items[0].id }]);
  });
});

describe('what is pointed out on the table', () => {
  const what = { key: 'a', pieces: [], spots: [pose()] };
  const pointed = () => shownNow(s())?.key;

  it('is so until it is picked once more, or something else is', () => {
    s().loadSample('start');
    s().toggleDrawer('list');
    s().point(what);
    expect(pointed()).toBe('a');
    s().point({ ...what, key: 'b' });
    expect(pointed()).toBe('b');
    s().point({ ...what, key: 'b' });
    expect(pointed()).toBeUndefined();
  });

  it('is so only as long as its drawer is open and the layout is the same', () => {
    s().loadSample('start');
    s().toggleDrawer('check');
    s().point(what);
    s().toggleDrawer('list');
    expect(pointed()).toBeUndefined();
    s().point(what);
    s().cancel();
    expect(s().drawer).toBeNull();
    expect(pointed()).toBeUndefined();
    // nothing is pointed out without a list to pick it from
    s().point(what);
    expect(s().shown).toBeNull();
    s().toggleDrawer('check');
    s().point(what);
    s().loadSample('town');
    s().toggleDrawer('check');
    expect(pointed()).toBeUndefined();
  });

  it('is looked at from the table, and not from a train', () => {
    s().loadSample('start');
    s().setSeat('beside');
    s().toggleDrawer('list');
    s().point(what);
    expect(s().seat).toBe('table');
  });
});

describe('mending what has been found', () => {
  it('lays all the parts at once, and takes them back at once', () => {
    s().loadSample('start');
    useStore.setState({ trains: [], chosen: null });
    s().setMode('build');
    const { layout } = s();
    const straights = layout.pieces.filter(({ def }) => def === 'S280').slice(0, 2);
    for (const { id } of straights) {
      s().clickPiece(id, 0, 0);
      s().deleteSelected();
    }
    s().toggleDrawer('check');
    for (let left = reportOn(s()).faults.length; left > 0; left--) {
      const [fault] = reportOn(s()).faults;
      expect(fault).toMatchObject({ kind: 'gap', mend: expect.any(Array) });
      const before = s().layout;
      expect(s().layAll('mend' in fault ? fault.mend! : [])).toBe(true);
      s().undo();
      expect(s().layout.pieces).toEqual(before.pieces);
      s().redo();
      expect(reportOn(s()).faults).toHaveLength(left - 1);
    }
    expect(s().topo.freePorts).toEqual([]);
    expect(s().drawer).toBe('check');
  });

  it('pushes the track until two ends meet, with a part between them or without', () => {
    // 4 mm out
    const track = new Track();
    track.line(pose(-280, -317), 'S280 S33*2 L317*4 S70 S280 L317*4');
    const [first, ...others] = track.pieces;
    for (const [pieces, parts] of [[track.pieces, []], [others, ['S280']]] as const) {
      lay(new Stage([...pieces], 1), [{ type: '103', livery: 'yamanote', cars: 1, at: { piece: 's5', path: 0, s: 200 } }]);
      const { layout } = s();
      const [fault, ...more] = reportOn(s()).faults;
      expect(more).toEqual([]);
      if (fault.kind !== 'gap') throw new Error(fault.kind);
      expect(fault.mend?.map(({ def }) => def)).toEqual(parts);
      expect(s().layAll(fault.mend!, fault.track)).toBe(true);
      expect(reportOn(s()).faults).toEqual([]);
      expect(s().layout.pieces).toHaveLength(track.pieces.length);
      expect(s().trains).toHaveLength(1);
      expect(s().layout.pieces.some(({ id }) => id.startsWith('mend'))).toBe(false);
      expect(s().layout.pieces.find(({ id }) => id === first.id)?.def).toBe(parts.length ? undefined : 'S280');
      s().undo();
      expect(s().layout).toBe(layout);
    }
  });

  it('changes no piece for another while a train is on it', () => {
    const track = new Track();
    const { end } = track.line(pose(-700, 0), 'S280*2');
    track.line(compose(end, pose(8, 0)), 'S280*2');
    const mended: boolean[] = [];
    for (const { id } of track.pieces) {
      lay(new Stage([...track.pieces], 1), [{ type: 'ef65', livery: 'blue', cars: 1, at: { piece: id, path: 0, s: 200 } }]);
      const { layout, trains } = s();
      const [fault] = reportOn(s()).faults;
      if (fault.kind !== 'gap') throw new Error(fault.kind);
      const goes = !fault.track!.some((one) => one.id === id);
      expect(sim.get(1)!.at.route.map(({ piece }) => piece)).toEqual([id]);
      expect(s().layAll(fault.mend!, fault.track)).toBe(!goes);
      expect(s().layout === layout).toBe(goes);
      expect(s().trains).toBe(trains);
      if (goes) expect(s().toast?.text).toBe('列车正在要换掉的那段轨道上，先把车开走或收回');
      mended.push(!goes);
    }
    expect(mended.filter((did) => !did)).toHaveLength(1);
  });

  it('lays nothing where there is something by now', () => {
    s().loadSample('start');
    const { layout } = s();
    const [{ def, pose: there }] = layout.pieces;
    expect(s().layAll([{ def, pose: there }])).toBe(false);
    expect(s().layout).toBe(layout);
    expect(s().toast?.text).toBe('这里已经放不下了');
  });

  it('says again what room there is once the table is of another size', () => {
    const track = new Track();
    track.line(pose(-140, 0), 'S140*2');
    const stage = new Stage(track.pieces, 1, { board: tableOf(900, 600) });
    lay(stage, [{ type: '103', livery: 'yamanote', cars: 1, at: { piece: 's2', path: 0, s: 100 } }]);
    const cures = () => reportOn(s()).faults.map((fault) => 'mend' in fault && !!fault.mend);
    expect(cures()).toEqual([true, true]);
    // the track is the same, but now it ends at the very edge
    useStore.setState({ layout: { ...s().layout, board: { west: -150, east: 750, south: -300, north: 300 } } });
    expect(cures().sort()).toEqual([false, true]);
  });
});
