import type * as THREE from 'three';
import type { Model } from '../drawing/build';
import type { Placed } from '../drawing/crowd';
import { through } from '../drawing/look';
import { trackModel } from '../track/trackModel';

/** What lies under, over or round something that is picked out on the table: of each there is one for all that are alike. */

const marks = new Map<string, Model>();
export function markOf(key: string, geometry: () => THREE.BufferGeometry, material: Model['material']): Model {
  let model = marks.get(key);
  if (!model) marks.set(key, (model = { geometry: geometry(), material }));
  return model;
}

const faint = new WeakMap<Model, Model>();

/** The same thing as it shows through a mountain that it is in. */
export function buried(thing: Placed): Placed {
  const { geometry, material } = thing.model;
  let model = faint.get(thing.model);
  if (!model) faint.set(thing.model, (model = { geometry, material: through(material) }));
  return { ...thing, model };
}

/** A piece of track as a plain body, to be tinted. */
export const body = (def: string): THREE.BufferGeometry => trackModel(def).shape;
