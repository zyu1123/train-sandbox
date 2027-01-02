import * as THREE from 'three';
import type { Board } from '../../core/board';

/**
 * The keys that move the camera, for as long as they are held: W, A, S and D
 * over the table, Q and E round the middle of what is seen, and plus and
 * minus nearer to that and further off.
 */

/** Which way to go: forwards, to the right, turning to the right, and nearer to what is looked at. Each of them is between -1 and 1. */
export interface Course {
  ahead: number;
  aside: number;
  round: number;
  nearer: number;
}

/** They go by where they lie on the keyboard, and not by what is printed on them. */
const KEYS: Readonly<Record<string, readonly [keyof Course, 1 | -1]>> = {
  KeyW: ['ahead', 1],
  KeyS: ['ahead', -1],
  KeyD: ['aside', 1],
  KeyA: ['aside', -1],
  KeyE: ['round', 1],
  KeyQ: ['round', -1],
  Equal: ['nearer', 1],
  NumpadAdd: ['nearer', 1],
  Minus: ['nearer', -1],
  NumpadSubtract: ['nearer', -1],
};
const WAYS = ['ahead', 'aside', 'round', 'nearer'] as const;

/** Seconds in which the camera gathers way, more or less, and in which it comes to rest. */
const EASE = 0.07;
/** Slower than this it stands. */
const STILL = 0.01;

const UP = new THREE.Vector3(0, 1, 0);

/** Which of the keys are held, and how fast the camera goes because of them. */
export class Helm {
  private readonly held = new Set<string>();
  private readonly now: Course = { ahead: 0, aside: 0, round: 0, nearer: 0 };

  /** Returns whether it is one of its own keys. */
  press({ code, ctrlKey, metaKey, altKey }: Pick<KeyboardEvent, 'code' | 'ctrlKey' | 'metaKey' | 'altKey'>): boolean {
    // with Ctrl an S saves the layout, and a Mac does not tell what is let go while ⌘ is down
    if (ctrlKey || metaKey || altKey) this.held.clear();
    else if (code in KEYS) return !!this.held.add(code);
    return false;
  }

  release({ code }: Pick<KeyboardEvent, 'code'>): void {
    this.held.delete(code);
  }

  /** Hears the keyboard, and calls `pressed` whenever one of these keys goes down. Returns what ends that. */
  listen(pressed: () => void): () => void {
    const ended = new AbortController();
    const { signal } = ended;
    const isWriting = ({ target }: KeyboardEvent): boolean => target instanceof HTMLInputElement && target.type === 'text';
    window.addEventListener('keydown', (e) => !isWriting(e) && this.press(e) && pressed(), { signal });
    window.addEventListener('keyup', (e) => this.release(e), { signal });
    // without the keyboard the window hears no more of what is let go
    window.addEventListener('blur', () => this.held.clear(), { signal });
    return () => ended.abort();
  }

  /** How to go on for the next `dt` seconds. Null if nobody steers, and it has come to rest. */
  step(dt: number): Course | null {
    const wanted: Course = { ahead: 0, aside: 0, round: 0, nearer: 0 };
    for (const code of this.held) {
      const [way, sign] = KEYS[code];
      wanted[way] += sign;
    }
    // two ways at once are no faster than one
    const slant = Math.max(Math.hypot(wanted.ahead, wanted.aside), 1);
    wanted.ahead /= slant;
    wanted.aside /= slant;
    for (const way of WAYS) {
      this.now[way] += (wanted[way] - this.now[way]) * (1 - Math.exp(-dt / EASE));
      if (!wanted[way] && Math.abs(this.now[way]) < STILL) this.now[way] = 0;
    }
    return WAYS.some((way) => this.now[way]) ? this.now : null;
  }
}

/** So many times the height of what the window shows go by in a second. */
const PACE = 0.95;
/** Radians in a second. */
export const TURN = 1.3;
/** Beside a train the way to it grows or shrinks by this factor in a second. */
const NEARER = 3;
/** The middle of the picture goes no further than this over an edge of the table. */
const OVER_EDGE = 200;

/** Turns the camera round what it looks at. */
const turn = (camera: THREE.Vector3, target: THREE.Vector3, angle: number): void => void camera.sub(target).applyAxisAngle(UP, angle).add(target);

/** Radians in a second when the camera goes round by itself, which is once round in a little more than half a minute, and the seconds in which it gathers way or comes to rest, more or less. */
const CIRCLE = 0.18;
const GATHER = 0.6;

/** A camera that goes round what it looks at by itself. It waits while somebody has hold of it, and then goes on from where it has been left. */
export class Circling {
  private pace = 0;

  step(camera: THREE.Vector3, target: THREE.Vector3, isHeld: boolean, dt: number): void {
    this.pace += ((isHeld ? 0 : CIRCLE) - this.pace) * (1 - Math.exp(-dt / GATHER));
    turn(camera, target, this.pace * dt);
  }
}

/** From `at` by `by`, but not further out than from `least` to `most`. Whoever is out there already may come back. */
const within = (at: number, by: number, least: number, most: number): number => THREE.MathUtils.clamp(at + by, Math.min(least, at), Math.max(most, at)) - at;

/** Takes the camera nearer to what it looks at or further off, between `least` and `most` millimetres. */
export function approach(camera: THREE.Vector3, target: THREE.Vector3, { nearer }: Pick<Course, 'nearer'>, dt: number, least: number, most: number): void {
  const away = camera.sub(target);
  away.setLength(THREE.MathUtils.clamp(away.length() * NEARER ** (-nearer * dt), least, most)).add(target);
}

/** Takes the camera and what it looks at over the table. `high` is how many millimetres the window shows from top to bottom. */
export function steerOver(camera: THREE.Vector3, target: THREE.Vector3, { ahead, aside, round }: Course, dt: number, { west, east, south, north }: Board, high: number): void {
  turn(camera, target, -round * TURN * dt);
  const forth = target.clone().sub(camera).setY(0).normalize();
  const way = forth.clone().multiplyScalar(ahead).addScaledVector(forth.cross(UP), aside).multiplyScalar(PACE * high * dt);
  way.x = within(target.x, way.x, west - OVER_EDGE, east + OVER_EDGE);
  way.z = within(target.z, way.z, -north - OVER_EDGE, -south + OVER_EDGE);
  camera.add(way);
  target.add(way);
}

/** Beside a train it goes round that, and nearer to it or further off, between `least` and `most` millimetres. */
export function steerRound(camera: THREE.Vector3, target: THREE.Vector3, { ahead, aside, round }: Course, dt: number, least: number, most: number): void {
  turn(camera, target, (aside - round) * TURN * dt);
  approach(camera, target, { nearer: ahead }, dt, least, most);
}
