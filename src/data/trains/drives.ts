/**
 * What makes a kind of train go, and what it warns people with: as much of it
 * as somebody needs to know who wants to hear it.
 */

/** How an inverter makes the current for the motors, until that has reached so many waves a second: at a pitch of its own, or with so many pulses to every wave. */
export type Stage = { upTo: number } & ({ carrier: readonly [from: number, to: number] } | { pulses: number });

/** What stands between the wire and the motors, and has a voice of its own. `loud` is how loud that is: 1 for the loudest. */
export type Control =
  /** Heavy switches that take out one resistance, or go from one tap of the transformer to the next. */
  | { by: 'steps' }
  /** Valves that let through a part of every half-wave from the wire. */
  | { by: 'phase'; loud: number }
  /** Valves that cut a direct current into pieces, so many times a second. */
  | { by: 'chopper'; hz: number; loud: number }
  /** Valves that make an alternating current of any frequency. Some sing a scale while the train sets off. */
  | { by: 'inverter'; loud: number; stages: readonly Stage[]; sings?: readonly number[] };

export interface Motors {
  control: Control;
  /** Teeth on the shaft of a motor, and on the axle that it turns. */
  gear: readonly [motor: number, axle: number];
  /** Diameter of the driving wheels, in millimetres of the real train. */
  wheel: number;
  /** The models of the vehicles that have motors, if not all of them do. */
  on?: readonly string[];
  /** They hang on the axles with half of their weight, and every shock goes through their gears. */
  hung?: true;
}

export interface Diesel {
  cylinders: number;
  /** How many engines a vehicle has. */
  engines: number;
  /** Turns a minute, when it idles and at its hardest. */
  revs: readonly [idle: number, full: number];
  /** What takes its power to the wheels. With a fluid between, it runs fast from the start and falls back once it is coupled to them; with a generator it runs as fast as the driver tells it to. */
  through: 'fluid' | 'generator';
  turbo?: true;
  /** The models of the vehicles that have engines, if not all of them do. */
  on?: readonly string[];
}

/** The names of the horns and whistles. What they sound like is with the sounds. */
export type HornName =
  | 'national' | 'engine' | 'bullet' | 'melody' | 'chord' | 'ginza' | 'tram' // Japan
  | 'high' | 'low' | 'emu' | 'metro' // China, and most of the mainland of Europe
  | 'twotone' | 'swiss' // Britain, and the Alps
  | 'honk' | 'five' | 'k5la' // America
  | 'd51' | 'c62' | 'qj' | 'rm' | 'a3' | 'a4' | 'bigboy' | 'gs4' | 'j3a' | 'baden'; // steam

export interface Drive {
  horn: HornName;
  motors?: Motors;
  diesel?: Diesel;
  steam?: true;
  /** Its doors are opened by hand and slammed, like those of the coaches behind an engine. */
  slam?: true;
  /** Waves a second of the current in the wire, if it is an alternating one: the transformer hums at twice that. Some railways of old make their own. */
  mains?: 16.7 | 25 | 50 | 60;
}

type Pulses = readonly [upTo: number, pulses: number];

/** Large valves that are slow to switch. After the start they give so many pulses to the wave, fewer each time, and each time the pitch falls back and climbs again. */
const slow = (loud: number, carrier: readonly [number, number], upTo: number, steps: readonly Pulses[], sings?: readonly number[]): Control => ({
  by: 'inverter',
  loud,
  sings,
  stages: [{ upTo, carrier }, ...steps.map(([until, pulses]): Stage => ({ upTo: until, pulses })), { upTo: Infinity, pulses: 1 }],
});

/** Small ones that are fast. They keep to a pitch of their own for long, and go over to a single pulse in one sweep. */
const fast = (loud: number, from: number, to: number, upTo: number, top: number): Control => ({
  by: 'inverter',
  loud,
  stages: [{ upTo: upTo * 0.42, carrier: [from, from] }, { upTo, carrier: [from, to] }, { upTo: upTo * 1.18, carrier: [to, top] }, { upTo: Infinity, pulses: 1 }],
});

export const STEPS: Control = { by: 'steps' };
export const PHASE: Control = { by: 'phase', loud: 0.45 };

/*
 * Measured in recordings of these trains: the 京急2100, the 300, 500 and 285
 * series and the 南海50000. The papers on the 700 series (1500 Hz) and on the
 * trains and engines from Siemens in China (350 Hz) give their pitches, too.
 */
export const KEIKYU = slow(0.6, [800, 800], 36, [[44, 9], [58, 5]], [350, 392, 415, 467, 523, 587, 622, 700]);
const BULLET_PULSES: readonly Pulses[] = [[21.4, 45], [33, 27], [50, 15], [76, 9], [104, 5], [134, 3]];
export const GTO_500 = slow(0.6, [745, 715], 11.4, BULLET_PULSES);
export const GTO_300 = slow(0.6, [742, 738], 9.2, BULLET_PULSES);
export const GTO_NANKAI = slow(0.6, [800, 800], 27.5, [[40, 27], [52, 15], [72, 9], [90, 5], [112, 3]]);
export const IGBT_285 = slow(0.6, [560, 560], 11.5, [[23.5, 45], [45, 27], [62, 15], [92, 9]]);
export const IGBT_BULLET = fast(0.26, 1500, 1500, 58, 2400);
export const SIEMENS_350 = slow(0.3, [350, 350], 24, [[36, 11], [52, 7], [74, 5], [102, 3]]);

/** The usual sound of a train in a big city of the 2000s: measured from an E231, and from one by Hitachi. */
export const IGBT_CITY = fast(0.45, 2100, 1400, 45, 3000);
export const IGBT_HITACHI = fast(0.45, 1500, 1400, 40, 2700);
/** In Beijing they sing at 1200 Hz, measured on an SFM07 of line 1, and in the trains from Sifang at 2800, measured on a CRH6A. */
export const IGBT_BEIJING = fast(0.42, 1200, 1200, 42, 2500);
export const IGBT_SIFANG: Control = {
  by: 'inverter',
  loud: 0.26,
  stages: [{ upTo: 4, carrier: [2800, 2800] }, { upTo: 16, carrier: [2800, 4000] }, { upTo: 70, carrier: [4000, 4000] }, { upTo: Infinity, pulses: 1 }],
};
/** The newest valves are faster still, and are hardly heard. */
export const SIC = fast(0.26, 2600, 1900, 52, 3400);
