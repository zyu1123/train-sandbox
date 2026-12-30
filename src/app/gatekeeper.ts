import { crossedBy, crossingsOf } from '../core/crossings';
import { clamp } from '../core/math';
import { type Stretch, trackBeyond, trackUnder } from '../core/traffic';
import { type Train, powerOf, sim, trackOf } from './fleet';
import type { State } from './store/state';

/** Who sees to the level crossings: they are closed to the road in time before a train comes, and opened once it has gone. */

/** So many seconds before a train is there. In that time the bell rings, and all the barriers come down. */
export const NOTICE = 3.8;
/** But not for one that is further away than this, however fast it comes. */
const FARTHEST = 1500;
/** Nobody crosses this near a train, whether it stands or has just gone by: from the middle of the road, which is 34 mm wide. */
const TOO_NEAR = 30;

type Rails = Pick<State, 'topo' | 'switches'>;

/** The track that a train is on, or will be on before long. */
function* takenBy({ id, spec, throttle, direction }: Train, { topo, switches }: Rails): Generator<Stretch> {
  const moving = sim.get(id);
  if (!moving) return;
  const { at, v } = moving;
  const track = trackOf(topo, spec);
  const way = v < 0 ? -1 : 1;
  // one that gathers speed is there sooner than it seems
  const pace = v && Math.max(Math.abs(v), direction * way * throttle * powerOf(spec).top);
  yield* trackUnder(track, at);
  yield* trackBeyond(track, switches, at, way, clamp(pace * NOTICE, TOO_NEAR, FARTHEST));
  yield* trackBeyond(track, switches, at, way > 0 ? -1 : 1, TOO_NEAR);
}

/** The crossings that are closed now. The same list as before if nothing has changed. */
export function closedNow(s: Rails & Pick<State, 'layout' | 'trains' | 'closed'>): State['closed'] {
  const crossings = crossingsOf(s.layout.scenery);
  const now = crossings.length ? crossedBy(crossings, s.trains.flatMap((train) => [...takenBy(train, s)])) : [];
  return now.length === s.closed.length && now.every((id, i) => id === s.closed[i]) ? s.closed : now;
}
