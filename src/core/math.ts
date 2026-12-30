/** Lengths are millimetres on the model (N gauge, 1:150). Angles are radians. */

export const DEG = Math.PI / 180;
const TAU = Math.PI * 2;

/**
 * A point on the layout plus the direction something there is facing.
 * x and y span the table top, z is the height above it, and h is the heading
 * in the x-y plane, counter-clockwise from +x.
 */
export interface Pose {
  x: number;
  y: number;
  z: number;
  h: number;
}

export function pose(x = 0, y = 0, h = 0, z = 0): Pose {
  return { x, y, z, h };
}

/** Wrap an angle into (-π, π]. */
export function normAngle(a: number): number {
  a %= TAU;
  if (a > Math.PI) a -= TAU;
  else if (a <= -Math.PI) a += TAU;
  return a;
}

/** Take `local`, which is given relative to `parent`, into the frame `parent` itself is in. */
export function compose(parent: Pose, local: Pose): Pose {
  const c = Math.cos(parent.h);
  const s = Math.sin(parent.h);
  return {
    x: parent.x + c * local.x - s * local.y,
    y: parent.y + s * local.x + c * local.y,
    z: parent.z + local.z,
    h: normAngle(parent.h + local.h),
  };
}

/** A point of the frame that `parent` is in, as seen from `parent`. */
export function seenFrom(parent: Pose, x: number, y: number): { x: number; y: number } {
  const [dx, dy] = [x - parent.x, y - parent.y];
  const c = Math.cos(parent.h);
  const s = Math.sin(parent.h);
  return { x: c * dx + s * dy, y: c * dy - s * dx };
}

/**
 * Where a thing must sit for the end `local` on it, given in its own frame and
 * facing outwards, to meet the outward-facing end `target` head on.
 */
export function meet(local: Pose, target: Pose): Pose {
  const h = normAngle(target.h + Math.PI - local.h);
  const c = Math.cos(h);
  const s = Math.sin(h);
  return {
    x: target.x - (c * local.x - s * local.y),
    y: target.y - (s * local.x + c * local.y),
    z: target.z - local.z,
    h,
  };
}

/** Are these the same things in the same order, one by one? */
export const isAlike = (a: readonly unknown[], b: readonly unknown[]): boolean => a.length === b.length && a.every((one, i) => one === b[i]);

export function clamp(v: number, lo: number, hi: number): number {
  return v < lo ? lo : v > hi ? hi : v;
}
