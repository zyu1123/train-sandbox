import { clamp } from '../../core/math';
import type { Doing } from './doing';
import type { Endless, Recordings } from '../recordings';
import { Hiss, type Part, type Way } from './nodes';

/** A steam engine: a beat for every time that one of its cylinders empties itself, four of them to a turn of the driving wheels. */

/** The valves are never set so well that the four beats would be alike. */
const UNEVEN = [1, 0.8, 0.92, 0.76];
/** Millimetres a second below which the cocks of the cylinders are open, to let the water out. The steam is seen there as well. */
const COCKS_OPEN = 34;
/** Seconds from one beat to the next above which they are long ones, and below which they are short. */
const SLOW = 0.55;
const FAST = 0.2;
/** Seconds from one stroke of the pump to the next, how many of them there are when much air has been used, and how many now and then. */
const STROKE = 0.68;
const REFILL = 14;
const TOP_UP = 3;

/** The beats that a train has come over in its last step: which of the four each of them was, and when it came, as a part of the step. */
export function beatsOf(travelled: number, moved: number, beat: number): { which: number; when: number }[] {
  if (!moved) return [];
  const [from, to] = [(travelled - moved) / beat, travelled / beat];
  const beats: { which: number; when: number }[] = [];
  const add = (n: number): number => beats.push({ which: ((n % 4) + 4) % 4, when: (n - from) / (to - from) });
  if (to > from) for (let n = Math.floor(from) + 1; n <= to; n++) add(n);
  else for (let n = Math.ceil(from) - 1; n >= to; n--) add(n);
  return beats;
}

/**
 * From so many seconds between two beats on they begin to run into each other,
 * and below the second they have done so. At that rate nobody hears beats any
 * more but a tone, which would rise with the speed as that of an electric
 * motor does. In a real engine no two beats come quite when they should, nor
 * sound alike, and there is a roar of steam instead.
 */
const [MERGE, ROAR] = [0.17, 0.06];
/** How far they stray from their time then, as a part of the time between two of them, how much softer each of them is, and how loud the roar is. */
const [STRAY, SOFTER, ROARS] = [0.45, 0.5, 0.2];
/** How much they have run into each other, from 0 to 1. */
export const mergedAt = (every: number): number => clamp((MERGE - every) / (MERGE - ROAR), 0, 1);

export class Steaming implements Part {
  private readonly boiler: Hiss;
  /** Seconds until the pump for the brakes has its next stroke, and how many it has left before it rests. */
  private wait = 2;
  private strokes = TOP_UP;
  /** The hiss of the boiler if there is a recording of it, and which turn of the wheels is heard of those that have been recorded. */
  private hiss: { source: AudioBufferSourceNode; loud: GainNode } | null = null;
  private turn = 0;

  constructor(
    private readonly beat: number,
    private readonly way: Way,
    /** When something is to be heard that came so far through the step, on the clock of the audio. */
    private readonly at: (when: number) => number,
    private readonly own: Recordings | null = null,
  ) {
    this.boiler = new Hiss(way, 'steam');
  }

  step(doing: Doing, now: number): void {
    const { dt, moved, travelled, effort, pace, standing } = doing;
    const { way, beat } = this;
    if (this.own?.boiler) this.recorded(this.own.boiler).loud.gain.setTargetAtTime(0.12 + 0.1 * Math.max(effort, 0), now, 0.1);
    const speed = dt ? Math.abs(moved) / dt : 0;
    const every = beat / Math.max(speed, 1);
    const merged = this.own?.beats ? mergedAt(every) : 0;
    const roar = ROARS * merged * Math.max(effort, 0);
    this.boiler.play({ loud: roar + (this.hiss ? 0 : 0.022 + 0.03 * Math.max(effort, 0)), bright: roar ? 2600 : 9000 }, now);

    const { own } = this;
    for (const { which, when } of beatsOf(travelled, moved, beat)) {
      const at = this.at(when);
      // beside recorded steam the blows of the rods and of the pump, which are made here, would sound like a drum
      if (own?.beats && effort <= 0.02) continue;
      if (effort > 0.02) {
        const chuffs = own?.chuffs ?? [];
        // four beats belong together, but it need not be the same four every time
        if (which === 0) this.turn = Math.floor((Math.random() * chuffs.length) / 4);
        if (chuffs.length) {
          const stray = (by: number): number => merged * by * (2 * Math.random() - 1);
          const one = Math.random() < merged ? Math.floor(Math.random() * chuffs.length) : (4 * this.turn + which) % chuffs.length;
          way.sound(chuffs[one], { at: at + every * merged * STRAY * (1 + stray(1)), gain: (0.5 + 1.1 * effort) * (1 - SOFTER * merged) * (1 + stray(0.3)), rate: 1 + stray(0.08) });
        }
        else if (!own?.beats) way.play(every > SLOW ? 'slowBeat' : every > FAST ? 'beat' : 'fastBeat', { at, gain: UNEVEN[which] * (0.7 + 1.5 * effort) });
        if (speed < COCKS_OPEN) way.play('cock', { at, gain: 0.28 });
      } else if (which % 2 === 0) way.play('rods', { at, gain: 0.16 + 0.2 * pace });
    }

    if (own?.beats) return;
    // braking has taken much of the air
    if (standing && standing <= dt) this.strokes = REFILL;
    this.wait -= dt;
    if (this.wait > 0) return;
    way.play('pump', { gain: 0.24 });
    this.strokes--;
    this.wait = STROKE;
    if (this.strokes > 0) return;
    this.strokes = TOP_UP;
    this.wait = 5 + 9 * Math.random();
  }

  /** Have the recorded hiss go on for ever. */
  private recorded({ sound, from, to }: Endless): { source: AudioBufferSourceNode; loud: GainNode } {
    if (this.hiss) return this.hiss;
    const { ctx } = this.way.mixer;
    const source = Object.assign(ctx.createBufferSource(), { buffer: sound, loop: true, loopStart: from, loopEnd: to });
    const loud = ctx.createGain();
    loud.gain.value = 0;
    source.connect(loud).connect(this.way.in);
    source.start();
    return (this.hiss = { source, loud });
  }

  stop(): void {
    this.hiss?.source.stop();
    this.hiss?.loud.disconnect();
    this.boiler.stop();
  }
}
