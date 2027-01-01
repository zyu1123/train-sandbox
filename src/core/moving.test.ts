import { describe, expect, it } from 'vitest';
import { BOARD } from './board';
import { type Layout, type PlacedPiece, type SceneryItem, buildTopology } from './layout';
import { DEG, compose, normAngle, pose } from './math';
import { type End, type Motion, type Part, Rest, STILL, alongWith, endsOfPart, gone, goneAlong, joinedByNext, joining, motionTo, onWhatIsThere, openEnds, withAllOnThem, withThese, without } from './moving';
import { Track } from './samples/kit';
import { getSceneryDef } from './scenery';

const item = (id: string, kind: string, x: number, y: number, z = 0, h = 0): SceneryItem => ({ id, kind, variant: 0.5, pose: pose(x, y, h, z) });
const tableOf = (pieces: PlacedPiece[], scenery: SceneryItem[] = []): Layout => ({ board: BOARD, pieces, scenery });

/** Three straight pieces in a row from (-420, 0), and a curve on its own at (0, 300). */
function pieces(): PlacedPiece[] {
  const track = new Track();
  track.line(pose(-420, 0), 'S280*3');
  track.line(pose(0, 300), 'L280');
  return track.pieces;
}

describe('the way that something goes', () => {
  it('takes all of it from one place to the other as it lay', () => {
    const [from, to] = [pose(100, 50, 20 * DEG, 5), pose(-30, 200, 95 * DEG, 12)];
    const motion = motionTo(from, to);
    const at = compose(motion, from);
    expect([at.x, at.y, at.z]).toEqual([expect.closeTo(-30, 9), expect.closeTo(200, 9), expect.closeTo(12, 9)]);
    expect(normAngle(at.h - to.h)).toBeCloseTo(0, 9);
    const [a, b] = gone([{ id: 'a', def: 'S280', pose: from }, { id: 'b', def: 'S140', pose: pose(130, 90, 0, 5) }], motion);
    expect(Math.hypot(a.pose.x - b.pose.x, a.pose.y - b.pose.y)).toBeCloseTo(50, 9);
    expect(b.pose.z).toBeCloseTo(12, 9);
    // a mast is as high as the track, and a tree as the ground
    expect(goneAlong([item('mast', 'pole', 130, 90, 5), item('tree', 'tree', 130, 90)], motion).map(({ pose: { z } }) => z)).toEqual([expect.closeTo(12, 9), 0]);
    expect(motionTo(from, from)).toEqual(STILL);
  });
});

describe('what goes along', () => {
  it('is whoever stands on a platform, and what hangs on a line in the air', () => {
    const track = new Track();
    track.line(pose(-420, 0, 0, 55), 'HS280*2');
    const [first, second] = track.pieces;
    const high = getSceneryDef('platform').top!;
    const scenery = [item('bench', 'platform', 200, 300), item('who', 'person', 210, 300, high), item('near', 'person', 210, 330), item('lamp', 'signal', 50, 18, 55), item('post', 'signal', 50, 40)];
    const of = (...names: string[]): string[] => withAllOnThem(tableOf([first, second], scenery), new Set(names)).part.items.map(({ id }) => id);
    expect(of('bench')).toEqual(['bench', 'who']);
    expect(of('who')).toEqual(['who']);
    expect(of(second.id)).toEqual(['lamp']);
    expect(of(first.id)).toEqual([]);
    const { rides } = withAllOnThem(tableOf([first, second], scenery), new Set(['bench', second.id]));
    expect([...rides]).toEqual([['who', 'bench'], ['lamp', second.id]]);
  });

  it('stays as far across a platform of another measure, and on top of it', () => {
    const [narrow, wide] = [getSceneryDef('platform'), getSceneryDef('island')];
    const [before, now] = [item('p', 'platform', 0, 0), item('p', 'island', 100, 200, 0, 90 * DEG)];
    const [who] = alongWith([item('who', 'person', 30, 4, narrow.top)], before, now);
    if (narrow.footprint.shape !== 'rect' || wide.footprint.shape !== 'rect') throw new Error('platforms are square');
    const share = wide.footprint.d / narrow.footprint.d;
    expect(who.pose.x).toBeCloseTo(100 - 4 * share, 6);
    expect(who.pose.y).toBeCloseTo(230, 6);
    expect(who.pose.z).toBe(wide.top);
  });

  it('is as high as what there is under it, unless it has brought that along', () => {
    const { top } = getSceneryDef('platform');
    const [platform, who] = [item('p', 'platform', 0, 0), item('who', 'person', 10, 0)];
    expect(onWhatIsThere([who], new Map(), [platform])[0].pose.z).toBe(top);
    expect(onWhatIsThere([{ ...who, pose: { ...who.pose, z: top! } }], new Map(), [])[0].pose.z).toBe(0);
    expect(onWhatIsThere([who], new Map([['who', 'p']]), [platform])[0]).toBe(who);
  });
});

describe('the table without it', () => {
  it('keeps what there is none of in it as it is, and has everything back under the same names', () => {
    const layout = tableOf(pieces(), [item('a', 'house', 0, 200), item('b', 'tree', 300, 200)]);
    const part: Part = { pieces: [layout.pieces[1]], items: [] };
    const rest = without(layout, part);
    expect(rest.pieces.map(({ id }) => id)).toEqual(['s1', 's3', 's4']);
    expect(rest.scenery).toBe(layout.scenery);
    const now = withThese(layout, { pieces: gone(part.pieces, pose(0, 100)), items: [] });
    expect(now.pieces.map(({ id, pose: { y } }) => [id, y])).toEqual([['s1', 0], ['s2', 100], ['s3', 0], ['s4', 300]]);
    expect(now.pieces[0]).toBe(layout.pieces[0]);
    expect(now.scenery).toBe(layout.scenery);
  });
});

describe('its ends', () => {
  const layout = tableOf(pieces(), [item('r1', 'road', 0, -300), item('r2', 'road', 140, -300), item('f', 'house', 0, 200)]);
  const topo = buildTopology(layout);
  const partOf = (...names: string[]): Part => ({ pieces: layout.pieces.filter(({ id }) => names.includes(id)), items: layout.scenery.filter(({ id }) => names.includes(id)) });

  it('are those that nothing in it is joined to', () => {
    const at = (ends: End[]): string[] => ends.map(({ pose: { x, y }, sort }) => `${sort} ${Math.round(x)} ${Math.round(y)}`).sort();
    // though something else on the table is
    expect(at(endsOfPart(partOf('s2'), topo))).toEqual(['t -140 0', 't 140 0']);
    expect(at(endsOfPart(partOf('s2', 's3'), topo))).toEqual(['t -140 0', 't 420 0']);
    expect(at(endsOfPart(partOf('r2'), topo))).toEqual(['road 210 -300', 'road 70 -300']);
    expect(at(endsOfPart(partOf('r1', 'r2'), topo))).toEqual(['road -70 -300', 'road 210 -300']);
    const rest = without(layout, partOf('s2', 'r2'));
    expect(at(openEnds(buildTopology(rest), rest))).toEqual(['road -70 -300', 'road 70 -300', 't -140 0', 't -420 0', 't 0 300', 't 140 0', 't 198 382', 't 420 0']);
  });

  const ends = endsOfPart(partOf('s4'), topo);
  const open = openEnds(buildTopology(without(layout, partOf('s4'))), without(layout, partOf('s4')));
  /** How far the near end of the curve is from a spot then. */
  const farFrom = (x: number, y: number) => (motion: Motion): number => {
    const at = compose(motion, pose(0, 300));
    return Math.hypot(at.x - x, at.y - y);
  };

  it('meet the open end that takes them the shortest way there, if there is one near enough', () => {
    const found = joining(ends, open, farFrom(430, 10), 24, 0, false)!;
    expect(compose(found.motion, ends[found.mine].pose)).toMatchObject({ x: expect.closeTo(420, 6), y: expect.closeTo(0, 6) });
    expect(found.mine).toBe(0);
    expect(joining(ends, open, farFrom(450, 0), 24, 0, false)).toBeNull();
    // the other end, for the same one
    const next = joinedByNext(found, ends, open, false)!;
    expect(next).toMatchObject({ mine: 1, theirs: found.theirs });
    expect(compose(next.motion, ends[1].pose)).toMatchObject({ x: expect.closeTo(420, 6), y: expect.closeTo(0, 6) });
    expect(joinedByNext(next, ends, open, false)!.mine).toBe(0);
  });

  it('meet none that is higher or lower, unless it can be raised, and none of another sort', () => {
    const high = open.map((end) => ({ ...end, pose: { ...end.pose, z: 20 } }));
    expect(joining(ends, high, farFrom(420, 0), 24, 0, false)).toBeNull();
    expect(joining(ends, high, farFrom(420, 0), 24, 0, true)).toMatchObject({ motion: { z: 20 } });
    const roads = open.map((end): End => ({ pose: end.pose, sort: 'road' }));
    expect(joining(ends, roads, farFrom(420, 0), 24, 0, true)).toBeNull();
  });

  it('are held against those of the other system only for want of any others', () => {
    const [mine] = ends;
    const ours = open.find(({ sort, pose: { x } }) => sort === 't' && x > 400)!;
    const theirs: End = { ...ours, sort: 'k', pose: { ...ours.pose, y: ours.pose.y - 10 } };
    const near = farFrom(ours.pose.x, ours.pose.y - 10);
    expect(joining([mine], [theirs], near, 24, 0, true)).toMatchObject({ theirs: 0 });
    expect(joining([mine], [theirs, ours], near, 24, 0, true)).toMatchObject({ theirs: 1 });
    expect(joinedByNext({ mine: 0, theirs: 0, motion: STILL }, ends, [theirs], true)).toBeNull();
  });
});

describe('what is left on the table', () => {
  const all = pieces();
  const layout = tableOf(all.slice(0, 3), [item('house', 'house', 0, -200)]);
  const rest = new Rest(layout);
  const before: Part = { pieces: [all[3]], items: [item('a', 'house', 0, 300), item('b', 'tree', 200, 200)] };
  const against = (motion: Motion): string[][] => {
    const now: Part = { pieces: gone(before.pieces, motion), items: goneAlong(before.items, motion) };
    return [...rest.against(now, before, motion, new Map(), ({ pose: { z } }) => z)];
  };

  it('has something against whatever lies on it, off it or in its way, and tells which', () => {
    expect(against(pose(0, 20))).toEqual([]);
    // the tree is on the track, and further on the curve lies across that and the house is on it
    expect(against(pose(0, -200))).toEqual([['b', 'track']]);
    expect(against(pose(0, -300))).toEqual([['s4', 'overlap'], ['a', 'track']]);
    expect(against(pose(-20, -520))).toEqual([['s4', 'scenery'], ['a', 'scenery']]);
    expect(against(pose(4000, 0)).map(([, why]) => why)).toEqual(['outside', 'outside', 'outside']);
  });

  it('makes nothing of what is level', () => {
    expect(rest.wouldGiveWay(before)).toBe(false);
  });
});
