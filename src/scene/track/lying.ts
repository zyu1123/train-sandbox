import * as THREE from 'three';
import { pathPoseAt } from '../../core/path';
import { type PieceDef, climbing, getDef, levelForm } from '../../core/pieces';
import type { Model } from '../drawing/build';
import type { Placed } from '../drawing/crowd';
import { markOf } from '../shown/marks';
import { trackModel } from './trackModel';

/**
 * How track lies on a slope. Where the ground goes up and down and the track
 * along with it there are as many slopes as pieces. So each is drawn as the
 * same piece lying level, or as one on a slope that is very nearly as steep,
 * which is then tilted to where it belongs: many pieces share a model like
 * that, and hardly any has to be made while somebody works on the ground.
 */

/** The kind of piece whose model it is, and how that is tilted, if at all. */
interface Lying {
  of: string;
  fit?: THREE.Matrix4;
}

/** What has curves is made anew for every millimetre that it climbs: tilted further than that it would no longer meet the next piece without a step. */
const STEP = 1;

/** Takes a piece so that its far end gets so much higher, and everything between the ends in proportion. */
function tilt({ paths: [path] }: PieceDef, gain: number): THREE.Matrix4 {
  const [a, b] = [0, path.len].map((s) => pathPoseAt(path, s));
  const [dx, dy] = [b.x - a.x, b.y - a.y];
  const steep = gain / (dx * dx + dy * dy);
  return new THREE.Matrix4().set(1, 0, 0, 0, dx * steep, 1, -dy * steep, -(a.x * dx + a.y * dy) * steep, 0, 0, 1, 0, 0, 0, 0, 1);
}

function lyingAs(def: PieceDef, rough: boolean): Lying {
  const { rise = 0 } = def;
  if (!rise) return { of: def.id };
  const flat = levelForm(def);
  const isStraight = flat.paths.every(({ bends }) => bends.every(({ k }) => !k));
  const near = rough || isStraight ? 0 : Math.round(rise / STEP) * STEP;
  const rest = rise - near;
  return { of: near ? climbing(flat, flat.paths[0].a, near).id : flat.id, ...(Math.abs(rest) > 1e-4 && { fit: tilt(flat, rest) }) };
}

const [known, roughly] = [new WeakMap<PieceDef, Lying>(), new WeakMap<PieceDef, Lying>()];

/** How a kind of piece lies. `rough`: as the one that is level in any case, which is a little off where it bends. */
export function lying(id: string, rough = false): Lying {
  const def = getDef(id);
  const all = rough ? roughly : known;
  let one = all.get(def);
  if (!one) all.set(def, (one = lyingAs(def, rough)));
  return one;
}

/** What a piece looks like, and until there is a model of that, what it looks like roughly. */
export function trackLook(id: string, rough = false): Pick<Placed, 'model' | 'fit' | 'meanwhile'> {
  const { of, fit } = lying(id, rough);
  const level = lying(id, true);
  return { model: trackModel(of).model, fit, ...(level.of !== of && { meanwhile: { model: trackModel(level.of).model, fit: level.fit } }) };
}

/** All of a piece in one colour, for one that is picked out or held. `name` says what that is for. */
export function tinted(name: string, id: string, colour: Model['material']): Pick<Placed, 'model' | 'fit'> {
  const { of, fit } = lying(id);
  return { model: markOf(`${name} ${of}`, () => trackModel(of).shape, colour), fit };
}
