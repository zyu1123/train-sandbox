import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { Tiles, patchOf } from './tiles';

const SPAN = new THREE.Vector2(1, 0.5);

describe('which lamps a part of the picture asks', () => {
  it('asks a lamp only where it can be seen to do anything', () => {
    const tiles = new Tiles();
    const middle = patchOf(new THREE.Vector3(0, 0, -100), 10, SPAN)!;
    for (const n of [0, 31, 32, 47]) tiles.mark(middle, n, 1);
    tiles.mark(middle, 5, 0);
    expect(tiles.asked(0.5, 0.5)).toEqual([1, 4]);
    expect(tiles.asked(0.1, 0.5)).toEqual([0, 0]);
    expect(tiles.asked(0.5, 0.9)).toEqual([0, 0]);
    tiles.clear();
    expect(tiles.asked(0.5, 0.5)).toEqual([0, 0]);
    tiles.dispose();
  });

  it('has the whole of a ball in its patch, wherever that is', () => {
    const [at, r] = [new THREE.Vector3(30, -12, -80), 15];
    const { left, right, low, high } = patchOf(at, r, SPAN)!;
    for (let i = 0; i < 500; i++) {
      const on = new THREE.Vector3().setFromSphericalCoords(r, (i / 500) * Math.PI, i * 2.4).add(at);
      const [x, y] = [0.5 + (0.5 * on.x) / -on.z / SPAN.x, 0.5 + (0.5 * on.y) / -on.z / SPAN.y];
      expect(x >= left && x <= right && y >= low && y <= high).toBe(true);
    }
  });

  it('leaves out what is behind the camera or beside the picture, and asks everywhere about what is round it', () => {
    expect(patchOf(new THREE.Vector3(0, 0, 50), 10, SPAN)).toBeNull();
    expect(patchOf(new THREE.Vector3(500, 0, -100), 10, SPAN)).toBeNull();
    expect(patchOf(new THREE.Vector3(0, 0, 5), 10, SPAN)).toEqual({ left: 0, right: 1, low: 0, high: 1 });
  });
});
