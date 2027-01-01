import type { Kinds } from '../kit/site';
import { EUROPE_CASTLE } from './west-europe-castle';
import { EUROPE_CHURCH } from './west-europe-church';
import { cafe, pub } from './west-europe-corners';
import { EUROPE_FIELDS } from './west-europe-fields';
import { chalet, cottage, farmstead } from './west-europe-farms';
import { EUROPE_FLATS } from './west-europe-flats';
import { EUROPE_MARKET } from './west-europe-market';
import { gabled, terrace, timbered } from './west-europe-houses';
import { bakery, bookshop, cheese } from './west-europe-shops';
import { EUROPE_STATION } from './west-europe-station';
import { EUROPE_TOWN } from './west-europe-town';
import { EUROPE_WINDMILL } from './west-europe-windmill';

/** What stands only in Europe. */
export const EUROPE: Kinds = {
  ...EUROPE_STATION,
  ...EUROPE_FLATS,
  ...EUROPE_CHURCH,
  ...EUROPE_TOWN,
  ...EUROPE_CASTLE,
  ...EUROPE_WINDMILL,
  ...EUROPE_MARKET,
  ...EUROPE_FIELDS,
  'house-west': { timbered, chalet, cottage, terrace, gabled, farmstead },
  'building-west': { bakery, pub, cafe, bookshop, cheese },
};
