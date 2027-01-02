import * as THREE from 'three';
import type { Light } from './beams';
import type { Placed } from './crowd';
import { placeAt } from './look';

const holder = new THREE.Object3D();

/** The light of a lamp that stands on the table as one of a crowd, and that looks `ahead` in its own frame. */
export function lightAt({ pose, fit }: Pick<Placed, 'pose' | 'fit'>, hue: string, ahead: THREE.Vector3): Light {
  placeAt(holder, pose);
  holder.updateMatrix();
  const { matrix } = holder;
  if (fit) matrix.multiply(fit);
  return { at: new THREE.Vector3().setFromMatrixPosition(matrix), way: ahead.clone().transformDirection(matrix), hue };
}
