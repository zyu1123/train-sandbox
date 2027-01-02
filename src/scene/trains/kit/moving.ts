import * as THREE from 'three';

/**
 * What moves on a body by itself: the pantographs, which are raised and
 * lowered, and the wipers. Each part that turns is a mesh of its own that
 * stands on its pivot, and what else one has to know for it is in `turn`.
 */

type Point = readonly [x: number, y: number];
type Spot = readonly [x: number, y: number, z: number];

/** Which way a train goes: the pantograph that is further back is the one that is up. */
export type Way = 'ahead' | 'back';

/** The joints of a pantograph with a single arm while it is up, and where the end of its upper arm is when it is down. */
export interface Joints {
  shaft: Point;
  knee: Point;
  tip: Point;
  down: Point;
  /** The thin rod that lifts the upper arm: where its foot is, and where it takes hold of that. */
  rod?: { foot: Spot; holds: Spot; thick: number };
}

/** Where the end of the upper arm comes down, at that height, once the lower one leans no more than by `angle` degrees. */
export function downOf({ shaft: [sx, sy], knee: [kx, ky], tip: [tx, ty] }: Omit<Joints, 'down'>, angle: number, high: number): Point {
  const [lower, upper] = [Math.hypot(kx - sx, ky - sy), Math.hypot(tx - kx, ty - ky)];
  const a = (angle * Math.PI) / 180;
  const [x, y] = [sx + Math.sign(kx - sx) * lower * Math.cos(a), sy + lower * Math.sin(a)];
  return [x + Math.sign(tx - kx) * Math.sqrt(Math.max(upper ** 2 - (high - y) ** 2, 0)), high];
}

/** The knee, if the two arms are that long: on the same side of the line from the shaft to the tip as `like` says. */
function kneeOf([sx, sy]: Point, [tx, ty]: Point, lower: number, upper: number, side: number): Point {
  const [dx, dy] = [tx - sx, ty - sy];
  const far = Math.max(Math.hypot(dx, dy), 1e-6);
  const span = Math.min(Math.max(far, Math.abs(lower - upper) + 1e-4), lower + upper - 1e-4);
  const along = (lower ** 2 - upper ** 2 + span ** 2) / (2 * span);
  const off = side * Math.sqrt(Math.max(lower ** 2 - along ** 2, 0));
  return [sx + (along * dx - off * dy) / far, sy + (along * dy + off * dx) / far];
}

/** One pantograph on a body. */
export class Arm {
  /** How far it is up, from 0 to 1. */
  private part = 1;
  private readonly at: Record<string, { mesh: THREE.Mesh; from: THREE.Vector3; turn: readonly number[] }> = {};

  constructor(readonly way: Way, meshes: readonly THREE.Mesh[]) {
    for (const mesh of meshes) this.at[mesh.name.split('-')[2].replace('2', '')] = { mesh, from: mesh.position.clone(), turn: (mesh.userData.turn ?? []) as number[] };
  }

  /** Bring it into the position that is so much of the way up. */
  put(part: number): void {
    this.part = part;
    const { lower, upper, head, rod } = this.at;
    const [s, k, t] = [lower.from, upper.from, head.from];
    const tip: Point = [head.turn[0] + (t.x - head.turn[0]) * part, head.turn[1] + (t.y - head.turn[1]) * part];
    const side = Math.sign((t.x - s.x) * (k.y - s.y) - (t.y - s.y) * (k.x - s.x));
    const [x, y] = kneeOf([s.x, s.y], tip, Math.hypot(k.x - s.x, k.y - s.y), Math.hypot(t.x - k.x, t.y - k.y), side);
    const turned = Math.atan2(tip[1] - y, tip[0] - x) - Math.atan2(t.y - k.y, t.x - k.x);
    lower.mesh.rotation.z = Math.atan2(y - s.y, x - s.x) - Math.atan2(k.y - s.y, k.x - s.x);
    upper.mesh.position.set(x, y, k.z);
    upper.mesh.rotation.z = turned;
    head.mesh.position.set(tip[0], tip[1], t.z);
    if (!rod) return;
    const [hx, hy] = [rod.turn[0] - k.x, rod.turn[1] - k.y];
    const [dx, dy] = [x + hx * Math.cos(turned) - hy * Math.sin(turned) - rod.from.x, y + hx * Math.sin(turned) + hy * Math.cos(turned) - rod.from.y];
    rod.mesh.rotation.z = Math.atan2(dy, dx);
    rod.mesh.scale.x = Math.hypot(dx, dy);
  }

  get up(): number {
    return this.part;
  }
}

/** All the pantographs on these bodies that can move. */
export const armsOn = (bodies: readonly THREE.Object3D[]): Arm[] =>
  bodies.flatMap(({ children }) => (['ahead', 'back'] as const).flatMap((way) => [false, true].flatMap((second) => {
    const meshes = children.filter((child): child is THREE.Mesh => child instanceof THREE.Mesh && child.name.startsWith(`arm-${way}-`) && child.name.endsWith('2') === second);
    return meshes.length ? [new Arm(way, meshes)] : [];
  })));

/** Seconds that one takes to come up, and to go down. */
const [UP, DOWN] = [1.3, 1.3];

/** The pantographs of a train. The one for the new way comes up while the other one goes down. */
export class Arms {
  private readonly arms: Arm[];
  private readonly parts: number[];
  private way: Way = 'ahead';

  constructor(bodies: readonly THREE.Object3D[]) {
    this.arms = armsOn(bodies);
    this.parts = this.arms.map(() => 0);
  }

  /** Say which way the train goes. Where there are none for the way back, the same ones stay up. At `once` they are there without any time going by. */
  turn(ahead: boolean, once: boolean): void {
    this.way = ahead || !this.arms.some(({ way }) => way === 'back') ? 'ahead' : 'back';
    if (once) this.arms.forEach((arm, i) => arm.put((this.parts[i] = Number(arm.way === this.way))));
  }

  /** Time goes by. Returns whether any of them is still on its way. */
  step(dt: number): boolean {
    let moves = false;
    this.arms.forEach((arm, i) => {
      const isUp = arm.way === this.way;
      if (this.parts[i] === Number(isUp)) return;
      moves = true;
      const part = (this.parts[i] = Math.min(Math.max(this.parts[i] + (isUp ? dt / UP : -dt / DOWN), 0), 1));
      // it comes up with a swing and slows down before it touches the wire
      arm.put(part * part * (3 - 2 * part));
    });
    return moves;
  }
}

/** Seconds that a wiper takes to go over the glass and back, and how long it rests after that: in the rain, and in the snow. */
const SWEEP = 1.5;
const REST = { rain: 0.9, snow: 2.4 };
const WIPER = 'wiper';
const axis = new THREE.Vector3();
const turn = new THREE.Quaternion();

/** The wipers on one end of an engine, or of all of it. */
export class Wipers {
  private readonly meshes: THREE.Mesh[] = [];
  private time = 0;

  constructor(bodies: readonly THREE.Object3D[]) {
    for (const body of bodies) body.traverse((one) => one instanceof THREE.Mesh && one.name.startsWith(WIPER) && this.meshes.push(one));
  }

  get any(): boolean {
    return !!this.meshes.length;
  }

  /** Whether they are on their way over the glass. */
  get busy(): boolean {
    return this.time > 0;
  }

  /** Time goes by. They finish what they have begun before they stop. Returns whether any of them has moved. */
  step(falls: 'rain' | 'snow' | null, dt: number): boolean {
    if (!this.any || (!falls && !this.time)) return false;
    const before = this.time;
    this.time += dt;
    if (this.time >= SWEEP + (falls ? REST[falls] : 0)) this.time = falls ? this.time % (SWEEP + REST[falls]) : 0;
    if (!falls && this.time >= SWEEP) this.time = 0;
    if (before >= SWEEP && this.time >= SWEEP) return false;
    const part = this.time < SWEEP ? 0.5 - 0.5 * Math.cos((2 * Math.PI * this.time) / SWEEP) : 0;
    for (const mesh of this.meshes) {
      const [x, y, z, by, ...arm] = mesh.userData.turn as number[];
      turn.setFromAxisAngle(axis.set(x, y, z), by * part);
      if (!arm.length) {
        mesh.quaternion.copy(turn);
        continue;
      }
      // this blade stays upright: it only goes where the end of its arm is
      const { from } = (mesh.userData.from ??= { from: mesh.position.toArray() }) as { from: number[] };
      const [ax, ay, az] = arm;
      mesh.position.set(ax, ay, az).applyQuaternion(turn);
      mesh.position.x += from[0] - ax;
      mesh.position.y += from[1] - ay;
      mesh.position.z += from[2] - az;
    }
    return true;
  }
}
