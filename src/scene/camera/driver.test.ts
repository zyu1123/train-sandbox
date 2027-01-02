import * as THREE from 'three';
import { afterEach, describe, expect, it } from 'vitest';
import { sim, unitsOf } from '../../app/fleet';
import { chosenTrain, useStore } from '../../app/store';
import { drive, lay, moving, pass } from '../../app/testing';
import { normAngle, pose } from '../../core/math';
import { Stage, Track } from '../../core/samples/kit';
import { carPoses } from '../../core/train';
import { trainType } from '../../data/trains';
import { running } from '../fleet/running';
import { Driver } from './driver';
import type { Course } from './steering';

const DEG = Math.PI / 180;
const FRAME = 1 / 60;
/** The keys that turn the head to the right, to the left and not at all. */
const [RIGHT, LEFT, NONE]: (Course | null)[] = [{ ahead: 0, aside: 1, round: 0, nearer: 0 }, { ahead: 0, aside: -1, round: 0, nearer: 0 }, null];
/** As wide as a usual window is, in heights, and as one that is a good deal wider. */
const WINDOWS = [16 / 9, 21 / 9];

/** A train on a line that goes straight on and then round to the left, and somebody at its front window. */
function aboard(type: string, cars: number, wide = WINDOWS[0]) {
  const track = new Track();
  track.line(pose(0, 0, 0), 'S280*8 L280*4 S280*4');
  lay(new Stage(track.pieces, 1), [{ type, livery: trainType(type).liveries[0].id, cars, at: { piece: 's8', path: 0, s: 100 } }]);
  const { id } = chosenTrain(useStore.getState())!;
  const [camera, target] = [new THREE.PerspectiveCamera(18, wide, 40, 60000), new THREE.Vector3()];
  const driver = new Driver();
  const page = Object.assign(new EventTarget(), { clientHeight: 900 });
  driver.sit(page as unknown as HTMLElement, () => undefined);

  /** Puts the cars where the train is now, as they are drawn. */
  const draw = (leans?: number[]) => {
    const { spec } = chosenTrain(useStore.getState())!;
    const units = unitsOf(spec);
    const poses = carPoses(useStore.getState().topo, moving(id).at, units, trainType(type).gap);
    running.set(id, { spec, units, poses, leans: leans ?? units.map(() => 0), travelled: 0, axles: [], model: { bodyOf: () => new THREE.Object3D(), enter: () => undefined } });
    return { units, poses };
  };
  /** Looks for so long, and tells whether the picture would go on changing. */
  const look = (course: Course | null, seconds = FRAME): boolean => {
    let goesOn = false;
    for (let i = 0; i < Math.round(seconds / FRAME); i++) goesOn = driver.look(camera, target, course, FRAME);
    camera.updateMatrixWorld();
    return goesOn;
  };
  /** How far to the right of the way that the first car faces somebody looks, and how far up, in degrees. */
  const looks = (car = 0) => {
    const { x, y, z } = target.clone().sub(camera.position).normalize();
    return { right: normAngle(running.get(id)!.poses[car].body.h - Math.atan2(-z, x)) / DEG, up: Math.asin(y) / DEG };
  };
  /** Turns the head so far to the right, and lets go of the keys. */
  const turnTo = (degrees: number): void => {
    look(NONE, 1);
    look({ ahead: 0, aside: Math.sign(degrees) * 0.5, round: 0, nearer: 0 }, (Math.abs(degrees) * DEG) / 0.65);
    look(NONE, 1);
  };
  /** Is that spot in the picture? It is given from the middle of a car: forwards, to its right, and up from the rails. */
  const sees = (car: number, on: number, right: number, up: number): boolean => {
    const { x, y, z, h } = running.get(id)!.poses[car].body;
    const at = new THREE.Vector3(x + Math.cos(h) * on + Math.sin(h) * right, z + up, -(y + Math.sin(h) * on - Math.cos(h) * right)).project(camera);
    return Math.abs(at.x) < 1 && Math.abs(at.y) < 1 && Math.abs(at.z) < 1;
  };
  return { id, camera, target, driver, draw, look, looks, turnTo, sees };
}

afterEach(() => {
  running.clear();
  sim.clear();
});

describe('somebody at the front window of a train', () => {
  it('sits right in front of it, and looks straight ahead and a little down at the track', () => {
    const { camera, draw, look, looks, id } = aboard('103', 4);
    const { units, poses } = draw();
    expect(look(NONE)).toBe(false);
    expect(camera).toMatchObject({ fov: 50, near: 2 });
    expect(camera.position.x - poses[0].body.x).toBeCloseTo(units[0].length / 2 + 2, 6);
    expect(camera.position.z).toBeCloseTo(-poses[0].body.y, 6);
    expect(looks().right).toBeCloseTo(0, 6);
    expect(looks().up).toBeCloseTo(-4.86, 1);
    running.delete(id);
    expect(look(NONE)).toBe(false);
  });

  it.each(WINDOWS)('does not have the train in the picture while they look out at the side, in a window %f times as wide as high', (wide) => {
    for (const type of ['103', 'd51', 'e5', 'enoden300']) {
      const { draw, turnTo, looks, sees } = aboard(type, trainType(type).cars.usual, wide);
      const [{ length, width }] = draw().units;
      for (const degrees of [30, 60, 90, 110, -45, -90, -110]) {
        turnTo(0);
        turnTo(degrees - looks().right);
        expect(looks().right, type).toBeCloseTo(degrees, 0);
        for (const side of [-1, 1]) for (const up of [3, 10, 17, 24]) for (const back of [0, 1, 4, 15, 60]) expect(sees(0, length / 2 - back, (side * width) / 2, up), `${type} at ${degrees}, ${back} back`).toBe(false);
      }
    }
  });

  it('looks back along the train from beside it', () => {
    const { camera, draw, look, looks, sees } = aboard('103', 6);
    const { units, poses } = draw();
    // with the key held it goes on, although the head turns no further
    expect(look(LEFT, 4)).toBe(true);
    expect(look(NONE, 1)).toBe(false);
    expect(looks().right).toBeCloseTo(-160.4, 0);
    // to the left is the way that y grows
    const aside = -camera.position.z - poses[0].body.y;
    expect(aside).toBeGreaterThan(units[0].width / 2 + 1);
    expect(aside).toBeLessThan(units[0].width / 2 + 2);
    for (const car of [0, 3, 5]) expect(sees(car, -units[car].length / 2, -units[car].width / 2, 15)).toBe(true);
    look(RIGHT, 8);
    look(NONE, 1);
    expect(-camera.position.z - poses[0].body.y).toBeCloseTo(-aside, 6);
  });

  it('goes on looking out at the same side of the train all the way round a curve', () => {
    const { id, draw, look, looks, turnTo } = aboard('103', 4);
    draw();
    turnTo(90);
    drive(id, 0.6);
    let bends = 0;
    for (let i = 0; i < 90; i++) {
      pass(0.1);
      draw();
      look(NONE, 0.1);
      const { body, bogies } = running.get(id)!.poses[0];
      if (Math.abs(normAngle(bogies[0].h - body.h)) > 3 * DEG) bends++;
      expect(Math.abs(looks().right - 90)).toBeLessThan(6);
    }
    expect(bends).toBeGreaterThan(10);
  });

  it('sees the same side of the table from the other end of the train, and that at once', () => {
    const { id, draw, look, looks, turnTo, camera } = aboard('103', 4);
    const { poses } = draw();
    turnTo(70);
    const before = camera.position.clone();
    drive(id, 0, -1);
    look(NONE);
    expect(camera.position.x).toBeLessThan(poses[3].body.x);
    expect(before.x).toBeGreaterThan(poses[0].body.x);
    // it goes to the west now, and out at the right was the south
    expect(looks(3).right).toBeCloseTo(110, 0);
    expect(Math.sign(camera.position.z + poses[3].body.y)).toBe(Math.sign(before.z + poses[0].body.y));
  });

  it('has the land tilt as the car leans, whichever way they look', () => {
    const { draw, look, looks, turnTo, camera } = aboard('103', 4);
    const lean = 4 * DEG;
    const upright = () => new THREE.Vector3(1, 0, 0).applyQuaternion(camera.quaternion).y;
    draw([lean, 0, 0, 0]);
    look(NONE);
    // to the right, and that is half as much for them
    expect(Math.asin(upright()) / DEG).toBeCloseTo(-2, 1);
    turnTo(90);
    expect(upright()).toBeCloseTo(0, 3);
    expect(looks().up).toBeCloseTo(-4.86 - 2, 1);
  });
});
