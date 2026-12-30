import type { Topology } from './layout';
import type { Switches } from './train';

/**
 * What does not change for as long as the track and the points stay as they
 * are, worked out only once: for each signal, or for whatever else it is about,
 * which `nameOf` tells from others of its sort.
 */
export function perSetting<T, Of = string>(work: (topo: Topology, switches: Switches, of: Of) => T, nameOf: (of: Of) => unknown = (of) => of): typeof work {
  const known = new WeakMap<Topology, WeakMap<Switches, Map<unknown, T>>>();
  return (topo, switches, of) => {
    let here = known.get(topo);
    if (!here) known.set(topo, (here = new WeakMap()));
    let now = here.get(switches);
    if (!now) here.set(switches, (now = new Map()));
    const name = nameOf(of);
    let found = now.get(name);
    if (found === undefined) now.set(name, (found = work(topo, switches, of)));
    return found;
  };
}
