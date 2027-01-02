import { clamp } from '../../core/math';
import type { Doing } from './doing';
import { Bank, Hiss, type Noise, type Part, type Tone, type Way } from './nodes';

/** What wheels do on rails besides knocking at the joints, and the air that a train is pushed through. */

/** What rolls: most things at 60 km/h are half as loud as they are at 95. */
export const rollingOf = ({ kmh }: Doing): Noise => ({ loud: 0.2 * Math.min((kmh / 100) ** 1.5, 2), bright: 260 + 1500 * Math.min(kmh / 100, 2) ** 0.8 });

/** The air is not heard until a train is fast. */
export const windOf = ({ kmh }: Doing): Noise => ({ loud: 0.34 * clamp((kmh - 90) / 230, 0, 1) ** 1.7, bright: 900 + 9 * kmh });

/** Fans that keep the motors, the transformer or the passengers cool: always a little, and more under load. */
const fansOf = ({ effort }: Doing, strong: number): Noise => ({ loud: strong * (0.35 + 0.65 * Math.abs(effort)), bright: 1700 });

/** Curves that are tighter than this, in millimetres of radius, may make the wheels sing. */
const TIGHT = 420;

/** How loud the flanges of the wheels may squeal in a curve, from 0 to 1. Neither a train that crawls does it nor one that flies. */
export function squealOf({ kmh }: Doing, bend: number): number {
  const slow = clamp((kmh - 8) / 14, 0, 1);
  const fast = clamp((95 - kmh) / 40, 0, 1);
  return slow * fast * clamp((bend * TIGHT - 1) / 0.5, 0, 1);
}

/** How loud the blocks sing that are pressed on to the wheels, just before the train stands. */
export function brakingOf({ kmh, effort }: Doing): number {
  if (effort >= -0.05 || !kmh) return 0;
  return clamp((30 - kmh) / 22, 0, 1) * clamp(kmh / 1.5, 0, 1) * Math.min(1, -1.4 * effort);
}

/** The rails squeal at these pitches, more or less, and the brakes at those. */
const FLANGE = [2210, 2870, 3640];
const BLOCKS = [1040, 2130, 3270];
/** Seconds from one fit of squealing to the next. */
const FIT = 0.34;

/** All that is heard of the wheels of a train for as long as they roll. */
export class Rolling implements Part {
  /** How tight the curve is that they are in, as one over its radius. */
  bend = 0;
  /** How much of the train is on a bridge of steel, from 0 to 1. */
  steel = 0;
  private readonly roll: Hiss;
  private readonly wind: Hiss;
  private readonly boom: Hiss;
  private readonly fans: Hiss;
  private readonly squeals: Bank;
  private readonly pitch = 0.94 + 0.12 * Math.random();
  private fit = { left: 0, loud: 0, which: 0 };

  /** `old` trains have blocks of iron that press on the wheels, and `cooling` is how strong the fans are. */
  constructor(
    way: Way,
    private readonly old: boolean,
    private readonly cooling: number,
    /** Its wheels and brakes ring at pitches that change with the speed. Under a steam engine that would sound like an electric motor, and there is the screech instead. */
    private readonly sings = true,
  ) {
    this.roll = new Hiss(way);
    this.wind = new Hiss(way, 'noise', 'bandpass', 0.5);
    this.boom = new Hiss(way, 'noise', 'bandpass', 1.6);
    this.fans = new Hiss(way, 'noise', 'bandpass', 0.4);
    this.squeals = new Bank(way.mixer.ctx, FLANGE.length + BLOCKS.length, way.in);
  }

  /** The flanges do not sing all the time, but in fits, and hardly ever at the same pitch. */
  private flanges(doing: Doing): Tone[] {
    const { fit } = this;
    if ((fit.left -= doing.dt) < 0) this.fit = { left: FIT * (0.5 + Math.random()), loud: Math.random() < 0.4 ? Math.random() : 0, which: Math.floor(3 * Math.random()) };
    const loud = 0.055 * squealOf(doing, this.bend) * this.fit.loud;
    return FLANGE.map((hz, i) => ({ hz: hz * this.pitch, loud: i === this.fit.which ? loud : 0.12 * loud }));
  }

  step(doing: Doing, now: number): void {
    const rolling = rollingOf(doing);
    this.roll.play(rolling, now);
    this.boom.play({ loud: 1.7 * rolling.loud * this.steel, bright: 165 }, now);
    this.wind.play(windOf(doing), now);
    this.fans.play(fansOf(doing, this.cooling), now);
    if (!this.sings) return;
    const pressed = brakingOf(doing) * (this.old ? 0.06 : 0.014);
    // the slower the wheels turn, the lower the blocks sing
    const blocks = BLOCKS.map((hz, i) => ({ hz: hz * this.pitch * (0.93 + 0.0025 * doing.kmh), loud: (pressed * [0.5, 1, 0.55][i]) }));
    this.squeals.play([...this.flanges(doing), ...blocks], now);
  }

  stop(): void {
    for (const part of [this.roll, this.wind, this.boom, this.fans, this.squeals]) part.stop();
  }
}
