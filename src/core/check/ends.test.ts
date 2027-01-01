import { describe, expect, it } from 'vitest';
import { BOARD, tableOf } from '../board';
import { type Layout, type PlacedPiece, buildTopology, portPose } from '../layout';
import { pose } from '../math';
import { sampleById } from '../samples';
import { Track } from '../samples/kit';
import { endsIn } from './ends';

const tableWith = (pieces: PlacedPiece[], board = BOARD): Layout => ({ board, pieces, scenery: [] });
const look = (layout: Layout) => endsIn(layout, buildTopology(layout));
/** The same layout without some of its pieces, and what is said about it. */
function without(layout: Layout, gone: PlacedPiece[]) {
  const left = { ...layout, pieces: layout.pieces.filter((piece) => !gone.includes(piece)) };
  return { left, ...look(left) };
}
const names = (mend: { def: string }[] | null | undefined) => mend?.map(({ def }) => def);

/** An oval of 317 with straights of so many pieces. */
function oval(straight = 'S280*2'): Layout {
  const track = new Track();
  track.line(pose(-280, -317), `${straight} L317*4 ${straight} L317*4`);
  return tableWith(track.pieces);
}

describe('gaps', () => {
  it('has none in a ring', () => {
    expect(look(oval())).toEqual({ gaps: [], dead: [], loose: [] });
  });

  it('finds the piece that is missing, on whatever track it is', () => {
    for (const id of ['town', 'start', 'eight', 'flyover', 'pass', 'shinkansen', 'city', 'branch']) {
      const { layout } = sampleById(id)!.build();
      for (const piece of layout.pieces.filter(({ def }) => /^(H?S|D|H?C)\d/.test(def))) {
        const { left, gaps, dead, loose } = without(layout, [piece]);
        expect([dead, loose], `${id} without ${piece.def}`).toEqual([[], []]);
        const closed = [...left.pieces, ...gaps.flatMap(({ mend }) => mend!).map((one, i) => ({ id: `new${i}`, ...one }))];
        expect(buildTopology({ pieces: closed }).freePorts, `${id} without ${piece.def}`).toEqual([]);
      }
    }
  });

  it('puts the very same piece there, uphill as well', () => {
    const track = new Track();
    track.line(pose(-800, 0), 'S280 S280+ L280-45+ S280+ S280');
    const layout = tableWith(track.pieces);
    for (const piece of layout.pieces.slice(1, 4)) {
      const { gaps } = without(layout, [piece]);
      expect(gaps.map(({ mend }) => mend)).toEqual([[{ def: piece.def, pose: expect.objectContaining({ x: expect.closeTo(piece.pose.x, 6), z: expect.closeTo(piece.pose.z, 6) }) }]]);
    }
  });

  it('is no less steep there than the line is', () => {
    const track = new Track();
    track.line(pose(-800, 0), 'S280 S140+*4 HS140', 95);
    const layout = tableWith(track.pieces);
    for (const piece of layout.pieces.slice(1, 5)) expect(names(without(layout, [piece]).gaps[0].mend)).toEqual([piece.def]);
  });

  it('takes two parts for it, or three straight ones, but no more than it has to', () => {
    const layout = oval('S280 S158.5 S70 S33');
    const [, a, b, c, curve] = layout.pieces;
    expect(names(without(layout, [b, c]).gaps[0].mend)?.sort()).toEqual(['S33', 'S70']);
    expect(names(without(layout, [a, b, c]).gaps[0].mend)?.sort()).toEqual(['S158.5', 'S33', 'S70']);
    expect(names(without(layout, [c, curve]).gaps[0].mend)).toEqual(['S33', 'C317-45']);
    const four = oval('S140*4');
    expect(names(without(four, four.pieces.slice(1, 3)).gaps[0].mend)).toEqual(['S280']);
  });

  it('closes both tracks of a double line with one piece', () => {
    const track = new Track();
    track.line(pose(-500, 0), 'DS280 DL391-45 DS140');
    const layout = tableWith(track.pieces);
    const { gaps } = without(layout, [track.pieces[1]]);
    expect(gaps.map(({ mend }) => names(mend))).toEqual([['DC391-45']]);
    // and between a double line and points on either track of it
    const points = new Track();
    const { on } = points.split('L', pose(-300, 0));
    points.split('R', pose(-300, -37));
    points.line({ ...on, x: on.x + 280 }, 'DS280');
    expect(look(tableWith(points.pieces)).gaps.map(({ mend }) => names(mend))).toEqual([['DS280']]);
  });

  it('says by how much two ends miss each other where nothing fits', () => {
    const track = new Track();
    const { end } = track.line(pose(-300, 0), 'S280');
    track.line({ ...end, x: end.x + 12, y: 3, h: 0.05 }, 'S280');
    const { gaps, dead } = look(tableWith(track.pieces));
    expect(dead).toHaveLength(2);
    expect(gaps).toHaveLength(1);
    expect(gaps[0]).toMatchObject({ mend: null, misfit: { ahead: expect.closeTo(12, 6), aside: expect.closeTo(3, 6), askew: expect.closeTo(2.865, 2), step: 0 } });
  });

  it('has the track pushed a little where that is enough to close it', () => {
    // a ring that is 4 mm out
    const out = new Track();
    out.line(pose(-280, -317), 'S280 S33*2 L317*4 S70 S280 L317*4');
    const whole = tableWith(out.pieces);
    const { gaps, dead } = look(whole);
    expect(dead).toEqual([]);
    expect(gaps).toMatchObject([{ mend: [], misfit: { ahead: expect.closeTo(4, 6) } }]);
    expect(buildTopology({ pieces: gaps[0].track! }).freePorts).toEqual([]);
    // without the piece next to that place: a part goes in there that is not quite long enough
    const { gaps: [short, ...more] } = without(whole, [out.pieces[0]]);
    expect(more).toEqual([]);
    expect(names(short.mend)).toEqual(['S280']);
    expect(short.track!.map(({ id }) => id)).toEqual([...out.pieces.slice(1).map(({ id }) => id), 'mend-0']);
    expect(buildTopology({ pieces: short.track! }).freePorts).toEqual([]);
  });

  it('does not take two ends for a gap that lie side by side, or far from each other', () => {
    const track = new Track();
    track.line(pose(0, 0), 'S280');
    track.line(pose(0, 37), 'S280');
    track.line(pose(280 + 47, 0), 'S280');
    expect(look(tableWith(track.pieces)).gaps).toEqual([]);
  });

  it('does not offer what there is no room for', () => {
    const track = new Track();
    const { end } = track.line(pose(-300, 0), 'S280');
    track.line({ ...end, x: end.x + 140 }, 'S280');
    const across = new Track();
    across.line({ ...end, x: end.x + 70, y: -140, h: Math.PI / 2 }, 'S280');
    expect(look(tableWith(track.pieces)).gaps).toHaveLength(1);
    expect(look(tableWith([...track.pieces, { ...across.pieces[0], id: 'across' }])).gaps).toEqual([]);
  });
});

describe('ends that lead nowhere', () => {
  it('offers buffers for them, on the bed of the line', () => {
    for (const [plan, buffers] of [['S280 S140', 'E70'], ['S280-PC*2', 'E70-PC'], ['S280-SL*2', 'E70-PC']]) {
      const track = new Track();
      track.line(pose(-300, 0), plan);
      const { dead } = look(tableWith(track.pieces));
      expect(dead.map(({ ends, mend }) => [ends.length, names(mend)])).toEqual([[1, [buffers]], [1, [buffers]]]);
      const ended = [...track.pieces, ...dead.flatMap(({ mend }) => mend!).map((one, i) => ({ id: `new${i}`, ...one }))];
      expect(buildTopology({ pieces: ended }).freePorts).toEqual([]);
    }
  });

  it('offers none where they would not go on the table', () => {
    const track = new Track();
    track.line(pose(-300, 0), 'S280*2');
    const { dead } = look(tableWith(track.pieces, tableOf(800, 300)));
    expect(dead.map(({ ends, mend }) => [Math.round(ends[0].pose.x), names(mend)])).toEqual([[-300, ['E70']], [260, ['E70']]]);
    expect(look(tableWith(track.pieces, tableOf(700, 300))).dead.map(({ mend }) => names(mend))).toEqual([undefined, ['E70']]);
  });

  it('takes the two tracks of a double line together', () => {
    const track = new Track();
    track.line(pose(-300, 0), 'DS280*2');
    expect(look(tableWith(track.pieces)).dead.map(({ ends, mend }) => [ends.length, names(mend)])).toEqual([[2, ['E70-PC', 'E70-PC']], [2, ['E70-PC', 'E70-PC']]]);
  });

  it('knows each leg of points, and a piece that is joined to nothing', () => {
    const track = new Track();
    const { piece } = track.split('L', pose(-300, 0));
    track.line(portPose(piece, 0), 'S70');
    track.line(pose(0, 300), 'S280');
    const { dead, loose } = look(tableWith(track.pieces));
    expect(dead.map(({ ends }) => `${ends[0].ref.piece}:${ends[0].ref.port}`)).toEqual([`${piece.id}:1`, `${piece.id}:2`, 's2:1']);
    expect(loose).toEqual(['s3']);
  });
});
