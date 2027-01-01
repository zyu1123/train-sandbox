import { describe, expect, it } from 'vitest';
import { type Berth, type NoBerth, type Other, findBerth } from './berth';
import { type Topology, buildTopology } from './layout';
import { normAngle, pose } from './math';
import { getDef } from './pieces';
import { SAMPLES, sampleById } from './samples';
import { Track } from './samples/kit';
import { holdOf, inTheWay } from './traffic';
import { type TrainState, placeTrain, poseOnRoute, trainFits } from './train';

const other = (topo: Topology, id: number, at: TrainState, direction: 1 | -1 = 1): Other => ({ at, direction, hold: holdOf(topo, {}, id, at, 0) });

function found(berth: Berth | NoBerth): Berth {
  if (typeof berth === 'string') throw new Error(`no berth: ${berth}`);
  return berth;
}

/** The sample with its first train on it. */
function table(id: string, length: number) {
  const { layout, trains: [{ at: trainAt }] } = sampleById(id)!.build();
  const topo = buildTopology(layout);
  const first = placeTrain(topo, {}, trainAt, length)!.train;
  return { layout, topo, first, others: [other(topo, 1, first)] };
}
const front = (topo: Topology, t: TrainState) => poseOnRoute(topo, t.route, t.front);
const middle = (topo: Topology, t: TrainState) => poseOnRoute(topo, t.route, t.front - t.length / 2);

describe('a place for one more train', () => {
  it('is the passing loop while the other runs on the main line, at the platform and facing the same way', () => {
    const { layout, topo, first, others } = table('town', 545);
    const { train, clear, throws } = found(findBerth(topo, {}, 545, others, { scenery: layout.scenery }));
    expect(clear).toBe(true);
    expect(throws).toEqual([]);
    expect(middle(topo, train).y).toBeCloseTo(-280 + 36.87, 1);
    expect(Math.abs(middle(topo, train).x)).toBeLessThan(80);
    // anticlockwise like the first, which is on the far side and faces west
    expect(Math.abs(normAngle(front(topo, first).h))).toBeCloseTo(Math.PI, 3);
    expect(Math.cos(front(topo, train).h)).toBeGreaterThan(0.9);

    // and clockwise if the first one runs backwards
    const back = found(findBerth(topo, {}, 545, [other(topo, 1, first, -1)], { scenery: layout.scenery }));
    expect(Math.cos(front(topo, back.train).h)).toBeLessThan(-0.9);

    // the next one has to share the line with them
    const both = [...others, other(topo, 2, train)];
    const third = found(findBerth(topo, {}, 545, both, { scenery: layout.scenery }));
    expect(third.clear).toBe(true);
    expect(inTheWay(topo, third.train, both.map((o) => o.hold))).toBeNull();
  });

  it('is the other track of a double line, where it runs against the first', () => {
    const { layout, topo, first, others } = table('city', 790);
    const { train, clear } = found(findBerth(topo, {}, 790, others, { scenery: layout.scenery }));
    expect(clear).toBe(true);
    const [mine, theirs] = [middle(topo, train), middle(topo, first)];
    expect(Math.min(Math.abs(mine.y - 490), Math.abs(mine.y + 490))).toBeLessThan(1);
    const across = Math.sign(mine.y) === Math.sign(theirs.y) ? -1 : 1;
    expect(Math.cos(mine.h) * Math.cos(theirs.h)).toBeCloseTo(across, 2);
  });

  it('is a free siding, facing the way out', () => {
    const { layout, topo, others } = table('yard', 600);
    const { train, clear } = found(findBerth(topo, {}, 500, others, { scenery: layout.scenery }));
    expect(clear).toBe(true);
    expect(train.route.every(({ piece }) => !others[0].at.route.some((seg) => seg.piece === piece))).toBe(true);
    expect(middle(topo, train).y).toBeLessThan(-60);
    // the ladder is at the left
    expect(Math.cos(front(topo, train).h)).toBeCloseTo(-1, 3);
  });

  it('is on either side of an island, if that is as high up as the line', () => {
    const track = new Track();
    for (const y of [0, 74]) track.line(pose(-840, y, 0, 55), 'HS280*6');
    const topo = buildTopology({ pieces: track.pieces });
    const at = (kind: string, others: Other[] = []) => found(findBerth(topo, {}, 400, others, { scenery: [{ id: 'island', kind, pose: pose(420, 37), variant: 0.5 }] })).train;
    /** Is the middle of the island beside some part of the train? */
    const calls = (train: TrainState): boolean => Math.abs(middle(topo, train).x - 420) <= 200;
    const first = at('island^55');
    const second = at('island^55', [other(topo, 1, first)]);
    expect([first, second].every(calls)).toBe(true);
    expect(Math.abs(middle(topo, first).y - middle(topo, second).y)).toBeCloseTo(74, 6);
    expect(calls(at('island'))).toBe(false);
  });

  it('can be found for a whole tableful, none of them in the way of another', () => {
    for (const { id, build } of SAMPLES) {
      const { layout } = build();
      const topo = buildTopology(layout);
      const others: Other[] = [];
      for (let n = 1; n <= 6; n++) {
        const start = performance.now();
        const berth = findBerth(topo, {}, 400, others, { scenery: layout.scenery });
        expect(performance.now() - start, `${id}, train ${n}`).toBeLessThan(400);
        if (typeof berth === 'string') {
          expect(berth).toBe('taken');
          expect(others.length, id).toBeGreaterThanOrEqual(2);
          break;
        }
        expect(trainFits(topo, berth.train)).toBe(true);
        expect(inTheWay(topo, berth.train, others.map((o) => o.hold))).toBeNull();
        others.push(other(topo, n, berth.train));
      }
    }
  });
});

describe('a place where somebody points', () => {
  const { layout, topo, others, first } = table('town', 545);
  const main = layout.pieces.filter((p) => p.def === 'S280');
  const loop = main.find((p) => Math.abs(p.pose.y + 243) < 1)!;

  it('has the middle of the train there', () => {
    const near = main.find((p) => Math.abs(p.pose.y + 280) < 1 && p.pose.x > -200)!;
    const { train, clear } = found(findBerth(topo, {}, 400, others, { near: { piece: near.id, path: 0, s: 140 } }));
    expect(clear).toBe(true);
    const at = poseOnRoute(topo, train.route, train.front - 200);
    expect(Math.hypot(at.x - (near.pose.x + 140), at.y - near.pose.y)).toBeLessThan(11);
  });

  it('moves along a little so as not to stand in the way of the track beside it', () => {
    const { train, clear } = found(findBerth(topo, {}, 545, others, { near: { piece: loop.id, path: 0, s: 20 } }));
    expect(clear).toBe(true);
    expect(train.route.some((seg) => seg.piece === loop.id)).toBe(true);
  });

  it('is further along the same siding if there is no room for it right there', () => {
    // two sidings side by side that come off a ladder, and a train on the ladder that reaches up to the first straight of one of them
    const track = new Track();
    const lead = track.line(pose(0, 0), 'S280*4');
    const points = track.split('L', lead.end);
    const siding = track.line(points.off, 'S280*3 END');
    track.line(points.on, 'S280*3 END');
    const sidings = buildTopology({ pieces: track.pieces });
    const [near] = siding.laid;
    const ladder = [other(sidings, 1, placeTrain(sidings, {}, { piece: points.piece.id, path: 0, s: 130 }, 400)!.train)];
    const { train, clear } = found(findBerth(sidings, {}, 300, ladder, { near: { piece: near.piece.id, path: 0, s: 10 } }));
    expect(clear).toBe(true);
    expect(train.route.map(({ piece }) => piece)).toContain(near.piece.id);
    expect(inTheWay(sidings, train, ladder.map((o) => o.hold))).toBeNull();
    // but not beyond the points, nor where a train stands on the very spot
    expect(findBerth(sidings, {}, 300, ladder, { near: { piece: points.piece.id, path: 0, s: 60 } })).toBe('taken');
    // and what is free of the siding may be too short, though nothing stands there
    expect(findBerth(sidings, {}, 1000, ladder, { near: { piece: near.piece.id, path: 0, s: 100 } })).toBe('short');
  });

  it('is found in a siding that is hardly longer than the train, wherever the buffers are', () => {
    for (const plan of ['S280 E70', 'E70 S280']) {
      const track = new Track();
      if (plan.startsWith('S')) track.line(pose(0, 0), 'S280 END');
      else {
        const buffers = track.line(pose(0, 0, Math.PI), 'END').laid[0].piece;
        track.add('S280', { ...buffers.pose, h: 0 });
      }
      const line = buildTopology({ pieces: track.pieces });
      const long = track.pieces.reduce((sum, { def }) => sum + getDef(def).paths[0].len, 0);
      expect(findBerth(line, {}, long - 1, []), plan).toMatchObject({ clear: true });
      expect(findBerth(line, {}, long + 1, []), plan).toBe('short');
    }
  });

  it('may be on a line right beside another train, if both are straight and there is room for the two', () => {
    const table = (apart: number) => {
      const track = new Track();
      const [first, second] = [0, apart].map((y) => track.line(pose(0, y), 'S280*3').laid[1].piece.id);
      const topo = buildTopology({ pieces: track.pieces });
      const narrow = { ...topo, elbow: 10.4 };
      const standing = [other(narrow, 1, placeTrain(topo, {}, { piece: first, path: 0, s: 200 }, 400)!.train)];
      return findBerth(narrow, {}, 400, standing, { near: { piece: second, path: 0, s: 140 } });
    };
    expect(table(21)).toMatchObject({ throws: [] });
    expect(table(24)).toMatchObject({ clear: true });
    expect(table(20)).toBe('beside');
  });

  it('is refused where another train is, and where the track is too short', () => {
    const { piece, path } = first.route[first.route.length - 1];
    expect(findBerth(topo, {}, 300, others, { near: { piece, path, s: 120 } })).toBe('taken');
    const short = new Track();
    short.line(pose(0, 0), 'S280*2');
    const line = buildTopology({ pieces: short.pieces });
    expect(findBerth(line, {}, 600, [], { near: { piece: 's1', path: 0, s: 40 } })).toBe('short');
    expect(findBerth(line, {}, 600, [])).toBe('short');
    expect(findBerth(line, {}, 500, [])).toMatchObject({ clear: true });
  });
});
