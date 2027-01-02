import type * as THREE from 'three';
import { holds } from '../../core/board';
import type { Ground } from '../../core/terrain/ground';

/** So far above a hill the camera stays at least: what is nearer than its lens can see would leave a hole in the picture. Where the ground is level it may go as low as ever. */
const [ABOVE, LOWEST] = [60, 12];
/** Ground this near to the spot below it counts as well. */
const ROUND = [[0, 0], [45, 0], [32, 32], [0, 45], [-32, 32], [-45, 0], [-32, -32], [0, -45], [32, -32]] as const;

/** How much higher a camera has to be to stay above the table. Whoever looks level or upwards would be below it otherwise, as the camera goes round a spot that lies on it. */
export const offTable = (y: number): number => Math.max(LOWEST - y, 0);

/** How much higher a camera has to be than at such a spot of the scene, to be above the ground. */
export function overHills(ground: Ground, { x, y, z }: Readonly<Pick<THREE.Vector3, 'x' | 'y' | 'z'>>): number {
  if (ground.isLevel) return 0;
  let top = 0;
  for (const [dx, dy] of ROUND) if (holds(ground.table.board, x + dx, dy - z)) top = Math.max(top, ground.at(x + dx, dy - z));
  return top > 0 ? Math.max(top + Math.min(ABOVE, LOWEST + top) - y, 0) : 0;
}
