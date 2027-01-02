import * as THREE from 'three';
import { wash } from '../../drawing/ink';

/**
 * A lamp with a wire in it takes a moment until it is hot, and another until
 * that is cold again, and it is red in between. One with light-emitting diodes
 * is on or off at once. `power` says how far on a lamp is, from 0 to 1.
 */

/** How long that takes, in seconds, until it is on and until it is off. */
const [WARMS, COOLS] = [0.13, 0.22];

/** What is left of red, green and blue in the light of a wire that is not as hot as it should be. */
export const reddened = (power: number): [number, number, number] => [power, power ** 1.5, power ** 2.2];

/** The next power of a bulb on its way to `target`. */
export const warmer = (power: number, target: number, dt: number): number =>
  target > power ? Math.min(power + dt / WARMS, target) : Math.max(power - dt / COOLS, target);

/** In so many steps the glass of a lamp goes from dark to lit. */
const STEPS = 8;
const shades = new Map<string, readonly THREE.Material[]>();
/** The glass of a bulb that is neither on nor off. */
export function between(dark: string, lit: string, power: number): THREE.Material {
  const key = `${dark}${lit}`;
  let steps = shades.get(key);
  if (!steps) {
    const [from, to] = [dark, lit].map((color) => [1, 3, 5].map((i) => parseInt(color.slice(i, i + 2), 16)));
    steps = Array.from({ length: STEPS }, (_, k) => {
      const part = reddened((k + 0.5) / STEPS);
      return wash(`#${from.map((c, i) => Math.round(c + (to[i] - c) * part[i]).toString(16).padStart(2, '0')).join('')}`, 1, 0, part[0]);
    });
    shades.set(key, steps);
  }
  return steps[Math.min(Math.floor(power * STEPS), STEPS - 1)];
}

interface Bulb {
  power: number;
  target: number;
  draw: (power: number) => void;
}
const bulbs = new WeakMap<THREE.Object3D, Bulb>();

/** Turn a lamp on or off. `draw` makes it look like one that has so much power. A `bulb` goes there by and by, if anybody has seen it before: see `warmUp`. */
export function turnTo(lamp: THREE.Object3D, on: boolean, bulb: boolean, draw: (power: number) => void): void {
  const target = on ? 1 : 0;
  const power = bulb ? (bulbs.get(lamp)?.power ?? target) : target;
  bulbs.set(lamp, { power, target, draw });
  lamp.userData.power = power;
  draw(power);
}

/** Time goes by for the lamps on a vehicle. Returns whether any of them is still on its way. */
export function warmUp(body: THREE.Object3D, dt: number): boolean {
  let more = false;
  for (const lamp of body.children) {
    const bulb = bulbs.get(lamp);
    if (!bulb || bulb.power === bulb.target) continue;
    bulb.power = lamp.userData.power = warmer(bulb.power, bulb.target, dt);
    bulb.draw(bulb.power);
    more ||= bulb.power !== bulb.target;
  }
  return more;
}
