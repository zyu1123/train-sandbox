import { describe, expect, it } from 'vitest';
import { SHELVES, sceneryName } from '.';
import { SCENERY, isEverywhere, regionOf } from '../../core/scenery';
import { SIGNALS } from '../labels';

const PARTS = SHELVES.flatMap(({ parts }) => parts);

describe('the scenery in the parts box', () => {
  it('has everything there is, but what there is all over the world only once. The signals lie with the track', () => {
    const kinds = new Set([...PARTS, ...SIGNALS].map(({ kind }) => kind));
    expect([...kinds].sort()).toEqual(SCENERY.map(({ id }) => id).filter((kind) => regionOf(kind) === 'japan' || !isEverywhere(kind)).sort());
  });

  it('keeps what stands only in China together on one shelf, and nothing else there, and what stands only in Europe or America on another', () => {
    const regions: Record<string, string> = { 中式: 'china', 欧美: 'west' };
    for (const { name, parts } of SHELVES) expect([...new Set(parts.map(({ kind }) => regionOf(kind)))], name).toEqual([regions[name] ?? 'japan']);
  });

  it('has every kind on one shelf only', () => {
    for (const { kind } of PARTS) expect(SHELVES.filter(({ parts }) => parts.some((part) => part.kind === kind)).length, kind).toBe(1);
  });

  it('calls no two things on a shelf the same, and none so that its name does not fit under its picture', () => {
    for (const { name, parts } of SHELVES) {
      expect(new Set(parts.map((part) => part.name)).size, name).toBe(parts.length);
      for (const part of [...parts, { name }]) expect(part.name.length, part.name).toBeLessThan(7);
    }
  });

  it('offers no look twice', () => {
    const looks = PARTS.flatMap(({ kind, looks: some = [] }) => some.map((look) => `${kind}:${look}`));
    expect(new Set(looks).size).toBe(looks.length);
  });

  it('names what stands on the table by its look, if that has a name', () => {
    expect(sceneryName('building', 'ramen')).toBe('拉面店');
    expect(sceneryName('building-cn', 'hotpot')).toBe('火锅店');
    expect(sceneryName('house', 'villa-2')).toBe('红瓦洋房');
    expect(sceneryName('house-cn', 'villa')).toBe('小洋楼');
    expect(sceneryName('signal-home', 'stone')).toBe('进站信号机');
  });

  it('calls what is as it is in China by the same name as anywhere else', () => {
    expect(sceneryName('platform-cn', '')).toBe('站台');
    expect(sceneryName('car-cn', 'blue')).toBe('小汽车');
    expect(sceneryName('tower-cn', 'hotel')).toBe('酒店');
    expect(sceneryName('army-tank-cn', 'type59')).toBe('59式坦克');
    expect(sceneryName('tower-west', 'hotel')).toBe('酒店');
    for (const { id } of SCENERY.filter(({ id: kind }) => regionOf(kind) !== 'japan')) expect(sceneryName(id, ''), id).not.toBe(id);
  });
});
