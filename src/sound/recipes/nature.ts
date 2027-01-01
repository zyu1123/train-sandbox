import type { Tape } from '../tape';
import type { Recipe } from './recipe';

/** What is to be heard on the table when no train runs: birds in the trees, frogs in the paddies, people in the streets. What of it is heard when is up to the season, the hour and the weather. */

/** A whistled note that goes through these pitches at even steps. */
function whistle(t: Tape, at: number, seconds: number, pitches: readonly number[], gain: number, edge = 0.25): Tape {
  const step = seconds / (pitches.length - 1);
  const hz = (s: number): number => {
    const i = Math.min(Math.floor(s / step), pitches.length - 2);
    const part = Math.min(s / step - i, 1);
    return pitches[i] + (pitches[i + 1] - pitches[i]) * (0.5 - 0.5 * Math.cos(Math.PI * part));
  };
  return t.tone(at, hz, { rise: seconds * edge, hold: seconds * (1 - 1.7 * edge), fall: seconds * edge * 0.3 }, [1, 0.07, 0.02], gain);
}

/** A call that is made of so many short croaks, each of them a few beats of the throat. */
function croak(t: Tape, at: number, pitch: number, beats: number, gain: number): void {
  for (let i = 0; i < beats; i++) {
    const swell = Math.sin((Math.PI * (i + 0.6)) / beats);
    t.ring(at + i * 0.0185, [[pitch, 0.0042, 1], [pitch * 2.02, 0.003, 0.7], [pitch * 0.5, 0.004, 0.35]], gain * swell);
  }
}

/** How near a car is that goes by in the middle of four seconds. */
const BY = 1.9;
const near = (s: number): number => 1 / (1 + ((s - BY) / 0.42) ** 2);

function passes(t: Tape): Tape {
  t.wash([140, 1100], 0.55, near).wash([900, 3600], 0.2, (s) => near(s) ** 1.6);
  const hz = t.between(62, 88);
  return t.tone(0, (s) => hz * (1 - 0.035 * Math.tanh((s - BY) / 0.4)), { rise: 1.6, hold: 0.4, fall: 0.35 }, [0.5, 1, 0.5, 0.6, 0.3, 0.3, 0.2], 0.16);
}

export const NATURE_SOUNDS = {
  /** Sparrows on a roof. */
  sparrow: {
    seconds: 1.5,
    takes: 5,
    make: (t) => {
      const base = t.between(3300, 4100);
      for (let at = 0; at < 0.4 + 0.8 * t.roll(); at += t.between(0.17, 0.32)) {
        const top = base * t.between(1.15, 1.45);
        whistle(t, at, t.between(0.05, 0.085), [base * 0.92, top, base * t.between(0.85, 1.1)], t.between(0.5, 1), 0.2);
      }
    },
  },
  /** A great tit, which says two notes over and over. */
  tit: {
    seconds: 2.4,
    takes: 3,
    make: (t) => {
      const [low, high] = [t.between(3500, 3900), t.between(5000, 5700)];
      const pause = t.between(0.05, 0.08);
      for (let i = 0; i < 3 + Math.floor(3 * t.roll()); i++) {
        const at = i * (0.27 + pause);
        whistle(t, at, 0.09, [high * 1.02, high, high * 0.98], 0.8);
        whistle(t, at + 0.13, 0.12, [low * 1.03, low, low], 1);
      }
    },
  },
  /** A bush warbler: one long note that swells, and a flourish. */
  warbler: {
    seconds: 2.2,
    takes: 2,
    make: (t, take) => {
      const base = take ? 1490 : 1720;
      t.tone(0, base, { rise: 0.75, hold: 0.12, fall: 0.012 }, [1, 0.03], 0.75);
      whistle(t, 0.93, 0.1, [base * 1.25, base * 2.3, base * 1.5], 0.85, 0.16);
      whistle(t, 1.05, 0.12, [base * 1.5, base * 2.65, base * 1.9], 1, 0.16);
      whistle(t, 1.18, 0.21, [base * 2.2, base * 1.55, base * 1.35], 0.8, 0.2);
    },
  },
  /** A skylark high over the fields, which hardly stops for breath. */
  skylark: {
    seconds: 3.6,
    takes: 3,
    make: (t) => {
      let at = 0;
      while (at < 3) {
        const [base, bend] = [t.between(3000, 4700), t.between(0.8, 1.3)];
        const [long, times] = [t.between(0.03, 0.07), 2 + Math.floor(5 * t.roll())];
        for (let i = 0; i < times && at < 3.2; i++) {
          whistle(t, at, long, [base, base * bend, base * t.between(0.95, 1.05)], t.between(0.45, 0.9) * Math.min(1, at * 2 + 0.4), 0.2);
          at += long * 1.35;
        }
        at += t.between(0.01, 0.06);
      }
    },
  },
  /** A turtle dove, hoarse and low. */
  dove: {
    seconds: 3.4,
    takes: 2,
    make: (t) => {
      const base = t.between(455, 510);
      const coo = (at: number, long: number, pitch: number, gain: number): void => {
        t.tone(at, (s) => base * pitch * (1 + 0.012 * Math.sin(2 * Math.PI * 27 * s)), { rise: long * 0.35, hold: long * 0.35, fall: long * 0.1 }, [1, 0.16, 0.05], gain);
        t.burst(at, [base * 0.8, base * 1.7], { rise: long * 0.4, hold: long * 0.2, fall: long * 0.1 }, 0.08 * gain);
      };
      for (const round of [0, 1.62]) {
        coo(round, 0.17, 0.96, 0.7);
        coo(round + 0.27, 0.36, 1.1, 1);
        coo(round + 0.78, 0.2, 0.94, 0.75);
        coo(round + 1.06, 0.24, 0.93, 0.65);
      }
    },
  },
  /** Tree frogs in a paddy. */
  croak: {
    seconds: 2,
    takes: 4,
    make: (t) => {
      const [pitch, every] = [t.between(1650, 2050), t.between(0.26, 0.34)];
      for (let i = 0; i < 3 + Math.floor(3 * t.roll()); i++) croak(t, i * every, pitch * t.between(0.98, 1.02), 8 + Math.floor(3 * t.roll()), t.between(0.7, 1));
    },
  },
  /** The cicada of summer evenings, whose song runs down like a toy that has been wound up. */
  cicada: {
    seconds: 8,
    takes: 3,
    make: (t) => {
      const hz = t.between(4150, 4350);
      const count = 42 + Math.floor(8 * t.roll());
      for (let i = 0, at = 0; i < count; i++) {
        const part = i / count;
        t.tone(at, hz * (1.012 - 0.03 * part), { rise: 0.024, hold: 0.012, fall: 0.03 }, [1, 0.4], Math.min(1, 0.3 + 7 * part) * (1 - 0.82 * part ** 2.4));
        at += 0.13 + 0.09 * part ** 4;
      }
    },
  },
  /** A cricket that rings like a small bell in the grass of autumn nights. */
  bellCricket: {
    seconds: 3.6,
    takes: 3,
    make: (t) => {
      const [hz, every] = [t.between(4350, 4850), t.between(0.024, 0.029)];
      for (let round = 0; round < 3; round++) {
        const notes = 22 + Math.floor(6 * t.roll());
        for (let i = 0; i < notes; i++) t.tone(round * 1.05 + i * every, hz, { rise: 0.005, hold: 0.006, fall: 0.005 }, [1, 0.06], Math.sin((Math.PI * (i + 1)) / (notes + 2)) ** 0.7);
      }
    },
  },
  /** An owl in the dark: two notes, and the same again. */
  owl: {
    seconds: 4.4,
    takes: 2,
    make: (t) => {
      const base = t.between(610, 690);
      for (let i = 0; i < 4; i++) {
        for (const [after, long, gain] of [[0, 0.15, 0.8], [0.27, 0.19, 1]]) {
          t.tone(i * 1.02 + after, (s) => base * (1.09 - (0.14 * Math.min(s, long)) / long), { rise: 0.05, hold: long * 0.5, fall: 0.03 }, [1, 0.05, 0.03], gain).burst(i * 1.02 + after, [base * 0.8, base * 1.6], { rise: 0.05, hold: long * 0.4, fall: 0.03 }, 0.05 * gain);
        }
      }
    },
  },
  /** Far off, and more of a shudder than a sound. */
  thunder: {
    seconds: 9,
    takes: 2,
    make: (t) => {
      for (let i = 0, at = 0; i < 9; i++, at += t.between(0.15, 0.7)) t.burst(at, [28, t.between(90, 200)], { rise: t.between(0.05, 0.3), hold: 0.1, fall: t.between(0.25, 0.65) }, t.between(0.4, 1) * 0.86 ** i);
    },
  },
  /** A car goes by in the street, and another one through the wet. */
  car: { seconds: 4, takes: 3, make: (t) => void passes(t) },
  wetCar: { seconds: 4, takes: 3, make: (t) => void passes(t).wash([1700, 9000], 0.42, (s) => near(s) ** 1.25) },
  /** The bell of a bicycle. */
  bicycle: { seconds: 1.3, takes: 2, make: (t) => void [0, 0.13].forEach((at) => t.ring(at, [[2510, 0.16, 0.8], [2534, 0.15, 0.6], [5230, 0.08, 0.5], [7980, 0.04, 0.3]], at ? 1 : 0.7).burst(at, [3000, 9000], { fall: 0.0015 }, 0.2)) },
  /** The signal at a crossing tells those who cannot see that they may go. */
  crossing: {
    seconds: 3.1,
    make: (t) => {
      for (const at of [0, 0.95, 1.9]) {
        whistle(t, at, 0.085, [1900, 3050, 2500], 0.9, 0.14);
        whistle(t, at + 0.1, 0.13, [3050, 2350, 2000], 0.7, 0.14);
      }
    },
  },
  /** One stroke of the bell at a level crossing. That has long been electronic: two notes, 700 and 750 Hz, which beat against each other in a small horn. */
  bell: {
    seconds: 1.1,
    make: (t) => {
      const notes = [700, 750].flatMap((hz): [number, number, number][] => [[hz, 0.15, 1], [2 * hz, 0.075, 0.34], [3 * hz, 0.05, 0.26], [4 * hz, 0.03, 0.12], [5 * hz, 0.02, 0.07]]);
      t.ring(0, notes, 1).burst(0, [1200, 4200], { rise: 0.001, fall: 0.004 }, 0.12).only('high', 480);
    },
  },
  /** The two notes that tell where the way out of a station is. */
  gate: { seconds: 2.4, make: (t) => void t.tone(0, 830.6, { rise: 0.006, hold: 0.06, fall: 0.24 }, [1, 0.05, 0.16], 0.9).tone(0.52, 659.3, { rise: 0.006, hold: 0.08, fall: 0.38 }, [1, 0.05, 0.16], 1) },
} satisfies Record<string, Recipe>;
