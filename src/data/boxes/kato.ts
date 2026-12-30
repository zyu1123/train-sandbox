import type { Piers } from './index';

/**
 * What KATO sells, by its number. Read in December 2026 from the pages of its
 * Unitrack, https://unitrack.katomodels.com, and from its shop in America,
 * https://katousa.com; the short lengths and the piers for the slopes of double
 * lines from what dealers say is in them.
 */

const holding = (count: number, ...numbers: readonly string[]): [string, number][] =>
  numbers.flatMap((all) => all.split(' ')).map((no) => [`20-${no}`, count]);

/** How many a box holds of each of its sorts. */
export const HOLDS: Readonly<Record<string, number>> = Object.fromEntries([
  // plain track: on sleepers of wood, and on those of concrete
  ...holding(4, '000 010 020 040 092', '150 160 140 132 130 120 121 110 111 100 101 170 171 172 174 176'),
  ...holding(4, '007 017 028 038 054', '152 135 124 114'),
  // the shorter of the straights for points, those that can be drawn out, the adapter, pits and the ends of lines
  ...holding(2, '030 045 015 046 047 048 066 067'),
  ...holding(4, '016'),
  ...holding(1, '050 058'),
  ...holding(8, '091'),
  // points and crossings
  ...holding(1, '220 221 202 203 214 215 240 241 222 230 231 210', '320 300 301'),
  // the turntable
  ...holding(1, '283'),
  // for two tracks, and viaducts
  ...holding(2, '004 012 023 042 185 186 181 182 183 184', '006 014 025 044 187 188'),
  ...holding(2, '400 410 420 440 540 530 531 520 510 505', '403 413 424 441 532 521 511', '401 411 422 544 545'),
  // bridges
  ...holding(1, '430 431 432 428 429', '450 451 452 449', '460 461 462 459', '470 471 472 473', '465 466 467 468', '436 439 455 456 457'),
]);

/** There are only two of the longer sort in the box of odd lengths. */
export const MORE: Readonly<Record<string, number>> = { 'KS45.5': 2 };

/** Four short lengths lie in the box with a crossing at right angles. */
export const WITH_TRACK = { '20-320': { 'KS45.5': 4 } };

/** The bridges come without piers. */
export const WITH_PIERS: readonly string[] = [];

/** The set for slopes grows by 10 mm from one pier to the next, and the other one has those halfway between them. A viaduct stands 50 mm high. */
const [WHOLE, HALVES] = [[2, 4, 6, 8], [1, 3, 5, 7, 9]];
export const PIERS: Piers = {
  one: {
    slopes: [{ no: '23-015-1', steps: WHOLE, each: 2, tops: 2 }, { no: '23-016-1', steps: HALVES, each: 2 }],
    top: { no: '23-017-1', step: 10, each: 5 },
  },
  two: {
    slopes: [{ no: '23-048', steps: WHOLE, each: 2, tops: 2 }, { no: '23-049', steps: HALVES, each: 2 }],
    top: { no: '23-019', step: 10, each: 6 },
  },
};
