import type { Kinds } from '../kit/site';
import { AMERICAN_CITY } from './west-america-city';
import { AMERICAN_DESERT } from './west-america-desert';
import { AMERICAN_FARM } from './west-america-farm';
import { AMERICAN_HIGHWAY } from './west-america-highway';
import { AMERICAN_ROAD } from './west-america-road';
import { AMERICAN_RAILWAY } from './west-america-railway';
import { MAIN_STREET } from './west-america-street';
import { AMERICAN_WORKS } from './west-america-works';

/** What there is only in America. */
export const AMERICA: Kinds = { ...AMERICAN_RAILWAY, 'main-street-west': MAIN_STREET, ...AMERICAN_HIGHWAY, ...AMERICAN_FARM, ...AMERICAN_WORKS, ...AMERICAN_CITY, ...AMERICAN_DESERT, ...AMERICAN_ROAD };
