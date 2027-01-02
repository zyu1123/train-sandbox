import * as THREE from 'three';
import { crowdMesh, crowdShade, solidMesh } from './build';
import { CROWD_INK, INK, haze, wash, withLight } from './ink';
import { above } from './look';
import { RIBBON } from './ribbon';
import { SHADE } from './sun';

/** A triangle all of which is in one spot, so that there is nothing to be seen of it. */
const speck = (): THREE.BufferGeometry => new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(9), 3));

/**
 * One of everything that a scene can be made of, as far as shaders are
 * concerned, and what there is of it for the light. The materials have to be
 * left as they are: with the last one of its sort a shader goes as well.
 */
export function oneOfEach(): { scenery: THREE.Group; shades: THREE.Group } {
  const bare = speck();
  const full = speck()
    .setAttribute('normal', new THREE.BufferAttribute(new Float32Array(9), 3))
    .setAttribute('uv', new THREE.BufferAttribute(new Float32Array(6), 2))
    .setAttribute('paint', new THREE.BufferAttribute(new Uint8Array(12), 4, true));
  const washes = (): THREE.Material[] => [wash('#000000'), wash('#000000', 0.5)];
  const smoke = crowdMesh(full, haze('#000000', 1), 1);
  smoke.setColorAt(0, new THREE.Color());

  const scenery = new THREE.Group().add(
    ...[INK, withLight(INK, { hue: '#ffffff', strength: 1, hall: { hue: '#ffffff', strength: 1 } }), above('#000000'), ...washes()].map((material) => solidMesh(full, material)),
    ...[CROWD_INK, ...washes()].map((material) => crowdMesh(full, material, 1)),
    // three.js makes another shader for what does not say which way it faces, though neither a wash nor a ribbon asks
    ...[RIBBON, ...washes()].map((material) => solidMesh(bare, material)),
    ...washes().map((material) => crowdMesh(bare, material, 1)),
    smoke,
  );
  for (const thing of scenery.children) thing.frustumCulled = false;
  return { scenery, shades: new THREE.Group().add(solidMesh(full, SHADE), crowdShade(full, 1)) };
}
