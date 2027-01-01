import { HEADROOM } from '../conflict';
import type { PlacedPiece, SceneryItem } from '../layout';
import { type Pose, compose, normAngle, pose } from '../math';
import { pathPoseAt } from '../path';
import { type GroundAt, LEVEL } from '../piers';
import { THICK, kindIn } from '../scenery/catalogue';
import { regionAt } from '../scenery/country';
import { type Course, besideCourse, onCourse } from './course';
import { type Strand, isOnCourse, strandsOf } from './strands';
import { CLIMB, HIGH, type RailLine, climbTo, railsBy } from './track';

/** Where a street that somebody has drawn leads over a track there are barriers and lamps, just as where a crossing has been laid. A track through the fields and a path have none. */

/** The barriers stand so far from the middle of the nearest track, and the masts with the lamps a little further off. */
export const STOP = 19.6;
export const MAST = 23;
/** All of them stand so far inside the edge of the road. */
export const INSIDE = 2;

/** Something that stands on either side of a road, or on one of them: where that road has its middle, looking away from the track, and how high above the table it is by its left edge and by its right one. */
export interface Station {
  at: Pose;
  floors: readonly [left: number, right: number];
}

/** One side of a crossing: where its arms are and where its mast is, on a road of half that width. */
export interface Gate {
  half: number;
  arms: Station;
  mast: Station;
}

/** Tracks that a road leads over within so many millimetres have one pair of barriers between them. */
const TOGETHER = 90;
/** The way of a track is looked at in steps of this many millimetres. */
const STEP = 8;

/** Where a road leads over a track: how far along it that is, how high the track is there, and by how much it leads straight across, and along. */
interface Over {
  s: number;
  z: number;
  across: number;
  along: number;
}

function oversOf(course: Course, lines: readonly RailLine[]): Over[] {
  const found: Over[] = [];
  for (const { piece, path } of lines.flat()) {
    const steps = Math.ceil(path.len / STEP);
    let before: { s: number; aside: number } | null = null;
    for (let i = 0; i <= steps; i++) {
      const spot = compose(piece.pose, pathPoseAt(path, (path.len * i) / steps));
      const { s, aside, past, dist, at } = besideCourse(course, spot.x, spot.y);
      const here = past || dist > 3 * STEP ? null : { s, aside };
      if (before && here && before.aside > 0 !== here.aside > 0) {
        const turn = normAngle(spot.h - course.h[at]);
        found.push({ s: before.s + ((here.s - before.s) * before.aside) / (before.aside - here.aside), z: spot.z, across: Math.abs(Math.sin(turn)), along: Math.abs(Math.cos(turn)) });
      }
      before = here;
    }
  }
  return found.sort((a, b) => a.s - b.s);
}

/** Two pieces of track that meet in the middle of the road are one all the same. */
const SAME = 2;

function crossingsOn({ course, half, surface }: Strand, others: readonly Strand[], lines: readonly RailLine[], scenery: readonly SceneryItem[], groundAt: GroundAt) {
  const isInTunnel = ({ s, z }: Over): boolean => { const { x, y } = onCourse(course, s); return z <= groundAt(x, y) - HEADROOM; };
  const overs = oversOf(course, lines).filter((over, i, all) => (!i || over.s - all[i - 1].s > SAME) && !isInTunnel(over));
  const groups: Over[][] = [];
  for (const over of overs) {
    const last = groups.at(-1);
    if (last && over.s - last.at(-1)!.s < TOGETHER) last.push(over);
    else groups.push([over]);
  }
  /** So far beyond a track, on this side of it or on the other. */
  const station = ({ s, across, along }: Over, way: 1 | -1, off: number): Station | null => {
    const far = s + (way * (off + (half - INSIDE) * along)) / across;
    if (far < half || far > course.len - half) return null;
    const { x, y, h } = onCourse(course, far);
    if (others.some((other) => isOnCourse(other.course, other.half, x, y))) return null;
    const at = pose(x, y, way > 0 ? h : normAngle(h + Math.PI));
    const floor = (side: number): number => {
      const edge = compose(at, pose(0, side * (half - INSIDE)));
      return groundAt(edge.x, edge.y) + THICK[surface] + (HIGH - THICK[surface]) * climbTo(lines, edge.x, edge.y);
    };
    return { at, floors: [floor(1), floor(-1)] };
  };
  return groups.map((group) => {
    const [first, last] = [group[0], group[group.length - 1]];
    const middle = onCourse(course, (first.s + last.s) / 2);
    const gates = ([[first, -1], [last, 1]] as const).flatMap(([over, way]): Gate[] => {
      const [arms, mast] = [station(over, way, STOP), station(over, way, MAST)];
      return arms && mast ? [{ half, arms, mast }] : [];
    });
    const [x, y] = [Math.round(middle.x), Math.round(middle.y)];
    const item: SceneryItem = {
      // it is the same one for as long as it is in the same place
      id: `over ${x} ${y}`,
      kind: kindIn(regionAt(scenery, x, y) ?? 'japan', 'crossing'),
      pose: pose(middle.x, middle.y, middle.h, first.z),
      variant: Math.abs((x * 13 + y * 7) % 97) / 97,
    };
    return { item, rails: group.map(({ s, z }) => { const on = onCourse(course, s); return pose(on.x, on.y, on.h, z); }), gates };
  });
}

/** All the places where a drawn street leads over a track. How high the `ground` is has to be known only if there is such a street. */
export function overRails(scenery: readonly SceneryItem[], pieces: readonly PlacedPiece[], ground: () => GroundAt = () => LEVEL): { item: SceneryItem; rails: readonly Pose[]; gates: readonly Gate[] }[] {
  const strands = strandsOf(scenery);
  return strands.flatMap((strand) => {
    if (strand.laid || strand.surface !== 'asphalt') return [];
    const groundAt = ground();
    const lines = railsBy([strand], pieces, CLIMB, groundAt);
    return lines.length ? crossingsOn(strand, strands.filter((other) => other !== strand && other.surface === 'asphalt'), lines, scenery, groundAt) : [];
  });
}
