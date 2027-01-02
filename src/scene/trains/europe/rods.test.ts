import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { IVH } from './ivh';

/** Nothing but the names of what moves, without any shapes. */
function bare(): THREE.Group {
  const named = (name: string): THREE.Object3D => Object.assign(new THREE.Object3D(), { name });
  const both = ['wheel:0', 'wheel:1', 'wheel:2', 'coupling', 'main', 'cross', 'eccentric', 'link', 'lever', 'valve', 'inner-main', 'inner-cross'];
  return new THREE.Group().add(named('inner-axle'), ...both.flatMap((name) => [named(`${name}:1`), named(`${name}:-1`)]));
}

const [WHEEL, CRANK, ROD] = [6.56, 2.125, 13];

describe('the four rods of the IV h', () => {
  const engine = bare();
  const move = IVH.gear!('engine', engine)!;
  const part = (name: string): THREE.Object3D => engine.getObjectByName(name)!;
  const [first, second] = IVH.axles!('engine');
  /** One end of a rod, in front if `end` is 1. */
  const endOf = (rod: THREE.Object3D, long: number, end: 1 | -1) => [rod.position.x + (end * long * Math.cos(rod.rotation.z)) / 2, rod.position.y + (end * long * Math.sin(rod.rotation.z)) / 2];

  it('are two on the first axle, between the frames, and two on the second', () => {
    for (let way = 0; way < 2 * Math.PI * WHEEL; way += 1.7) {
      move(way);
      for (const side of [1, -1]) {
        const [inner, outer] = [part(`inner-main:${side}`), part(`main:${side}`)];
        const [x, y] = endOf(inner, ROD, -1);
        const [ox, oy] = endOf(outer, 19.3, -1);
        expect(Math.hypot(x - first, y - WHEEL)).toBeCloseTo(CRANK, 4);
        expect(Math.hypot(ox - second, oy - WHEEL)).toBeCloseTo(CRANK, 4);
        // the one pulls while the other pushes
        expect([x - first + ox - second, y + oy - 2 * WHEEL].map(Math.abs).every((off) => off < 1e-4)).toBe(true);
        expect(Math.abs(inner.position.z)).toBeLessThan(2);
        const [hx, hy] = endOf(inner, ROD, 1);
        expect([part(`inner-cross:${side}`).position.x, part(`inner-cross:${side}`).position.y]).toEqual([expect.closeTo(hx, 4), expect.closeTo(hy, 4)]);
        // the crosshead stays on the slope of its cylinder
        expect(hy).toBeCloseTo(WHEEL + (side > 0 ? 0.8 : 0) + 0.068 * (hx - first), 4);
      }
    }
  });
});
