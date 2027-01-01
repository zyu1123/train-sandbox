import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { tableSeen, useStore } from '../../app/store';
import { grainAt } from '../camera/framing';
import { strengthOf, symbols } from './symbols';

/** A symbol points to a spot so many millimetres further on. */
const AHEAD = 12;

const [foot, further] = [new THREE.Vector3(), new THREE.Vector3()];
/** To half a pixel, or they tremble. */
const near = (v: number): number => Math.round(v * 2) / 2;

/** Keeps the symbol of every signal at its foot, lying the way that the trains go which it is for. */
export function SymbolMover() {
  // once the camera is where it will be
  useFrame(({ camera, size }) => {
    if (!symbols.size) return;
    camera.updateMatrixWorld();
    for (const { id, pose } of tableSeen(useStore.getState()).topo.signals) {
      const symbol = symbols.get(id);
      if (!symbol) continue;
      foot.set(pose.x, pose.z, -pose.y);
      const strength = strengthOf(grainAt(camera as THREE.PerspectiveCamera, foot, size.height));
      // its lamps look at the trains that come
      further.set(pose.x - AHEAD * Math.cos(pose.h), pose.z, -pose.y + AHEAD * Math.sin(pose.h)).project(camera);
      foot.project(camera);
      const inside = strength > 0 && Math.abs(foot.x) < 1 && Math.abs(foot.y) < 1 && Math.abs(foot.z) < 1;
      symbol.style.visibility = inside ? 'visible' : 'hidden';
      if (!inside) continue;
      const [x, y] = [((foot.x + 1) / 2) * size.width, ((1 - foot.y) / 2) * size.height];
      const turn = Math.atan2((foot.y - further.y) * size.height, (further.x - foot.x) * size.width);
      symbol.style.opacity = strength.toFixed(2);
      symbol.style.transform = `translate(${near(x)}px, ${near(y)}px) rotate(${turn.toFixed(2)}rad)`;
    }
  });
  return null;
}
