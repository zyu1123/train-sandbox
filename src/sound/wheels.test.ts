import { describe, expect, it } from 'vitest';
import { type PlacedPiece, type Topology, buildTopology, portPose, snapPose } from '../core/layout';
import { pose } from '../core/math';
import { getDef } from '../core/pieces';
import { type TrainState, advance, placeTrain } from '../core/train';
import { type Knock, groundUnder, knocksOf } from './wheels';

/** A line of these pieces, one after the other, each joined by its first port. */
function line(...defs: string[]): Topology {
  const pieces: PlacedPiece[] = [];
  for (const def of defs) {
    const last = pieces.at(-1);
    pieces.push({ id: `${pieces.length}`, def, pose: last ? snapPose(getDef(def), 0, portPose(last, 1)) : pose(0, 0, 0) });
  }
  return buildTopology({ pieces });
}

/** Two bogies, as far as their axles are behind the front of the train. */
const AXLES = [10, 24, 90, 104];

/** Go on by `far` in steps of `step`, and write down where the front of the train was at every knock. */
function ride(topo: Topology, from: TrainState, far: number, step: number): (Knock & { front: number })[] {
  const knocks: (Knock & { front: number })[] = [];
  let train = from;
  for (let gone = 0; gone < Math.abs(far); gone += step) {
    const d = Math.sign(far) * step;
    const before = Math.sign(far) * gone;
    train = advance(topo, {}, train, d).train;
    for (const knock of knocksOf(topo, train, d, AXLES)) knocks.push({ ...knock, front: before + knock.when * d });
  }
  return knocks;
}

const put = (topo: Topology, piece: string, s: number): TrainState => placeTrain(topo, {}, { piece, path: 0, s }, 114)!.train;

describe('the knocks of the wheels', () => {
  it('come from every axle at every joint, where it is', () => {
    const topo = line('S280', 'S280', 'S280', 'S280');
    // its front is 80 mm before the first joint that it comes to
    for (const step of [2, 7, 31]) {
      const knocks = ride(topo, put(topo, '0', 200), 500, step).filter(({ front }) => front <= 500);
      expect(knocks.map(({ axle }) => axle)).toEqual([0, 1, 2, 3, 0, 1, 2, 3]);
      [90, 104, 170, 184, 370, 384, 450, 464].forEach((at, i) => expect(knocks[i].front).toBeCloseTo(at, 6));
      expect(knocks.every(({ gap }) => gap === 'joint')).toBe(true);
    }
  });

  it('come from the last axle first when the train is pushed back', () => {
    const topo = line('S280', 'S280', 'S280', 'S280');
    const knocks = ride(topo, put(topo, '2', 200), -300, 3);
    expect(knocks.map(({ axle }) => axle)).toEqual([3, 2, 1, 0]);
    // the last axle is 96 mm past the joint, and the first one 190
    [-96, -110, -176, -190].forEach((at, i) => expect(knocks[i].front).toBeCloseTo(at, 6));
  });

  it('come from the frog of a turnout, and twice from a crossing', () => {
    const turnout = line('S280', 'PL541-15', 'S280');
    expect(ride(turnout, put(turnout, '0', 200), 200, 3).filter(({ gap }) => gap === 'frog').length).toBeGreaterThan(0);
    const crossing = line('S280', 'X37-90', 'S280');
    expect(ride(crossing, put(crossing, '0', 200), 300, 3).filter(({ gap }) => gap === 'cross')).toHaveLength(8);
  });

  it('come from no crossing on a turntable: only one of its tracks is there at a time', () => {
    const table: PlacedPiece = { id: 't', def: 'TT160', pose: pose(-106, 0) };
    const east: PlacedPiece = { id: 'e', def: 'S280', pose: snapPose(getDef('S280'), 0, portPose(table, 12)) };
    const topo = buildTopology({ pieces: [table, east] });
    const knocks = ride(topo, placeTrain(topo, {}, { piece: 't', path: 0, s: 160 }, 114)!.train, 200, 3);
    expect(knocks.map(({ gap }) => gap)).toEqual(['joint', 'joint', 'joint', 'joint']);
  });

  it('are not there while a train stands', () => {
    const topo = line('S280', 'S280');
    expect(knocksOf(topo, put(topo, '1', 10), 0, AXLES)).toEqual([]);
  });
});

describe('the ground under a train', () => {
  it('is that of the piece where that part of it is', () => {
    const topo = line('S280', 'C280-45', 'S280');
    const train = put(topo, '1', 60);
    expect(groundUnder(topo, train, 10).bend).toBeCloseTo(1 / 280);
    expect(groundUnder(topo, train, 100).bend).toBe(0);
    const bridge = line('TB280', 'TB280');
    expect(groundUnder(bridge, put(bridge, '1', 60), 10).frame).toBe('truss');
  });
});
