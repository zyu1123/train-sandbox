import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { BOARD } from '../../core/board';
import type { Layout } from '../../core/layout';
import { touched } from '../../core/terrain/brush';
import { Ground } from '../../core/terrain/ground';
import { landmarks } from './framing';
import { offTable, overHills } from './hills';

const spot = { x: 300, y: 100 };
const hill = touched(undefined, { brush: 'raise', size: 2, from: spot, to: spot, seconds: 4, start: 0 });
const table = (terrain?: Layout['terrain']): Layout => ({ board: BOARD, pieces: [], scenery: [], terrain });

describe('a camera at a hill', () => {
  it('goes where it likes as long as there is none', () => {
    expect(overHills(new Ground(table()), new THREE.Vector3(300, 1, -100))).toBe(0);
    expect(overHills(new Ground(table(hill)), new THREE.Vector3(-600, 1, 0))).toBe(0);
  });

  it('is lifted over it, and the nearer it comes the more', () => {
    const ground = new Ground(table(hill));
    const top = ground.at(300, 100);
    expect(top).toBeGreaterThan(90);
    expect(20 + overHills(ground, new THREE.Vector3(300, 20, -100))).toBeGreaterThanOrEqual(top + 60);
    expect(overHills(ground, new THREE.Vector3(300, 400, -100))).toBe(0);
    let last = 0;
    for (let x = -60; x <= 300; x += 10) {
      const lift = overHills(ground, new THREE.Vector3(x, 0, -100));
      // it does not jump
      expect(Math.abs(lift - last)).toBeLessThan(45);
      last = lift;
    }
    expect(last).toBeGreaterThan(top);
  });

  it('stays above the table when it looks level or upwards', () => {
    expect(offTable(300)).toBe(0);
    for (const y of [5, 0, -800]) expect(y + offTable(y)).toBe(12);
  });

  it('has its top in the picture', () => {
    const house = { id: 'h', kind: 'house', pose: { x: -200, y: 0, z: 0, h: 0 }, variant: 0 };
    const [before, now] = [undefined, hill].map((terrain) => new THREE.Box3().setFromPoints(landmarks({ ...table(terrain), scenery: [house] })));
    expect(before.max.x).toBeLessThan(0);
    expect(now.max.x).toBeGreaterThan(350);
    expect(now.max.y).toBeGreaterThan(90);
    // with nothing else on it, all of the table is looked at
    expect(new THREE.Box3().setFromPoints(landmarks(table(hill))).min.x).toBe(BOARD.west);
  });
});
