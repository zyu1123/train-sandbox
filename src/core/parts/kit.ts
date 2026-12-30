import { DEG, type Pose, normAngle, pose } from '../math';
import { NO_PORT, type Part, type PathDef, layPath, pathPoseAt } from '../path';

/** What a piece of track is, and what the lists of parts in this folder are put together with. */

/**
 * The two systems of track, each by the first letter of the maker whose joints
 * it has: TOMIX and KATO. An end of the one does not go into an end of the
 * other, so that an adapter has to lie between them. What nobody makes belongs
 * to one of the two as well, or nothing could be joined to it.
 */
export type System = 't' | 'k';

/** A joint where another piece can connect. */
export interface PortDef {
  /** Position in the piece's own frame; the heading points out of the piece. */
  pose: Pose;
  joint: System;
}

/** What its maker calls the part that a piece is the size of, and its number in their catalogue. */
export interface Model {
  name: string;
  no: string;
}

/**
 * What the rails lie on, where that is not ballast with wooden sleepers:
 * ballast with sleepers of concrete, the same with shoulders that reach as far
 * as those of the next track (`wide`), slabs of concrete, or the surface of a
 * street, which is paved, laid with setts, or grown over with grass.
 */
export type Bed = 'pc' | 'wide' | 'slab' | 'paved' | 'setts' | 'lawn';

/** Bridges. The track runs between the two sides of the first four, and on top of all the others. */
export type Bridge = 'truss' | 'bowed' | 'pony' | 'through' | 'trough' | 'girder' | 'decktruss' | 'arch';

/** What carries the track, where that is more than its own bed: the deck of a viaduct, a bridge, or a hill with a tunnel through it. */
export type Frame = 'viaduct' | 'tunnel' | Bridge;

/** The colours that bridges are painted in. `pale` is a light green. */
export type Tint = 'red' | 'blue' | 'green' | 'brown' | 'grey' | 'pale';

/**
 * What stands at the end of a line, where that is not two old rails bent up:
 * a block of concrete, a heap of ballast behind boards, or a frame of steel.
 */
export type Buffers = 'block' | 'heap' | 'frame';

/** An engine shed over the ends of some tracks that come from a turntable: how far from the middle of that its doors are, and the back of it, and how far apart the tracks, as an angle. */
export interface Shed {
  /** The turntable that it is for. */
  table: string;
  /** From the middle of the turntable to where the tracks begin. */
  from: number;
  doors: number;
  back: number;
  step: number;
  stalls: number;
}

export interface PieceDef {
  id: string;
  /** `double` is two tracks side by side in one piece. */
  kind: 'straight' | 'curve' | 'turnout' | 'crossing' | 'stop' | 'double' | 'turntable';
  /** Whose joints it has and whose bed it lies on. An adapter is a part of the one with an end of the other. */
  system: System;
  ports: PortDef[];
  paths: PathDef[];
  /** A piece with points in it: the paths that are open in each of the ways the points can lie. */
  states?: number[][];
  /** What sort of points they are, if they are not the plain ones that branch off a straight. */
  form?: 'wye' | 'three-way' | 'curved' | 'slip' | 'scissors' | 'crossover';
  /** Nominal dimensions, used for labels. Lengths in mm, angle in degrees. */
  length?: number;
  radius?: number;
  angle?: number;
  hand?: 'L' | 'R';
  bed?: Bed;
  /** How far the bed reaches to either side of the tracks on it, where it is wider than ballast. */
  half?: number;
  frame?: Frame;
  tint?: Tint;
  /** The piece that this one differs from in nothing but its colour. */
  like?: string;
  /** The height at which it lies when it is not joined to anything: viaducts and bridges come on piers. On the table unless given. */
  level?: number;
  /** How far a bridge hangs down below its track, where that leaves less room under it than a viaduct does. */
  depth?: number;
  /** A bridge of arches: how near to its ends its legs leave no room for a train below. */
  legs?: number;
  /** A tunnel: how far to either side of its tracks the hill reaches. */
  cover?: number;
  /** A piece on a slope: by how many millimetres its far end, port 1, lies higher than port 0. */
  rise?: number;
  model?: Model;
  /** The parts that it takes, by their ids, if there is none that it is itself: a tunnel is only a hill with other track in it. */
  takes?: readonly string[];
  /** Its length can be drawn out from the first of these to the second. */
  stretch?: readonly [least: number, most: number];
  /** The rails lie over a pit: one between walls of concrete to rake the fire of an engine out into (`ash`), or one that is open on both sides. */
  pit?: 'ash' | 'open';
  buffers?: Buffers;
  /** A turntable: how many places there are round it for a line to lead to, and how long its bridge is. Path n leads from place n across to the one opposite, and only the one that the bridge lies on is open. */
  places?: number;
  bridge?: number;
  /** What stands over the ends of its tracks. */
  shed?: Shed;
  /** Lines along which nothing else can be, though no track is there: the rim of a turntable, the walls of a shed. */
  walls?: readonly (readonly [from: Spot, to: Spot])[];
  /** Nobody sells it: it is made to measure. */
  made?: true;
}

type Spot = Pick<Pose, 'x' | 'y'>;

/** How much of the last piece of a line lies behind the face of its buffers. */
export const BUFFER_DEPTH = 9;
/** How high a viaduct stands above the table: the tallest pier of TOMIX's set, P10. */
export const LEVEL = 55;
/** Parallel tracks of either system lie this far apart. */
const SPACINGS: Readonly<Record<System, number>> = { t: 37, k: 33 };
/** The same for the system that nearly everything on the table is measured by. */
export const SPACING = SPACINGS.t;
export const spacingOf = ({ system }: Pick<PieceDef, 'system'>): number => SPACINGS[system];

/** A part of Fine Track as the catalogue has it. */
export const fine = (name: string, no: string): Model => ({ name: `${name}(F)`, no });

/** Ports are read off the ends of the paths, so the two can never disagree. */
export function portsOf(paths: readonly PathDef[], jointAt: (port: number) => System): PortDef[] {
  const ports: PortDef[] = [];
  const put = (port: number, pose: Pose): void => void (ports[port] ??= { pose, joint: jointAt(port) });
  for (const p of paths) {
    const { start } = p.bends[0];
    put(p.a, { ...start, h: normAngle(start.h + Math.PI) });
    if (p.b === NO_PORT) continue;
    const end = pathPoseAt(p, p.len);
    put(p.b, { ...end, h: normAngle(end.h) });
  }
  return ports;
}

/** What else there is to say about a piece. It is a part of T unless given, and has the joints of its own system at all of its ends unless they are. */
export type Rest = Partial<Omit<PieceDef, 'id' | 'kind' | 'ports' | 'paths'>> & { joints?: readonly System[] };

const piece = (id: string, kind: PieceDef['kind'], paths: PathDef[], { system = 't', joints, ...rest }: Rest): PieceDef =>
  ({ id, kind, system, ports: portsOf(paths, (port) => joints?.[port] ?? system), paths, ...rest });

/** How far apart two tracks in one piece lie. */
const spaced = ({ system = 't' }: Rest): number => SPACINGS[system];

export const straight = (id: string, length: number, rest: Rest = {}): PieceDef => piece(id, 'straight', [layPath(0, 1, [length])], { length, ...rest });

/** Bends left when entered from port 0. Entered from port 1 the same piece bends right. */
export const curve = (id: string, radius: number, angle: number, rest: Rest = {}): PieceDef =>
  piece(id, 'curve', [layPath(0, 1, [[radius, angle]])], { radius, angle, ...rest });

/** The end of a line. Its path runs only as far as the buffers, so a train stops there too. */
export const stop = (id: string, length: number, rest: Rest = {}): PieceDef => piece(id, 'stop', [layPath(0, NO_PORT, [length - BUFFER_DEPTH])], { length, ...rest });

/** Two straight tracks. The second (ports 2 and 3) lies to the right of the first (0 and 1). */
export const double = (id: string, length: number, rest: Rest = {}): PieceDef =>
  piece(id, 'double', [layPath(0, 1, [length]), layPath(2, 3, [length], pose(0, -spaced(rest)))], { length, ...rest });

/** The same bent to the left: `radius` is that of the second track, on the outside. */
export const doubleCurve = (id: string, radius: number, angle: number, rest: Rest = {}): PieceDef => {
  const apart = spaced(rest);
  return piece(id, 'double', [layPath(0, 1, [[radius - apart, angle]]), layPath(2, 3, [[radius, angle]], pose(0, -apart))], { radius, angle, ...rest });
};

// ---------------------------------------------------------------------------
// Where the engines live

/** From the middle of a turntable that lies to the right of the origin, `radius` away, to one of its places: they are counted on from the origin, anticlockwise. */
const fromMiddle = (radius: number, angle: number): Spot => ({ x: radius - radius * Math.cos(angle), y: -radius * Math.sin(angle) });

/** A pit with a bridge in it that turns, and the rim round it with a place for a line to lead to at every step. */
export function turntable(id: string, places: number, radius: number, bridge: number, rest: Rest = {}): PieceDef {
  const step = (2 * Math.PI) / places;
  const spotAt = (place: number): Spot => fromMiddle(radius, place * step);
  const paths = Array.from({ length: places / 2 }, (_, i) => {
    const { x, y } = spotAt(i);
    return layPath(i, i + places / 2, [2 * radius], pose(x, y, i * step));
  });
  return piece(id, 'turntable', paths, { places, bridge, walls: Array.from({ length: places }, (_, i) => [spotAt(i), spotAt(i + 1)] as const), ...rest });
}

/** The walls at either end of a shed count as if they were so much further in, or they would be in the way of those of another one right beside it. */
const INSIDE = 6.5;

/** An engine shed that joins some places of a turntable next to each other. The track in the middle of it begins at the origin, and those beside it come after that by turns to the left and to the right. */
export function engineShed(id: string, table: PieceDef, stalls: number, doors: number, back: number, rest: Rest = {}): PieceDef {
  const from = table.paths[0].len / 2;
  const step = (2 * Math.PI) / table.places!;
  /** A spot at such an angle from the middle of the turntable and so far away from it, and so far to the left of the line there. */
  const spot = (angle: number, far: number, left = 0): Spot => ({ x: far * Math.cos(angle) - left * Math.sin(angle) - from, y: far * Math.sin(angle) + left * Math.cos(angle) });
  const paths = Array.from({ length: stalls }, (_, i) => {
    const angle = Math.ceil(i / 2) * (i % 2 ? 1 : -1) * step;
    const { x, y } = spot(angle, from);
    return layPath(i, NO_PORT, [back - from - BUFFER_DEPTH], pose(x, y, angle));
  });
  const half = (stalls * step) / 2;
  const sides = [half, -half].map((angle) => {
    const left = -Math.sign(angle) * INSIDE;
    return [spot(angle, doors, left), spot(angle, back, left)] as const;
  });
  const between = Array.from({ length: stalls - 1 }, (_, i) => (i + 1 - stalls / 2) * step).map((angle) => [spot(angle, doors), spot(angle, back)] as const);
  return piece(id, 'stop', paths, { shed: { table: table.id, from, doors, back, step, stalls }, walls: [...sides, ...between], system: table.system, ...rest });
}

/** Is a spot within the walls of an engine shed, seen from its piece, or no further from them than so much? */
export function isInShed({ from, doors, back, step, stalls }: Shed, x: number, y: number, beyond: number): boolean {
  const [far, angle] = [Math.hypot(x + from, y), Math.atan2(y, x + from)];
  return far > doors - beyond && far < back / Math.cos(step / 2) + beyond && Math.abs(angle) < (stalls * step) / 2 + beyond / far;
}

// ---------------------------------------------------------------------------
// Points and crossings

const turned = (hand: 'L' | 'R', degrees: number): number => (hand === 'L' ? degrees : -degrees);

/** Port 0 is the toe, port 1 the straight leg, port 2 the diverging leg. */
export function turnout(id: string, length: number, radius: number, angle: number, hand: 'L' | 'R', rest: Rest = {}): PieceDef {
  const paths = [layPath(0, 1, [length]), layPath(0, 2, [[radius, turned(hand, angle)]])];
  return piece(id, 'turnout', paths, { states: [[0], [1]], length, radius, angle, hand, ...rest });
}

/** Both legs diverge, the first to the left and the second to the right. */
export function wye(id: string, radius: number, angle: number, rest: Rest = {}): PieceDef {
  const paths = [layPath(0, 1, [[radius, angle]]), layPath(0, 2, [[radius, -angle]])];
  return piece(id, 'turnout', paths, { states: [[0], [1]], form: 'wye', radius, angle, ...rest });
}

/**
 * Three ways from one toe: straight on, off to the side of `hand` on the
 * radius `first`, and further on to the other side on the tighter radius
 * `second`. The two legs mirror each other where they end.
 */
export function threeWay(id: string, length: number, first: number, second: number, angle: number, hand: 'L' | 'R', rest: Rest = {}): PieceDef {
  const lead = (first - second) * Math.tan((angle * DEG) / 2);
  const paths = [
    layPath(0, 1, [length]),
    layPath(0, 2, [[first, turned(hand, angle)]]),
    layPath(0, 3, [lead, [second, -turned(hand, angle)], lead]),
  ];
  return piece(id, 'turnout', paths, { states: [[0], [1], [2]], form: 'three-way', length, radius: first, angle, hand, ...rest });
}

/** Both ways bend to the side of `hand`, the first on the wider radius `outer` and the second on `inner`. */
export function curvedTurnout(id: string, outer: number, inner: number, angle: number, hand: 'L' | 'R', rest: Rest = {}): PieceDef {
  const paths = [layPath(0, 1, [[outer, turned(hand, angle)]]), layPath(0, 2, [[inner, turned(hand, angle)]])];
  return piece(id, 'turnout', paths, { states: [[0], [1]], form: 'curved', radius: outer, angle, hand, ...rest });
}

/** The path of a second track through the middle of a straight one of `length`, which it leaves to the side of `hand`. */
function through(length: number, second: number, angle: number, hand: 'L' | 'R'): PathDef {
  const h = turned(hand, angle) * DEG;
  return layPath(2, 3, [second], pose((length - second * Math.cos(h)) / 2, (-second * Math.sin(h)) / 2, h));
}

/** Two straight tracks through one another. Nothing passes from the one (ports 0, 1) to the other (2, 3). */
export const crossing = (id: string, length: number, second: number, angle: number, hand: 'L' | 'R', rest: Rest = {}): PieceDef =>
  piece(id, 'crossing', [layPath(0, 1, [length]), through(length, second, angle, hand)], { length, angle, hand, ...rest });

/** A crossing with a way from either track over to the other. The points at both ends of it are thrown together: all ways straight on, or both of those across. */
export function slip(id: string, length: number, radius: number, angle: number, hand: 'L' | 'R', rest: Rest = {}): PieceDef {
  const second = length / Math.cos(angle * DEG);
  const cut = radius * Math.tan((angle * DEG) / 2); // from where the tracks meet to where the bend between them begins
  const [near, far] = [length / 2 - cut, second / 2 - cut];
  const across = through(length, second, angle, hand);
  const paths = [
    layPath(0, 1, [length]),
    across,
    layPath(0, 3, [near, [radius, turned(hand, angle)], far]),
    layPath(2, 1, [far, [radius, -turned(hand, angle)], near], across.bends[0].start),
  ];
  return piece(id, 'turnout', paths, { states: [[0, 1], [2, 3]], form: 'slip', length, radius, angle, hand, ...rest });
}

/** The curve by which a line goes over to the next track: its radius and how many degrees it turns before it turns back. */
type Over = readonly [radius: number, degrees: number];

/** The parts of a way over to the next track in just this length, to the right from its beginning on: straight, bent, straight on, bent back, and straight again. */
function wayOver(length: number, apart: number, [radius, degrees]: Over): Part[] {
  const [s, c] = [Math.sin(degrees * DEG), Math.cos(degrees * DEG)];
  const between = (apart - 2 * radius * (1 - c)) / s;
  const lead = (length - 2 * radius * s - between * c) / 2;
  return [lead, [radius, -degrees], between, [radius, degrees], lead];
}

/** The same the other way about. */
const mirrored = (parts: readonly Part[]): Part[] => parts.map((part) => (typeof part === 'number' ? part : [part[0], -part[1]]));

/** Two parallel tracks and a way from either to the other, which cross in the middle. All four points are thrown together. */
export function scissors(id: string, length: number, rest: Rest = {}, over?: Over): PieceDef {
  // unless it is known better: two arcs, one after the other, that take a line over to the next track in just this length
  const apart = spaced(rest);
  const angle = over?.[1] ?? (2 * Math.atan(apart / length)) / DEG;
  const radius = over?.[0] ?? length / 2 / Math.sin(angle * DEG);
  const parts: Part[] = over ? wayOver(length, apart, over) : [[radius, -angle], [radius, angle]];
  const beside = pose(0, -apart);
  const paths = [layPath(0, 1, [length]), layPath(2, 3, [length], beside), layPath(0, 3, parts), layPath(2, 1, mirrored(parts), beside)];
  return piece(id, 'turnout', paths, { states: [[0, 1], [2, 3]], form: 'scissors', length, radius: Math.round(radius), angle: Math.round(angle), ...rest });
}

/** Two parallel tracks and one way over: from the first to the second for whoever comes from their near ends (`hand` R), or from the second to the first (L). Both points are thrown together. */
export function crossover(id: string, length: number, hand: 'L' | 'R', over: Over, rest: Rest = {}): PieceDef {
  const apart = spaced(rest);
  const parts = wayOver(length, apart, over);
  const beside = pose(0, -apart);
  const paths = [
    layPath(0, 1, [length]),
    layPath(2, 3, [length], beside),
    hand === 'R' ? layPath(0, 3, parts) : layPath(2, 1, mirrored(parts), beside),
  ];
  return piece(id, 'turnout', paths, { states: [[0, 1], [2]], form: 'crossover', length, radius: Math.round(over[0]), angle: Math.round(over[1]), hand, ...rest });
}
