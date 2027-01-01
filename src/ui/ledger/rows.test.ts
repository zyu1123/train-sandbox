import { describe, expect, it } from 'vitest';
import type { PlacedPiece } from '../../core/layout';
import { pose } from '../../core/math';
import { PIECES } from '../../core/pieces';
import { SAMPLES, sampleById } from '../../core/samples';
import { SIGNAL_BOXES } from '../../data/boxes';
import { boxesOf, orderFor } from '../../data/boxes/order';
import { SIGNALS } from '../labels';
import { type Row, asTable, asText, groupsOf, headingOf, makersOf } from './rows';

const listOf = (id: string) => groupsOf(orderFor(sampleById(id)!.build().layout));
const inGroups = (groups: ReturnType<typeof groupsOf>) => groups.map(({ title, rows }) => [title, rows.map(({ line }) => line.no)]);
/** What a line of the list says, without the thing it says it about. */
const wordsOf = ({ items, counted, box, given }: Row) => [...items.map(({ name, model, count }) => `${name}|${model ?? ''}|${counted(count)}`), box, ...(given ? [given] : [])];

describe('the list of parts', () => {
  it('goes under headings, and leaves out those with nothing under them', () => {
    expect(inGroups(listOf('town'))).toEqual([
      ['直线和车挡', ['1802']],
      ['曲线', ['1853', '1851']],
      ['道岔和交叉', ['1272', '1271']],
      ['信号机', ['5564', '5562']],
    ]);
    expect(groupsOf({ track: [], own: [], piers: [], signals: [] })).toEqual([]);
  });

  it('says what each part is called, what else is in its box, and what comes with it', () => {
    const curves = listOf('tram').find(({ title }) => title === '曲线')!.rows[0];
    expect(wordsOf(curves)).toEqual(['曲线 R140 60°|C140-60|3 块', '曲线 R140 30°|C140-30|5 块', '两种在一盒里，各 2 块', '4 块随 1232、1231 附送']);
    const piers = listOf('pass').find(({ title }) => title === '桥墩')!.rows;
    expect(piers.map(wordsOf)).toEqual([
      ['坡脚垫块|ステップ|1 个', '2 个一盒'],
      ['坡道桥墩|P1–P10|10 个', '一盒两套，一套从矮到高 10 个'],
      ['高架桥墩|P10|10 个', '8 个一盒，高 55 mm', '6 个随 3031、3266、3234 附送'],
    ]);
  });

  it('has words for every part there is', () => {
    const pieces = PIECES.map(({ id: def, level }, i): PlacedPiece => ({ id: `p${i}`, def, pose: pose(0, 400 * i, 0, level) }));
    const groups = groupsOf(orderFor({ pieces, scenery: [] }));
    const makers = makersOf(groups);
    expect(groups.map((group) => headingOf(group, makers))).toEqual([
      ...['直线和车挡', '曲线', '道岔和交叉', '复线', '街道', '高架', '桥', '桥墩', '机务'].map((title) => `TOMIX ${title}`),
      ...['直线和车挡', '曲线', '道岔和交叉', '复线', '高架', '桥', '桥墩', '机务'].map((title) => `KATO ${title}`),
      '自制',
    ]);
    const rows = groups.flatMap((group) => group.rows);
    for (const words of rows.map(wordsOf)) for (const text of words) expect(text).not.toMatch(/undefined|NaN|^\||\|0/);
    // no two lines of one maker are called the same, or nobody could tell them apart
    for (const maker of makers) {
      const own = groups.filter((group) => group.maker === maker).flatMap((group) => group.rows);
      const names = own.flatMap(({ items, line }) => items.map(({ name, model }) => `${name} ${model ?? line.no}`));
      expect(names.filter((name, i) => names.indexOf(name) !== i)).toEqual([]);
    }
  });

  it('keeps what nobody sells apart, and says that it has to be made', () => {
    const pieces = ['S280', 'OS55', 'OC300-10', 'OC300-10'].map((def, i): PlacedPiece => ({ id: `p${i}`, def, pose: pose(0, 400 * i) }));
    const order = orderFor({ pieces, scenery: [] });
    const groups = groupsOf(order);
    expect(groups.map(({ title, maker, rows }) => [title, maker, rows.map(wordsOf)])).toEqual([
      ['直线和车挡', 'TOMIX', [['直线 280|S280|1 块', '4 块一盒']]],
      ['自制', '自制', [['自制曲线 R300 10°||2 块', '没有卖的，要自己动手做'], ['自制直线 55||1 块', '没有卖的，要自己动手做']]],
    ]);
    const lines = asText(groups, '小桌', boxesOf(order)).split('\n');
    expect(lines[0]).toBe('小桌：照着搭要买的 TOMIX 零件，共 1 盒');
    expect(lines).toContain('自制曲线 R300 10°：自己做（用 2 块）');
  });

  it('has the signals by the numbers that they have in the box of parts', () => {
    expect(SIGNALS.map(({ kind, model }) => [kind, model])).toEqual(Object.entries(SIGNAL_BOXES));
  });
});

describe('the list as text and as a table', () => {
  it('is one line for each number, for whoever goes to the shop with it', () => {
    const order = orderFor(sampleById('tram')!.build().layout);
    const lines = asText(groupsOf(order), '江之电小桌', boxesOf(order)).split('\n');
    expect(lines[0]).toBe('江之电小桌：照着搭要买的 TOMIX 零件，共 15 盒');
    expect(lines).toContain('【曲线】');
    expect(lines).toContain('1802 直线 280（S280）：1 盒（用 2 块）');
    expect(lines).toContain('1112 曲线 R140 60°（C140-60）×3、曲线 R140 30°（C140-30）×5：2 盒（用 8 块，4 块随 1232、1231 附送）');
  });

  it('has the same columns in every line of the table', () => {
    for (const { id } of SAMPLES) {
      const groups = listOf(id);
      const [head, ...lines] = asTable(groups).split('\r\n').map((line) => line.split(','));
      expect(head).toEqual(['厂家', '类别', '品番', '零件', '用到', '其中附送', '每盒', '要买几盒']);
      expect(lines).toHaveLength(groups.flatMap(({ rows }) => rows).length);
      for (const line of lines) expect(line).toHaveLength(head.length);
    }
  });

  it('is in quotes where it would be taken for the end of a cell', () => {
    const [group] = listOf('town');
    const [row] = group.rows;
    const odd = { ...group, rows: [{ ...row, box: '4 块, 或者 "8 块"' }] };
    expect(asTable([odd]).split('\r\n')[1]).toBe('TOMIX,直线和车挡,1802,直线 280（S280）,9,0,"4 块, 或者 ""8 块""",3');
  });
});
