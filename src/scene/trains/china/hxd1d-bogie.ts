import type * as THREE from 'three';
import { type Assembly, box, rod } from '../../drawing/build';
import { paint } from '../../drawing/ink';
import { type BogieStyle, M, slabUp } from '../kit';
import { CASTING, CREAM, HOSE, IRON } from './hxd1d-paint';
import type { Line } from './hxd1d-shape';
import { type Place, pipe, tubes } from './modern';
import { type Spot, coil } from './shaoshan';

/** The bogies of the HXD1D: three axles each, the frame outside the wheels, rods from it to the axles. */
const BEAM = paint('#5f6062');
const COVER = paint('#83837f');
const SOOT = paint('#565b5e');
/** The radius of the wheels, and where the axles are in the front bogie. */
const WHEEL = 3.906;
const AXLES = [12.97, -0.47, -12.97];
const TRUCK = { base: 25.94, wheel: WHEEL, frame: 'none', wheels: ['#c0bbb0', '#8b8077', '#4f4b45'] } as const;

export const BOGIE_HXD1D: BogieStyle = { ...TRUCK, axles: AXLES, own: (kit) => truck(kit, 1) };
/** The rear one is the front one turned round. */
export const REAR_HXD1D: BogieStyle = { ...TRUCK, axles: [12.97, 0.47, -12.97], own: (kit) => truck(kit, -1) };

/** The casting round an axle, from the axle as (x, y): wings for two springs, and an arm that runs down towards the cab. */
const AXLE_BOX: Line = [
  [3.05, 4.32], [3.05, 4.02], [2.3, 3.75], [1.75, 3], [1.35, 2.15], [0.7, 2.15], [0.6, 2.75], [-0.6, 2.85], [-1.4, 3.25], [-2.2, 3.85], [-3.05, 4.05], [-3.05, 4.32],
];
/** The posts under the frame to which the axle boxes are tied: from their middle, as (x, y). */
const POST: Line = [[-1.9, 5.6], [-1.15, 4.6], [-0.95, 3.35], [0.85, 3.35], [1.1, 4.6], [1.9, 5.6]];

/** The bogie of three axles, x towards its own cab for `way` 1. The frame lies outside the wheels, over two springs beside every axle. */
function truck(kit: Assembly, way: 1 | -1): void {
  for (const s of [-1, 1]) {
    const at: Place = (x, y, z) => [way * x, y, s * z];
    const upright = (line: Line, x: number, half: number, z: number): THREE.BufferGeometry => slabUp(line.map(([dx, y]) => [way * (x + dx), y] as const), half, s * z);
    kit.add(BEAM, upright([[-17.6, 7.35], [-18.3, 6.8], [-18.3, 5.75], [18.3, 5.75], [18.3, 6.8], [17.6, 7.35]], 0, 0.45, 6.5), box(36.6, 0.18, 1.6, 0, 5.66, s * 6.75));
    for (const axle of AXLES) axleBox(kit, way, axle, s);
    // the posts, and the rods from them to the axles
    for (const [x, ...bushes] of [[7, 9.7], [-6.3, -3.9, -8.7]]) {
      kit.add(BEAM, upright(POST, x, 0.5, 6.85));
      for (const bush of bushes) {
        const to = Math.sign(bush - x);
        kit.add(CASTING, box(2.4, 0.55, 0.45, ...at(bush + to * 0.6, 3.95, 7.1)), rod(0.46, 0.8, 'z', ...at(bush - to * 0.5, 3.95, 7.15), 12));
      }
    }
    dampers(kit, at);
    pipes(kit, at);
  }
  kit.add(M.grille, box(35.5, 1.7, 9, 0, 6.2, 0));
  kit.add(M.dark, ...[9, 3.5, -9].map((x) => rod(2, 8.6, 'z', way * x, 4.1, 0, 16)), ...[17.6, -17.6].map((x) => box(1.3, 1.2, 12.4, x, 6.4, 0)));
  // the backs of the wheels are dark within their rims
  kit.add(SOOT, ...AXLES.flatMap((x) => [-1, 1].map((s) => rod(2.87, 0.1, 'z', way * x, WHEEL, s * 4.42, 20))));
}

function axleBox(kit: Assembly, way: number, x: number, s: number): void {
  const [axle, isMiddle] = [way * x, x === AXLES[1]];
  // the wheel is dark inside the disc of its brake; what shows that it turns stands out from this
  kit.add(SOOT, rod(2.42, 0.1, 'z', axle, WHEEL, s * 5.495, 24));
  kit.add(CASTING, slabUp(AXLE_BOX.map(([dx, y]) => [axle + way * dx, y] as const), 0.35, s * 7), rod(1, 1.5, 'z', axle, WHEEL, s * 7.3, 16));
  kit.add(COVER, rod(isMiddle ? 0.86 : 0.76, 0.25, 'z', axle, WHEEL, s * 8.15, 16));
  if (isMiddle) kit.add(COVER, rod(0.6, 0.8, 'z', axle, WHEEL, s * 8.6, 14));
  for (const e of [-1, 1]) coil(kit, axle + e * 2.05, s * 6.95, 4.32, 5.58, 1);
}

/** Upright dampers beside the outer axles, one that lies against an arm of the body, and one aslant that holds the body upright. */
function dampers(kit: Assembly, at: Place): void {
  for (const x of [12.75, -13.2]) {
    const [there, , z] = at(x, 0, 7.95);
    kit.add(HOSE, rod(0.46, 1.5, 'y', there, 6.4, z, 12)).add(COVER, rod(0.49, 0.3, 'y', there, 6.75, z, 12));
    kit.add(CASTING, rod(0.24, 0.6, 'y', there, 5.4, z, 8), box(1.5, 0.35, 1.1, ...at(x, 5, 7.6)));
  }
  kit.add(COVER, rod(0.45, 3.7, 'x', ...at(3, 6.5, 8.5), 12)).add(IRON, rod(0.2, 1.4, 'x', ...at(0.6, 6.5, 8.5), 8), box(0.5, 0.7, 2, ...at(5.1, 6.5, 7.7)));
  kit.add(COVER, ...tubes([at(-7, 6.75, 8.6), at(-6.65, 4.95, 8.35)], 0.42)).add(CASTING, ...tubes([at(-6.65, 4.95, 8.35), at(-6.35, 3.75, 8.1)], 0.36), box(1.1, 0.4, 1.4, ...at(-6.3, 3.6, 7.6)), box(0.4, 0.8, 1.6, ...at(-7.05, 6.9, 7.9)));
}

/** Grease for the flanges of the first wheels, sand for the last ones, and cables that hang in loops from the body to the axles. */
function pipes(kit: Assembly, at: Place): void {
  kit.add(COVER, rod(0.48, 1.6, 'y', ...at(7, 2.7, 6.9), 12), box(1.7, 0.9, 1.3, ...at(6.95, 1.75, 6.6))).add(CASTING, box(0.9, 0.5, 0.8, ...at(7.1, 1.15, 6.4)));
  kit.add(COVER, ...tubes([at(-18.1, 5.7, 6.9), at(-18.1, 3, 6.9), at(-17.6, 1.9, 6.7)], 0.36)).add(CASTING, box(1.9, 1.1, 0.5, ...at(-16.9, 1.8, 6.4)));
  kit.add(CASTING, ...tubes([at(18, 5.7, 6.6), at(18, 3.2, 6.6), at(17, 1.6, 6.3)], 0.24));
  const cable = (...line: Spot[]): void => { kit.add(CREAM, ...pipe(line.map((p) => at(...p)), 0.15)); };
  cable([-5.1, 5.8, 9.1], [-4.4, 3.6, 9.1], [-3.2, 2.35, 9], [-1.9, 2.2, 8.9], [-0.8, 3.1, 8.6]);
  cable([9.2, 5.8, 9.1], [9.6, 3.7, 9], [10.6, 2.4, 8.7], [11.7, 2.35, 8.4], [12.6, 3.2, 8.1]);
  cable([9.3, 5.8, 9.1], [9.3, 3, 8.6], [8.6, 2, 7.9], [7.6, 1.8, 7.2]);
  cable([-15.7, 5.9, 9.1], [-15.5, 4.3, 8.9], [-14.7, 3.6, 8.5], [-13.5, 3.8, 8.2]);
}
