import { describe, expect, it } from 'vitest';
import { Simpler } from './simpler';
import { type Soup, boundsOf, facesIn, pieces, places, together } from './soup';

/** A flat square of so many cells along each side, on which `paint` says what is where. */
function sheet(cells: number, size: number, height: (x: number, z: number) => number = () => 0, paint: (x: number, z: number) => number = () => 200): Soup {
  const [position, normal, colours, order]: number[][] = [[], [], [], []];
  const step = size / cells;
  for (let i = 0; i < cells; i++) {
    for (let j = 0; j < cells; j++) {
      const colour = paint((i + 0.5) * step, (j + 0.5) * step);
      for (const [a, b] of [[0, 0], [0, 1], [1, 1], [1, 0]]) {
        const [x, z] = [(i + a) * step, (j + b) * step];
        order.push();
        position.push(x, height(x, z), z);
        normal.push(0, 1, 0);
        colours.push(colour, colour, colour, 0);
      }
      const first = position.length / 3 - 4;
      order.push(first, first + 1, first + 2, first, first + 2, first + 3);
    }
  }
  return { position: Float32Array.from(position), normal: Float32Array.from(normal), paint: Uint8Array.from(colours), uv: null, order: Uint32Array.from(order) };
}

function shrunk(soup: Soup, limit: number, least?: number): Soup {
  const simpler = new Simpler(soup, 1e-3);
  for (const left of simpler.shrink(limit, least)) expect(left).toBeGreaterThan(0);
  return { ...simpler.all, order: simpler.order };
}

/** Its area as seen from above, colour by colour. */
function areas({ position, paint, order }: Soup): Record<number, number> {
  const sums: Record<number, number> = {};
  for (let i = 0; i < order.length; i += 3) {
    const [a, b, c] = [order[i], order[i + 1], order[i + 2]];
    const [ux, uz, vx, vz] = [position[3 * b] - position[3 * a], position[3 * b + 2] - position[3 * a + 2], position[3 * c] - position[3 * a], position[3 * c + 2] - position[3 * a + 2]];
    sums[paint[4 * a]] = (sums[paint[4 * a]] ?? 0) + Math.abs(ux * vz - uz * vx) / 2;
  }
  return sums;
}

describe('fewer faces', () => {
  it('leaves hardly any of what is flat, and all of its area', () => {
    const few = shrunk(sheet(20, 100), 0.05);
    expect(facesIn(few)).toBeLessThan(12);
    expect(areas(few)[200]).toBeCloseTo(10000, 0);
  });

  it('keeps the line between two colours where it is', () => {
    const few = shrunk(sheet(20, 100, undefined, (x) => (x < 35 ? 200 : 90)), 0.05);
    expect(facesIn(few)).toBeLessThan(24);
    expect(areas(few)[200]).toBeCloseTo(3500, 0);
    expect(areas(few)[90]).toBeCloseTo(6500, 0);
  });

  it('moves nothing much further than it may', () => {
    const wave = (x: number): number => 4 * Math.sin(x / 9);
    const all = sheet(60, 100, wave);
    const few = shrunk(all, 0.1);
    expect(facesIn(few)).toBeLessThan(facesIn(all) / 5);
    const { position, order } = few;
    for (let i = 0; i < order.length; i += 3) {
      const [x, y] = [0, 1].map((k) => (position[3 * order[i] + k] + position[3 * order[i + 1] + k] + position[3 * order[i + 2] + k]) / 3);
      expect(Math.abs(y - wave(x))).toBeLessThan(0.4);
    }
  });

  it('comes down to as many as there may be', () => {
    const few = shrunk(sheet(60, 100, (x, z) => 3 * Math.sin(x / 5) * Math.cos(z / 7)), Infinity, 1000);
    expect(facesIn(few)).toBeGreaterThan(700);
    expect(facesIn(few)).toBeLessThanOrEqual(1003);
  });

  it('leaves out as a whole what is too small to be seen', () => {
    const both = together([sheet(4, 100), sheet(2, 0.3, () => 5)]);
    expect(pieces(both, places(both, 1e-3))).toHaveLength(2);
    expect(boundsOf(shrunk(both, 0.05)).max[1]).toBe(5);
    expect(boundsOf(shrunk(both, 0.3)).max[1]).toBe(0);
  });

  it('puts a picture together again as it has been', () => {
    const flat = sheet(16, 100);
    const uv = Float32Array.from({ length: (flat.position.length / 3) * 2 }, (_, i) => flat.position[3 * Math.floor(i / 2) + (i % 2 ? 2 : 0)] / 100);
    const few = shrunk({ ...flat, uv }, 0.05);
    expect(facesIn(few)).toBeLessThan(12);
    for (const corner of few.order) {
      expect(few.uv![2 * corner]).toBeCloseTo(few.position[3 * corner] / 100, 2);
      expect(few.uv![2 * corner + 1]).toBeCloseTo(few.position[3 * corner + 2] / 100, 2);
    }
  });
});
