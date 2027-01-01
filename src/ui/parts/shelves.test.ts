import { describe, expect, it } from 'vitest';
import { ADAPTER, PIECES, type System, getDef } from '../../core/pieces';
import { describePiece } from '../labels';
import { LYING, type Lying, OWN_SHELF, SHELVES, type Shelf, bedOn, coloursOf, contents, slopes } from './shelves';

const SYSTEMS: readonly System[] = ['t', 'k'];
const beds = Object.keys(LYING) as Lying[];
/** Every part on a shelf, whatever its track is to lie on. */
const onShelf = (shelf: Shelf) => [...new Set((shelf.beds ?? beds).flatMap((on) => contents(shelf, on).flatMap(({ parts }) => parts)))];

describe('the box of track', () => {
  it.each(SYSTEMS)('has every part of %s on one shelf, and only the usual ones on another as well', (system) => {
    const [usual, ...others] = SHELVES[system];
    const all = others.flatMap(onShelf);
    expect(new Set(all).size).toBe(all.length);
    // the adapter belongs to one system, and lies in the box of either
    expect(all).toContain(ADAPTER);
    // what differs from another only in its colour is chosen by that
    const own = PIECES.filter((def) => def.system === system || def === ADAPTER);
    expect(all.flatMap(coloursOf).map(({ id }) => id).sort()).toEqual(own.map(({ id }) => id).sort());
    for (const def of onShelf(usual)) expect(all, def.id).toContain(def);
  });

  it('never opens on an empty shelf, whatever was looked at before', () => {
    // on that for track made to measure lies whatever one asks for
    for (const shelf of SYSTEMS.flatMap((system) => SHELVES[system]).filter(({ id }) => id !== OWN_SHELF)) {
      for (const on of beds) {
        const groups = contents(shelf, on);
        expect(groups.length, `${shelf.name} ${on}`).toBeGreaterThan(0);
        expect(bedOn(shelf, on) === null, shelf.name).toBe(!shelf.beds);
        if (shelf.beds?.includes(on)) expect(bedOn(shelf, on)).toBe(on);
      }
    }
  });

  it.each(SYSTEMS)('offers a slope just where something of %s can be laid on one', (system) => {
    const can = SHELVES[system].filter((shelf) => slopes(contents(shelf, 'wood'))).map(({ id }) => id);
    expect(can).toEqual(['usual', 'straight', 'curve', 'double']);
  });

  it('calls no two parts on a shelf the same', () => {
    for (const shelf of SYSTEMS.flatMap((system) => SHELVES[system])) {
      for (const on of shelf.beds ?? (['wood'] as const)) {
        const names = contents(shelf, on).flatMap(({ parts }) => parts.map((def) => describePiece(def).name));
        expect(new Set(names).size, `${shelf.name}: ${names.join(', ')}`).toBe(names.length);
        for (const name of names) expect(name).not.toMatch(/undefined|NaN/);
      }
    }
  });

  it('gives the number of the real part, and a size where there is none', () => {
    expect(describePiece(getDef('C280-45'))).toMatchObject({ name: '曲线 R280 45°', detail: '1851', model: 'C280-45' });
    expect(describePiece(getDef('TB280-blue'))).toMatchObject({ name: '桁架桥 280', model: '3030' });
    expect(describePiece(getDef('TN280'))).toEqual({ name: '隧道 280', detail: '长 280 mm' });
    expect(describePiece(getDef('S280^-10')).name).toBe('直线 280（下坡 10 mm，36‰）');
    expect(describePiece(getDef('S140^11.2')).name).toBe('直线 140（上坡 11.2 mm，80‰）');
  });

  it('says whose size a part has, or that nobody sells it', () => {
    expect(describePiece(getDef('KR315-45'))).toMatchObject({ name: '曲线 R315 45°', detail: '20-120', model: 'R315-45', modelNote: '尺寸对应 KATO ユニトラック 的 R315-45，品番 20-120' });
    expect(describePiece(getDef('S280')).modelNote).toContain('TOMIX Fine Track');
    expect(describePiece(getDef('KWR480-22.5PC')).name).toBe('复线曲线 R480/447 22.5°');
    expect(describePiece(getDef('KS62J')).name).toBe('转接轨 62');
    expect(describePiece(getDef('V70~78.4')).name).toBe('伸缩直线 78.4');
    expect(describePiece(getDef('KOC300-10'))).toEqual({ name: '自制曲线 R300 10°', detail: '自制 · 长 52 mm' });
  });
});
