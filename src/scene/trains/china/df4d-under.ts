import * as THREE from 'three';
import { box, rod } from '../../drawing/build';
import { paint } from '../../drawing/ink';
import { Car, M, slabUp } from '../kit';
import { type Look } from './df4d-shape';
import { TRUE, type Tank, airTank, sandbox, tank } from './qishuyan';
import { type Point, trued } from './shell';

/** What hangs under the floor of the fast DF4D, after 3004 and 3307: a smaller tank with other doors, and brackets that fit its trucks. The slower ones have all that from the DF4B. */

/** How far off the middle the trucks turn. */
const PIVOT = 37.5;

const TANK: Omit<Tank, 'coat'> = {
  long: 23.8, foot: 1.5, low: 3.6, high: 7.28, top: 7.42,
  doors: [[0.012, 0.155], [0.166, 0.302], [0.313, 0.452], [0.548, 0.687], [0.698, 0.834], [0.845, 0.988]],
  gauge: [0.5, 2.7], hole: [0.5, 0.95], lid: '#8b9298', dial: true, words: true,
};

/** Over a truck: the bracket to lift the engine by with its ring, the one of the damper against yawing, and the step below the door of the cab. */
function brackets(kit: Car, p: Look, s: number, e: number): void {
  const coat = paint(p.apron);
  const X = (v: number): number => e * (PIVOT + v);
  const sheet = (line: Point[], a0: number, a1: number) => slabUp(line.map(([v, h]): Point => [X(v), h]), (a1 - a0) / 2, (s * (a0 + a1)) / 2);
  kit.add(coat, sheet([[4.65, 7.6], [4.65, 6.4], [1.9, 6.1], [1.3, 4.75], [-1.3, 4.75], [-3.2, 6.5], [-3.2, 7.6]], 8.95, 9.65));
  kit.add(coat, sheet([[1.1, 4.8], [0.4, 3.75], [-0.45, 3.75], [-1.2, 4.8]], 9.2, 9.45), sheet([[-6.7, 7.6], [-6.7, 6.2], [-7.7, 6], [-7.7, 7.6]], 9.1, 9.5));
  kit.add(paint('#8f3a35'), rod(0.58, 0.12, 'z', X(0), 6.8, s * 9.68, 18)).add(M.grille, rod(0.42, 0.14, 'z', X(0), 6.8, s * 9.7, 16));
  kit.add(coat, box(2.4, 0.14, 1.5, X(15.6), 2.85, s * 8.7), ...[14.5, 16.7].map((v) => box(0.16, 4.8, 0.3, X(v), 5.2, s * 8.2)));
}

export function fastFloor(kit: Car, p: Look): void {
  const coat = paint(p.apron);
  const low = new Car();
  for (const s of [1, -1]) {
    tank(low, { ...TANK, coat: p.apron }, 0, s);
    for (const x of [13.95, -14.4]) airTank(low, coat, x, 4.77, 1.93, s);
    for (const e of [1, -1]) {
      brackets(kit, p, s, e);
      sandbox(low, coat, e * (PIVOT - 19.95), 2.2, s, e * (PIVOT - 16.4));
      sandbox(low, coat, e * (PIVOT + 17.6), 1.6, s, e * (PIVOT + 15.2));
    }
  }
  kit.include(trued(low, TRUE), new THREE.Matrix4());
}
