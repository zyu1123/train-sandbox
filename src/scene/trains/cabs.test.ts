import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { TRAINS, trainType } from '../../data/trains';
import { cabOf, saloonOf } from './cabs';

describe('the places inside a train', () => {
  it('has a cab for every type, inside the vehicle that it says', () => {
    for (const type of TRAINS) {
      const units = type.units(type.cars.usual);
      const { seats, inside, hand, vehicle = 0 } = cabOf(type, units[0]);
      const unit = units[vehicle];
      for (const [x, y, z] of seats) {
        expect(Math.abs(x), type.id).toBeLessThan(unit.length / 2);
        expect(y, type.id).toBeGreaterThan(15);
        expect(y, type.id).toBeLessThan(27);
        expect(Math.abs(z), type.id).toBeLessThan(9);
      }
      // steam engines have no speedometer that moves
      expect(!!hand, type.id).toBe(!/steam|蒸汽/.test(type.family) && !['d51', 'c62', 'tsubame'].includes(type.id));
      if (!inside) continue;
      const box = new THREE.Box3().setFromObject(inside);
      expect(box.isEmpty(), type.id).toBe(false);
      expect(box.max.x, type.id).toBeLessThan(unit.length / 2 + 4);
    }
  });

  it('has a saloon in the coaches of the Rheingold only, the first class before the second', () => {
    const type = trainType('ivh');
    const units = type.units(7);
    expect(units[saloonOf(type, units)!.vehicle].model).toBe('a');
    const short = type.units(4);
    expect(short[saloonOf(type, short)!.vehicle].model).toBe('b');
    expect(saloonOf(type, type.units(3))).toBeNull();
    for (const other of TRAINS) if (!other.saloons) expect(saloonOf(other, other.units(other.cars.usual))).toBeNull();
  });

  it('seats people between the walls of a saloon, on both sides of its aisle', () => {
    const type = trainType('ivh');
    for (const count of [4, 7]) {
      const { seats, aisle } = saloonOf(type, type.units(count))!.room;
      // the chairs that somebody sits in already are not among them
      for (const side of [1, -1]) expect(seats.some(([, , z]) => z * side > 0)).toBe(true);
      expect(seats.length).toBeGreaterThan(5);
      for (const [x] of seats) {
        expect(x).toBeGreaterThan(aisle!.from);
        expect(x).toBeLessThan(aisle!.to);
      }
    }
  });
});
