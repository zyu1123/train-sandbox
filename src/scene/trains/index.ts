import type * as THREE from 'three';
import { CHINESE } from './china';
import { EUROPEAN } from './europe';
import { JAPANESE } from './japan';
import { type TrainType, hasDriver, isCabOpen, plainModel, trainType } from '../../data/trains';
import { cabinsOf, cutOf } from './driving';
import { fittingsOf } from './fittings';
import { opened, withCab } from './kit';
import type { Stock } from './stock';
import { WESTERN } from './west';

export type { Stack } from './stock';

/** How long a vehicle of a type is that is called that, also if its inside is only drawn, or null if there is none in any of its trains. */
function lengthOf(type: TrainType, kind: string): number | null {
  const { cars: { min, usual, max }, goods } = type;
  const named = kind.replace('-drawn', '');
  const all = [...(goods?.engine ?? []), ...[min, usual, max].flatMap((count) => type.units(count))];
  return (all.find(({ model }) => plainModel(model) === named || model === named) ?? all.find(({ model }) => plainModel(model) === plainModel(named)))?.length ?? null;
}

/** How every type of train is built, by the id of its type. */
export const STOCK: Record<string, Stock> = Object.fromEntries(
  Object.entries({ ...JAPANESE, ...CHINESE, ...WESTERN, ...EUROPEAN }).map(([id, stock]) => [
    id,
    {
      ...stock,
      body: (kind, livery) => {
        const type = trainType(id);
        const long = isCabOpen(type) && hasDriver(type, kind) ? lengthOf(type, kind) : null;
        const make = (): THREE.Group => stock.body(kind, livery);
        const body = long === null ? make() : opened(cutOf(id, long), () => withCab(true, make));
        const fittings = fittingsOf(type, kind, livery.id, body, long, stock.axles?.(kind));
        if (fittings.length) body.add(...fittings);
        const cabins = long === null ? [] : cabinsOf(id, long, body);
        if (cabins.length) body.add(...cabins);
        return body;
      },
    } satisfies Stock,
  ]),
);
