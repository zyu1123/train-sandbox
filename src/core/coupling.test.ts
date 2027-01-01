import { describe, expect, it } from 'vitest';
import { cutOut, isInLine, joinedOn, meetingOn, wayBeyond } from './coupling';
import { buildTopology } from './layout';
import { pose } from './math';
import { EAST, type Run, Track, placeOn } from './samples/kit';
import { holdOf } from './traffic';
import { type TrainState, placeTrain, poseOnRoute, turnedRound } from './train';

/** A line that runs east, with the n-th piece of it beginning at 280 n. */
const line = (plan = 'S280*10') => {
  const track = new Track();
  const run = track.line(pose(0, 0, EAST), plan);
  return { run, topo: buildTopology({ pieces: track.pieces }) };
};
const { run, topo } = line();
/** A train that is so long, with its front at x. */
const standing = (x: number, length: number, on: Run = run, back = false): TrainState => placeTrain(topo, {}, placeOn(on, Math.floor(x / 280), x % 280, back), length)!.train;
const frontOf = ({ route, front }: TrainState): number => poseOnRoute(topo, route, front).x;
const rearOf = ({ route, front, length }: TrainState): number => poseOnRoute(topo, route, front - length).x;
const meets = (train: TrainState, other: TrainState, end: 1 | -1, look = 2000) => meetingOn(topo, wayBeyond(topo, {}, train, end, look), other, holdOf(topo, {}, 2, other, 0));

describe('a part of a train', () => {
  it('stands where it stood, on no more track than there is under it', () => {
    const train = standing(1500, 1100);
    const [ahead, behind] = [cutOut(topo, train, 0, 300), cutOut(topo, train, 302, 798)];
    expect([frontOf(ahead), rearOf(ahead), frontOf(behind), rearOf(behind)].map(Math.round)).toEqual([1500, 1200, 1198, 400]);
    expect([ahead, behind].map(({ route }) => route.map(({ piece }) => piece))).toEqual([['s5', 's6'], ['s2', 's3', 's4', 's5']]);
  });
});

describe('what stands on the way', () => {
  const train = standing(600, 200);

  it('is met by the end that is nearer, whichever way it faces', () => {
    const [there, turned] = [standing(1500, 400), turnedRound(topo, standing(1500, 400))];
    expect(meets(train, there, 1)).toEqual({ at: expect.closeTo(500, 6), end: -1 });
    expect(meets(train, turned, 1)).toEqual({ at: expect.closeTo(500, 6), end: 1 });
    expect(meets(train, there, -1)).toBeNull();
    expect(meets(standing(2400, 200), there, -1)).toEqual({ at: expect.closeTo(700, 6), end: 1 });
    expect(meets(train, there, 1, 400)).toBeNull();
    // right before it, and on the same piece of track
    expect(meets(standing(700, 100), standing(802, 100), 1)).toEqual({ at: expect.closeTo(2, 6), end: -1 });
    expect(meets(standing(700, 100), standing(798, 100), 1)).toEqual({ at: expect.closeTo(-2, 6), end: -1 });
  });

  it('is not what comes upon it from the side', () => {
    const yard = new Track();
    const before = yard.line(pose(0, 0, EAST), 'S280');
    const { on, off, piece } = yard.split('L', before.end);
    const main = yard.line(on, 'S280*4');
    const side = yard.line(off, 'S280*4');
    const plan = buildTopology({ pieces: yard.pieces });
    const put = (at: Run, n: number, along: number, length: number): TrainState => placeTrain(plan, {}, placeOn(at, n, along), length)!.train;
    const coming = put(before, 0, 200, 90);
    const look = (other: TrainState, points: Record<string, number>) => meetingOn(plan, wayBeyond(plan, points, coming, 1, 1000), other, holdOf(plan, points, 2, other, 0));
    // one further on, one on the other track, and one that stands on that, but too near to the points
    expect(look(put(main, 1, 200, 100), {})).toMatchObject({ end: -1 });
    expect(look(put(side, 1, 200, 100), {})).toBeNull();
    expect(look(put(side, 1, 200, 100), { [piece.id]: 1 })).toMatchObject({ end: -1 });
    expect(look(put(side, 0, 120, 110), {})).toBeNull();
  });
});

describe('two trains as one', () => {
  it('stand as they did, if they were as near to each other as they will be', () => {
    const train = standing(1500, 1100);
    const [ahead, behind] = [cutOut(topo, train, 0, 300), cutOut(topo, train, 302, 798)];
    expect(joinedOn(topo, {}, ahead, behind, 1100)).toEqual({ train: { ...train, front: expect.closeTo(train.front, 6) }, open: expect.closeTo(0, 6) });
  });

  it('close up to the one ahead, or to the other one where there is no more track', () => {
    const [ahead, behind] = [standing(1500, 300), standing(1194, 500)];
    const wide = joinedOn(topo, {}, ahead, behind, 802)!;
    expect([frontOf(wide.train), wide.open]).toEqual([1500, expect.closeTo(4, 6)]);
    // the one behind has its rear at the very beginning of the line
    const end = standing(500, 500);
    const tight = joinedOn(topo, {}, standing(801, 300), end, 802)!;
    expect([frontOf(tight.train), rearOf(tight.train), tight.open]).toEqual([expect.closeTo(802, 6), expect.closeTo(0, 6), 0]);
  });

  it('are none if the points between them lead elsewhere', () => {
    const yard = new Track();
    const first = yard.line(pose(0, 0, EAST), 'S280*3');
    const { on, piece } = yard.split('L', first.end);
    const second = yard.line(on, 'S280*3');
    const plan = buildTopology({ pieces: yard.pieces });
    const put = (at: Run, n: number, along: number, length: number): TrainState => placeTrain(plan, {}, placeOn(at, n, along), length)!.train;
    const [ahead, behind] = [put(second, 1, 50, 300), put(first, 2, 270, 300)];
    expect(joinedOn(plan, {}, ahead, behind, 800)).not.toBeNull();
    expect(joinedOn(plan, { [piece.id]: 1 }, ahead, behind, 800)).toBeNull();
  });
});

describe('trains in a line', () => {
  const near = (a: TrainState, b: TrainState): boolean => isInLine(topo, {}, a, b, holdOf(topo, {}, 2, b, 0));

  it('may stand right behind each other, but no more than a little in each other', () => {
    const train = standing(1000, 300);
    expect(near(train, standing(1203, 200))).toBe(true);
    expect(near(train, standing(1198, 200))).toBe(true);
    expect(near(standing(1198, 200), train)).toBe(true);
    expect(near(standing(1203, 200), train)).toBe(true);
    expect(near(train, standing(698, 200))).toBe(true);
    expect(near(train, standing(1190, 200))).toBe(false);
    expect(near(train, standing(900, 50))).toBe(false);
    expect(near(train, standing(1400, 200))).toBe(false);
  });
});
