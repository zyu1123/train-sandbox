import * as THREE from 'three';
import type { Pose } from '../../core/math';
import { CROWD_STREET, STREET } from '../scenery/kit/sheet';
import { type Model, crowdMesh } from './build';
import { CROWD_INK, INK } from './ink';
import { placeAt } from './look';

/** Something on the table: what it looks like, where it is, and how it is stretched and turned about its origin, if at all. */
export interface Placed {
  id: string;
  model: Model;
  pose: Pose;
  fit?: THREE.Matrix4;
  /** Too thin for a shadow of its own to show. */
  flat?: boolean;
}

/** Is it the same thing in the same place? */
const isSame = (a: Placed, b: Placed): boolean =>
  a === b || (a.id === b.id && a.fit === b.fit && a.pose.x === b.pose.x && a.pose.y === b.pose.y && a.pose.z === b.pose.z && a.pose.h === b.pose.h);

/** What draws many copies at a time of what is made of each material. */
const CROWDED = new Map<THREE.Material, THREE.Material>([[INK, CROWD_INK], [STREET, CROWD_STREET]]);

const holder = new THREE.Object3D();

/** Many things on the table, of which there are far fewer different ones. Those that are alike are drawn together. */
export class Crowd {
  readonly group = new THREE.Group();
  /** For each model, the mesh that draws every copy of it, and what each copy is. */
  private readonly meshes = new Map<Model, { mesh: THREE.InstancedMesh; shown: Placed[] }>();
  /** What cannot be shown yet, by its model. */
  private missing: [model: Model, alike: Placed[]][] = [];

  /** Show these things, as far as their models are there. The others wait for `more`. */
  show(things: Placed[]): void {
    const copies = new Map<Model, Placed[]>();
    for (const thing of things) {
      const alike = copies.get(thing.model);
      if (alike) alike.push(thing);
      else copies.set(thing.model, [thing]);
    }
    for (const [model, { mesh }] of this.meshes) {
      if (!copies.has(model)) this.drop(model, mesh);
    }
    this.missing = [];
    for (const [model, alike] of copies) {
      if (model.missing) this.missing.push([model, alike]);
      else this.put(model, alike);
    }
  }

  /** Make one of the models that are not there yet, and show what looks like it. Returns whether there are others. */
  more(): boolean {
    const next = this.missing.shift();
    if (next) this.put(...next);
    return this.missing.length > 0;
  }

  private put(model: Model, alike: Placed[]): void {
    const before = this.meshes.get(model);
    // most of them stay where they are when anything on the table changes
    if (before?.shown.length === alike.length && alike.every((thing, i) => isSame(thing, before.shown[i]))) {
      before.shown = alike;
      return;
    }
    let mesh = before?.mesh;
    if (mesh && mesh.instanceMatrix.count < alike.length) {
      this.drop(model, mesh);
      mesh = undefined;
    }
    if (!mesh) {
      // with some room to grow, so that adding a tree does not mean starting over
      const room = Math.ceil(alike.length * 1.25) + 4;
      mesh = crowdMesh(model.geometry, CROWDED.get(model.material) ?? model.material, room);
      mesh.castShadow = !alike[0].flat;
      const { geometry, casts } = model;
      if (casts !== undefined) {
        mesh.onBeforeShadow = () => geometry.setDrawRange(0, casts);
        mesh.onAfterShadow = () => geometry.setDrawRange(0, Infinity);
      }
      this.group.add(mesh);
    }
    const target = mesh;
    alike.forEach(({ pose, fit }, i) => {
      placeAt(holder, pose);
      holder.updateMatrix();
      if (fit) holder.matrix.multiply(fit);
      target.setMatrixAt(i, holder.matrix);
    });
    target.count = alike.length;
    target.instanceMatrix.needsUpdate = true;
    target.computeBoundingSphere();
    this.meshes.set(model, { mesh: target, shown: alike });
  }

  /** What a copy drawn by one of the meshes is. */
  owner(mesh: THREE.Object3D, copy: number | undefined): string | null {
    if (copy === undefined) return null;
    for (const entry of this.meshes.values()) if (entry.mesh === mesh) return entry.shown[copy]?.id ?? null;
    return null;
  }

  has(id: string): boolean {
    return [...this.meshes.values()].some(({ shown }) => shown.some((thing) => thing.id === id));
  }

  dispose(): void {
    for (const [model, { mesh }] of this.meshes) this.drop(model, mesh);
  }

  /** The model is shared, and stays. Only the list of places goes. */
  private drop(model: Model, mesh: THREE.InstancedMesh): void {
    this.group.remove(mesh);
    mesh.dispose();
    this.meshes.delete(model);
  }
}
