import { type PlacedPiece, pieceTrace } from '../layout';
import { clamp, compose, seenFrom } from '../math';
import { type PathDef, nearestOnPath, pathPoseAt } from '../path';
import { BUFFER_DEPTH, type PieceDef, getDef, staysDown } from '../pieces';
import { CELL, HIGHEST } from './field';

/**
 * What a track asks of the ground: none of it may lie in the way of the
 * trains, so that a hill is cut through; and plain track on the table lies on
 * something, so that a river stops at the bank it lies on.
 */

/** Ground that is level at the corners of the grid so far round a thing is level under all of it. */
export const MARGIN = CELL * Math.SQRT2;
/** Half a roadbed of ballast. */
const BED = 9.25;
/** How much the sides of a cutting rise for every millimetre away from what is cut free, and the ground falls round a terrace. */
export const CUTTING = 1.7;
export const FALL = 1.2;
/** The same for the bank that a track lies on across a hollow. */
const BANK = 1 / 1.5;
/** Where a bank ends it goes on for so long, and then falls off like a terrace: beyond it there may be a bridge. */
const ONWARD = 3;
/** Further from its middle than this no track has anything to do with the ground. */
export const REACH = 38 + HIGHEST / CUTTING;

/** A straight line or an arc as it lies on the table: where it begins and which way it leads there, by cosine and sine, its radius, which is less than nothing if it bends to the right, and the middle of its circle. */
interface Line {
  x: number;
  y: number;
  c: number;
  s: number;
  r: number;
  cx: number;
  cy: number;
}

/** One way through a piece of track. */
export interface Way {
  piece: PlacedPiece;
  path: PathDef;
  /** All of it, unless it is put together from several: the ground looks for the nearest spot on it a great many times. */
  line: Line | null;
  /** The ground is level so far to either side of it. */
  level: number;
  /** What carries it reaches so far down below it. Zero for track that can lie on the ground. */
  under: number;
  /** It cannot lie anywhere else, and has that brought up to it however high it is. */
  rests: boolean;
  /** Its bed runs on so far beyond the end of the path. */
  beyond: number;
  /** The rectangle round all the track of the piece. */
  round: Rectangle;
}

export type Rectangle = readonly [west: number, south: number, east: number, north: number];

/** What lies between two spots of the track bulges out of the rectangle round these by less than this. */
const BULGE = 0.5;

function roundOf(piece: PlacedPiece): Rectangle {
  let [west, south, east, north] = [Infinity, Infinity, -Infinity, -Infinity];
  const { points } = pieceTrace(piece);
  for (let i = 0; i < points.length; i += 2) {
    west = Math.min(west, points[i]);
    east = Math.max(east, points[i]);
    south = Math.min(south, points[i + 1]);
    north = Math.max(north, points[i + 1]);
  }
  return [west - BULGE, south - BULGE, east + BULGE, north + BULGE];
}

/** How deep each sort of bridge is, from the bed of its track down to its underside, and a little air. */
const DEPTH: Partial<Record<NonNullable<PieceDef['frame']>, number>> = { viaduct: 8, girder: 11, through: 5, trough: 4, pony: 3, truss: 3.4, bowed: 3.4, decktruss: 35, arch: 8 };

function lineOf({ pose }: PlacedPiece, { bends }: PathDef): Line | null {
  if (bends.length !== 1) return null;
  const [{ start, k }] = bends;
  const { x, y, h } = compose(pose, start);
  const [c, s, r] = [Math.cos(h), Math.sin(h), k ? 1 / k : 0];
  return { x, y, c, s, r, cx: x - r * s, cy: y + r * c };
}

const known = new WeakMap<PlacedPiece, readonly Way[]>();

/** All the ways through a piece, in the order of its paths. */
export function waysOf(piece: PlacedPiece): readonly Way[] {
  let ways = known.get(piece);
  if (!ways) {
    const def = getDef(piece.def);
    const { paths, half = 0, frame, kind, places, shed } = def;
    const under = (frame && DEPTH[frame]) ?? 0;
    // the ways out of a turntable, and those into a shed, lead away from each other, and the ground between them belongs to them
    const apart = places ? paths[0].len / 2 * Math.tan(Math.PI / places) : shed ? shed.back * Math.tan(shed.step / 2) : 0;
    const round = roundOf(piece);
    ways = paths.map((path) => ({ piece, path, line: lineOf(piece, path), level: Math.max(BED, half, apart) + MARGIN, under, rests: staysDown(def), beyond: kind === 'stop' ? BUFFER_DEPTH : 0, round }));
    known.set(piece, ways);
  }
  return ways;
}

/** The spot of a track that is nearest to one on the table: how far along it that is, how far off, and how high the track lies there. */
export interface Foot {
  s: number;
  dist: number;
  z: number;
}

/** The same, on the part of the track from `from` to `to`. */
export function footOn({ piece: { pose }, path, line }: Way, x: number, y: number, from = 0, to = path.len): Foot {
  const { s, dist } = line ? nearestOnLine(line, x, y, from, to) : nearestOf(path, seenFrom(pose, x, y), from, to);
  return { s, dist, z: pose.z + path.grade * s };
}

const nearestOf = (path: PathDef, at: { x: number; y: number }, from: number, to: number): Pick<Foot, 's' | 'dist'> => nearestOnPath(path, at.x, at.y, from, to);

function nearestOnLine({ x: x0, y: y0, c, s: n, r, cx, cy }: Line, x: number, y: number, from: number, to: number): Pick<Foot, 's' | 'dist'> {
  if (!r) {
    const [dx, dy] = [x - x0, y - y0];
    const on = dx * c + dy * n;
    const s = clamp(on, from, to);
    return { s, dist: Math.sqrt((dy * c - dx * n) ** 2 + (on - s) ** 2) };
  }
  // so far round the middle of the circle from where it begins
  const [ax, ay, bx, by] = [x0 - cx, y0 - cy, x - cx, y - cy];
  const on = Math.atan2(ax * by - ay * bx, ax * bx + ay * by) * r;
  const s = clamp(on, from, to);
  if (s === on) return { s, dist: Math.abs(Math.sqrt(bx * bx + by * by) - Math.abs(r)) };
  const [ec, es] = [Math.cos(s / r), Math.sin(s / r)];
  return { s, dist: Math.sqrt((ax * ec - ay * es - bx) ** 2 + (ax * es + ay * ec - by) ** 2) };
}

/** Is any of a piece nearer to a spot than this? It is only a guess, but never wrong about one that is. */
export function mayReach(piece: PlacedPiece, x: number, y: number, far: number): boolean {
  const { cx, cy, radius } = pieceTrace(piece);
  return (x - cx) ** 2 + (y - cy) ** 2 <= (radius + far) ** 2;
}

/** Ground that reaches up to a track in the air comes so far up round the foot of its bed: the heads of its piers are as high as that foot, and would share a plane with it. */
const LAP = 0.3;

/** The underside of what carries a track, where that lies so high. What rests on the table is let into it. */
export const undersideOf = ({ under }: Way, z: number): number => (under ? Math.max(z - under, Math.min(z, 0)) : z + LAP * Math.min(Math.max(z, 0), 1));

/** No higher than this may the ground be there. */
export const mostBeside = (way: Way, { dist, z }: Foot, steep = CUTTING): number => undersideOf(way, z) + Math.max(dist - way.level, 0) * steep;

/** A track no higher than this lies on the ground even if there is a hollow under it. Whatever is higher stands on piers. */
export const LOW = 2;
/** Ground that is nearly as high as a track on piers is made as high: it would look as if it had been left out. */
export const NEARLY = 8;

/** All of a way, or a part of it. */
interface Section {
  way: Way;
  from: number;
  to: number;
}

/** How high the lower end of such a stretch is, and the higher one. */
function endsOf({ way: { piece: { pose }, path }, from, to }: Section): [low: number, high: number] {
  const [a, b] = [pose.z + path.grade * from, pose.z + path.grade * to];
  return a < b ? [a, b] : [b, a];
}

/** Can a part of a track stand on piers that are so low that the ground nearly reaches it? */
export const isRaised = (part: Section): boolean => !part.way.under && !part.way.rests && endsOf(part)[1] > LOW;

/** Ground that is no higher than `top` is raised no further than that to a part of a track on piers. */
export function raisedTo(part: Section, top: number): number {
  const [low, high] = endsOf(part);
  return top > 0 && undersideOf(part.way, low) - top < 2 * NEARLY ? Math.max(top, undersideOf(part.way, high)) : top;
}

/** Further away from a track on piers than this no ground is raised to it. */
export const raisesBeside = ({ level }: Way): number => level + NEARLY / FALL;

/** A part of a track has a say no further away than this in ground that is nowhere higher than `top` nor lower than `low`: in how high that may be, and in how low. Less than nothing if it has none. */
export function saysWithin(part: Section, top: number, low: number): [most: number, least: number] {
  const { way } = part;
  const { level, under, rests, beyond } = way;
  const [down, up] = endsOf(part);
  const roof = undersideOf(way, down);
  const foot = under ? -Infinity : rests && up > LOW ? up : down > LOW ? -Infinity : 0;
  return [roof < top ? level + (top - roof) / CUTTING : -1, foot > low ? level + ONWARD + beyond + (foot - low) * (1 / BANK + 1 / FALL) : -1];
}

/** Ground of a height beside such a track, raised to it if it is not far below. */
export function filled(way: Way, { dist, z }: Foot, h: number): number {
  const { level, under } = way;
  const missing = undersideOf(way, z) - h;
  if (under || z <= LOW || h <= 0 || missing <= 0 || missing >= 2 * NEARLY) return h;
  return h + Math.min(missing, 2 * NEARLY - missing) * Math.min(h / 4, 1) - Math.max(dist - level, 0) * FALL;
}

/** No lower than this may the ground be there: plain track on the table needs something to lie on, and what is for the ground only does so anywhere. */
export function leastBeside(way: Way, { s, dist, z }: Foot, x: number, y: number): number {
  const isHigh = z > LOW;
  if (way.under || (isHigh && !way.rests)) return -Infinity;
  const [foot, bank] = isHigh ? [z, FALL] : [0, BANK];
  if (s > 0 && s < way.path.len) return foot + Math.min(way.level - dist, 0) * bank;
  // past an end of the track
  const end = compose(way.piece.pose, pathPoseAt(way.path, s));
  const [dx, dy] = [x - end.x, y - end.y];
  const on = Math.abs(dx * Math.cos(end.h) + dy * Math.sin(end.h)) - ONWARD - (s ? way.beyond : 0);
  const aside = Math.abs(dy * Math.cos(end.h) - dx * Math.sin(end.h)) - way.level;
  return foot - Math.hypot(Math.max(on, 0) * FALL, Math.max(aside, 0) * bank);
}
