import { describe, expect, it } from 'vitest';
import type { SceneryItem } from '../layout';
import { pose } from '../math';
import { drawnRoad } from './drawn';
import { NEAR, cutsOf, outsideAll, partsIn } from './field';
import { strandsAlone, strandsOf } from './strands';

type Spot = [x: number, y: number, h?: number];
let count = 0;
const road = (kind: string, ...spots: Spot[]) => drawnRoad(`r${count++}`, kind, spots.map(([x, y, h]) => ({ x, y, ...(h !== undefined && { h }) })));
const laid = (kind: string, x: number, y: number, h = 0): SceneryItem => ({ id: `q${count++}`, kind, variant: 0, pose: pose(x, y, h) });

/** How far a spot is outside all of these. */
const outside = (all: readonly SceneryItem[], x: number, y: number, stops = false): number => outsideAll(partsIn(strandsOf(all), x - 1, y - 1, x + 1, y + 1, NEAR + 20), x, y, stops);

describe('drawn roads joined up', () => {
  it('are one if they meet end to end, whichever way round they were drawn', () => {
    const [a, b, c] = [road('road-own', [0, 0], [100, 0]), road('road-own', [300, 40], [200, 0], [100, 0]), road('road-own', [300, 40], [380, 90])];
    const strands = strandsAlone([a, b, c]);
    expect(strands).toHaveLength(1);
    expect(strands[0].ends).toEqual(['dead', 'dead']);
    expect(strands[0].course.len).toBeGreaterThan(390);
    // it leads the same way all along
    const { h } = strands[0].course;
    for (let i = 1; i < h.length; i++) expect(Math.abs(h[i] - h[i - 1])).toBeLessThan(0.5);
  });

  it('go on straight where three of them meet, and the third one runs into that', () => {
    const strands = strandsAlone([road('road-own', [0, 0], [100, 0]), road('road-own', [100, 0], [100, 120]), road('road-own', [100, 0], [220, 0])]);
    expect(strands.map(({ ends }) => ends)).toEqual([['dead', 'dead'], ['into', 'dead']]);
    expect(strands[1].mains[0]?.side).toBe(1);
  });

  it('are as wide as each other where a wide one goes on as a narrow one', () => {
    const [wide, narrow] = strandsAlone([road('road-own', [0, 0], [200, 0]), road('lane-own', [200, 0, 0], [400, 0])]);
    expect([wide.ends[1], narrow.ends[0]]).toEqual(['over', 'over']);
    expect([wide.tips[1], narrow.tips[0]]).toEqual([10, 10]);
    expect(wide.tips[0]).toBe(17);
  });

  it('are the same ones as before as long as nothing about them has changed', () => {
    const [a, b] = [road('road-own', [0, 0], [200, 0]), road('lane-own', [0, 300], [200, 300])];
    const [first, second] = strandsOf([a, b]);
    const now = strandsOf([a, road('lane-own', [0, 300], [240, 300])]);
    expect(now[0]).toBe(first);
    expect(now[1]).not.toBe(second);
  });

  it('are cut off where a road goes on that has been laid', () => {
    const strands = strandsOf([laid('road', 0, 0), road('road-own', [70, 0, 0], [200, 30])]);
    expect(strands[0].ends).toEqual(['cut', 'dead']);
    expect(cutsOf(strands)).toMatchObject([{ x: 70, y: 0, half: 17 }]);
    // one that runs into its side makes it known as well, for its edge is gone there
    const beside = strandsOf([laid('road', 0, 0), road('lane-own', [0, 0], [0, 150])]);
    expect(beside.map(({ laid: item }) => !!item)).toEqual([false, true]);
  });
});

describe('how far a spot is outside the roads', () => {
  it('is told from their edges', () => {
    const one = [road('road-own', [0, 0], [300, 0])];
    expect(outside(one, 150, 0)).toBeCloseTo(-17);
    expect(outside(one, 150, 30)).toBeCloseTo(13);
    expect(outside(one, 304, 0)).toBeCloseTo(4);
    // its corners are round
    expect(outside(one, 300, 17)).toBeGreaterThan(2);
  });

  it('is told from the bend itself, and not from the short straight ways that it is made of', () => {
    const r = 200;
    const spots = Array.from({ length: 7 }, (_, i): Spot => [r * Math.sin(i * 0.25), r * (1 - Math.cos(i * 0.25)), i * 0.25]);
    const bend = [road('road-own', ...spots)];
    for (let a = 0.2; a < 1.3; a += 0.0137) for (const side of [-17, 17]) expect(Math.abs(outside(bend, (r + side) * Math.sin(a), r - (r + side) * Math.cos(a)))).toBeLessThan(0.02);
  });

  it('has round corners at a junction, and none on the far side', () => {
    const tee = [road('road-own', [-200, 0], [200, 0]), road('road-own', [0, 0, Math.PI / 2], [0, 200])];
    // in the corner between the two edges there is road
    expect(outside(tee, 18.5, 18.5)).toBeLessThan(0);
    expect(outside([tee[0]], 18.5, 18.5)).toBeGreaterThan(1);
    for (const x of [-20, -8, 0, 8, 20]) expect(outside(tee, x, -17)).toBeCloseTo(0, 1);
  });

  it('is round on the outside where two of them meet at an angle', () => {
    const kinked = [road('road-own', [-200, 0, 0], [0, 0, 0]), road('lane-own', [0, 0, 1], [120, 187, 1])];
    for (const a of [-1.2, -0.9, -0.7]) expect(outside(kinked, 10 * Math.cos(a), 10 * Math.sin(a))).toBeCloseTo(0, 1);
  });
});
