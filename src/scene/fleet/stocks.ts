import type { TrainType } from '../../data/trains';
import { ownStock } from '../own/stock';
import { STOCK } from '../trains';
import type { Stock } from '../trains/stock';

/** How a type is built, whether it is one of ours or somebody has brought it along. */
export const stockOf = (type: TrainType): Stock => (type.like === undefined ? STOCK[type.id] : ownStock(type));
