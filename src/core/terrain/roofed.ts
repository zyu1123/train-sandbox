import type { Layout } from '../layout';
import { compose } from '../math';
import { pathPoseAt } from '../path';
import { getDef } from '../pieces';
import { groundOf } from './ground';

/**
 * Where there is a roof over the track: in the tunnels that lead through a
 * mountain, and in those that are a piece of track with a hill of its own.
 * Neither rain nor snow comes in there, nor is either of them heard.
 */

/** A straight bit of a tunnel: from where to where, at which height, and how far it reaches to either side. */
export interface Roof {
  from: readonly [x: number, y: number];
  to: readonly [x: number, y: number];
  z: number;
  half: number;
}

/** So long is a bit at most, and so high is a tunnel from its floor to the top of its arch. */
const BIT = 50;
/** So much of its wall counts as well. */
const WALL = 4;
export const VAULT = 50;
/** A bit reaches so much beyond its ends, or there would be gaps on the outside of a curve. */
export const ENDS = 6;

const known = new WeakMap<Layout, readonly Roof[]>();

export function roofsOf(layout: Layout): readonly Roof[] {
  const before = known.get(layout);
  if (before) return before;
  const roofs: Roof[] = [];
  for (const { parts, left, right } of groundOf(layout).tunnels.bores) {
    for (const { way: { piece, path }, from, to } of parts) {
      const [low, high] = [Math.min(from, to), Math.max(from, to)];
      const many = Math.max(1, Math.ceil((high - low) / BIT));
      const at = Array.from({ length: many + 1 }, (_, i) => compose(piece.pose, pathPoseAt(path, low + ((high - low) * i) / many)));
      for (let i = 1; i <= many; i++) roofs.push({ from: [at[i - 1].x, at[i - 1].y], to: [at[i].x, at[i].y], z: at[i].z, half: Math.max(left, right) + WALL });
    }
  }
  for (const piece of layout.pieces) {
    const { frame, paths } = getDef(piece.def);
    if (frame !== 'tunnel') continue;
    for (const path of paths) {
      const many = Math.max(1, Math.ceil(path.len / BIT));
      const at = Array.from({ length: many + 1 }, (_, i) => compose(piece.pose, pathPoseAt(path, (path.len * i) / many)));
      for (let i = 1; i <= many; i++) roofs.push({ from: [at[i - 1].x, at[i - 1].y], to: [at[i].x, at[i].y], z: at[i].z, half: 24 });
    }
  }
  known.set(layout, roofs);
  return roofs;
}

/** Is this spot in one of them? */
export const isRoofed = (roofs: readonly Roof[], x: number, y: number, z: number): boolean =>
  roofs.some(({ from: [ax, ay], to: [bx, by], z: foot, half }) => {
    if (z < foot - 8 || z > foot + VAULT) return false;
    const [dx, dy] = [bx - ax, by - ay];
    const long = Math.hypot(dx, dy) || 1;
    const t = ((x - ax) * dx + (y - ay) * dy) / long;
    if (t < -ENDS || t > long + ENDS) return false;
    return Math.abs((x - ax) * dy - (y - ay) * dx) / long < half;
  });
