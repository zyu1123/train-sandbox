import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { Assembly, box, rod } from './build';
import type { Part } from './fewer';
import { paint } from './ink';
import { arrange, levelFor, levelsOf } from './levels';
import { withStandIns } from './makeup';

/** Something that has so many triangles left when a speck is as large as this. */
const shrinking = (counts: readonly [from: number, triangles: number][]): Part => ({
  at: (speck) => new Array<number>(3 * counts.reduce((count, [from, triangles]) => (from <= speck ? triangles : count), 0)).fill(0),
});

describe('the levels of a model', () => {
  it('are only those that save something', () => {
    const { levels, shade, faces } = arrange([
      { part: shrinking([[0, 1000], [0.5, 990], [1, 400], [1.4, 380], [4, 10]]), casts: true },
      { part: shrinking([[0, 100]]), casts: false },
    ]);
    expect(levels.map(({ speck, count }) => [speck, count / 3])).toEqual([[0, 1100], [1, 500], [4, 110]]);
    // they lie one after the other in the same list, and what throws the shadow comes last
    expect(levels.map(({ start }) => start / 3)).toEqual([0, 1100, 1600]);
    expect(shade).toEqual({ start: 3 * 1710, count: 3 * 400 });
    expect(faces).toHaveLength(3 * 2110);
  });

  it('are taken by how much a pixel takes in, and not changed for every little step', () => {
    const list = [0, 0.5, 1, 2].map((speck) => ({ speck, geometry: new THREE.BufferGeometry(), triangles: 1 }));
    expect([0.1, 0.5, 0.9, 1, 1.9, 2, 50].map((speck) => levelFor(list, speck))).toEqual([0, 1, 1, 2, 2, 3, 3]);
    // coming nearer, a level is kept a little longer than it is taken going away
    expect(levelFor(list, 0.95, 2)).toBe(2);
    expect(levelFor(list, 0.95, 1)).toBe(1);
    expect(levelFor(list, 0.9, 2)).toBe(1);
    expect(levelFor(list, 0.1, 3)).toBe(0);
  });

  it('share their corners, and go with the model', () => {
    const { geometry } = new Assembly().add(paint('#804020'), rod(4, 60, 'x', 0, 10, 0, 32), ...Array.from({ length: 30 }, (_, i) => box(0.8, 0.8, 0.8, 2 * i, 15, 0))).model();
    const { list, shade } = levelsOf(geometry);
    expect(list[0].geometry).toBe(geometry);
    expect(list.length).toBeGreaterThan(2);
    expect(list.map(({ triangles }) => triangles)).toEqual(list.map(({ triangles }) => triangles).sort((a, b) => b - a));
    let gone = 0;
    for (const { geometry: one, triangles } of [...list.slice(1), shade]) {
      expect(one.attributes.position).toBe(geometry.attributes.position);
      expect(one.index).toBe(geometry.index);
      expect(one.drawRange.count).toBe(3 * triangles);
      expect(levelsOf(one).list).toBe(list);
      one.addEventListener('dispose', () => gone++);
    }
    geometry.dispose();
    expect(gone).toBe(list.length);
  });

  it('can have other solids stand in for one, whose corners are there anyway', () => {
    const [ball, block] = [new THREE.SphereGeometry(5, 32, 24), box(8, 8, 8)];
    const { geometry } = new Assembly().add(paint('#406020'), withStandIns(ball, [{ from: 2, solid: block }])).model();
    const { list } = levelsOf(geometry);
    expect(geometry.attributes.position.count).toBeGreaterThan(0.8 * ball.attributes.position.count + block.attributes.position.count);
    expect(list[levelFor(list, 1.9)].triangles).toBeGreaterThan(12);
    expect(list[levelFor(list, 2)].triangles).toBe(12);
  });

  it('can be made in another way altogether for those further off, and keep what is dear to people', () => {
    const coat = paint('#406020');
    const bunch = (kit: Assembly) => kit.afar(
      2,
      () => kit.add(coat, ...Array.from({ length: 40 }, (_, i) => box(3, 3, 3, 4 * i, 0, 0))),
      () => kit.add(coat, box(160, 3, 3, 80, 0, 0)),
    );
    const { list } = levelsOf(bunch(new Assembly()).model().geometry);
    // near by only the one way is there, further off only the other
    expect(list[0].triangles).toBe(40 * 12);
    expect(list[levelFor(list, 1.9)].triangles).toBe(40 * 12);
    expect(list[levelFor(list, 2)].triangles).toBe(12);
    // on a model that is twice as large the same comes later
    const { list: large } = levelsOf(new Assembly().include(bunch(new Assembly()), new THREE.Matrix4().makeScale(2, 2, 2)).model().geometry);
    expect(large[levelFor(large, 2.8)].triangles).toBe(40 * 12);
    expect(large[levelFor(large, 4)].triangles).toBe(12);

    const little = (dear: number) => {
      const kit = new Assembly().add(coat, box(50, 50, 50));
      kit.dear(dear, () => kit.add(coat, ...Array.from({ length: 40 }, (_, i) => box(1, 1, 1, 2 * i, 40, 0))));
      return levelsOf(kit.model().geometry).list;
    };
    const left = (dear: number, speck: number): number => little(dear)[levelFor(little(dear), speck)].triangles;
    expect([left(1, 1), left(1, 2), left(1, 4)]).toEqual([41 * 12, 12, 12]);
    expect([left(3, 1), left(3, 2), left(3, 4)]).toEqual([41 * 12, 41 * 12, 12]);
  });
});
