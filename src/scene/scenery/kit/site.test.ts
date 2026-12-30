import * as THREE from 'three';
import { describe, expect, it, vi } from 'vitest';
import { paint } from '../../drawing/ink';
import { type Level, levelFor, levelsOf } from '../../drawing/levels';
import { Site, type Spot } from './site';

// there is a sheet to draw signs on as soon as a building is there, but nothing is drawn here
vi.hoisted(() => {
  const pen: unknown = new Proxy(() => undefined, { get: () => () => pen, set: () => true });
  Object.assign(globalThis, { document: { createElement: () => ({ getContext: () => pen }) } });
});

const COAT = paint('#a04030');

const levels = (site: Site): readonly Level[] => levelsOf(site.model().geometry).list;
const triangles = (list: readonly Level[], speck: number): number => list[levelFor(list, speck)].triangles;

/** Do all faces of a level look the way that their corners say? */
function isRight({ geometry }: Level): boolean {
  const { index, drawRange: { start, count }, attributes: { position, normal } } = geometry;
  const corner = (i: number): THREE.Vector3 => new THREE.Vector3().fromBufferAttribute(position, index!.getX(i));
  const last = Math.min(start + count, index!.count);
  for (let i = start; i < last; i += 3) {
    const out = new THREE.Triangle(corner(i), corner(i + 1), corner(i + 2)).getNormal(new THREE.Vector3());
    if (out.dot(new THREE.Vector3().fromBufferAttribute(normal, index!.getX(i))) < 0.5) return false;
  }
  return last > start;
}

describe('a building put together out of patches', () => {
  it('has fewer faces from further off, and all of them look outwards', () => {
    const site = new Site().block(COAT, -20, 20, 0, 30, -10, 10).rod(COAT, [0, 30, 0], [0, 50, 0], 2, { sides: 16 }).ball(COAT, 0, 52, 0, 4, 4, 4, { round: 16, rows: 10 });
    for (let u = -18; u < 18; u += 2) site.rect(COAT, u, u + 1, 5, 6, 10.2);
    const list = levels(site);
    expect(list.length).toBeGreaterThan(2);
    expect(list[list.length - 1].triangles).toBeLessThan(list[0].triangles / 4);
    for (const level of list) expect(isRight(level)).toBe(true);
  });

  it('takes a roof of many small tiles for one', () => {
    // a dome of patches that are no larger than a speck, each of them flat
    const at = (column: number, row: number): Spot => {
      const [a, b] = [(column / 48) * Math.PI * 2, (row / 24) * (Math.PI / 2)];
      return [30 * Math.cos(b) * Math.cos(a), 30 * Math.sin(b), -30 * Math.cos(b) * Math.sin(a)];
    };
    const list = levels(new Site().skin(COAT, 24, 48, at));
    expect(list[0].triangles).toBe(48 * (24 * 2 - 1));
    const few = list[levelFor(list, 5)];
    expect(few.triangles).toBeGreaterThan(16);
    expect(few.triangles).toBeLessThan(list[0].triangles / 6);
    for (const level of list) expect(isRight(level)).toBe(true);
    // the same out of patches by themselves is gone by then
    const single = new Site().block(COAT, -9, 9, 0, 9, -9, 9);
    for (let row = 0; row < 23; row++) for (let column = 0; column < 48; column++) single.facet(COAT, [at(column, row), at(column + 1, row), at(column + 1, row + 1), at(column, row + 1)]);
    expect(triangles(levels(single), 5)).toBe(12);
  });

  it('knows which way a star looks, whichever of its corners comes first', () => {
    const star = Array.from({ length: 16 }, (_, i): [number, number] => {
      const [a, r] = [(i / 16) * Math.PI * 2, i % 2 ? 9 : 4];
      return [r * Math.cos(a), r * Math.sin(a)];
    });
    for (const first of [0, 1]) {
      const { geometry } = new Site().shape(COAT, [...star.slice(first), ...star.slice(0, first)]).model();
      expect(geometry.attributes.normal.getZ(0)).toBeCloseTo(1, 6);
    }
  });

  it('shows what many little things add up to, and what is dear to people', () => {
    const rows = (site: Site) => site.afar(
      2,
      () => { for (let u = 0; u < 40; u++) site.block(COAT, 2 * u, 2 * u + 1.5, 0, 1.5, 0, 1.5); },
      () => site.block(COAT, 0, 80, 0, 3, 0, 3),
    );
    const list = levels(rows(new Site()));
    expect([0, 1.4, 2].map((speck) => triangles(list, speck))).toEqual([40 * 12, 40 * 12, 12]);

    const wire = (site: Site) => site.block(COAT, 0, 60, 0, 60, 0, 60).dear(4, () => site.block(COAT, 20, 21, 60, 61, 20, 21));
    expect(triangles(levels(wire(new Site())), 4)).toBe(24);
    expect(triangles(levels(new Site().block(COAT, 0, 60, 0, 60, 0, 60).block(COAT, 20, 21, 60, 61, 20, 21)), 4)).toBe(12);
  });
});
