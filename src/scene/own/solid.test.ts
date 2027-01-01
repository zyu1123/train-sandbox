import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import type { KeptSolid } from '../../core/own/model';
import { solidMesh } from '../drawing/build';
import { modelOf } from './solid';

/** A plate of two triangles, ten millimetres above the ground. */
const plate: KeptSolid = {
  position: Float32Array.of(-20, 10, -20, 20, 10, -20, 20, 10, 20, -20, 10, 20),
  facing: Int8Array.from([0, 1, 2, 3].flatMap(() => [0, 127, 0, 0])),
  paint: new Uint8Array(16),
  spot: null,
  order: Uint16Array.of(0, 2, 1, 0, 3, 2),
  levels: [{ speck: 0, start: 0, count: 6 }],
};

describe('a thing that somebody has brought along', () => {
  it('is still found by the mouse, and measured, when the graphics card has it', () => {
    const { geometry, material } = modelOf(plate, null, false);
    for (const list of [...Object.values(geometry.attributes), geometry.index!]) (list as THREE.BufferAttribute).onUploadCallback();
    const above = new THREE.Raycaster(new THREE.Vector3(5, 100, 5), new THREE.Vector3(0, -1, 0));
    const solid = solidMesh(geometry, material);
    solid.updateMatrixWorld();
    expect(above.intersectObject(solid, true)[0]?.distance).toBeCloseTo(90);
    geometry.computeBoundingBox();
    expect(geometry.boundingBox!.max.toArray()).toEqual([20, 10, 20]);
  });
});
