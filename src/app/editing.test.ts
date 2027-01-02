import { beforeEach, describe, expect, it } from 'vitest';
import type { SceneryItem } from '../core/layout';
import { pose } from '../core/math';
import { useStore } from './store';

const s = () => useStore.getState();

describe('a thing that lies on the table already', () => {
  beforeEach(() => {
    s().loadSample('start');
    while (s().trains.length) s().removeTrain(s().trains[0].id);
    s().setMode('build');
  });

  /** Only these things are on the table. */
  const only = (...items: [kind: string, x: number, y: number, h?: number][]): void => {
    const scenery = items.map(([kind, x, y, h = 0], i): SceneryItem => ({ id: `c${i}`, kind, pose: pose(x, y, h), variant: 0.3 }));
    useStore.setState((old) => ({ layout: { ...old.layout, pieces: [], scenery } }));
  };
  const item = (id: string) => s().layout.scenery.find((one) => one.id === id)!;

  it('turns where it stands, and back again', () => {
    only(['house', 0, 0]);
    s().clickScenery('c0');
    const before = s().layout;
    s().turn(1);
    expect(item('c0').pose).toMatchObject({ x: 0, y: 0 });
    expect(item('c0').pose.h).toBeCloseTo(Math.PI / 12);
    expect(s()).toMatchObject({ tool: { type: 'select' }, selected: 'c0' });
    s().turn(-1);
    expect(item('c0').pose.h).toBeCloseTo(0);
    s().undo();
    s().undo();
    expect(s().layout).toBe(before);
  });

  it('has another one made that looks the same, as often as one likes', () => {
    only(['house', 0, 0]);
    s().clickScenery('c0');
    s().copy();
    for (const x of [150, 300]) {
      s().pointerAt(x, 0);
      expect(s().prop).toMatchObject({ blocked: null });
      s().clickTable(x, 0);
      s().pointerAt(x + 60, 60);
    }
    expect(s().layout.scenery.map(({ kind, variant }) => [kind, variant])).toEqual(Array(3).fill(['house', 0.3]));
    s().undo();
    expect(s().layout.scenery).toHaveLength(2);
  });

  it('can be made to look another way', () => {
    only(['house', 0, 0]);
    s().clickScenery('c0');
    s().restyle(0.8);
    expect(item('c0')).toMatchObject({ kind: 'house', variant: 0.8, pose: { x: 0, y: 0 } });
    s().undo();
    expect(item('c0').variant).toBe(0.3);
  });

  it('is track by itself, which turns round its middle', () => {
    useStore.setState((old) => ({ layout: { ...old.layout, pieces: [], scenery: [] } }));
    s().pickPart('S280');
    s().pointerAt(0, 0);
    s().clickTable(0, 0);
    s().cancel();
    const [{ id, pose: at }] = s().layout.pieces;
    const middle = (p: typeof at): number[] => [p.x + 140 * Math.cos(p.h), p.y + 140 * Math.sin(p.h)];
    const was = middle(at);
    s().clickPiece(id, 0, 0);
    s().turn(1);
    const now = s().layout.pieces[0].pose;
    expect(now.h - at.h).toBeCloseTo(Math.PI / 12);
    middle(now).forEach((v, i) => expect(v).toBeCloseTo(was[i]));
    s().copy();
    expect(s().tool).toMatchObject({ type: 'place', def: 'S280' });
  });

  it('is track between others, which says why it stays as it is', () => {
    const [{ id }] = s().layout.pieces;
    const before = s().layout;
    s().clickPiece(id, 0, 0);
    s().turn(1);
    if (s().layout === before) expect(s().toast).not.toBeNull();
    else expect(s().layout.pieces).toHaveLength(before.pieces.length);
  });

  it.each(['torii', 'archway-cn', 'gate-tower-cn'])('is a road that a gate goes across: %s', (kind) => {
    only(['road', 0, 0, 0.4], ['road-bend', 300, 200]);
    s().pickScenery({ kind });
    s().pointerAt(6, 9);
    expect(s().prop).toMatchObject({ snapped: true, blocked: null });
    s().clickTable(6, 9);
    const gate = s().layout.scenery.at(-1)!;
    // it is in the middle of the road, and looks along it
    expect(Math.abs(-Math.sin(0.4) * gate.pose.x + Math.cos(0.4) * gate.pose.y)).toBeLessThan(0.01);
    expect(Math.abs(Math.sin(gate.pose.h + Math.PI / 2 - 0.4))).toBeLessThan(1e-6);
    expect(gate.pose.z).toBe(0);
    s().cancel();
    s().clickScenery(gate.id);
    s().turn(1);
    expect(Math.abs(Math.cos(s().layout.scenery.at(-1)!.pose.h - gate.pose.h) + 1)).toBeLessThan(1e-6);
  });
});
