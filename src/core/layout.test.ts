import { describe, expect, it } from 'vitest';
import { BOARD, tableOf } from './board';
import { insideBoard, overlapsAny } from './conflict';
import { type Pose, compose, normAngle, pose } from './math';
import { pathPoseAt } from './path';
import { PIECES, getDef } from './pieces';
import {
  type PlacedPiece,
  buildTopology,
  nearestFreePort,
  nearestOnPiece,
  nearestTrackPoint,
  portPose,
  snapPose,
} from './layout';

/** Lay two-ended pieces end to end, each joined by its port 0. */
function chain(defs: string[], from: Pose = pose()): PlacedPiece[] {
  let end = from;
  return defs.map((def, i) => {
    const piece = { id: `c${i}`, def, pose: snapPose(getDef(def), 0, end) };
    end = portPose(piece, 1);
    return piece;
  });
}

const join = (id: string, def: string, port: number, at: Pose): PlacedPiece => ({
  id,
  def,
  pose: snapPose(getDef(def), port, at),
});

describe('joining pieces', () => {
  it('a snapped port lands on the open end, facing it', () => {
    const target = pose(123.4, -56.7, 0.83);
    for (const def of PIECES) {
      for (let port = 0; port < def.ports.length; port++) {
        const p = portPose(join('x', def.id, port, target), port);
        expect(p.x).toBeCloseTo(target.x, 9);
        expect(p.y).toBeCloseTo(target.y, 9);
        expect(normAngle(p.h - target.h - Math.PI)).toBeCloseTo(0, 9);
      }
    }
  });

  it('eight 45° curves close into a circle with no open ends', () => {
    const topo = buildTopology({ pieces: chain(Array(8).fill('C280-45')) });
    expect(topo.freePorts).toHaveLength(0);
    expect(topo.joints.size).toBe(16);
  });

  it('a row of straights is open at its two ends only', () => {
    const topo = buildTopology({ pieces: chain(['S280', 'S140', 'S70'], pose(50, 60, 1)) });
    expect(topo.freePorts.map((p) => `${p.ref.piece}:${p.ref.port}`).sort()).toEqual(['c0:0', 'c2:1']);
    expect(topo.joints.get('c0:1')).toEqual({ piece: 'c1', port: 0 });
    expect(topo.joints.get('c1:0')).toEqual({ piece: 'c0', port: 1 });
  });

  it('what is joined stays the same as long as only scenery is put down, and with it all that was found out by it', () => {
    const at = pose(0, 200);
    const layout = { board: BOARD, pieces: chain(['S280', 'S140']), scenery: [{ id: 'a', kind: 'signal', pose: at, variant: 0 }] };
    const topo = buildTopology(layout);
    const tree = { ...layout, scenery: [...layout.scenery, { id: 'b', kind: 'tree', pose: at, variant: 0 }] };
    expect(buildTopology(tree, { layout, topo })).toBe(topo);
    const signal = { ...tree, scenery: [...tree.scenery, { id: 'c', kind: 'signal', pose: at, variant: 0 }] };
    const more = buildTopology(signal, { layout: tree, topo });
    expect(more.signals.map(({ id }) => id)).toEqual(['a', 'c']);
    expect(more.pieces).toBe(topo.pieces);
    const track = { ...tree, pieces: [...tree.pieces, join('d', 'S70', 0, portPose(tree.pieces[1], 1))] };
    expect(buildTopology(track, { layout: tree, topo })).toEqual(buildTopology(track));
  });

  it('pieces that merely lie near each other are not joined', () => {
    const a = { id: 'a', def: 'S280', pose: pose() };
    const b = { id: 'b', def: 'S280', pose: pose(283, 0, 0) };
    const c = { id: 'c', def: 'S280', pose: pose(280, 0, 0.2) };
    expect(buildTopology({ pieces: [a, b] }).joints.size).toBe(0);
    expect(buildTopology({ pieces: [a, c] }).joints.size).toBe(0);
  });

  it('a turnout and a reversed 541-15 curve reach the parallel track 37 mm over', () => {
    const turnout = { id: 't', def: 'PL541-15', pose: pose() };
    const back = join('c', 'C541-15', 1, portPose(turnout, 2));
    const end = portPose(back, 0);
    expect(end.x).toBeCloseTo(280.04, 2);
    expect(end.y).toBeCloseTo(36.87, 2);
    expect(end.h).toBeCloseTo(0, 9);
  });

  it('finds the open end nearest the cursor, within reach', () => {
    const topo = buildTopology({ pieces: chain(['S280']) });
    expect(nearestFreePort(topo.freePorts, 270, 12, 40)?.ref).toEqual({ piece: 'c0', port: 1 });
    expect(nearestFreePort(topo.freePorts, 140, 0, 40)).toBeNull();
  });
});

describe('footprints', () => {
  it('a piece laid on top of another overlaps it', () => {
    const [a] = chain(['S280']);
    expect(overlapsAny({ ...a, id: 'b' }, [a])).toBe(true);
    expect(overlapsAny({ id: 'b', def: 'C280-45', pose: a.pose }, [a])).toBe(true);
  });

  it('a piece joined end to end does not', () => {
    const [a, b, c] = chain(['S280', 'C280-45', 'S70']);
    expect(overlapsAny(b, [a, c])).toBe(false);
    expect(overlapsAny(c, [a, b])).toBe(false);
  });

  it('parallel tracks 37 mm apart do not', () => {
    const a = { id: 'a', def: 'S280', pose: pose() };
    const b = { id: 'b', def: 'S280', pose: pose(0, 37, 0) };
    expect(overlapsAny(b, [a])).toBe(false);
  });

  it('both legs of a turnout can be continued', () => {
    const t = { id: 't', def: 'PR541-15', pose: pose() };
    const straight = join('s', 'S280', 0, portPose(t, 1));
    const curve = join('c', 'C541-15', 0, portPose(t, 2));
    expect(overlapsAny(straight, [t])).toBe(false);
    expect(overlapsAny(curve, [t, straight])).toBe(false);
    expect(overlapsAny(straight, [t, curve])).toBe(false);
  });

  it('a curve swung back across the main line is caught', () => {
    const t = { id: 't', def: 'PR541-15', pose: pose() };
    const straight = join('s', 'S280', 0, portPose(t, 1));
    const across = join('c', 'C280-45', 0, portPose(t, 2));
    expect(overlapsAny(across, [t, straight])).toBe(true);
  });

  it('a piece may end beside another track, but not on it', () => {
    const track = { id: 'x', def: 'S280', pose: pose(0, -140, Math.PI / 2) };
    const west = (gap: number) => ({ id: 'w', def: 'S70', pose: pose(-70 - gap, 0) });
    for (const [gap, bad] of [[0, true], [8, true], [13, false]] as const) {
      expect(overlapsAny(west(gap), [track]), `${gap} mm`).toBe(bad);
      expect(overlapsAny(track, [west(gap)]), `${gap} mm`).toBe(bad);
    }
    // a line high enough above it is in nobody's way
    expect(overlapsAny(west(0), [{ ...track, def: 'HS280', pose: pose(0, -140, Math.PI / 2, 55) }])).toBe(false);
  });

  it('two ends may be as near to each other as they like, but no third one comes where two are joined', () => {
    const [west, east, south] = [pose(-70, 0), pose(0, 0), pose(0, -70, Math.PI / 2)].map((at, i) => ({ id: `e${i}`, def: 'S70', pose: at }));
    expect(overlapsAny({ ...east, pose: pose(3, 0) }, [west])).toBe(false);
    expect(overlapsAny(south, [west])).toBe(false);
    expect(overlapsAny(east, [west, south])).toBe(true);
  });

  it('knows the edge of the board', () => {
    const board = tableOf(600, 400);
    expect(insideBoard({ id: 'a', def: 'S280', pose: pose(-140, 0, 0) }, board)).toBe(true);
    expect(insideBoard({ id: 'a', def: 'S280', pose: pose(20, 0, 0) }, board)).toBe(false);
    expect(insideBoard({ id: 'a', def: 'S280', pose: pose(-140, 195, 0) }, board)).toBe(false);
  });
});

describe('picking a spot on the track', () => {
  it('finds the point under the cursor on every kind of piece', () => {
    for (const def of PIECES) {
      const piece = { id: 'p', def: def.id, pose: pose(300, -120, 1.1) };
      def.paths.forEach((path, index) => {
        for (const fraction of [0.1, 0.5, 0.9]) {
          const s = path.len * fraction;
          // a point 3 mm to the left of the centre line
          const on = compose(piece.pose, pathPoseAt(path, s));
          const hit = nearestOnPiece(piece, on.x - 3 * Math.sin(on.h), on.y + 3 * Math.cos(on.h));
          expect(hit.dist).toBeLessThanOrEqual(3 + 1e-9);
          if (def.paths.length === 1) {
            expect(hit.path).toBe(index);
            expect(hit.s).toBeCloseTo(s, 6);
            expect(hit.dist).toBeCloseTo(3, 6);
          }
        }
      });
    }
  });

  it('accepts a click near the track, and picks the nearer of two tracks', () => {
    const near = { id: 'near', def: 'S280', pose: pose() };
    const far = { id: 'far', def: 'S280', pose: pose(0, 37, 0) };
    expect(nearestTrackPoint([near, far], 100, 15, 45)).toEqual({ piece: 'near', path: 0, s: 100 });
    expect(nearestTrackPoint([near, far], 100, 25, 45)).toEqual({ piece: 'far', path: 0, s: 100 });
    expect(nearestTrackPoint([near, far], 100, -60, 45)).toBeNull();
    expect(nearestTrackPoint([], 0, 0, 45)).toBeNull();
  });

  it('clamps to the end of the piece when the cursor is beyond it', () => {
    const piece = { id: 'p', def: 'C280-45', pose: pose() };
    expect(nearestOnPiece(piece, -50, -5).s).toBe(0);
    expect(nearestOnPiece(piece, 400, 300).s).toBeCloseTo(getDef('C280-45').paths[0].len, 9);
  });
});
