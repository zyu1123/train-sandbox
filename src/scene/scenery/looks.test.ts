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
