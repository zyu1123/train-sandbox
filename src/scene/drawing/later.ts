import type * as THREE from 'three';
import { gauges } from '../../app/gauges';
import type { Model } from './build';
import { Sheet } from './sheets';

/**
 * Models that are only made once somebody looks at them. For as long as
 * anybody shows one it stays, and as a rule for much longer: what has been on
 * the table often comes back. Only when those that nobody shows have become
 * too many do the ones go that have been left alone the longest. They are made
 * again should they be wanted after all.
 */

/** Bytes that those may take up that nobody shows. They are there twice, for the graphics card has them as well. */
const SPARE = 16e6;
/** It is not looked after at once, but after so many milliseconds: when one table makes way for another, most of what has been on it may be on that one too. */
const WAIT = 2000;

/** All that there are, and those of them that nobody shows, the longest unused first. */
const all = new Set<Later>();
const spare = new Set<Later>();
gauges.stores.models = () => [...all].map((model) => ({ bytes: 2 * model.bytes, idle: spare.has(model) }));
let timer: ReturnType<typeof setTimeout> | undefined;

/** Forget the oldest of those that nobody shows, as far as they are too many. */
export function clearOut(): void {
  timer = undefined;
  let bytes = 0;
  for (const model of [...spare].reverse()) {
    bytes += model.bytes;
    if (bytes > SPARE) model.forget();
  }
}

export class Later implements Model {
  private own: Model | null = null;
  /** How many are showing it. */
  private users = 0;

  /** `meanwhile` is for one that is made of something that has to be brought first. It sees to that, and says what stands in for it until then, or null when it is there. */
  constructor(
    private readonly make: () => Model,
    private readonly meanwhile?: () => Model | null,
  ) {}

  private get made(): Model {
    const other = this.own ? null : this.meanwhile?.();
    if (other) return other;
    this.own ??= this.make();
    all.add(this);
    if (!this.users) this.rest();
    return this.own;
  }

  get geometry(): THREE.BufferGeometry {
    return this.made.geometry;
  }

  get material(): THREE.ShaderMaterial {
    return this.made.material;
  }

  get missing(): boolean | 'waiting' {
    return !this.own && (this.meanwhile?.() ? 'waiting' : true);
  }

  /** What there is of it, once. */
  get bytes(): number {
    if (!this.own) return 0;
    const { index, attributes } = this.own.geometry;
    return [index, ...Object.values(attributes)].reduce((sum, list) => sum + (list?.array.byteLength ?? 0), 0);
  }

  /** Somebody shows it from now on. */
  hold(): void {
    this.users++;
    spare.delete(this);
  }

  /** And does not any more. */
  letGo(): void {
    if (!--this.users && this.own) this.rest();
  }

  /** Nobody shows it, and somebody has just looked at it. */
  private rest(): void {
    spare.delete(this);
    spare.add(this);
    timer ??= setTimeout(clearOut, WAIT);
  }

  /** Throw away what there is of it. Whoever still shows it keeps what they have. */
  forget(): void {
    all.delete(this);
    spare.delete(this);
    this.own?.geometry.dispose();
    if (this.own) Sheet.of(this.own.material)?.dispose();
    this.own = null;
  }
}
