import * as THREE from 'three';
import type { Smoke } from './smoke';
import type { TrainModel } from './trainModel';

/** What the engine is doing, which decides what comes out of it. */
export interface Work {
  /** Millimetres the train has come in all, and how fast it goes. */
  travelled: number;
  speed: number;
  /** How hard it pulls, as a part of the hardest it can. Below zero it brakes. */
  effort: number;
}

/** Part of the train's own speed that goes with what it lets out. */
const CARRIED = 0.35;
/** Beats a second beyond which they are no longer told apart. */
const MOST_BEATS = 22;
/** Cylinder cocks are open while the train is slower than this. */
const COCKS_OPEN = 34;
/** Seconds between two puffs of what does not come in beats. Those of a diesel have to run into each other. */
const COCKS_EVERY = 0.09;
const FUMES_EVERY = 0.05;
/** The longest that fumes are in the air, and as many puffs of them as one train may have there at once. */
const FUMES_LAST = 1.8;
const MOST_FUMES = 180;

const mouth = new THREE.Vector3();
const speed = new THREE.Vector3();
const ahead = new THREE.Vector3();
const aside = new THREE.Vector3();

/** Lets smoke out of a train's chimneys as it works. */
export class Exhaust {
  private wait = 0;

  constructor(
    private readonly train: TrainModel,
    private readonly smoke: Smoke,
    /** How far the train had come before. */
    private before: number,
  ) {}

  /** What comes out in `dt` seconds. */
  step(work: Work, dt: number): void {
    const { stacks } = this.train;
    const { travelled, effort } = work;
    const pace = Math.abs(work.speed);
    const from = this.before;
    this.before = travelled;
    if (!stacks.length || !pace || effort < -0.02) return;
    this.wait -= dt;
    const due = this.wait <= 0;
    // the more exhausts there are, the less often each of them can have its turn, but on the whole just as often as that, however many pictures there are
    if (due) this.wait = Math.max(this.wait, -dt) + (stacks[0].kind === 'diesel' ? Math.max(FUMES_EVERY, (stacks.length * FUMES_LAST) / MOST_FUMES) : COCKS_EVERY);

    for (const { vehicle, kind, at, beat = 7.3, thick } of stacks) {
      const body = this.train.bodyOf(vehicle);
      body.updateMatrix();
      mouth.set(...at).applyMatrix4(body.matrix);
      ahead.setFromMatrixColumn(body.matrix, 0).multiplyScalar(work.speed * CARRIED * (this.train.isTurned(vehicle) ? -1 : 1));
      if (kind === 'steam') {
        // one puff to every beat of the cylinders, or to every other one and so on as they come closer together
        const every = beat * Math.ceil(pace / (beat * MOST_BEATS));
        if (Math.floor(from / every) === Math.floor(travelled / every)) continue;
        speed.set((Math.random() - 0.5) * 12, 34 + 30 * Math.max(effort, 0) * (0.7 + 0.6 * Math.random()), (Math.random() - 0.5) * 12).add(ahead);
        this.smoke.puff(effort > 0.35 ? 'smoke' : 'steam', mouth, speed, 0.65 + 0.35 * Math.max(effort, 0));
      } else if (due && kind === 'cocks' && pace < COCKS_OPEN && effort > 0) {
        aside.setFromMatrixColumn(body.matrix, 2).multiplyScalar(Math.sign(at[2]) * (22 + 18 * Math.random()));
        speed.copy(ahead).multiplyScalar(2.4).add(aside);
        speed.y = 3;
        this.smoke.puff('steam', mouth, speed, 0.45, 0.5);
      } else if (due && kind === 'diesel' && effort > 0.25) {
        speed.set((Math.random() - 0.5) * 9, 30 + 42 * effort, (Math.random() - 0.5) * 9).addScaledVector(ahead, 1.8);
        this.smoke.puff('fumes', mouth, speed, 0.6 + 0.6 * effort * Math.random(), 1, thick);
      }
    }
  }
}
