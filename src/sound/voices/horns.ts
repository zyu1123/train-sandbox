import type { HornName } from '../../data/trains';

/** The horns and whistles of the trains: what they are tuned to, and what their sound is made of. */

interface Horn {
  /** The notes that sound together, and how loud each of them is. */
  notes: readonly (readonly [hz: number, loud: number])[];
  /** How loud the overtones of every note are, beginning with the note itself. */
  overtones: readonly number[];
  /** How much lower it begins, as a part of its pitch, and the seconds in which it gets most of the way up. */
  below: number;
  warm: number;
  /** How much of what is heard is the steam or the air that rushes out. */
  breath: number;
  /** Seconds in which it swells and dies away. */
  rise: number;
  fall: number;
  /** Times a second that it trembles. */
  tremble?: number;
  /** For notes that sound one after the other: the seconds from one to the next. The last of them lasts until it is let go. */
  turns?: number;
}

/** A plate shaken by air at the end of a trumpet. The third of its overtones is the loudest: measured from a horn of the national railways. */
const TRUMPET = [0.45, 0.37, 1, 0.22, 0.24, 0.18, 0.32, 0.19, 0.14, 0.34, 0.3, 0.07, 0.19, 0.13, 0.07, 0.1, 0.06, 0.09, 0.05, 0.04];
/** The same, larger and further back in the nose of a train, which keeps the shrill part in. */
const ROUND = [1, 0.62, 0.7, 0.3, 0.26, 0.16, 0.14, 0.08, 0.06, 0.05, 0.03];
/** A bell of cast metal on the roof of an American engine: measured from five of them, by Nathan and by Leslie. */
const BELL = [0.9, 0.74, 0.44, 0.28, 0.17, 0.1, 0.06, 0.04, 0.02, 0.02, 0.01];
/** The largest there is, which hardly sings and rattles all the more: a Leslie A200. */
const HONK = [1, 0.25, 0.43, 0.2, 0.17, 0.26, 0.21, 0.22, 0.24, 0.28, 0.4, 0.28, 0.4, 0.21, 0.25, 0.17, 0.11, 0.08, 0.08, 0.09, 0.03];
/** A pipe that is closed at one end, blown with steam: hardly more than the notes themselves, and the odd ones of their overtones. */
const PIPE = [1, 0.2, 0.36, 0.12, 0.08, 0.04];
/** A pipe blown with air: next to nothing but the note itself. */
const SHRILL = [1, 0.13, 0.05, 0.06, 0.02];
/** A loudspeaker. */
const SPEAKER = [1, 0.35, 0.42, 0.2, 0.24, 0.1, 0.08];

const air = (notes: Horn['notes'], overtones = TRUMPET): Horn => ({ notes, overtones, below: -0.02, warm: 0.05, breath: 0.05, rise: 0.035, fall: 0.07 });
const steam = (notes: Horn['notes'], more: Partial<Horn> = {}): Horn => ({ notes, overtones: PIPE, below: 0.12, warm: 0.5, breath: 0.16, rise: 0.07, fall: 0.13, ...more });
const speaker = (notes: Horn['notes'], more: Partial<Horn> = {}): Horn => ({ notes, overtones: SPEAKER, below: 0, warm: 0.01, breath: 0, rise: 0.03, fall: 0.06, ...more });

/**
 * Those of the national railways, the D51, the C62, the Ginza line and 名铁 are
 * as they were measured or written down. The two pitches of the horns of China
 * are those that the railways of the world have agreed on, 370 and 660 Hz. Those
 * of the West are as they sound in recordings of these horns and engines, but
 * for the whistles of the A3 and the J-3a. For these two and for all the
 * others there was nothing to go by but what is usual.
 */
export const HORNS: Record<HornName, Horn> = {
  /** On nearly all the electric and diesel cars of the national railways, and on those of the companies after them. */
  national: air([[313, 1]]),
  /** On engines: smaller, and shrill. */
  engine: { ...air([[587, 1]], ROUND), breath: 0.1 },
  bullet: air([[370, 1], [466, 0.8]], ROUND),
  /** 名铁: three notes that tremble together, for as long as the button is held. */
  melody: speaker([[330, 0.8], [440, 1], [555, 0.8]], { tremble: 6 }),
  /** Two of the common ones, side by side. */
  chord: air([[313, 0.8], [392, 1]]),
  ginza: speaker([[472, 0.45], [784, 0.65]]),
  tram: { ...air([[466, 1]], ROUND), breath: 0.09 },

  low: air([[370, 1]]),
  high: air([[370, 0.7], [660, 1]]),
  emu: air([[370, 0.9], [660, 1]], ROUND),
  metro: air([[440, 1], [554, 0.7]], ROUND),

  /** British trains sound a high note and a low one after it. */
  twotone: { ...air([[370, 1], [311, 1]]), turns: 0.42 },
  /** The whistle of the old electric engines of Switzerland. It jumps up when it gets all of its air: measured on three Crocodiles on the Gotthard. */
  swiss: { ...air([[925, 0.8], [1038, 1]], SHRILL), turns: 0.3, breath: 0.08 },
  /** One deep note, on the first American diesels and on the electric engines. */
  honk: air([[154, 1]], HONK),
  /** Five of them in a chord: a Nathan M5, which came with the streamliners of the 1950s. */
  five: air([[287, 0.7], [334, 1], [390, 1], [465, 0.95], [567, 0.6]], BELL),
  /** The five on nearly every American passenger train since, the K5LA. */
  k5la: air([[321, 0.9], [388, 1], [434, 0.7], [518, 0.7], [645, 0.8]], BELL),

  /** The five notes of number 498. */
  d51: steam([[361, 0.35], [461, 0.24], [567, 0.4], [620, 1], [744, 0.75]]),
  /** Those of C62 3, on its way through Hokkaido. */
  c62: steam([[422, 0.5], [525, 0.28], [612, 0.55], [712, 0.7], [868, 1]], { below: 0.15, warm: 0.8 }),
  qj: steam([[277, 0.8], [349, 1], [415, 0.8], [523, 0.5]], { below: 0.1 }),
  rm: steam([[311, 0.8], [392, 1], [466, 0.8], [587, 0.6]]),
  /** A small one with a single bell. */
  a3: steam([[784, 1], [1046, 0.4]], { below: 0.08, warm: 0.35 }),
  /** Three chambers in one bell, which American riverboats had first. The lowest of its notes jumps up as soon as it gets all of the steam. */
  a4: steam([[490, 0.7], [630, 0.8], [765, 1], [1330, 0.45]], { below: 0.06, warm: 0.4 }),
  /** Three deep notes that carry for miles: measured on a recording of number 4014. */
  bigboy: steam([[249, 0.9], [293, 0.7], [417, 1]], { below: 0.07, warm: 0.6, fall: 0.2 }),
  /** Six chambers, one of which is hardly heard: measured on number 4449 with the Freedom Train of 1976. */
  gs4: steam([[255, 1], [285, 0.35], [320, 0.85], [375, 0.4], [425, 0.5]], { below: 0.08, warm: 0.6, fall: 0.18 }),
  j3a: steam([[262, 0.7], [330, 0.9], [392, 1], [523, 0.8]], { below: 0.08, warm: 0.5, fall: 0.16 }),
  /** In Germany an engine had a whistle of a single note. */
  baden: steam([[440, 1]], { below: 0.1, breath: 0.2 }),
};
