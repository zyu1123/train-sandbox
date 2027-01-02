import type { Doing } from './doing';
import { Hiss, type Part, type Way } from './nodes';

/** What is heard when a train stops and when it sets off again: its brakes, its doors, and the machine that makes the air for both. */

/** Doors that air moves, or motors that ring a bell before. Goods trains have none, and the coaches of old have theirs moved by hand. */
export type Doors = 'air' | 'chime' | null;

/** Seconds after the train has come to a stand that its doors open, and that they close again. */
const OPEN = 0.9;
const CLOSE = 9.5;
/** Seconds after which the machine for the air starts, and for which it runs. */
const PUMP = 2.4;
const PUMPING = 7;
/** How loud it is, and how bright: it stands under the floor or behind a wall, and nobody is to start at it. The old one knocks. It takes so many seconds to get going, and to run down. */
const [SCREW, KNOCKS, RUN_UP] = [{ loud: 0.03, bright: 1100 }, { loud: 0.055, bright: 1800 }, 1.6];

export class Stops implements Part {
  /** Whether there is a platform to get out on. */
  platform = false;
  private open = false;
  private pumping = 0;
  private runs = 0;
  private braked = false;
  private readonly pump: Hiss;

  constructor(
    private readonly way: Way,
    private readonly doors: Doors,
    private readonly old: boolean,
    /** Steam engines have a pump of their own. */
    private readonly pumps = true,
  ) {
    this.pump = new Hiss(way, old ? 'compressor' : 'screw');
  }

  private move(open: boolean, hurried = false): void {
    if (this.open === open || !this.doors) return;
    this.open = open;
    const air = this.doors === 'air' || hurried;
    this.way.play(open ? (air ? 'airOpen' : 'chimeOpen') : air ? 'airClose' : 'chimeClose', { gain: 0.42 });
  }

  step({ dt, going, standing, effort }: Doing, now: number): void {
    const { way } = this;
    const passed = (seconds: number): boolean => standing >= seconds && standing - dt < seconds;

    if (going && going <= dt) {
      way.play('release', { gain: 0.3 });
      // whoever is not in yet has to wait for the next one
      this.move(false, true);
      this.pumping = 0;
    }
    // the driver lets the air into the brakes, and in the end some of it out again
    const braking = effort < -0.3;
    if (braking && !this.braked) way.play('breath', { gain: 0.17 });
    this.braked = braking || (this.braked && effort < -0.05);
    if (standing && standing <= dt) way.play('breath', { gain: 0.32 });

    if (passed(OPEN) && this.platform) this.move(true);
    if (passed(CLOSE)) this.move(false);
    if (passed(PUMP) && this.pumps && Math.random() < 0.75) this.pumping = PUMPING * (0.6 + 0.8 * Math.random());
    this.pumping = Math.max(0, this.pumping - dt);
    this.runs = this.pumping ? Math.min(1, this.runs + dt / RUN_UP) : Math.max(0, this.runs - dt / RUN_UP);
    const { loud, bright } = this.old ? KNOCKS : SCREW;
    this.pump.play({ loud: loud * this.runs, bright }, now);
  }

  stop(): void {
    this.pump.stop();
  }
}
