import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { modelNow } from '../../app/own/known';
import type { KeptSolid, Lamp, OwnModel, OwnPart, Role } from '../../core/own/model';
import { type TrainType, driveOf, plainModel, roleOf, trainType } from '../../data/trains';
import { box, solidMesh } from '../drawing/build';
import { INK, paint } from '../drawing/ink';
import { Later } from '../drawing/later';
import { STOCK, type Stack } from '../trains';
import { type BogieStyle, lens } from '../trains/kit';
import type { Stock } from '../trains/stock';
import { lensesOf, modelOf, sheetOf } from './solid';

/**
 * How the trains are built that players have brought along. What there is no
 * model of comes from the type of ours that they are like: what runs under
 * them, and how often their chimneys puff.
 */

/** What the trucks have that nobody can find a frame for. */
const PLAIN: BogieStyle = { base: 14, wheel: 2.9, frame: 'cast' };

/** One solid of a truck, which is thrown away and made again like any other model. */
const later = (kept: KeptSolid | null): Later | null => kept && new Later(() => modelOf(kept, null, true));

/** The trucks that a model has itself: the first, the last, and then those between them. */
function foundUnder(name: string, { trucks }: OwnPart): BogieStyle[] {
  const styles = trucks.map(({ axles, wheel, frame, pair }, i): BogieStyle => ({
    base: axles[0] - axles[axles.length - 1],
    axles,
    wheel,
    frame: 'none',
    made: { key: `${name}:${i}`, frame: later(frame), pair: later(pair) },
  }));
  return [styles[0], styles[styles.length - 1], ...styles.slice(1, -1)];
}

/** Those under the vehicle of ours in the same place of the train that has two of them. */
function oursUnder(like: TrainType, role: Role): BogieStyle[] {
  const units = like.units(like.cars.usual);
  const kinds = [...new Set((role === 'middle' ? units.slice(1) : units).map(({ model }) => plainModel(model)))];
  for (const kind of kinds) {
    const [front, rear] = STOCK[like.id].trucks(kind, like.liveries[0].id);
    if (front && rear && !front.shoes) return [front, rear];
  }
  return [PLAIN, PLAIN];
}

/** Where the top of a body is that somebody finds who comes down on it at `x`, no further to either side than a chimney may be. */
function topAt({ position }: KeptSolid, x: number, high: number): number {
  let top = 0;
  for (let i = 0; i < position.length; i += 3) if (Math.abs(position[i] - x) < 4 && Math.abs(position[i + 2]) < 4) top = Math.max(top, position[i + 1]);
  // a long flat roof has no corners there
  return top > 0.6 * high ? top : high;
}

/** Where the chimney of a steam engine is: the highest that there is in front of its boiler. */
function chimneyOf({ position }: KeptSolid, long: number): Stack['at'] {
  let best: Stack['at'] = [0.35 * long, 0, 0];
  for (let i = 0; i < position.length; i += 3) {
    const [x, y, z] = [position[i], position[i + 1], position[i + 2]];
    if (x > 0.12 * long && x < 0.47 * long && Math.abs(z) < 2.5 && y > best[1] + 0.05) best = [x, y, 0];
  }
  return best;
}

/** What comes out of an engine, as it does out of the one that it is like. */
function stacksOf(like: TrainType, { body, size: [long, wide, high] }: OwnPart): Stack[] {
  const [first] = like.units(like.cars.usual);
  const theirs = STOCK[like.id].stacks?.(plainModel(first.model)) ?? [];
  const beat = theirs.find(({ kind }) => kind === 'steam')?.beat;
  if (beat) {
    const at = chimneyOf(body, long);
    return [{ kind: 'steam', at, beat }, ...[-1, 1].map((side): Stack => ({ kind: 'cocks', at: [at[0], 3, side * (wide / 2 - 0.5)] }))];
  }
  if (!driveOf(like).diesel) return [];
  return theirs.map((stack) => {
    const x = (stack.at[0] * long) / first.length;
    return { ...stack, at: [x, topAt(body, x, high), 0] };
  });
}

/** All that is needed of a train of its own once its bodies are there. */
interface Kept {
  /** What it has been made of: another one takes its place when it has been changed. */
  edition: string;
  under: Partial<Record<Role, (BogieStyle | null)[]>>;
  /** Where a vehicle rolls over the joints of the rails that nothing runs under by itself. */
  rolls: Partial<Record<Role, number[]>>;
  stacks: Stack[];
}
const kept = new Map<string, Kept>();

/** Something of each part that there is of a train. */
const ofEach = <T>({ parts }: OwnModel, make: (part: OwnPart, role: Role) => T): Partial<Record<Role, T>> =>
  Object.fromEntries(Object.entries(parts).map(([role, part]) => [role, make(part, role as Role)]));

function keptOf(type: TrainType): Kept | null {
  const { id, like: likeId, liveries: [{ id: edition }] } = type;
  const known = kept.get(id);
  if (known?.edition === edition) return known;
  const model = modelNow(id);
  if (!model) return null;
  const like = trainType(likeId!);
  const mine = {
    edition,
    under: ofEach(model, (part, role) => (part.ride === 'found' ? foundUnder(`${id}:${edition}:${role}`, part) : part.ride === 'ours' ? oursUnder(like, role) : [null, null])),
    rolls: ofEach(model, ({ ride, ends, size: [long] }) => (ride === 'whole' ? [(0.5 - ends) * long, (ends - 0.5) * long] : [])),
    stacks: stacksOf(like, model.parts.head!),
  };
  kept.set(id, mine);
  return mine;
}

/** A lamp that nobody sees before it is lit, for each of these. */
function lensed(name: 'head' | 'tail', lamps: readonly Lamp[], way: 1 | -1): THREE.Mesh[] {
  if (!lamps.length) return [];
  const shapes = lensesOf(lamps, way);
  const all = mergeGeometries(shapes);
  for (const shape of shapes) shape.dispose();
  return [lens(way > 0 ? name : `rear-${name}`, all, true)];
}

/** Somebody has taken the file away while the train was on the table: a block as large as it was. */
function lost(type: TrainType, kind: string): THREE.Mesh {
  const unit = type.units(type.cars.max).find(({ model }) => model === kind);
  const geometry = box(unit?.length ?? 120, 16, unit?.width ?? 18, 0, 13, 0);
  const { count } = geometry.attributes.position;
  const [coat] = new Uint32Array(Uint8Array.from(paint('#b9ad94')).buffer);
  geometry.setAttribute('paint', new THREE.BufferAttribute(new Uint8Array(new Uint32Array(count).fill(coat).buffer), 4, true));
  return solidMesh(geometry, INK);
}

/** How a type is built that somebody has brought along. All of its model has to have been read before its bodies are asked for. */
export const ownStock = (type: TrainType): Stock => ({
  body(kind) {
    const role = roleOf(kind)!;
    const part = modelNow(type.id)?.parts[role];
    const group = new THREE.Group();
    if (!part) return group.add(lost(type, kind));
    const { sheet, lamps } = part;
    // what is kept to be shown from near by is the picture as it was packed, and that is all
    const whole = sheet && { ...sheet, small: new Uint8Array(0) };
    const { geometry, material } = modelOf(part.body, sheet && sheetOf(sheet, () => whole), true);
    group.add(solidMesh(geometry, material));
    for (const name of ['head', 'tail'] as const) for (const mesh of [...lensed(name, lamps.front, 1), ...lensed(name, lamps.rear, -1)]) group.add(mesh);
    return group;
  },
  trucks: (kind) => keptOf(type)?.under[roleOf(kind)!] ?? [null, null],
  axles: (kind) => keptOf(type)?.rolls[roleOf(kind)!] ?? [],
  stacks: (kind) => (roleOf(kind) === 'head' ? (keptOf(type)?.stacks ?? []) : []),
});
