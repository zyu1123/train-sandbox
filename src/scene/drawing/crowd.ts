import * as THREE from 'three';
import type { Pose } from '../../core/math';
import type { Model } from './build';
import { Copies } from './copies';
import { placeAt } from './look';
import { type View, Watched } from './view';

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

/** Whatever is no further than this from the edge of the picture may have a part of it that is in there. */
const REACH = 60;

/** How near the nearest of these things is that is in the picture. */
function nearest(things: readonly Placed[], view: View): number {
  let least = Infinity;
  for (const { pose: { x, y, z } } of things) {
    const speck = view.speckAt(x, z, -y, REACH);
    if (speck >= 0 && speck < least) least = speck;
  }
  return least;
}

const holder = new THREE.Object3D();

/** Many things on the table, of which there are far fewer different ones. Those that are alike are drawn together. */
export class Crowd {
  readonly group = new Watched((view) => {
    this.view = view;
    for (const { copies } of this.kinds.values()) copies.look(view);
  });
  /** From where it has been seen last. */
  private view: View | null = null;
  /** For each model all the copies of it, and what each of them is. */
  private readonly kinds = new Map<Model, { copies: Copies; shown: Placed[] }>();
  /** What cannot be shown yet, by its model. */
  private missing: [model: Model, alike: Placed[]][] = [];

  /** Show these things, as far as their models are there. The others wait for `more`. */
  show(things: Placed[]): void {
    const kinds = new Map<Model, Placed[]>();
    for (const thing of things) {
      const alike = kinds.get(thing.model);
      if (alike) alike.push(thing);
      else kinds.set(thing.model, [thing]);
    }
    for (const model of this.kinds.keys()) if (!kinds.has(model)) this.drop(model);
    this.missing = [];
    for (const [model, alike] of kinds) {
      if (model.missing) this.missing.push([model, alike]);
      else this.put(model, alike);
    }
  }

  /** Make one of the models that are not there yet, and show what looks like it: first of all what somebody looks at from near by, and last what is not in the picture. Returns whether there are others. */
  more(): boolean {
    let [first, least] = [0, Infinity];
    for (const [i, [, alike]] of this.missing.entries()) {
      const far = this.view ? nearest(alike, this.view) : Infinity;
      if (far < least) [first, least] = [i, far];
    }
    const [next] = this.missing.splice(first, 1);
    if (next) this.put(...next);
    return this.missing.length > 0;
  }

  private put(model: Model, alike: Placed[]): void {
    const before = this.kinds.get(model);
    // most of them stay where they are when anything on the table changes
    if (before?.shown.length === alike.length && alike.every((thing, i) => isSame(thing, before.shown[i]))) {
      before.shown = alike;
      return;
    }
    let copies = before?.copies;
    if (!copies || copies.room < alike.length) {
      this.drop(model);
      // with some room to grow, so that adding a tree does not mean starting over
      copies = new Copies(this.group, model, Math.ceil(alike.length * 1.25) + 4, alike[0].flat);
    }
    for (const [i, { pose, fit }] of alike.entries()) {
      placeAt(holder, pose);
      holder.updateMatrix();
      if (fit) holder.matrix.multiply(fit);
      copies.put(i, holder.matrix);
    }
    copies.settle(alike.length);
    this.kinds.set(model, { copies, shown: alike });
  }

  /** What a copy drawn by one of the meshes is. */
  owner(mesh: THREE.Object3D, place: number | undefined): string | null {
    if (place === undefined) return null;
    for (const { copies, shown } of this.kinds.values()) {
      const copy = copies.copyAt(mesh, place);
      if (copy !== undefined) return shown[copy]?.id ?? null;
    }
    return null;
  }

  has(id: string): boolean {
    return [...this.kinds.values()].some(({ shown }) => shown.some((thing) => thing.id === id));
  }

  dispose(): void {
    for (const model of this.kinds.keys()) this.drop(model);
  }

  private drop(model: Model): void {
    this.kinds.get(model)?.copies.dispose();
    this.kinds.delete(model);
  }
}
