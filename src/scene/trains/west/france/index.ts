import type { Stock } from '../../stock';
import { CLASS_373 } from './e373';
import { TGV_PSE } from './tgvpse';

export const FRENCH: Record<string, Stock> = { tgvpse: TGV_PSE, e373: CLASS_373 };
