import { describe, expect, it } from 'vitest';
import { buildTopology } from '../core/layout';
import { pose } from '../core/math';
import type { Ears } from './hearing';
import type { Mixer } from './mixer';
import { Turntables, motorOf } from './turntables';

const table = buildTopology({ pieces: [{ id: 't', def: 'TT160', pose: pose(-106, 0) }] });
const ears: Ears = { at: { x: 0, y: -300, z: 200 }, right: { x: 1, y: 0, z: 0 } };

/** Counts the tones that go on. Everything else only has to be there. */
function loudspeakers() {
  let tones = 0;
  const param = () => ({ value: 0, setTargetAtTime() {}, setValueAtTime() {}, cancelScheduledValues() {}, linearRampToValueAtTime() {} });
  const node = (more = {}): object => ({ connect: (to: unknown) => to, disconnect() {}, gain: param(), frequency: param(), detune: param(), pan: param(), Q: param(), ...more });
  const ctx = new Proxy({}, { get: (_, name) => (name === 'createOscillator' ? () => node({ start: () => tones++, stop: () => tones-- }) : name === 'currentTime' ? 0 : () => node()) });
  const mixer = { ctx, now: 0, bus: () => node(), tunnel: node(), echoes() {}, loop: () => ({ turn() {}, stop() {}, rate() {} }) };
  return { mixer: mixer as unknown as Mixer, going: () => tones };
}

describe('the motor of a turntable', () => {
  it('sounds higher and louder the faster the bridge turns', () => {
    const [slow, fast] = [motorOf(0.2), motorOf(1)];
    fast.tones.forEach(({ hz, loud }, i) => {
      expect(hz).toBeGreaterThan(1.5 * slow.tones[i].hz);
      expect(loud).toBeGreaterThan(slow.tones[i].loud);
    });
    expect(fast.rumble.loud).toBeGreaterThan(slow.rumble.loud);
    expect(motorOf(0).tones.every(({ loud }) => loud === 0)).toBe(true);
  });

  it('is there when a bridge begins to turn, stays for a moment, and then nothing is left of it', () => {
    const { mixer, going } = loudspeakers();
    const motors = new Turntables(mixer);
    const step = (paces: [string, number][], seconds: number): void => {
      for (let t = 0; t < seconds; t += 0.1) motors.step(paces, table, ears, false, 0.1, t);
    };
    step([], 1);
    expect(going()).toBe(0);
    step([['t', 1]], 1);
    expect(going()).toBe(5);
    step([], 1);
    expect(going()).toBe(5);
    step([], 2);
    expect(going()).toBe(0);
    // a turntable that has been taken away in the meantime makes no noise
    step([['gone', 1]], 1);
    expect(going()).toBe(0);
  });
});
