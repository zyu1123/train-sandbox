import { describe, expect, it } from 'vitest';
import { tableOf } from './board';
import { GIVES_IF_ASKED, closing, eased } from './easing';
import { type Layout, type PlacedPiece, type Topology, buildTopology, midOf, portPose } from './layout';
import { whyNot } from './laying';
import { DEG, normAngle, pose } from './math';
import { hasTrack } from './signals';
import { Stage, Track } from './samples/kit';

const tableWith = (pieces: PlacedPiece[], scenery: Layout['scenery'] = []): Layout => ({ board: tableOf(3000, 2000), pieces, scenery });

/** A line laid piece by piece from the middle of the table, all but the last one, and that one. */
function almost(plan: string, scenery?: (stage: Stage) => void) {
  const track = new Track();
  track.line(pose(-300, -400), plan);
  const last = track.pieces.pop()!;
  const stage = new Stage(track.pieces, 1, { board: tableOf(3000, 2000) });
  scenery?.(stage);
  return { layout: tableWith(track.pieces, stage.items), last };
}

/** How much the worst of all the joints is strained, in millimetres and in degrees. */
function strain({ pieces, joints }: Topology): { apart: number; askew: number } {
  let [apart, askew] = [0, 0];
  for (const [key, { piece, port }] of joints) {
    const at = key.lastIndexOf(':');
    const [p, q] = [portPose(pieces.get(key.slice(0, at))!, Number(key.slice(at + 1))), portPose(pieces.get(piece)!, port)];
    apart = Math.max(apart, Math.hypot(p.x - q.x, p.y - q.y));
    askew = Math.max(askew, Math.abs(normAngle(p.h - q.h + Math.PI)) / DEG);
  }
  return { apart, askew };
}

const shift = (a: PlacedPiece, b: PlacedPiece): number => Math.hypot(midOf(a).x - midOf(b).x, midOf(a).y - midOf(b).y);

/** By how many degrees two pieces lie more askew to each other than they did. */
const turnedBy = (now: readonly PlacedPiece[], before: readonly PlacedPiece[], i: number, j: number): number =>
  Math.abs(normAngle(now[i].pose.h - now[j].pose.h - before[i].pose.h + before[j].pose.h)) / DEG;

describe('a ring that all but closes', () => {
  it('is pushed until it does, so little in every joint that nobody sees it', () => {
    for (const plan of [
      'S280 L317*4 S140 S70 S72.5 L317*4',
      // too long, so that the last piece lies on the first
      'S280 S72.5 L280*4 S280 S70 L280*4',
      'S70 L103-60*3 S72.5 L103-60*3',
    ]) {
      const { layout, last } = almost(plan);
      const found = closing(last, layout, buildTopology(layout));
      expect(found?.gap, plan).toBeCloseTo(2.5, 6);
      expect(found!.missed).toBeUndefined();
      const topo = buildTopology({ pieces: found!.pieces! });
      expect(topo.freePorts, plan).toEqual([]);
      const { apart, askew } = strain(topo);
      expect(apart, plan).toBeLessThan(0.15);
      expect(askew, plan).toBeLessThan(0.2);
      expect(found!.pieces!.map(({ id }) => id)).toEqual([...layout.pieces, last].map(({ id }) => id));
    }
  });

  it('keeps every straight line as straight as it was, points and all', () => {
    const { layout, last } = almost('S280*3 L317*4 S280*2 S140 S70 S72.5 L317*4');
    const { pieces } = closing(last, layout, buildTopology(layout))!;
    const before = [...layout.pieces, last];
    for (const [i, j] of [[0, 1], [1, 2], [7, 8], [8, 9], [9, 10], [10, 11]]) expect(turnedBy(pieces!, before, i, j)).toBeLessThan(1e-6);
    // and all that lies between the straight lines has taken it up
    expect(turnedBy(pieces!, before, 2, 7)).toBeLessThan(0.2);
    expect(Math.max(...before.map((piece, i) => shift(piece, pieces![i])))).toBeGreaterThan(1);
  });

  it('is left open where the track would have to be bent for it', () => {
    for (const [plan, gap] of [['S280 L280*4 S140 S72.5*2 L280*4', 5], ['S280 S70 L280*4 S140*2 S33*2 L280*4', 4], ['S280*2 L280*4 S140*2 S72.5*4 L280*4', 10]] as const) {
      const { layout, last } = almost(plan);
      const found = closing(last, layout, buildTopology(layout));
      expect(found, plan).toMatchObject({ gap: expect.closeTo(gap, 6), pieces: null, missed: [{ port: 1, end: { ref: { piece: 's1', port: 0 } } }] });
      // somebody who asks for it gets a little more
      const ends = [{ piece: last.id, port: 1 }, { piece: 's1', port: 0 }] as const;
      const asked = eased({ ...layout, pieces: [...layout.pieces, last] }, ends, last.id, GIVES_IF_ASKED);
      expect(!!asked, plan).toBe(gap < GIVES_IF_ASKED);
      if (asked) expect(strain(buildTopology({ pieces: asked })).askew).toBeLessThan(0.25);
    }
  });

  it('has nothing to do with it if it closes as it is, or does not nearly', () => {
    for (const plan of ['S280 L317*4 S140*2 L317*4', 'S280 L317*4 S280 S99 L317*4', 'S280 L317*3']) {
      const { layout, last } = almost(plan);
      expect(closing(last, layout, buildTopology(layout)), plan).toBeNull();
    }
  });

  it('leaves alone what does not hang on it', () => {
    const { layout, last } = almost('S280 L317*4 S140 S70 S72.5 L317*4');
    const other: PlacedPiece = { id: 'other', def: 'S280', pose: pose(900, 300) };
    const { pieces } = closing(last, { ...layout, pieces: [other, ...layout.pieces] }, buildTopology(layout))!;
    expect(pieces![0]).toBe(other);
    expect(pieces!.filter((piece, i) => piece !== [other, ...layout.pieces, last][i]).length).toBeGreaterThan(10);
  });

  it('stays where it is beside a platform and a signal, and at a level crossing', () => {
    const { layout, last } = almost('S280*2 L317*4 S280 S140 S70 S72.5 L317*4', (stage) => {
      stage.platforms([[-200, -420], [-60, -420]]);
      stage.signal({ laid: [{ piece: { id: 's7', def: 'S280', pose: pose(260, 234, Math.PI) }, via: 0, out: 1 }], end: pose() }, 0, 100);
    });
    expect(layout.scenery.map(({ kind }) => kind)).toEqual(['platform', 'platform-roof', 'signal']);
    const { pieces } = closing(last, layout, buildTopology(layout))!;
    const topo = buildTopology({ ...layout, pieces: pieces! });
    expect(topo.freePorts).toEqual([]);
    expect(strain(topo).askew).toBeLessThan(0.5);
    expect(shift(pieces![0], layout.pieces[0])).toBeLessThan(0.1);
    expect(shift(pieces![6], layout.pieces[6])).toBeLessThan(0.1);
    // while others have gone somewhere
    expect(Math.max(...layout.pieces.map((piece, i) => shift(piece, pieces![i])))).toBeGreaterThan(1);
    expect(hasTrack(topo, layout.scenery[2].id)).toBe(true);
    for (const piece of pieces!) expect(whyNot(piece, { ...layout, pieces: pieces! })).toBeNull();
  });

  it('keeps its height on a slope', () => {
    const { layout, last } = almost('S280+ S280- L317*4 S280 S140 S70 S72.5 L317*4');
    const { pieces } = closing(last, layout, buildTopology(layout))!;
    expect(pieces!.map((piece) => piece.pose.z)).toEqual([...layout.pieces, last].map((piece) => piece.pose.z));
    expect(buildTopology({ pieces: pieces! }).freePorts).toEqual([]);
  });

});

describe('two lines that all but meet', () => {
  it('meet: the shorter one comes, all of it as it is', () => {
    const track = new Track();
    const { end } = track.line(pose(-600, 0), 'S280*3');
    track.line({ ...end, x: end.x + 2, y: end.y + 1.5, h: 1 * DEG }, 'S140');
    const layout = tableWith(track.pieces);
    const pieces = eased(layout, [{ piece: 's3', port: 1 }, { piece: 's4', port: 0 }])!;
    const topo = buildTopology({ pieces });
    expect(topo.joints.size).toBe(6);
    const { apart, askew } = strain(topo);
    expect(apart).toBeLessThan(0.01);
    expect(askew).toBeLessThan(0.02);
    expect(shift(pieces[3], layout.pieces[3])).toBeGreaterThan(2 * shift(pieces[0], layout.pieces[0]));
  });

  it('stay as they are if something stands beside both, or in the way', () => {
    const track = new Track();
    const { end } = track.line(pose(-400, 0), 'S280');
    track.line({ ...end, x: end.x + 3 }, 'S280');
    const ends = [{ piece: 's1', port: 1 }, { piece: 's2', port: 0 }] as const;
    const beside = (spots: [number, number][]) => {
      const stage = new Stage(track.pieces, 1);
      stage.platforms(spots);
      return eased(tableWith(track.pieces, stage.items), ends);
    };
    expect(beside([])).not.toBeNull();
    // the other one comes the whole way
    const one = beside([[-300, -20], [-230, -20]])!;
    expect(shift(one[0], track.pieces[0])).toBeLessThan(0.1);
    expect(shift(one[1], track.pieces[1])).toBeCloseTo(3, 1);
    expect(beside([[-300, -20], [40, -20]])).toBeNull();
  });

  it('do not make room for each other over the edge of the table', () => {
    const track = new Track();
    const { end } = track.line(pose(-400, 0), 'S280');
    track.line({ ...end, x: end.x - 3 }, 'S280');
    const ends = [{ piece: 's1', port: 1 }, { piece: 's2', port: 0 }] as const;
    const onBoard = (west: number, east: number) => eased({ ...tableWith(track.pieces), board: { west, east, south: -200, north: 200 } }, ends);
    expect(onBoard(-420, 176)).not.toBeNull();
    expect(onBoard(-411.2, 169.2)).toBeNull();
  });

  it('takes both tracks of a double line at once', () => {
    const track = new Track();
    const { end } = track.line(pose(-600, 0), 'DS280*2');
    track.line({ ...end, x: end.x + 280 + 3 }, 'DS280');
    const last = new Track().add('DS280', end, 0);
    const layout = tableWith(track.pieces);
    const found = closing({ ...last, id: 'last' }, layout, buildTopology(layout))!;
    expect(found.gap).toBeCloseTo(3, 6);
    expect(buildTopology({ pieces: found.pieces! }).freePorts).toHaveLength(4);
  });
});
