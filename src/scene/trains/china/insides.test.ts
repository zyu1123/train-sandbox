import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { COACH_MODELS } from '../../../data/trains/china/coaches';
import { cabinLight, extrasOf, trainType } from '../../../data/trains';
import { HARD_SEAT as H, PLACES, isTaken } from '../../../data/trains/hardseat';
import { LAMPS } from '../../drawing/ink';
import { saloonOf } from '../cabs';
import { cutOut } from '../kit/solids';
import { ROOMS, seatsBehind } from './coaches';

describe('the coaches that one can look into', () => {
  const types = ['rm', 'df4bk', 'hxd3d', 'df11', 'ss8', 'ss9', 'df11g'].map(trainType);

  it('are all that people travel in, and each has somewhere to sit', () => {
    for (const type of types) {
      const units = type.units(type.goods!.engine.length + COACH_MODELS.length, COACH_MODELS);
      const open = units.filter(({ model }) => type.saloons!.includes(model));
      expect(open.length, type.id).toBe(units.filter(({ model }) => /-(seat|sleeper|soft|diner)/.test(model)).length);
      for (const { model } of open) expect(seatsBehind(model)!.seats.length, `${type.id} ${model}`).toBeGreaterThan(2);
      expect(saloonOf(type, units), type.id).not.toBeNull();
      expect(extrasOf(type), type.id).toContain('folk');
    }
  });

  it('have no more lamps than a room can, and places between the walls', () => {
    for (const { name, lamps, places } of ROOMS) {
      expect(lamps.length, name).toBeLessThanOrEqual(LAMPS);
      for (const [x, , z] of places.seats) {
        expect(Math.abs(z), name).toBeLessThan(H.within - 1);
        expect(Math.abs(x), name).toBeLessThan(60);
      }
    }
    for (const z of PLACES) expect(Math.abs(z)).toBeLessThan(H.within - 1);
  });

  it('can be had with all that only drawn, for less work', () => {
    expect(cabinLight(trainType('hxd3d'), 'green25-seat', true)!.seats).toBe(true);
    expect(cabinLight(trainType('hxd3d'), 'green25-seat')!.seats).toBeUndefined();
  });

  it('are neither empty nor full', () => {
    let count = 0;
    for (let bay = 0; bay < H.bays; bay++) for (const bench of [0, 1]) PLACES.forEach((_, place) => void (count += +isTaken(bay, bench, place)));
    expect(count).toBeGreaterThan(30);
    expect(count).toBeLessThan(70);
  });
});

describe('a hole in a skin', () => {
  it('takes away as much as its outline holds, and nothing else', () => {
    const area = (g: THREE.BufferGeometry): number => {
      const p = g.attributes.position;
      let sum = 0;
      for (let i = 0; i < p.count; i += 3) {
        const [a, b, c] = [0, 1, 2].map((k) => new THREE.Vector3().fromBufferAttribute(p, i + k));
        sum += b.sub(a).cross(c.sub(a)).length() / 2;
      }
      return sum;
    };
    const flat = new THREE.PlaneGeometry(10, 10, 7, 7);
    // an outline that is not convex, whichever way round it runs
    const line = [[-3, -3], [3, -3], [3, 3], [0, 0], [-3, 3]] as const;
    for (const outline of [line, [...line].reverse()]) {
      const cut = cutOut(flat, outline, (x, y) => [x, y], () => true);
      expect(area(cut)).toBeCloseTo(100 - 27, 3);
      expect(cut.attributes.uv.count).toBe(cut.attributes.position.count);
    }
    expect(area(cutOut(flat, line, (x, y) => [x, y], () => false))).toBeCloseTo(100, 3);
  });
});
