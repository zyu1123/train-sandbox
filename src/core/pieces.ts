import { type PathDef, layPath, tightest } from './path';
import { DOUBLE, SINGLE } from './parts/ground';
import { KATO } from './parts/kato';
import { LEVEL, type PieceDef, portsOf } from './parts/kit';
import { made } from './parts/made';
import { CROSSINGS, POINTS } from './parts/points';
import { BRIDGES, TUNNELS, VIADUCTS } from './parts/raised';
import { STREET } from './parts/street';
import { YARD } from './parts/yard';

/** Every piece of track there is: those in the parts box, the same laid on a slope or drawn out, and those made to measure. What they are is in parts/. */

export { ADAPTER } from './parts/kato';
export { BUFFER_DEPTH, LEVEL, SPACING, isInShed, spacingOf } from './parts/kit';
export { LIMITS, MADE_BEDS, type MadeBed, type Size, madeId, sizeIn } from './parts/made';
export type { Bed, Bridge, Frame, Model, PieceDef, Shed, System, Tint } from './parts/kit';

export const PIECES: PieceDef[] = [...SINGLE, ...POINTS, ...CROSSINGS, ...DOUBLE, ...STREET, ...VIADUCTS, ...BRIDGES, ...TUNNELS, ...KATO, ...YARD];

const BY_ID = new Map(PIECES.map((p) => [p.id, p]));

/** Does it lie in the surface of a street? */
export const isStreet = (bed: PieceDef['bed']): boolean => bed === 'paved' || bed === 'setts' || bed === 'lawn';

/** Is it a bridge of steel? The track lies on its floor then, without any ballast, and everything on it rings. */
export const isSteel = ({ frame }: Pick<PieceDef, 'frame'>): boolean => !!frame && !['viaduct', 'tunnel', 'arch'].includes(frame);

/** Is it for the ground only? A hill, a street, a shed or a pit would hang in the air if it were joined to a line above that. */
export const staysDown = ({ frame, bed, pit, places, shed }: PieceDef): boolean => frame === 'tunnel' || isStreet(bed) || !!(pit || places || shed);

/** The path that has a port of a piece at one of its ends. There may be more than one with points in it: this is the first. */
export const pathAt = ({ paths }: PieceDef, port: number): PathDef | undefined => paths.find(({ a, b }) => a === port || b === port);

/** Is there a way through a piece that runs straight where it comes to this port? */
export const runsStraight = ({ paths }: PieceDef, port: number): boolean =>
  paths.some(({ a, b, bends }) => (a === port && bends[0].k === 0) || (b === port && bends[bends.length - 1].k === 0));

// ---------------------------------------------------------------------------
// Slopes

/** Unless somebody wants it otherwise, a slope gains one step of TOMIX's piers, 5 mm, in the length of a straight of 140: about 1 in 28. */
export const GRADE = 5 / 140;

/** Between the name of a piece and the height it gains, in the name of the same piece on a slope. */
const ON_SLOPE = '^';

const PLAIN: readonly PieceDef['kind'][] = ['straight', 'curve', 'double'];

/** Plain track can lie on a slope: nothing with points in it, and nothing that is built to be level. */
export const canSlope = ({ kind, frame, bed, pit }: PieceDef): boolean => !frame && !pit && PLAIN.includes(kind) && !isStreet(bed);

/** The same piece lying level, if this is one on a slope. */
export const levelForm = (def: PieceDef): PieceDef => (def.rise ? getDef(def.id.split(ON_SLOPE)[0]) : def);

/** What a piece gains or loses in height for every millimetre of the way through it. */
export const steepnessOf = ({ paths: [{ grade }] }: PieceDef): number => Math.abs(grade);

/** The same piece with its far end so much higher than the near one, or lower. It is no part of its own: any plain piece is laid like this on piers of growing height. */
function tilted(flat: PieceDef, rise: number): PieceDef {
  const paths = flat.paths.map((path) => ({ ...path, grade: rise / path.len }));
  return { ...flat, id: `${flat.id}${ON_SLOPE}${rise}`, paths, ports: portsOf(paths, (port) => flat.ports[port].joint), rise };
}

// ---------------------------------------------------------------------------
// Pieces drawn out

/** Between the name of a piece and the length that it has been drawn out to. */
const DRAWN_OUT = '~';

/** The same piece at another length. */
const longer = (def: PieceDef, length: number): PieceDef => {
  const paths = [layPath(0, 1, [length])];
  return { ...def, id: `${def.id}${DRAWN_OUT}${length}`, length, paths, ports: portsOf(paths, (port) => def.ports[port].joint) };
};

/** A piece whose length can be changed, at this one, as near as a hundredth of a millimetre. Null if it does not reach so far, or not so little. */
export function drawnOut(def: PieceDef, length: number): PieceDef | null {
  const own = boxForm(def);
  const wanted = +length.toFixed(2);
  if (!own.stretch || wanted < own.stretch[0] || wanted > own.stretch[1]) return null;
  return wanted === own.length ? own : getDef(`${own.id}${DRAWN_OUT}${wanted}`);
}

/** The piece as it comes out of the box: neither on a slope nor drawn out. */
export const boxForm = (def: PieceDef): PieceDef => getDef(levelForm(def).id.split(DRAWN_OUT)[0]);

// ---------------------------------------------------------------------------
// Finding them

/** What is behind the mark in a name, and what is before it. */
function parted(id: string, mark: string): [name: string, value: number] | null {
  const [name, value, ...more] = id.split(mark);
  return value && !more.length && `${Number(value)}` === value ? [name, Number(value)] : null;
}

function build(id: string): PieceDef | undefined {
  const slope = parted(id, ON_SLOPE);
  if (slope) {
    const [name, rise] = slope;
    const flat = find(name);
    // no lower than the table and no higher than a viaduct
    return flat && canSlope(flat) && Math.abs(rise) > 0 && Math.abs(rise) <= LEVEL ? tilted(flat, rise) : undefined;
  }
  const drawn = parted(id, DRAWN_OUT);
  if (drawn) {
    const [name, length] = drawn;
    const own = BY_ID.get(name);
    return own?.stretch && length > own.stretch[0] && length <= own.stretch[1] ? longer(own, length) : undefined;
  }
  return made(id);
}

function find(id: string): PieceDef | undefined {
  const known = BY_ID.get(id);
  if (known) return known;
  const def = build(id);
  if (def) BY_ID.set(id, def);
  return def;
}

export function isPieceId(id: string): boolean {
  return !!find(id);
}

export function getDef(id: string): PieceDef {
  const def = find(id);
  if (!def) throw new Error(`unknown track piece "${id}"`);
  return def;
}

/** A plain piece laid so that the line gains so much height on its way from the end `via` to the other one, or loses it if that is less than nothing. */
export const climbing = (flat: PieceDef, via: number, gain: number): PieceDef =>
  // laid by its far end, a piece that climbs away from the joint falls from its near end to the far one
  getDef(`${flat.id}${ON_SLOPE}${+((pathAt(flat, via)?.a === via ? 1 : -1) * gain).toFixed(3)}`);

/**
 * The piece to lay where the line is to climb (`slope` 1) or to fall (-1) from
 * the height `from` of the end that it joins by its port `via`: the same piece
 * on a slope. It gains so much for every millimetre, and less where that would
 * take it below the `least` or above the `most` that there is: the table, and
 * a viaduct.
 */
export function sloped(def: PieceDef, via: number, slope: number, from: number, grade = GRADE, { least, most } = { least: 0, most: LEVEL }): PieceDef {
  const flat = levelForm(def);
  if (!slope || !canSlope(flat)) return flat;
  const gain = Math.min(grade * flat.paths[0].len, LEVEL, slope > 0 ? most - from : from - least);
  return gain < 0.01 ? flat : climbing(flat, via, Math.sign(slope) * gain);
}

/** The radius of the tightest curve on any way through a piece. Infinity if all of them are straight. */
export const tightestOf = ({ paths }: PieceDef): number => Math.min(...paths.map(tightest));
