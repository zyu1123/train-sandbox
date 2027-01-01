import { normAngle } from '../math';

/** How a road runs that somebody has drawn: through the spots that they have set, and from one to the next along a curve. */

/** A spot that a road leads through, and which way it leads there, if that is settled: where it carries on from another road. */
export interface WaySpot {
  x: number;
  y: number;
  h?: number;
}

/** All of a road, as so many spots close together: where they are, which way it leads there, and how far along that is. */
export interface Course {
  count: number;
  x: Float64Array;
  y: Float64Array;
  h: Float64Array;
  s: Float64Array;
  len: number;
  /** The radius of its tightest bend. */
  tightest: number;
}

/** It turns no more than this from one of them to the next, and they are never further apart than this. */
const TURN = (3 * Math.PI) / 180;
const APART = 35;

/** Which way it is from one spot to another. */
export const bearing = (a: Pick<WaySpot, 'x' | 'y'>, b: Pick<WaySpot, 'x' | 'y'>): number => Math.atan2(b.y - a.y, b.x - a.x);

/** Which way it leads at each of its spots: along the circle through that one and those on either side of it. So whoever sets them on a circle gets one. */
function headings(spots: readonly WaySpot[]): number[] {
  const last = spots.length - 1;
  const known = spots.map(({ h }, i) => {
    if (h !== undefined) return h;
    if (i === 0 || i === last) return null;
    return bearing(spots[i - 1], spots[i]) + normAngle(bearing(spots[i], spots[i + 1]) - bearing(spots[i - 1], spots[i + 1]));
  });
  /** At an end nothing says which way, and so it goes on bending as it does towards its neighbour. */
  const onward = (end: number, next: number): number => {
    const along = end < next ? bearing(spots[end], spots[next]) : bearing(spots[next], spots[end]);
    const beside = known[next];
    return beside === null ? along : along + normAngle(along - beside);
  };
  return known.map((h, i) => h ?? onward(i, i ? last - 1 : 1));
}

/** How far the curve reaches out from a spot before it turns to the next one, so far off, when it sets out at such an angle to the way there. For a quarter of a circle, and for a half, that makes one. */
const reachOut = (apart: number, angle: number): number => apart / (3 * Math.max(Math.cos(angle / 2) ** 2, 0.28));

export function courseOf(spots: readonly WaySpot[]): Course {
  if (spots.length === 1) {
    const [{ x, y, h = 0 }] = spots;
    const [xs, ys, hs, s] = [[x], [y], [h], [0]].map((all) => Float64Array.from(all));
    return { count: 1, x: xs, y: ys, h: hs, s, len: 0, tightest: Infinity };
  }
  const hs = headings(spots);
  const [x, y, h] = [[spots[0].x], [spots[0].y], [hs[0]]];
  for (let i = 0; i + 1 < spots.length; i++) {
    const [a, b] = [spots[i], spots[i + 1]];
    const apart = Math.hypot(b.x - a.x, b.y - a.y);
    if (apart < 1e-6) continue;
    const along = bearing(a, b);
    const [out, into] = [normAngle(hs[i] - along), normAngle(hs[i + 1] - along)];
    const [p, q] = [reachOut(apart, out), reachOut(apart, into)];
    const xs = [a.x, a.x + p * Math.cos(hs[i]), b.x - q * Math.cos(hs[i + 1]), b.x];
    const ys = [a.y, a.y + p * Math.sin(hs[i]), b.y - q * Math.sin(hs[i + 1]), b.y];
    const steps = Math.max(Math.ceil((Math.abs(out) + Math.abs(into)) / TURN), Math.ceil(apart / APART));
    for (let n = 1; n <= steps; n++) {
      const t = n / steps;
      const u = 1 - t;
      const at = ([p0, p1, p2, p3]: number[]): number => u * u * u * p0 + 3 * u * u * t * p1 + 3 * u * t * t * p2 + t * t * t * p3;
      const way = ([p0, p1, p2, p3]: number[]): number => u * u * (p1 - p0) + 2 * u * t * (p2 - p1) + t * t * (p3 - p2);
      x.push(at(xs));
      y.push(at(ys));
      h.push(n < steps ? Math.atan2(way(ys), way(xs)) : hs[i + 1]);
    }
  }
  const s = [0];
  let tightest = Infinity;
  for (let i = 1; i < x.length; i++) {
    const step = Math.hypot(x[i] - x[i - 1], y[i] - y[i - 1]);
    s.push(s[i - 1] + step);
    const turned = Math.abs(normAngle(h[i] - h[i - 1]));
    if (turned > 1e-4) tightest = Math.min(tightest, step / turned);
  }
  return { count: x.length, x: Float64Array.from(x), y: Float64Array.from(y), h: Float64Array.from(h), s: Float64Array.from(s), len: s[s.length - 1], tightest };
}

/** The spot of a road that is nearest to one on the table: how far along it that is, how far off, on which side (more than nothing on the left), and how far past an end, if it is past one. */
export interface Beside {
  s: number;
  dist: number;
  aside: number;
  past: number;
  /** Between which of its spots that is: this one and the next. */
  at: number;
}

/** Between two of its spots a road bends no further than this. More is a corner, where one road has been joined to another. */
const CORNER = 0.12;

/** How far to the left of the straight way between two of its spots a road bends, for every millimetre of that, so far along it. It turns by such angles from that way to how it leads at the one and at the other. */
function bulge(t: number, out: number, into: number): number {
  const [a, b] = [Math.abs(out) < CORNER ? out : Math.abs(into) < CORNER ? -into : 0, Math.abs(into) < CORNER ? into : Math.abs(out) < CORNER ? -out : 0];
  return t * (1 - t) * (a * (1 - t) - b * t);
}

/** Among those of its spots from one to another, or all of them. */
export function besideCourse({ x, y, h, s, count }: Course, px: number, py: number, from = 0, to = count - 1): Beside {
  if (count === 1) return { s: 0, dist: Math.hypot(px - x[0], py - y[0]), aside: 0, past: 0, at: 0 };
  let [best, at, part] = [Infinity, from, 0];
  for (let i = from; i < to; i++) {
    const [dx, dy] = [x[i + 1] - x[i], y[i + 1] - y[i]];
    const long = dx * dx + dy * dy;
    const t = long ? Math.min(Math.max(((px - x[i]) * dx + (py - y[i]) * dy) / long, 0), 1) : 0;
    const off = (px - x[i] - t * dx) ** 2 + (py - y[i] - t * dy) ** 2;
    if (off < best) [best, at, part] = [off, i, t];
  }
  const step = s[at + 1] - s[at] || 1;
  const [c, n] = [(x[at + 1] - x[at]) / step, (y[at + 1] - y[at]) / step];
  const on = (px - x[at]) * c + (py - y[at]) * n;
  const straight = Math.atan2(n, c);
  const aside = (py - y[at]) * c - (px - x[at]) * n - step * bulge(part, normAngle(h[at] - straight), normAngle(h[at + 1] - straight));
  return {
    s: s[at] + part * step,
    // at one of its spots it is as far as to that
    dist: part > 0 && part < 1 ? Math.abs(aside) : Math.sqrt(best),
    aside,
    past: at === 0 && on < 0 ? -on : at === count - 2 && on > step ? on - step : 0,
    at,
  };
}

/** Where it is so far along, and which way it leads there. */
export function onCourse({ x, y, h, s, count, len }: Course, along: number): { x: number; y: number; h: number } {
  if (count === 1) return { x: x[0], y: y[0], h: h[0] };
  const want = Math.min(Math.max(along, 0), len);
  let i = 1;
  while (i < count - 1 && s[i] < want) i++;
  const t = (want - s[i - 1]) / (s[i] - s[i - 1] || 1);
  return { x: x[i - 1] + (x[i] - x[i - 1]) * t, y: y[i - 1] + (y[i] - y[i - 1]) * t, h: h[i - 1] + normAngle(h[i] - h[i - 1]) * t };
}
