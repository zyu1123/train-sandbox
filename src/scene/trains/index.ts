import { CHINESE } from './china';
import { JAPANESE } from './japan';
import type { Stock } from './stock';
import { WESTERN } from './west';

export type { Stack } from './stock';

/** How every type of train is built, by the id of its type. */
export const STOCK: Record<string, Stock> = { ...JAPANESE, ...CHINESE, ...WESTERN };
