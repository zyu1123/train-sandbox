import { isAlike } from '../math';
import type { Layout, PlacedPiece, Topology } from '../layout';
import { SIZES, type Touch } from '../terrain/brush';
import type { Terrain } from '../terrain/field';
import { groundOf } from '../terrain/ground';
import { Bedding } from './bedding';
import { type Holds, across, evened, holdsOf, least, settled } from './heights';
import { Company, laidAt } from './lay';
import { Web, keptLevel } from './web';

/**
 * Track that goes up and down with the ground that it lies on while somebody
 * shapes that. Strokes that follow one another count as one change of the track
 * as it was before the first of them, so that whoever takes back what he has
 * piled up finds all of it as it has been.
 */

/** The track before the first of some strokes, and how it lay. */
interface Base {
  web: Web;
  bedding: Bedding;
  /** What was kept level there. */
  level: readonly (readonly number[])[];
}

/** How the track came to lie after a stroke. */
interface State {
  base: Base;
  /** The spots that have been levelled since. */
  flat: ReadonlySet<number>;
  pieces: readonly PlacedPiece[];
  terrain: Terrain | undefined;
}

/** The last few of them: somebody may go back to one. */
const KEPT = 8;
const recent: State[] = [];

/** What a brush for levelling reaches all the way, as a part of how far it reaches at all. */
const FULL = 0.6;

const isSame = (a: readonly (readonly number[])[], b: readonly (readonly number[])[]): boolean => a.length === b.length && a.every((one, i) => isAlike(one, b[i]));

export class Following {
  /** Going on from a stroke that is just over, to lay its slopes otherwise. Null if there has been none since the table came to be like that. */
  static again(layout: Layout, topo: Pick<Topology, 'joints'>, grade: number): Following | null {
    return recent.some((one) => one.pieces === layout.pieces && one.terrain === layout.terrain) ? new Following(layout, topo, grade) : null;
  }

  private readonly base: Base;
  private readonly holds: Holds;
  private readonly company: Company;
  private flat: ReadonlySet<number>;
  private last: Layout;

  /** From now on the track of a table goes along with its ground. Where it has to climb, it does so by `grade` for every millimetre. */
  constructor(before: Layout, topo: Pick<Topology, 'joints'>, private readonly grade: number) {
    const { pieces, terrain } = before;
    const level = keptLevel(before);
    const known = recent.find((one) => one.pieces === pieces && one.terrain === terrain && isSame(one.base.level, level));
    if (known) this.base = known.base;
    else {
      const web = new Web(pieces, topo, level);
      this.base = { web, bedding: new Bedding(web, terrain, groundOf(before)), level };
    }
    this.holds = holdsOf(this.base.web, this.base.bedding, grade);
    this.flat = known?.flat ?? new Set();
    this.company = new Company(before);
    this.last = before;
  }

  /** The table with its ground like that, after such a touch of a brush if there was one. */
  on(terrain: Terrain | undefined, touch?: Touch): Layout {
    const { web, bedding } = this.base;
    if (touch?.brush === 'level') {
      const more = bedding.near(touch.from, touch.to, SIZES[touch.size].reach * FULL).filter((spot) => !this.flat.has(spot));
      if (more.length) this.flat = new Set([...this.flat, ...more]);
    }
    const wanted = bedding.wanted(terrain, this.flat, this.grade);
    const first = least(evened(web, wanted), this.holds);
    const heights = first && least(across(web, wanted, first), this.holds);
    const { terrain: _, ...rest } = this.last;
    const pieces = heights ? laidAt(web, settled(web, wanted, heights, this.grade), this.last.pieces) : this.last.pieces;
    const scenery = this.company.along(pieces, terrain);
    return (this.last = { ...rest, pieces: pieces as PlacedPiece[], scenery: scenery as Layout['scenery'], ...(terrain && { terrain }) });
  }

  /** The next stroke goes on from here. */
  done(): void {
    const { pieces, terrain } = this.last;
    recent.unshift({ base: this.base, flat: this.flat, pieces, terrain });
    recent.length = Math.min(recent.length, KEPT);
  }
}
