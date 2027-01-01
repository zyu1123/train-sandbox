import * as THREE from 'three';
import { getSceneryDef } from '../../core/scenery';
import { type Model, once } from '../drawing/build';
import type { Placed } from '../drawing/crowd';
import { through } from '../drawing/look';

/** What lies under, over or round something that is picked out on the table: of each there is one for all that are alike. */

const marks = new Map<string, Model>();
export function markOf(key: string, geometry: () => THREE.BufferGeometry, material: Model['material']): Model {
  let model = marks.get(key);
  if (!model) marks.set(key, (model = { geometry: geometry(), material }));
  return model;
}

const washes = new WeakMap<Model, Map<Model['material'], Model>>();

/** A wash over all of a model, which may have to be made first, and stays for as long as anybody shows this. */
const washOver = (model: Model, material: Model['material']): Model => ({
  get geometry() {
    return model.geometry;
  },
  get missing() {
    return model.missing;
  },
  material,
  hold: () => model.hold?.(),
  letGo: () => model.letGo?.(),
});

/** A wash over all of something. */
export function washed(thing: Placed, material: Model['material']): Placed {
  let known = washes.get(thing.model);
  if (!known) washes.set(thing.model, (known = new Map()));
  let model = known.get(material);
  if (!model) known.set(material, (model = washOver(thing.model, material)));
  return { ...thing, model, flat: true };
}

/** The same thing as it shows through a mountain that it is in. */
export const buried = (thing: Placed): Placed => washed(thing, through(thing.model.material));

/** What tells the room that something takes from any other. */
const roomOf = (kind: string): string => Object.values(getSceneryDef(kind).footprint).join(' ');

/** A flat patch a little larger than the ground that something takes. */
export const plateOf = (kind: string): THREE.BufferGeometry =>
  once(`plate:${roomOf(kind)}`, () => {
    const fp = getSceneryDef(kind).footprint;
    const patch = fp.shape === 'circle' ? new THREE.CircleGeometry(fp.r + 7, 28) : new THREE.PlaneGeometry(fp.w + 6, fp.d + 6);
    return patch.rotateX(-Math.PI / 2).translate(0, 0.35, 0);
  });

/** The same to lie under many of them. */
export const plateMark = (name: string, kind: string, material: Model['material']): Model => markOf(`${name} ${roomOf(kind)}`, () => plateOf(kind), material);
