import { describe, expect, it } from 'vitest';
import type { Finding } from '../../core/check';
import { pose } from '../../core/math';
import { say } from './wording';

const at = { key: 'k', pieces: ['a'], spot: pose() };
const nameOf = (id: number) => `${id} 号车`;
const words = (finding: Finding) => {
  const { title, text, cure } = say(finding, nameOf);
  return `${title}：${text}${cure ? `[${cure.does}]` : ''}`;
};
const [S280, C280, END] = ['S280', 'C280-45', 'E70'].map((def) => ({ def, pose: pose() }));
const near = { ahead: 0, aside: 0, askew: 0, step: 0 };

describe('what is said about a finding', () => {
  it('names the parts that close a gap', () => {
    const one = say({ ...at, kind: 'gap', misfit: { ...near, ahead: 280 }, mend: [S280] }, nameOf);
    expect(one).toEqual({ title: '缺一截轨道', text: '两头隔着 280 mm，补“直线 280”正好接上。', cure: { does: '补上', done: '补上了“直线 280”，可以撤销', wanted: [S280] } });
    expect(words({ ...at, kind: 'gap', misfit: { ...near, ahead: 500 }, mend: [S280, S280, C280] })).toContain('补2 块“直线 280”加“曲线 R280 45°”正好接上');
    expect(words({ ...at, kind: 'gap', misfit: { ...near, ahead: 280, step: 10 }, mend: [{ ...S280, def: 'S280^10' }] })).toContain('两头隔着 280 mm，高低差 10 mm，补“直线 280”');
  });

  it('says that the track gives way a little, if that is what closes it', () => {
    const track = [{ id: 'a', ...S280 }];
    const only = say({ ...at, kind: 'gap', misfit: { ...near, ahead: 4.6 }, mend: [], track }, nameOf);
    expect(only).toMatchObject({ title: '差一点没接上', text: expect.stringMatching(/^两头隔着 5 mm。.*匀进去就能合上。$/), cure: { does: '合拢', wanted: [], track } });
    const part = say({ ...at, kind: 'gap', misfit: { ...near, ahead: 277 }, mend: [S280], track }, nameOf);
    expect(part).toMatchObject({ title: '缺一截轨道', text: '两头隔着 277 mm，补“直线 280”，差的一点匀进各个接头，就能接上。', cure: { does: '补上', wanted: [S280], track } });
    // and not if a piece that is cut to measure does it
    const cut = [{ ...S280, def: 'OS284.6' }];
    const other = say({ ...at, kind: 'gap', misfit: { ...near, ahead: 4.6 }, mend: cut, track, instead: 'S280' }, nameOf);
    expect(other).toMatchObject({ title: '差一点没接上', text: '两头隔着 5 mm，中间也塞不进别的。把旁边的“直线 280”换成“自制直线 284.6”，就正好接上。', cure: { does: '换上', wanted: cut, track } });
  });

  it('tells by how much two ends miss each other, and only what is worth telling', () => {
    const missing = (misfit: Partial<typeof near>) => /两头(.*)，没有哪块/.exec(words({ ...at, kind: 'gap', misfit: { ...near, ...misfit }, mend: null }))![1];
    expect(missing({ ahead: 6.2, aside: 3.9, askew: 3 })).toBe('隔着 6 mm，错开 4 mm，歪了 3°');
    expect(missing({ ahead: -4.4, aside: 0.3 })).toBe('叠了 4 mm');
    expect(missing({ step: 2.5 })).toBe('高低差 2.5 mm');
    expect(missing({ ahead: 0.5, askew: 0.4 })).toBe('差一丝');
  });

  it('offers buffers for a dead end only where there is room for them', () => {
    expect(words({ ...at, kind: 'dead', lines: 1, mend: [END] })).toMatch(/^断头：.*用车挡收个尾。\[接上车挡\]$/);
    expect(words({ ...at, kind: 'dead', lines: 1, mend: null })).toMatch(/^断头：.*也放不下车挡。$/);
    expect(words({ ...at, kind: 'dead', lines: 2, mend: [END, END] })).toMatch(/^复线在这里断了头/);
  });

  it('names the trains and the curves', () => {
    const curves = { ...at, kind: 'tight' as const, trains: [1, 3], least: 243, radii: [140, 177] };
    expect(words({ ...curves, slowly: false })).toBe('弯太急：1 号车、3 号车再慢也要半径 243 mm 以上的弯，这条线上有 140、177 mm 的：开到弯前就得停。');
    expect(words({ ...curves, slowly: true })).toMatch(/^急弯，要慢行：.*140、177 mm 的弯，1 号车、3 号车开到那里会自己减速.*243 mm 以上的弯。$/);
    expect(words({ ...at, kind: 'jam', signals: ['a', 'b'], trains: [1, 2] })).toContain('分成 2 个区间，却有 2 列车');
  });

  it('says something about all the others as well', () => {
    expect(words({ ...at, kind: 'loose' })).toContain('有一块没接上');
    expect(words({ ...at, kind: 'dark', signal: 'a' })).toContain('信号机没有轨道可管');
    expect(words({ ...at, kind: 'turn', length: 2983 })).toContain('3.0 米');
    expect(words({ ...at, kind: 'feeds', lines: 3 })).toContain('3 条线互不相通');
  });
});
