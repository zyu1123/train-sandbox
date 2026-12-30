import { type Frog, frogsOf } from '../core/frogs';
import type { Topology } from '../core/layout';
import { curvatureAt } from '../core/path';
import { type PieceDef, getDef } from '../core/pieces';
import type { TrainState } from '../core/train';

/**
 * Where the wheels of a train run over a gap in the rails. The knocks that are
 * heard are those of the pieces of track as they are laid, axle by axle, so
 * that every train has the rhythm of its own bogies and the track has its own.
 */

/** The joint of two pieces, the frog of a turnout, or one track across another. */
export type Gap = 'joint' | 'frog' | 'cross';

export interface Knock {
  gap: Gap;
  /** Which axle it was, as its place in the list. */
  axle: number;
  /** When it came in the time that the train took for this step: 0 at the beginning of it, 1 at its end. */
  when: number;
  /** What carries the track there. */
  frame: PieceDef['frame'];
}

/** Rails that cross both rails of a path no further apart than this are gone over in one knock. */
const TOGETHER = 3;

/** The gaps in the rails of one path of a piece, as distances along it. On a turntable the paths are never there at the same time. */
function gapsIn(def: PieceDef, path: number): number[] {
  const all = def.paths.length > 1 && def.kind !== 'double' && !def.places ? frogsOf(def)[path] : [];
  return all.filter(({ s }: Frog, i) => !i || s - all[i - 1].s > TOGETHER).map(({ s }) => s);
}

/** The gaps that the axles of a train have gone over in its last `moved` millimetres. `axles` are their distances behind its front. */
export function knocksOf(topo: Topology, { route, front }: TrainState, moved: number, axles: readonly number[]): Knock[] {
  const knocks: Knock[] = [];
  if (!moved) return knocks;
  let start = 0;
  route.forEach(({ piece: id, path, dir }, i) => {
    const piece = topo.pieces.get(id);
    if (!piece) return;
    const def = getDef(piece.def);
    const { len } = def.paths[path];
    const over = (gap: Gap, along: number): void => {
      const now = front - start - along;
      const before = now - moved;
      axles.forEach((axle, k) => {
        const when = (axle - before) / moved;
        if (when > 0 && when <= 1) knocks.push({ gap, axle: k, when, frame: def.frame });
      });
    };
    if (i) over('joint', 0);
    for (const s of gapsIn(def, path)) over(def.kind === 'turnout' ? 'frog' : 'cross', dir > 0 ? s : len - s);
    start += len;
  });
  return knocks;
}

/** What a part of a train stands or runs on. */
export interface Ground {
  frame: PieceDef['frame'];
  /** How tight the curve is, as one over its radius in millimetres. */
  bend: number;
}

/** The track under a train, so far behind its front. */
export function groundUnder(topo: Topology, { route, front }: TrainState, behind: number): Ground {
  let left = front - behind;
  let ground: Ground = { frame: undefined, bend: 0 };
  for (const { piece: id, path, dir } of route) {
    const piece = topo.pieces.get(id);
    if (!piece) break;
    const def = getDef(piece.def);
    const on = def.paths[path];
    const inside = Math.min(Math.max(left, 0), on.len);
    ground = { frame: def.frame, bend: Math.abs(curvatureAt(on, dir > 0 ? inside : on.len - inside)) };
    if (left <= on.len) break;
    left -= on.len;
  }
  return ground;
}
