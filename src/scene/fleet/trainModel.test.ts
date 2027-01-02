import * as THREE from 'three';
import { describe, expect, it, vi } from 'vitest';
import { pose } from '../../core/math';
import type { CarPose } from '../../core/train';
import { TRAINS, type Unit } from '../../data/trains';
import { turnedAbout } from '../../data/trains/coupled';
import { STOCK } from '../trains';
import { TrainModel } from './trainModel';

// Nothing is drawn here: whatever somebody asks this pen for, there is nothing on the sheet in the end.
vi.hoisted(() => {
  const pen: unknown = new Proxy(() => undefined, {
    get: (_, key) => {
      if (key === Symbol.toPrimitive) return () => 0;
      if (key === 'getTransform') return () => ({ a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 });
      if (key === 'measureText') return () => ({ width: 10 });
      return () => pen;
    },
    set: () => true,
  });
  Object.assign(globalThis, { document: { createElement: () => ({ width: 0, height: 0, getContext: () => pen }) } });
});

/** All vehicles in the same place, heading for where x grows: here it only matters which way they turn. */
const heaped = (units: readonly Unit[]): CarPose[] =>
  units.map(({ trucks = [] }) => ({ body: pose(0, 0), bogies: [0, 0, ...trucks].map(() => pose(0, 0)), slopes: [0, 0, ...trucks].map(() => 0), climb: 0 }));

describe('a whole train', () => {
  it('has all its driving wheels rolling forwards, also under an engine, or an end of one, that stands the other way round', () => {
    for (const type of TRAINS.filter(({ id }) => STOCK[id].gear)) {
      const ahead = type.units(type.cars.min);
      for (const [how, units] of [['ahead', ahead], ['turned about', turnedAbout(ahead)]] as const) {
        const train = new TrainModel(type, units, type.liveries[0].id);
        const wheels = units.flatMap((_, i) => train.bodyOf(i).children.filter(({ name }) => name.startsWith('wheel:')));
        const spokes = (travelled: number): THREE.Vector3[] => {
          train.place(heaped(units), travelled);
          train.group.updateMatrixWorld(true);
          return wheels.map(({ matrixWorld }) => new THREE.Vector3(1, 0, 0).transformDirection(matrixWorld));
        };
        const [before, after] = [spokes(0), spokes(1)];
        expect(wheels.length, `${type.id} ${how}`).toBeGreaterThan(3);
        // the top of a wheel goes ahead: seen from the right, it turns like the hands of a clock
        wheels.forEach(({ name, parent }, i) => expect(before[i].cross(after[i]).z, `${type.id} ${how}: ${name} of ${units.findIndex((_, k) => train.bodyOf(k) === parent)}`).toBeLessThan(-0.05));
        train.dispose();
      }
    }
  }, 60000);
});
