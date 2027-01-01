import type { SceneryItem } from '../layout';
import { type Pose, isAlike, normAngle } from '../math';
import { type Surface, getSceneryDef } from '../scenery/catalogue';
import { type Course, besideCourse, onCourse } from './course';
import { type Drawn, courseFor, coursesOf, endsOfCourse, halfOf, hasSides, isDrawn, openEnds, widthOfRoad } from './drawn';

/**
 * What the drawn roads of a table are made of once they are joined up. Those
 * that meet end to end are one strand, however many they are; one that runs
 * into the side of another makes a junction there, and so does a third one that
 * comes to where two meet.
 */

/** Where two of them meet the first of these goes on as if the other were not there. */
export const SURFACES: readonly Surface[] = ['asphalt', 'dirt', 'path'];

/**
 * How a strand ends: by itself, with its edge running round it; on another road that it has run into; where one goes on
 * that is wider or narrower; or cut off, because something else goes on from there. A ring has no ends at all.
 */
export type End = 'dead' | 'into' | 'over' | 'cut' | 'ring';

/** The road that another one runs into, and on which side of it that comes from: 1 is the left. */
export interface Main {
  course: Course;
  side: 1 | -1;
}

export interface Strand {
  course: Course;
  half: number;
  surface: Surface;
  ends: readonly [End, End];
  /** Half its width at its very ends, where it grows as wide or as narrow as what goes on from there. */
  tips: readonly [number, number];
  /** What each of its ends runs into. */
  mains: readonly [Main | null, Main | null];
  /** A road that has been laid length by length, and is there already. It is only here for what runs into it. */
  laid?: SceneryItem;
}

/** Ends no further apart than this meet. */
const MEET = 1;
/** Two roads that meet at no sharper an angle than this are one that goes on. */
const ON = (75 * Math.PI) / 180;

interface RoadEnd {
  road: number;
  /** Which of its ends. */
  which: 0 | 1;
  at: Pose;
}

const surfaceOf = (kind: string): Surface => getSceneryDef(kind).surface ?? 'asphalt';

const meet = (a: Pose, b: Pose): boolean => Math.abs(a.x - b.x) < MEET && Math.abs(a.y - b.y) < MEET;

/** Which end goes on in which other one: of all that meet at a spot, those two first that lead straightest on. */
function pairsOf(ends: readonly RoadEnd[], kinds: readonly string[]): Map<RoadEnd, RoadEnd> {
  const found: { a: RoadEnd; b: RoadEnd; turn: number }[] = [];
  ends.forEach((a, i) => {
    for (const b of ends.slice(i + 1)) {
      if (kinds[a.road] !== kinds[b.road] || !meet(a.at, b.at)) continue;
      const turn = Math.abs(normAngle(a.at.h - b.at.h + Math.PI));
      if (turn < ON) found.push({ a, b, turn });
    }
  });
  const pairs = new Map<RoadEnd, RoadEnd>();
  for (const { a, b } of found.sort((p, q) => p.turn - q.turn)) {
    if (pairs.has(a) || pairs.has(b)) continue;
    pairs.set(a, b).set(b, a);
  }
  return pairs;
}

/** Several courses one after the other, each gone along forwards or backwards. */
function strung(parts: readonly { course: Course; back: boolean }[]): Course {
  if (parts.length === 1 && !parts[0].back) return parts[0].course;
  const [x, y, h, s]: number[][] = [[], [], [], []];
  let [before, tightest] = [0, Infinity];
  for (const { course, back } of parts) {
    const { count, len } = course;
    for (let n = 0; n < count; n++) {
      const i = back ? count - 1 - n : n;
      if (n === 0 && x.length) continue;
      x.push(course.x[i]);
      y.push(course.y[i]);
      h.push(back ? normAngle(course.h[i] + Math.PI) : course.h[i]);
      s.push(before + (back ? len - course.s[i] : course.s[i]));
    }
    before += len;
    tightest = Math.min(tightest, course.tightest);
  }
  return { count: x.length, x: Float64Array.from(x), y: Float64Array.from(y), h: Float64Array.from(h), s: Float64Array.from(s), len: before, tightest };
}

/** Is a spot on a road, and not just at its edge? */
export const isOnCourse = (course: Course, half: number, x: number, y: number): boolean => besideCourse(course, x, y).dist < half - 1;

/** The spots of a course from one to another. */
function partOf({ x, y, h, s, tightest }: Course, from: number, to: number): Course {
  const [xs, ys, hs] = [x, y, h].map((all) => all.slice(from, to + 1));
  return { count: to - from + 1, x: xs, y: ys, h: hs, s: s.slice(from, to + 1).map((at) => at - s[from]), len: s[to] - s[from], tightest };
}

/** So far apart along a road two of its spots belong to different stretches of it, for every millimetre of its half width. */
const APART = 3;

/** A road that ends in its own side is taken as two that overlap for a while somewhere half way round. `last` is whether it does so with the last of its ends. Null if it does not. */
function looped(course: Course, half: number): { first: Course; second: Course; last: boolean } | null {
  const { x, y, s, len, count } = course;
  for (const last of [true, false]) {
    const end = last ? count - 1 : 0;
    let at = -1;
    for (let i = 0; i + 1 < count; i++) {
      const near = besideCourse(course, x[end], y[end], i, i + 1);
      if (Math.abs(near.s - s[end]) > APART * half && near.dist < half - 1) at = i;
    }
    if (at < 0) continue;
    const middle = (s[at] + (last ? len : 0)) / 2;
    let i = 1;
    while (i < count - 2 && s[i] < middle) i++;
    // the one ends where the other has long begun
    let [before, after] = [i - 1, i + 1];
    while (before > 0 && s[i] - s[before] < half) before--;
    while (after < count - 1 && s[after] - s[i] < half) after++;
    return { first: partOf(course, 0, after), second: partOf(course, before, count - 1), last };
  }
  return null;
}

function joinUp(roads: readonly Drawn[], laid: readonly SceneryItem[]): Strand[] {
  const courses = roads.map(courseFor);
  const kinds = roads.map(({ kind }) => kind);
  const ends = courses.flatMap((course, road) => endsOfCourse(course).map((at, which): RoadEnd => ({ road, which: which as 0 | 1, at })));
  const pairs = pairsOf(ends, kinds);
  const strands: { course: Course; kind: string; outer: [RoadEnd, RoadEnd]; closed: boolean }[] = [];
  const done = new Set<number>();
  const endOf = (road: number, which: 0 | 1): RoadEnd => ends[2 * road + which];
  const follow = (first: RoadEnd): void => {
    const parts: { course: Course; back: boolean }[] = [];
    let into = first;
    let closed = false;
    for (;;) {
      const { road, which } = into;
      done.add(road);
      parts.push({ course: courses[road], back: which === 1 });
      const out = endOf(road, which ? 0 : 1);
      const next = pairs.get(out);
      closed = next === first;
      if (!next || done.has(next.road)) {
        strands.push({ course: strung(parts), kind: kinds[first.road], outer: [first, out], closed });
        return;
      }
      into = next;
    }
  };
  // first those that begin somewhere, and then what goes round in a ring
  for (const end of ends) if (!done.has(end.road) && !pairs.has(end)) follow(end);
  for (const end of ends) if (!done.has(end.road)) follow(end);

  /** Which side of a road another one comes from that ends there. */
  const mainOf = (main: Course, own: Course, last: boolean, half: number): Main => {
    const from = onCourse(own, last ? own.len - 1.5 * half : 1.5 * half);
    return { course: main, side: besideCourse(main, from.x, from.y).aside < 0 ? -1 : 1 };
  };

  const lengths = laid.map((item) => ({ item, courses: coursesOf(item), half: widthOfRoad(item), ends: openEnds(item) }));
  const used = new Set<SceneryItem>();
  const made = strands.flatMap(({ course, kind, outer, closed }, i): Strand[] => {
    const half = halfOf(kind);
    const surface = surfaceOf(kind);
    const own = { half, surface };
    if (closed) return [{ ...own, course, ends: ['ring', 'ring'], tips: [half, half], mains: [null, null] }];
    const loop = looped(course, half);
    const how = ({ at }: RoadEnd, last: boolean): { end: End; tip?: number; main?: Main } => {
      const ahead = lengths.find((piece) => piece.ends.some((end) => meet(end, at) && Math.abs(normAngle(end.h - at.h + Math.PI)) < 0.35));
      if (ahead) return { end: 'cut', tip: surface === 'asphalt' ? ahead.half : half };
      for (const { item, courses: ways, half: wide } of lengths) {
        const way = hasSides(item) && ways.find((one) => isOnCourse(one, wide, at.x, at.y));
        if (!way) continue;
        used.add(item);
        return { end: 'into', main: mainOf(way, course, last, half) };
      }
      const other = strands.find((one, j) => j !== i && isOnCourse(one.course, halfOf(one.kind), at.x, at.y));
      if (!other) return loop?.last === last ? { end: 'into', main: mainOf(last ? loop.first : loop.second, course, last, half) } : { end: 'dead' };
      const theirs = halfOf(other.kind);
      if (other.kind === kind || !other.outer.some((end) => meet(end.at, at))) return { end: 'into', main: mainOf(other.course, course, last, half) };
      // a track goes on where a street ends, but no line is drawn across the street for that
      const later = SURFACES.indexOf(surfaceOf(other.kind)) - SURFACES.indexOf(surface);
      return later ? { end: later > 0 ? 'cut' : 'into' } : { end: 'over', tip: Math.min(theirs, half) };
    };
    const [first, last] = [how(outer[0], false), how(outer[1], true)];
    const [a, b] = [{ tip: half, main: null, ...first }, { tip: half, main: null, ...last }];
    if (!loop) return [{ ...own, course, ends: [a.end, b.end], tips: [a.tip, b.tip], mains: [a.main, b.main] }];
    return [
      { ...own, course: loop.first, ends: [a.end, 'into'], tips: [a.tip, half], mains: [a.main, null] },
      { ...own, course: loop.second, ends: ['into', b.end], tips: [half, b.tip], mains: [null, b.main] },
    ];
  });
  // those that something runs into, and those that go on from them
  const near = lengths.filter(({ item, ends: own }) => used.has(item) || lengths.some((piece) => used.has(piece.item) && piece.ends.some((end) => own.some((at) => meet(end, at)))));
  const goesOn = (item: SceneryItem, at: Pose): boolean => ends.some((end) => meet(end.at, at)) || lengths.some((piece) => piece.item !== item && piece.ends.some((end) => meet(end, at)));
  const beside = near.flatMap(({ item, courses: ways, half }) => ways.map((course): Strand => {
    const [first, last] = endsOfCourse(course).map((at): End => (goesOn(item, at) ? 'over' : 'into'));
    return { course, half, surface: 'asphalt', ends: [first, last], tips: [half, half], mains: [null, null], laid: item };
  }));
  return [...made, ...beside];
}

let last: { roads: readonly SceneryItem[]; strands: readonly Strand[] } | null = null;

const isSameCourse = (a: Course, b: Course): boolean => a === b || (a.count === b.count && a.x.every((x, i) => x === b.x[i] && a.y[i] === b.y[i]));
const isSameMain = (a: Main | null, b: Main | null): boolean => (a && b ? a.side === b.side && isSameCourse(a.course, b.course) : a === b);
const isSame = (a: Strand, b: Strand): boolean =>
  a.half === b.half && a.surface === b.surface && a.laid === b.laid && isAlike(a.ends, b.ends) && isAlike(a.tips, b.tips) && isSameCourse(a.course, b.course) && a.mains.every((main, i) => isSameMain(main, b.mains[i]));

/** All the drawn roads of a table, joined up. Nothing is worked out again for as long as none of the roads has changed. */
export function strandsOf(scenery: readonly SceneryItem[]): readonly Strand[] {
  const roads = scenery.filter(({ kind }) => getSceneryDef(kind).sort === 'road');
  if (last && isAlike(last.roads, roads)) return last.strands;
  const drawn = roads.filter(isDrawn);
  const now = drawn.length ? joinUp(drawn, roads.filter((item) => !isDrawn(item))) : [];
  // whoever has made something of one that is the same as before need not do so again
  const strands = now.map((strand) => last?.strands.find((other) => isSame(strand, other)) ?? strand);
  last = { roads, strands };
  return strands;
}

/** The same for these alone, whatever else there is. */
export const strandsAlone = (roads: readonly Drawn[]): readonly Strand[] => joinUp(roads, []);
