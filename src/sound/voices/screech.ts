import { clamp } from '../../core/math';
import type { Endless } from '../recordings';
import type { Doing } from './doing';
import { Hiss, type Part, Reel, type Way } from './nodes';

/**
 * What blocks of iron do to the wheels of a steam engine when it brakes hard:
 * they catch and slip many times a second, and the tyres ring with it. They
 * ring at pitches of their own, which have nothing to do with how fast the
 * wheels turn. If they went down with the speed, it would be an electric motor.
 */

/** Braking as hard as this part of the hardest it can is done without a sound, and from the second on nothing makes it louder. */
const [BITES, HARDEST] = [0.45, 0.8];
/** How loud it is at its loudest. */
const LOUD = 0.34;
/** It is this much softer at the speed, in km/h, at which it is softest. The slower the wheels, the louder they scream. */
const [SOFTER, FAST] = [0.6, 110];

/** How hard the blocks bite, from 0 to 1. Gentle braking does not count, nor what there is left of the speed just before it stands. */
export const biteOf = ({ kmh, effort }: Pick<Doing, 'kmh' | 'effort'>): number => clamp((-effort - BITES) / (HARDEST - BITES), 0, 1) * clamp(kmh / 3, 0, 1);

/** How much of it is heard at this speed. */
export const screamOf = (kmh: number): number => 1 - SOFTER * clamp(kmh / FAST, 0, 1);

export class Screech implements Part {
  private readonly made: Hiss;
  private reel: Reel | null = null;
  /** It takes a moment to come and to go. */
  private bite = 0;

  constructor(
    private readonly way: Way,
    /** A recording of it, as soon as there is one. */
    private readonly own: () => Endless | null = () => null,
  ) {
    this.made = new Hiss(way, 'squeal');
  }

  step(doing: Doing, now: number): void {
    const wanted = biteOf(doing);
    this.bite += (wanted - this.bite) * (1 - Math.exp(-doing.dt / (wanted > this.bite ? 0.2 : 0.09)));
    if (this.bite < 0.01) this.bite = 0;
    const loud = LOUD * this.bite * screamOf(doing.kmh);
    const own = this.own();
    if (own && loud) this.reel ??= new Reel(this.way, own);
    this.reel?.play(loud, now);
    this.made.play({ loud: this.reel ? 0 : loud, bright: 12000 }, now);
  }

  stop(): void {
    this.reel?.stop();
    this.made.stop();
  }
}
