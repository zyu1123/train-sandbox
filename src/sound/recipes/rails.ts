import type { Mode } from '../tape';
import { type Recipe, sized } from './recipe';

/** Wheels on rails: one axle at a time, as it runs over a gap. */

/** The ground under it, which is rather felt than heard. */
const GROUND: Mode[] = [[62, 0.045, 0.8], [94, 0.035, 0.6]];
/** The plates and beams of a steel bridge go on ringing, and the space between them booms. */
const BRIDGE: Mode[] = [
  [86, 0.12, 1],
  [137, 0.1, 0.9],
  [214, 0.085, 0.8],
  [331, 0.07, 0.6],
  [478, 0.055, 0.4],
  [890, 0.04, 0.2],
  [1630, 0.035, 0.1],
];
/** The tread of a wheel on the hard point of a frog. */
const FROG: Mode[] = [
  [640, 0.018, 0.5],
  [1180, 0.02, 0.55],
  [1930, 0.016, 0.45],
  [2870, 0.012, 0.35],
  [4100, 0.008, 0.2],
];

/** The wheel drops on the end of the next rail: a short knock, all of it tone. Noise in it would crackle, as there are many of them one after the other. */
const KNOCK: Mode[] = [
  [176, 0.022, 0.55],
  [268, 0.02, 0.6],
  [410, 0.016, 0.5],
  [760, 0.012, 0.4],
];
/** What makes it crisp: the head of the rail itself rings, high and clear, and is quiet again at once. */
const RING: Mode[] = [
  [1460, 0.016, 0.7],
  [2240, 0.019, 1],
  [3170, 0.015, 0.75],
  [4380, 0.01, 0.45],
  [5900, 0.006, 0.2],
];

export const RAIL_SOUNDS = {
  /** Over a joint. */
  joint: { seconds: 0.34, takes: 6, make: (t) => void t.ring(0, sized(t, KNOCK, 1, 0.03), 0.3).ring(0, sized(t, RING, 1, 0.02), 0.17).ring(0, sized(t, GROUND), 0.07) },
  /** Over the frog of a turnout, or another track: a harder blow, on more iron. */
  frog: { seconds: 0.34, takes: 6, make: (t) => void t.ring(0, sized(t, KNOCK, 1.12, 0.03), 0.32).ring(0, sized(t, RING, 0.9, 0.02), 0.14).ring(0, sized(t, FROG, 1, 0.05), 0.08).ring(0, sized(t, GROUND), 0.08) },
  /** Over a joint on a bridge of steel. */
  girder: { seconds: 0.8, takes: 6, make: (t) => void t.ring(0, sized(t, BRIDGE, 1, 0.05), 0.34).ring(0, sized(t, KNOCK, 1.05, 0.03), 0.18).ring(0, sized(t, RING, 0.95, 0.02), 0.1) },
  /** The same joint, for somebody in the train: the car keeps out all but the low part, and hums a little itself. */
  below: { seconds: 0.5, takes: 6, make: (t) => void t.burst(0, [70, 620], { rise: 0.003, fall: 0.022 }, 0.42).ring(0, sized(t, [[58, 0.06, 1], [83, 0.05, 0.9], [127, 0.034, 0.6], [214, 0.022, 0.4], [372, 0.014, 0.2]], 1, 0.08), 0.42) },
  /** The couplings of a train that is set going, or that runs up on itself, one after the other. */
  buffer: { seconds: 0.7, takes: 4, make: (t) => void t.ring(0, sized(t, [[96, 0.05, 0.9], [188, 0.05, 0.8], [343, 0.045, 0.7], [610, 0.04, 0.45], [1150, 0.035, 0.3], [2050, 0.024, 0.18]], 1, 0.08), 0.6).burst(0, [180, 3000], { fall: 0.009 }, 0.4) },
} satisfies Record<string, Recipe>;
