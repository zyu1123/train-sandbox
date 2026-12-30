import * as THREE from 'three';

/** What has been drawn, as numbers: four bytes to a pixel, and the lowest row first, which is how the graphics card counts them. */
export interface Print {
  width: number;
  height: number;
  pixels: Uint8Array<ArrayBuffer>;
}

/** How much light each of the 256 values stands for, and which of them comes nearest to so many of these steps of light. */
const STEPS = 1 << 14;
const LIGHT = Float32Array.from({ length: 256 }, (_, i) => STEPS * (i > 10 ? ((i / 255 + 0.055) / 1.055) ** 2.4 : i / 255 / 12.92));
const VALUE = Uint8Array.from({ length: STEPS + 1 }, (_, i) => Math.round(255 * (i / STEPS > 0.0031308 ? 1.055 * (i / STEPS) ** (1 / 2.4) - 0.055 : (i / STEPS) * 12.92)));

/**
 * A drawing so many times smaller along each side. Every pixel gets the mean
 * of the light of those that it takes the place of: that is how the card makes
 * the smaller copies of a drawing for itself.
 */
export function printOf(canvas: HTMLCanvasElement, by: 1 | 2 | 4): Print {
  const { width: wide, height: high } = canvas;
  const { data } = canvas.getContext('2d')!.getImageData(0, 0, wide, high);
  const all = new Uint32Array(data.buffer);
  const [width, height] = [wide / by, high / by];
  const pixels = new Uint8Array(width * height * 4);
  const few = new Uint32Array(pixels.buffer);
  for (let y = 0; y < height; y++) {
    const [from, to] = [y * by * wide, (height - 1 - y) * width];
    if (by === 1) {
      few.set(all.subarray(from, from + wide), to);
      continue;
    }
    for (let x = 0; x < width; x++) {
      const first = from + x * by;
      // most of a drawing is of one colour far and wide
      const one = all[first];
      let isPlain = true;
      for (let row = 0; isPlain && row < by; row++) for (let i = 0; i < by; i++) if (all[first + row * wide + i] !== one) isPlain = false;
      if (isPlain) {
        few[to + x] = one;
        continue;
      }
      let [r, g, b, a] = [0, 0, 0, 0];
      for (let row = 0; row < by; row++) {
        for (let at = 4 * (first + row * wide), end = at + 4 * by; at < end; at += 4) {
          r += LIGHT[data[at]];
          g += LIGHT[data[at + 1]];
          b += LIGHT[data[at + 2]];
          a += data[at + 3];
        }
      }
      const [at, count] = [4 * (to + x), by * by];
      pixels[at] = VALUE[Math.round(r / count)];
      pixels[at + 1] = VALUE[Math.round(g / count)];
      pixels[at + 2] = VALUE[Math.round(b / count)];
      pixels[at + 3] = Math.round(a / count);
    }
  }
  return { width, height, pixels };
}

/** The same for the graphics card. It is forgotten here as soon as it is there. */
export function textureOf({ width, height, pixels }: Print): THREE.DataTexture {
  const texture = new THREE.DataTexture(pixels, width, height);
  return Object.assign(texture, {
    colorSpace: THREE.SRGBColorSpace,
    anisotropy: 8,
    magFilter: THREE.LinearFilter,
    minFilter: THREE.LinearMipmapLinearFilter,
    generateMipmaps: true,
    needsUpdate: true,
    onUpdate: () => {
      texture.image.data = null;
    },
  });
}
