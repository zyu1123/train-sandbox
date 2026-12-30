import type { Kept as Item } from '../app/gauges';
import type { Made } from './maker';
import { RATE, make } from './sounds';
import type { Samples } from './tape';

/**
 * Where the sounds are kept once they have been made. There are far more of
 * them than any table needs, so only those are made that are foreseen, and one
 * that is wanted all the same is made before all others. That is done beside
 * the page, which never waits for it. What nobody has wanted for long is
 * thrown away.
 */

/** Bytes that they may all take up together, and seconds after which one that nobody has wanted any more goes anyway. */
const ROOM = 28e6;
const LONG = 180;
/** Seconds between two looks round for that. */
const LOOK = 20;
/** Milliseconds after which nobody waits beside the page any more for something to do. */
const REST = 5000;

interface Kept {
  sound: AudioBuffer;
  bytes: number;
  /** When it was last wanted, in seconds. */
  last: number;
}

type Told = (sound: AudioBuffer) => void;

export class Shelf {
  private readonly there = new Map<string, Kept>();
  /** Those that somebody waits for, and what to do when they have come. */
  private readonly wanted = new Map<string, Told[]>();
  /** Those that are going to be needed, the most important ones first. */
  private foreseen: readonly string[] = [];
  private maker: Worker | null = null;
  private resting: ReturnType<typeof setTimeout> | undefined;
  private looked = 0;

  /** `clock` tells the time in seconds. */
  constructor(private readonly clock = (): number => performance.now() / 1000) {}

  /** A sound, or null if it has to be made first. Then somebody is told as soon as it is there. */
  take(key: string, told?: Told): AudioBuffer | null {
    const kept = this.there.get(key);
    if (kept) {
      kept.last = this.clock();
      return kept.sound;
    }
    const waiting = this.wanted.get(key);
    if (waiting) {
      if (told) waiting.push(told);
    } else {
      this.wanted.set(key, told ? [told] : []);
      this.ask();
    }
    return null;
  }

  /** Say which ones are going to be needed from now on. They stay, and what there is not of them is made, in this order. */
  foresee(keys: readonly string[]): void {
    this.foreseen = keys;
    this.ask();
    this.clearOut();
  }

  /** From time to time: throw away what nobody needs. */
  look(): void {
    if (this.clock() - this.looked > LOOK) this.clearOut();
  }

  /** Throw all of them away, as nobody listens any more. */
  clear(): void {
    this.foreseen = [];
    this.there.clear();
  }

  /** What there is, and whether anybody is going to need it. */
  get contents(): Item[] {
    return [...this.there].map(([key, { bytes }]) => ({ bytes, idle: !this.foreseen.includes(key) }));
  }

  /** Bytes that all of them take up. */
  get bytes(): number {
    return [...this.there.values()].reduce((sum, { bytes }) => sum + bytes, 0);
  }

  private clearOut(): void {
    const now = (this.looked = this.clock());
    const needed = new Set(this.foreseen);
    let sum = this.bytes;
    const spare = [...this.there].filter(([key]) => !needed.has(key)).sort(([, a], [, b]) => a.last - b.last);
    for (const [key, { bytes, last }] of spare) {
      if (now - last < LONG && sum <= ROOM) return;
      this.there.delete(key);
      sum -= bytes;
    }
  }

  /** What is still to be made, those first that somebody waits for. */
  private get missing(): string[] {
    return [...new Set([...this.wanted.keys(), ...this.foreseen])].filter((key) => !this.there.has(key));
  }

  private ask(): void {
    const { missing } = this;
    if (!missing.length) return;
    clearTimeout(this.resting);
    this.maker ??= this.begin();
    this.maker.postMessage(missing);
  }

  private begin(): Worker {
    const maker = new Worker(new URL('./maker.ts', import.meta.url), { type: 'module' });
    maker.onmessage = ({ data }: MessageEvent<Made>) => {
      if (data) this.put(...data);
      else this.resting = setTimeout(() => this.rest(), REST);
    };
    // it is better to stand still for a moment now and then than to be silent for ever
    maker.onerror = () => {
      maker.terminate();
      this.ask = () => setTimeout(() => [...this.wanted.keys()].forEach((key) => this.put(key, make(key))));
      this.ask();
    };
    return maker;
  }

  private rest(): void {
    if (this.missing.length) return;
    this.maker?.terminate();
    this.maker = null;
  }

  private put(key: string, sides: readonly Samples[]): void {
    if (this.there.has(key)) return;
    const sound = new AudioBuffer({ length: sides[0].length, numberOfChannels: sides.length, sampleRate: RATE });
    sides.forEach((side, i) => sound.copyToChannel(side, i));
    this.there.set(key, { sound, bytes: 4 * sound.length * sides.length, last: this.clock() });
    const waiting = this.wanted.get(key);
    this.wanted.delete(key);
    for (const told of waiting ?? []) told(sound);
  }
}
