import type { SceneryItem } from '../layout';
import { type Pose, compose, normAngle, pose } from '../math';
import { type SceneryDef, getSceneryDef } from '../scenery/catalogue';
import { type Course, type WaySpot, courseOf, onCourse } from './course';

/**
 * Roads that somebody has drawn from spot to spot, as things on the table: each
 * of them is a piece of scenery that knows its own spots, and lies where the
 * first of them is.
 */

/** A road that is drawn, and not laid length by length. */
export type Drawn = SceneryItem & { way: readonly WaySpot[] };

export const isDrawn = (item: SceneryItem): item is Drawn => !!item.way;

/** Half the width of a road of this kind that is drawn. */
export const halfOf = (kind: string): number => getSceneryDef(kind).drawn ?? 0;

/** A road through these spots of the table. */
export function drawnRoad(id: string, kind: string, spots: readonly WaySpot[], variant = 0): Drawn {
  const [{ x, y }] = spots;
  return { id, kind, variant, pose: pose(x, y), way: spots.map((spot) => ({ x: spot.x - x, y: spot.y - y, ...(spot.h !== undefined && { h: spot.h }) })) };
}

/** The spots of a road, on the table. */
export const spotsOf = ({ pose: at, way }: Drawn): WaySpot[] =>
  way.map(({ x, y, h }) => {
    const spot = compose(at, pose(x, y, h));
    return { x: spot.x, y: spot.y, ...(h !== undefined && { h: spot.h }) };
  });

const courses = new WeakMap<SceneryItem, readonly Course[]>();

/** The lines along which one goes on a road, on the table. What is drawn has one, a straight piece and a bend as well, and a junction one for every two ends across from each other. */
export function coursesOf(item: SceneryItem): readonly Course[] {
  let known = courses.get(item);
  if (!known) courses.set(item, (known = isDrawn(item) ? [courseOf(spotsOf(item))] : coursesThrough(item)));
  return known;
}

const isAcross = (a: Pose, b: Pose): boolean => Math.abs(normAngle(a.h - b.h + Math.PI)) < 0.02;

function coursesThrough({ kind, pose: at }: SceneryItem): Course[] {
  const { links } = getSceneryDef(kind);
  if (links?.sort !== 'road') return [];
  const ends = links.ends.map((end) => compose(at, end));
  const pairs = ends.length === 2 ? [ends] : ends.flatMap((a, i) => ends.slice(i + 1).flatMap((b) => (isAcross(a, b) ? [[a, b]] : [])));
  // in at the one and out at the other
  return pairs.map(([a, b]) => courseOf([{ x: a.x, y: a.y, h: a.h + Math.PI }, { x: b.x, y: b.y, h: b.h }]));
}

export const courseFor = (item: Drawn): Course => coursesOf(item)[0];

/** Both ends of a course, each looking away from it. */
export function endsOfCourse({ x, y, h, count }: Course): [first: Pose, last: Pose] {
  return [pose(x[0], y[0], normAngle(h[0] + Math.PI)), pose(x[count - 1], y[count - 1], h[count - 1])];
}

/** The ends of a road where another one can go on, on the table. The edge of a field and the end of a stream are none of those. */
export function openEnds(item: SceneryItem): Pose[] {
  if (isDrawn(item)) return endsOfCourse(courseFor(item));
  const { links } = getSceneryDef(item.kind);
  return links?.sort === 'road' ? links.ends.map((end) => compose(item.pose, end)) : [];
}

/** The edge of a road, once round it. */
export function outlineOf(item: Drawn): [x: number, y: number][] {
  const { x, y, h, count } = courseFor(item);
  const half = halfOf(item.kind);
  const beside = (i: number, side: number): [number, number] => [x[i] - side * half * Math.sin(h[i]), y[i] + side * half * Math.cos(h[i])];
  const all = Array.from({ length: count }, (_, i) => i);
  return [...all.map((i) => beside(i, 1)), ...all.reverse().map((i) => beside(i, -1))];
}

/** Can another road run into the side of this one, and not only on from its ends? Not where it climbs, over a track or a stream. */
export const hasSides = (item: SceneryItem): boolean => {
  const def: SceneryDef = getSceneryDef(item.kind);
  return isDrawn(item) || (def.links?.sort === 'road' && !def.through && def.height < 5 && def.links.ends.length > 1);
};

/** Half the width of any road. */
export const widthOfRoad = (item: SceneryItem): number => {
  const { drawn, footprint } = getSceneryDef(item.kind);
  return drawn ?? (footprint.shape === 'rect' ? Math.min(footprint.d, 34) / 2 : 0);
};

/** The middle of a road, for a mark that is to be seen. */
export const middleOfRoad = (item: Drawn): Pose => {
  const course = courseFor(item);
  const { x, y, h } = onCourse(course, course.len / 2);
  return pose(x, y, h);
};
