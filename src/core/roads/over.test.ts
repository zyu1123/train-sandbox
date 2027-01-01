import { describe, expect, it } from 'vitest';
import { crossedBy, crossingsOf } from '../crossings';
import { type SceneryItem, buildTopology } from '../layout';
import { compose, pose } from '../math';
import { Track } from '../samples/kit';
import { sceneryConflict } from '../scenery';
import { touched } from '../terrain/brush';
import type { Terrain } from '../terrain/field';
import { groundOf } from '../terrain/ground';
import { trackUnder } from '../traffic';
import { placeTrain } from '../train';
import { drawnRoad } from './drawn';
import { strandsAlone } from './strands';
import { CLIMB, climbTo, railsBy } from './track';

/** Track from west to east, and so many millimetres further north as well. */
function tracks(...ys: number[]) {
  const track = new Track();
  for (const y of ys) track.line(pose(-560, y), 'S280*4');
  return track.pieces;
}
const road = (kind: string, ...spots: [number, number][]) => drawnRoad('r', kind, spots.map(([x, y]) => ({ x, y })));
const over = (pieces: ReturnType<typeof tracks>, ...scenery: SceneryItem[]) => crossingsOf({ pieces, scenery }).filter(({ gates }) => gates);
const BOARD = { west: -1200, east: 1200, south: -600, north: 600 };

describe('a drawn street over a track', () => {
  it('has arms and a mast on either side, further off where it leads over at an angle', () => {
    const [one, ...more] = over(tracks(0), road('road-own', [10, -200], [10, 200]));
    expect(more).toEqual([]);
    expect(one.item.kind).toBe('crossing');
    expect(one.rails).toHaveLength(1);
    expect(one.rails[0]).toMatchObject({ x: 10 });
    expect(one.rails[0].y).toBeCloseTo(0);
    expect(one.gates!.map(({ arms }) => arms.at.y).sort((a, b) => a - b)).toEqual([expect.closeTo(-19.6), expect.closeTo(19.6)]);
    // whoever stands there looks away from the track
    for (const { arms: { at } } of one.gates!) expect(Math.sign(Math.sin(at.h))).toBe(Math.sign(at.y));

    const [askew] = over(tracks(0), road('road-own', [-150, -150], [150, 150]));
    for (const { arms: { at } } of askew.gates!) for (const side of [-15, 15]) expect(Math.abs(compose(at, pose(0, side)).y)).toBeGreaterThan(19.5);
  });

  it('has them outside both of two tracks, and between two that are far apart', () => {
    const near = over(tracks(0, 37), road('road-own', [0, -200], [0, 250]));
    expect(near).toHaveLength(1);
    expect(near[0].rails).toHaveLength(2);
    expect(over(tracks(0, 150), road('road-own', [0, -200], [0, 300]))).toHaveLength(2);
  });

  it('is closed by whatever comes along that track', () => {
    const pieces = tracks(0, 150);
    const all = over(pieces, road('lane-own', [10, -200], [10, 300]));
    const topo = buildTopology({ pieces });
    /** What a train of 200 mm is on whose front is so far along the nth piece. */
    const under = (n: number, s: number) => trackUnder(topo, placeTrain(topo, {}, { piece: pieces[n].id, path: 0, s, dir: 1 }, 200)!.train);
    expect(crossedBy(all, under(2, 100))).toEqual([all.find(({ item }) => Math.abs(item.pose.y) < 1)!.item.id]);
    expect(crossedBy(all, under(6, 100))).toEqual([all.find(({ item }) => Math.abs(item.pose.y - 150) < 1)!.item.id]);
    expect(crossedBy(all, under(1, 200))).toEqual([]);
  });

  it('has none of that if it is a track through the fields, or does not come to the other side', () => {
    expect(over(tracks(0), road('dirt-own', [0, -200], [0, 200]))).toEqual([]);
    expect(over(tracks(0), road('road-own', [0, -200], [0, -60]))).toEqual([]);
  });

  it('may cross rails, but not run along them, nor over points', () => {
    const pieces = tracks(0);
    const why = (all: typeof pieces, ...spots: [number, number][]) => sceneryConflict(road('road-own', ...spots), all, [], BOARD);
    expect(why(pieces, [0, -200], [0, 200])).toBeNull();
    expect(why(pieces, [-100, -100], [100, 100])).toBeNull();
    expect(why(pieces, [-300, -40], [300, 40])).toBe('track');
    expect(why(pieces, [0, -200], [0, 10])).toBe('track');
    expect(why(pieces, [-300, 60], [300, 60])).toBeNull();
    const points = new Track();
    points.line(pose(-280, 0), 'S140 PL541-15 S140');
    expect(why(points.pieces, [-70, -200], [-70, 200])).toBe('track');
  });

  it('leads over rails that lie on a hill, and under a line that is as high without one', () => {
    const board = BOARD;
    const street = road('road-own', [10, -60], [10, 60]);
    const up = (z: number) => tracks(0).map((piece) => ({ ...piece, pose: { ...piece.pose, z } }));
    /** A hill with a level top, and so wide that there is nothing but that round the street. */
    const hill = (start: number): Terrain | undefined => {
      let terrain: Terrain | undefined;
      for (let i = 0; i < 60; i++) terrain = touched(terrain, { brush: 'level', size: 2, from: { x: -60, y: 0 }, to: { x: 60, y: 0 }, seconds: 0.5, start });
      return terrain;
    };
    const terrain = hill(40);
    const high = groundOf({ pieces: [], scenery: [], board, terrain }).at(10, 0);
    expect(high).toBeCloseTo(40, 0);

    const [one, ...more] = crossingsOf({ pieces: up(high), scenery: [street], board, terrain }).filter(({ gates }) => gates);
    expect(more).toEqual([]);
    expect(one.item.pose.z).toBe(high);
    expect(one.rails.map(({ z }) => z)).toEqual([high]);
    // what stands there stands on the road, which comes down from the rails to the ground
    for (const { arms, mast } of one.gates!) for (const { floors } of [arms, mast]) for (const floor of floors) expect(floor - high).toBeGreaterThan(1), expect(floor - high).toBeLessThan(5.01);
    const groundAt = () => high;
    expect(sceneryConflict(street, up(high), [], board, undefined, groundAt)).toBeNull();

    // a viaduct is above it, and a tunnel under it
    expect(crossingsOf({ pieces: up(high), scenery: [street], board }).filter(({ gates }) => gates)).toEqual([]);
    expect(crossingsOf({ pieces: tracks(0), scenery: [street], board, terrain: hill(90) }).filter(({ gates }) => gates)).toEqual([]);
  });

  it('climbs to the rails and is down again soon', () => {
    const pieces = tracks(0);
    const lines = railsBy(strandsAlone([road('road-own', [0, -200], [0, 200])]), pieces, CLIMB);
    expect(lines).toHaveLength(1);
    expect([0, 10, 60].map((y) => climbTo(lines, 0, y))).toEqual([1, 1, 0]);
    expect(climbTo(lines, 0, 31)).toBeCloseTo(0.5, 1);
  });
});
