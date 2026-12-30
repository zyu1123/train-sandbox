import { PIECES, type PieceDef, type System, getDef, isStreet } from '../../core/pieces';
import { PIERS, inBox } from '../../data/boxes';
import type { Line, Order } from '../../data/boxes/order';
import { OWN, SIGNALS, SYSTEMS, TINTS, describePiece, isBridge } from '../labels';

/** The list of parts in words, for the drawer and for whoever takes it to the shop. */

/** One sort of part that is wanted out of a box. */
export interface Item {
  name: string;
  /** What the maker calls it. Nothing if that would only be its number again. */
  model?: string;
  count: number;
  def?: PieceDef;
}

export interface Row {
  line: Line;
  items: Item[];
  /** What they are counted by. */
  unit: string;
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
      { name: '坡脚垫块', model: 'ステップ', box: '2 个一盒' },
      { name: '坡道桥墩', model: 'P1–P10', box: '一盒两套，一套从矮到高 10 个' },
      { name: '高架桥墩', model: 'P10', box: '8 个一盒，高 55 mm' },
    ],
    [
      { name: '复线坡道桥墩', model: 'DS–D9', box: '一盒一套，从矮到高 10 个' },
      { name: '复线高架桥墩', model: '複線PC橋脚', box: '4 个一盒，高 55 mm' },
    ],
  ),
  ...named(
    'k',
    [
      { name: '坡道桥墩', model: 'No.1–5', box: '一盒 5 种各 2 个，每 10 mm 一种' },
      { name: '坡道半档桥墩', model: 'No.0.5–4.5', box: '一盒 5 种各 2 个，夹在整档之间' },
      { name: '高架桥墩', model: 'No.5', box: '5 个一盒，高 50 mm' },
    ],
    [
      { name: '复线坡道桥墩', model: 'A1–A4', box: '一盒 4 种各 2 个，另有 2 个高架桥墩' },
      { name: '复线坡道半档桥墩', model: 'B1–B4.5', box: '一盒 5 种各 2 个，夹在整档之间' },
      { name: '复线高架桥墩', model: '複線橋脚 No.5', box: '6 个一盒，高 50 mm' },
    ],
  ),
]);

/** The parts that lie in the box with a number, or in one of several such boxes. */
const sortsIn = (no: string): string[] => PIECES.filter(({ model, takes }) => model?.no === no && !takes).map(({ id }) => id);

const DIGITS = ['', '一', '两', '三', '四'];

function boxOf(no: string, unit: string): string {
  const counts = sortsIn(no).map((part) => inBox(no, part));
  if (counts.length < 2) return `${inBox(no, no)} ${unit}一盒`;
  const alike = counts.every((count) => count === counts[0]);
  return `${DIGITS[counts.length]}种在一盒里，${alike ? `各 ${counts[0]} ${unit}` : `一共 ${counts.reduce((a, b) => a + b, 0)} ${unit}`}`;
}

/** Under which heading a part of the track is listed. */
function titleOf(def: PieceDef): string {
  if (isBridge(def.frame)) return '桥';
  if (def.frame === 'viaduct') return '高架';
  if (isStreet(def.bed)) return '街道';
  if (def.places || def.pit) return '机务';
  switch (def.kind) {
    case 'double':
      return '复线';
    case 'curve':
      return '曲线';
    case 'turnout':
    case 'crossing':
      return '道岔和交叉';
    default:
      return '直线和车挡';
  }
}
const TITLES = ['直线和车挡', '曲线', '道岔和交叉', '复线', '街道', '高架', '桥', '桥墩', '机务', '信号机', OWN];

function trackItem({ part, count }: Line['wanted'][number]): Item {
  const def = getDef(part);
  const { name, model } = describePiece(def);
  return { def, count, name: def.tint ? `${name}（${TINTS[def.tint]}）` : name, model: isBridge(def.frame) || def.places ? undefined : model };
}

/** What they are counted by. */
const unitOf = ({ frame, places, shed }: PieceDef): string => (isBridge(frame) || places || shed ? '座' : '块');

const row = (line: Line, items: Item[], unit: string, box: string): Row => ({
  line, items, unit, box, ...(line.given && { given: `${line.given} ${unit}随 ${line.from.join('、')} 附送` }),
});

const MAKERS = [SYSTEMS.t.maker, SYSTEMS.k.maker, OWN];
const isOfK = (no: string): boolean => Object.values(PIERS.k).some(({ slopes, top }) => [...slopes, top].some((box) => box.no === no));

/** The whole order under its headings, a maker at a time, those left out that have nothing under them. */
export function groupsOf({ track, own, piers, signals }: Order): Group[] {
  const rows = [
    ...track.map((line) => {
      const def = getDef(line.wanted[0].part);
      const unit = unitOf(def);
      return { maker: SYSTEMS[def.system].maker, title: titleOf(def), row: row(line, line.wanted.map(trackItem), unit, boxOf(line.no, unit)) };
    }),
    ...piers.map((line) => {
      const { box, ...label } = PIER_NAMES[line.no];
      return { maker: SYSTEMS[isOfK(line.no) ? 'k' : 't'].maker, title: '桥墩', row: row(line, [{ ...label, count: line.wanted[0].count }], '个', box) };
    }),
    ...signals.map((line) => {
      const { name } = SIGNALS.find(({ model }) => model === line.no)!;
      return { maker: SYSTEMS.t.maker, title: '信号机', row: row(line, [{ name, count: line.wanted[0].count }], '架', boxOf(line.no, '架')) };
    }),
    ...own.map((line) => ({ maker: OWN, title: OWN, row: row(line, line.wanted.map(trackItem), unitOf(getDef(line.wanted[0].part)), '没有卖的，要自己动手做') })),
  ];
  return MAKERS.flatMap((maker) =>
    TITLES.map((title) => ({ title, maker, rows: rows.filter((one) => one.maker === maker && one.title === title).map((one) => one.row) })),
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
  items.map(({ name, model, count }) => `${name}${model ? `（${model}）` : ' '}${items.length > 1 ? `×${count}` : ''}`.trim()).join('、');

/** Where the numbers come from, and what they leave out. */
export const SOURCE = '每盒几件照厂家网站 2026 年 12 月的资料，停产、改版的以店里为准。';
export const LEFT_OUT = '电源、接线、扳道岔的开关，还有房子和树，都没算在里面。';

/** The list as a few lines of text, to be sent to somebody. */
export function asText(groups: readonly Group[], title: string, boxes: number): string {
  const makers = makersOf(groups);
  const boughtIn = ({ line: { no, boxes: count } }: Row): string => (no ? `：${count ? `${count} 盒` : '不用买'}` : '：自己做');
  const lines = groups.flatMap((group) => [
    '', `【${headingOf(group, makers)}】`,
    ...group.rows.map((r) => `${r.line.no} ${inWords(r)}${boughtIn(r)}（用 ${countOf(r)} ${r.unit}${r.given ? `，${r.given}` : ''}）`.trim()),
  ]);
  return [`${title}：照着搭要买的 ${makers.join('、')} 零件，共 ${boxes} 盒`, ...lines, '', SOURCE, LEFT_OUT].join('\n');
}

/** The list as a table that other programs open. */
export function asTable(groups: readonly Group[]): string {
  const cell = (text: string | number): string => (/[",\n]/.test(`${text}`) ? `"${`${text}`.replaceAll('"', '""')}"` : `${text}`);
  const rows = groups.flatMap(({ title, maker, rows: those }) => those.map((r) => [maker, title, r.line.no, inWords(r), countOf(r), r.line.given, r.box, r.line.boxes]));
  return [['厂家', '类别', '品番', '零件', '用到', '其中附送', '每盒', '要买几盒'], ...rows].map((line) => line.map(cell).join(',')).join('\r\n');
}
