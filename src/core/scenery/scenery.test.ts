import { describe, expect, it } from 'vitest';
import { BOARD as board } from '../board';
import { type PlacedPiece, type SceneryItem, portPose, snapPose } from '../layout';
import { DEG, pose } from '../math';
import { getDef } from '../pieces';
import {
  footprintDistance,
  TRACK_CLEARANCE,
  getSceneryDef,
  linkedPose,
  sceneryConflict,
  standBack,
  trackHitsScenery,
  tracksidePose,
} from '.';

const item = (id: string, kind: string, x: number, y: number, h = 0): SceneryItem => ({
  id,
  kind,
  pose: pose(x, y, h),
  variant: 0.5,
});

/** Two straights end to end along the x axis, from 0 to 560. */
const line: PlacedPiece[] = [
  { id: 'a', def: 'S280', pose: pose() },
  { id: 'b', def: 'S280', pose: pose(280, 0, 0) },
];

describe('footprints', () => {
  it('measures from the edge of a round footprint', () => {
    const tree = item('t', 'tree', 100, 100);
    expect(footprintDistance(tree, 100, 100)).toBe(0);
    expect(footprintDistance(tree, 103, 100)).toBe(0);
    expect(footprintDistance(tree, 120, 100)).toBeCloseTo(15, 9);
  });

  it('measures from the edge of a turned rectangle', () => {
    // a platform is 140 × 22; turned a quarter it reaches 70 along y and 11 along x
    const slab = item('p', 'platform', 0, 0, 90 * DEG);
    expect(footprintDistance(slab, 0, 65)).toBe(0);
    expect(footprintDistance(slab, 10, 0)).toBe(0);
    expect(footprintDistance(slab, 0, 80)).toBeCloseTo(10, 9);
    expect(footprintDistance(slab, 21, 0)).toBeCloseTo(10, 9);
    expect(footprintDistance(slab, 14, 74)).toBeCloseTo(5, 9);
  });
});

describe('where scenery may stand', () => {
  it('not on the track, nor where a passing train would hit it', () => {
    expect(sceneryConflict(item('t', 'tree', 140, 0), line, [], board)).toBe('track');
    // the trunk stands on 5 mm, and its crown needs 28 more
    expect(sceneryConflict(item('t', 'tree', 140, 32.9), line, [], board)).toBe('track');
    expect(sceneryConflict(item('t', 'tree', 140, 33.1), line, [], board)).toBeNull();
    // a house is 42 deep, and stands clear of the trains
    const near = 21 + TRACK_CLEARANCE;
    expect(sceneryConflict(item('h', 'house', 140, near - 0.1), line, [], board)).toBe('track');
    expect(sceneryConflict(item('h', 'house', 140, near + 0.1), line, [], board)).toBeNull();
  });

  it('not off the edge of the board', () => {
    expect(sceneryConflict(item('h', 'house', 1180, 300), [], [], board)).toBe('outside');
    expect(sceneryConflict(item('h', 'house', 1170, 300), [], [], board)).toBeNull();
    expect(sceneryConflict(item('t', 'tree', 0, 597), [], [], board)).toBe('outside');
  });

  it('not on top of a building, though trees may crowd each other', () => {
    const house = item('h', 'house', 0, 200);
    expect(sceneryConflict(item('h2', 'house', 40, 210), [], [house], board)).toBe('scenery');
    expect(sceneryConflict(item('h2', 'house', 60, 200), [], [house], board)).toBeNull();
    expect(sceneryConflict(item('t', 'tree', 28, 200), [], [house], board)).toBe('scenery');
    expect(sceneryConflict(item('t', 'tree', 32, 200), [], [house], board)).toBeNull();
    const tree = item('t1', 'tree', 500, 200);
    expect(sceneryConflict(item('t2', 'conifer', 503, 200), [], [tree], board)).toBeNull();
  });

  it('an item is not in its own way', () => {
    const house = item('h', 'house', 0, 200);
    expect(sceneryConflict(house, [], [house], board)).toBeNull();
  });

  it('new track is kept off scenery too', () => {
    const house = item('h', 'house', 140, 30);
    expect(trackHitsScenery(line[0], [house])).toBe(true);
    expect(trackHitsScenery(line[1], [house])).toBe(false);
  });
});

describe('standing things beside the track', () => {
  const platform = getSceneryDef('platform');
  const mast = getSceneryDef('pole');

  it('a platform goes on the cursor side, edge to the rails, at 70 mm steps', () => {
    const below = tracksidePose(line, 200, -25, platform, 40);
    expect(below).toEqual({ x: 210, y: -22.8, z: 0, h: 0 });
    const above = tracksidePose(line, 200, 25, platform, 40);
    expect(above?.x).toBeCloseTo(210, 9);
    expect(above?.y).toBeCloseTo(22.8, 9);
    expect(Math.abs(above!.h)).toBeCloseTo(Math.PI, 9);
  });

  it('a platform placed there is clear of the track and of its neighbour', () => {
    const first = { ...item('p1', 'platform', 0, 0), pose: tracksidePose(line, 70, -25, platform, 40)! };
    const second = { ...item('p2', 'platform', 0, 0), pose: tracksidePose(line, 210, -25, platform, 40)! };
    expect(second.pose.x - first.pose.x).toBeCloseTo(140, 9);
    expect(sceneryConflict(first, line, [], board)).toBeNull();
    expect(sceneryConflict(second, line, [first], board)).toBeNull();
    // but not half a length along, on top of the first
    const half = { ...item('p3', 'platform', 0, 0), pose: tracksidePose(line, 140, -25, platform, 40)! };
    expect(sceneryConflict(half, line, [first], board)).toBe('scenery');
  });

  it('nothing snaps when the track is out of reach', () => {
    expect(tracksidePose(line, 200, 80, platform, 40)).toBeNull();
    expect(tracksidePose([], 200, 10, platform, 40)).toBeNull();
    expect(tracksidePose(line, 200, 10, getSceneryDef('tree'), 40)).toBeNull();
  });

  it('platforms keep to straight track; masts follow curves', () => {
    const curve: PlacedPiece = { id: 'c', def: 'C280-45', pose: pose() };
    expect(tracksidePose([curve], 100, -10, platform, 40)).toBeNull();
    // outside the curve, whose centre is at (0, 280)
    const at = tracksidePose([curve], 100, -10, mast, 40)!;
    expect(Math.hypot(at.x, at.y - 280)).toBeCloseTo(298.1, 6);
    expect(sceneryConflict({ ...item('m', 'pole', 0, 0), pose: at }, [curve], [], board)).toBeNull();
  });

  it('masts and signs hang on the side of a viaduct, but not on a bridge', () => {
    const on = (def: string, kind: string, z: number) => tracksidePose([{ id: 'v', def, pose: pose(0, 0, 0, z) }], 60, 15, getSceneryDef(kind), 40);
    for (const kind of ['pole', 'line-sign', 'signal']) {
      for (const def of ['S280', 'HS280', 'S280^20']) expect(on(def, kind, 55)?.z, `${kind} on ${def}`).toBeGreaterThanOrEqual(55);
      for (const def of ['TB280', 'TN140']) expect(on(def, kind, 55), `${kind} on ${def}`).toBeNull();
    }
    // on the ground masts stand beside points as well, and signals do not
    expect([on('PL541-15', 'pole', 0), on('PL541-15', 'signal', 0), on('PL541-15', 'pole', 55)].map(Boolean)).toEqual([true, false, false]);
  });

  it('on a turnout a platform takes the straight leg', () => {
    const turnout: PlacedPiece = { id: 't', def: 'PL541-15', pose: pose() };
    const beyond = { id: 's', def: 'S280', pose: snapPose(getDef('S280'), 0, portPose(turnout, 1)) };
    // near the diverging leg, which is curved, so the straight one is used
    const at = tracksidePose([turnout, beyond], 130, 30, platform, 40);
    expect(at?.y).toBeCloseTo(22.8, 9);
  });

  it('what an older layout has too near the track is moved out, and nothing else', () => {
    const old = [
      item('p', 'platform', 210, -22.3),
      item('m', 'pole', 100, 15, Math.PI),
      item('h', 'house', 140, 36),
      item('fine', 'platform', 70, 22.8, Math.PI),
    ];
    const now = standBack(old, line);
    expect(now[0].pose).toEqual({ x: 210, y: -22.8, z: 0, h: 0 });
    expect(now[1].pose.x).toBeCloseTo(100, 9);
    expect(now[1].pose.y).toBeCloseTo(18.1, 9);
    expect(now[2]).toBe(old[2]);
    expect(now[3]).toBe(old[3]);
    for (const moved of now.slice(0, 2)) expect(sceneryConflict(moved, line, [], board)).toBeNull();
  });

  it('stands further off where the track is wide, or bends sharply', () => {
    const beside = (def: string, kind = mast) => tracksidePose([{ id: 'w', def, pose: pose() }], 30, -20, kind, 40);
    /** From the middle of the track to the mast: the curves go round a spot on the y axis. */
    const off = (def: string, radius: number) => {
      const at = beside(def)!;
      return radius ? Math.hypot(at.x, at.y - radius) - radius : -at.y;
    };
    expect(off('S280', 0)).toBeCloseTo(18.1, 6);
    expect(off('S140-WT', 0)).toBeCloseTo(19.9, 6); // the paving is in the way
    expect(off('C140-60', 140)).toBeCloseTo(21.9, 6); // and here the ends of the cars
    for (const def of ['S280', 'S140-WT', 'C140-60', 'C103-60-WT']) {
      expect(sceneryConflict({ ...item('m', 'pole', 0, 0), pose: beside(def)! }, [{ id: 'w', def, pose: pose() }], [], board), def).toBeNull();
    }
    // a platform cannot stand further off, or nobody could get in: it has no place beside a wall or in a street
    expect(beside('S140-WT', platform)).toBeNull();
    expect(beside('DS280', platform)).toBeNull();
    expect(beside('S280-SL', platform)).not.toBeNull();
  });

  it('there is room for a mast between two tracks that points have put side by side', () => {
    // one 541-15 turnout and a curve do it, or else a ladder of them, each on the straight leg of the one before
    for (const apart of [2 * 541 * (1 - Math.cos(15 * DEG)), 140 * Math.sin(15 * DEG)]) {
      const pair: PlacedPiece[] = [line[0], { id: 'far', def: 'S280', pose: pose(0, apart, 0) }];
      for (const kind of ['pole', 'signal', 'signal-home']) {
        for (const [track, y] of [[pair[0], 10], [pair[1], apart - 10]] as const) {
          const at = tracksidePose([track], 140, y, getSceneryDef(kind), 40)!;
          expect(sceneryConflict({ ...item('m', kind, 0, 0), pose: at }, pair, [], board)).toBeNull();
        }
      }
    }
  });
});

describe('roads', () => {
  const road = getSceneryDef('road');
  const crossing = getSceneryDef('road-cross');
  const first = item('r1', 'road', 0, 0);

  it('run on from the open end nearest the cursor', () => {
    const right = linkedPose([first], 120, 5, road, 30);
    expect(right?.x).toBeCloseTo(140, 9);
    expect(right?.y).toBeCloseTo(0, 9);
    const left = linkedPose([first], -100, -8, road, 30);
    expect(left?.x).toBeCloseTo(-140, 9);
    expect(sceneryConflict({ ...first, id: 'r2', pose: right! }, [], [first], board)).toBeNull();
  });

  it('leave an end that is already joined alone', () => {
    const second = { ...first, id: 'r2', pose: pose(140, 0, 0) };
    const next = linkedPose([first, second], 150, 0, road, 400);
    // the middle of the pair is taken, so the nearest free place is beyond the second
    expect(next?.x).toBeCloseTo(280, 9);
  });

  it('turn a corner at a crossroads', () => {
    const at = linkedPose([first], 90, 0, crossing, 30)!;
    expect(at.x).toBeCloseTo(87, 9);
    const corner = { ...item('x', 'road-cross', 0, 0), pose: at };
    const up = linkedPose([first, corner], 87, 60, road, 30)!;
    expect(up.x).toBeCloseTo(87, 9);
    expect(up.y).toBeCloseTo(87, 9);
    expect(Math.abs(Math.sin(up.h))).toBeCloseTo(1, 9);
    expect(sceneryConflict({ ...first, id: 'r2', pose: up }, [], [first, corner], board)).toBeNull();
  });

  it('stay under the cursor when no road is near, and other things never join', () => {
    expect(linkedPose([first], 300, 0, road, 30)).toBeNull();
    expect(linkedPose([], 0, 0, road, 30)).toBeNull();
    expect(linkedPose([first], 120, 0, getSceneryDef('house'), 30)).toBeNull();
  });
});

describe('fields', () => {
  const field = getSceneryDef('field');
  const first = item('f1', 'field', 0, 0);

  it('lie side by side and end to end, all the same way round', () => {
    for (const [x, y, at] of [
      [120, 5, [140, 0]],
      [-120, 5, [-140, 0]],
      [10, 80, [0, 100]],
      [10, -80, [0, -100]],
    ] as const) {
      const next = linkedPose([first], x, y, field, 30)!;
      expect(next.x).toBeCloseTo(at[0], 9);
      expect(next.y).toBeCloseTo(at[1], 9);
      expect(next.h).toBeCloseTo(0, 9);
      expect(sceneryConflict({ ...first, id: 'f2', pose: next }, [], [first], board)).toBeNull();
    }
  });

  it('do not join roads', () => {
    expect(linkedPose([item('r', 'road', 0, 0)], 120, 5, field, 30)).toBeNull();
    expect(linkedPose([first], 120, 5, getSceneryDef('road'), 30)).toBeNull();
  });
});
