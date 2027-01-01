import type { SceneryItem } from '../layout';
import { DEG, type Pose, normAngle, pose } from '../math';
import { type WaySpot, bearing, besideCourse, courseOf, onCourse } from './course';
import { coursesOf, halfOf, hasSides, openEnds, widthOfRoad } from './drawn';
import { isOnCourse } from './strands';

/**
 * What becomes of a road whose next spot is where somebody points. It is joined
 * to the end or to the side of another one if they point at that, goes straight
 * on if that is about where they point, and has a round corner where it turns
 * off from a straight stretch. What has been drawn stays as it is, as far as
 * that can be.
 */

type Point = Pick<WaySpot, 'x' | 'y'>;

/** A road as far as it goes, and whether that is where it is joined to another one. */
export interface Drawing {
  spots: WaySpot[];
  joins: boolean;
}

/** It goes straight if somebody points no further off that way than this. */
const STRAIGHT = 4 * DEG;
/** With nothing else to go by it runs along the table, or at one of these angles to it. */
const EVERY = 15 * DEG;
/** It comes to another road at a right angle, or leaves it at one, if it would be no further off that than this. */
const SQUARE = 40 * DEG;
/** Turning off from a straight stretch by more than this takes a corner, and by less only a bend. Nor does it have a corner if it all but turns back. */
const [SHARP, BACK] = [45 * DEG, 140 * DEG];

const apart = (a: Point, b: Point): number => Math.hypot(a.x - b.x, a.y - b.y);
const isOn = (road: SceneryItem, { x, y }: Point): boolean => hasSides(road) && coursesOf(road).some((course) => isOnCourse(course, widthOfRoad(road), x, y));

/** The end that is nearest of those from which no road goes on. */
function endAt(roads: readonly SceneryItem[], at: Point, within: number): Pose | null {
  const all = roads.flatMap((road) => openEnds(road).map((end) => ({ road, end })));
  let [best, found]: [number, Pose | null] = [within, null];
  for (const { road, end } of all) {
    const far = apart(end, at);
    if (far >= best || all.some((other) => other.end !== end && apart(other.end, end) < 1) || roads.some((other) => other !== road && isOn(other, end))) continue;
    [best, found] = [far, end];
  }
  return found;
}

/** The middle of the road that somebody points at, or to within so much of its edge, which way that leads, and half its width. */
function sideAt(roads: readonly SceneryItem[], { x, y }: Point, within: number): (Pose & { half: number }) | null {
  let [best, found]: [number, (Pose & { half: number }) | null] = [within, null];
  for (const road of roads) {
    if (!hasSides(road)) continue;
    for (const course of coursesOf(road)) {
      const { dist, s } = besideCourse(course, x, y);
      const half = widthOfRoad(road);
      if (dist - half >= best) continue;
      const on = onCourse(course, s);
      [best, found] = [dist - half, { ...pose(on.x, on.y, on.h), half }];
    }
  }
  return found;
}

/** The same of the road itself, if somebody points at a part of it that it has long left behind. */
function ownSide(spots: readonly WaySpot[], half: number, { x, y }: Point): Pose | null {
  const course = courseOf(spots);
  let clear = course.count - 1;
  while (clear > 0 && course.len - course.s[clear] < 4 * half) clear--;
  if (!clear) return null;
  const { dist, s } = besideCourse(course, x, y, 0, clear);
  const on = onCourse(course, s);
  return dist < half ? pose(on.x, on.y, on.h) : null;
}

/** Square to a road that leads this way, if something that goes that way all but is. */
function squarely(road: number, way: number): number | undefined {
  return [road + Math.PI / 2, road - Math.PI / 2].map(normAngle).find((h) => Math.abs(normAngle(way - h)) < SQUARE);
}

const heading = (h: number | undefined): Pick<WaySpot, 'h'> => (h === undefined ? {} : { h });

/** Where somebody points, if it is all but straight that way. */
function along(from: Point, at: Point, h: number, most: number): WaySpot | null {
  const [far, off] = [apart(from, at), normAngle(bearing(from, at) - h)];
  if (Math.abs(off) > STRAIGHT || Math.abs(Math.sin(off)) * far > most) return null;
  const on = far * Math.cos(off);
  return { x: from.x + on * Math.cos(h), y: from.y + on * Math.sin(h), h };
}

const isStraight = (a: WaySpot, b: WaySpot, h: number): boolean => Math.abs(normAngle(bearing(a, b) - h)) < 0.01;

/** One more spot. If it is off to the side of a straight stretch there is a corner where that ends, and it goes straight on from there. */
function withSpot(spots: readonly WaySpot[], to: WaySpot, half: number, sharp: number): WaySpot[] {
  const [before, last] = [spots[spots.length - 2], spots[spots.length - 1]];
  if (!before || last.h === undefined || !isStraight(before, last, last.h)) return [...spots, to];
  const way = bearing(last, to);
  const turn = Math.abs(normAngle(way - last.h));
  if (turn < sharp || turn > BACK) return [...spots, to];
  const room = apart(before, last);
  const cut = Math.min((2 * half + 14) * Math.tan(turn / 2), room, 0.9 * apart(last, to));
  const into: WaySpot = { x: last.x - cut * Math.cos(last.h), y: last.y - cut * Math.sin(last.h), h: last.h };
  const out: WaySpot = { x: last.x + cut * Math.cos(way), y: last.y + cut * Math.sin(way), h: way };
  return [...spots.slice(0, -1), ...(room - cut < 1 ? [] : [into]), out, { h: way, ...to }];
}

/** Where a road begins: on from the end of another one, out of its side, or wherever somebody points. */
export function beginning(roads: readonly SceneryItem[], at: Point, reach: number): { spot: WaySpot; joins: boolean } {
  const end = endAt(roads, at, reach);
  if (end) return { spot: { x: end.x, y: end.y, h: end.h }, joins: true };
  const { x, y } = sideAt(roads, at, reach / 3) ?? at;
  return { spot: { x, y }, joins: x !== at.x || y !== at.y };
}

/** A road of which no more is to be seen than its width is so long, and one that comes out of the side of another so much longer than to the edge of that. */
const [STUB, SPUR] = [0.5, 14];

/** The first bit of a road that is to begin there, while nobody has said yet where it goes. Out of another road it comes on the side where somebody points. */
export function firstBit({ x, y, h }: WaySpot, roads: readonly SceneryItem[], at: Point): WaySpot[] {
  const main = h === undefined ? sideAt(roads, { x, y }, 0) : null;
  const left = main && (at.y - y) * Math.cos(main.h) >= (at.x - x) * Math.sin(main.h);
  const way = main ? normAngle(main.h + (left ? Math.PI / 2 : -Math.PI / 2)) : (h ?? 0);
  const long = main ? main.half + SPUR : STUB;
  return [{ x, y, h: way }, { x: x + long * Math.cos(way), y: y + long * Math.sin(way), h: way }];
}

/** Which way a ring leads where it closes: along the circle through that spot and those on either side of it. */
const roundThrough = (before: Point, at: Point, after: Point): number => bearing(before, at) + normAngle(bearing(at, after) - bearing(before, after));

/** The road of these spots, drawn on to where somebody points, beside all the other roads. Null if it has got there already. */
export function drawnOn(kind: string, before: readonly WaySpot[], roads: readonly SceneryItem[], at: Point, reach: number): Drawing | null {
  const half = halfOf(kind);
  const [first, second] = before;
  const last = before[before.length - 1];
  if (apart(last, at) < Math.max(half, reach / 3)) return null;

  // round to where it began
  if (before.length > 2 && apart(first, at) < reach && !roads.some((road) => isOn(road, first))) {
    const h = first.h ?? roundThrough(last, first, second);
    return { spots: withSpot([{ ...first, h }, ...before.slice(1)], { x: first.x, y: first.y, h }, half, SHARP), joins: true };
  }

  const isFirst = before.length === 1;
  const main = isFirst && last.h === undefined ? sideAt(roads, last, 0) : null;
  const start: WaySpot = main ? { ...last, ...heading(squarely(main.h, bearing(last, at))) } : last;
  const spots = [...before.slice(0, -1), start];

  const end = endAt(roads, at, reach);
  if (end && apart(end, first) > 1) return { spots: withSpot(spots, { x: end.x, y: end.y, h: normAngle(end.h + Math.PI) }, half, SHARP), joins: true };
  const side = sideAt(roads, at, reach / 3) ?? ownSide(before, half, at);
  if (side && !(isFirst && apart(side, first) < 3 * half)) {
    const bare = withSpot(spots, { x: side.x, y: side.y }, half, SHARP);
    const { h, count } = courseOf(bare);
    return { spots: [...bare.slice(0, -1), { x: side.x, y: side.y, ...heading(squarely(side.h, h[count - 1])) }], joins: true };
  }

  const way = isFirst ? start.h : courseOf(spots).h.at(-1);
  const on = way === undefined ? null : along(start, at, way, reach / 4);
  if (on) return { spots: [...spots.slice(0, -1), { ...start, h: way }, on], joins: false };
  // with a straight stretch before it, or nothing at all, it keeps to those angles
  const off = isFirst === (start.h === undefined) ? along(start, at, Math.round(bearing(start, at) / EVERY) * EVERY, reach / 4) : null;
  if (off) return { spots: isFirst ? [{ ...start, h: off.h }, off] : withSpot(spots, off, half, DEG), joins: false };
  return { spots: withSpot(spots, { x: at.x, y: at.y }, half, SHARP), joins: false };
}

const reversed = (spots: readonly WaySpot[]): WaySpot[] => [...spots].reverse().map(({ x, y, h }) => ({ x, y, ...heading(h === undefined ? h : normAngle(h + Math.PI)) }));

/** The road of these spots, with one of them pulled to where somebody points. */
export function pulled(kind: string, spots: readonly WaySpot[], which: number, roads: readonly SceneryItem[], at: Point, reach: number): Drawing {
  const last = spots.length - 1;
  const isRing = last > 2 && apart(spots[0], spots[last]) < 1;
  if (isRing && (!which || which === last)) {
    const joint = { x: at.x, y: at.y, h: roundThrough(spots[last - 1], at, spots[1]) };
    return { spots: [joint, ...spots.slice(1, -1), joint], joins: false };
  }
  if (!which) {
    const { spots: back, joins } = pulled(kind, reversed(spots), last, roads, at, reach);
    return { spots: reversed(back), joins };
  }
  // its neighbours lead another way now, unless they have to go on straight, or out of another road
  const loose = spots.map((spot, i): WaySpot => {
    const { x, y, h } = spot;
    if (h === undefined || Math.abs(i - which) > 1) return spot;
    if (i !== which) {
      const beyond = spots[2 * i - which];
      const stays = beyond ? isStraight(...(i < which ? [beyond, spot] as const : [spot, beyond] as const), h) : isRing || roads.some((road) => isOn(road, spot) || openEnds(road).some((end) => apart(end, spot) < 1));
      if (stays) return spot;
    }
    return { x, y };
  });
  if (which === last) return drawnOn(kind, loose.slice(0, -1), roads, at, reach) ?? { spots: [...spots], joins: false };
  loose[which] = { x: at.x, y: at.y };
  return { spots: loose, joins: false };
}
