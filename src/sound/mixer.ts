import type { Heard } from './hearing';
import { Places } from './places';
import { LOOPS, type LoopName, type SoundName } from './recipes';
import type { Shelf } from './shelf';
import { HALL, takeOf, takesOf } from './sounds';
import { Valve } from './valve';

/** The groups of sounds that have a volume of their own. */
export const SECTIONS = ['trains', 'world', 'desk'] as const;
export type Section = (typeof SECTIONS)[number];

/** When it gets very loud everything is turned down for a moment, as by a quick hand on the dial. Whatever is quiet comes out half as loud again. */
const HAND: DynamicsCompressorOptions = { threshold: -8, knee: 8, ratio: 12, attack: 0.002, release: 0.2 };
/** What is too quick for that is pressed together above this, more and more, so that it never goes over the top. */
const KNEE = 0.7;
/** How much louder than full the mixture may be before it is cut off all the same. */
const ROOM = 4;

/** The bend that keeps a sum of many loud sounds from crackling. It leaves everything quieter than the knee as it is. */
function softTop(): Float32Array<ArrayBuffer> {
  const curve = new Float32Array(4097);
  for (let i = 0; i < curve.length; i++) {
    const v = (i / 2048 - 1) * ROOM;
    const over = Math.abs(v) - KNEE;
    curve[i] = over > 0 ? Math.sign(v) * (KNEE + (1 - KNEE) * Math.tanh(over / (1 - KNEE))) : v;
  }
  return curve;
}

/** A sound that has to be made first is still played if it comes no more than so many seconds late. */
const LATE = 0.2;

/** How a sound is to be played that is over by itself. */
export interface Play {
  /** When, on the clock of the audio. Now, unless given. */
  at?: number;
  /** How it reaches the listener, if it goes into one of the groups. Without this it is right in front of them. */
  heard?: Heard;
  gain?: number;
  /** How much faster it runs, and higher it sounds. */
  rate?: number;
  /** How much of what is heard goes round in a tunnel as well, from 0 to 1. */
  echo?: number;
}

/** Something that goes on until it is told to stop, at once or at some time later. */
export type Endless = Pick<AudioScheduledSourceNode, 'stop'>;

/** A value that is turned slowly to where it should be, or it would crackle. It leaves the audio alone while nothing changes. */
export class Knob {
  private last = NaN;

  constructor(
    private readonly param: AudioParam,
    /** Seconds in which it gets most of the way. */
    private readonly ease = 0.03,
  ) {}

  /** What comes next is not turned to but there at once. */
  forget(): void {
    this.last = NaN;
  }

  turn(value: number, now: number): void {
    const change = Math.abs(value - this.last);
    if (change <= 1e-5 || change <= 0.0005 * Math.abs(this.last)) return;
    if (Number.isNaN(this.last)) this.param.setValueAtTime(value, now);
    else this.param.setTargetAtTime(value, now, this.ease);
    this.last = value;
  }
}

/** Where all the sounds come together. It works on any audio context, so that a sound can also be worked out without playing it. */
export class Mixer {
  private readonly master: GainNode;
  private readonly sections: Record<Section, GainNode>;
  private readonly places: Record<Section, Places>;
  /** What goes in here comes back as it does from the walls of a tunnel. */
  readonly tunnel: GainNode;
  /** Those walls are a great deal of work, so nothing gets there as long as nothing is in a tunnel. */
  private readonly walls: ConvolverNode;
  /** All that there is to hear, as it goes to the loudspeakers. */
  readonly out: AudioNode;
  private readonly inside: Valve;
  private readonly last = new Map<SoundName, number>();

  /** The context has to go at the rate at which the sounds are made. */
  constructor(
    readonly ctx: BaseAudioContext,
    private readonly shelf: Pick<Shelf, 'take'>,
  ) {
    this.master = ctx.createGain();
    const squeeze = ctx.createGain();
    squeeze.gain.value = 1 / ROOM;
    const top = ctx.createWaveShaper();
    this.out = top;
    top.curve = softTop();
    this.master.connect(new DynamicsCompressorNode(ctx, HAND)).connect(squeeze).connect(top).connect(ctx.destination);

    this.sections = Object.fromEntries(
      SECTIONS.map((name) => {
        const bus = ctx.createGain();
        bus.connect(this.master);
        return [name, bus];
      }),
    ) as Record<Section, GainNode>;

    this.tunnel = ctx.createGain();
    this.walls = ctx.createConvolver();
    this.walls.connect(this.sections.trains);
    this.inside = new Valve(this.tunnel, this.walls);
    this.places = Object.fromEntries(SECTIONS.map((name) => [name, new Places(this.sections[name], this.tunnel)])) as Record<Section, Places>;
  }

  get now(): number {
    return this.ctx.currentTime;
  }

  bus(section: Section): AudioNode {
    return this.sections[section];
  }

  /** Something in a tunnel sounds. */
  echoes(now: number): void {
    const { walls } = this;
    if (!walls.buffer) {
      const hall = this.shelf.take(HALL, (made) => (walls.buffer ??= made));
      if (hall) walls.buffer = hall;
    }
    this.inside.let(true, now);
  }

  /** Time goes by. */
  step(now: number): void {
    this.inside.let(false, now);
    for (const name of SECTIONS) this.places[name].step(now);
  }

  /** How loud everything is, and each of the groups. */
  setVolume(all: number, each: Readonly<Record<Section, number>>, ease = 0.05): void {
    this.master.gain.setTargetAtTime(all, this.now, ease);
    for (const name of SECTIONS) this.sections[name].gain.setTargetAtTime(each[name], this.now, ease);
  }

  /** Something that goes on until it is told to stop. It begins as soon as it has been made, and anywhere in it, so that two of a kind do not go together. */
  loop(name: LoopName, to: AudioNode): Endless {
    const source = this.ctx.createBufferSource();
    source.loop = true;
    source.connect(to);
    let isWanted = true;
    // it would stay silent for ever if it were started before there is anything in it
    const begin = (made: AudioBuffer | null): void => {
      if (!made || !isWanted) return;
      source.buffer = made;
      source.start(0, Math.random() * LOOPS[name].seconds);
    };
    begin(this.shelf.take(name, begin));
    return {
      stop: (at) => {
        isWanted = false;
        if (source.buffer) source.stop(at);
      },
    };
  }

  /** Play a sound that is over by itself, into one of the groups or wherever else it goes on from. Where there are several of its kind it is never the same one twice in a row. */
  play(name: SoundName, to: Section | AudioNode, how: Play = {}): void {
    const takes = takesOf(name);
    const take = takes < 2 ? 0 : ((this.last.get(name) ?? 0) + 1 + Math.floor(Math.random() * (takes - 1))) % takes;
    this.last.set(name, take);
    const { at = this.now } = how;
    const made = this.shelf.take(takeOf(name, take), (made) => this.now < at + LATE && this.sound(made, to, { ...how, at }));
    if (made) this.sound(made, to, how);
  }

  /** Play what has been made or recorded already. */
  sound(buffer: AudioBuffer, to: Section | AudioNode, { at = this.now, heard, gain = 1, rate = 1, echo = 0 }: Play): void {
    const { ctx } = this;
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.playbackRate.value = rate;
    const loud = ctx.createGain();
    loud.gain.value = gain * (heard?.gain ?? 1);
    source.connect(loud);
    if (typeof to !== 'string') loud.connect(to);
    else if (!heard) loud.connect(this.sections[to]);
    else {
      loud.connect(this.places[to].at(heard, echo, at + buffer.duration / rate));
      if (echo) this.echoes(this.now);
    }
    source.start(at);
  }
}
