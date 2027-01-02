import { describe, expect, it } from 'vitest';
import { TRAINS, type TrainType, driveOf, plainModel } from '.';
import { CHINESE_DRIVES } from './china/drives';
import { EUROPEAN_DRIVES } from './europe/drives';
import { JAPANESE_DRIVES } from './japan/drives';
import { WESTERN_DRIVES } from './west/drives';

describe('what makes the trains go', () => {
  it('is known of every type, and of none that there is not', () => {
    expect([JAPANESE_DRIVES, CHINESE_DRIVES, WESTERN_DRIVES, EUROPEAN_DRIVES].flatMap(Object.keys).sort()).toEqual(TRAINS.map(({ id }) => id).sort());
    for (const type of TRAINS) {
      const { motors, diesel, steam } = driveOf(type);
      expect(motors ?? diesel ?? steam, type.id).toBeTruthy();
    }
  });

  it('is in vehicles that the train has', () => {
    const models = (type: TrainType, count: number): string[] => type.units(count).map(({ model }) => plainModel(model));
    const counts = ({ cars: { min, max, step = 1 } }: TrainType): number[] => Array.from({ length: (max - min) / step + 1 }, (_, i) => min + i * step);
    const known = new Set(TRAINS.flatMap((type) => counts(type).flatMap((count) => models(type, count))));
    for (const type of TRAINS) {
      const { motors, diesel } = driveOf(type);
      for (const on of [motors?.on, diesel?.on]) {
        if (!on) continue;
        for (const count of [type.cars.usual, type.cars.max]) expect(models(type, count).some((model) => on.includes(model)), `${type.id} of ${count}`).toBe(true);
        for (const model of on) expect(known, type.id).toContain(model);
      }
    }
  });

  it('goes through the stages of an inverter one after the other', () => {
    for (const type of TRAINS) {
      const control = driveOf(type).motors?.control;
      if (control?.by !== 'inverter') continue;
      const ends = control.stages.map(({ upTo }) => upTo);
      expect(ends, type.id).toEqual([...ends].sort((a, b) => a - b));
      expect(ends.at(-1), type.id).toBe(Infinity);
    }
  });
});
