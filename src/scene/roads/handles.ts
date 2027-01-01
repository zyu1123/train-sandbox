import * as THREE from 'three';
import { besideCourse } from '../../core/roads/course';
import { type Drawn, courseFor, halfOf } from '../../core/roads/drawn';
import type { Ground } from '../../core/terrain/ground';
import { sightOf } from '../sight';

/** The mouse may be this far beside a road and still be on it. */
const BESIDE = 3;

/** What the mouse can take hold of: the drawn roads, wherever they lie on the ground. It is never drawn. */
export class RoadHandles extends THREE.Object3D {
  roads: readonly Drawn[] = [];
  ground: Ground | null = null;

  override raycast({ ray }: THREE.Raycaster, hits: THREE.Intersection[]): void {
    const sight = this.roads.length ? sightOf(ray) : null;
    if (!sight || !this.ground) return;
    const { x, y, z } = this.ground.seenAt(sight.x, sight.y, sight.lean);
    // of two that meet there it is the one that this is furthest inside of
    let [best, instanceId] = [BESIDE, -1];
    this.roads.forEach((road, i) => {
      const off = besideCourse(courseFor(road), x, y).dist - halfOf(road.kind);
      if (off < best) [best, instanceId] = [off, i];
    });
    if (instanceId < 0) return;
    const point = new THREE.Vector3(x, z, -y);
    hits.push({ distance: ray.origin.distanceTo(point), point, object: this, instanceId });
  }

  owner(_: THREE.Object3D, copy: number | undefined): string | null {
    return copy === undefined ? null : (this.roads[copy]?.id ?? null);
  }

  has(id: string): boolean {
    return this.roads.some((road) => road.id === id);
  }
}
