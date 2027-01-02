import * as THREE from 'three';
import { type PlacedPiece, buildTopology } from '../../core/layout';
import { pose } from '../../core/math';
import { carPoses, consistLength, placeTrain } from '../../core/train';
import type { Role } from '../../core/own/model';
import { type TrainType, type Unit, doubled, roleOf, streamlined, trainType, wagonOf } from '../../data/trains';
import { type Row, leaderOf, unitsInRow } from '../../data/trains/row';
import { solidMesh } from '../drawing/build';
import { INK } from '../drawing/ink';
import { placeAt } from '../drawing/look';
import { prepare } from '../fleet/bodies';
import { TrainModel } from '../fleet/trainModel';
import { trackModel } from '../track/trackModel';
import { type Pause, type Sitting, usePicture } from './album';

/** Pictures of the trains for the shed: the very models that run on the table, each drawn once on a length of track. */

/** The front of the train from an angle, or a good part of it from the side. */
export type Pose = 'front' | 'side';

/** Size in CSS pixels, how much of the train to show, and which way the camera stands from it. */
const POSES: Record<Pose, { size: readonly [number, number]; length: (type: TrainType) => number; from: THREE.Vector3 }> = {
  front: { size: [138, 88], length: (type) => (streamlined(type) ? 128 : 84), from: new THREE.Vector3(-1.15, 0.42, 1) },
  side: { size: [580, 140], length: () => 320, from: new THREE.Vector3(-0.36, 0.24, 1) },
};

/** Six straights end to end, running to the left, with the front of the train on the fifth. */
const LINE: PlacedPiece[] = Array.from({ length: 6 }, (_, i) => ({ id: `t${i}`, def: 'S280', pose: pose(840 - 280 * i, 0, Math.PI) }));
const FRONT = { piece: 't4', path: 0, s: 100 };
const FRONT_X = 840 - 280 * 4 - FRONT.s;
const topo = buildTopology({ pieces: LINE });

/** The picture of a train, or null while it is being taken. A goods train is shown with its own `load`, if it is given, and one that somebody has coupled together as the `row` that it is. */
export function usePortrait(id: string, livery: string, view: Pose, load?: readonly string[], double?: boolean, row?: Row): string | null {
  return usePicture([id, livery, view, double ? 2 : 1, ...(row ?? load ?? [])].join(':'), () => {
    const type = trainType(id);
    const { size, length, from } = POSES[view];
    const span = length(type);
    // as many vehicles as are in the picture
    let room = span * 1.4;
    const all = row ? unitsInRow(row, type, livery) : type.units(type.cars.usual, load);
    const units = (double ? doubled(type, all) : all).filter(({ length: long, gap = type.gap }) => (room -= long + gap) > -long - gap);
    return { size, sit: () => sit(type, units, livery, span, from) };
  });
}

/** A wagon from an angle, as it is on the shelf, or straight from the side, as it stands in its train. */
export type WagonPose = 'shelf' | 'rake';

/** From the side they are all drawn to one scale, so that their pictures side by side make up a train: CSS pixels for a millimetre, and for the height of all of them. */
export const RAKE = { scale: 1.44, high: 66 };
const SIDE_ON = new THREE.Vector3(0, 0.2, 1);
const ANGLE = new THREE.Vector3(-0.72, 0.4, 1);

/** Room that is left free to the left and to the right of what a picture shows, together. */
const ASIDE = 10;

/**
 * The picture of one wagon by the name of its model, or of the engine with its
 * tender or other half if there is no such wagon. It is shown at half its
 * size, which makes the pen half as thick.
 */
export function useWagonPortrait(id: string, livery: string, model: string, view: WagonPose): string | null {
  const type = trainType(id);
  const wagon = type.goods && wagonOf(type.goods, model);
  return usePicture(`${wagon && !type.goods?.coaches ? id : `${id}:${livery}`}:${model}:${view}`, () => {
    const units = wagon ? [{ model, ...wagon.shape }] : [...(type.goods?.engine ?? type.units(type.cars.min))];
    const span = consistLength(units, type.gap);
    const size = view === 'shelf' ? ([264, 116] as const) : ([Math.round(span * RAKE.scale) + ASIDE, RAKE.high] as const);
    return { size, sit: () => sit(type, units, livery, span, view === 'shelf' ? ANGLE : SIDE_ON) };
  });
}

/** The picture of one block of a row, straight from the side, and how large it is on the page. */
export function useBlockPortrait(block: string): { picture: string | null; width: number; height: number } {
  const { type, livery } = leaderOf([block])!;
  const units = unitsInRow([block], type, livery);
  const span = consistLength(units, type.gap);
  const size = [Math.round(span * RAKE.scale) + ASIDE, RAKE.high] as const;
  const picture = usePicture(`${block}:block`, () => ({ size, sit: () => sit(type, units, livery, span, SIDE_ON) }));
  return { picture, width: (span * RAKE.scale) / 2 + ASIDE / 2, height: RAKE.high / 2 };
}

/** One vehicle from an angle, for whoever is at work on it. */
const ONE = { size: [580, 178] as const, from: new THREE.Vector3(-0.62, 0.32, 1) };

/** The picture of a part of a train that somebody brings along, by itself: its front is on the left. */
export function useOwnPortrait(id: string, livery: string, role: Role): string | null {
  return usePicture(`${id}:${livery}:${role}`, () => {
    const type = trainType(id);
    const all = type.units(type.cars.max);
    const unit = all.find(({ model, turned }) => roleOf(model) === role && !turned) ?? all[0];
    return { size: ONE.size, sit: () => sit(type, [unit], livery, unit.length, ONE.from) };
  });
}

function* sit(type: TrainType, units: Unit[], livery: string, span: number, from: THREE.Vector3): Generator<Pause, Sitting> {
  // in a picture as small as that nobody sees more of what is behind the windows than can be drawn on them
  yield* prepare(type, units, { livery }, true);

  const placed = placeTrain(topo, {}, FRONT, consistLength(units, type.gap));
  const train = new TrainModel(type, units, { livery }, true);
  if (placed) train.place(carPoses(topo, placed.train, units, type.gap));
  train.light(1);
  const model = new THREE.Group().add(train.group);
  for (const piece of LINE) {
    const track = solidMesh(trackModel('S280').model.geometry, INK);
    placeAt(track, piece.pose);
    model.add(track);
  }
  const corners = [FRONT_X, FRONT_X + span].flatMap((x) => [4, 33].flatMap((y) => [-10, 10].map((z) => new THREE.Vector3(x, y, z))));
  return { model, corners, from, clear: () => train.dispose() };
}
