import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import type { PlacedPiece } from '../../core/layout';
import { pose, seenFrom } from '../../core/math';
import { nearestOnPath } from '../../core/path';
import { PIECES, getDef } from '../../core/pieces';
import { stripesOf } from './stripes';

const POINTS = PIECES.filter(({ states }) => states);
const put = (def: string, at = pose(0, 0), id = 'a'): PlacedPiece => ({ id, def, pose: at });

/** The bands that such a geometry has, in the order of the ways that they belong to: the places along the middle of each, its colour, and how bold it is. */
function bandsOf(stripes: THREE.BufferGeometry) {
  const { position, side, paint } = stripes.attributes;
  const index = stripes.index!;
  const bands: { places: THREE.Vector3[]; colour: string; bold: number }[] = [];
  for (let i = 0; i < position.count; i += 2) {
    const goesOn = Array.from({ length: index.count / 6 }, (_, n) => index.getX(6 * n)).includes(i - 2);
    if (!goesOn) bands.push({ places: [], colour: [0, 1, 2].map((k) => Math.round(255 * paint.getComponent(i, k))).join(), bold: paint.getW(i) });
    bands[bands.length - 1].places.push(new THREE.Vector3().fromBufferAttribute(position, i));
    // both edges of it are known by the same place
    expect(new THREE.Vector3().fromBufferAttribute(position, i + 1)).toEqual(new THREE.Vector3().fromBufferAttribute(position, i));
    const [left, right] = [i, i + 1].map((at) => new THREE.Vector3().fromBufferAttribute(side, at));
    expect(left.length()).toBeCloseTo(1);
    expect(left.add(right).length()).toBeCloseTo(0);
  }
  return bands;
}

describe('the stripes on a set of points', () => {
  it('tell the ways that are open from those that are not, however it is set', () => {
    for (const { id, states, paths } of POINTS) {
      const seen = states!.map((open, state) => {
        const bands = bandsOf(stripesOf([put(id)], { a: state }, true)!);
        expect(bands, id).toHaveLength(paths.length);
        const [set, others] = [bands.filter((_, way) => open.includes(way)), bands.filter((_, way) => !open.includes(way))];
        expect(new Set(set.map(({ colour }) => colour)).size, id).toBe(1);
        expect(set.every(({ bold }) => bold > 0), id).toBe(true);
        expect(others.every(({ bold, colour }) => bold === 0 && colour !== set[0].colour), id).toBe(true);
        // and they lie on the others where they are over them
        for (const one of others) expect(set[0].places[0].y).toBeGreaterThan(one.places[0].y);
        return set[0].colour;
      });
      // whoever cannot make out where the stripe goes to still sees whether the points have been thrown
      expect(seen.slice(1).every((colour) => colour !== seen[0]), id).toBe(true);
    }
  });

  it('lie along the middle of their ways, wherever the piece is', () => {
    const at = pose(310, -45, 2.2, 55);
    for (const { id, paths } of POINTS) {
      const bands = bandsOf(stripesOf([put('S280', pose(900, 900), 'b'), put(id, at)], {}, true)!);
      for (const [way, { places }] of bands.entries()) {
        for (const { x, y, z } of places) {
          const spot = seenFrom(at, x, -z);
          expect(nearestOnPath(paths[way], spot.x, spot.y).dist, id).toBeLessThan(0.01);
          expect(y, id).toBeGreaterThan(at.z);
        }
      }
    }
  });

  it('can be seen from above', () => {
    const stripes = stripesOf([put('PL541-15')], {}, true)!;
    const { position, side } = stripes.attributes;
    const corner = (i: number): THREE.Vector3 => new THREE.Vector3().fromBufferAttribute(position, i).add(new THREE.Vector3().fromBufferAttribute(side, i));
    const index = stripes.index!;
    for (let i = 0; i < index.count; i += 3) {
      const [a, b, c] = [0, 1, 2].map((k) => corner(index.getX(i + k)));
      expect(b.sub(a).cross(c.sub(a)).y).toBeGreaterThan(0);
    }
  });

  it('are thin and all of one colour for whoever does not want them bold', () => {
    const colours = [0, 1].map((state) => {
      const bands = bandsOf(stripesOf([put('PL541-15')], { a: state }, false)!);
      expect(bands.every(({ bold }) => bold === 0)).toBe(true);
      return bands[state].colour;
    });
    expect(colours[0]).toBe(colours[1]);
  });

  it('are not there without any points', () => {
    expect(getDef('S280').states).toBeUndefined();
    expect(stripesOf([put('S280')], {}, true)).toBeNull();
    expect(stripesOf([], {}, true)).toBeNull();
  });
});
