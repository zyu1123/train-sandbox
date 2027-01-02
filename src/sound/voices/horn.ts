import type { HornName } from '../../data/trains';
import type { Endless } from '../mixer';
import { recordingsFor } from '../recordings';
import { HORNS } from './horns';
import type { Way } from './nodes';

/** How much higher a horn goes when the air is let out of it, in hundredths of a semitone. */
const LET_GO = 50;
/** Seconds in which one recording gives way to the next. */
const CHANGE = 0.05;
const cents = (part: number): number => 1200 * Math.log2(part);

/** One blow of a horn or a whistle, which lasts until it is let go. */
export class Blast {
  private readonly loud: GainNode;
  /** What has to die away when it is let go. */
  private readonly fading: AudioParam[];
  private readonly running: Endless[] = [];
  private readonly pitches: AudioParam[] = [];
  private readonly horn;
  /** What is heard of a recorded whistle when it is let go, and how loud that is. */
  private ending: { sound: AudioBuffer; level: number; rate: number } | null = null;

  constructor(
    name: HornName,
    private readonly way: Pick<Way, 'mixer' | 'in'>,
    gain = 1,
  ) {
    const { mixer } = way;
    const { ctx, now } = mixer;
    const { notes, overtones, below, warm, breath, rise, tremble, turns } = (this.horn = HORNS[name]);
    this.loud = ctx.createGain();
    this.fading = [this.loud.gain];
    const level = gain / (turns ? 1 : notes.length ** 0.5);
    this.loud.gain.setValueAtTime(0, now);
    this.loud.gain.setTargetAtTime(level, now, rise / 2);
    this.loud.connect(way.in);

    const recorded = recordingsFor(name, ctx);
    const whistle = recorded?.whistle;
    if (whistle) {
      // all the notes of it are in there already
      const { rate, loud } = recorded;
      this.loud.gain.cancelScheduledValues(now);
      this.loud.gain.setValueAtTime(0, now);
      this.loud.gain.setTargetAtTime(gain * loud, now, 0.01);
      if (recorded.ending) this.ending = { sound: recorded.ending, level: gain * loud, rate };
      // all but the beginning of the recording goes round for as long as somebody holds the cord
      const source = Object.assign(ctx.createBufferSource(), { buffer: whistle.sound, loop: true, loopStart: whistle.from, loopEnd: whistle.to });
      source.playbackRate.value = rate;
      source.connect(this.loud);
      source.start(now);
      this.running.push(source);
      return;
    }

    const imag = Float32Array.from([0, ...overtones]);
    const wave = ctx.createPeriodicWave(new Float32Array(imag.length), imag);
    notes.forEach(([hz, loud], i) => {
      const osc = ctx.createOscillator();
      osc.setPeriodicWave(wave);
      osc.frequency.value = hz;
      osc.detune.setValueAtTime(cents(1 - below), now);
      osc.detune.setTargetAtTime(0, now, warm);
      const part = ctx.createGain();
      part.gain.value = turns && i ? 0 : loud;
      if (turns && i) part.gain.setTargetAtTime(loud, now + i * turns, rise / 2);
      if (turns && i + 1 < notes.length) part.gain.setTargetAtTime(0, now + (i + 1) * turns, rise / 2);
      osc.connect(part).connect(this.loud);
      osc.start(now);
      this.running.push(osc);
      this.pitches.push(osc.detune);
    });

    if (breath) {
      const only = ctx.createBiquadFilter();
      only.type = 'highpass';
      only.frequency.value = 900;
      const part = ctx.createGain();
      part.gain.value = 1.1 * breath;
      only.connect(part).connect(this.loud);
      this.running.push(mixer.loop('noise', only));
    }
    if (tremble) {
      const shake = ctx.createOscillator();
      shake.frequency.value = tremble;
      const depth = ctx.createGain();
      depth.gain.value = 0.35 * level;
      this.fading.push(depth.gain);
      shake.connect(depth).connect(this.loud.gain);
      shake.start(now);
      this.running.push(shake);
    }
  }

  /** Let it go, now or at some time later. Returns when nothing is left of it. */
  end(at = this.way.mixer.now): number {
    const { fall, breath } = this.horn;
    if (this.ending) {
      // the recording of its end takes over from the one that goes round
      const { sound, level, rate } = this.ending;
      const { ctx } = this.way.mixer;
      const [source, loud] = [Object.assign(ctx.createBufferSource(), { buffer: sound }), ctx.createGain()];
      source.playbackRate.value = rate;
      loud.gain.setValueAtTime(0, at);
      loud.gain.linearRampToValueAtTime(level, at + CHANGE);
      source.connect(loud).connect(this.way.in);
      source.start(at);
      this.loud.gain.cancelScheduledValues(at);
      this.loud.gain.setTargetAtTime(0, at, CHANGE / 3);
      for (const node of this.running) node.stop(at + 3 * CHANGE);
      return at + sound.duration / rate;
    }
    for (const param of this.fading) {
      param.cancelScheduledValues(at);
      param.setTargetAtTime(0, at, fall / 2);
    }
    if (breath) for (const pitch of this.pitches) pitch.setTargetAtTime(LET_GO, at, fall / 2);
    const over = at + 6 * fall;
    for (const node of this.running) node.stop(over);
    return over;
  }
}
