import type { Stock } from '../stock';
import { AMERICAN } from './america';
import { BRITISH } from './britain';
import { FRENCH } from './france';
import { GERMAN } from './germany';
import { SWISS } from './switzerland';

/** How the trains of Europe and America are built, by the id of their type. */
export const WESTERN: Record<string, Stock> = { ...FRENCH, ...BRITISH, ...GERMAN, ...SWISS, ...AMERICAN };
