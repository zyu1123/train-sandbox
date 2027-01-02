import * as THREE from 'three';

/**
 * Which lamps can be seen to do anything in each part of a picture. A table may
 * have dozens of them, and most light a few centimetres. To ask every one of
 * them about every pixel is the most expensive thing there is. So the picture
 * is laid out in tiles, and each says by its bits whom to ask.
 */
export const [ACROSS, UP] = [96, 60];

/** A part of the picture, from 0 to 1 either way. */
export interface Patch {
  left: number;
  right: number;
  low: number;
  high: number;
}

/** Where a ball is in the picture, at most, if `span` is half of what the camera sees at a distance of one. Null if it is nowhere in it. */
export function patchOf({ x, y, z }: THREE.Vector3, r: number, span: THREE.Vector2): Patch | null {
  const [near, far] = [-z - r, -z + r];
  if (far <= 0) return null;
  // it is all round the camera, or next to it
  if (near < 1) return { left: 0, right: 1, low: 0, high: 1 };
  const reach = (at: number, half: number): [number, number] => [0.5 + (0.5 * Math.min((at - r) / near, (at - r) / far)) / half, 0.5 + (0.5 * Math.max((at + r) / near, (at + r) / far)) / half];
  const [left, right] = reach(x, span.x);
  const [low, high] = reach(y, span.y);
  return right < 0 || left > 1 || high < 0 || low > 1 ? null : { left, right, low, high };
}

/** The bits of all tiles: those of the lamps that throw light in the first of four numbers and in the last, and those that shine at the camera in the two between. */
export class Tiles {
  private readonly bits = new Uint32Array(ACROSS * UP * 4);
  readonly texture = Object.assign(new THREE.DataTexture(this.bits, ACROSS, UP, THREE.RGBAIntegerFormat, THREE.UnsignedIntType), { internalFormat: 'RGBA32UI' });

  clear(): void {
    this.bits.fill(0);
  }

  /** Have the tiles in a patch ask lamp number `n`, whose bits begin at the number `from` of the four. */
  mark({ left, right, low, high }: Patch, n: number, from: 0 | 1 | 2): void {
    const clip = (at: number, most: number): number => Math.min(Math.max(Math.floor(at * most), 0), most - 1);
    const [x0, x1, y0, y1] = [clip(left, ACROSS), clip(right, ACROSS), clip(low, UP), clip(high, UP)];
    const [word, bit] = [from + (n >> 5), 1 << (n & 31)];
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) this.bits[(y * ACROSS + x) * 4 + word] |= bit;
  }

  settle(): void {
    this.texture.needsUpdate = true;
  }

  /** How many lamps a place in the picture has to ask: those that throw light, and those that shine. */
  asked(x: number, y: number): [thrown: number, shining: number] {
    const at = (Math.floor(y * UP) * ACROSS + Math.floor(x * ACROSS)) * 4;
    const count = (bits: number): number => bits.toString(2).replaceAll('0', '').length;
    return [count(this.bits[at]) + count(this.bits[at + 3]), count(this.bits[at + 1]) + count(this.bits[at + 2])];
  }

  dispose(): void {
    this.texture.dispose();
  }
}
