import type { ThreeEvent } from '@react-three/fiber';
import * as THREE from 'three';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { useStore } from '../app/store';
import { touched } from '../core/terrain/brush';
import { groundOf } from '../core/terrain/ground';
import { pointing } from './crowds';
import { presses } from './presses';

// nothing is drawn here: that would need a canvas
vi.mock('./drawing/crowd', () => ({ Crowd: class {} }));

const s = () => useStore.getState();
const EYE = new THREE.Vector3(0, 600, 1500);

/** The mouse over a thing at a place on the layout, seen from the south. */
function over(x: number, y: number, z: number): ThreeEvent<PointerEvent> {
  const point = new THREE.Vector3(x, z, -y);
  return { point, ray: new THREE.Ray(EYE, point.clone().sub(EYE).normalize()), object: null, instanceId: 0, stopPropagation: () => {} } as unknown as ThreeEvent<PointerEvent>;
}

/** What is hovered once the mouse has moved there, if the edge of its pit is so high. */
function hovered(x: number, y: number, z: number, edge?: number): string | null {
  useStore.setState({ hovered: null });
  pointing({ owner: () => 'it', has: () => true }, () => true, () => {}, edge === undefined ? undefined : () => edge).onPointerMove(over(x, y, z));
  return s().hovered;
}

describe('the mouse pressed on things', () => {
  const clicks: string[] = [];
  const { onPointerDown, onClick } = pointing({ owner: () => 'it', has: () => true }, () => true, (id) => clicks.push(id));
  const click = { ...over(0, 0, 0), delta: 0 } as unknown as ThreeEvent<MouseEvent>;

  beforeEach(() => {
    s().clearTable();
    clicks.length = 0;
  });

  it('is told to whoever has a use for that, and to nobody after them', () => {
    const told: (string | null)[] = [];
    const leave = presses.take((id) => told.push(id));
    onPointerDown(over(0, 0, 0));
    presses.tell(null, over(0, 0, 0));
    expect(told).toEqual(['it', null]);
    // the next one is there before this one has gone
    const others: (string | null)[] = [];
    const leaveToo = presses.take((id) => others.push(id));
    leave();
    onPointerDown(over(0, 0, 0));
    leaveToo();
    onPointerDown(over(0, 0, 0));
    expect([told.length, others]).toEqual([2, ['it']]);
  });

  it('is a click if nothing else has come of it', () => {
    onPointerDown(over(0, 0, 0));
    onClick(click);
    onPointerDown(over(0, 0, 0));
    presses.spend();
    onClick(click);
    expect(clicks).toEqual(['it']);
    onPointerDown(over(0, 0, 0));
    onClick(click);
    onClick({ ...click, delta: 9 });
    expect(clicks).toEqual(['it', 'it']);
  });
});

describe('the mouse over things', () => {
  /** A hill in the middle of the table, from so far to the west of that to as far to the east. */
  function pileUp(seconds: number): number {
    let terrain = touched(undefined, { brush: 'raise', size: 2, from: { x: -100, y: 0 }, to: { x: 100, y: 0 }, seconds, start: 0 });
    terrain = touched(terrain, { brush: 'raise', size: 2, from: { x: 100, y: 0 }, to: { x: -100, y: 0 }, seconds, start: 0 });
    useStore.setState({ layout: { ...s().layout, terrain } });
    return groundOf(s().layout).at(0, 0);
  }
  /** The same with a level top, which is so high. */
  function plateau(): number {
    let { terrain } = s().layout;
    for (let i = 0; i < 40; i++) terrain = touched(terrain, { brush: 'level', size: 2, from: { x: -60, y: 0 }, to: { x: 60, y: 0 }, seconds: 0.5, start: 40 });
    useStore.setState({ layout: { ...s().layout, terrain } });
    return groundOf(s().layout).at(0, 0);
  }

  beforeEach(() => {
    s().loadSample('start');
    s().clearTable();
    s().setMode('build');
  });

  it('is over anything on a table that is level', () => {
    expect(hovered(0, 200, 10)).toBe('it');
    expect(hovered(0, 200, -5)).toBe('it');
  });

  it('is not over what is behind a hill, but over what is on it', () => {
    const top = pileUp(5);
    expect(top).toBeGreaterThan(100);
    expect(hovered(0, 300, 10)).toBeNull();
    expect(hovered(0, -300, 10)).toBe('it');
    expect(hovered(0, 0, top + 10)).toBe('it');
    // what lies in it shows through as long as somebody builds
    expect(hovered(0, 0, 5)).toBe('it');
    s().setMode('run');
    expect(hovered(0, 0, 5)).toBeNull();
    expect(hovered(0, 0, top + 10)).toBe('it');
  });

  it('may be over the bottom of a pit, on a hill as well if that is where its edge is', () => {
    s().setMode('run');
    expect(hovered(0, 0, -8, 0)).toBe('it');
    const top = plateau();
    expect(top).toBeGreaterThan(20);
    expect(hovered(0, 0, top - 8)).toBeNull();
    expect(hovered(0, 0, top - 8, top)).toBe('it');
    // but not through the hill before it
    expect(hovered(0, 145, -8, 0)).toBeNull();
  });
});
