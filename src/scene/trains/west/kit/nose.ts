import * as THREE from 'three';
import { SNUG, cells, madeUp } from '../../../drawing/makeup';

/**
 * A blunt nose, given by level lines: what it looks like from above at one height. The middle of a line lies `back` from
 * the front of the vehicle, and is bowed as if it lay `bow` further back at the full width of twice `half`. A quarter of an
 * oval, `across` wide and `along` long, leads from there into the side. d is a distance back, a one from the middle.
 */
export type Level = readonly [y: number, back: number, half: number, bow: number, across: number, along: number];

type Flat = [d: number, a: number];

/** Where the bow of a line goes over into its corner: the angle there, and how far out it is; and how far back the corner ends. */
function turnOf([, back, half, bow, across, along]: Level): { k: number; angle: number; edge: number; end: number } {
  const k = bow / half ** 2;
  let angle = 0;
  for (let i = 0; i < 12; i++) angle = Math.atan((2 * k * (half - across * (1 - Math.sin(angle))) * across) / along);
  const edge = half - across * (1 - Math.sin(angle));
  return { k, angle, edge, end: back + k * edge ** 2 + along * Math.cos(angle) };
}

export class Nose {
  constructor(private readonly levels: readonly Level[]) {}

  /** The level line at any height between the lowest and the highest that are given. */
  at(y: number): Level {
    const { levels } = this;
    const i = Math.min(Math.max(levels.findIndex(([top]) => top >= y), 1), levels.length - 1);
    const [low, high] = [levels[i - 1], levels[i]];
    const t = (y - low[0]) / (high[0] - low[0]);
    return low.map((v, n) => v + (high[n] - v) * t) as unknown as Level;
  }

  /** How far back the surface is at a height, `a` from the middle. Past the side of the vehicle there is none. */
  back(y: number, a: number): number {
    const level = this.at(y);
    const [, back, half, , across, along] = level;
    const { k, edge, end } = turnOf(level);
    const out = Math.abs(a);
    if (out > half) return Infinity;
    return out <= edge ? back + k * out ** 2 : end - along * Math.sqrt(Math.max(1 - ((out - half + across) / across) ** 2, 0));
  }

  /** How high it is at a place, from the height `low` upwards, which it reaches there. */
  top(d: number, a: number, low: number): number {
    let [under, over] = [low, this.levels[this.levels.length - 1][0]];
    if (this.back(over, a) <= d) return over;
    for (let i = 0; i < 20; i++) {
      const y = (under + over) / 2;
      if (this.back(y, a) <= d) under = y;
      else over = y;
    }
    return under;
  }

  /** The line at a height from the middle outwards: `flat` steps to where the corner begins, and `turn` round that. */
  line(y: number, flat: number, turn: number): Flat[] {
    const level = this.at(y);
    const [, back, half, , across, along] = level;
    const { k, angle, edge, end } = turnOf(level);
    return [
      ...Array.from({ length: flat }, (_, i): Flat => [back + k * ((edge * i) / flat) ** 2, (edge * i) / flat]),
      ...Array.from({ length: turn + 1 }, (_, i): Flat => {
        const t = angle + ((Math.PI / 2 - angle) * i) / turn;
        return [end - along * Math.cos(t), half - across * (1 - Math.sin(t))];
      }),
    ];
  }
}

/**
 * The faces of a loft in some of its rows and columns, for a drawing of their own. They keep the light
 * that they have as parts of the whole, so that nobody sees where they were cut.
 */
export function patch(whole: THREE.BufferGeometry, across: number, [r0, r1]: readonly [number, number], [c0, c1]: readonly [number, number]): THREE.BufferGeometry {
  const g = new THREE.BufferGeometry();
  for (const [name, { array, itemSize }] of Object.entries(whole.attributes)) {
    const face = 6 * itemSize;
    const own = new Float32Array((r1 - r0) * (c1 - c0) * face);
    for (let r = r0; r < r1; r++) own.set(array.slice((r * across + c0) * face, (r * across + c1) * face), (r - r0) * (c1 - c0) * face);
    g.setAttribute(name, new THREE.BufferAttribute(own, itemSize));
  }
  return madeUp(g, { nets: [cells(0, r1 - r0, c1 - c0, [0, 1, 2, 5])], play: SNUG });
}
