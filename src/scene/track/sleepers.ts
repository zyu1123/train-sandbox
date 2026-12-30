import type * as THREE from 'three';
import { type Pose, clamp } from '../../core/math';
import { type PathDef, layPath, nearestOnPath, pathPoseAt } from '../../core/path';
import { BUFFER_DEPTH, type PieceDef } from '../../core/pieces';
import { box, sunk } from '../drawing/build';
import { TRACK } from '../drawing/look';
import { moveTo } from './sweep';

/** What lies across the track and carries the rails. */

/** Half a sleeper. Those of K are longer. */
export const halfOf = ({ system }: Pick<PieceDef, 'system'>): number => (system === 'k' ? 7.8 : TRACK.sleeperLength / 2);

/** One sleeper: where it crosses the line it lies square to, and how far it reaches to the left of that, from `lo` to `hi`. */
export interface Sleeper {
  at: Pose;
  lo: number;
  hi: number;
}

/** Tracks that cross at such an angle cannot share their sleepers. */
export const isSquare = ({ kind, angle = 0 }: PieceDef): boolean => kind === 'crossing' && angle > 45;

const evenly = (len: number): number[] => {
  const count = Math.round(len / TRACK.sleeperPitch);
  return Array.from({ length: count }, (_, i) => ((i + 0.5) * len) / count);
};

const alone = (path: PathDef, spots: number[], half: number): Sleeper[] => spots.map((s) => ({ at: pathPoseAt(path, s), lo: -half, hi: half }));

/** How a path runs beside a line: at every spot along the line, how far to its left a sleeper has to reach to carry the rails of the path. */
function courseOf(path: PathDef, line: PathDef, most: number): (s: number) => Omit<Sleeper, 'at'> | null {
  const steps = Math.ceil(path.len / 2);
  const spots = Array.from({ length: steps + 1 }, (_, i) => {
    const at = pathPoseAt(path, (path.len * i) / steps);
    const { s } = nearestOnPath(line, at.x, at.y);
    const on = pathPoseAt(line, s);
    return { s, left: (at.y - on.y) * Math.cos(on.h) - (at.x - on.x) * Math.sin(on.h), slant: 1 / Math.cos(at.h - on.h) };
  });
  const ends = [[pathPoseAt(path, 0), -1], [pathPoseAt(path, path.len), 1]] as const;
  return (s) => {
    const next = spots.findIndex((spot) => spot.s >= s);
    if (next < 1) return null;
    const [a, b] = [spots[next - 1], spots[next]];
    const t = clamp((s - a.s) / (b.s - a.s || 1), 0, 1);
    const left = a.left + (b.left - a.left) * t;
    const half = most * (a.slant + (b.slant - a.slant) * t);
    let [lo, hi] = [left - half, left + half];
    // where the path ends at a slant, the sleeper must not stick out over the end of its bed
    const on = pathPoseAt(line, s);
    for (const [end, way] of ends) {
      const turn = way * Math.sin(end.h - on.h);
      const room = way * ((end.x - on.x) * Math.cos(end.h) + (end.y - on.y) * Math.sin(end.h));
      if (turn > 0.01) hi = Math.min(hi, room / turn);
      else if (turn < -0.01) lo = Math.max(lo, room / turn);
    }
    return hi - lo > 3 ? { lo, hi } : null;
  };
}

/** The timbers of points and of a flat crossing. All of them lie square to one line, and those that would touch are one long timber. */
function timbers(def: PieceDef): Sleeper[] {
  const { form, paths, ports } = def;
  // where both ways bend apart, the line runs straight on between them
  const line = form === 'wye' ? layPath(0, 0, [ports[1].pose.x]) : paths[0];
  const courses = paths.map((path) => courseOf(path, line, halfOf(def)));
  return evenly(line.len).flatMap((s) => {
    const at = pathPoseAt(line, s);
    const under = courses
      .map((course) => course(s))
      .filter((reach) => reach !== null)
      .map((reach): Sleeper => ({ at, ...reach }))
      .sort((a, b) => a.lo - b.lo);
    return under.reduce<Sleeper[]>((joined, one) => {
      const last = joined[joined.length - 1];
      if (last && one.lo - last.hi < 2.5) last.hi = Math.max(last.hi, one.hi);
      else joined.push(one);
      return joined;
    }, []);
  });
}

export function sleepersOf(def: PieceDef): Sleeper[] {
  const half = halfOf(def);
  if (isSquare(def)) {
    // The first track lies on long timbers, which carry the rails of the second
    // as well. The second has sleepers of its own only where it leaves them.
    const [through, across] = def.paths;
    return [...alone(through, evenly(through.len), half), ...alone(across, evenly(across.len).filter((s) => Math.abs(s - across.len / 2) > half + 1), half)];
  }
  if (def.kind === 'turnout' || def.kind === 'crossing') return timbers(def);
  return def.paths.flatMap((path) => alone(path, evenly(def.kind === 'stop' ? path.len + BUFFER_DEPTH : path.len), half));
}

/** A sleeper in solid form, let into whatever it lies on, which is so high. */
export function sleeperSolid({ at, lo, hi }: Sleeper, on: number = TRACK.bedHeight): THREE.BufferGeometry {
  const { sleeperWidth, sleeperTop } = TRACK;
  const height = sleeperTop - on + 0.2;
  return moveTo(sunk(box(sleeperWidth, height, hi - lo, 0, sleeperTop - height / 2, -(lo + hi) / 2)), at);
}
