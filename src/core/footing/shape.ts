import { type Pose, seenFrom } from '../math';
import { FOOT, type Pier, type PierForm } from '../piers';
import { type Ground, distance, overlap } from '../scenery/patches';

/** The room that a pier takes, on the ground and under the line. */

export interface Shape {
  /** What it stands on. */
  feet: readonly Ground[];
  /** Whoever keeps so far away from its middle is clear of that as well. Not for one with a beam. */
  round?: number;
  /** The part that carries the line, from `under` up to `top`. */
  head: Ground;
  under: number;
  top: number;
}

/** Nothing comes nearer to the middle of each sort of pier than this. */
const ROUND: Readonly<Record<PierForm, number>> = { post: 9, oval: 11, brick: 11, wide: 17, own: 18 };
/** Half the head of each, along the track and across it, and how thick it is. */
const HEAD: Readonly<Record<PierForm, readonly [along: number, across: number, thick: number]>> = { post: [3.3, 11, 2.4], oval: [4.7, 12.5, 2.6], brick: [4.7, 12.5, 2.6], wide: [4.8, 30, 9], own: [20, 14, 0] };
/** Half the width of what each of them carries. */
export const headOf = (form: PierForm): number => HEAD[form][1];

/** A beam is so thick, and half as long along the track; a leg has half such a foot, and the beam goes on so far beyond the middle of it. */
export const BEAM = 6;
const ALONG_BEAM = 4;
export const LEG = 4.5;
export const BEYOND_LEG = 4.5;

/** A patch that lies across a line from so far to the left of it to so far. */
const across = ({ x, y, h }: Pose, along: number, from: number, to: number): Ground => {
  const [c, s, at] = [Math.cos(h), Math.sin(h), (from + to) / 2];
  return { x: x - s * at, y: y + c * at, r: 0, w: along, d: Math.abs(to - from) / 2, c, s };
};

/** The foot of a leg so far to the left of the line. */
export const legAt = (on: Pose, at: number): Ground => across(on, LEG, at - LEG, at + LEG);
export const beamAt = (on: Pose, from: number, to: number): Ground => across(on, ALONG_BEAM, from, to);

/** So much of the way across the line: from so far to the left of it to so far. */
export type Stretch = readonly [from: number, to: number];

/** Where across the line a leg would come nearer than that to a patch, if anywhere. */
export function takenBy({ x, y, r, w, d, c, s }: Ground, on: Pose, spare: number): Stretch | null {
  const half = LEG + spare;
  const { x: along, y: left } = seenFrom(on, x, y);
  if (r) {
    const beyond = Math.max(Math.abs(along) - half, 0);
    const far = half + Math.sqrt(Math.max(r * r - beyond * beyond, 0));
    return beyond < r ? [left - far, left + far] : null;
  }
  const [ch, sh] = [Math.cos(on.h), Math.sin(on.h)];
  const [cos, sin] = [c * ch + s * sh, s * ch - c * sh];
  const [ac, as] = [Math.abs(cos), Math.abs(sin)];
  if (Math.abs(along) >= half + w * ac + d * as) return null;
  // two rectangles overlap if they do so along the edges of the one, and along those of the other
  let [from, to] = [left - half - w * as - d * ac, left + half + w * as + d * ac];
  for (const [p, q, wide] of [[cos, sin, w], [-sin, cos, d]]) {
    const most = wide + half * (ac + as);
    if (Math.abs(q) < 1e-9) {
      if (Math.abs(along * p) >= most) return null;
      continue;
    }
    const [one, other] = [left + (along * p - most) / q, left + (along * p + most) / q];
    from = Math.max(from, Math.min(one, other));
    to = Math.min(to, Math.max(one, other));
  }
  return from < to ? [from, to] : null;
}

export function shapeOf(pier: Pier): Shape {
  const top = pier.z - pier.seat;
  if (pier.beam) {
    const { from, to, legs } = pier.beam;
    return { feet: legs.map(({ at }) => legAt(pier, at)), head: beamAt(pier, from, to), under: top - BEAM, top };
  }
  const [[along, wide], [head, reach, thick]] = [FOOT[pier.form], HEAD[pier.form]];
  return { feet: [across(pier, along, -wide, wide)], round: ROUND[pier.form], head: across(pier, head, -reach, reach), under: top - thick, top };
}

/** Does it stand on such ground? A pier in the usual place may have something right beside it. */
export const standsOn = ({ feet, round }: Shape, ground: Ground): boolean =>
  feet.some((foot) => overlap(foot, ground) && (round === undefined || distance(ground, foot.x, foot.y) < round));

/** Do two of them get in each other's way, on the ground or further up? */
export const doClash = (a: Shape, b: Shape): boolean => {
  const meet = (some: readonly Ground[], others: readonly Ground[]): boolean => some.some((one) => others.some((other) => overlap(one, other)));
  return (
    meet(a.feet, b.feet) ||
    (a.under < b.top && b.under < a.top && meet([a.head], [b.head])) ||
    (a.under > b.under && meet(a.feet, [b.head])) ||
    (b.under > a.under && meet(b.feet, [a.head]))
  );
};
