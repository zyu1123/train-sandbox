import * as THREE from 'three';
import type { Lean, Pointer } from '../app/store';
import { grainAt } from './camera/framing';

/** The mouse is followed this far, which is well past the edges of the largest table. */
export const ROOM = 16000;

const TABLE_TOP = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
const hit = new THREE.Vector3();

/** A line of sight: where on the layout it meets the plane of the table top, and how far from there it passes for every millimetre above that. */
export interface Sight {
  x: number;
  y: number;
  lean: Lean;
}

/** The same for a ray in the scene. Null if it never comes down to the table. */
export const sightOf = (ray: THREE.Ray): Sight | null =>
  ray.intersectPlane(TABLE_TOP, hit) && { x: hit.x, y: -hit.z, lean: { x: ray.direction.x / ray.direction.y, y: -ray.direction.z / ray.direction.y } };

const spot = new THREE.Vector3();

/** What the mouse points at along such a ray, in a window that is so many pixels high. */
export function pointedAt(ray: THREE.Ray, camera: THREE.Camera, height: number): Pointer | null {
  const sight = sightOf(ray);
  return sight && { ...sight, grain: grainAt(camera as THREE.PerspectiveCamera, spot.set(sight.x, 0, -sight.y), height) };
}
