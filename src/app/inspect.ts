import { type Report, inspect } from '../core/check';
import { canGo, sim, turningOf } from './fleet';
import type { State } from './store/state';

type Seen = Pick<State, 'layout' | 'topo' | 'switches' | 'trains'>;

let last: { seen: Seen; report: Report } | null = null;

/** What there is to say about the table as it is now. It is looked at again only once something has changed. */
export function reportOn({ layout, topo, switches, trains }: Seen): Report {
  const known = last?.seen;
  if (last && known?.topo === topo && known.layout === layout && known.switches === switches && known.trains === trains) return last.report;
  const runners = trains.flatMap(({ id, spec, direction }) => {
    // wagons that only stand there never come to any other curve
    const at = canGo(spec) && sim.get(id)?.at;
    return at ? [{ id, at, direction, turning: turningOf(spec) }] : [];
  });
  const report = inspect(layout, topo, switches, runners);
  last = { seen: { layout, topo, switches, trains }, report };
  return report;
}
