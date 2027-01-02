import type { Tape } from '../tape';

/** What goes on for as long as it is wanted: an endless tape of so many seconds. */
interface Loop {
  seconds: number;
  make(tape: Tape): void;
}

/** Something that swells and falls by itself, at beats that fit a tape of so many seconds, so that its end meets its beginning. */
const sway = (t: Tape, deep: number, ...rounds: number[]): ((s: number) => number) => {
  const waves = rounds.map((n) => [(2 * Math.PI * n) / t.seconds, 2 * Math.PI * t.roll()] as const);
  return (s) => 1 + (deep * waves.reduce((sum, [w, phase]) => sum + Math.sin(w * s + phase), 0)) / waves.length;
};

export const LOOPS = {
  /** What wheels on rails, air at a front and fans have in common. A filter makes one or the other of it. */
  noise: { seconds: 5, make: (t) => void t.wash([35, 260], 0.5).wash([200, 1300], 0.36).wash([1000, 5000], 0.2).wash([4000, 14000], 0.13) },
  /** Nothing that can be heard, but what keeps other things from being too even. */
  drift: { seconds: 6, make: (t) => void t.wash([1, 26], 1) },
  /** The steam that leaves a boiler everywhere a little. */
  steam: { seconds: 4, make: (t) => void t.wash([1400, 5200], 0.3, sway(t, 0.12, 3, 7)).wash([4200, 14000], 0.4, sway(t, 0.12, 5, 8)) },
  /** Iron blocks on iron tyres: they scrape, and the tyres ring at pitches that stay where they are. What is rung by a noise is never even, but flutters. */
  squeal: {
    seconds: 5,
    make: (t) => {
      t.wash([900, 4200], 1, sway(t, 0.5, 11, 23, 37)).wash([3000, 9000], 0.35);
      for (const [hz, q, loud] of [[4262, 260, 19], [6950, 110, 4], [6420, 110, 2.6], [8524, 260, 3], [2150, 40, 2], [1680, 40, 2], [1090, 40, 2]]) t.colour(hz, q, loud);
    },
  },
  /** The machine that makes the air for the brakes: two pistons, driven by a motor through gears. */
  compressor: {
    seconds: 1.4,
    make: (t) => {
      for (let i = 0; i < 20; i++) {
        const at = i * 0.07;
        t.ring(at, [[78, 0.02, 1], [152, 0.016, 0.7], [318, 0.01, 0.42], [760, 0.006, 0.2]], i % 2 ? 0.8 : 1).burst(at, [240, 2100], { rise: 0.004, fall: 0.012 }, i % 2 ? 0.16 : 0.22);
      }
      t.wash([180, 900], 0.05);
    },
  },
  /** The same on new trains, where two screws or two spirals turn in each other: a hum, and hardly a beat. */
  screw: { seconds: 2, make: (t) => void t.wash([90, 1000], 0.16, sway(t, 0.06, 4, 9)).wash([900, 4200], 0.09) },
  /** Wind in the leaves of many trees. */
  leaves: { seconds: 9, make: (t) => void t.wash([350, 1800], 0.2, sway(t, 0.7, 1, 2, 5)).wash([1500, 8500], 0.24, sway(t, 0.8, 1, 3, 4)) },
  /** Crickets in the grass, each with its own beat. */
  crickets: {
    seconds: 8,
    make: (t) => {
      // so many of each kind to a round, how high, and how many short notes to a chirp
      for (const [count, hz, notes, loud] of [[13, 4350, 4, 1], [11, 4720, 3, 0.7], [9, 5150, 5, 0.5]]) {
        for (let i = 0; i < count; i++) {
          const at = ((i + 0.12 * t.roll()) * t.seconds) / count;
          for (let n = 0; n < notes; n++) t.tone(at + n * 0.031, hz, { rise: 0.007, hold: 0.004, fall: 0.0045 }, [1, 0.08], loud * (n ? 1 : 0.6));
        }
      }
    },
  },
  /** A town that goes about its business, streets away. */
  town: { seconds: 10, make: (t) => void t.wash([45, 210], 0.5, sway(t, 0.35, 1, 3)).wash([160, 620], 0.26, sway(t, 0.4, 2, 5)).wash([500, 1900], 0.08, sway(t, 0.6, 1, 4, 7)) },
  /** Rain on the ground and on the roofs, with single drops in it that fall near by. */
  rain: {
    seconds: 8,
    make: (t) => {
      t.wash([260, 1500], 0.2, sway(t, 0.2, 1, 3)).wash([1100, 4200], 0.13, sway(t, 0.25, 2, 5)).wash([3400, 12000], 0.09, sway(t, 0.25, 1, 4));
      for (let i = 0; i < 700; i++) {
        const hz = 620 * 6 ** t.roll();
        t.ring(t.between(0, t.seconds), [[hz, 7 / hz, 1], [hz * 1.7, 4 / hz, 0.5]], 0.1 + t.roll() ** 4);
      }
    },
  },
  /** Wind, which whistles the higher the harder it blows. */
  wind: {
    seconds: 13,
    make: (t) => {
      const gust = sway(t, 0.9, 1, 2, 5);
      t.wash([80, 360], 0.5, gust).wash([260, 640], 0.26, (s) => gust(s) ** 1.7).wash([540, 1100], 0.12, (s) => gust(s) ** 2.8);
    },
  },
} satisfies Record<string, Loop>;

export type LoopName = keyof typeof LOOPS;
