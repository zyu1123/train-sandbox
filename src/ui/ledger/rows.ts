import { PIECES, type PieceDef, type System, getDef, isStreet } from '../../core/pieces';
import { PIERS, inBox } from '../../data/boxes';
import type { Line, Order } from '../../data/boxes/order';
import { listed, t } from '../../lang';
import { OWN, SIGNALS, SYSTEMS, TINTS, describePiece } from '../labels';
import { isBridge } from '../trackNames';

/** The list of parts in words, for the drawer and for whoever takes it to the shop. */

/** One sort of part that is wanted out of a box. */
export interface Item {
  name: string;
  /** What the maker calls it. Nothing if that would only be its number again. */
  model?: string;
  count: number;
  def?: PieceDef;
}

/** So many of a sort. In Chinese what they are counted by depends on what they are. */
export type Counted = (n: number) => string;
const PIECE: Counted = (n) => t('{n} 块|轨道', { n });
const BUILDING: Counted = (n) => t('{n} 座|桥、转车台、机车库', { n });
const PIER: Counted = (n) => t('{n} 个|桥墩', { n });
const SIGNAL: Counted = (n) => t('{n} 架|信号机', { n });

export interface Row {
  line: Line;
  items: Item[];
  counted: Counted;
  /** What there is in a box. */
  box: string;
  /** Which of them need not be bought, because they come with something else. */
  given?: string;
}

export interface Group {
  title: string;
  /** Whose parts these are. */
  maker: string;
  rows: Row[];
}

type Label = { name: string; model: string; box: string };
/** The piers for one track and for two: those for slopes in the order of their boxes, and then those that are as high as a viaduct. */
const named = (system: System, one: readonly Label[], two: readonly Label[]): [no: string, label: Label][] => {
  const sorts = PIERS[system];
  return ([[sorts.one, one], [sorts.two, two]] as const).flatMap(([{ slopes, top }, labels]) => [...slopes, top].map(({ no }, i): [string, Label] => [no, labels[i]]));
};

/** The piers, which nobody puts down by hand: they stand under a line by themselves. */
const PIER_NAMES: Readonly<Record<string, Label>> = Object.fromEntries([
  ...named(
    't',
    [
      { name: t('坡脚垫块'), model: 'ステップ', box: t('2 个一盒') },
      { name: t('坡道桥墩'), model: 'P1–P10', box: t('一盒两套，一套从矮到高 10 个') },
      { name: t('高架桥墩'), model: 'P10', box: t('8 个一盒，高 55 mm') },
    ],
    [
      { name: t('复线坡道桥墩'), model: 'DS–D9', box: t('一盒一套，从矮到高 10 个') },
      { name: t('复线高架桥墩'), model: '複線PC橋脚', box: t('4 个一盒，高 55 mm') },
    ],
  ),
  ...named(
    'k',
    [
      { name: t('坡道桥墩'), model: 'No.1–5', box: t('一盒 5 种各 2 个，每 10 mm 一种') },
      { name: t('坡道半档桥墩'), model: 'No.0.5–4.5', box: t('一盒 5 种各 2 个，夹在整档之间') },
      { name: t('高架桥墩'), model: 'No.5', box: t('5 个一盒，高 50 mm') },
    ],
    [
      { name: t('复线坡道桥墩'), model: 'A1–A4', box: t('一盒 4 种各 2 个，另有 2 个高架桥墩') },
      { name: t('复线坡道半档桥墩'), model: 'B1–B4.5', box: t('一盒 5 种各 2 个，夹在整档之间') },
      { name: t('复线高架桥墩'), model: '複線橋脚 No.5', box: t('6 个一盒，高 50 mm') },
    ],
  ),
]);

/** The parts that lie in the box with a number, or in one of several such boxes. */
const sortsIn = (no: string): string[] => PIECES.filter(({ model, takes }) => model?.no === no && !takes).map(({ id }) => id);

const SORTS = ['', '', t('两|几种零件在一盒里'), t('三|几种零件在一盒里'), t('四|几种零件在一盒里')];

function boxOf(no: string, counted: Counted): string {
  const counts = sortsIn(no).map((part) => inBox(no, part));
  if (counts.length < 2) return t('{count}一盒', { count: counted(inBox(no, no)) });
  const sorts = SORTS[counts.length];
  if (counts.every((count) => count === counts[0])) return t('{sorts}种在一盒里，各 {count}', { sorts, count: counted(counts[0]) });
  return t('{sorts}种在一盒里，一共 {count}', { sorts, count: counted(counts.reduce((a, b) => a + b, 0)) });
}

/** The headings, in their order. */
const TITLES = {
  straight: t('直线和车挡'),
  curve: t('曲线'),
  turnout: t('道岔和交叉'),
  double: t('复线'),
  street: t('街道'),
  viaduct: t('高架'),
  bridge: t('桥'),
  pier: t('桥墩'),
  depot: t('机务'),
  signal: t('信号机|零件的一类'),
  own: OWN,
} as const;
type Title = keyof typeof TITLES;

/** Under which of them a part of the track is listed. */
function titleOf(def: PieceDef): Title {
  if (isBridge(def.frame)) return 'bridge';
  if (def.frame === 'viaduct') return 'viaduct';
  if (isStreet(def.bed)) return 'street';
  if (def.places || def.pit) return 'depot';
  switch (def.kind) {
    case 'double':
    case 'curve':
    case 'turnout':
      return def.kind;
    case 'crossing':
      return 'turnout';
    default:
      return 'straight';
  }
}

function trackItem({ part, count }: Line['wanted'][number]): Item {
  const def = getDef(part);
  const { name, model } = describePiece(def);
  return { def, count, name: def.tint ? t('{name}（{note}）', { name, note: TINTS[def.tint] }) : name, model: isBridge(def.frame) || def.places ? undefined : model };
}

const countedOf = ({ frame, places, shed }: PieceDef): Counted => (isBridge(frame) || places || shed ? BUILDING : PIECE);

const row = (line: Line, items: Item[], counted: Counted, box: string): Row => ({
  line, items, counted, box, ...(line.given && { given: t('{count}随 {boxes} 附送', { count: counted(line.given), boxes: listed(line.from) }) }),
});

const MAKERS = [SYSTEMS.t.maker, SYSTEMS.k.maker, OWN];
const isOfK = (no: string): boolean => Object.values(PIERS.k).some(({ slopes, top }) => [...slopes, top].some((box) => box.no === no));

/** The whole order under its headings, a maker at a time, those left out that have nothing under them. */
export function groupsOf({ track, own, piers, signals }: Order): Group[] {
  const rows: { maker: string; title: Title; row: Row }[] = [
    ...track.map((line) => {
      const def = getDef(line.wanted[0].part);
      const counted = countedOf(def);
      return { maker: SYSTEMS[def.system].maker, title: titleOf(def), row: row(line, line.wanted.map(trackItem), counted, boxOf(line.no, counted)) };
    }),
    ...piers.map((line) => {
      const { box, ...label } = PIER_NAMES[line.no];
      return { maker: SYSTEMS[isOfK(line.no) ? 'k' : 't'].maker, title: 'pier' as const, row: row(line, [{ ...label, count: line.wanted[0].count }], PIER, box) };
    }),
    ...signals.map((line) => {
      const { name } = SIGNALS.find(({ model }) => model === line.no)!;
      return { maker: SYSTEMS.t.maker, title: 'signal' as const, row: row(line, [{ name, count: line.wanted[0].count }], SIGNAL, boxOf(line.no, SIGNAL)) };
    }),
    ...own.map((line) => ({ maker: OWN, title: 'own' as const, row: row(line, line.wanted.map(trackItem), countedOf(getDef(line.wanted[0].part)), t('没有卖的，要自己动手做')) })),
  ];
  return MAKERS.flatMap((maker) =>
    (Object.keys(TITLES) as Title[]).map((title) => ({ title: TITLES[title], maker, rows: rows.filter((one) => one.maker === maker && one.title === title).map((one) => one.row) })),
  ).filter((group) => group.rows.length);
}

/** By what a line is told from all the others: its number, or the part if that has none. */
export const keyOf = ({ no, wanted }: Line): string => no || wanted[0].part;

/** Those who make what is on the list. */
export const makersOf = (groups: readonly Group[]): string[] => MAKERS.filter((maker) => maker !== OWN && groups.some((group) => group.maker === maker));

/** The heading of a group, which says whose parts these are where there are those of more than one. */
export const headingOf = ({ title, maker }: Group, makers: readonly string[]): string => (makers.length > 1 && maker !== OWN ? `${maker} ${title}` : title);

/** How many of its parts a line is about. */
const countOf = ({ items }: Row): number => items.reduce((sum, { count }) => sum + count, 0);

/** What is wanted out of one box, in one line. Where that is more than one sort it says how many of each. */
const inWords = ({ items }: Row): string =>
  listed(items.map(({ name, model, count }) => `${model ? t('{name}（{note}）', { name, note: model }) : `${name} `}${items.length > 1 ? `×${count}` : ''}`.trim()));

/** Where the numbers come from, and what they leave out. */
export const SOURCE = t('每盒几件照厂家网站 2026 年 12 月的资料，停产、改版的以店里为准。');
export const LEFT_OUT = t('电源、接线、扳道岔的开关，还有房子和树，都没算在里面。');

/** How many boxes of it have to be bought. */
export const boughtIn = ({ no, boxes }: Line): string => (boxes ? t('{n} 盒', { n: boxes }) : no ? t('不用买') : t('自己做'));

/** The list as a few lines of text, to be sent to somebody. */
export function asText(groups: readonly Group[], title: string, boxes: number): string {
  const makers = makersOf(groups);
  const lineOf = (r: Row): string => {
    const [part, bought, count] = [`${r.line.no} ${inWords(r)}`.trim(), boughtIn(r.line), r.counted(countOf(r))];
    return r.given ? t('{part}：{bought}（用 {count}，{given}）', { part, bought, count, given: r.given }) : t('{part}：{bought}（用 {count}）', { part, bought, count });
  };
  const lines = groups.flatMap((group) => ['', t('【{heading}】', { heading: headingOf(group, makers) }), ...group.rows.map(lineOf)]);
  return [t('{title}：照着搭要买的 {makers} 零件，共 {n} 盒', { title, makers: listed(makers), n: boxes }), ...lines, '', SOURCE, LEFT_OUT].join('\n');
}

/** The list as a table that other programs open. */
export function asTable(groups: readonly Group[]): string {
  const cell = (text: string | number): string => (/[",\n]/.test(`${text}`) ? `"${`${text}`.replaceAll('"', '""')}"` : `${text}`);
  const rows = groups.flatMap(({ title, maker, rows: those }) => those.map((r) => [maker, title, r.line.no, inWords(r), countOf(r), r.line.given, r.box, r.line.boxes]));
  return [[t('厂家'), t('类别'), t('品番'), t('零件'), t('用到'), t('其中附送'), t('每盒'), t('要买几盒')], ...rows].map((line) => line.map(cell).join(',')).join('\r\n');
}
