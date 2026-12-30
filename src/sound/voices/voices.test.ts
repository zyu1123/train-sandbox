import { describe, expect, it } from 'vitest';
import { TRAINS, driveOf, trainType } from '../../data/trains';
import { dice } from '../tape';
import { Engine, firing } from './diesel';
import { type Doing, Watch } from './doing';
import { currentOf, currentTones, teethOf, turningTones } from './electric';
import { HORNS } from './horns';
import type { Tone } from './nodes';
import { brakingOf, rollingOf, squealOf, windOf } from './rolling';
import { beatsOf } from './steam';

const motorsOf = (id: string) => driveOf(trainType(id)).motors!;
/** A train that has been going for long, pulling as hard as it can unless it says otherwise. */
const doing = (more: Partial<Doing>): Doing => ({ dt: 1 / 60, moved: 1, travelled: 1000, kmh: 0, pace: 0.5, effort: 1, asked: 1, going: 60, standing: 0, ...more });
const loudest = (tones: readonly Tone[]): number => tones.reduce((best, tone) => (tone.loud > best.loud ? tone : best)).hz;

describe('the motors', () => {
  it('get as many waves a second as their gears ask for', () => {
    // 京急2100: 83 teeth on the axle and 14 on the motor, two waves to a turn of it, on wheels of 860 mm
    expect(currentOf(motorsOf('keikyu2100'), 28.7)).toBeCloseTo(35, 0);
    expect(teethOf(motorsOf('103'), 100)).toBeCloseTo((100 / 3.6 / (Math.PI * 0.91)) * 91, 6);
  });

  it('sing the scale of the 京急2100 while it sets off, and only then', () => {
    const drive = driveOf(trainType('keikyu2100'));
    const notes = [0.1, 0.3, 0.5, 0.8, 1, 1.2, 1.4, 1.7].map((going) => loudest(currentTones(drive, doing({ going, kmh: 1 + 3 * going }))));
    expect(notes).toEqual([350, 392, 415, 467, 523, 587, 622, 700]);
    expect(loudest(currentTones(drive, doing({ going: 1, kmh: 3, effort: -1 })))).toBeGreaterThan(700);
    expect(loudest(currentTones(drive, doing({ going: 1.8, kmh: 10 })))).toBeGreaterThan(700);
  });

  it('change gear on the way up: the pitch falls back again and again', () => {
    const drive = driveOf(trainType('s500'));
    let [falls, last] = [0, 0];
    for (let kmh = 25; kmh < 320; kmh++) {
      const hz = loudest(currentTones(drive, doing({ kmh })));
      if (hz < 0.9 * last) falls++;
      last = hz;
    }
    expect(falls).toBe(3);
  });

  it('always have as many tones as when they stand, and none that is not a number', () => {
    for (const type of TRAINS) {
      const drive = driveOf(type);
      const { doing: still } = new Watch();
      const count = [currentTones(drive, still).length, drive.motors ? turningTones(drive.motors, still).length : 0];
      for (let kmh = 0; kmh <= type.maxSpeedKmh; kmh += 5.3) {
        for (const effort of [-1, 0, 0.3, 1]) {
          const now = doing({ kmh, effort, going: kmh / 20 });
          const tones = [currentTones(drive, now), drive.motors ? turningTones(drive.motors, now) : []];
          expect(tones.map((t) => t.length), type.id).toEqual(count);
          const wrong = tones.flat().filter(({ hz, loud }) => !(hz >= 0 && hz < Infinity && loud >= 0 && loud < 0.7));
          expect(wrong, `${type.id} at ${kmh}`).toEqual([]);
        }
      }
    }
  });

  it('are silent when they do nothing', () => {
    for (const id of ['103', 'keikyu2100', 'e233']) {
      const drive = driveOf(trainType(id));
      for (const { loud } of currentTones(drive, doing({ kmh: 0, effort: 0 }))) expect(loud).toBe(0);
    }
  });
});

describe('a diesel engine', () => {
  const diesel = driveOf(trainType('kiha58')).diesel!;
  /** Let it run like this for so many seconds. */
  const run = (engine: Engine, seconds: number, more: Partial<Doing>): number => {
    for (let t = 0; t < seconds; t += 1 / 60) engine.step(doing(more));
    return engine.turning * 60;
  };

  it('idles, runs up when it has to pull, and comes down again', () => {
    const engine = new Engine(diesel);
    const [idle, full] = diesel.revs;
    expect(run(engine, 2, { asked: 0, effort: 0, pace: 0 })).toBeCloseTo(idle, 0);
    expect(run(engine, 2, { pace: 0.2 })).toBeGreaterThan(0.85 * full);
    expect(run(engine, 4, { asked: 0, effort: -1, pace: 0.4 })).toBeLessThan(1.05 * idle);
  });

  it('falls back once its train is coupled to it, and climbs again', () => {
    const engine = new Engine(diesel);
    const before = run(engine, 3, { pace: 0.4 });
    const after = run(engine, 3, { pace: 0.5 });
    expect(after).toBeLessThan(0.8 * before);
    expect(run(engine, 3, { pace: 1 })).toBeGreaterThan(1.3 * after);
  });

  it('fires with all its cylinders, no two of them alike', () => {
    const { real, imag } = firing(8, dice(1));
    const loud = Array.from(real, (re, k) => Math.hypot(re, imag[k]));
    // the eighth multiple is the beat of all the cylinders; the others are the rumble
    expect(loud.indexOf(Math.max(...loud))).toBe(8);
    expect(Math.max(...loud.slice(1, 8))).toBeGreaterThan(0.1 * loud[8]);
  });
});

describe('a steam engine', () => {
  it('beats four times to a turn of its wheels, wherever its steps begin and end', () => {
    const beats = [];
    let travelled = 3;
    for (const moved of [4, 0, 11, 2.5, 40, 0.3, 17]) {
      travelled += moved;
      beats.push(...beatsOf(travelled, moved, 10));
    }
    expect(beats.map(({ which }) => which)).toEqual([1, 2, 3, 0, 1, 2, 3]);
    for (const { when } of beats) expect(when > 0 && when <= 1).toBe(true);
  });

  it('beats the other way round when it goes back', () => {
    expect(beatsOf(5, -30, 10).map(({ which, when }) => [which, +when.toFixed(3)])).toEqual([[3, 0.167], [2, 0.5], [1, 0.833]]);
  });
});

describe('the wheels', () => {
  it('are the louder the faster they roll, and the wind comes later', () => {
    for (let kmh = 10; kmh < 300; kmh += 10) expect(rollingOf(doing({ kmh })).loud).toBeLessThanOrEqual(rollingOf(doing({ kmh: kmh + 10 })).loud);
    expect(windOf(doing({ kmh: 60 })).loud).toBe(0);
    expect(windOf(doing({ kmh: 300 })).loud).toBeGreaterThan(0.2);
  });

  it('squeal in tight curves only, neither at a crawl nor at speed', () => {
    expect(squealOf(doing({ kmh: 35 }), 1 / 280)).toBeGreaterThan(0.8);
    expect(squealOf(doing({ kmh: 35 }), 1 / 541)).toBe(0);
    expect(squealOf(doing({ kmh: 5 }), 1 / 280)).toBe(0);
    expect(squealOf(doing({ kmh: 120 }), 1 / 280)).toBe(0);
  });

  it('sing under the brakes just before the train stands', () => {
    expect(brakingOf(doing({ kmh: 90, effort: -1 }))).toBe(0);
    expect(brakingOf(doing({ kmh: 6, effort: -1 }))).toBeGreaterThan(0.8);
    expect(brakingOf(doing({ kmh: 0, effort: 0 }))).toBe(0);
    expect(brakingOf(doing({ kmh: 6, effort: 1 }))).toBe(0);
  });
});

describe('what a train does', () => {
  it('is seen from how it moves', () => {
    const watch = new Watch();
    const go = (seconds: number, kmh: number, change: number, asked: number): Doing => {
      const speed = 6 * kmh;
      for (let i = 0; i < seconds * 60; i++) watch.note({ dt: 1 / 60, travelled: watch.doing.travelled + speed / 60, speed, kmh, pace: kmh / 100, change, asked });
      return watch.doing;
    };
    expect(go(1, 40, 1, 1).effort).toBeCloseTo(1);
    expect(watch.doing.going).toBeCloseTo(1);
    // it takes something to go on as fast as before, and nothing to roll
    expect(go(1, 80, 0, 0.8).effort).toBeGreaterThan(0.2);
    expect(go(1, 80, 0, 0).effort).toBeCloseTo(0);
    expect(go(1, 40, -1, 0).effort).toBeCloseTo(-1);
    expect(go(2, 0, 0, 0)).toMatchObject({ effort: 0, going: 0 });
    expect(watch.doing.standing).toBeCloseTo(2);
  });

  it('begins when somebody begins to listen, however far it has come by then', () => {
    const now = { dt: 1 / 60, speed: 120, kmh: 65, pace: 0.8, change: 0, asked: 0.8 };
    const watch = new Watch(50_000, true);
    expect(watch.doing.standing).toBe(0);
    expect(watch.note({ ...now, travelled: 50_002 }).moved).toBe(2);
    // and nobody has heard it on a way that it cannot have gone in that time
    expect(watch.note({ ...now, travelled: 90_000 }).moved).toBe(0);
    expect(watch.note({ ...now, travelled: 89_998 }).moved).toBe(-2);
    expect(new Watch(50_000).doing.standing).toBeGreaterThan(100);
  });
});

describe('the horns', () => {
  it('are there for every train, and can be told from its other sounds', () => {
    for (const type of TRAINS) {
      const { notes, overtones } = HORNS[driveOf(type).horn];
      for (const [hz, loud] of notes) {
        expect(hz, type.id).toBeGreaterThan(200);
        expect(hz, type.id).toBeLessThan(1200);
        expect(loud, type.id).toBeGreaterThan(0);
      }
      expect(overtones[0], type.id).toBeGreaterThan(0);
    }
  });
});
