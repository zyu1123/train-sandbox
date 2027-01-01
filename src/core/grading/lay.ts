import { type Layout, type PlacedPiece, type SceneryItem, nearestOnPiece, pieceTrace } from '../layout';
import { compose, pose } from '../math';
import { pathPoseAt } from '../path';
import { climbing, getDef, levelForm } from '../pieces';
import { getSceneryDef, isBound, isDeck, measuresOf, toMeasure } from '../scenery';
import type { Terrain } from '../terrain/field';
import { planOf } from '../terrain/stands';
import { bedOf } from './onto';
import type { Web } from './web';

/** Track laid anew with its joints at other heights, and what belongs to it. */

const rounded = (z: number): number => +z.toFixed(3);

/** The same pieces with their joints as high as that. What was like that in `last` already is the same object as there. */
export function laidAt(web: Web, heights: Float64Array, last: readonly PlacedPiece[]): readonly PlacedPiece[] {
  const slopes = new Map(web.spans.map((span) => [span.piece, span]));
  const isMoved = (joint: number): boolean => Math.abs(heights[joint] - web.heights[joint]) > 1e-6;
  const pieces = web.pieces.map((piece, i) => {
    const def = getDef(piece.def);
    /** How high an end comes to lie. Those of a joint that stays as it is do so as well, even if they are not quite as high as each other. */
    const end = (joint: number, port: number): number => rounded(isMoved(joint) ? heights[joint] : piece.pose.z + def.ports[port].pose.z);
    const span = slopes.get(i);
    const joint = span?.from ?? web.jointAt(i, 0);
    if (!isMoved(joint) && !(span && isMoved(span.to))) return piece;
    const [{ a, b }] = def.paths;
    let [name, z] = [piece.def, 0];
    if (span) {
      z = end(span.from, a);
      const gain = end(span.to, b) - z;
      const flat = levelForm(def);
      name = (Math.abs(gain) < 0.01 ? flat : climbing(flat, a, gain)).id;
    } else z = rounded(heights[joint] - def.ports[0].pose.z);
    return last[i].def === name && last[i].pose.z === z ? last[i] : { ...piece, def: name, pose: { ...piece.pose, z } };
  });
  return pieces.every((piece, i) => piece === last[i]) ? last : pieces;
}

/** The spot of the track that a thing belongs to, by the number of the piece, and how much higher than that it is. */
interface Tie {
  piece: number;
  path: number;
  s: number;
  off: number;
}

/** What belongs to a track is no further from it than its usual place and so much more, and no more above or below it. Less than the last of them is nothing but rounding. */
const [ASIDE, ALIKE, NOTHING] = [25, 1, 0.01];

const heightAt = ({ def, pose: { z } }: PlacedPiece, { path, s }: Pick<Tie, 'path' | 's'>): number => z + pathPoseAt(getDef(def).paths[path], s).z;

/** Where a thing belongs that stands beside a track or has one leading through it. Null if it does not, or if there is none there. */
function tieOf({ kind, pose: at }: SceneryItem, pieces: readonly PlacedPiece[]): Tie | null {
  const { trackside, through, level = 0 } = getSceneryDef(kind);
  if (!trackside && !through) return null;
  const spots = through ? through.at.map((rails) => compose(at, pose(rails, 0))) : [at];
  const reach = trackside ? trackside.offset + ASIDE : ALIKE;
  let [best, least]: [Tie | null, number] = [null, reach];
  pieces.forEach((piece, i) => {
    const { cx, cy, radius } = pieceTrace(piece);
    for (const { x, y } of spots) {
      if (Math.hypot(cx - x, cy - y) > radius + least) continue;
      const { path, s, dist } = nearestOnPiece(piece, x, y);
      const off = at.z + level - heightAt(piece, { path, s });
      if (dist >= least || Math.abs(off) > ALIKE) continue;
      [best, least] = [{ piece: i, path, s, off: Math.abs(off) < NOTHING ? 0 : off }, dist];
    }
  });
  return best;
}

/** A thing so much higher than it was. A raised platform gets longer columns. Null if it cannot be there. */
function higher(item: SceneryItem, by: number): SceneryItem | null {
  const { level } = getSceneryDef(item.kind);
  if (!level) return { ...item, pose: { ...item.pose, z: rounded(item.pose.z + by) } };
  const { plain, wide } = measuresOf(item.kind);
  const now = +(level + by).toFixed(1);
  if (now > ALIKE && !isDeck(now)) return null;
  return { ...item, kind: toMeasure(plain, { wide, level: now > ALIKE ? now : 0 }) };
}

/** What is on a table besides its track, and how it goes along with that, or with the ground if it stands beside no track. */
export class Company {
  private readonly ties: readonly (Tie | null)[];
  private readonly alone: readonly boolean[];
  /** The raised platform that somebody stands on, by its number. Whatever else there is holds up those on it by itself. */
  private readonly holders: readonly number[];
  private last: readonly SceneryItem[];
  private readonly pieces: readonly PlacedPiece[];
  private readonly scenery: readonly SceneryItem[];

  constructor({ pieces, scenery, terrain }: Layout) {
    [this.pieces, this.scenery] = [pieces, scenery];
    this.ties = scenery.map((item) => tieOf(item, pieces));
    this.alone = scenery.map(({ kind, pose: { x, y, z } }, i) => {
      const def = getSceneryDef(kind);
      return isBound(def) && !def.level && !this.ties[i] && Math.abs(z - bedOf({ terrain }, true)(x, y)) < ALIKE;
    });
    const plan = planOf(scenery);
    this.holders = scenery.map((item) => {
      const holder = plan.holderOf(item);
      return holder && getSceneryDef(holder.kind).level ? scenery.indexOf(holder) : -1;
    });
    this.last = scenery;
  }

  /** The same things beside that track, which is the same but for its heights, on such ground. */
  along(pieces: readonly PlacedPiece[], terrain: Terrain | undefined): readonly SceneryItem[] {
    const bedAt = bedOf({ terrain }, true);
    const by = this.ties.map((tie, i) => {
      const { kind, pose: { x, y, z } } = this.scenery[i];
      if (this.alone[i]) return bedAt(x, y) - z;
      if (!tie || pieces[tie.piece] === this.pieces[tie.piece]) return 0;
      return heightAt(pieces[tie.piece], tie) + tie.off - z - (getSceneryDef(kind).level ?? 0);
    });
    const scenery = this.scenery.flatMap((item, i) => {
      const holder = this.holders[i];
      const change = by[holder < 0 ? i : holder];
      if (Math.abs(change) < 1e-6) return [item];
      const now = higher(item, change);
      const is = holder < 0 ? now : higher(this.scenery[holder], change) && now;
      return is ? [is] : [];
    });
    return scenery.length === this.last.length && scenery.every((item, i) => item === this.last[i]) ? this.last : (this.last = scenery);
  }
}
