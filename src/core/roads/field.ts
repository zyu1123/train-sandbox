import { clamp } from '../math';
import { type Course, besideCourse } from './course';
import type { Strand } from './strands';

/**
 * How far a spot is outside the roads, or how deep inside of them: that is all
 * it takes to draw them, for whatever is painted on a road runs so far from its
 * edge. At a junction the edges run round the corners.
 */

/** The corners of a dead end are so round, but no rounder than fits. */
const CORNER = 6;
/** One that is cut off runs on so far, and is cut by whoever draws it: then its lines run up to the cut, and not along it. */
export const BEYOND = 12;
/** How round the corners of a junction are, for every millimetre of half the width of the narrower road. */
const ROUND = 0.7;
/** Two roads that lie along each other, no further turned than the first of these, are not made one with round corners. From the second on they are, all the way. */
const [ALONG, APART] = [0.17, 0.5];

/** So far off a road can still have a say in how the edge of another one runs. */
export const NEAR = 14;

/** Part of a strand: from one of the spots of its course to another. */
export interface Part {
  strand: Strand;
  from: number;
  to: number;
}

/** On its last few millimetres a road grows as wide or as narrow as what goes on from there. */
const NARROWS = 45;

/** The most that half of a road measures anywhere. */
export const widest = ({ half, tips }: Strand): number => Math.max(half, ...tips);

/** So near an end where another road goes on, the two of them have no round corner with each other: what turns there is one road. */
const ONWARD = 120;

/** Which way that road leads that was asked about last, and whether that is near such an end. */
let [there, onward] = [0, false];

/** How far a spot is outside one strand. What is cut off, or has been laid, is over at its end for whoever wants to know where it `stops`. */
function outside({ strand: { course, half, ends, tips, mains, laid }, from, to }: Part, x: number, y: number, stops: boolean): number {
  const { s, dist, aside, past, at } = besideCourse(course, x, y, from, to);
  there = course.h[at];
  const which = s < course.len / 2 ? 0 : 1;
  const how = ends[which];
  const left = which ? course.len - s : s;
  onward = how === 'over' && left < ONWARD;
  const tip = tips[which];
  const wide = tip === half || left > NARROWS ? half : tip + (half - tip) * smooth(left / NARROWS);
  // what goes on from there may do so at an angle, and then the corner is round
  if (how === 'ring' || left > 3 * wide || (how === 'over' && !(laid && stops))) return dist - wide;
  const main = mains[which];
  if (main) return Math.max(dist - wide, -main.side * besideCourse(main.course, x, y).aside);
  const across = (past ? Math.abs(aside) : dist) - wide;
  // how far beyond the line across its end, which is less than nothing before it
  const i = which ? course.count - 1 : 0;
  const ahead = (x - course.x[i]) * Math.cos(course.h[i]) + (y - course.y[i]) * Math.sin(course.h[i]);
  const beyond = (which ? ahead : -ahead) - (how === 'cut' && !stops ? BEYOND : 0);
  if (how !== 'dead') return Math.max(across, beyond);
  const r = Math.min(CORNER, 0.7 * wide);
  const [a, b] = [across + r, beyond + r];
  return Math.hypot(Math.max(a, 0), Math.max(b, 0)) + Math.min(Math.max(a, b), 0) - r;
}

const smooth = (t: number): number => t * t * (3 - 2 * t);

/** Two of them as one, whose edges run on into each other in a curve of this radius. */
const together = (a: number, b: number, r: number): number => Math.max(r, Math.min(a, b)) - Math.hypot(Math.max(r - a, 0), Math.max(r - b, 0));

/** How far a spot is outside all of these roads, or inside if that is less than nothing. */
export function outsideAll(parts: readonly Part[], x: number, y: number, stops = false): number {
  let [all, narrow, way, goesOn] = [Infinity, Infinity, 0, false];
  for (let i = 0; i < parts.length; ) {
    const { half, laid } = parts[i].strand;
    let [one, own, ownGoesOn] = [Infinity, 0, false];
    // those that have been laid come last, and have such corners with each other as they have
    do {
      const dist = outside(parts[i], x, y, stops);
      if (dist < one) [one, own, ownGoesOn] = [dist, there, onward];
    } while (++i < parts.length && laid);
    const most = ROUND * Math.min(narrow, half);
    const r = one < most && all < most && !(goesOn && ownGoesOn) ? most * clamp((Math.abs(Math.sin(way - own)) - ALONG) / (APART - ALONG), 0, 1) : 0;
    if (one < all) [way, goesOn] = [own, ownGoesOn];
    all = r > 0.01 && one < r && all < r ? together(all, one, r) : Math.min(all, one);
    narrow = Math.min(narrow, half);
  }
  return all;
}

/** Those parts of the strands that come within `reach` of a rectangle, each of them once for every time that it does. */
export function partsIn(strands: readonly Strand[], west: number, south: number, east: number, north: number, reach: number): Part[] {
  const parts: Part[] = [];
  for (const strand of strands) {
    const { course: { x, y, count } } = strand;
    const far = reach + widest(strand);
    let [from, to] = [-1, -1];
    for (let i = 0; i + 1 < count; i++) {
      const isNear = Math.max(x[i], x[i + 1]) > west - far && Math.min(x[i], x[i + 1]) < east + far && Math.max(y[i], y[i + 1]) > south - far && Math.min(y[i], y[i + 1]) < north + far;
      if (!isNear) continue;
      if (from < 0) from = i;
      to = i + 1;
    }
    // a road that comes back is one part all the same: it never makes a junction with itself but where it crosses
    if (from >= 0) parts.push({ strand, from, to });
  }
  return parts;
}

/** An end where a strand has to be cut off: beyond the line across it there is something else. */
export interface CutOff {
  x: number;
  y: number;
  /** Which way it is out of the road. */
  c: number;
  s: number;
  half: number;
}

export const cutsOf = (strands: readonly Strand[]): CutOff[] =>
  strands.flatMap(({ course, tips, ends }) => ends.flatMap((how, i) => (how === 'cut' ? [cutAt(course, i, tips[i])] : [])));

function cutAt({ x, y, h, count }: Course, which: number, half: number): CutOff {
  const i = which ? count - 1 : 0;
  const out = which ? h[i] : h[i] + Math.PI;
  return { x: x[i], y: y[i], c: Math.cos(out), s: Math.sin(out), half };
}
