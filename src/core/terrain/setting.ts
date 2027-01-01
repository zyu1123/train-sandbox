import { type PlacedPiece, pieceTrace } from '../layout';
import { isAlike } from '../math';
import { getDef } from '../pieces';
import { Cells } from './cells';
import { HIGHEST, keyOf, tileAt } from './field';
import { canBeCovered } from './lines';
import { type AskedOfTile, type Extent, type Known, type Open, type Tracks, askedAt, knownNow } from './shape';
import type { Stand } from './stands';
import { REACH, type Way, waysOf } from './ways';

const opens = new WeakMap<Way, Open>();

/** All of a way, as long as there is no tunnel on it. */
function allOf(way: Way): Open {
  let open = opens.get(way);
  if (!open) opens.set(way, (open = { way, from: 0, to: way.path.len, gates: [null, null] }));
  return open;
}

/**
 * What stays as it is while somebody works on the ground: what the tracks ask
 * of it as long as there are no tunnels, and how high they let anything stand
 * beside them. All of it is worked out only where it is wanted, and once.
 */
export class Setting {
  private readonly open = new Cells<Open>();
  private readonly tiles = new Map<number, Known>();
  private readonly limits = { all: new WeakMap<Stand, number>(), always: new WeakMap<Stand, number>() };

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

  askedOf(key: number, ground: Extent): AskedOfTile | null {
    let known = this.tiles.get(key);
    if (!known || ground.top > known.top || ground.low < known.low) this.tiles.set(key, (known = knownNow(known?.tracks ?? this.tracksIn(key), key, ground, known ?? this.before?.tiles.get(key))));
    return known.asked;
  }

  /** How high a thing may stand for all the tracks beside it, or only for those that can never be in a tunnel (`always`). */
  limit(stand: Stand, which: 'all' | 'always'): number {
    let known = this.limits[which].get(stand);
    if (known === undefined) {
      const will = which === 'all' ? () => true : ({ way }: Open) => !canBeCovered(getDef(way.piece.def));
      known = this.limitBefore(stand, which) ?? Math.min(HIGHEST, ...stand.round.map(([x, y]) => askedAt({ open: this.open.at(x, y).filter(will), roofed: [], gates: [] }, x, y).most));
      this.limits[which].set(stand, known);
    }
    return known;
  }

  /** The same as before, if the tracks round the thing are. */
  private limitBefore(stand: Stand, which: 'all' | 'always'): number | undefined {
    const { before } = this;
    const known = before?.limits[which].get(stand);
    if (!before || known === undefined) return undefined;
    const keys = new Set(stand.round.map(([x, y]) => keyOf(tileAt(x), tileAt(y))));
    return [...keys].every((key) => isAlike(before.open.in(key), this.open.in(key))) ? known : undefined;
  }
}

const settings = new WeakMap<readonly PlacedPiece[], Setting>();

export function settingOf(pieces: readonly PlacedPiece[], before: Setting | null = null): Setting {
  let setting = settings.get(pieces);
  if (!setting) settings.set(pieces, (setting = new Setting(pieces, before)));
  return setting;
}
