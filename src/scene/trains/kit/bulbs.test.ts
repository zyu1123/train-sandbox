import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { turnTo, warmUp } from './bulbs';

describe('a lamp that is turned on', () => {
  const lamp = (bulb: boolean) => {
    const [body, one] = [new THREE.Group(), new THREE.Object3D()];
    body.add(one);
    const seen: number[] = [];
    const turn = (on: boolean): void => turnTo(one, on, bulb, (power) => seen.push(power));
    return { body, one, seen, turn };
  };

  it('takes a moment if it is a bulb, and another to go out', () => {
    const { body, one, turn } = lamp(true);
    turn(false);
    turn(true);
    expect(one.userData.power).toBe(0);
    expect(warmUp(body, 0.1)).toBe(true);
    expect(one.userData.power).toBeGreaterThan(0.2);
    expect(one.userData.power).toBeLessThan(0.8);
    warmUp(body, 0.5);
    expect(one.userData.power).toBe(1);
    expect(warmUp(body, 0.1)).toBe(false);
    turn(false);
    expect(one.userData.power).toBe(1);
    warmUp(body, 1);
    expect(one.userData.power).toBe(0);
  });

  it('is there at once if it is not, and when it is seen for the first time', () => {
    const diode = lamp(false);
    diode.turn(false);
    diode.turn(true);
    expect(diode.seen).toEqual([0, 1]);
    const bulb = lamp(true);
    bulb.turn(true);
    expect(bulb.seen).toEqual([1]);
    expect(warmUp(bulb.body, 0.1)).toBe(false);
  });
});
