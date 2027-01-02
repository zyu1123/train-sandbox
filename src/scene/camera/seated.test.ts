import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import type { Room } from '../trains/cabs';
import { Seated } from './seated';
import type { Course } from './steering';

const SALOON: Room = { seats: [[0, 15, 6], [0, 15, -6], [20, 15, 6], [20, 15, -6]], aisle: { y: 18, from: -30, to: 30 }, pitch: -0.1, yaw: 0.2 };
const CAB: Room = { seats: [[10, 17, -4], [10, 17, 4]], lean: 2, pitch: 0 };
const keys = (course: Partial<Course>): Course => ({ ahead: 0, aside: 0, round: 0, nearer: 0, ...course });
const hold = (gaze: Seated, course: Partial<Course>, seconds: number): void => {
  for (let t = 0; t < seconds; t += 0.02) gaze.step(keys(course), 0.02);
};
const rest = (gaze: Seated): void => {
  for (let i = 0; i < 200 && gaze.step(null, 0.02); i++);
};

describe('looking out of a train', () => {
  it('sees along the vehicle, and turns with it', () => {
    const camera = new THREE.PerspectiveCamera();
    const target = new THREE.Vector3();
    const gaze = new Seated(CAB);
    gaze.through(camera, new THREE.Matrix4(), target);
    expect(camera.position.toArray()).toEqual([10, 17, -4]);
    const way = target.clone().sub(camera.position).normalize();
    expect(way.x).toBeCloseTo(1);
    // the vehicle has turned to the left, which is towards -z
    gaze.through(camera, new THREE.Matrix4().makeRotationY(Math.PI / 2), target);
    expect(target.clone().sub(camera.position).normalize().z).toBeCloseTo(-1);
  });

  it('looks towards its own window at first', () => {
    expect(new Seated(SALOON).yaw).toBeLessThan(0); // the seat is on the right
  });

  it('leans no further than one can in a cab, and changes seats there', () => {
    const gaze = new Seated(CAB);
    hold(gaze, { ahead: 1 }, 5);
    rest(gaze);
    expect(gaze.at.x).toBeCloseTo(12, 1);
    hold(gaze, { aside: 1 }, 0.1);
    rest(gaze);
    expect(gaze.at.z).toBeCloseTo(4, 1);
    hold(gaze, { aside: 1 }, 0.1);
    rest(gaze);
    expect(gaze.at.z).toBeCloseTo(4, 1);
  });

  it('walks along the aisle of a coach as far as its walls, and sits down at the nearest window', () => {
    const gaze = new Seated(SALOON);
    hold(gaze, { ahead: 1 }, 2);
    rest(gaze);
    expect(gaze.at.y).toBeCloseTo(18, 1);
    expect(gaze.at.z).toBeCloseTo(0, 1);
    hold(gaze, { aside: -1 }, 0.1);
    rest(gaze);
    expect(gaze.at.toArray().map(Math.round)).toEqual([20, 15, -6]);
    hold(gaze, { ahead: 1 }, 8);
    rest(gaze);
    expect(gaze.at.x).toBeCloseTo(30, 1);
  });

  it('cannot look over its own head', () => {
    const gaze = new Seated(CAB);
    gaze.turn(0, 9);
    expect(gaze.pitch).toBeLessThan(Math.PI / 2);
    gaze.widen(100);
    expect(gaze.fov).toBeLessThan(90);
  });

  it('goes on looking the same way from the next vehicle', () => {
    const before = new Seated(SALOON);
    [before.yaw, before.pitch] = [0.7, -0.2];
    const after = new Seated(SALOON);
    after.like(before, -1, true);
    expect([after.yaw, after.pitch, after.fov]).toEqual([0.7, -0.2, before.fov]);
    expect(after.at.z).toBeLessThan(0);
    after.like(before, 1, true);
    expect(after.at.z).toBeGreaterThan(0);
  });

  it('goes back instead of taking a wider lens where there is room for it, and comes in again the same way', () => {
    const gaze = new Seated({ seats: [[0, 12, 1]], lean: 10, pitch: 0, fov: 40, free: true });
    gaze.widen(3);
    expect([gaze.fov, gaze.back]).toEqual([40, 3]);
    gaze.widen(1 / 3);
    expect(gaze.back).toBeCloseTo(1);
    gaze.widen(0.5);
    expect([gaze.fov, gaze.back]).toEqual([20, 1]);
  });
});
