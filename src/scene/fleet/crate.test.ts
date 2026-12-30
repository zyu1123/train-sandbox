import * as THREE from 'three';
import { describe, expect, it, vi } from 'vitest';
import { trainType } from '../../data/trains';
import { sheetOf } from '../drawing/build';
import { levelsOf } from '../drawing/levels';
import { STOCK } from '../trains';
import { setLamps } from '../trains/kit';
import { bytesIn, contentsOf, packed, unpacked } from './crate';

// Nothing is drawn here: whatever somebody asks this pen for, there is a grey sheet in the end.
vi.hoisted(() => {
  const pen: unknown = new Proxy(() => undefined, {
    get: (_, key) => {
      if (key === Symbol.toPrimitive) return () => 0;
      if (key === 'getTransform') return () => ({ a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 });
      if (key === 'measureText') return () => ({ width: 10 });
      if (key === 'getImageData') return (_x: number, _y: number, width: number, height: number) => ({ data: new Uint8ClampedArray(width * height * 4).fill(128) });
      return () => pen;
    },
    set: () => true,
  });
  Object.assign(globalThis, { document: { createElement: () => ({ width: 0, height: 0, getContext: () => pen }) } });
});

const bodyOf = (id: string, kind: string): THREE.Group => STOCK[id].body(kind, trainType(id).liveries[0]);
const partsOf = (body: THREE.Object3D): THREE.Mesh[] => body.children as THREE.Mesh[];

/** Sent away and unpacked where it arrives. */
function sent(body: THREE.Group, isDrawn = true) {
  const crate = packed(body, isDrawn);
  return structuredClone(crate, { transfer: contentsOf(crate) });
}

/** All that there is to a solid, in numbers. */
const numbersOf = ({ attributes, index }: THREE.BufferGeometry): unknown => [
  Object.entries(attributes).map(([name, { array, itemSize, normalized }]) => [name, Array.from(array), itemSize, normalized]),
  Array.from(index!.array),
];

describe('a body that has been made elsewhere', () => {
  it.each([['e5', 'cab'], ['d51', 'engine'], ['ef210', 'container-0'], ['kiha40', 'car']])('is the same as if it had been made here: %s %s', (id, kind) => {
    const own = bodyOf(id, kind);
    const crate = sent(own);
    const { model, sheet } = unpacked(crate, null);
    expect(partsOf(model).map(({ name, position, castShadow, receiveShadow, visible, userData }) => [name, position.toArray(), castShadow, receiveShadow, visible, !!userData.hidden])).toEqual(
      partsOf(own).map(({ name, position, castShadow, receiveShadow, visible, userData }) => [name, position.toArray(), castShadow, receiveShadow, visible, !!userData.hidden]),
    );
    for (const [i, { geometry }] of partsOf(model).entries()) {
      const like = partsOf(own)[i].geometry;
      expect(numbersOf(geometry)).toEqual(numbersOf(like));
      expect(geometry.boundingSphere).toEqual(like.boundingSphere);
      const [ours, theirs] = [levelsOf(geometry), levelsOf(like)].map(({ list, shade }) => [...list, shade].map(({ speck, triangles, geometry: { drawRange } }) => [speck, triangles, drawRange]));
      expect(ours).toEqual(theirs);
    }
    expect([sheet?.size, sheet?.density]).toEqual([sheetOf(own)?.size, sheetOf(own)?.density]);
    expect(sheetOf(model)).toBe(sheet);
    expect(partsOf(model).map(({ material }) => material === sheet?.material)).toEqual(partsOf(own).map(({ material }) => material === sheetOf(own)?.material));
    expect(bytesIn(crate)).toBeGreaterThan(10_000);
  });

  it('has lamps that can be lit, and wheels that go round', () => {
    const [cab, engine] = [unpacked(sent(bodyOf('e5', 'cab')), null).model, unpacked(sent(bodyOf('d51', 'engine')), null).model];
    const lamp = partsOf(cab).find(({ name }) => name === 'head')!;
    const { material: dark } = lamp;
    setLamps(cab, true);
    expect(lamp.material).not.toBe(dark);
    setLamps(cab, null);
    expect(lamp.material).toBe(dark);
    const turn = STOCK.d51.gear!('engine', engine)!;
    turn(0);
    const { z: before } = engine.getObjectByName('wheel:0:1')!.rotation;
    turn(10);
    expect(engine.getObjectByName('wheel:0:1')!.rotation.z).toBeLessThan(before);
  });

  it('uses the sheet of another one with the same drawings on it', () => {
    const { sheet } = unpacked(sent(bodyOf('e5', 'cab')), null);
    const crate = sent(bodyOf('e5', 'cab'), false);
    expect(crate.drawn).toBeNull();
    expect(sheetOf(unpacked(crate, sheet).model)).toBe(sheet);
  });

  it('is of no less use to those who have made it', () => {
    const own = bodyOf('d51', 'engine');
    const before = partsOf(own).map(({ geometry }) => numbersOf(geometry));
    sent(own);
    expect(partsOf(own).map(({ geometry }) => numbersOf(geometry))).toEqual(before);
  });
});
