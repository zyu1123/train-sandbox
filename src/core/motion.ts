import { DEG, clamp, normAngle } from './math';
import type { CarPose, CarSpec } from './train';

/**
 * What a train does besides following the track: its couplings open and close,
 * and its bodies rock, lean in curves and nod when it starts and stops. All of
 * it is small, and all of it dies away once the train stands.
 */

/** How a kind of train rides. The angles are degrees. */
export interface Manner {
  /** How far a body rocks to either side at full speed. */
  sway: number;
  /** How far it leans in a tight curve at full speed: outwards, or inwards if this is negative. */
  lean: number;
  /** How far it nods at its hardest braking. */
  nod: number;
  /** Play in the couplings, in millimetres. */
  slack: number;
}

/** What a car that is neither pulled nor pushed loses in speed, in millimetres a second every second. */
const DRAG = 25;
/** How fast a coupling closes that is further open than there is play for, or the other way round, in millimetres a second: so much at least, and so much more for every millimetre. */
const [SETTLING, HASTE] = [1, 4];
/** Times the curvature, how much of the full lean a curve calls for: all of it below this radius. */
const TIGHT = 400;

/** Something that swings about the place it wants to be in before it comes to rest there. */
interface Spring {
  at: number;
  speed: number;
}

/** Longer than this at once, in seconds, and a spring would swing further and further instead of coming to rest. */
const LONGEST_STEP = 0.05;

/** Move a spring on, with `beat` its swings a second and `damping` how soon they die away: 1 is without any. Returns whether it still moves. */
function swing(spring: Spring, aim: number, beat: number, damping: number, seconds: number): boolean {
  const stiff = 2 * Math.PI * beat;
  const steps = Math.ceil(seconds / LONGEST_STEP);
  const dt = seconds / steps;
  for (let i = 0; i < steps; i++) {
    spring.speed += ((aim - spring.at) * stiff ** 2 - 2 * damping * stiff * spring.speed) * dt;
    spring.at += spring.speed * dt;
  }
  if (Math.abs(aim - spring.at) > 1e-4 || Math.abs(spring.speed) > 1e-3) return true;
  spring.at = aim;
  spring.speed = 0;
  return false;
}

/** How a train rides at the moment. Made anew for every train, and moved on a little every frame. */
export class Ride {
  /** How much nearer than usual each car is to the one ahead of it. */
  readonly closed: number[];
  /** How far each body leans to the right, in radians, for somebody facing the way the train faces. */
  readonly leans: number[];
  /** How far the bodies point up at the front, in radians. */
  pitch = 0;

  private readonly speeds: number[];
  private readonly tips: Spring[];
  private readonly nodding: Spring = { at: 0, speed: 0 };

  /** `leaning` is how far each car leans, where they are not all alike. */
  constructor(
    private readonly cars: CarSpec[],
    private readonly manner: Manner,
    private readonly leaning = cars.map(() => manner.lean),
  ) {
    this.closed = cars.map(() => 0);
    this.leans = cars.map(() => 0);
    this.speeds = cars.map(() => 0);
    this.tips = cars.map(() => ({ at: 0, speed: 0 }));
  }

  /** Whatever is coupled to the first so many cars is still `open` millimetres too far behind them, or too near if that is less than nothing. */
  part(cars: number, open: number): void {
    if (cars && cars < this.closed.length) this.closed[cars] = -open;
  }

  /**
   * The couplings after `dt` seconds with the first car going at `speed`. The
   * others roll by themselves until a coupling is taut or has no room left, so
   * they start one after the other, and run up on each other when it brakes.
   * There is no play in them if they are all to be `taut`. Returns whether any
   * of them is still finding its place.
   */
  couple(speed: number, dt: number, taut = false): boolean {
    const { slack } = this.manner;
    let ahead = speed;
    let loose = false;
    for (let i = 1; i < this.cars.length; i++) {
      // an engine and its tender are held together by a bar
      const play = taut || this.cars[i - 1].gap !== undefined ? 0 : slack;
      let own = this.speeds[i];
      own -= clamp(own, -DRAG * dt, DRAG * dt);
      const was = this.closed[i];
      const closed = was + (own - ahead) * dt;
      const back = (SETTLING + HASTE * Math.abs(was)) * dt;
      this.closed[i] = clamp(closed, Math.min(was + back, 0), Math.max(was - back, play));
      if (this.closed[i] !== closed) own = ahead;
      if (own !== ahead || this.closed[i] < 0 || this.closed[i] > play) loose = true;
      this.speeds[i] = own;
      ahead = own;
    }
    return loose;
  }

  /**
   * How the bodies stand after `dt` seconds. `pace` is the speed as a part of
   * the highest one, `push` how fast it is changing as a part of the hardest
   * braking, and `clock` the way the train has come, as the seconds that would
   * take at full speed. Returns whether they are still moving by themselves.
   */
  rock(poses: CarPose[], pace: number, push: number, clock: number, dt: number): boolean {
    const { sway, nod } = this.manner;
    let moving = swing(this.nodding, nod * DEG * clamp(push, -1, 1), 1.6, 0.32, dt);
    this.pitch = this.nodding.at;
    poses.forEach(({ bogies: [lead, trail] }, i) => {
      const bend = normAngle(lead.h - trail.h) / Math.hypot(lead.x - trail.x, lead.y - trail.y); // to the left
      const aim = this.leaning[i] * DEG * pace ** 2 * clamp(bend * TIGHT, -1, 1);
      if (swing(this.tips[i], aim, 1.3, 0.5, dt)) moving = true;
      const phase = 2 * Math.PI * clock;
      const rocking = 0.6 * Math.sin(phase / 1.13 + 2.4 * i) + 0.4 * Math.sin(phase / 0.71 + 1.7 * i);
      this.leans[i] = this.tips[i].at + sway * DEG * Math.abs(pace) * rocking;
    });
    return moving;
  }
}
