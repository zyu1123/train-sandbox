import { type FreePort, type Layout, type Topology, midOf } from '../layout';
import { type Pose, pose } from '../math';
import { hasTrack } from '../signals';
import type { Switches } from '../train';
import { circuitsOf, lengthOf, turnsOf } from './circuits';
import { type DeadEnd, type Gap, endsIn } from './ends';
import { type Jam, type Runner, type Tight, jamsIn, tightFor } from './trains';

/**
 * A look at a layout before somebody builds it: whether all the track is
 * joined, whether the trains get round it, and what real track would need that
 * the track on the screen does not.
 */

export type { Misfit } from './ends';
export type { Wanted } from './mend';
export type { Runner } from './trains';

/** Where something is: the pieces it is about, and a spot to look at. */
interface Place {
  pieces: string[];
  spot: Pose;
}

/** What there is to say about a layout. The key tells one from another for as long as nothing has been done about it. */
export type Finding = { key: string } & Place &
  (
    | ({ kind: 'gap' } & Pick<Gap, 'misfit' | 'mend' | 'track' | 'instead'>)
    /** The end of so many lines side by side. */
    | ({ kind: 'dead'; lines: number } & Pick<DeadEnd, 'mend'>)
    | { kind: 'loose' }
    | ({ kind: 'tight' } & Pick<Tight, 'trains' | 'slowly' | 'least' | 'radii'>)
    | ({ kind: 'jam' } & Pick<Jam, 'signals' | 'trains'>)
    | { kind: 'dark'; signal: string }
    /** On a real layout: a stretch that turns trains round, and lines that have nothing to do with each other. */
    | { kind: 'turn'; length: number }
    | { kind: 'feeds'; lines: number }
  );

export interface Report {
  /** What is not as it should be. */
  faults: Finding[];
  /** What to see to when building it with real track. */
  real: Finding[];
}

/** Half way between some ends. */
function middleOf(ends: readonly FreePort[]): Pose {
  const mean = (of: 'x' | 'y' | 'z'): number => ends.reduce((sum, end) => sum + end.pose[of], 0) / ends.length;
  return pose(mean('x'), mean('y'), ends[0].pose.h, mean('z'));
}

/** On the piece in the middle of some that follow each other. */
const halfWay = ({ pieces }: Topology, ids: readonly string[]): Pose => midOf(pieces.get(ids[ids.length >> 1])!);

export function inspect(layout: Layout, topo: Topology, switches: Switches, runners: readonly Runner[]): Report {
  const { gaps, dead, loose } = endsIn(layout, topo);
  const nameOf = ({ ref }: FreePort): string => `${ref.piece}-${ref.port}`;
  const along = (kind: string, ids: string[]) => ({ key: `${kind}:${ids[0]}-${ids.length}`, pieces: ids, spot: halfWay(topo, ids) });

  const faults: Finding[] = [
    ...gaps.map(({ ends, ...rest }): Finding => ({ kind: 'gap', key: `gap:${ends.map(nameOf).join()}`, pieces: ends.map(({ ref }) => ref.piece), spot: middleOf(ends), ...rest })),
    ...dead.map(({ ends, mend }): Finding => ({ kind: 'dead', key: `dead:${nameOf(ends[0])}`, pieces: [ends[0].ref.piece], spot: middleOf(ends), lines: ends.length, mend })),
    ...loose.map((id): Finding => ({ kind: 'loose', ...along('loose', [id]) })),
    ...tightFor(topo, runners).map(({ pieces, ...rest }): Finding => ({ kind: 'tight', ...along(`${rest.slowly ? 'sharp' : 'tight'}-${rest.least}`, pieces), ...rest })),
    ...jamsIn(topo, switches, runners).map(({ pieces, ...rest }): Finding => ({ kind: 'jam', ...along('jam', pieces), ...rest })),
    ...topo.signals.filter(({ id }) => !hasTrack(topo, id)).map(({ id, pose: spot }): Finding => ({ kind: 'dark', key: `dark:${id}`, pieces: [], spot, signal: id })),
  ];

  // a piece by itself has been told of already
  const lines = circuitsOf(topo).filter((circuit) => circuit.length > 1);
  const [, ...others] = [...lines].sort((a, b) => lengthOf(b) - lengthOf(a));
  const real: Finding[] = [
    ...turnsOf(topo).map(({ pieces, length }): Finding => ({ kind: 'turn', ...along('turn', pieces), length })),
    ...(others.length ? [{ kind: 'feeds' as const, ...along('feeds', others.flatMap((circuit) => circuit.map(({ piece }) => piece.id))), lines: lines.length }] : []),
  ];
  return { faults, real };
}
