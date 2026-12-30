import { describe, expect, it } from 'vitest';
import { trackConflict } from './conflict';
import { type PlacedPiece, buildTopology, portPose, snapPose } from './layout';
import { compose, pose } from './math';
import { pathPoseAt } from './path';
import { PIECES, getDef } from './pieces';
import { type Seg, type Switches, type TrainState, mustCreep, neighbour, placeTrain, poseOnRoute } from './train';
import { carried, isOnBridge, nearestPlace, pathOn, placeAfter, standsOnBridge, stepsTo, tableAt } from './turntable';

const TABLES = PIECES.filter(({ places }) => places);
const shedsOf = (table: string) => PIECES.filter(({ shed }) => shed?.table === table);

/** A piece joined to one of the places of a turntable by such an end. */
const at = (table: PlacedPiece, place: number, id: string, def: string, port = 0): PlacedPiece => ({ id, def, pose: snapPose(getDef(def), port, portPose(table, place)) });
const T: PlacedPiece = { id: 't', def: 'TT160', pose: pose(300, -200, 0.7) };

describe('a turntable', () => {
  it('has all its places on one circle, and those of a path across from each other', () => {
    for (const { id, paths, places = 0, ports, bridge = 0 } of TABLES) {
      const r = paths[0].len / 2;
      expect(ports, id).toHaveLength(places);
      expect(bridge / 2 + 8, id).toBeLessThan(r);
      ports.forEach(({ pose: { x, y, h } }) => {
        expect(Math.hypot(x - r, y), id).toBeCloseTo(r, 6);
        // it faces straight away from the middle
        expect((x - r) * Math.cos(h) + y * Math.sin(h), id).toBeCloseTo(r, 6);
      });
    }
  });

  it('leads across the bridge only, and nowhere while that turns', () => {
    const pieces = [T, at(T, 3, 'a', 'S140'), at(T, 15, 'b', 'S140'), at(T, 4, 'c', 'S140')];
    const topo = buildTopology({ pieces });
    const into = (id: string, switches: Switches): Seg | null => neighbour(topo, switches, { piece: id, path: 0, dir: -1 }, 'front')?.seg ?? null;
    expect(into('a', { t: 3 })).toEqual({ piece: 't', path: 3, dir: 1 });
    expect(into('b', { t: 3 })).toEqual({ piece: 't', path: 3, dir: -1 });
    // the bridge lies the other way round, which makes no difference to the track
    expect(into('b', { t: 15 })).toEqual({ piece: 't', path: 3, dir: -1 });
    expect(neighbour(topo, { t: 3 }, { piece: 't', path: 3, dir: 1 }, 'front')?.seg.piece).toBe('b');
    expect(into('c', { t: 3 })).toBeNull();
    expect(into('a', { t: ~3 })).toBeNull();
    expect(mustCreep(topo, { piece: 't', path: 3 })).toBe(true);
    // nor can a train be put down where there is no bridge
    expect(placeTrain(topo, { t: 3 }, { piece: 't', path: 4, s: 106 }, 100)).toBeNull();
    expect(placeTrain(topo, { t: 3 }, { piece: 't', path: 3, s: 156 }, 100)).not.toBeNull();
  });

  it('turns to a place by the shorter way, with whichever end is nearer', () => {
    expect(stepsTo(24, 0, 3)).toBe(3);
    expect(stepsTo(24, 0, 22)).toBe(-2);
    expect(stepsTo(24, 0, 12)).toBe(0);
    expect(stepsTo(24, 23, 2)).toBe(3);
    expect(stepsTo(24, 5, 15)).toBe(-2);
    for (let state = 0; state < 36; state++) {
      for (let place = 0; place < 36; place++) {
        const steps = stepsTo(36, state, place);
        expect(Math.abs(steps)).toBeLessThanOrEqual(9);
        expect(Math.abs(placeAfter(36, state, steps) - place) % 18).toBe(0);
      }
    }
  });

  it('knows which of its places is pointed at, and when it is the bridge', () => {
    for (const def of TABLES) {
      def.ports.forEach(({ pose: { x, y } }, place) => expect(nearestPlace(def, x + 3, y - 3), def.id).toBe(place));
      const r = def.paths[0].len / 2;
      expect(isOnBridge(def, 0, r + 60, 4)).toBe(true);
      expect(isOnBridge(def, 0, r, 60)).toBe(false);
      expect(isOnBridge(def, def.places! / 4, r, 60)).toBe(true);
      expect(isOnBridge(def, 0, 4, 0)).toBe(false);
    }
  });

  it('takes a train round that stands on its bridge, facing the way that the bridge does', () => {
    const topo = buildTopology({ pieces: [T] });
    const def = getDef(T.def);
    const middle = compose(T.pose, pose(106, 0));
    const front = ({ route, front }: TrainState) => poseOnRoute(topo, route, front);
    for (const [from, dir] of [[2, 1], [2, -1], [20, 1], [20, -1]] as const) {
      const { train } = placeTrain(topo, { t: from }, { piece: 't', path: pathOn(def, from)!, s: 106 + dir * 60, dir }, 130)!;
      expect(standsOnBridge(def, 't', train)).toBe(true);
      const before = front(train);
      for (const to of [2, 3, 11, 12, 14, 23]) {
        const after = front(carried(train, 24, from, to));
        const turned = compose({ ...middle, h: ((to - from) * Math.PI) / 12 }, pose(before.x - middle.x, before.y - middle.y));
        expect([after.x, after.y].map((v) => +v.toFixed(6))).toEqual([turned.x, turned.y].map((v) => +v.toFixed(6)));
      }
    }
    const { train } = placeTrain(topo, { t: 0 }, { piece: 't', path: 0, s: 199 }, 100)!;
    expect(standsOnBridge(def, 't', train), 'one that is half over the rim').toBe(false);
  });

  it('is what a click on a track is about that leads to it', () => {
    const topo = buildTopology({ pieces: [T, at(T, 3, 'a', 'S140'), at(T, 12, 'shed', 'ES160'), { id: 'far', def: 'S140', pose: pose(-900, 0) }] });
    const place = (id: string, x: number, y: number): number => {
      const { x: px, y: py } = compose(topo.pieces.get(id)!.pose, pose(x, y));
      const on = tableAt(topo, id, px, py)!;
      const { x: tx, y: ty } = compose({ x: 0, y: 0, z: 0, h: -T.pose.h }, pose(on.x - T.pose.x, on.y - T.pose.y));
      return nearestPlace(getDef(T.def), tx, ty);
    };
    expect(place('a', 100, 5)).toBe(3);
    // each stall of a shed has a place of its own
    expect(getDef('ES160').paths.map((path) => { const { x, y } = pathPoseAt(path, 120); return place('shed', x, y); })).toEqual([12, 13, 11]);
    expect(tableAt(topo, 'far', 0, 0)).toBeNull();
  });
});

describe('an engine shed', () => {
  it('has all its tracks joined to the turntable that it is for, and none may stand at another one', () => {
    for (const table of TABLES) {
      const placed: PlacedPiece = { id: 't', def: table.id, pose: pose() };
      for (const { id, system } of PIECES.filter(({ shed }) => shed)) {
        const shed = at(placed, 5, 's', id);
        const mine = shedsOf(table.id).some((one) => one.id === id);
        const joined = [...buildTopology({ pieces: [placed, shed] }).joints.keys()].filter((key) => key.startsWith('s'));
        if (mine) expect(joined, `${id} at ${table.id}`).toHaveLength(3);
        expect(trackConflict(shed, [placed]), `${id} at ${table.id}`).toBe(mine ? null : system === table.system ? 'table' : 'joint');
      }
    }
  });

  it('leaves room for another one on either side, and for a track', () => {
    for (const { id, places = 0, system } of TABLES) {
      const table: PlacedPiece = { id: 't', def: id, pose: pose() };
      const [{ id: shed }] = shedsOf(id);
      const first = at(table, 0, 'a', shed);
      expect(trackConflict(at(table, 3, 'b', shed), [table, first]), id).toBeNull();
      expect(trackConflict(at(table, places - 3, 'b', shed), [table, first]), id).toBeNull();
      const straight = system === 'k' ? 'KS248' : 'S280';
      expect(trackConflict(at(table, 2, 'b', straight), [table, first]), id).toBeNull();
      expect(trackConflict(at(table, 1, 'b', straight), [table, first]), id).toBe('overlap');
      // nor does any other track lead through its walls
      const { doors, back, from } = getDef(shed).shed!;
      const across: PlacedPiece = { id: 'c', def: 'S140', pose: compose(first.pose, pose((doors + back) / 2 - from, -70, Math.PI / 2)) };
      expect(trackConflict(across, [first]), id).toBe('overlap');
    }
  });
});
