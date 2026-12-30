import type { PlacedPiece } from '../layout';
import { compose } from '../math';
import { pathPoseAt } from '../path';
import { keyOf, tileAt } from './field';
import { type Line, type Stretch, linesOf, numberOf } from './lines';
import { type Setting, settingOf } from './setting';
import { REACH, type Way, footOn, mayReach, mostBeside, undersideOf, waysOf } from './ways';

/**
 * What lies beside plain track, as far as that has to do with tunnels: next to
 * points there can be none, and of two tracks side by side neither goes into
 * the mountain before the other.
 */

/** So much ground above the track makes a tunnel, and it has to be there as far as this to either side. */
export const ROOF = 52;
export const BESIDE = 24;
/** Two bores nearer to each other than this would leave nothing standing between them. */
const APART = 30;
/** As much lower than another track, a track passes under it. */
const UNDER = 30;
/** What is further away than this from a track cuts nothing off the ground above it, however low it lies. */
const FAR = Math.min(115, REACH);

/** A point of another line that has to be in a tunnel as well if this one is to be. */
export interface Beside {
  line: number;
  point: number;
  /** How far to the left of this one it is, or to the right if that is less than nothing. Infinite if it only passes under it. */
  off: number;
}

export const wayOf = ({ piece, path }: Stretch): Way => waysOf(piece).find((way) => way.path === path)!;

export class Net {
  readonly lines: readonly Line[];
  /** Which part of which line each way through plain track is. */
  private readonly on = new Map<Way, { line: number; stretch: Stretch }>();
  private readonly known: (readonly Beside[] | null)[][];
  private readonly setting: Setting;

  constructor(pieces: readonly PlacedPiece[]) {
    this.setting = settingOf(pieces);
    this.lines = linesOf(pieces);
    this.lines.forEach(({ stretches }, line) => stretches.forEach((stretch) => this.on.set(wayOf(stretch), { line, stretch })));
    this.known = this.lines.map(() => []);
  }

  /** What has to be in a tunnel for a point of a line to be in one. Null if it cannot be, whatever the ground is like. */
  beside(line: number, point: number): readonly Beside[] | null {
    const known = this.known[line];
    return known[point] === undefined ? (known[point] = this.look(line, point)) : known[point];
  }

  private look(n: number, point: number): Beside[] | null {
    const line = this.lines[n];
    const [x, y, z, h] = [line.x[point], line.y[point], line.z[point], line.h[point]];
    const found: Beside[] = [];
    for (const { way } of this.setting.tracksIn(keyOf(tileAt(x), tileAt(y))).open) {
      if (!mayReach(way.piece, x, y, FAR)) continue;
      const foot = footOn(way, x, y);
      // wherever it is not in a tunnel itself, the ground over it is cut away
      if (undersideOf(way, foot.z) >= z + ROOF || mostBeside(way, { ...foot, dist: foot.dist - BESIDE }) >= z + ROOF) continue;
      const other = this.on.get(way);
      if (!other) return null;
      const its = numberOf(other.stretch, foot.s);
      if (other.line === n && this.isSame(line, point, its)) continue;
      if (foot.z - z >= UNDER || (Math.abs(foot.z - z) < UNDER && foot.dist < APART)) return null;
      const at = compose(way.piece.pose, pathPoseAt(way.path, foot.s));
      const left = (at.y - y) * Math.cos(h) - (at.x - x) * Math.sin(h);
      found.push({ line: other.line, point: Math.round(its) % this.lines[other.line].x.length, off: z - foot.z >= UNDER ? Infinity : Math.sign(left) * foot.dist });
    }
    return found;
  }

  /** Is a point of the same line only a little further on, and no other part of it that comes back? */
  private isSame({ far, long, ring }: Line, point: number, its: number): boolean {
    const gap = Math.abs(far[Math.round(its) % far.length] - far[point]);
    return Math.min(gap, ring ? long - gap : gap) < 2 * FAR;
  }
}

const nets = new WeakMap<readonly PlacedPiece[], Net>();

export function netOf(pieces: readonly PlacedPiece[]): Net {
  let net = nets.get(pieces);
  if (!net) nets.set(pieces, (net = new Net(pieces)));
  return net;
}
