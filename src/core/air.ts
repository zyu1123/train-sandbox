/**
 * The season, the hour and the weather, and what they do to a picture. A
 * summer's day with a blue sky is how everything has been drawn from the
 * beginning, so there all of it comes to nothing.
 */

export const SEASONS = ['spring', 'summer', 'autumn', 'winter'] as const;
export const HOURS = ['dawn', 'day', 'dusk', 'night'] as const;
export const WEATHERS = ['fair', 'cloudy', 'rain', 'snow', 'fog'] as const;
export type Season = (typeof SEASONS)[number];
export type Hour = (typeof HOURS)[number];
export type Weather = (typeof WEATHERS)[number];

export interface Air {
  season: Season;
  hour: Hour;
  weather: Weather;
}

type Rgb = readonly [r: number, g: number, b: number];

/** All that there is to say about it, in numbers that can be halfway between those of two others. */
export interface Look {
  /** How much of a night it is, and how many of every four windows are lit. */
  night: number;
  awake: number;
  /** How much is left of every colour, and what is added to it. */
  dim: Rgb;
  veil: Rgb;
  /** What is left of a colour in the shade, and how much of the light comes from one side at all. */
  shade: Rgb;
  sun: number;
  /** The sky above the horizon and high up, and how much of it is this sky and not that of a fine day. */
  low: Rgb;
  high: Rgb;
  own: number;
  /** What is in the air: its colour, how soon everything vanishes in it, how much of it lies on the ground, and how much of the light of lamps is seen on it. */
  fog: Rgb;
  dense: number;
  lying: number;
  thick: number;
  /** How far the leaves have got: in blossom, turned, or fallen. */
  spring: number;
  autumn: number;
  winter: number;
  /** What there is on the ground. */
  snow: number;
  wet: number;
}

export const DAY: Look = {
  night: 0,
  awake: 0,
  dim: [1, 1, 1],
  veil: [0, 0, 0],
  shade: [0.83, 0.8, 0.77],
  sun: 1,
  low: [0.86, 0.85, 0.77],
  high: [0.81, 0.83, 0.78],
  own: 0,
  fog: [0.9, 0.88, 0.82],
  dense: 0,
  lying: 0,
  thick: 1,
  spring: 0,
  autumn: 0,
  winter: 0,
  snow: 0,
  wet: 0,
};

const AT: Readonly<Record<Hour, Partial<Look>>> = {
  day: {},
  dawn: { night: 0.45, awake: 1, dim: [0.92, 0.87, 0.86], veil: [0.045, 0.035, 0.055], shade: [0.73, 0.77, 0.92], low: [0.97, 0.84, 0.7], high: [0.65, 0.72, 0.8], own: 1, fog: [0.99, 0.96, 0.93], dense: 0.1, lying: 0.6, thick: 1.4 },
  dusk: { night: 0.8, awake: 2.4, dim: [0.89, 0.75, 0.66], veil: [0.045, 0.02, 0.045], shade: [0.66, 0.67, 0.9], low: [0.97, 0.7, 0.46], high: [0.47, 0.45, 0.6], own: 1, fog: [1, 0.92, 0.84], dense: 0.05, thick: 1.2 },
  night: { night: 1, awake: 3, dim: [0.385, 0.435, 0.57], veil: [0.018, 0.03, 0.072], shade: [0.8, 0.8, 0.84], low: [0.36, 0.41, 0.54], high: [0.17, 0.21, 0.37], own: 1 },
};

/** `dim` and `sun` go on top of what the hour leaves. */
const IN: Readonly<Record<Weather, Partial<Look>>> = {
  fair: {},
  cloudy: { dim: [0.91, 0.925, 0.95], sun: 0.2, low: [0.84, 0.84, 0.81], high: [0.72, 0.75, 0.77], own: 0.85, fog: [0.88, 0.89, 0.87], dense: 0.08 },
  rain: { dim: [0.8, 0.835, 0.875], sun: 0.08, low: [0.74, 0.78, 0.8], high: [0.56, 0.61, 0.67], own: 1, fog: [0.83, 0.87, 0.9], dense: 0.2, thick: 2.2, wet: 1 },
  snow: { dim: [0.93, 0.955, 0.99], sun: 0.14, low: [0.89, 0.9, 0.9], high: [0.77, 0.8, 0.84], own: 1, fog: [0.95, 0.96, 0.97], dense: 0.2, thick: 2, snow: 1 },
  fog: { dim: [0.95, 0.955, 0.96], sun: 0.12, low: [0.9, 0.895, 0.86], high: [0.85, 0.85, 0.83], own: 1, fog: [0.95, 0.94, 0.9], dense: 0.62, lying: 0.7, thick: 3 },
};

const DURING: Readonly<Record<Season, Partial<Look>>> = {
  summer: {},
  spring: { spring: 1 },
  autumn: { autumn: 1, dim: [1, 0.985, 0.95] },
  winter: { winter: 1, dim: [0.965, 0.985, 1], snow: 0.8 },
};

const times = (a: Rgb, b: Rgb = [1, 1, 1], strong = 1): Rgb => [0, 1, 2].map((i) => a[i] * (1 + (b[i] - 1) * strong)) as unknown as Rgb;

/** A colour with so much of what makes it one taken out. */
const greyer = (colour: Rgb, part: number): Rgb => {
  const grey = 0.3 * colour[0] + 0.59 * colour[1] + 0.11 * colour[2];
  return colour.map((v) => v + (grey - v) * part) as unknown as Rgb;
};

export function lookOf({ season, hour, weather }: Air): Look {
  const [at, during, below] = [AT[hour], DURING[season], IN[weather]];
  const bare: Look = { ...DAY, ...at };
  // a red sun is red only as long as it is to be seen
  const hidden = hour === 'night' ? 0 : 0.7 * (1 - (below.sun ?? 1));
  const time: Look = { ...bare, dim: greyer(bare.dim, hidden), veil: greyer(bare.veil, hidden), low: greyer(bare.low, hidden), high: greyer(bare.high, hidden) };
  const most = (name: 'dense' | 'lying' | 'thick' | 'snow' | 'wet' | 'own'): number => Math.max(time[name], below[name] ?? 0, during[name] ?? 0);
  /** The sky of the weather, in the light of the hour. */
  const sky = (name: 'low' | 'high'): Rgb => {
    const theirs = below[name];
    if (!theirs) return time[name];
    if (hour === 'day') return theirs;
    const [r, g, b] = times(theirs, time.dim);
    const own = time[name];
    return [(own[0] + 2 * r) / 3 + time.veil[0], (own[1] + 2 * g) / 3 + time.veil[1], (own[2] + 2 * b) / 3 + time.veil[2]];
  };
  return {
    ...time,
    ...during,
    // the darker it is anyway, the less there is that clouds could take away
    dim: times(times(time.dim, during.dim), below.dim, 1 - 0.6 * time.night),
    sun: time.sun * (below.sun ?? 1),
    low: sky('low'),
    high: sky('high'),
    fog: below.fog ?? time.fog,
    own: most('own'),
    dense: most('dense'),
    lying: most('lying'),
    thick: most('thick'),
    snow: most('snow'),
    wet: most('wet'),
  };
}

/** Part of the way from one to another. */
export function between(a: Look, b: Look, part: number): Look {
  const mix = (x: number, y: number): number => x + (y - x) * part;
  return Object.fromEntries(
    Object.entries(a).map(([name, from]) => {
      const to = b[name as keyof Look];
      return [name, typeof from === 'number' ? mix(from, to as number) : from.map((x: number, i: number) => mix(x, (to as Rgb)[i]))];
    }),
  ) as unknown as Look;
}

/** Where the light comes from at each hour, as seen from the middle of the table: x to the right, y up, z towards who stands before it. */
export const LIGHT: Readonly<Record<Hour, Rgb>> = {
  // over the left shoulder, as a draughtsman has it
  day: [-1250, 2100, 1500],
  dawn: [2050, 1050, 900],
  dusk: [-2150, 900, 620],
  night: [-1250, 2100, 1500],
};
