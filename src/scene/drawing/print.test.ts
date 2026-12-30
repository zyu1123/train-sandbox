import { describe, expect, it } from 'vitest';
import { printOf } from './print';

/** A drawing in shades of grey, given row by row from the top. */
function drawing(rows: readonly number[][], alpha = 255): HTMLCanvasElement {
  const data = Uint8ClampedArray.from(rows.flat().flatMap((grey) => [grey, grey, grey, alpha]));
  return { width: rows[0].length, height: rows.length, getContext: () => ({ getImageData: () => ({ data }) }) } as unknown as HTMLCanvasElement;
}
const greys = ({ pixels }: { pixels: Uint8Array }): number[] => Array.from(pixels.filter((_, i) => i % 4 === 0));

describe('a drawing for the graphics card', () => {
  it('begins with its lowest row', () => {
    const print = printOf(drawing([[1, 2], [3, 4], [5, 6]]), 1);
    expect([print.width, print.height, greys(print)]).toEqual([2, 3, [5, 6, 3, 4, 1, 2]]);
  });

  it('gets smaller by adding up light, not numbers', () => {
    const half = printOf(drawing([[0, 255, 10, 10], [0, 255, 10, 10]]), 2);
    expect([half.width, half.height, greys(half)]).toEqual([2, 1, [188, 10]]);
    expect(greys(printOf(drawing([[0, 0, 0, 255], [0, 0, 0, 255], [0, 0, 0, 255], [0, 0, 0, 255]]), 4))).toEqual([137]);
  });

  it('leaves every colour as it is where there is only one', () => {
    for (let grey = 0; grey < 256; grey++) {
      expect(greys(printOf(drawing([[grey, grey], [grey, grey]]), 2))).toEqual([grey]);
      // and so does the way there and back
      const near = Math.min(grey + 1, 255);
      const [mean] = greys(printOf(drawing([[grey, near], [grey, near]]), 2));
      expect(mean === grey || mean === near).toBe(true);
    }
  });

  it('keeps what is see-through as it is', () => {
    const { pixels } = printOf(drawing([[0, 255], [0, 255]], 204), 2);
    expect(pixels[3]).toBe(204);
  });
});
