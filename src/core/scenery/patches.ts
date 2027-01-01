import type { SceneryItem } from '../layout';
import { type Pose, normAngle } from '../math';
import { besideCourse } from '../roads/course';
import { type Drawn, courseFor, halfOf, isDrawn, outlineOf } from '../roads/drawn';
import { type Patch, getSceneryDef } from './catalogue';
import { isOwn } from './own';

/** What ground an item takes: patches of the table, to be measured from and laid against each other. */

/** A spot on the table. */
export type Spot = [x: number, y: number];

/** A round patch, or a rectangle by its middle, its half width and depth, and the cosine and sine of the way it is turned. */
export interface Ground {
  x: number;
  y: number;
  r: number;
  w: number;
  d: number;
  c: number;
  s: number;
}

const strips = new WeakMap<Drawn, Ground[]>();

/** The ground that a drawn road takes, stretch by stretch: a long one where it is straight, and short ones round a bend. */
function stripsOf(road: Drawn): Ground[] {
  let known = strips.get(road);
  if (known) return known;
  const { x, y, h, count } = courseFor(road);
  const half = halfOf(road.kind);
  known = count === 1 ? [{ x: x[0], y: y[0], r: half, w: 0, d: 0, c: 1, s: 0 }] : [];
  for (let i = 0; i + 1 < count; ) {
    let j = i + 1;
    while (j + 1 < count && Math.abs(normAngle(h[j] - h[i])) < 1e-3 && Math.abs(normAngle(h[j + 1] - h[i])) < 1e-3) j++;
    const long = Math.hypot(x[j] - x[i], y[j] - y[i]);
    known.push({ x: (x[i] + x[j]) / 2, y: (y[i] + y[j]) / 2, r: 0, w: long / 2, d: half, c: (x[j] - x[i]) / long, s: (y[j] - y[i]) / long });
    i = j;
  }
  strips.set(road, known);
  return known;
}

/** Where parts of an item lie that stands there. */
export function patchesAt({ x, y, h }: Pose, patches: readonly Patch[]): Ground[] {
  const [c, s] = [Math.cos(h), Math.sin(h)];
  return patches.map((patch) => ({ x: x + c * patch.x - s * patch.y, y: y + s * patch.x + c * patch.y, r: 0, w: patch.w / 2, d: patch.d / 2, c, s }));
}

/** What an item covers for something that is no higher than `passing`: only its feet, if that can go between them. */
export function groundsOf(item: SceneryItem, passing = Infinity): Ground[] {
  if (isDrawn(item)) return stripsOf(item);
  const { footprint: fp, feet } = getSceneryDef(item.kind);
  if (fp.shape === 'circle') return [{ x: item.pose.x, y: item.pose.y, r: fp.r, w: 0, d: 0, c: 1, s: 0 }];
  return patchesAt(item.pose, !feet || passing > feet.under ? [{ x: 0, y: 0, w: fp.w, d: fp.d }] : feet.on);
}

/** From a spot to the edge of a patch; zero inside it. */
export function distance({ x, y, r, w, d, c, s }: Ground, px: number, py: number): number {
  const [dx, dy] = [px - x, py - y];
  if (r) return Math.max(Math.hypot(dx, dy) - r, 0);
  return Math.hypot(Math.max(Math.abs(c * dx + s * dy) - w, 0), Math.max(Math.abs(c * dy - s * dx) - d, 0));
}

export const cornersOf = ({ x, y, w, d, c, s }: Ground): Spot[] => [[w, d], [-w, d], [-w, -d], [w, -d]].map(([a, b]): Spot => [x + c * a - s * b, y + s * a + c * b]);

/** How far apart two rectangles are, seen along the edges of the first of them; less than nothing if they overlap that way. */
function gapAlong(a: Ground, b: Ground): number {
  const [dx, dy] = [b.x - a.x, b.y - a.y];
  // the second as it lies in the frame of the first
  const [cos, sin] = [Math.abs(a.c * b.c + a.s * b.s), Math.abs(a.c * b.s - a.s * b.c)];
  return Math.max(Math.abs(a.c * dx + a.s * dy) - a.w - b.w * cos - b.d * sin, Math.abs(a.c * dy - a.s * dx) - a.d - b.w * sin - b.d * cos);
}

/** Do two rectangles overlap? Touching edges are allowed: platforms stand end to end. */
const rectsOverlap = (a: Ground, b: Ground): boolean => Math.max(gapAlong(a, b), gapAlong(b, a)) < -1e-6;

/** From the middle of a patch to its furthest corner. */
export const farthest = ({ r, w, d }: Ground): number => r || Math.hypot(w, d);

/** Do two patches have any ground in common? */
export function overlap(a: Ground, b: Ground): boolean {
  if (Math.hypot(a.x - b.x, a.y - b.y) > farthest(a) + farthest(b)) return false;
  if (a.r && b.r) return Math.hypot(a.x - b.x, a.y - b.y) < a.r + b.r;
  if (a.r) return distance(b, a.x, a.y) < a.r;
  if (b.r) return distance(a, b.x, b.y) < b.r;
  return rectsOverlap(a, b);
}

/** Distance from a point on the table to an item's footprint; zero inside it. */
export const footprintDistance = (item: SceneryItem, x: number, y: number): number =>
  isDrawn(item) ? Math.max(besideCourse(courseFor(item), x, y).dist - halfOf(item.kind), 0) : distance(groundsOf(item)[0], x, y);

/** The corners of the ground an item covers, in table coordinates. Null if it is round. */
export function groundCorners(item: SceneryItem): Spot[] | null {
  if (isDrawn(item)) return outlineOf(item);
  const [ground] = groundsOf(item);
  return ground.r ? null : cornersOf(ground);
}

const reaches = new Map<string, number>();
const reachesOfDrawn = new WeakMap<Drawn, number>();

function reachOfDrawn(road: Drawn): number {
  let r = reachesOfDrawn.get(road);
  if (r === undefined) {
    const { x, y } = courseFor(road);
    r = x.reduce((far, at, i) => Math.max(far, Math.hypot(at - road.pose.x, y[i] - road.pose.y)), 0) + halfOf(road.kind);
    reachesOfDrawn.set(road, r);
  }
  return r;
}

/** The radius of a circle round the whole footprint, for quick rejection. */
export function reachOf(item: SceneryItem): number {
  if (isDrawn(item)) return reachOfDrawn(item);
  const { kind } = item;
  let r = reaches.get(kind);
  if (r === undefined) {
    const fp = getSceneryDef(kind).footprint;
    r = fp.shape === 'circle' ? fp.r : Math.hypot(fp.w, fp.d) / 2;
    // what players have brought along may be larger tomorrow
    if (!isOwn(kind)) reaches.set(kind, r);
  }
  return r;
}
