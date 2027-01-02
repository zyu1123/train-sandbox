import type { Heard } from '../hearing';
import { type Endless, Knob, type Mixer, type Play, type Section } from '../mixer';
import type { LoopName, SoundName } from '../recipes';
import type { Endless as Round } from '../recordings';
import { Valve } from '../valve';
import type { Doing } from './doing';

/** What the voices of the trains are put together from. */

/** One of the pure tones that a sound is made of. */
export interface Tone {
  hz: number;
  loud: number;
}

/** A noise that goes on: how loud it is, as the root of its mean square, and the pitch above which there is little left of it. */
export interface Noise {
  loud: number;
  bright: number;
}

/** A part of what is heard of a train. It is told again and again what the train does. */
export interface Part {
  step(doing: Doing, now: number): void;
  stop(): void;
}

/**
 * Have a value looked at only every 128 samples, which is still some hundreds
 * of times a second. For each single one of them, all that follows from it
 * would have to be worked out anew, and that takes three to six times as long.
 */
const coarsely = (param: AudioParam): AudioParam => Object.assign(param, { automationRate: 'k-rate' as const });

/** The way that a sound takes from its place on the table to the listener. */
export class Way {
  /** What goes in here is heard from there. */
  readonly in: GainNode;
  private readonly last: StereoPannerNode;
  private readonly echo: GainNode;
  private readonly out: Valve;
  private readonly back: Valve;
  private readonly knobs: Record<'gain' | 'dull' | 'pan' | 'echo', Knob>;
  /** Until when there is something in there to be heard. */
  private until = Infinity;
  private isIdle = true;

  constructor(
    readonly mixer: Mixer,
    section: Section,
  ) {
    const { ctx } = mixer;
    this.in = ctx.createGain();
    this.in.gain.value = 0;
    const dull = ctx.createBiquadFilter();
    dull.type = 'lowpass';
    dull.Q.value = 0.5;
    this.last = ctx.createStereoPanner();
    this.echo = ctx.createGain();
    this.echo.gain.value = 0;
    this.in.connect(dull).connect(this.last);
    this.last.connect(this.echo);
    this.out = new Valve(this.last, mixer.bus(section));
    this.back = new Valve(this.echo, mixer.tunnel);
    this.knobs = { gain: new Knob(this.in.gain, 0.05), dull: new Knob(coarsely(dull.frequency), 0.05), pan: new Knob(coarsely(this.last.pan), 0.05), echo: new Knob(this.echo.gain, 0.1) };
  }

  /** There is something in there only now and then: from now on, and not after this. */
  lasts(until: number): void {
    this.until = until;
    this.out.let(this.mixer.now < until, this.mixer.now);
  }

  turn({ gain, dull, pan }: Heard, echo: number, now: number): void {
    const { knobs, isIdle } = this;
    this.isIdle = !this.out.let(now < this.until, now);
    if (this.isIdle) return;
    if (isIdle) for (const knob of Object.values(knobs)) knob.forget();
    knobs.gain.turn(gain, now);
    knobs.dull.turn(dull, now);
    knobs.pan.turn(pan, now);
    knobs.echo.turn(echo, now);
    if (this.back.let(echo > 0, now)) this.mixer.echoes(now);
  }

  /** Let it die away: nobody hears it any more when this has been closed a moment later. */
  fade(now: number): void {
    this.knobs.gain.turn(0, now);
  }

  /** Play something there that is over by itself. */
  play(name: SoundName, how?: Omit<Play, 'heard' | 'echo'>): void {
    this.mixer.play(name, this.in, how);
  }

  /** The same with a recording. */
  sound(made: AudioBuffer, how: Omit<Play, 'heard' | 'echo'>): void {
    this.mixer.sound(made, this.in, how);
  }

  close(): void {
    this.out.shut();
    this.back.shut();
  }
}

/** A pitch may glide by this part of itself. Anything more is a jump to another one. */
const GLIDE = 0.06;

/** So many pure tones, all of which can be turned to another pitch and loudness at any time. */
export class Bank implements Pick<Part, 'stop'> {
  private readonly voices: { osc: OscillatorNode; hz: number; loud: Knob; out: Valve }[];

  /** `shake` may be something that never lets their pitch come to rest, in hundredths of a semitone. */
  constructor(ctx: BaseAudioContext, count: number, out: AudioNode, shake?: AudioNode) {
    this.voices = Array.from({ length: count }, () => {
      const osc = ctx.createOscillator();
      coarsely(osc.frequency);
      shake?.connect(coarsely(osc.detune));
      const gain = ctx.createGain();
      gain.gain.value = 0;
      osc.connect(gain);
      osc.start();
      return { osc, hz: 0, loud: new Knob(gain.gain, 0.025), out: new Valve(gain, out) };
    });
  }

  /** Returns whether any of them is to be heard. */
  play(tones: readonly Tone[], now: number): boolean {
    let sounds = false;
    this.voices.forEach((voice, i) => {
      const { hz, loud } = tones[i];
      // below this there is nothing to be heard, and above it nothing that is pleasant
      const audible = hz > 18 && hz < 9000;
      voice.loud.turn(audible ? loud : 0, now);
      if (!voice.out.let(audible && loud > 0, now)) {
        voice.hz = 0;
        return;
      }
      sounds = true;
      if (!audible || Math.abs(hz - voice.hz) < 0.0004 * hz) return;
      const { frequency } = voice.osc;
      if (Math.abs(hz - voice.hz) > GLIDE * voice.hz) {
        frequency.cancelScheduledValues(now);
        frequency.setValueAtTime(hz, now);
      } else frequency.setTargetAtTime(hz, now, 0.012);
      voice.hz = hz;
    });
    return sounds;
  }

  stop(): void {
    for (const { osc } of this.voices) {
      osc.stop();
      osc.disconnect();
    }
  }
}

/** A noise that goes on all the time, as loud and as bright as it is wanted. It is not begun before it is to be heard for the first time. */
export class Hiss implements Pick<Part, 'stop'> {
  private source: Endless | null = null;
  private readonly filter: BiquadFilterNode;
  private readonly bright: Knob;
  private readonly loud: Knob;
  private readonly out: Valve;

  constructor(
    private readonly way: Pick<Way, 'mixer' | 'in'>,
    private readonly loop: LoopName = 'noise',
    kind: BiquadFilterType = 'lowpass',
    q = 0.6,
  ) {
    const { ctx } = way.mixer;
    const filter = (this.filter = ctx.createBiquadFilter());
    filter.type = kind;
    filter.Q.value = q;
    const gain = ctx.createGain();
    gain.gain.value = 0;
    filter.connect(gain);
    this.bright = new Knob(coarsely(filter.frequency), 0.05);
    this.loud = new Knob(gain.gain, 0.05);
    this.out = new Valve(gain, way.in);
  }

  play({ loud, bright }: Noise, now: number): void {
    if (loud) this.source ??= this.way.mixer.loop(this.loop, this.filter);
    this.loud.turn(loud, now);
    this.out.let(loud > 0, now);
    if (loud) this.bright.turn(bright, now);
  }

  stop(): void {
    this.source?.stop();
  }
}

/** How loud recordings are that go round and round, as the root of their mean square. */
const RECORDED = 0.16;

/** A recording that goes round and round, as loud as it is wanted. */
export class Reel implements Pick<Part, 'stop'> {
  private readonly source: AudioBufferSourceNode;
  private readonly loud: Knob;
  private readonly out: Valve;

  constructor(way: Pick<Way, 'mixer' | 'in'>, { sound, from, to }: Round) {
    const { ctx } = way.mixer;
    this.source = Object.assign(ctx.createBufferSource(), { buffer: sound, loop: true, loopStart: from, loopEnd: to });
    const gain = ctx.createGain();
    gain.gain.value = 0;
    this.source.connect(gain);
    this.source.start();
    this.loud = new Knob(gain.gain, 0.05);
    this.out = new Valve(gain, way.in);
  }

  play(loud: number, now: number): void {
    this.loud.turn(loud / RECORDED, now);
    this.out.let(loud > 0, now);
  }

  stop(): void {
    this.source.stop();
  }
}

/** A filter that strengthens what is near one pitch, or weakens it. */
export function peaking(ctx: BaseAudioContext, hz: number, q: number, decibels: number): BiquadFilterNode {
  const filter = ctx.createBiquadFilter();
  filter.type = 'peaking';
  filter.frequency.value = hz;
  filter.Q.value = q;
  filter.gain.value = decibels;
  return filter;
}
