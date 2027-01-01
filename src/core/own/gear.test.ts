import { describe, expect, it } from 'vitest';
import { apart, shellOf } from './gear';
import { onTrack } from './made';
import { block, disc } from './shapes';
import { AS_IT_IS, type Soup, boundsOf, facesIn, moved, pickedFrom, together } from './soup';
import { unitOf } from './upright';

/** The wheels of an axle at x. */
const wheels = (x: number, r = 2.9): Soup[] => [disc(x, r, -4.7, r, 0.9), disc(x, r, 4.7, r, 0.9), block([x - 0.4, r - 0.4, -4.3], [x + 0.4, r + 0.4, 4.3])];
/** A truck round a pivot, with frames beside its wheels. */
const truck = (x: number, base = 14): Soup[] => [...wheels(x - base / 2), ...wheels(x + base / 2), block([x - 10, 2, -6.6], [x + 10, 4.6, -5.8]), block([x - 10, 2, 5.8], [x + 10, 4.6, 6.6])];
const shell = block([-62, 6.4, -9.7], [62, 26, 9.7]);
const coach = together([shell, ...truck(45), ...truck(-45), block([-20, 3, -8], [20, 6, 8])]);

describe('the trucks of a model', () => {
  it('are found by their wheels, which turn by themselves', () => {
    const { trucks, body } = apart(coach);
    expect(trucks.map(({ at }) => Math.round(at))).toEqual([45, -45]);
    for (const { axles, wheel, frame, pair } of trucks) {
      expect(axles.map(Math.round)).toEqual([7, -7]);
      expect(wheel).toBeCloseTo(2.9, 1);
      expect(facesIn(pickedFrom(coach, frame))).toBe(2 * 12);
      const { min, max } = boundsOf(coach, pair!.faces);
      expect((min[0] + max[0]) / 2).toBeCloseTo(pair!.at, 1);
      expect(max[2] - min[2]).toBeCloseTo(10.3, 1);
    }
    // the shell, and the box under its floor
    expect(body).toHaveLength(2 * 12);
  });

  it('turn with all that is round about their axles, but not with the boxes beside them', () => {
    const flanged = (x: number): Soup[] => [...wheels(x), ...[-4.2, 4.2].map((z) => disc(x, 2.9, z, 3.3, 0.3)), ...[-6.2, 6.2].map((z) => block([x - 1, 1.9, z - 0.4], [x + 1, 3.9, z + 0.4]))];
    const { trucks } = apart(together([shell, ...[45, -45].flatMap((x) => [...flanged(x - 7), ...flanged(x + 7)])]));
    expect(trucks).toHaveLength(2);
    for (const { wheel, pair, frame } of trucks) {
      expect(wheel).toBeCloseTo(2.9, 1);
      expect(facesIn({ order: frame } as Soup)).toBeGreaterThan(0);
      expect(frame).toHaveLength(4 * 12);
      expect(pair!.faces.length).toBeGreaterThan(4 * 40);
    }
  });

  it('are found where each is one lump, and then their wheels stand still', () => {
    // all that hangs together at its corners is one lump
    const lump = (x: number): Soup => together([block([x - 8, 2, -6], [x + 8, 5, 6]), block([x - 8, 0, -6], [x - 6, 2, 6]), block([x + 6, 0, -6], [x + 8, 2, 6])]);
    const { trucks } = apart(together([shell, lump(40), lump(-40)]));
    expect(trucks.map(({ at }) => Math.round(at))).toEqual([40, -40]);
    expect(trucks.every(({ pair }) => pair === null)).toBe(true);
  });

  it('are left where they are on an engine with many wheels in a row, or with none at all', () => {
    const engine = together([shell, ...[-40, -26, -12, 2, 16, 30].flatMap((x) => wheels(x, 6))]);
    expect(apart(engine).trucks).toEqual([]);
    expect(apart(engine).body).toHaveLength(facesIn(engine));
    expect(apart(shell).trucks).toEqual([]);
  });
});

describe('a model from a file', () => {
  const roofed = together([coach, block([-55, 26, -6], [55, 27, 6])]);

  it('is put on its wheels, whichever way it has been drawn', () => {
    for (const lying of [[1, 0, 0, 0, 0, -1, 0, 1, 0], [0, 0, 1, 1, 0, 0, 0, 1, 0], [0, 1, 0, 0, 0, 1, 1, 0, 0], [1, 0, 0, 0, -1, 0, 0, 0, -1]] as const) {
      const file = moved(roofed, lying);
      for (const up of [1, 2] as const) {
        const { min, max } = boundsOf(moved(file, onTrack(file, 124, up, false)));
        expect(max[0] - min[0]).toBeCloseTo(124, 3);
        expect(max[1]).toBeCloseTo(27, 3);
        expect(min[1]).toBeCloseTo(0, 3);
      }
    }
  });

  it('is laid along the track if its file says which way is up', () => {
    const file = moved(roofed, [0, 0, 1, 0, 1, 0, -1, 0, 0]);
    const { min, max } = boundsOf(moved(file, onTrack(file, 124, 1, true)));
    expect(max[0] - min[0]).toBeCloseTo(124, 3);
    expect(max[1]).toBeCloseTo(27, 3);
  });

  it('is put on its wheels even where its roof has less to it than its floor, or its file is wrong about up', () => {
    const wired = together([coach, block([-30, 26, -0.4], [30, 36, 0.4])]);
    const file = moved(wired, [1, 0, 0, 0, 0, -1, 0, 1, 0]);
    for (const [up, sure] of [[1, true], [1, false], [2, false]] as const) {
      const { min, max } = boundsOf(moved(file, onTrack(file, 124, up, sure)));
      expect([min[1], max[1]].map(Math.round)).toEqual([0, 36]);
    }
  });

  it('may be no more than a shell', () => {
    const boxes = block([-20, 3, -8], [20, 6.4, 8]);
    expect(shellOf(coach)).toBe(null);
    expect(shellOf(moved(shell, AS_IT_IS, 1, [0, -6.4, 0]))).toBe('bare');
    expect(shellOf(moved(together([shell, boxes]), AS_IT_IS, 1, [0, -3, 0]))).toBe('boxes');
    const ploughs = [-61, 61].map((x) => block([x - 1, 1.5, -8], [x + 1, 6.4, 8]));
    expect(shellOf(moved(together([shell, ...ploughs]), AS_IT_IS, 1, [0, -1.5, 0]))).toBe('boxes');
  });

  it('stands as its file says if it has no wheels, or as it must if it would lie on its side or on its end', () => {
    // with wires on its roof there is less to that than to its floor
    const wired = together([shell, block([-20, 3, -8], [20, 6.4, 8]), block([-30, 26, -0.4], [30, 36, 0.4])]);
    for (const [turn, up] of [[AS_IT_IS, 1], [[1, 0, 0, 0, 0, -1, 0, 1, 0], 2]] as const) {
      const file = moved(wired, turn);
      expect(moved(file, onTrack(file, 124, up, false)).position).toEqual(wired.position);
    }
    for (const turn of [[1, 0, 0, 0, 0, -1, 0, 1, 0], [0, 1, 0, 1, 0, 0, 0, 0, -1]] as const) {
      const file = moved(wired, turn);
      const { min, max } = boundsOf(moved(file, onTrack(file, 124, 1, false)));
      expect([max[0] - min[0], max[1] - min[1], max[2] - min[2]].map(Math.round)).toEqual([124, 33, 19]);
    }
  });

  it('is as large as the real thing, whatever it is measured in', () => {
    expect(unitOf(20, true, 150)).toBe(1000);
    expect(unitOf(20000, true, 150)).toBe(1);
    expect(unitOf(2000, true, 150)).toBe(10);
    expect(unitOf(133, true, 150)).toBe(150);
    expect(unitOf(133, true, 150) * 133).toBeCloseTo(19950, 0);
    expect(unitOf(0.0002, true, 150) * 0.0002).toBeCloseTo(20000, 0);
    expect(unitOf(12, false, 150)).toBe(1000);
  });
});
