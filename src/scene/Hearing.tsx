import { useFrame, useThree } from '@react-three/fiber';
import { useEffect } from 'react';
import * as THREE from 'three';
import { useStore, isAboard } from '../app/store';
import { leanIn, listen, openSound } from '../sound';
import { running } from './fleet/running';

const right = new THREE.Vector3();

/** A place or a direction in the scene, as the table has it. */
const onTable = ({ x, y, z }: THREE.Vector3) => ({ x, y: -z, z: y });

/** Tells the sounds in every frame where the viewer is and what the trains do. */
export function Hearing() {
  const get = useThree((s) => s.get);
  // now is the best time for it: the graphics card is busy with the shaders, and nothing is to be seen yet
  useEffect(() => {
    const soon = window.setTimeout(openSound);
    return () => window.clearTimeout(soon);
  }, []);
  // after the trains and the camera have moved, and before anything is drawn
  useFrame(({ camera }) => {
    const { seat, chosen } = useStore.getState();
    const eyes = onTable(camera.position);
    const target = (get().controls as { target?: THREE.Vector3 } | null)?.target;
    const aboard = isAboard(seat) ? chosen : null;
    right.setFromMatrixColumn(camera.matrixWorld, 0);
    listen({ ears: { at: aboard === null && target ? leanIn(eyes, onTable(target)) : eyes, right: onTable(right) }, aboard, trains: running });
  }, -0.5);
  return null;
}
