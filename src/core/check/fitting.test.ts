import { describe, expect, it } from 'vitest';
import { tableOf } from '../board';
import { type Layout, type PlacedPiece, buildTopology } from '../layout';
import { DEG, type Pose, compose, pose } from '../math';
import { getDef } from '../pieces';
import { Track } from '../samples/kit';
import { type Wanted, wantedId } from './chains';
import { endsIn } from './ends';
import { fitted } from './fitting';

const tableWith = (pieces: PlacedPiece[]): Layout => ({ board: tableOf(3000, 2000), pieces, scenery: [] });
const named = (wanted: readonly Wanted[]): PlacedPiece[] => wanted.map((one, i) => ({ id: wantedId(i), ...one }));

/** A straight that ends at the origin, and one that begins at such a place, on some sort of track. */
function twoEnds(to: Pose, sort = 'S280') {
  const track = new Track();
  const length = getDef(sort).length!;
  track.add(sort, pose(-length, 0), 0);
  track.add(sort, to, 0);
  const topo = buildTopology({ pieces: track.pieces });
  const [a, b] = [topo.freePorts.find(({ ref }) => ref.piece === 's1' && ref.port === 1)!, topo.freePorts.find(({ ref }) => ref.piece === 's2' && ref.port === 0)!];
  return { pieces: track.pieces, topo, a, b };
}
const lead = (to: Pose, sort?: string) => {
  const { pieces, topo, a, b } = twoEnds(to, sort);
  const wanted = fitted(topo, a, b);
  return { wanted, left: wanted && buildTopology({ pieces: [...pieces, ...named(wanted)] }).freePorts.length };
};
const names = (wanted: readonly Wanted[] | null) => wanted?.map(({ def }) => def);

describe('track made to measure', () => {
  it('is one straight where the ends face each other, on the bed of the line', () => {
    for (const [sort, id] of [['S280', 'OS123.4'], ['S280-PC', 'OS123.4-PC'], ['S280-WP', 'OS123.4-WP'], ['KS248', 'KOS123.4'], ['KS248PC', 'KOS123.4-PC']]) {
      const { wanted, left } = lead(pose(123.4, 0), sort);
      expect(names(wanted), sort).toEqual([id]);
      expect(left, sort).toBe(2);
    }
  });

  it('is one curve where that will do', () => {
    const { x, y } = compose(pose(), pose(300 * Math.sin(40 * DEG), -300 * (1 - Math.cos(40 * DEG))));
    const { wanted, left } = lead(pose(x, y, -40 * DEG));
    expect(names(wanted)).toEqual(['OC300-40']);
    expect(left).toBe(2);
  });

  it('is never more than two pieces, and meets both ends wherever they are', () => {
    for (const to of [pose(200, 3), pose(200, -12, 2 * DEG), pose(150, 40, 25 * DEG), pose(260, 90, 45 * DEG), pose(300, 180, 60 * DEG), pose(280, -37), pose(90, 1, -1 * DEG), pose(240, 0, 9 * DEG)]) {
      const { wanted, left } = lead(to);
      expect(wanted?.length, JSON.stringify(to)).toBeLessThanOrEqual(2);
      expect(left, JSON.stringify(to)).toBe(2);
      for (const { def } of wanted!) expect(getDef(def).radius ?? Infinity).toBeGreaterThanOrEqual(243);
    }
  });

  it('is not made where that would take a sharp bend, or where there is no way at all', () => {
    for (const to of [pose(60, 40), pose(100, 0, 80 * DEG), pose(5, 0), pose(-40, 0), pose(200, 0, Math.PI)]) expect(lead(to).wanted, JSON.stringify(to)).toBeNull();
  });

  it('goes up and down as well', () => {
    const { pieces, topo, a, b } = twoEnds(pose(150, 4, 0, 5));
    const wanted = fitted(topo, a, b)!;
    expect(buildTopology({ pieces: [...pieces, ...named(wanted)] }).freePorts).toHaveLength(2);
    // but no steeper than anything else does
    expect(lead(pose(150, 4, 0, 9)).wanted).toBeNull();
  });

  it('is as steep as the line on either side of it, or as what somebody holds there', () => {
    // two straights that climb by 80 thousandths, and between them there is room for the same
    expect(names(lead(pose(150, 0, 0, 22.4 + 12), 'S280^22.4').wanted)).toEqual(['OS150^12']);
    expect(lead(pose(150, 0, 0, 22.4 + 16), 'S280^22.4').wanted).toBeNull();
    const { topo, a, b } = twoEnds(pose(150, 0, 0, 12));
    expect(fitted(topo, a, b)).toBeNull();
    expect(names(fitted(topo, a, b, 0.08))).toEqual(['OS150^12']);
  });
});

describe('a gap that has no room for anything', () => {
  /** What the check offers for a line that has been laid in two parts, so far from each other. */
  const offered = (x: number) => {
    const track = new Track();
    const { end } = track.line(pose(-700, 0), 'S280*2');
    track.line(compose(end, pose(x, 0)), 'S280*2');
    const layout = tableWith(track.pieces);
    return { layout, ...endsIn(layout, buildTopology(layout)) };
  };

  it('is closed by a piece in place of the one next to it', () => {
    for (const [x, id] of [[8, 'OS288'], [-8, 'OS272']] as const) {
      const { layout, gaps, dead } = offered(x);
      expect(gaps).toHaveLength(1);
      // and the two ends of it are not told of again as if they led nowhere
      expect(dead.map(({ ends: [{ pose: at }] }) => Math.round(at.x)).sort((p, q) => p - q)).toEqual([-700, 420 + x]);
      expect(names(gaps[0].mend)).toEqual([id]);
      expect(gaps[0].track).toHaveLength(layout.pieces.length);
      expect(buildTopology({ pieces: gaps[0].track! }).freePorts).toHaveLength(2);
      // nothing else has moved
      expect(gaps[0].track!.filter((piece) => layout.pieces.includes(piece))).toHaveLength(3);
    }
  });

  it('is left as it is if the piece that would go has nothing behind it', () => {
    const { pieces, topo } = twoEnds(pose(8, 0));
    expect(endsIn(tableWith(pieces), topo).gaps).toMatchObject([{ mend: null }]);
  });
});
