import * as THREE from 'three';
import type { Pose } from '../../core/math';
import type { Model } from './build';
import { Copies } from './copies';
import { lamplight } from './lamplight';
import { placeAt } from './look';
import { type View, Watched } from './view';

/** Something on the table: what it looks like, where it is, and how it is stretched and turned about its origin, if at all. */
export interface Placed {
  id: string;
  model: Model;
  pose: Pose;
  fit?: THREE.Matrix4;
  /** What is there in its place until there is a model of it. */
  meanwhile?: Pick<Placed, 'model' | 'fit'>;
  /** Too thin for a shadow of its own to show. */
  flat?: boolean;
}

const isSameFit = ({ fit: a }: Placed, { fit: b }: Placed): boolean => a === b || (!!a && !!b && a.equals(b));

/** Is it the same thing in the same place? */
const isSame = (a: Placed, b: Placed): boolean =>
  a === b || (a.id === b.id && a.pose.x === b.pose.x && a.pose.y === b.pose.y && a.pose.z === b.pose.z && a.pose.h === b.pose.h && isSameFit(a, b));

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
  /** What cannot be shown yet, by its model, or is so only by what is there in its place. */
  private missing: [model: Model, alike: Placed[]][] = [];
  private all: readonly Placed[] = [];
  /** Where the lamps are on all these things. */
  private readonly lamps: Parameters<typeof lamplight.add>[0] = (put) => {
    for (const [model, { copies }] of this.kinds) {
      const { lamps } = model.geometry.userData;
      if (lamps) copies.each((places, from) => put(lamps, places, from));
    }
  };

  /** Show these things, as far as their models are there. The others wait for `more`. */
  show(things: readonly Placed[]): void {
    this.all = things;
    lamplight.add(this.lamps);
    const kinds = new Map<Model, Placed[]>();
    const add = (thing: Placed): void => {
      const alike = kinds.get(thing.model);
      if (alike) alike.push(thing);
      else kinds.set(thing.model, [thing]);
    };
    for (const thing of things) {
      add(thing);
      const { meanwhile, model } = thing;
      if (meanwhile && model.missing && !meanwhile.model.missing) add({ ...thing, fit: undefined, ...meanwhile, meanwhile: undefined });
    }
    for (const model of this.kinds.keys()) if (!kinds.has(model)) this.drop(model);
    this.missing = [];
    for (const [model, alike] of kinds) {
      if (model.missing) this.missing.push([model, alike]);
      else this.put(model, alike);
    }
  }

  /** Make one of the models that are not there yet, and show what looks like it: first of all what somebody looks at from near by, and last what is not in the picture. Returns whether there are others that can be made now, or that wait for something. */
  more(): boolean | 'waiting' {
    let [first, least, others] = [-1, Infinity, 0];
    for (const [i, [model, alike]] of this.missing.entries()) {
      if (model.missing === 'waiting') continue;
      others++;
      const far = this.view ? nearest(alike, this.view) : Infinity;
      if (first < 0 || far < least) [first, least] = [i, far];
    }
    if (first >= 0) {
      const [model, alike] = this.missing.splice(first, 1)[0];
      this.put(model, alike);
      // something else may have been there in its place, or may be there now in the place of others
      if (this.all.some(({ model: own, meanwhile }) => meanwhile && (own === model || meanwhile.model === model))) this.show(this.all);
    }
    return others > 1 || (this.missing.length > 0 && 'waiting');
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
    lamplight.delete(this.lamps);
    for (const model of this.kinds.keys()) this.drop(model);
  }

  private drop(model: Model): void {
    this.kinds.get(model)?.copies.dispose();
    this.kinds.delete(model);
  }
}
