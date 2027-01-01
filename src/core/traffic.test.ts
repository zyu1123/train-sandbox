import { describe, expect, it } from 'vitest';
import { type PlacedPiece, type Topology, type TrackPoint, buildTopology, portKey, portPose, snapPose } from './layout';
import { type Pose, pose } from './math';
import { getDef } from './pieces';
import { sampleById } from './samples';
import { Track } from './samples/kit';
import { type Hold, PASSING, clearOfItself, holdOf, inTheWay, isOverItself, sharedAlong, trackBeyond, trackUnder } from './traffic';
import { type Switches, type TrainState, advance, placeTrain, poseOnRoute } from './train';
import { toHold, wayAhead } from './way';

/** The track laid with the tools of the samples. */
function lay(build: (track: Track) => void) {
  const track = new Track();
  build(track);
  return { track, topo: buildTopology({ pieces: track.pieces }) };
}

const total = (stretches: Iterable<{ from: number; to: number }>): number =>
  [...stretches].reduce((sum, { from, to }) => sum + Math.abs(to - from), 0);

describe('the track a train is on', () => {
  const { layout, trains: [{ at: trainAt }] } = sampleById('town')!.build();
  const topo = buildTopology(layout);

  it('is as long as the train, and what lies beyond either end follows on from it', () => {
    let train = placeTrain(topo, {}, trainAt, 545)!.train;
    for (let i = 0; i < 40; i++) {
      train = advance(topo, {}, train, 97).train;
      const under = trackUnder(topo, train);
      expect(total(under)).toBeCloseTo(545, 6);
      expect(total(trackBeyond(topo, {}, train, 1, 700))).toBeCloseTo(700, 6);
      expect(total(trackBeyond(topo, {}, train, -1, 700))).toBeCloseTo(700, 6);
      // the first bit of what lies ahead begins where the train ends, and likewise behind
      const [ahead] = trackBeyond(topo, {}, train, 1, 20);
      const [behind] = trackBeyond(topo, {}, train, -1, 20);
      const front = poseOnRoute(topo, train.route, train.front);
      const rear = poseOnRoute(topo, train.route, train.front - train.length);
      expect(Math.hypot(ahead.x - front.x, ahead.y - front.y)).toBeLessThan(12);
      expect(Math.hypot(behind.x - rear.x, behind.y - rear.y)).toBeLessThan(12);
      expect(Math.hypot(ahead.x - rear.x, ahead.y - rear.y)).toBeGreaterThan(300);
    }
  });
});

describe('two lines side by side', () => {
  /** A straight line, and another one so far beside it that ends in a curve away from it. */
  const table = (apart: number) => {
    const { track, topo } = lay((t) => {
      t.line(pose(0, 0), 'S280*5');
      t.line(pose(0, apart), 'S280*3 L280');
    });
    const on = (n: number, length: number): TrainState => placeTrain(topo, {}, { piece: track.pieces[n].id, path: 0, s: 200 }, length)!.train;
    return { track, topo, on };
  };
  const narrow = (topo: Topology) => ({ ...topo, elbow: 10.4 });

  it('have room for trains that are known to be narrow enough, as far as both are straight', () => {
    const { topo, on } = table(21);
    const known = (n: number) => [holdOf(narrow(topo), {}, 1, on(n, 300), 0)];
    expect(inTheWay(narrow(topo), on(6, 300), known(1))).toBeNull();
    // it would be as if there were no train of which nothing is known
    expect(inTheWay(topo, on(6, 300), known(1))).toBe(1);
    expect(inTheWay(narrow(topo), on(6, 300), [holdOf(topo, {}, 1, on(1, 300), 0)])).toBe(1);
    // the last 90 mm before the curve are not for two at a time: something swings out there
    expect(inTheWay(narrow(topo), on(7, 100), known(2))).toBe(1);
    const way = wayAhead(narrow(topo), {}, on(6, 300), 1, 1000, [holdOf(narrow(topo), {}, 1, on(4, 1200), 0)]);
    expect(way).toMatchObject({ by: 1, room: expect.closeTo(840 - 90 - 480, 0) });
    // and with less room between them than they need nobody gets past
    const close = table(20);
    expect(inTheWay(narrow(close.topo), close.on(6, 300), [holdOf(narrow(close.topo), {}, 1, close.on(1, 300), 0)])).toBe(1);
  });

  it('are nothing that is for one train at a time if there is room for any two', () => {
    const shared = (apart: number): number => {
      const { track, topo } = table(apart);
      return sharedAlong(topo, { piece: track.pieces[0], index: 0, path: getDef('S280').paths[0], key: portKey('s1', 0), from: 0, to: 280, x: 0, y: 0, radius: 0 }).length;
    };
    expect([22, 24, 30].map(shared)).toEqual([1, 0, 0]);
  });
});

describe('one train behind another', () => {
  const { track, topo } = lay((t) => t.line(pose(-1000, 0), 'S280*8'));
  const on = (x: number, length: number, dir: 1 | -1 = 1): TrainState =>
    placeTrain(topo, {}, { piece: track.pieces[Math.floor(x / 280)].id, path: 0, s: x % 280, dir }, length)!.train;

  it('can go up to it, and no further', () => {
    const first = holdOf(topo, {}, 1, on(1500, 400), 0);
    const way = wayAhead(topo, {}, on(600, 300), 1, 5000, [first]);
    expect(way.by).toBe(1);
    expect(way.room).toBeCloseTo(1100 - 600 - PASSING, 3);
    // the other way the line is clear until it ends
    expect(wayAhead(topo, {}, on(600, 300), -1, 5000, [first])).toMatchObject({ room: 300, by: null, shared: [], blocks: [], red: null });
  });

  it('keeps out of what the one ahead needs to stop if that comes towards it', () => {
    const coming = holdOf(topo, {}, 2, on(1500, 400, -1), 250);
    // its front is at 1500 and points this way, with 250 mm of track in front of that
    const way = wayAhead(topo, {}, on(600, 300), 1, 5000, [coming]);
    expect(way).toMatchObject({ room: expect.closeTo(1250 - 600 - PASSING, 3), by: 2, shared: [] });
  });

  it('is not held up by something further off than it looks', () => {
    const first = holdOf(topo, {}, 1, on(1500, 400), 0);
    expect(wayAhead(topo, {}, on(600, 300), 1, 400, [first])).toMatchObject({ room: 400, by: null, shared: [], blocks: [], red: null });
  });

  it('names the nearest of several', () => {
    const others = [holdOf(topo, {}, 7, on(2000, 200), 0), holdOf(topo, {}, 4, on(1300, 200), 0)];
    expect(wayAhead(topo, {}, on(600, 300), 1, 5000, others).by).toBe(4);
    expect(inTheWay(topo, on(1150, 300), others)).toBe(4);
    expect(inTheWay(topo, on(600, 300), others)).toBeNull();
  });
});

describe('a passing loop', () => {
  // from the left: points, three straights on the main line, points, and the loop beside it
  const { track, topo } = lay((t) => {
    const lead = t.line(pose(-1100, 0), 'S280*2');
    const west = t.split('L', lead.end);
    const main = t.line(west.on, 'S280*3');
    const east = t.merge('R', main.end);
    t.line(west.off, 'R541 S280*2 R541');
    t.line(east.on, 'S280*2');
  });
  const [west] = track.pieces.filter((p) => getDef(p.def).states).map((p) => p.id);
  const loop = track.pieces.filter((p) => p.pose.y > 30 && p.def === 'S280').map((p) => p.id);
  const main = track.pieces.filter((p) => p.def === 'S280' && Math.abs(p.pose.y) < 1).map((p) => p.id);

  it('lets a train by on either side of one standing in it', () => {
    const standing = placeTrain(topo, {}, { piece: loop[1], path: 0, s: 260 }, 480)!.train;
    const held = [holdOf(topo, {}, 1, standing, 0)];
    const other = placeTrain(topo, {}, { piece: main[1], path: 0, s: 100 }, 200)!.train;
    expect(wayAhead(topo, {}, other, 1, 1700, held).by).toBeNull();
    // but not if the points are set for the loop
    const wrong = wayAhead(topo, { [west]: 1 }, other, 1, 1700, held);
    expect(wrong.by).toBe(1);
    expect(wrong.room).toBeGreaterThan(400);
  });

  it('stops a train at the end of the loop while the main line is taken, clear of whatever goes by', () => {
    const passing = placeTrain(topo, {}, { piece: main[5], path: 0, s: 100 }, 600)!.train; // over the points
    const waits = placeTrain(topo, {}, { piece: loop[1], path: 0, s: 100 }, 300)!.train;
    const { room, by } = wayAhead(topo, {}, waits, 1, 3000, [holdOf(topo, {}, 9, passing, 0)]);
    expect(by).toBe(9);
    // the loop bends back towards the main line for 141.6 mm before the points begin
    expect(room).toBeGreaterThan(180);
    expect(room).toBeLessThan(180 + 141.6);
    const { train } = advance(topo, {}, waits, room);
    const front = poseOnRoute(topo, train.route, train.front);
    expect(front.y).toBeCloseTo(PASSING, 0);
    expect(front.y).toBeGreaterThan(PASSING);
    // there it is not in the way of the other either, whichever way that goes
    const held = [holdOf(topo, {}, 3, advance(topo, {}, waits, room - 1).train, 0)];
    for (const dir of [1, -1] as const) expect(wayAhead(topo, {}, passing, dir, 5000, held).by).toBeNull();
  });

  it('is first come first served at the points where it ends', () => {
    const inLoop = placeTrain(topo, {}, { piece: loop[1], path: 0, s: 200 }, 300)!.train;
    const onMain = placeTrain(topo, {}, { piece: main[4], path: 0, s: 60 }, 300)!.train;
    // both are heading for the east points; whoever has them already keeps the other out
    const first = holdOf(topo, {}, 1, onMain, 600);
    const second = holdOf(topo, {}, 2, inLoop, 600);
    expect(wayAhead(topo, {}, inLoop, 1, 2000, [first])).toMatchObject({ by: 1 });
    expect(wayAhead(topo, {}, onMain, 1, 2000, [second])).toMatchObject({ by: 2 });
    // and nobody does before it needs them
    expect(wayAhead(topo, {}, inLoop, 1, 700, [holdOf(topo, {}, 1, onMain, 0)]).by).toBeNull();
  });
});

describe('tracks side by side', () => {
  const { topo } = lay((t) => {
    t.line(pose(-600, 0), 'L280*4 S280*4 L280*4 S280*4');
    t.line(pose(-600, -37), 'L317*4 S280*4 L317*4 S280*4');
  });
  const ids = [...topo.pieces.keys()];

  it('do not get in each other\'s way anywhere, on the straight or in the curves', () => {
    const outer = placeTrain(topo, {}, { piece: ids[16], path: 0, s: 5 }, 2500)!.train;
    const held: Hold[] = [holdOf(topo, {}, 1, outer, 1400)];
    const inner = placeTrain(topo, {}, { piece: ids[0], path: 0, s: 5 }, 500)!.train;
    expect(wayAhead(topo, {}, inner, 1, 4000, held)).toMatchObject({ room: expect.closeTo(4000, 6), by: null, shared: [] });
    expect(wayAhead(topo, {}, inner, -1, 4000, held).by).toBeNull();
  });
});

describe('a crossing', () => {
  const across: PlacedPiece = { id: 'x', def: 'X37-90', pose: pose(-18.5, 0) };
  const arm = (id: string, from: Pose): PlacedPiece => ({ id, def: 'S280', pose: snapPose(getDef('S280'), 0, from) });
  const topo = buildTopology({ pieces: [across, ...[0, 1, 2, 3].map((port) => arm(`a${port}`, portPose(across, port)))] });
  /** With its front so many millimetres before the middle of the crossing, on its way out by the arm `a1` or `a3`. */
  const coming = (arm: 'a0' | 'a2', before: number, length = 100): TrainState =>
    placeTrain(topo, {}, { piece: arm, path: 0, s: before - 18.5, dir: -1 }, length)!.train;

  const held = (train: TrainState, claim = 0) => [holdOf(topo, {}, 1, train, claim)];

  it('is held by the first train until its rear is clear of the other track', () => {
    const waits = coming('a2', 150);
    // on its way, but it could still stop
    expect(wayAhead(topo, {}, waits, 1, 400, held(coming('a0', 90), 40)).by).toBeNull();
    // too late to stop
    const kept = wayAhead(topo, {}, waits, 1, 400, held(coming('a0', 90), 120));
    expect(kept.by).toBe(1);
    expect(kept.room).toBeLessThan(150 - PASSING);
    expect(kept.room).toBeGreaterThan(150 - PASSING - 2);
    const over = (gone: number) => advance(topo, {}, coming('a0', 90), 90 + 100 + gone).train;
    expect(wayAhead(topo, {}, waits, 1, 400, held(over(PASSING - 2))).by).toBe(1);
    expect(wayAhead(topo, {}, waits, 1, 400, held(over(PASSING + 2))).by).toBeNull();
  });

  it('is taken as a whole or not at all, so that two trains cannot each have a part of it', () => {
    const way = wayAhead(topo, {}, coming('a0', 100), 1, 400);
    expect(way).toMatchObject({ room: 118.5 + 280, by: null });
    const [[from, to]] = way.shared;
    // it is known to a millimetre or two, and never thought to be shorter than it is
    for (const beyond of [100 - PASSING - from, to - 100 - PASSING]) {
      expect(beyond).toBeGreaterThanOrEqual(0);
      expect(beyond).toBeLessThan(2);
    }
    expect([from - 5, from + 1, 100, to + 5].map((needed) => toHold(way, needed))).toEqual([from - 5, to, to, to + 5]);
    // the other one has come only as far as the edge of it, yet there is no going on
    const waits = wayAhead(topo, {}, coming('a2', 150), 1, 400, held(coming('a0', 100), toHold(way, from + 1)));
    expect(waits.by).toBe(1);
    expect(waits.room).toBeCloseTo(from + 50, 6);
    // one that is on it already goes on as far as it can
    const inside = wayAhead(topo, {}, coming('a2', 20), 1, 400, held(coming('a0', 25)));
    expect(inside).toMatchObject({ room: expect.closeTo(20 - Math.sqrt(PASSING ** 2 - 25 ** 2), 1), by: 1, shared: [[0, to - 80]] });
  });

  it('is looked at to its end even if that is further than was asked for', () => {
    const { room, by, shared } = wayAhead(topo, {}, coming('a0', 100), 1, 90);
    expect(by).toBeNull();
    expect(room).toBe(shared[0][1]);
    expect(wayAhead(topo, {}, coming('a0', 100), 1, 50)).toMatchObject({ room: 50, by: null });
  });
});

describe('a train that comes to its own cars', () => {
  const ahead = (topo: ReturnType<typeof buildTopology>, train: TrainState, dir: 1 | -1 = 1): number => clearOfItself(topo, train, dir, trackBeyond(topo, {}, train, dir, 5000));

  it('never does so on a ring that is longer than it, and has no place on a shorter one', () => {
    const { track, topo } = lay((t) => t.line(pose(-280, 0), 'S280*2 L280*4 S280*2 L280*4'));
    const round = 4 * 280 + 2 * Math.PI * 280;
    const on = (length: number): TrainState => placeTrain(topo, {}, { piece: track.pieces[0].id, path: 0, s: 100 }, length)!.train;
    for (const spare of [500, PASSING + 5]) {
      expect(isOverItself(topo, on(round - spare))).toBe(false);
      for (const dir of [1, -1] as const) expect(ahead(topo, on(round - spare), dir)).toBe(Infinity);
    }
    for (const spare of [PASSING - 5, 0, -300]) expect(isOverItself(topo, on(round - spare))).toBe(true);
  });

  it('stops before the crossing that the last of them are still on', () => {
    // over the crossing, round three quarters of a circle, and over it again
    const track = new Track();
    const across = track.add('X37-90', pose(-18.5, 0));
    const towards = (x: number, y: number): Pose => [0, 1, 2, 3].map((port) => portPose(across, port)).find((at) => at.x * x + at.y * y > 18)!;
    const west = track.line(towards(-1, 0), 'S280*9');
    track.line(towards(1, 0), 'S280 S18.5 L317*6 S280 S18.5');
    track.line(towards(0, -1), 'S280*9');
    const topo = buildTopology({ pieces: track.pieces });
    const loop = 317 * (2 + 1.5 * Math.PI);
    /** A train whose front is so far beyond the middle of the crossing. */
    const over = (length: number, beyond: number): TrainState =>
      advance(topo, {}, placeTrain(topo, {}, { piece: west.laid[0].piece.id, path: 0, s: 31.5, dir: -1 }, length)!.train, 50 + beyond).train;
    for (const beyond of [100, 400, 900]) {
      expect(ahead(topo, over(loop - 65, beyond))).toBe(Infinity);
      for (const more of [40, 200]) {
        const long = over(loop + more, beyond);
        expect(Math.abs(ahead(topo, long) - (loop - beyond - PASSING))).toBeLessThan(2);
        expect(wayAhead(topo, {}, long, 1, 4000)).toMatchObject({ self: true, by: null });
        // there is nothing in its way back
        expect(wayAhead(topo, {}, long, -1, 4000).self).toBe(false);
      }
    }
    // nobody could put it down like that
    expect(isOverItself(topo, over(loop - 65, loop + 100))).toBe(false);
    expect(isOverItself(topo, over(loop + 200, loop + 100))).toBe(true);
  });
});

describe('the parts that are for one train at a time', () => {
  /** Where they are on the way of a train that goes once round the table, or as far as it gets. */
  const sharedOn = (id: string, at: TrackPoint, enough: number, switches: Switches = {}) => {
    const { layout } = sampleById(id)!.build();
    const topo = buildTopology(layout);
    return wayAhead(topo, switches, placeTrain(topo, switches, at, 300)!.train, 1, enough).shared.map(([a, b]) => b - a);
  };

  it('are the legs of points as far as these are near each other, and no more of the line', () => {
    const { layout, trains } = sampleById('town')!.build();
    const lengths = sharedOn('town', trains[0].at, 3500);
    // the points at either end of the loop
    expect(lengths.length).toBe(2);
    for (const length of lengths) {
      expect(length).toBeGreaterThan(140);
      expect(length).toBeLessThan(240);
    }
    expect(layout.pieces.filter((p) => getDef(p.def).states).length).toBe(2);
  });

  it('are found right again after every change of the track, though only what lies around it is looked at anew', () => {
    const sharedOnAll = (pieces: PlacedPiece[]) => {
      const topo = buildTopology({ pieces });
      return pieces.flatMap((piece) => getDef(piece.def).paths.map((path, index) =>
        [portKey(piece.id, index), sharedAlong(topo, { piece, index, path, key: portKey(piece.id, index), from: 0, to: path.len, x: 0, y: 0, radius: 0 })]));
    };
    for (const id of ['city', 'yard']) {
      let { pieces } = sampleById(id)!.build().layout;
      const taken: PlacedPiece[] = [];
      let seed = 7;
      const any = (of: number): number => (seed = (seed * 16807) % 2147483647) % of;
      for (let round = 0; round < 16; round++) {
        if (taken.length && any(3) === 0) pieces = [...pieces, taken.splice(any(taken.length), 1)[0]];
        else {
          // most of all the points and what lies beside them
          const points = pieces.filter(({ def }) => getDef(def).paths.length > 1);
          const out = any(2) && points.length ? points[any(points.length)] : pieces[any(pieces.length)];
          taken.push(out);
          pieces = pieces.filter((piece) => piece !== out);
        }
        // nothing is known yet about a copy
        expect(sharedOnAll(pieces), `${id}, change ${round}`).toEqual(sharedOnAll(structuredClone(pieces)));
      }
    }
  });

  it('are not the two tracks of a double line, nor a plain line', () => {
    const { topo, track } = lay((t) => {
      t.line(pose(-600, 0), 'L280*4 S280*4 L280*4 S280*4');
      t.line(pose(-600, -37), 'L317*4 S280*4 L317*4 S280*4');
    });
    for (const piece of [track.pieces[0], track.pieces[16]]) {
      const train = placeTrain(topo, {}, { piece: piece.id, path: 0, s: 5 }, 300)!.train;
      expect(wayAhead(topo, {}, train, 1, 5000)).toMatchObject({ room: expect.closeTo(5000, 6), by: null, shared: [] });
    }
  });
});

describe('looking far ahead', () => {
  it('takes no time worth speaking of', () => {
    const { layout } = sampleById('city')!.build();
    const topo = buildTopology(layout);
    const straights = layout.pieces.filter((p) => p.def === 'S280').map((p) => p.id);
    const switches: Switches = {};
    const trains = [2, 6, 10, 14, 18, 21].map((i) => placeTrain(topo, switches, { piece: straights[i], path: 0, s: 100 }, 500)!.train);
    const frames: number[] = [];
    for (let round = 0; round < 100; round++) {
      const start = performance.now();
      const holds = trains.map((train, i) => holdOf(topo, switches, i + 1, train, 500));
      trains.forEach((train, i) => wayAhead(topo, switches, train, 1, 1800, holds.filter((h) => h.id !== i + 1)));
      frames.push(performance.now() - start);
    }
    // six trains; the middle one of a hundred frames, as the computer is now and then busy with something else
    expect(frames.sort((a, b) => a - b)[50]).toBeLessThan(4);
  });
});
