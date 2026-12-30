import type { Diesel } from '../../data/trains';
import { type Endless, Knob } from '../mixer';
import { type Dice, dice } from '../tape';
import type { Doing } from './doing';
import { Bank, type Part, type Way, peaking } from './nodes';

/** A diesel engine: how fast it runs, how hard it has to work, and the wave that its cylinders make one after the other. */

/** Above this part of its highest speed a train with a fluid drive is coupled to its engines, which then turn as its wheels do. */
const COUPLED = 0.46;
/** Seconds that it takes to come up to speed, and to come down again. */
const UP = 0.45;
const DOWN = 0.8;

export class Engine {
  /** How fast it runs: 0 when it idles, and 1 at its hardest. */
  revs = 0;
  /** How hard it works, from 0 to 1. */
  load = 0;

  constructor(private readonly diesel: Diesel) {}

  /** Turns a second. */
  get turning(): number {
    const [idle, full] = this.diesel.revs;
    return (idle + (full - idle) * this.revs) / 60;
  }

  /** What is wanted of it. */
  private aim({ pace, asked, effort }: Doing): number {
    if (effort <= 0.03 || !asked) return 0;
    if (this.diesel.through === 'generator') return asked * (0.45 + 0.55 * Math.min(1, 1.6 * effort));
    return pace < COUPLED ? 0.7 + 0.25 * asked : 0.35 + 0.6 * ((pace - COUPLED) / (1 - COUPLED));
  }

  step(doing: Doing): void {
    const { dt, effort, asked } = doing;
    const aim = this.aim(doing);
    this.revs += (aim - this.revs) * (1 - Math.exp(-dt / (aim > this.revs ? UP : DOWN)));
    const load = asked ? Math.max(0, Math.min(1, effort)) : 0;
    this.load += (load - this.load) * (1 - Math.exp(-dt / 0.2));
  }
}

/** A wave as the audio takes it: how much there is of every multiple of its frequency. */
interface Wave {
  real: Float32Array<ArrayBuffer>;
  imag: Float32Array<ArrayBuffer>;
}

/** Up to this multiple, which is more than twenty beats of the cylinders to a wave. */
const MULTIPLES = 256;
/** How much one cylinder may differ from the others: in when it fires, as a part of the way to the next one, and in how hard. */
const LATE = 0.16;
const WEAK = 0.75;

/**
 * What comes out of the exhaust while every cylinder fires once, in two turns
 * of the engine. If all of them were alike there would be nothing but the beat
 * of the cylinders; it is the small differences that make it rumble.
 */
export function firing(cylinders: number, roll: Dice): Wave {
  const wave: Wave = { real: new Float32Array(MULTIPLES), imag: new Float32Array(MULTIPLES) };
  for (let c = 0; c < cylinders; c++) {
    const when = (2 * Math.PI * (c + LATE * (2 * roll() - 1))) / cylinders;
    const hard = 1 + WEAK * (2 * roll() - 1);
    for (let k = 1; k < MULTIPLES; k++) {
      // one blow is over well before the next one, and has little in it that is sharp
      const loud = hard / (1 + (k / (1.9 * cylinders)) ** 2);
      wave.real[k] += loud * Math.cos(k * when);
      wave.imag[k] -= loud * Math.sin(k * when);
    }
  }
  return wave;
}

/** No engine runs quite as fast as the one beside it. */
const APART = 1.009;
/** What turns in the fluid between an engine and the wheels whines at so many times the speed of the engine: measured on a キハ58. */
const FLUID = [13.6, 15.7];

/** The engines of a train, all of them together. */
export class Engines implements Part {
  private readonly engine: Engine;
  private readonly cylinders: { osc: OscillatorNode; knob: Knob }[];
  private readonly noise: Endless;
  private readonly loud: Knob;
  private readonly rough: Knob;
  private readonly open: Knob;
  private readonly whine: Bank;

  constructor(
    private readonly diesel: Diesel,
    way: Way,
  ) {
    const { mixer } = way;
    const { ctx } = mixer;
    this.engine = new Engine(diesel);

    // the blows go through a pipe and a silencer, which let the low ones pass
    const pipe = ctx.createBiquadFilter();
    pipe.type = 'lowpass';
    pipe.Q.value = 0.9;
    const loud = ctx.createGain();
    loud.gain.value = 0;
    pipe.connect(peaking(ctx, 118, 1.3, 5)).connect(peaking(ctx, 265, 1.4, 4)).connect(loud).connect(way.in);

    // and every one of them is heard as a knock from the engine itself, too
    const iron = ctx.createBiquadFilter();
    iron.type = 'bandpass';
    iron.frequency.value = 1150;
    iron.Q.value = 0.45;
    this.noise = mixer.loop('noise', iron);
    const knocking = ctx.createGain();
    knocking.gain.value = 0;
    const rough = ctx.createGain();
    rough.gain.value = 0;
    iron.connect(knocking).connect(rough).connect(way.in);

    this.cylinders = Array.from({ length: 2 }, (_, i) => {
      const osc = ctx.createOscillator();
      osc.setPeriodicWave(wave(ctx, firing(diesel.cylinders, dice(71 + i))));
      osc.connect(pipe);
      osc.connect(knocking.gain);
      osc.start();
      return { osc, knob: new Knob(osc.frequency, 0.03) };
    });
    this.loud = new Knob(loud.gain, 0.05);
    this.rough = new Knob(rough.gain, 0.05);
    this.open = new Knob(pipe.frequency, 0.05);
    this.whine = new Bank(ctx, 1 + FLUID.length, way.in);
  }

  step(doing: Doing, now: number): void {
    const { engine, diesel } = this;
    engine.step(doing);
    const { revs, load, turning } = engine;
    // once in two turns every cylinder has had its turn
    this.cylinders.forEach(({ knob }, i) => knob.turn((turning / 2) * (i ? APART : 1), now));
    this.loud.turn(0.22 + 0.17 * revs + 0.42 * load, now);
    this.rough.turn(0.044 + 0.035 * revs + 0.044 * load, now);
    this.open.turn(230 + 160 * revs + 320 * load, now);
    const turbo = { hz: 1500 + 3900 * revs ** 1.4, loud: diesel.turbo ? 0.012 * revs * (0.3 + 0.7 * load) : 0 };
    const fluid = diesel.through === 'fluid' ? 0.2 * revs * (0.25 + 0.75 * load) : 0;
    this.whine.play([turbo, ...FLUID.map((times, i) => ({ hz: times * turning, loud: fluid / (1 + 0.6 * i) }))], now);
  }

  stop(): void {
    for (const { osc } of this.cylinders) osc.stop();
    this.noise.stop();
    this.whine.stop();
  }
}

const wave = (ctx: BaseAudioContext, { real, imag }: Wave): PeriodicWave => ctx.createPeriodicWave(real, imag);
