import { describe, expect, it } from 'vitest';
import { tableOf } from './board';
import { carriedOver, isFull, slidUnder, wayFor, wayToMiddle } from './carry';
import { type Layout, buildTopology } from './layout';
import { pose } from './math';
import { contentsOf } from './resize';
import { SAMPLES } from './samples';
import { Track } from './samples/kit';
import { madeOn } from './terrain/field';
import { type Ground, groundOf } from './terrain/ground';

/** A straight 280 mm long along the middle of the usual table, with a house beside it. */
function small(): Layout {
  const track = new Track();
  track.line(pose(-140, 0), 'S280');
  return { board: tableOf(2400, 1200), pieces: track.pieces, scenery: [{ id: 'h', kind: 'house', pose: pose(0, 100), variant: 0.3 }] };
}
const [valley] = SAMPLES.filter(({ id }) => id === 'valley').map((sample) => sample.build().layout);
const wide: Layout = { ...valley, board: tableOf(3600, 2400) };

describe('how far everything can go', () => {
  it('is a way in steps of the grid', () => {
    expect(wayFor(small(), { x: 33, y: -87 })).toEqual({ x: 30, y: -90 });
    expect(wayFor(small(), { x: 4, y: -4 })).toEqual({ x: 0, y: 0 });
  });

  it('ends where the first thing comes to an edge of the table', () => {
    const layout = small();
    for (const far of [{ x: 9000, y: 9000 }, { x: -9000, y: -9000 }]) {
      const { board, ...rest } = carriedOver(layout, wayFor(layout, far));
      const all = contentsOf(rest)!;
      for (const [left, room] of [[all.west - board.west, far.x < 0], [board.east - all.east, far.x > 0], [all.south - board.south, far.y < 0], [board.north - all.north, far.y > 0]] as const) {
        expect(left).toBeGreaterThanOrEqual(0);
        if (room) expect(left).toBeLessThan(10);
      }
    }
  });

  it('is nothing on a table that is full', () => {
    const layout = small();
    const full = { ...layout, board: contentsOf(layout)! };
    expect([isFull(full), isFull(layout)]).toEqual([true, false]);
    expect(wayFor(full, { x: 500, y: -500 })).toEqual({ x: 0, y: 0 });
    // and what hangs over an edge already is not thrown back by it
    expect(wayFor({ ...full, board: { ...full.board, west: full.board.west + 25 } }, { x: 0, y: 0 })).toEqual({ x: 0, y: 0 });
  });

  it('leads to the middle', () => {
    const layout = carriedOver(small(), { x: 700, y: -300 });
    const all = contentsOf(carriedOver(layout, wayToMiddle(layout)))!;
    expect(Math.abs(all.west + all.east) / 2).toBeLessThanOrEqual(5.5);
    expect(Math.abs(all.south + all.north) / 2).toBeLessThanOrEqual(5.5);
  });

  it('lets hills go over the edge, but not a table with nothing else on it lose them', () => {
    const { board, terrain } = wide;
    const bare: Layout = { board, pieces: [], scenery: [], terrain };
    const way = wayFor(bare, { x: 9000, y: 0 });
    expect(way.x).toBeGreaterThan(1000);
    expect(way.x).toBeLessThan(2400);
    expect(wayFor({ board, pieces: [], scenery: [] }, { x: 100, y: 0 })).toEqual({ x: 0, y: 0 });
  });
});

describe('everything on a table moved over it', () => {
  it('is joined as it was, and in the same places on the ground', () => {
    const way = wayFor(wide, { x: 370, y: -230 });
    expect(way).toEqual({ x: 370, y: -230 });
    const moved = carriedOver(wide, way);
    const [a, b] = [wide, moved].map((layout) => buildTopology(layout));
    expect([...b.joints]).toEqual([...a.joints]);
    expect(b.freePorts.length).toBe(a.freePorts.length);
    for (const [x, y] of [[0, 0], [-812, 344], [513, 291], [120, -480], [-333.3, 412.7]]) expect(madeOn(moved.terrain!, x + way.x, y + way.y)).toBeCloseTo(madeOn(wide.terrain!, x, y), 9);

    const height = (ground: Ground, dx: number, dy: number): number[] => {
      const all: number[] = [];
      for (let x = -1100; x <= 1100; x += 93) for (let y = -560; y <= 560; y += 71) all.push(ground.at(x + dx, y + dy));
      return all;
    };
    const was = height(groundOf(wide), 0, 0);
    height(groundOf(moved), way.x, way.y).forEach((z, i) => expect(z).toBeCloseTo(was[i], 3));
  });

  it('looks the same as a table that has gone the other way under it', () => {
    const [layout, way] = [small(), { x: 120, y: 50 }];
    const [there, under] = [carriedOver(layout, way), { ...layout, board: slidUnder(layout.board, way) }];
    expect(under.board).toEqual({ west: -1320, east: 1080, south: -650, north: 550 });
    there.pieces.forEach(({ pose: { x, y } }, i) => {
      expect(x - there.board.west).toBeCloseTo(under.pieces[i].pose.x - under.board.west, 9);
      expect(y - there.board.south).toBeCloseTo(under.pieces[i].pose.y - under.board.south, 9);
    });
  });
});
