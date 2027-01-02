import { CHINESE } from './china';
import { EUROPEAN } from './europe';
import { JAPANESE } from './japan';
import { hasCab, trainType } from '../../data/trains';
import { cabinsOf } from './driving';
import { fittingsOf } from './fittings';
import type { Stock } from './stock';
import { WESTERN } from './west';

export type { Stack } from './stock';

/** How every type of train is built, by the id of its type. */
export const STOCK: Record<string, Stock> = Object.fromEntries(
  Object.entries({ ...JAPANESE, ...CHINESE, ...WESTERN, ...EUROPEAN }).map(([id, stock]) => [
    id,
    {
      ...stock,
      body: (kind, livery) => {
        const body = stock.body(kind, livery);
        const fittings = fittingsOf(trainType(id), kind, livery.id, body, stock.axles?.(kind));
        if (fittings.length) body.add(...fittings);
        const cabins = hasCab(trainType(id), kind) ? cabinsOf(id) : [];
        if (cabins.length) body.add(...cabins);
        return body;
      },
    } satisfies Stock,
  ]),
);
