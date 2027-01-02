import { beforeEach, describe, expect, it, vi } from 'vitest';
import { sim, unitsOf } from '../../app/fleet';
import { stepSim } from '../../app/sim';
import { chosenTrain, useStore } from '../../app/store';
import { carPoses } from '../../core/train';
import { TRAINS, driveOf, streamlined, trainType } from '../../data/trains';
import { Clock } from '../clock';
import type { Mixer } from '../mixer';
import { HORNS } from './horns';
import { type Listener, type Seen, type Strike, TrainVoice, soundsOf } from './train';

// what somebody has recorded may be on one computer and not on another, and here it is about what is made
const own = vi.hoisted((): { recorded: object | null } => ({ recorded: null }));
vi.mock('../recordings', () => ({ recordingsFor: () => own.recorded, commonFor: () => ({ brake: null, conductor: null }) }));

/** A part of the audio that is never heard, but minds what it is told as the real one does: it takes no number that is none. */
function part(): object {
  const mind = (...values: number[]): void => values.forEach((v) => expect(Number.isFinite(v)).toBe(true));
  const param = { setValueAtTime: mind, setTargetAtTime: mind, cancelScheduledValues: mind, value: 0 };
  const known: Record<string | symbol, unknown> = { connect: (to: unknown) => to };
  for (const name of ['start', 'stop', 'disconnect', 'setPeriodicWave']) known[name] = () => undefined;
  return new Proxy(known, { get: (own, name) => own[name] ?? param });
}

/** Stands in for the mixer, and writes down what it is asked to play, and every tone that is begun. */
function silent() {
  const played: string[] = [];
  const mixer = {
    now: 0,
    tunnel: part(),
    echoes: () => undefined,
    ctx: new Proxy({}, { get: (_, name) => () => (name === 'createOscillator' && played.push('tone'), part()) }),
    bus: part,
    loop: part,
    play: (name: string) => played.push(name),
  };
  return { mixer: mixer as typeof mixer & Mixer, played };
}

const s = () => useStore.getState();
const STEP = 1 / 40;

/** Puts one train of this type on the table, and lets it be driven while somebody listens. */
function drive(type: string, sample = 'city', aboard = false) {
  s().loadSample(sample);
  s().setMode('run');
  for (const { id } of s().trains.slice(1)) s().removeTrain(id);
  s().chooseTrain(s().trains[0].id);
  s().setTrainType(type);
  const { id, spec } = chosenTrain(s())!;
  const [units, { gap }] = [unitsOf(spec), trainType(type)];
  let travelled = 0;
  const seen = (): Seen => {
    const poses = carPoses(s().topo, sim.get(id)!.at, units, gap);
    let head = 0;
    const axles = units.flatMap(({ length, insets: [lead, trail], gap: own = gap }) => {
      const from = head;
      head += length + own;
      return [lead - 7, lead + 7, length - trail - 7, length - trail + 7].map((x) => from + x);
    });
    return { spec, units, poses, travelled, axles, beat: driveOf(trainType(type)).steam && 11 };
  };
  const { mixer, played } = silent();
  const clock = new Clock();
  const voice = new TrainVoice(mixer, spec, seen(), clock);
  let heard = voice;
  const listener: Listener = { ears: { at: { x: 0, y: -500, z: 200 }, right: { x: 1, y: 0, z: 0 } }, aboard: aboard ? id : null };

  /** Go on like this for so many seconds. Returns all that is heard of it. */
  const run = (throttle: number, seconds: number): { names: string[]; strikes: Strike[] } => {
    s().setThrottle(throttle);
    const strikes: Strike[] = [];
    const before = played.length;
    for (let t = 0; t < seconds; t += STEP) {
      stepSim(STEP);
      travelled += sim.get(id)!.v * STEP;
      mixer.now += STEP;
      clock.step(STEP, mixer.now);
      strikes.push(...heard.step(chosenTrain(s())!, seen(), listener, STEP, mixer.now));
    }
    return { names: played.slice(before), strikes };
  };
  /** Nobody wants to hear it for a moment, and then somebody does. */
  const again = (): void => {
    heard.close();
    heard = new TrainVoice(mixer, spec, seen(), clock, !!sim.get(id)?.v);
  };
  return { run, again, voice, played };
}

/** What a steam engine puffs, the slow ones first. */
const BEATS = ['slowBeat', 'beat', 'fastBeat'];

const count = (names: readonly string[], name: string): number => names.filter((n) => n === name).length;

beforeEach(() => s().loadSample('city'));

describe('every train', () => {
  it('can be heard as it sets off, runs and stops', { timeout: 30000 }, () => {
    for (const type of TRAINS) {
      const { run, voice } = drive(type.id);
      const { names, strikes } = run(1, 4);
      expect(count(names, 'release'), type.id).toBe(1);
      // fast lines have no joints
      expect(strikes.length > 0, type.id).toBe(!streamlined(type));
      for (const { gain, heard, at } of strikes) expect(gain > 0 && heard.gain > 0 && Number.isFinite(at), type.id).toBe(true);

      const { motors, steam } = driveOf(type);
      expect(names.some((name) => BEATS.includes(name)), type.id).toBe(!!steam);
      expect(count(names, 'contactor') > 3, type.id).toBe(motors?.control.by === 'steps');
      expect(count(run(0, 1).names, 'breath'), type.id).toBe(1);
      voice.close();
      // whoever makes the sounds has been told of all of them before
      const foreseen: string[] = ['tone', 'girder', ...soundsOf(type)];
      expect(names.filter((name) => !foreseen.includes(name)), type.id).toEqual([]);
    }
  });
});

describe('a train at a platform', () => {
  it('opens its doors once it stands there, and closes them again', () => {
    const { run } = drive('103');
    run(0.2, 0.8);
    const { names } = run(0, 13);
    expect(names.filter((name) => /Open|Close/.test(name))).toEqual(['airOpen', 'airClose']);
  });

  it('rings before the doors if it is a new one, and closes them in a hurry if it has to go', () => {
    const { run } = drive('e235');
    run(0.2, 0.8);
    expect(run(0, 5).names).toContain('chimeOpen');
    expect(run(0.5, 1).names).toContain('airClose');
  });

  it('keeps them shut everywhere else', () => {
    const { run } = drive('103');
    run(1, 6);
    expect(run(0, 13).names.filter((name) => /Open|Close/.test(name))).toEqual([]);
  });

  it('has none that make a noise if they are opened by hand', () => {
    const { run } = drive('ef65');
    run(0.2, 1);
    expect(run(0, 13).names.filter((name) => /Open|Close/.test(name))).toEqual([]);
  });
});

describe('where a train is', () => {
  it('can be heard: a bridge of steel rings, and a tunnel echoes', () => {
    const { run } = drive('485', 'flyover');
    const { strikes } = run(1, 30);
    expect(new Set(strikes.map(({ name }) => name))).toEqual(new Set(['joint', 'girder']));
    expect(strikes.some(({ echo }) => echo > 0)).toBe(true);
    expect(strikes.some(({ echo }) => !echo)).toBe(true);
  });

  it('makes no difference to somebody who sits in it: they have the wheels under the floor', () => {
    const { run } = drive('485', 'flyover', true);
    const { strikes } = run(1, 12);
    expect(new Set(strikes.map(({ name }) => name))).toEqual(new Set(['below']));
  });
});

describe('a horn', () => {
  it('sounds from when it is blown until it is let go, however often one asks', () => {
    const { run, voice, played } = drive('103');
    run(0, 0.1);
    const before = played.length;
    voice.blow(true);
    voice.blow(true);
    expect(played.slice(before)).toEqual(['tone']);
    voice.blow(false);
    voice.blow(false);
    voice.blow(true);
    expect(played.slice(before)).toEqual(['tone', 'tone']);
  });
});

describe('a steam engine', () => {
  it('puffs slowly at first, and then faster and faster', () => {
    const { run } = drive('d51');
    const { names } = run(0.12, 6);
    expect(names.filter((name) => BEATS.includes(name))[0]).toBe('slowBeat');
    expect(run(1, 8).names.filter((name) => BEATS.includes(name)).at(-1)).toBe('fastBeat');
  });

  it('goes over the joints without knocking if its own steam has been recorded', () => {
    expect(drive('ivh').run(0.6, 6).strikes.length).toBeGreaterThan(0);
    own.recorded = { whistle: null, boiler: null, chuffs: [], beats: true };
    try {
      expect(drive('ivh').run(0.6, 6).strikes).toEqual([]);
    } finally {
      own.recorded = null;
    }
  });

  it('whistles before it goes, if it has been standing for long', () => {
    const { run, voice } = drive('d51');
    vi.spyOn(voice as unknown as { atPlatform(): boolean }, 'atPlatform').mockReturnValue(false);
    const notes = HORNS.d51.notes.length;
    expect(count(run(0.3, 1).names, 'tone')).toBe(notes);
    run(0, 3);
    expect(count(run(0.3, 1).names, 'tone')).toBe(0);
    run(0, 7);
    expect(count(run(0.3, 1).names, 'tone')).toBe(notes);
  });

  it('waits for the conductor at a platform, and answers him', () => {
    const { run, voice } = drive('d51');
    vi.spyOn(voice as unknown as { atPlatform(): boolean }, 'atPlatform').mockReturnValue(true);
    const notes = HORNS.d51.notes.length;
    const first = run(0.3, 1).names;
    expect([count(first, 'conductor'), count(first, 'tone')]).toEqual([1, 0]);
    const then = run(0.3, 1).names;
    expect([count(then, 'conductor'), count(then, 'tone')]).toEqual([0, notes]);
  });

  it('goes on as it went when the sound is put on again while it runs', () => {
    const { run, again } = drive('d51');
    const beats = ({ names }: { names: string[] }): number => names.filter((name) => BEATS.includes(name) || name === 'rods').length;
    run(1, 20);
    const usual = beats(run(1, 1));
    again();
    const { names } = run(1, 1);
    expect(count(names, 'tone')).toBe(0);
    expect(beats({ names })).toBeGreaterThan(0);
    expect(beats({ names })).toBeLessThan(1.3 * usual);
  });
});
