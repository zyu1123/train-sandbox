import type { Mode, Tape } from '../tape';
import { type Recipe, sized } from './recipe';

/** What building sounds like: small plastic parts put down on a wooden table, and joined to each other. */

const TABLE: Mode[] = [[118, 0.03, 0.5], [176, 0.024, 0.8], [262, 0.014, 0.35]];
const PLASTIC: Mode[] = [[930, 0.009, 0.8], [1480, 0.007, 0.7], [2260, 0.005, 0.6], [3350, 0.003, 0.4]];
const HOLLOW: Mode[] = [[232, 0.034, 0.9], [388, 0.026, 0.8], [640, 0.016, 0.5], [1090, 0.01, 0.3]];
const STEEL: Mode[] = [[1240, 0.05, 0.22], [1885, 0.06, 0.2], [2670, 0.045, 0.16], [3910, 0.03, 0.1]];

/** A clip that snaps shut. */
const click = (t: Tape, at: number, gain: number, bigger = 1): Tape =>
  t.burst(at, [2200, 9000], { fall: 0.0016 }, 0.5 * gain).ring(at, sized(t, PLASTIC, bigger), 0.5 * gain);

const tap = (t: Tape, at: number, gain: number): Tape => t.ring(at, sized(t, TABLE), 0.6 * gain).burst(at, [300, 1800], { fall: 0.003 }, 0.25 * gain);

/** Something light rubs along something else. */
const rub = (t: Tape, at: number, seconds: number, gain: number, band: [number, number] = [1800, 6500]): Tape =>
  t.burst(at, band, { rise: seconds * 0.6, fall: seconds * 0.16 }, gain);

export const TABLE_SOUNDS = {
  /** A piece of track is pushed on to the last one: the rail slides into its joiner, and the roadbed snaps in. */
  lay: { seconds: 0.26, takes: 4, make: (t) => void click(tap(click(rub(t, 0, 0.05, 0.08), 0.05, 0.45), 0.085, 0.7), 0.085, 1, 1.12) },
  /** A viaduct or a tunnel, which is large and hollow. */
  layBig: { seconds: 0.4, takes: 3, make: (t) => void click(tap(t.ring(0.06, sized(t, HOLLOW), 0.9), 0.06, 1), 0.02, 0.4, 1.3) },
  /** A bridge, which has steel in it. */
  laySteel: { seconds: 0.5, takes: 3, make: (t) => void tap(t.ring(0.05, sized(t, HOLLOW, 0.8), 0.5).ring(0.05, sized(t, STEEL), 0.9), 0.05, 0.8).burst(0.05, [1500, 7000], { fall: 0.002 }, 0.3) },
  /** It is pulled off again. */
  unlay: { seconds: 0.24, takes: 3, make: (t) => void rub(click(t, 0.015, 0.9, 0.86), 0.03, 0.11, 0.09) },
  /** A house or anything else with walls. */
  stand: { seconds: 0.3, takes: 4, make: (t) => void tap(t.ring(0, sized(t, HOLLOW, 0.52), 0.55), 0, 0.8).ring(0.035, sized(t, HOLLOW, 0.5), 0.16) },
  /** A tree: its foliage gives a little. */
  plant: {
    seconds: 0.34,
    takes: 4,
    make: (t) => {
      for (let i = 0; i < 9; i++) t.burst(0.012 * i + 0.008 * t.roll(), [2600, 9500], { rise: 0.004, fall: 0.008 }, t.between(0.1, 0.32));
      tap(t, 0.07, 0.55);
    },
  },
  /** Something flat: a field, or a length of road. */
  spread: { seconds: 0.36, takes: 3, make: (t) => void tap(t.burst(0, [260, 2600], { rise: 0.05, fall: 0.035 }, 0.3).burst(0.05, [900, 5200], { rise: 0.02, fall: 0.03 }, 0.12), 0.08, 0.5) },
  /** Earth is piled up or dug away. As long as somebody goes on with that, one of these follows another. */
  earth: {
    seconds: 0.5,
    takes: 3,
    make: (t) => {
      t.burst(0, [240, 2300], { rise: 0.11, hold: 0.06, fall: 0.09 }, 0.24);
      for (let i = 0; i < 8; i++) t.burst(0.05 + 0.3 * t.roll(), [1400, 6500], { rise: 0.003, fall: 0.007 }, t.between(0.04, 0.14));
    },
  },
  /** Scenery is taken away. */
  lift: { seconds: 0.26, takes: 3, make: (t) => void rub(tap(t, 0, 0.28), 0.01, 0.14, 0.14, [700, 5000]) },
  /** Everything at once is swept into the box. */
  sweep: {
    seconds: 1.3,
    takes: 2,
    make: (t) => {
      t.burst(0, [500, 5200], { rise: 0.35, hold: 0.1, fall: 0.12 }, 0.2);
      for (let i = 0; i < 26; i++) click(t, 0.05 + 0.75 * t.roll() ** 0.7, t.between(0.12, 0.5), t.between(0.8, 1.6));
      for (let i = 0; i < 6; i++) tap(t, 0.35 + 0.4 * t.roll(), t.between(0.2, 0.6));
    },
  },
  /** A whole layout is put up, one piece after the other. */
  setUp: {
    seconds: 1.25,
    takes: 2,
    make: (t) => {
      for (let i = 0; i < 13; i++) {
        const at = 0.86 * (i / 12) ** 0.75 + 0.012 * t.roll();
        click(tap(t, at, 0.35), at, t.between(0.35, 0.65), t.between(0.9, 1.3));
      }
      tap(t.ring(0.95, sized(t, HOLLOW), 0.8), 0.95, 0.9);
    },
  },
  /** It does not go there. */
  refuse: { seconds: 0.36, make: (t) => void [0, 0.105].forEach((at) => t.ring(at, [[196, 0.034, 0.9], [294, 0.024, 0.6], [471, 0.012, 0.3]], at ? 0.8 : 1).burst(at, [200, 1200], { fall: 0.004 }, 0.2)) },
  /** What is held turns by a notch. */
  turn: { seconds: 0.08, takes: 3, make: (t) => void t.ring(0, sized(t, PLASTIC, 1.25), 0.7).burst(0, [1800, 6000], { fall: 0.0012 }, 0.25) },
  /** A part is taken out of the box. */
  pick: { seconds: 0.2, takes: 3, make: (t) => void click(rub(t, 0, 0.06, 0.1, [900, 4800]), 0.012, 0.55, 1.4) },
  /** What is held has found an open end. */
  found: { seconds: 0.05, make: (t) => void t.ring(0, [[2350, 0.006, 0.8], [3720, 0.004, 0.4]]) },
  /** A signal is set by hand: in the cabinet at its foot a relay pulls in, and another drops. */
  relay: { seconds: 0.13, takes: 3, make: (t) => void t.ring(0, [[t.near(1380, 0.04), 0.005, 0.7], [t.near(2650, 0.04), 0.004, 0.5], [410, 0.011, 0.4]]).burst(0, [1800, 7500], { fall: 0.0009 }, 0.22).ring(t.near(0.047, 0.1), [[t.near(1160, 0.04), 0.006, 0.5], [2210, 0.004, 0.35], [350, 0.012, 0.35]]).burst(0.047, [1400, 6000], { fall: 0.0011 }, 0.15) },
  /** The points are thrown: a coil pulls the blades over, and they hit the other rail. */
  points: {
    seconds: 0.34,
    takes: 3,
    make: (t) => {
      t.burst(0, [1500, 7000], { fall: 0.0014 }, 0.4).ring(0, sized(t, [[1720, 0.006, 0.5], [2900, 0.004, 0.4]]));
      t.burst(0.024, [900, 6500], { fall: 0.003 }, 0.7).ring(0.024, sized(t, [[205, 0.03, 0.7], [486, 0.018, 0.8], [823, 0.02, 0.8], [1310, 0.022, 0.6], [2160, 0.018, 0.45], [3420, 0.012, 0.3]]));
      t.ring(0.052, sized(t, [[823, 0.016, 0.3], [2160, 0.012, 0.2]]), 0.6);
    },
  },
  /** A train is put on the track, wheel by wheel. */
  rerail: {
    seconds: 0.75,
    takes: 3,
    make: (t) => {
      const wheel: Mode[] = [[1650, 0.02, 0.5], [2480, 0.026, 0.5], [3950, 0.018, 0.4], [5600, 0.01, 0.25]];
      for (const at of [0, 0.07, 0.2, 0.26]) {
        const now = at + 0.02 * t.roll();
        tap(t.ring(now, sized(t, wheel, 1, 0.08), t.between(0.35, 0.6)), now, 0.5);
      }
      t.burst(0.27, [400, 2400], { rise: 0.05, fall: 0.07 }, 0.16);
    },
  },
  /** It is lifted off again. */
  unrail: { seconds: 0.36, takes: 2, make: (t) => void rub(t.ring(0, sized(t, [[1650, 0.02, 0.4], [2480, 0.026, 0.4], [3950, 0.018, 0.3]], 1, 0.08)), 0, 0.12, 0.12, [800, 4200]) },
  /** A car is coupled on, or off. */
  couple: { seconds: 0.3, takes: 3, make: (t) => void tap(click(click(t, 0, 0.6, 0.9), 0.045, 1, 1.2), 0.045, 0.6) },
} satisfies Record<string, Recipe>;
