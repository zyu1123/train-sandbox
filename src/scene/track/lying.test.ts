import { Matrix4, Vector3 } from 'three';
import { describe, expect, it } from 'vitest';
import { STEEPEST, gradeOf } from '../../core/gradient';
import { GRADE, LEVEL, PIECES, canSlope, climbing, getDef } from '../../core/pieces';
import { lying, trackLook } from './lying';
import { trackModel } from './trackModel';

/** Where the corners of a model are once it lies like that. */
function corners(of: string, fit = new Matrix4()): Vector3[] {
  const { position } = trackModel(of).model.geometry.attributes;
  return Array.from({ length: position.count }, (_, i) => new Vector3().fromBufferAttribute(position, i).applyMatrix4(fit));
}

/** How far the corner that is the furthest off is from where it would be if the piece had been made for that slope. */
function off(id: string, rough: boolean): number {
  const exact = corners(id);
  const { of, fit } = lying(id, rough);
  return corners(of, fit).reduce((most, at, i) => Math.max(most, at.distanceTo(exact[i])), 0);
}

/** Every piece that can lie on a slope, each on as steep a one as that, as far as it does not get higher than a viaduct. */
const onSlope = (grade: number): string[] =>
  PIECES.filter(canSlope).flatMap((flat) => {
    const gain = grade * flat.paths[0].len;
    return Math.abs(gain) <= LEVEL ? [climbing(flat, flat.paths[0].a, gain).id] : [];
  });

describe('track on a slope', () => {
  it('looks like a piece made for that slope, whatever it is that is tilted', () => {
    // no more than what sleepers lie aslant that would lie level
    for (const grade of [0.0042, -0.0178, GRADE, -gradeOf(STEEPEST)]) for (const id of onSlope(grade)) expect(off(id, false), id).toBeLessThan(0.15);
  });

  it('is hardly out of place while somebody is at work on the ground', () => {
    for (const grade of [0.0042, -0.0178, GRADE]) for (const id of onSlope(grade)) expect(off(id, true), id).toBeLessThan(0.8);
  });

  it('shares its model with others, and straight track with what lies level', () => {
    const made = (name: string): Set<string> => new Set(Array.from({ length: 400 }, (_, i) => lying(climbing(getDef(name), 0, 0.01 * (i + 1)).id).of));
    expect(made('S140')).toEqual(new Set(['S140']));
    expect(made('C280-45').size).toBeLessThanOrEqual(5);
  });

  it('is shown on the level model for as long as there is no other', () => {
    const id = climbing(getDef('C317-45'), 0, 7.3).id;
    const { model, fit, meanwhile } = trackLook(id);
    expect(model).toBe(trackModel('C317-45^7').model);
    expect(fit).toBeInstanceOf(Matrix4);
    expect(meanwhile?.model).toBe(trackModel('C317-45').model);
    const level = trackModel('C317-45').model;
    expect(trackLook(id, true).model).toBe(level);
    expect(trackLook(id, true).meanwhile).toBeUndefined();
    expect(trackLook('C317-45')).toEqual({ model: level, fit: undefined });
  });
});
