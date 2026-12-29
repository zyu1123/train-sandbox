import { useMemo } from 'react';
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { shownNow, useStore } from '../../app/store';
import { getDef } from '../../core/pieces';
import { useCrowd } from '../crowds';
import type { Model } from '../drawing/build';
import { once } from '../drawing/build';
import type { Placed } from '../drawing/crowd';
import { MAT, through } from '../drawing/look';
import { useGround } from '../terrain/useGround';
import { box, sweep } from '../track/sweep';
import { trackModel } from '../track/trackModel';

/** How far the strip of paper under a line reaches to either side, and how thick it is: enough to lie over a road. */
const STRIP = { half: 24, bottom: 0.1, top: 0.6 };
/** What would go there is clear of the table. */
const CLEAR = 0.5;

/** Over the track, and under it or round a spot. */
const COLOURS = {
  picked: { over: MAT.selected, under: MAT.selectedUnder },
  wrong: { over: MAT.wrong, under: MAT.wrongUnder },
  mind: { over: MAT.minded, under: MAT.mindedUnder },
};

/** What lies under, over or round something: of each there is one for all that are alike. */
const marks = new Map<string, Model>();
function markOf(key: string, geometry: () => THREE.BufferGeometry, material: Model['material']): Model {
  let model = marks.get(key);
  if (!model) marks.set(key, (model = { geometry: geometry(), material }));
  return model;
}

const faint = new WeakMap<Model, Model>();

/** The same thing as it shows through a mountain that it is in. */
function buried(thing: Placed): Placed {
  const { geometry, material } = thing.model;
  let model = faint.get(thing.model);
  if (!model) faint.set(thing.model, (model = { geometry, material: through(material) }));
  return { ...thing, model };
}

const body = (def: string): THREE.BufferGeometry => trackModel(def).shape;
const strip = (def: string): THREE.BufferGeometry => mergeGeometries(getDef(def).paths.map((path) => sweep(path, box(STRIP.half, STRIP.bottom, STRIP.top))));
const ring = (): THREE.BufferGeometry => once('ring round a spot', () => new THREE.RingGeometry(17, 23, 44).rotateX(-Math.PI / 2).translate(0, STRIP.top, 0));

/**
 * What a line of the list is about, or something that has been found: strips of
 * coloured paper under the pieces of track, which are tinted themselves, and
 * rings round everything else. What would go there is shown like a piece in the
 * hand.
 */
export function Shown() {
  const shown = useStore(shownNow);
  const topo = useStore((s) => s.topo);
  const ground = useGround();
  const things = useMemo((): Placed[] => {
    if (!shown) return [];
    const { pieces, spots, wanted = [], found: as = 'picked' } = shown;
    const { over, under } = COLOURS[as];
    return [
      ...pieces.flatMap((id): Placed[] => {
        const piece = topo.pieces.get(id);
        if (!piece) return [];
        const { def, pose } = piece;
        const on: Placed = { id, pose, model: markOf(`${as} over ${def}`, () => body(def), over), flat: true };
        return [{ id, pose, model: markOf(`${as} under ${def}`, () => strip(def), under), flat: true }, on, ...(ground.hidesPiece(piece) ? [buried(on)] : [])];
      }),
      ...spots.flatMap((pose, i): Placed[] => {
        const round: Placed = { id: `spot${i}`, pose, model: markOf(`${as} ring`, ring, under), flat: true };
        return ground.hides(pose.x, pose.y, pose.z) ? [round, buried(round)] : [round];
      }),
      ...wanted.flatMap(({ def, pose }, i): Placed[] => {
        const id = `wanted${i}`;
        const there: Placed = { id, pose: { ...pose, z: pose.z + CLEAR }, model: markOf(`wanted ${def}`, () => body(def), MAT.ghostSnapped), flat: true };
        return ground.hidesPiece({ id, def, pose }) ? [there, buried(there)] : [there];
      }),
    ];
  }, [shown, topo, ground]);
  return <primitive object={useCrowd(things).group} renderOrder={1} />;
}
