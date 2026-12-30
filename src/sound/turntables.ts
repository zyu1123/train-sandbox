import type { Topology } from '../core/layout';
import { compose, pose } from '../core/math';
import { getDef } from '../core/pieces';
import { type Ears, hearAll } from './hearing';
import type { Mixer } from './mixer';
import { Bank, Hiss, type Noise, type Tone, Way } from './voices/nodes';

/** What turns the bridges of the turntables: a motor with its gears, and the wheels that a bridge runs on round its pit. */

/** What there is to hear of a bridge that turns at such a part of its full speed. */
export function motorOf(pace: number): { tones: Tone[]; rumble: Noise } {
  const loud = Math.sqrt(pace);
  const hum = 52 + 66 * pace;
  // the motor turns eleven times for one tooth of its last wheel, and is heard by its second and third overtone rather than by itself
  const tones = [[1, 0.05], [2, 0.045], [3, 0.022], [11, 0.009], [22, 0.004]].map(([times, much]): Tone => ({ hz: hum * times, loud: much * loud }));
  return { tones, rumble: { loud: 0.06 * loud, bright: 260 + 420 * pace } };
}

/** Somebody in the train on the bridge hears it through the floor. */
const INSIDE = { gain: 0.6, dull: 1400 };
/** Seconds after which nothing is kept ready any more for the next turn. */
const DONE = 2;

/** All of them are heard as one, however many turn at a time. */
export class Turntables {
  private voice: { way: Way; bank: Bank; wheels: Hiss } | null = null;
  private still = 0;

  constructor(private readonly mixer: Mixer) {}

  /** Go on by `dt` seconds. `paces` has every bridge that turns, by its turntable, with the part of its full speed that it turns at. */
  step(paces: readonly (readonly [id: string, pace: number])[], { pieces }: Topology, ears: Ears, aboard: boolean, dt: number, now: number): void {
    const spots = paces.flatMap(([id, pace]) => {
      const piece = pieces.get(id);
      return piece ? [{ spot: compose(piece.pose, pose(getDef(piece.def).paths[0].len / 2, 0)), loud: pace }] : [];
    });
    this.still = spots.length ? 0 : this.still + dt;
    if (this.still > DONE) this.close();
    if (!spots.length && !this.voice) return;

    const { tones, rumble } = motorOf(Math.max(...spots.map(({ loud }) => loud), 0));
    this.voice ??= this.begin(tones.length);
    const { way, bank, wheels } = this.voice;
    if (spots.length) {
      const { gain, pan, dull } = hearAll(ears, spots.map(({ spot }) => ({ spot, loud: 1 })));
      way.turn(aboard ? { gain: gain * INSIDE.gain, pan, dull: Math.min(dull, INSIDE.dull) } : { gain, pan, dull }, 0, now);
    }
    bank.play(tones, now);
    wheels.play(rumble, now);
  }

  private begin(count: number): NonNullable<Turntables['voice']> {
    const way = new Way(this.mixer, 'world');
    return { way, bank: new Bank(this.mixer.ctx, count, way.in), wheels: new Hiss(way) };
  }

  close(): void {
    this.voice?.bank.stop();
    this.voice?.wheels.stop();
    this.voice?.way.close();
    this.voice = null;
  }
}
