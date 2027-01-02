import * as THREE from 'three';
import { ENDS, type Roof, VAULT } from '../../core/terrain/roofed';

/**
 * The tunnels as the graphics card knows them: no drop falls in there, and no
 * snow lies on what is in there. See core/terrain/roofed.ts.
 */

/** So many bits of tunnels are looked at, the nearest ones. */
const ROOFS = 32;

/** The tunnels on the table. Whoever draws it says which there are. `dry` is set while the camera looks through a hill at what is in one. */
export const roofs = { list: [] as readonly Roof[], dry: false };

/** From where to where each bit of one goes, seen from above, and its floor and half its width. */
export const uRoofs = { value: 0 };
export const uRoofAt = { value: Array.from({ length: ROOFS }, () => new THREE.Vector4()) };
export const uRoofOf = { value: Array.from({ length: ROOFS }, () => new THREE.Vector2()) };

export const ROOFED = /* glsl */ `
uniform int uRoofs;
uniform vec4 uRoofAt[${ROOFS}];
uniform vec2 uRoofOf[${ROOFS}];

/** Is this place on the table in a tunnel, and no higher than that above its floor? */
bool roofed(vec3 at, float high) {
  for (int i = 0; i < uRoofs; i++) {
    float up = at.y - uRoofOf[i].x;
    if (up < -8.0 || up > high) continue;
    vec2 along = uRoofAt[i].zw - uRoofAt[i].xy;
    vec2 off = at.xz - uRoofAt[i].xy;
    float far = length(along);
    float t = dot(off, along) / max(far, 1e-3);
    if (t < -${ENDS}.0 || t > far + ${ENDS}.0) continue;
    if (abs(off.x * along.y - off.y * along.x) < uRoofOf[i].y * far) return true;
  }
  return false;
}
`;
export { VAULT };

/** Tell the graphics card which of them are near this place. */
export function roofsNear({ x, z }: THREE.Vector3): void {
  const far = ({ from: [ax, ay], to: [bx, by] }: Roof): number => Math.hypot((ax + bx) / 2 - x, -(ay + by) / 2 - z);
  const near = roofs.list.length > ROOFS ? [...roofs.list].sort((a, b) => far(a) - far(b)).slice(0, ROOFS) : roofs.list;
  uRoofs.value = near.length;
  near.forEach(({ from: [ax, ay], to: [bx, by], z: foot, half }, i) => {
    uRoofAt.value[i].set(ax, -ay, bx, -by);
    uRoofOf.value[i].set(foot, half);
  });
}
