import { broughtBy } from '../../app/own/known';
import { japaneseOf, plainKind } from '../../core/scenery';
import { isOwn } from '../../core/scenery/own';
import { t } from '../../lang';
import { SIGNALS } from '../labels';
import { CHINESE } from './chinese';
import { CIVIC, COUNTRY, HILLS_AND_WATER, HOUSES, PLANTS, RAILWAY, ROADS, SHOPS, SMALL_THINGS, STATION, TOWERS, VEHICLES, WORKS } from './things';
import { WESTERN } from './western';

/** What everything is called that can stand on the table, and the shelves that it lies on in the parts box. */

export interface SceneryLabel {
  kind: string;
  name: string;
  /** Something worth knowing about it before it is put down. */
  detail?: string;
  /** The looks that it may have, if not just any that its kind can have. */
  looks?: readonly string[];
}

export interface SceneryShelf {
  name: string;
  parts: readonly SceneryLabel[];
}

/** Everything lies on one of them, and only there. */
export const SHELVES: readonly SceneryShelf[] = [
  { name: '车站', parts: STATION },
  { name: '铁路', parts: RAILWAY },
  { name: '道路', parts: ROADS },
  { name: '车辆', parts: VEHICLES },
  { name: '民宅', parts: HOUSES },
  { name: '商店', parts: SHOPS },
  { name: '高楼', parts: TOWERS },
  { name: '设施', parts: CIVIC },
  { name: '工厂', parts: WORKS },
  { name: '乡村', parts: COUNTRY },
  { name: '山水', parts: HILLS_AND_WATER },
  { name: '花木', parts: PLANTS },
  { name: '中式', parts: CHINESE },
  { name: '欧美', parts: WESTERN },
  { name: '小物', parts: SMALL_THINGS },
];

const ALL: readonly SceneryLabel[] = [...SHELVES.flatMap(({ parts }) => parts), ...SIGNALS];

/** What something is called that stands on the table with this look, whatever its size. What is as it is in China goes by the same name as anywhere else. */
export function sceneryName(kind: string, look: string): string {
  if (isOwn(kind)) return broughtBy(kind)?.words.name ?? t('这里没有的模型');
  const plain = plainKind(kind);
  const of = [plain, japaneseOf(plain)].map((one) => ALL.filter((part) => part.kind === one)).find((parts) => parts.length) ?? [];
  return t((of.find(({ looks }) => looks?.includes(look)) ?? of[0])?.name ?? kind);
}
