import { describe, expect, it, vi } from 'vitest';
import { pose } from '../../core/math';
import { SCENERY } from '../../core/scenery';
import { INK } from '../drawing/ink';
import { Sheet } from '../drawing/sheets';
import { STREET, drawing, forPicture, street } from './kit/sheet';
import { sceneryLook, sitterLook, variantsOf } from './looks';

// nothing is drawn here
vi.hoisted(() => {
  const pen: unknown = new Proxy(() => undefined, { get: (_, key) => (key === Symbol.toPrimitive ? () => 1 : pen), set: () => true, apply: () => pen });
  Object.assign(globalThis, { document: { createElement: () => ({ getContext: () => pen }) } });
});

const items = SCENERY.flatMap(({ id }) => [...variantsOf(id).values()].map((variant) => ({ kind: id, variant, pose: pose(0, 0) })));

describe('the looks of the scenery', () => {
  it('leave nothing behind when it was only for a picture', () => {
    const scratch = forPicture(street);
    expect(scratch).not.toBe(STREET);
    const made = new Set<unknown>();
    for (const item of items) {
      const { model, clear } = sitterLook(item);
      made.add(model.material === scratch ? 'drawn on' : model.material === INK || model.material === STREET ? 'plain' : 'own');
      clear();
      expect(model.missing, `${item.kind} is still there`).toBe(true);
      // the one for the table has not been made for that, nor is there anything about it that is only for pictures
      const look = sceneryLook(item).model;
      const { material } = look;
      expect([STREET, INK].includes(material) || !!Sheet.of(material), `${item.kind} is drawn on the wrong sheet`).toBe(true);
    }
    expect([...made].sort()).toEqual(['drawn on', 'own', 'plain']);
  });

  it('are no higher than they are said to be, for whatever leads over them', () => {
    const grown = Array.from({ length: 24 }, (_, i) => (i + 0.5) / 24);
    for (const { id, height } of SCENERY) {
      for (const variant of new Set([...variantsOf(id).values(), ...grown])) {
        const { model, fit } = sceneryLook({ kind: id, variant, pose: pose(0, 0) });
        const { geometry } = model;
        if (!geometry.boundingBox) geometry.computeBoundingBox();
        expect(geometry.boundingBox!.max.y * (fit?.elements[5] ?? 1), `${id} ${variant}`).toBeLessThan(height + 0.75);
      }
    }
  });

  it('have a longer foot, or a bracket, beside a track that is up in the air', () => {
    for (const kind of ['pole', 'line-sign', 'signal', 'signal-home']) {
      const lowest = [0, 6, 30].map((above) => {
        const { geometry } = sceneryLook({ kind, variant: 0, pose: pose(0, 0, 0, 55) }, above).model;
        if (!geometry.boundingBox) geometry.computeBoundingBox();
        return geometry.boundingBox!.min;
      });
      expect(lowest[0].y, kind).toBeGreaterThanOrEqual(-0.01);
      expect(lowest[1].y, kind).toBeCloseTo(-12, 1);
      // the bracket reaches under the bed of the track
      expect(lowest[2].y, kind).toBeLessThan(-8);
      expect(lowest[2].z, kind).toBeLessThan(-14);
    }
    // nothing else has anything of the kind
    expect(sceneryLook({ kind: 'house', variant: 0, pose: pose(0, 0) }, 30).model).toBe(sceneryLook({ kind: 'house', variant: 0, pose: pose(0, 0) }, 0).model);
  });

  it('are taken from the table for a picture if they are there', () => {
    const [item] = items.filter(({ kind }) => kind === 'conbini');
    const { model } = sceneryLook(item);
    void model.geometry;
    const sitter = sitterLook(item);
    expect(sitter.model).toBe(model);
    sitter.clear();
    expect(model.missing).toBe(false);
  });

  it('have their drawings on the sheet of the table, whatever has been drawn for a picture', () => {
    const draw = vi.fn();
    const forOnce = forPicture(() => drawing('a sign', 10, 5, draw));
    const there = drawing('a sign', 10, 5, draw);
    expect(draw).toHaveBeenCalledTimes(2);
    expect(there).not.toBe(forOnce);
    expect(drawing('a sign', 10, 5, draw)).toBe(there);
    expect(draw).toHaveBeenCalledTimes(2);
  });

  it('find room for a picture again and again', () => {
    const places = new Set<string>();
    for (let i = 0; i < 400; i++) places.add(forPicture(() => drawing(`sign ${i}`, 40, 20, () => undefined)).at.map((part) => part.toFixed(4)).join());
    // it begins again at the top when it is half full, and never has to do without
    expect(places.size).toBeGreaterThan(4);
    expect(places.size).toBeLessThan(60);
    expect([...places].every((place) => Number(place.split(',')[2]) > 0.2)).toBe(true);
  });
});
