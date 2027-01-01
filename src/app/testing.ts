import { buildTopology } from '../core/layout';
import { compose, pose } from '../core/math';
import type { SampleTrain, Stage } from '../core/samples/kit';
import { PASSING, clearWay, trackUnder } from '../core/traffic';
import { type CarPose, carPoses, poseOnRoute } from '../core/train';
import { trainType } from '../data/trains';
import { sim, unitsOf } from './fleet';
import { stepSim } from './sim';
import { useStore } from './store';
import { setTable } from './store/table';

/** What the tests that drive trains have in common. The app itself has no use for any of it. */

const s = () => useStore.getState();
export const moving = (id: number) => sim.get(id)!;
/** Seconds from one step to the next. */
export const DT = 1 / 30;

/** Numbers from 0 to 1 that come as they like, but every time the same ones after the same seed. */
export const seeded = (seed: number) => (): number => {
  seed = (seed + 0x6d2b79f5) >>> 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

/** Put up a table of one's own, with trains standing on it. */
export function lay(stage: Stage, trains: SampleTrain[]): void {
  const table = setTable({ id: 'own', name: '', about: '', build: () => ({ layout: stage.layout, trains }) });
  useStore.setState({ ...table, aspects: {}, closed: [], waiting: {}, toast: null, past: [], future: [] });
}

/** Take all the signals off the table, so that the trains go by nothing but each other. */
export function withoutSignals(): void {
  const { layout } = s();
  const bare = { ...layout, scenery: layout.scenery.filter(({ kind }) => !kind.startsWith('signal')) };
  useStore.setState({ layout: bare, topo: buildTopology(bare), held: [], aspects: {} });
}

/** Set a train going, or stop it. It is the one at the controls from then on. */
export function drive(id: number, throttle: number, direction: 1 | -1 = 1): void {
  s().chooseTrain(id);
  s().setDirection(direction);
  s().setThrottle(throttle);
}

/** Let time pass until something is so, and say how many seconds it took. */
export function until(so: () => boolean, most = 120, watch: () => void = () => undefined): number {
  for (let time = 0; time < most; time += DT) {
    if (so()) return time;
    stepSim(DT);
    watch();
  }
  throw new Error(`it did not happen in ${most} s`);
}

export function pass(seconds: number, watch?: () => void): void {
  let steps = 0;
  until(() => steps++ >= seconds / DT, seconds + 1, watch);
}

export const front = (id: number) => poseOnRoute(s().topo, moving(id).at.route, moving(id).at.front);
export const rear = (id: number) => poseOnRoute(s().topo, moving(id).at.route, moving(id).at.front - moving(id).at.length);

/** The least distance from the middle of the track under one train to that under another. It is measured only up to what trains need to pass. */
export function between(a: number, b: number): number {
  const under = (id: number) => trackUnder(s().topo, moving(id).at);
  return clearWay(under(a), [{ id: b, track: under(b) }]).by === null ? PASSING : 0;
}

/** The corners of a vehicle on the table. */
function corners({ body }: CarPose, length: number, width: number): [number, number][] {
  return [[1, 1], [1, -1], [-1, -1], [-1, 1]].map(([x, y]) => {
    const p = compose(body, pose((x * length) / 2, (y * width) / 2));
    return [p.x, p.y];
  });
}

/** Do two rectangles have ground in common? Not if there is a line between them, and then one along a side of either will do. */
function overlap(a: [number, number][], b: [number, number][]): boolean {
  for (const box of [a, b]) {
    for (const i of [0, 1]) {
      const [nx, ny] = [box[i + 1][0] - box[i][0], box[i + 1][1] - box[i][1]];
      const [p, q] = [a, b].map((r) => r.map(([x, y]) => x * nx + y * ny));
      if (Math.max(...p) <= Math.min(...q) || Math.max(...q) <= Math.min(...p)) return false;
    }
  }
  return true;
}

/** No vehicle is as high as this, from the rails to its pantograph. */
const TALLEST = 38;

/** Which trains touch each other and where, or null if none do. */
export function touching(): string | null {
  const { topo, trains } = s();
  const cars = trains.map(({ id, spec }) => {
    const units = unitsOf(spec);
    const poses = carPoses(topo, moving(id).at, units, trainType(spec.type).gap);
    return poses.map((car, i) => ({ id, x: car.body.x, y: car.body.y, z: car.body.z, box: corners(car, units[i].length, units[i].width) }));
  });
  for (let i = 0; i < cars.length; i++) {
    for (const a of cars[i]) {
      for (const b of cars.slice(i + 1).flat()) {
        // one that crosses a bridge is nowhere near the one that passes under it
        if (Math.abs(a.z - b.z) > TALLEST) continue;
        if (Math.hypot(a.x - b.x, a.y - b.y) < 190 && overlap(a.box, b.box)) return `${a.id} and ${b.id} at ${a.x.toFixed(0)}, ${a.y.toFixed(0)}`;
      }
    }
  }
  return null;
}
