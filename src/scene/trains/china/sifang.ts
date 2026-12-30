import * as THREE from 'three';
import { type Face, letter, sheet } from '../../drawing/build';
import { SNUG, grid, madeUp } from '../../drawing/makeup';
import type { Car, Hull } from '../kit';

/** What the fast trains built at Sifang, in Qingdao, have in common, at 1:160. */

export interface Word {
  text: string;
  /** Its middle: how far back from the tip, and to which side. */
  d: number;
  a: number;
  /** Size of the lettering, and how many times its breadth it is drawn out to. */
  size: number;
  wide?: number;
  /** Radians that its right-hand end is turned back towards the train. */
  turn?: number;
}

/**
 * Lettering on top of a nose, to be read from in front, on a patch of the
 * nose's own colour that follows its curves. All round, the patch turns down
 * into the nose, so that no edge of it shows.
 */
export function onNose(kit: Car, hull: Hull, { text, d, a, size, wide = 1, turn = 0 }: Word, colour: string, ground: string, face: Face = 'li'): void {
  const [w, h] = [size * 1.02 * text.length * wide, size * 0.98];
  const { canvas, ctx } = sheet(w / wide, h, 64);
  ctx.fillStyle = ground;
  ctx.fillRect(0, 0, w / wide, h);
  letter(ctx, text, w / wide / 2, h / 2, size, colour, undefined, face);
  const steps = (length: number): number[] => {
    const n = Math.max(Math.round(length / 0.4), 4);
    return [-0.2 / length, ...Array.from({ length: n + 1 }, (_, i) => i / n), 1 + 0.2 / length];
  };
  const [across, up] = [steps(w), steps(h)];
  const [position, normal, uv, index]: number[][] = [[], [], [], []];
  const [c, s] = [Math.cos(turn), Math.sin(turn)];
  const within = (t: number): number => Math.min(Math.max(t, 0), 1);
  up.forEach((v, j) => {
    across.forEach((u, i) => {
      const [right, back] = [(u - 0.5) * w, (v - 0.5) * h];
      const at = [d + back * c + right * s, a - right * c + back * s] as const;
      const p = hull.crown(...at, u === within(u) && v === within(v) ? 0.05 : -0.2);
      normal.push(...hull.crown(...at, 1).sub(hull.crown(...at)).toArray());
      position.push(...p.toArray());
      uv.push(within(u), within(v));
      if (!i || !j) return;
      const q = j * across.length + i;
      index.push(q, q - 1, q - across.length - 1, q, q - across.length - 1, q - across.length);
    });
  });
  const patch = new THREE.BufferGeometry();
  patch.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
  patch.setAttribute('normal', new THREE.Float32BufferAttribute(normal, 3));
  patch.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  patch.setIndex(index);
  kit.paste(canvas, madeUp(patch, { nets: [grid(0, up.length - 1, across.length - 1)], play: SNUG }));
}
