import { describe, expect, it } from 'vitest';
import { BOARD } from './board';
import { crossedBy, crossingsOf } from './crossings';
import { type PlacedPiece, type SceneryItem, buildTopology } from './layout';
import { pose } from './math';
import { getSceneryDef, sceneryConflict, throughPose } from './scenery';
import { trackUnder } from './traffic';
import { placeTrain } from './train';

/** Two lengths of track end to end along the x axis, from 0 to 560, with a second line 37 mm to the left of it and a third as far to the left of that. */
const LINES = [0, 37, 74];
const pieces: PlacedPiece[] = LINES.flatMap((y) => [0, 1].map((i) => ({ id: `${y}:${i}`, def: 'S280', pose: pose(280 * i, y) })));
const topo = buildTopology({ pieces });

/** What a train of 200 mm is on whose front is so far along one of the lines. */
const under = (y: number, front: number) =>
  trackUnder(topo, placeTrain(topo, {}, { piece: `${y}:${Math.floor(front / 280)}`, path: 0, s: front % 280, dir: 1 }, 200)!.train);

const over = (kind: string, x: number, y: number): SceneryItem => ({ id: kind, kind, pose: throughPose(pieces, x, y, getSceneryDef(kind), 34)!, variant: 0 });

describe('a level crossing', () => {
  it('knows where its rails are', () => {
    const [one] = crossingsOf({ pieces: [], scenery: [over('crossing', 300, 5)] });
    expect(one.rails).toHaveLength(1);
    expect(one.rails[0].x).toBeCloseTo(300, 6);
    expect(one.rails[0].y).toBeCloseTo(0, 6);
    const two = crossingsOf({ pieces: [], scenery: [over('crossing-2', 300, 20)] })[0].rails.map(({ x, y }) => [Math.round(x), Math.round(y)]);
    expect(two.sort(([, a], [, b]) => a - b)).toEqual([[300, 0], [300, 37]]);
  });

  it('is on the track that runs through it', () => {
    const crossing = over('crossing', 300, 0);
    expect(sceneryConflict(crossing, pieces.filter(({ pose: { y } }) => y === 0), [], BOARD)).toBeNull();
    const all = crossingsOf({ pieces: [], scenery: [crossing] });
    expect(crossedBy(all, under(0, 290))).toEqual([]);
    expect(crossedBy(all, under(0, 310))).toEqual(['crossing']);
    expect(crossedBy(all, under(0, 490))).toEqual(['crossing']);
    expect(crossedBy(all, under(0, 510))).toEqual([]);
    // a train on the next line is nothing to it
    expect(crossedBy(all, under(37, 400))).toEqual([]);
  });

  it('over two tracks is on both of them', () => {
    const all = crossingsOf({ pieces: [], scenery: [over('crossing-2', 300, 20)] });
    for (const y of [0, 37]) {
      expect(crossedBy(all, under(y, 400))).toEqual(['crossing-2']);
      expect(crossedBy(all, under(y, 250))).toEqual([]);
    }
    expect(crossedBy(all, under(74, 400))).toEqual([]);
  });

  it('has nothing to do with a line overhead', () => {
    const high = pieces.map((piece) => ({ ...piece, pose: { ...piece.pose, z: 65 } }));
    const above = trackUnder(buildTopology({ pieces: high }), placeTrain(buildTopology({ pieces: high }), {}, { piece: '0:1', path: 0, s: 100, dir: 1 }, 200)!.train);
    expect(crossedBy(crossingsOf({ pieces: [], scenery: [over('crossing', 300, 0)] }), above)).toEqual([]);
  });

  it('on a hill is on the track up there', () => {
    const up = (z: number): PlacedPiece[] => pieces.slice(0, 2).map((piece) => ({ ...piece, pose: { ...piece.pose, z } }));
    const crossing: SceneryItem = { id: 'up', kind: 'crossing', pose: throughPose(up(40), 300, 0, getSceneryDef('crossing'), 34, false, 0, () => 40)!, variant: 0 };
    expect(crossing.pose.z).toBe(40);
    const all = crossingsOf({ pieces: [], scenery: [crossing] });
    const trainAt = (z: number) => {
      const high = buildTopology({ pieces: up(z) });
      return trackUnder(high, placeTrain(high, {}, { piece: '0:1', path: 0, s: 100, dir: 1 }, 200)!.train);
    };
    expect(crossedBy(all, trainAt(40))).toEqual(['up']);
    expect(crossedBy(all, trainAt(0))).toEqual([]);
  });

  it('is nothing else that a line runs through, nor any other road', () => {
    expect(crossingsOf({ pieces: [], scenery: [over('engine-shed', 300, 0), { id: 'r', kind: 'road', pose: pose(0, 300), variant: 0 }] })).toEqual([]);
  });
});
