import { drawnRoad } from '../../../core/roads/drawn';
import { strandsAlone } from '../../../core/roads/strands';
import { CELL } from '../../../core/terrain/field';
import { type Corner, pave } from '../../roads/paving';
import { type Kinds, Site, type Spot } from '../kit/site';

/** The roads that are drawn from spot to spot, as they are to be seen in the box: a short length of each, with a bend either way. On the table they are paved as they run, in roads/. */

const SPOTS = [[-60, -8], [-22, 7], [22, -7], [60, 8]].map(([x, y]) => ({ x, y }));

function length(kind: string): Site {
  const b = new Site().facing(0);
  const at = ({ x, y }: Corner, z: number): Spot => [x, z, -y];
  const cells = 160 / CELL;
  pave({ strands: strandsAlone([drawnRoad('', kind, SPOTS)]), cuts: [], lines: [] }, () => 0, -cells / 2, -cells / 2, cells, {
    top: (coat, corners) => void b.facet(coat, corners.map((corner) => at(corner, corner.z)), false),
    side: (coat, from, to) => void b.facet(coat, [at(from, 0), at(to, 0), at(to, to.z), at(from, from.z)]),
  });
  return b;
}

export const DRAWN: Kinds = Object.fromEntries(['road-own', 'lane-own', 'dirt-own', 'path-own'].map((kind) => [kind, { '': () => length(kind) }]));
