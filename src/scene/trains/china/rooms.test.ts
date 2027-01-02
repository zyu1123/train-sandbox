import * as THREE from 'three';
import { describe, expect, it, vi } from 'vitest';

vi.hoisted(() => {
  // nothing is drawn here: the pen takes everything and gives back something harmless
  const pen: unknown = new Proxy(() => undefined, {
    get: (_, key) =>
      key === Symbol.toPrimitive ? () => 0
        : key === 'getTransform' ? () => ({ a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 })
          : key === 'measureText' ? () => ({ width: 10, actualBoundingBoxAscent: 1, actualBoundingBoxDescent: 0 })
            : () => pen,
    set: () => true,
  });
  Object.assign(globalThis, { document: { createElement: () => ({ width: 0, height: 0, style: {}, getContext: () => pen }) } });
});

import { trainType } from '../../../data/trains';
import { STOCK } from '..';
import { saloonOf } from '../cabs';
import { type Hull, withRooms } from '../kit';

const FAST = ['crh2a', 'crh380a', 'crh380b', 'crh5a', 'cr200j', 'cr200jc', 'cr300af', 'cr300bf', 'cr400af', 'cr400bf', 'cr400afz', 'cr400bfz'];

describe.each(FAST)('what is behind the windows of %s', (id) => {
  const type = trainType(id);
  const livery = type.liveries[0];
  const kinds = [...new Set(type.units(type.cars.usual).map(({ model }) => model))].filter((kind) => !kind.startsWith('engine'));

  it.each(kinds)('stays inside of its %s', (kind) => {
    let outside: { hull: Hull; long: number } | undefined;
    withRooms((long, _, hull) => {
      outside = { hull, long };
      return null;
    }, () => STOCK[id].body(id === 'cr400af' ? kind : `${kind}-drawn`, livery));
    const { hull, long } = outside!;
    let many = 0;
    let most = 0;
    STOCK[id].body(kind, livery).traverse((mesh) => {
      if (!(mesh instanceof THREE.Mesh) || !mesh.name.startsWith('room:china-')) return;
      const at = mesh.geometry.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < at.count; i++) {
        const [d, y, a] = [long / 2 - at.getX(i), at.getY(i), Math.abs(at.getZ(i))];
        many++;
        if (y > 14) most = Math.max(most, y - hull.crown(d, Math.min(a, 10)).y);
        if (y > 6 && y < 21) most = Math.max(most, a - hull.flank(d, y, 1).z);
      }
    });
    expect(many).toBeGreaterThan(1000);
    expect(most).toBeLessThan(0.1);
  });

  it('can be sat in', () => {
    expect(type.saloons!.length).toBeGreaterThan(0);
    for (const kind of kinds) expect(type.saloons, kind).toContain(kind);
    const unit = type.units(type.cars.usual)[0];
    for (const model of type.saloons!) expect(saloonOf(type, [{ ...unit, model }])?.room.seats.length, model).toBeGreaterThan(0);
  });
});
