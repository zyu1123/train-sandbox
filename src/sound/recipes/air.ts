import type { Tape } from '../tape';
import type { Recipe } from './recipe';

/** What compressed air does on a train: brakes, doors and the machine that makes it. */

const leaves = (t: Tape, at: number, rise: number, hold: number, fall: number, gain: number): Tape =>
  t.burst(at, [1100, 5200], { rise, hold, fall }, 0.55 * gain).burst(at, [3800, 13000], { rise, hold: hold * 0.8, fall: fall * 0.7 }, 0.45 * gain);

/** A sliding door runs up against its stop, and springs back a little. */
const panel = (t: Tape, at: number, gain: number): Tape =>
  t.ring(at, [[t.near(92, 0.05), 0.05, 1], [t.near(163, 0.05), 0.035, 0.8], [t.near(318, 0.05), 0.02, 0.5], [t.near(705, 0.05), 0.012, 0.3]], 0.5 * gain).burst(at, [250, 2400], { fall: 0.006 }, 0.22 * gain);

const rolls = (t: Tape, at: number, seconds: number, gain: number): Tape =>
  t.burst(at, [120, 900], { rise: seconds * 0.35, hold: seconds * 0.4, fall: seconds * 0.05 }, 0.2 * gain).burst(at, [1200, 4200], { rise: seconds * 0.4, hold: seconds * 0.3, fall: seconds * 0.06 }, 0.06 * gain);

/** Two notes, one after the other, so many times: what new trains say when their doors are about to move. */
function chime(t: Tape, at: number, notes: readonly number[], every: number, times: number, gain: number): Tape {
  for (let i = 0; i < times * notes.length; i++) t.tone(at + i * every, notes[i % notes.length], { rise: 0.004, hold: 0.03, fall: 0.11 }, [1, 0.06, 0.22, 0.02, 0.05], gain);
  return t;
}

export const AIR_SOUNDS = {
  /** The brakes are let go. */
  release: { seconds: 1.3, takes: 3, make: (t) => void leaves(t, 0, 0.012, t.between(0.12, 0.3), t.between(0.12, 0.19), 1).ring(0, [[210, 0.02, 0.3], [470, 0.012, 0.2]], 0.5) },
  /** A short breath of it, as when the driver turns the handle a little. */
  breath: { seconds: 0.5, takes: 4, make: (t) => void leaves(t, 0, 0.008, t.between(0.02, 0.09), t.between(0.04, 0.07), 1) },
  /** The conductor's whistle, with a pea in it that stops the hole some forty times a second. */
  conductor: {
    seconds: 1.25,
    takes: 1,
    make: (t) => {
      const pea = (s: number): number => Math.sin(2 * Math.PI * 43 * s);
      // it goes up as he blows, and down again when he is out of breath
      t.tone(0, (s) => 2550 + 480 * Math.sin(Math.PI * Math.min(s / 0.9, 1)) ** 0.6 + 65 * pea(s), { rise: 0.03, hold: 0.72, fall: 0.05 }, [1, 0.07]);
      t.burst(0.01, [2300, 3600], { rise: 0.02, hold: 0.7, fall: 0.05 }, 0.07);
      for (let i = 0; i < t.x.length; i++) t.x[i] *= 0.72 + 0.28 * pea(i / t.rate + 0.006);
    },
  },
  /** Doors that air moves: they rumble open, and the air goes on hissing out for a while. */
  airOpen: { seconds: 2.6, takes: 2, make: (t) => void panel(rolls(leaves(leaves(t, 0, 0.008, 0.1, 0.5, 0.62), 0.05, 0.05, 0.9, 0.3, 0.18), 0.12, 0.62, 1), 0.76, 1) },
  airClose: { seconds: 1.9, takes: 2, make: (t) => void panel(panel(rolls(leaves(t, 0, 0.008, 0.16, 0.14, 0.55), 0.1, 0.8, 1), 0.92, 1.15), 1.0, 0.4) },
  /** Doors that motors move, on trains that say so first. */
  chimeOpen: { seconds: 2.7, takes: 1, make: (t) => void panel(rolls(chime(t, 0, [1318.5, 1046.5], 0.21, 2, 0.17), 0.5, 1.1, 0.75), 1.72, 0.55) },
  chimeClose: { seconds: 3, takes: 1, make: (t) => void panel(rolls(chime(t, 0, [1318.5, 1046.5], 0.21, 3, 0.17), 0.7, 1.15, 0.75), 1.95, 0.7) },
} satisfies Record<string, Recipe>;
