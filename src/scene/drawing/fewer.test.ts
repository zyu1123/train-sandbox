import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { layPath } from '../../core/path';
import { sweep } from '../track/sweep';
import { dome, laidOn, loft, oval, prism, rounded, slab, tapered } from '../trains/kit/solids';
import { box, facePolygon, rod, skin, sunk } from './build';
import { ALWAYS, type Faces, Solid, between, both } from './fewer';
import { madeUp, makeupOf } from './makeup';

type Three = [x: number, y: number, z: number];

/** A bent sheet, as the nose of a train is, by two running numbers. */
const nose = (x: number, y: number): Three => [40 - 0.02 * x * x - 0.03 * y * y, y, x];

const SOLIDS: Readonly<Record<string, () => THREE.BufferGeometry>> = {
  box: () => box(4, 2, 3, 1, 1, 1),
  'a box let into something': () => sunk(box(4, 2, 3)),
  rod: () => rod(2, 10, 'x', 0, 5, 0, 24),
  cone: () => rod(2, 10, 'y', 0, 5, 0, 24, 0),
  ball: () => new THREE.SphereGeometry(3, 24, 16),
  ring: () => new THREE.TorusGeometry(4, 0.8, 12, 32),
  'a flat polygon': () => facePolygon(oval(0, 0, 4, 3), 2),
  'a hollow polygon': () => facePolygon([[0, 0], [10, 0], [10, 10], [8, 10], [8, 2], [2, 2], [2, 10], [0, 10]], 0),
  prism: () => prism(rounded(-5, 5, 0, 8, 2), -10, 10),
  'a hollow plate': () => slab([[0, 0], [0, 9], [2, 9], [2, 2], [9, 2], [9, 0]], 0, 1),
  'a plate with other outlines above and below': () => tapered(oval(0, 0, 8, 5), oval(0, 0, 9, 6), 0, 3),
  'the same, hollow': () => tapered([[0, 0], [9, 0], [9, 2], [2, 2], [2, 9], [0, 9]], [[0, 0], [10, 0], [10, 2], [2, 2], [2, 10], [0, 10]], 0, 3),
  roof: () => dome(-20, -8, 10, 20, 4, 1),
  hood: () => loft([0, 4, 8, 12].map((x) => Array.from({ length: 13 }, (_, i): Three => [x, 6 * Math.sin((i * Math.PI) / 12) + x / 4, 6 * Math.cos((i * Math.PI) / 12)]))),
  'the skin of a roof': () => skin(Array.from({ length: 17 }, (_, i): [number, number] => [8 * Math.cos((i * Math.PI) / 16), 3 * Math.sin((i * Math.PI) / 16)]), -30, 30),
  rail: () => sweep(layPath(0, 0, [[280, 45]]), [[-1, 0], [1, 0], [1, 2], [-1, 2]]),
};

/** What is known about a solid, and how much there is of any of its faces. */
function known(geometry: THREE.BufferGeometry) {
  if (!geometry.attributes.normal) geometry.computeVertexNormals();
  const { index, attributes: { position, normal } } = geometry;
  const faces: Faces = index?.array ?? Array.from({ length: position.count }, (_, i) => i);
  const solid = new Solid(faces, makeupOf(geometry), 0, { position: position.array, normal: normal.array });
  const corner = (i: number): THREE.Vector3 => new THREE.Vector3().fromBufferAttribute(position, i);
  const triangles = (list: Faces): THREE.Triangle[] =>
    Array.from({ length: list.length / 3 }, (_, i) => new THREE.Triangle(corner(list[3 * i]), corner(list[3 * i + 1]), corner(list[3 * i + 2])));
  /** Their area in all, and the sum of what stands on them: that says which way they look. */
  const measure = (list: Faces) => {
    const sum = new THREE.Vector3();
    let area = 0;
    for (const face of triangles(list)) {
      area += face.getArea();
      sum.addScaledVector(face.getNormal(new THREE.Vector3()), face.getArea());
    }
    return { area, sum };
  };
  return { solid, faces, count: position.count, corner, triangles, measure };
}

describe('solids with fewer faces', () => {
  it.each(Object.entries(SOLIDS))('are known for all that they are: %s', (_, make) => {
    const { solid, faces, measure } = known(make());
    expect(solid.at(0)).toBe(faces);
    // all of the faces are found again in what is known, and they look the same way
    const [all, found] = [measure(faces), measure(solid.at(1e-7))];
    expect(found.area).toBeCloseTo(all.area, 2);
    expect(found.sum.distanceTo(all.sum)).toBeLessThan(0.01);
  });

  it.each(Object.entries(SOLIDS))('stay where they are, give or take a part of a speck: %s', (_, make) => {
    const { solid, faces, count, corner, triangles, measure } = known(make());
    let last = faces.length;
    for (const speck of [0.5, 1, 2]) {
      const list = solid.at(speck);
      if (!list.length) break;
      expect(list.length).toBeLessThanOrEqual(last);
      last = list.length;
      for (const i of Array.from(list)) expect(i >= 0 && i < count).toBe(true);
      // no corner that was there is further than that from what is left
      const left = triangles(list);
      const near = new THREE.Vector3();
      for (const i of new Set(Array.from(faces))) {
        const at = corner(i);
        const off = Math.min(...left.map((face) => face.closestPointToPoint(at, near).distanceTo(at)));
        expect(off, `corner ${i} at ${speck}`).toBeLessThan(0.62 * speck);
      }
      const [before, after] = [measure(faces), measure(list)];
      expect(after.sum.distanceTo(before.sum)).toBeLessThan(0.2 * before.area);
    }
  });

  it('leaves out what is no larger than a speck', () => {
    const { solid } = known(box(1, 1, 1));
    expect(solid.size).toBeGreaterThan(1);
    expect(solid.size).toBeLessThan(1.4);
    expect(solid.at(1)).toHaveLength(36);
    expect(solid.at(1.5)).toHaveLength(0);
    // a wire is no larger for being longer still
    const wires = [50, 500].map((long) => known(box(long, 0.1, 0.1)).solid.size);
    expect(wires[0]).toBeLessThan(1.3);
    expect(wires[1]).toBeCloseTo(wires[0], 2);
  });

  it('leaves in what people would miss, for as long as it counts as larger', () => {
    const dear = known(madeUp(box(1, 1, 1), { ...makeupOf(box(1, 1, 1)), weight: 3 })).solid;
    expect(dear.size).toBeCloseTo(3 * known(box(1, 1, 1)).solid.size, 9);
    expect(dear.at(3)).toHaveLength(36);
    expect(dear.at(4)).toHaveLength(0);
  });

  it('leaves out narrow faces, but not where they are so long that they can be seen all the same', () => {
    const kerb = (wide: number, deep: number): number => known(box(wide, 0.4, deep)).solid.at(2).length / 3;
    expect(kerb(12, 8)).toBe(4);
    expect(kerb(120, 110)).toBe(12);
  });

  it('draws what is round with fewer sides, and never as a line', () => {
    const { solid } = known(rod(2, 40, 'x', 0, 0, 0, 24));
    const sides = [0.5, 1, 2, 4].map((speck) => solid.at(speck).length / 3);
    expect(sides).toEqual([...sides].sort((a, b) => b - a));
    expect(sides[3]).toBeGreaterThanOrEqual(8);
    expect(sides[3]).toBeLessThan(24);
  });

  it('keeps a post about as thick as it is, however few sides it has', () => {
    const { solid, corner } = known(rod(1, 40, 'y', 0, 0, 0, 16));
    const round = [...new Set(Array.from(solid.at(4)))].map(corner).filter(({ y }) => y > 0);
    expect(new Set(round.map(({ x, z }) => `${x.toFixed(3)} ${z.toFixed(3)}`)).size).toBeLessThan(8);
    for (let a = 0; a < Math.PI; a += 0.1) {
      const across = round.map(({ x, z }) => x * Math.cos(a) + z * Math.sin(a));
      expect(Math.max(...across) - Math.min(...across)).toBeGreaterThan(2 * 0.68);
    }
  });

  it('leaves a solid alone that nobody has described', () => {
    const bare = new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(box(4, 4, 4).toNonIndexed().attributes.position.array, 3));
    const { solid, faces } = known(bare);
    expect(makeupOf(bare)).toBeNull();
    expect(solid.at(2)).toBe(faces);
    expect(solid.at(9)).toHaveLength(0);
  });

  it('is there for specks of some sizes only, if somebody wants it so', () => {
    const { solid, faces } = known(box(9, 9, 9));
    expect(between(solid, ALWAYS)).toBe(solid);
    const inner = both(both(ALWAYS, { from: 1, weight: 2 }), { from: 0.5, until: 3, weight: 1.5 });
    expect(inner).toEqual({ from: 1, until: 3, weight: 3 });
    const part = between(solid, inner);
    expect([0, 0.9, 1, 2.9, 3].map((speck) => part.at(speck).length)).toEqual([0, 0, faces.length, faces.length, 0]);
  });

  it('never lets what is laid on a skin sink into it', () => {
    const outline = oval(0, 0, 9, 6);
    const laid = laidOn(nose, outline);
    const { solid, faces, triangles } = known(laid);
    const few = solid.at(3);
    expect(few.length).toBeLessThan(faces.length / 2);
    for (const list of [faces, few]) {
      for (const face of triangles(list)) {
        const at = face.getMidpoint(new THREE.Vector3());
        expect(Math.abs(at.x - nose(at.z, at.y)[0])).toBeLessThan(0.08);
      }
    }
  });

  it('is shaded as before', () => {
    // a wall that is flat but for its foot, which is drawn in: from far off the foot may go, but the wall must not look bent
    const wall = Array.from({ length: 12 }, (_, i): [number, number] => (i < 8 ? [10 - 2.4 * (1 - i / 8) ** 3, i / 8] : [10, 1 + (i - 8) * 4]));
    const geometry = skin([...wall, [0, 14]], 0, 50);
    const { solid } = known(geometry);
    const { position, normal } = geometry.attributes;
    for (const speck of [0.5, 1, 2]) {
      for (const i of Array.from(solid.at(speck))) {
        if (position.getY(i) > 2 && position.getY(i) < 12) expect(normal.getZ(i)).toBeGreaterThan(0.95);
      }
    }
  });
});
