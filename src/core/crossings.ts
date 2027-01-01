import { BOARD } from './board';
import type { Layout, PlacedPiece, SceneryItem } from './layout';
import type { Pose } from './math';
import { type Gate, overRails } from './roads/over';
import { getSceneryDef, onTable } from './scenery';
import type { Terrain } from './terrain/field';
import { groundOf } from './terrain/ground';
import { type Stretch, nearestOnStretch, spotOn } from './traffic';

/** Level crossings: a road over the track, closed to the road for as long as there is a train on it or before it. */

/** A level crossing, and where on the table its rails have their middle. If it is where a drawn road leads over the track it stands on the table as if it were a thing of its own, and has these gates. */
export interface LevelCrossing {
  item: SceneryItem;
  rails: readonly Pose[];
  gates?: readonly Gate[];
}

/** A line belongs to a crossing if it passes this near the middle of its rails, and lies no higher above them than this. */
const ON_IT = 3;

/** By the scenery of a table, which is another list as soon as anything about it has changed. */
const known = new WeakMap<readonly SceneryItem[], { pieces: readonly PlacedPiece[]; terrain?: Terrain; found: readonly LevelCrossing[] }>();

export function crossingsOf({ scenery, pieces, terrain, board = BOARD }: Pick<Layout, 'scenery' | 'pieces' | 'terrain'> & Partial<Pick<Layout, 'board'>>): readonly LevelCrossing[] {
  let last = known.get(scenery);
  if (last?.pieces !== pieces || last.terrain !== terrain) {
    const laid = scenery.flatMap((item): LevelCrossing[] => {
      const { through } = getSceneryDef(item.kind);
      return through?.level ? [{ item, rails: through.at.map((x) => onTable(item, x, 0)) }] : [];
    });
    const ground = () => {
      const now = groundOf({ scenery, pieces, terrain, board });
      return (x: number, y: number) => now.at(x, y);
    };
    last = { pieces, terrain, found: [...laid, ...overRails(scenery, pieces, ground)] };
    known.set(scenery, last);
  }
  return last.found;
}

/** Does a stretch of track lead over a crossing, and not just past it or high above it? */
const leadsOver = (track: Stretch, { rails }: LevelCrossing): boolean =>
  rails.some(({ x, y, z }) => {
    if (Math.hypot(track.x - x, track.y - y) > track.radius + ON_IT) return false;
    const { s, dist } = nearestOnStretch(track, x, y);
    return dist < ON_IT && Math.abs(spotOn(track, s).z - z) < ON_IT;
  });

/** Those of the crossings that any of this track leads over, by their ids. */
export const crossedBy = (crossings: readonly LevelCrossing[], track: readonly Stretch[]): string[] =>
  crossings.flatMap((crossing) => (track.some((stretch) => leadsOver(stretch, crossing)) ? [crossing.item.id] : []));
