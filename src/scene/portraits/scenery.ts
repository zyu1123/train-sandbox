import * as THREE from 'three';
import { type Pose, compose, pose } from '../../core/math';
import { PLATFORM_GAP, type SceneryDef, getSceneryDef } from '../../core/scenery';
import { isOwn } from '../../core/scenery/own';
import { solidMesh } from '../drawing/build';
import { Crowd } from '../drawing/crowd';
import { INK } from '../drawing/ink';
import { placeAt } from '../drawing/look';
import { isRead } from '../own/things';
import { sitterLook, variantsOf } from '../scenery/looks';
import { trackModel } from '../track/trackModel';
import { type Pause, type Sitting, usePicture } from './album';

/** Pictures of the scenery for the parts box: every look there is, on a sheet of paper, with the track that it belongs to. */

/** In CSS pixels. It is shown at half this size, which makes the pen half as thick. The large one is for whoever is at work on it. */
const [SIZE, LARGE] = [[156, 116], [580, 178]] as const;
/** With its front to the viewer. */
const STANDS = pose(0, 0, Math.PI);

/** The picture of one look of a kind, or null while it is being taken. */
export function useSceneryPortrait(kind: string, look: string, isLarge = false): string | null {
  return usePicture(`${kind}:${look}${isLarge ? ':large' : ''}`, () => ({ size: isLarge ? LARGE : SIZE, sit: () => sit(kind, look) }));
}

/** The track that runs through it, or along its front as it does along a platform, or on both sides: each a length of 280 mm. */
function rails({ through, trackside, footprint, island }: SceneryDef): Pose[] {
  if (through) return through.at.map((x) => pose(x, -140, Math.PI / 2));
  if (!trackside || footprint.shape !== 'rect') return [];
  const y = footprint.d / 2 + PLATFORM_GAP;
  return (island ? [y, -y] : [y]).map((at) => pose(-140, at));
}

/** From the left, and from higher up the flatter it is. */
function viewOf({ sort, height, footprint }: SceneryDef): THREE.Vector3 {
  if (sort === 'road' || sort === 'water' || sort === 'field') return new THREE.Vector3(-0.55, 1.05, 1);
  const wide = footprint.shape === 'rect' ? Math.max(footprint.w, footprint.d) : 2 * footprint.r;
  return new THREE.Vector3(-0.55, height > 1.5 * wide ? 0.42 : 0.62, 1);
}

function* sit(kind: string, look: string): Generator<Pause, Sitting> {
  while (isOwn(kind) && !isRead(kind)) yield 'waiting';
  const def = getSceneryDef(kind);
  const { model, fit, clear } = sitterLook({ kind, variant: variantsOf(kind).get(look) ?? 0, pose: STANDS });
  const { geometry } = model; // this is where it is made
  yield;
  const crowd = new Crowd();
  crowd.show([{ id: kind, model, fit, pose: STANDS }]);
  const group = new THREE.Group().add(crowd.group);
  for (const at of rails(def)) {
    const track = solidMesh(trackModel('S280').model.geometry, INK);
    placeAt(track, compose(STANDS, at));
    group.add(track);
  }
  if (!geometry.boundingBox) geometry.computeBoundingBox();
  const box = geometry.boundingBox!.clone();
  if (fit) box.applyMatrix4(fit);
  const { min, max } = box.applyMatrix4(new THREE.Matrix4().makeRotationY(Math.PI));
  const corners = [min.x, max.x].flatMap((x) => [Math.max(min.y, 0), max.y].flatMap((y) => [min.z, max.z].map((z) => new THREE.Vector3(x, y, z))));
  return {
    model: group,
    corners,
    from: viewOf(def),
    clear: () => {
      crowd.dispose();
      clear();
    },
  };
}
