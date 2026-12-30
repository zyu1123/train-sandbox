import { SUFFIX } from './ground';
import { type PieceDef, type System, curve, straight } from './kit';

/**
 * Track that nobody sells: a straight or a curve of whatever size somebody
 * asks for, with the joints of either system. All there is to know about one
 * is in its name, so that it can be made again from that.
 */

/** What such track may lie on. Only that of T is made with wide shoulders and on slabs as well. */
export type MadeBed = keyof typeof SUFFIX;
export const MADE_BEDS: Readonly<Record<System, readonly MadeBed[]>> = { t: ['wood', 'pc', 'wide', 'slab'], k: ['wood', 'pc'] };

export type Size = { length: number } | { radius: number; angle: number };

/** The least and the most of each, in millimetres and in degrees. Nothing that runs on it goes round anything tighter. */
export const LIMITS = { length: [10, 500], radius: [80, 9999], angle: [0.5, 90] } as const;

const within = (value: number, [least, most]: readonly [number, number]): boolean => value >= least && value <= most;
const isGood = (size: Size): boolean =>
  'length' in size
    ? within(size.length, LIMITS.length)
    : within(size.radius, LIMITS.radius) && within(size.angle, LIMITS.angle) && (size.radius * size.angle * Math.PI) / 180 >= LIMITS.length[0];

/** The name of a piece made to measure. */
export const madeId = (system: System, size: Size, bed: MadeBed): string =>
  `${system === 'k' ? 'K' : ''}${'length' in size ? `OS${size.length}` : `OC${size.radius}-${size.angle}`}${SUFFIX[bed].name}`;

const NAME = /^(K?)O(?:S([\d.]+)|C([\d.]+)-([\d.]+))(-[A-Z]{2})?$/;

/** The size in such a name, if it is one. */
export function sizeIn(id: string): { system: System; size: Size; bed: MadeBed } | undefined {
  const found = NAME.exec(id);
  if (!found) return undefined;
  const [, k, length, radius, angle, end = ''] = found;
  const size: Size = length ? { length: Number(length) } : { radius: Number(radius), angle: Number(angle) };
  const system = k ? 'k' : 't';
  const bed = MADE_BEDS[system].find((one) => SUFFIX[one].name === end);
  // written in any other way it would be another name for the same piece
  return bed && isGood(size) && madeId(system, size, bed) === id ? { system, size, bed } : undefined;
}

/** The piece that has this name, if there can be one. */
export function made(id: string): PieceDef | undefined {
  const found = sizeIn(id);
  if (!found) return undefined;
  const { system, size } = found;
  const { name: _, ...bed } = SUFFIX[found.bed];
  const rest = { system, ...bed, made: true } as const;
  return 'length' in size ? straight(id, size.length, rest) : curve(id, size.radius, size.angle, rest);
}
