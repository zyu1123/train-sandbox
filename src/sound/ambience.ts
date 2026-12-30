import type { Layout, SceneryItem } from '../core/layout';
import { clamp } from '../core/math';
import { sortOf } from '../core/scenery';
import { type Ears, hear } from './hearing';
import type { Mixer } from './mixer';
import type { LoopName, SoundName } from './recipes';
import { Hiss, Way } from './voices/nodes';

/** What there is to hear on the table besides the trains: it depends on what stands where somebody listens. */

/** The sounds that are made now and then where a thing stands: how many times a minute, if there is plenty of it near by, and how loud. */
interface Call {
  /** What it comes from: whole sorts of things, or single kinds. */
  from: readonly string[];
  name: SoundName;
  often: number;
  loud: number;
  /** How high above the ground. */
  up: number;
}

const TREES = ['tree', 'conifer', 'hill'];
const HOUSES = ['house', 'shop', 'tower', 'hall'];
const ROADS = ['road'];

const CALLS: readonly Call[] = [
  { from: ['tree', 'house', 'shrub'], name: 'sparrow', often: 9, loud: 0.16, up: 24 },
  { from: TREES, name: 'tit', often: 2.6, loud: 0.13, up: 30 },
  { from: TREES, name: 'warbler', often: 1.1, loud: 0.15, up: 26 },
  { from: TREES, name: 'dove', often: 1, loud: 0.17, up: 30 },
  { from: ['field'], name: 'skylark', often: 2.4, loud: 0.09, up: 120 },
  { from: ['field', 'pond', 'reeds'], name: 'croak', often: 5, loud: 0.12, up: 0 },
  { from: ROADS, name: 'car', often: 6, loud: 0.2, up: 4 },
  { from: ROADS, name: 'bicycle', often: 0.9, loud: 0.07, up: 6 },
  { from: ['road-cross', 'road-tee', 'road-walk'], name: 'crossing', often: 1.5, loud: 0.06, up: 20 },
  { from: ['station'], name: 'gate', often: 3.2, loud: 0.12, up: 14 },
];

/** Those that go on all the time. `plenty` is how much of it near by is as much as counts. */
const GROUNDS: readonly { from: readonly string[]; name: LoopName; plenty: number; loud: number; bright: number }[] = [
  { from: TREES, name: 'leaves', plenty: 9, loud: 0.034, bright: 7000 },
  { from: ['field'], name: 'crickets', plenty: 1.6, loud: 0.009, bright: 9000 },
  { from: [...HOUSES, ...ROADS], name: 'town', plenty: 5, loud: 0.04, bright: 1800 },
];

/** Of things that call now and then, this much near by is plenty. */
const PLENTY = 2.4;
/** Seconds between two looks round, for nothing on the table changes quickly. */
const LOOK = 0.5;

/** What of all this stands on a table, and how near it is to the listener: 1 for something right beside them. */
function near({ scenery }: Layout, from: readonly string[], ears: Ears): { item: SceneryItem; how: number }[] {
  return scenery.flatMap((item) => (from.includes(item.kind) || from.includes(sortOf(item.kind)) ? [{ item, how: hear(ears, item.pose).gain ** 2 }] : []));
}

/** All that may be heard of what stands on a table. */
export const soundsOn = ({ scenery }: Layout): (LoopName | SoundName)[] => {
  const there = new Set(scenery.flatMap(({ kind }) => [kind, sortOf(kind)]));
  return [...GROUNDS, ...CALLS].filter(({ from }) => from.some((one) => there.has(one))).map(({ name }) => name);
};

const amount = (things: readonly { how: number }[]): number => things.reduce((sum, { how }) => sum + how, 0);

/** One of them, a near one rather than one that is far away. `roll` is a number from 0 to 1. */
function oneOf<T extends { how: number }>(things: readonly T[], roll: number): T {
  let left = roll * amount(things);
  return things.find(({ how }) => (left -= how) <= 0) ?? things[things.length - 1];
}

export class Ambience {
  private readonly way: Way;
  private readonly grounds: Hiss[];
  /** How much of each of those there is at the moment. The wind drops and comes up again, and so do the crickets. */
  private readonly moods = GROUNDS.map(() => 0.6);
  private wait = 0;

  constructor(private readonly mixer: Mixer) {
    this.way = new Way(mixer, 'world');
    this.grounds = GROUNDS.map(({ name }) => new Hiss(this.way, name));
  }

  /** Listen again after `dt` seconds. Somebody who sits `inside` a train hears little of it. */
  step(layout: Layout, ears: Ears, inside: boolean, dt: number, now: number): void {
    this.way.turn({ gain: inside ? 0.25 : 1, pan: 0, dull: inside ? 900 : 18000 }, 0, now);
    this.wait -= dt;
    if (this.wait > 0) return;
    this.wait = LOOK;
    GROUNDS.forEach(({ from, plenty, loud, bright }, i) => {
      const there = clamp(amount(near(layout, from, ears)) / plenty, 0, 1);
      this.moods[i] = clamp(this.moods[i] + 0.2 * (Math.random() - 0.5), 0.15, 1);
      this.grounds[i].play({ loud: loud * this.moods[i] * there ** 0.7, bright }, now);
    });
    if (inside) return;
    for (const { from, name, often, loud, up } of CALLS) {
      const things = near(layout, from, ears);
      const there = clamp(amount(things) / PLENTY, 0, 1);
      if (!there || Math.random() > (often / 60) * LOOK * there ** 0.6) continue;
      const { pose } = oneOf(things, Math.random()).item;
      // they do not wait for each other
      this.mixer.play(name, 'world', { at: now + LOOK * Math.random(), heard: hear(ears, { ...pose, z: pose.z + up }), gain: loud, rate: 0.95 + 0.1 * Math.random() });
    }
  }

  close(): void {
    for (const ground of this.grounds) ground.stop();
    this.way.close();
  }
}
