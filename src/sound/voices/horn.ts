import type { HornName } from '../../data/trains';
import type { Endless } from '../mixer';
import { HORNS } from './horns';
import type { Way } from './nodes';

/** How much higher a horn goes when the air is let out of it, in hundredths of a semitone. */
const LET_GO = 50;
const cents = (part: number): number => 1200 * Math.log2(part);

/** One blow of a horn or a whistle, which lasts until it is let go. */
export class Blast {
  private readonly loud: GainNode;
  /** What has to die away when it is let go. */
  private readonly fading: AudioParam[];
  private readonly running: Endless[] = [];
  private readonly pitches: AudioParam[] = [];
  private readonly horn;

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
