import { type PlacedPiece, pieceTrace } from '../layout';
import { getDef } from '../pieces';
import { Cells } from './cells';
import { HIGHEST } from './field';
import { canBeCovered } from './lines';
import { type AskedOfTile, type Open, type Tracks, askedAt, askedOf } from './shape';
import type { Plan } from './stands';
import { REACH, type Way, waysOf } from './ways';

const opens = new WeakMap<Way, Open>();

/** All of a way, as long as there is no tunnel on it. */
function allOf(way: Way): Open {
  let open = opens.get(way);
  if (!open) opens.set(way, (open = { way, from: 0, to: way.path.len, gates: [null, null] }));
  return open;
}

export const isAlike = (a: readonly unknown[], b: readonly unknown[]): boolean => a.length === b.length && a.every((one, i) => one === b[i]);

/**
 * What stays as it is while somebody works on the ground: what the tracks ask
 * of it as long as there are no tunnels, and how high they let anything stand
 * beside them. All of it is worked out only where it is wanted, and once.
 */
export class Setting {
  private readonly open = new Cells<Open>();
  private readonly tiles = new Map<number, AskedOfTile | null>();
  private readonly limits = new WeakMap<Plan, { all: Float64Array; always: Float64Array }>();

  /** Where the tracks are the same as `before`, what they ask is as well. */
  constructor(pieces: readonly PlacedPiece[], private before: Setting | null = null) {
    for (const piece of pieces) {
      const { cx, cy, radius } = pieceTrace(piece);
      for (const way of waysOf(piece)) this.open.add(allOf(way), cx, cy, radius + REACH);
    }
    // not one for every piece that has ever been laid
    if (before) before.before = null;
  }

  tracksIn(key: number): Tracks {
    return { open: this.open.in(key), roofed: [], gates: [] };
  }

  askedOf(key: number): AskedOfTile | null {
    let asked = this.tiles.get(key);
    if (asked === undefined) {
      const { before } = this;
      const same = before?.tiles.has(key) && isAlike(before.open.in(key), this.open.in(key));
      asked = same ? before!.tiles.get(key)! : askedOf(this.tracksIn(key), key);
      this.tiles.set(key, asked);
    }
    return asked;
  }

  /**
   * How high each of the things on a table may stand for all the tracks beside
   * it, or only for those that can never be in a tunnel (`always`).
   */
  limit(plan: Plan, which: 'all' | 'always', number: number): number {
    let limits = this.limits.get(plan);
    if (!limits) {
      const unknown = () => new Float64Array(plan.stands.length).fill(NaN);
      this.limits.set(plan, (limits = { all: unknown(), always: unknown() }));
    }
    const known = limits[which];
    if (Number.isNaN(known[number])) {
      const will = which === 'all' ? () => true : ({ way }: Open) => !canBeCovered(getDef(way.piece.def));
      known[number] = Math.min(HIGHEST, ...plan.stands[number].round.map(([x, y]) => askedAt({ open: this.open.at(x, y).filter(will), roofed: [], gates: [] }, x, y).most));
    }
    return known[number];
  }
}

const settings = new WeakMap<readonly PlacedPiece[], Setting>();

export function settingOf(pieces: readonly PlacedPiece[], before: Setting | null = null): Setting {
  let setting = settings.get(pieces);
  if (!setting) settings.set(pieces, (setting = new Setting(pieces, before)));
  return setting;
}
