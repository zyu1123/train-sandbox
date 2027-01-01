import type { Livery } from '../../../../data/trains';
import { type Lit, litEnd, litModels, unlit } from '../../../../data/trains/kinds';
import type { Car } from '../../kit';

/** The coaches or wagons behind an engine by the names of their models, each of which there is as well with its tail lamps on at either end. */
export const coaches = (kinds: Record<string, (lit: Lit, livery: Livery) => Car>) => ({
  load: (kind: string, livery: Livery): Car => kinds[unlit(kind)](litEnd(kind), livery),
  alike: Object.fromEntries(Object.keys(kinds).flatMap((kind) => litModels(kind).map((lit) => [lit, kind]))),
});
