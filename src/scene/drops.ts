import type { Air } from '../core/air';

/**
 * Where the rain and the snow are in front of a picture. Nothing about them is
 * kept: every drop falls along a short way somewhere in what the camera sees,
 * and then another one somewhere else, and where that is follows from its
 * number and the time.
 */

export type Falling = Extract<Air['weather'], 'rain' | 'snow'>;

/** Lengths are in halves of the height of the picture, at the distance of what the camera looks at. */
interface Sort {
  /** So many square pixels of the picture have one to themselves. */
  each: number;
  /** Seconds that one falls, and how far. */
  lasts: number;
  way: number;
  /** What the eye sees of that at a time. */
  trail: number;
  /** Which way it falls: x to the right in the picture as it is seen from the front, y up. */
  wind: readonly [x: number, y: number, z: number];
  /** How far it is blown to and fro meanwhile. */
  sway: number;
}

export const SORTS: Readonly<Record<Falling, Sort>> = {
  rain: { each: 4600, lasts: 0.44, way: 2.3, trail: 0.15, wind: [0.17, -0.98, 0.06], sway: 0 },
  snow: { each: 5200, lasts: 6.5, way: 1.5, trail: 0, wind: [0.24, -0.96, 0.1], sway: 0.05 },
};

/** What there is to know about the camera. */
export interface Lens {
  width: number;
  height: number;
  /** The tangent of half the angle that it sees from top to bottom. */
  spread: number;
  /** The directions to its right, up, and towards whoever holds it, in the world. */
  axes: readonly number[];
}

/** A number from nought to one that looks like chance. */
const luck = (i: number, k: number): number => {
  const v = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453;
  return v - Math.floor(v);
};

/**
 * Hands over all of them at some moment, in pixels from the upper left corner:
 * both ends of each, how near it is (1: as far off as what the camera looks at,
 * 2: half as far), and how much of it there is, for none comes out of nothing.
 */
export function falling(what: Falling, { width, height, spread, axes }: Lens, seconds: number, put: (x: number, y: number, fromX: number, fromY: number, near: number, there: number) => void): void {
  const { each, lasts, way, trail, wind, sway } = SORTS[what];
  const [right, up, back] = [0, 3, 6].map((i) => axes[i] * wind[0] + axes[i + 1] * wind[1] + axes[i + 2] * wind[2]);
  const half = height / 2;
  const across = width / height;
  const count = Math.round((width * height) / each);
  for (let i = 0; i < count; i++) {
    const turns = seconds / lasts + luck(i, 0);
    const turn = Math.floor(turns);
    const part = turns - turn;
    const one = i + 1 + (turn % 997) * 1.618;
    const far = 0.5 + 0.9 * luck(one, 1);
    const x = (luck(one, 2) * 2 - 1) * 1.12 * across * far + sway * Math.sin(seconds * 1.7 + i);
    const y = (luck(one, 3) * 2 - 1) * 1.12 * far;
    const gone = (part - 0.5) * way;
    const seen = far - back * gone * spread;
    const before = gone - trail;
    const seenBefore = far - back * before * spread;
    put(
      width / 2 + ((x + right * gone) / seen) * half,
      half - ((y + up * gone) / seen) * half,
      width / 2 + ((x + right * before) / seenBefore) * half,
      half - ((y + up * before) / seenBefore) * half,
      1 / seen,
      Math.min(part * 7, (1 - part) * 7, 1),
    );
  }
}
