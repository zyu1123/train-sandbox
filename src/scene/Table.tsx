import { useThree } from '@react-three/fiber';
import { useEffect, useLayoutEffect, useMemo } from 'react';
import * as THREE from 'three';
import { useStore } from '../app/store';
import { depthOf, widthOf } from '../core/board';
import { HIGHEST } from '../core/terrain/field';
import { PAINT } from './drawing/look';
import { usePace } from './drawing/pacing';
import { GRADES } from './drawing/quality';
import { sun } from './drawing/sun';
import { BOARD_THICKNESS, sheetPlane } from './ground';
import { Terrain } from './terrain/Terrain';

/** What everything stands on, and the light that falls on it. */

/** Where the light comes from, seen from the middle of the table: over the left shoulder, as a draughtsman has it. */
const FROM = new THREE.Vector3(-1250, 2100, 1500);
/** The tallest houses. */
const TALL = 220;
/** Millimetres to a pixel of the shadows, at the least: they are less sharp on a very large table, or where not much can be done. */
const GRAIN = 0.93;

/** The light on the table. Its shadows take in the whole of it, and no more. */
export function Light() {
  const board = useStore((s) => s.layout.board);
  const hilly = useStore((s) => !!s.layout.terrain);
  const most = usePace((s) => GRADES[s.step.grade].shadows);
  const invalidate = useThree((s) => s.invalidate);
  const light = useMemo(sun, []);
  useEffect(() => () => light.dispose(), [light]);

  useLayoutEffect(() => {
    const [width, depth] = [widthOf(board), depthOf(board)];
    const middle = new THREE.Vector3(board.west + width / 2, 0, -board.south - depth / 2);
    light.target.position.copy(middle);
    light.position.copy(middle).add(FROM);
    light.target.updateMatrixWorld();
    // the corners of the table as the light sees them, in the plane that it falls on squarely
    const right = new THREE.Vector3(0, 1, 0).cross(FROM).normalize();
    const up = FROM.clone().cross(right).normalize();
    const reach = (axis: THREE.Vector3): number => (Math.abs(axis.x) * width + Math.abs(axis.z) * depth) / 2 + 60;
    const [across, low] = [reach(right), reach(up)];
    // what stands on the table reaches further up from there, but nothing reaches further down
    const high = low + up.y * (TALL + (hilly ? HIGHEST : 0));
    const grain = Math.max(GRAIN, (2 * across) / most, (low + high) / most);
    const { camera, mapSize } = light.shadow;
    mapSize.set(Math.ceil((2 * across) / grain), Math.ceil((low + high) / grain));
    Object.assign(camera, { left: -across, right: across, top: high, bottom: -low, near: 100, far: 7000 });
    camera.updateProjectionMatrix();
    light.shadow.normalBias = (1.2 * grain) / GRAIN;
    invalidate();
  }, [board, hilly, most, light, invalidate]);

  return (
    <>
      <primitive object={light} />
      <primitive object={light.target} />
    </>
  );
}

export function Table() {
  const sheet = useMemo(() => sheetPlane(PAINT.sheet), []);
  return (
    <>
      <Terrain />
      <primitive object={sheet} position-y={-BOARD_THICKNESS} />
    </>
  );
}
