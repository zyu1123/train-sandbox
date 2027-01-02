import type { Air } from '../core/air';
import type { Layout, SceneryItem } from '../core/layout';
import { clamp } from '../core/math';
import { sortOf } from '../core/scenery';
import { CALLS, FAR_OFF, GROUNDS, SKY, muffled, share } from './around';
import { type Ears, hear } from './hearing';
import type { Mixer } from './mixer';
import type { LoopName, SoundName } from './recipes';
import { Hiss, Way } from './voices/nodes';

/** What is heard of all that stands on the table, and of the sky over it. */

/** How much louder the rain is for somebody under a roof of sheet iron, on which it drums, and how much of its hiss gets through. */
const ON_THE_ROOF = { louder: 2.6, bright: 2600 };
/** Of things that call now and then, this much near by is plenty. */
const PLENTY = 2.4;
/** Seconds between two looks round, for nothing on the table changes quickly. */
const LOOK = 0.5;

/** What of all this stands on a table, and how near it is to the listener: 1 for something right beside them. */
function near({ scenery }: Layout, from: readonly string[], ears: Ears): { item: SceneryItem; how: number }[] {
  return scenery.flatMap((item) => (from.includes(item.kind) || from.includes(sortOf(item.kind)) ? [{ item, how: hear(ears, item.pose).gain ** 2 }] : []));
}

/** All that may be heard of what stands on a table, and of the sky, as the air is now. */
export const soundsOn = ({ scenery }: Layout, air: Air): (LoopName | SoundName)[] => {
  const there = new Set(scenery.flatMap(({ kind }) => [kind, sortOf(kind)]));
  const things = [...GROUNDS, ...CALLS].filter(({ from }) => from.some((one) => there.has(one)));
  return [...SKY, ...things, ...FAR_OFF].filter(({ when }) => share(air, when) > 0).map(({ name }) => name);
};

const amount = (things: readonly { how: number }[]): number => things.reduce((sum, { how }) => sum + how, 0);

/** One of them, a near one rather than one that is far away. `roll` is a number from 0 to 1. */
function oneOf<T extends { how: number }>(things: readonly T[], roll: number): T {
  let left = roll * amount(things);
  return things.find(({ how }) => (left -= how) <= 0) ?? things[things.length - 1];
}

export class Ambience {
  private readonly way: Way;
  /** What comes from the sky has a way of its own: whoever sits inside hears less of the world, but not of the rain. */
  private readonly above: Way;
  private readonly grounds: Hiss[];
  private readonly sky: Hiss[];
  /** How much of each of those there is at the moment. The wind drops and comes up again, and so do the crickets. */
  private readonly moods = GROUNDS.map(() => 0.6);
  /** The air that it all goes by, which is listened to at once when it changes. */
  private air: Air | null = null;
  private wait = 0;

  constructor(private readonly mixer: Mixer) {
    this.way = new Way(mixer, 'world');
    this.above = new Way(mixer, 'world');
    this.grounds = GROUNDS.map(({ name }) => new Hiss(this.way, name));
    this.sky = SKY.map(({ name }) => new Hiss(this.above, name));
  }

  /** Listen again after `dt` seconds. Somebody who sits `inside` a train hears little of it, and in a tunnel, where they are `covered`, nothing of the sky. */
  step(layout: Layout, air: Air, ears: Ears, inside: boolean, dt: number, now: number, covered = false): void {
    this.way.turn({ gain: inside ? 0.25 : 1, pan: 0, dull: inside ? 900 : muffled(air) }, 0, now);
    this.above.turn({ gain: covered ? 0 : 1, pan: 0, dull: 18000 }, 0, now);
    this.wait -= dt;
    if (this.wait > 0 && this.air === air) return;
    this.wait = LOOK;
    this.air = air;
    GROUNDS.forEach(({ from, plenty, loud, bright, when }, i) => {
      const much = share(air, when);
      const there = much && clamp(amount(near(layout, from, ears)) / plenty, 0, 1);
      this.moods[i] = clamp(this.moods[i] + 0.2 * (Math.random() - 0.5), 0.15, 1);
      this.grounds[i].play({ loud: loud * much * this.moods[i] * there ** 0.7, bright }, now);
    });
    SKY.forEach(({ name, loud, bright, when }, i) => {
      const { louder, bright: dull } = !inside ? { louder: 1, bright } : name === 'rain' ? ON_THE_ROOF : { louder: 0.25, bright: 900 };
      this.sky[i].play({ loud: loud * louder * share(air, when), bright: dull }, now);
    });
    if (inside) return;
    /** Whether something that is heard so many times a minute is heard before the next look round. */
    const falls = (often: number): boolean => Math.random() < (often / 60) * LOOK;
    for (const { name, often, loud, when } of FAR_OFF) {
      if (falls(often * share(air, when))) this.mixer.play(name, 'world', { heard: { gain: 1, pan: 1.2 * Math.random() - 0.6, dull: 1600 }, gain: loud * (0.5 + 0.5 * Math.random()), rate: 0.85 + 0.3 * Math.random() });
    }
    for (const { from, name, often, loud, up, when } of CALLS) {
      const much = share(air, when);
      if (!much) continue;
      const things = near(layout, from, ears);
      const there = clamp(amount(things) / PLENTY, 0, 1);
      if (!there || !falls(often * much * there ** 0.6)) continue;
      const { pose } = oneOf(things, Math.random()).item;
      // they do not wait for each other
      this.mixer.play(name, 'world', { at: now + LOOK * Math.random(), heard: hear(ears, { ...pose, z: pose.z + up }), gain: loud, rate: 0.95 + 0.1 * Math.random() });
    }
  }

  close(): void {
    for (const hiss of [...this.grounds, ...this.sky]) hiss.stop();
    this.way.close();
    this.above.close();
  }
}
