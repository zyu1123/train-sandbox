import type { ThreeEvent } from '@react-three/fiber';
import * as THREE from 'three';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { useStore } from '../app/store';
import { touched } from '../core/terrain/brush';
import { groundOf } from '../core/terrain/ground';
import { pointing } from './crowds';

// nothing is drawn here: that would need a canvas
vi.mock('./drawing/crowd', () => ({ Crowd: class {} }));

const s = () => useStore.getState();
const EYE = new THREE.Vector3(0, 600, 1500);

/** The mouse over a thing at a place on the layout, seen from the south. */
function over(x: number, y: number, z: number): ThreeEvent<PointerEvent> {
  const point = new THREE.Vector3(x, z, -y);
  return { point, ray: new THREE.Ray(EYE, point.clone().sub(EYE).normalize()), object: null, instanceId: 0, stopPropagation: () => {} } as unknown as ThreeEvent<PointerEvent>;
}

/** What is hovered once the mouse has moved there. */
function hovered(x: number, y: number, z: number): string | null {
  useStore.setState({ hovered: null });
  pointing({ owner: () => 'it', has: () => true }, () => true, () => {}).onPointerMove(over(x, y, z));
  return s().hovered;
}

describe('the mouse over things', () => {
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
    let terrain = touched(undefined, { brush: 'raise', size: 2, from: { x: -100, y: 0 }, to: { x: 100, y: 0 }, seconds: 5, start: 0 });
    terrain = touched(terrain, { brush: 'raise', size: 2, from: { x: 100, y: 0 }, to: { x: -100, y: 0 }, seconds: 5, start: 0 });
    useStore.setState({ layout: { ...s().layout, terrain } });
    const top = groundOf(s().layout).at(0, 0);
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
});
