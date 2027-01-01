import { describe, expect, it } from 'vitest';
import { trackConflict } from './conflict';
import { pose } from './math';
import { LEVEL, SPACING } from './pieces';
import { type Pier, piersOf, piersUnder } from './piers';
import { Track } from './samples/kit';

/** A line that begins up in the air, and the piers under it from its beginning on. */
function track(plan: string): Track {
  const made = new Track();
  made.line(pose(0, 0, 0, LEVEL), plan);
  return made;
}
const under = (plan: string): Pier[] => piersUnder(track(plan).pieces).sort((a, b) => a.x - b.x);
const forms = (plan: string) => under(plan).map(({ form }) => form);

describe('what stands under a bridge', () => {
  it('is of stone or of brick by the colour of the bridge, and of concrete under a viaduct', () => {
    expect(forms('HS280')).toEqual(['post', 'post']);
    expect(forms('TB280')).toEqual(['brick', 'brick']);
    expect(forms('TB280-blue')).toEqual(['oval', 'oval']);
    // the bridge says what stands under the joint of the two
    expect(forms('HS280 TB280 HS280')).toEqual(['post', 'brick', 'brick', 'post']);
    expect(forms('TB280 TB280-blue')).toEqual(['brick', 'oval', 'oval']);
  });

  it('is one wide pier for two tracks, half way between them', () => {
    const piers = under('HDS280 DTB280 HDC465-45');
    expect(piers.map(({ form }) => form)).toEqual(['wide', 'wide', 'wide', 'wide']);
    for (const { x, y } of piers.slice(0, 3)) expect([x % 280, y]).toEqual([0, -SPACING / 2]);
  });

  it('is there under each of two lines that lie side by side, but not twice under one', () => {
    const both = track('HS280 HS140');
    both.line(pose(0, SPACING, 0, LEVEL), 'HS280 S18.5 HS140');
    const spots = piersUnder(both.pieces).map(({ x, y }) => [x, y]);
    // the second of the two joints that are 18.5 mm apart has none of its own
    expect(spots).toEqual([[0, 0], [280, 0], [420, 0], [0, SPACING], [280, SPACING], [438.5, SPACING]]);
  });

  it('is nothing under arches, which have legs of their own, even where another bridge joins them', () => {
    expect(forms('AR140*3')).toEqual([]);
    expect(under('HS140 AR140 AR70 HS280').map(({ x }) => x)).toEqual([0, 630]);
  });

  it('is under the legs of arches as well where the ground is lower than the table', () => {
    const { pieces } = track('HS140 AR140*2 HS280');
    const bed = (x: number) => (x > 200 && x < 500 ? -20 : 0);
    const [joint, end] = piersUnder(pieces, bed).filter(({ form }) => form === 'own');
    // the first arch begins at 140 and the second at 280
    expect([joint, end]).toMatchObject([{ x: 280, both: true, foot: -21 }, { x: 420, both: false, foot: -21 }]);
    for (const { z, seat, foot } of [joint, end]) expect(z - seat - foot).toBeGreaterThan(21);
  });

  it('is as high as the bridge is not deep, and has a ledge for a truss that hangs down beside something shallower', () => {
    const [first, joint, last] = under('DT280 HS140');
    expect(first).toMatchObject({ x: 0, seat: 34, ledge: undefined });
    expect(joint).toMatchObject({ x: 280, seat: 7, ledge: 34 });
    expect(last).toMatchObject({ x: 420, seat: 7, ledge: undefined });
    // between two of them there is nothing to stand higher for
    expect(under('DT280*2')[1]).toMatchObject({ seat: 34, ledge: undefined });
    // the ledge is on the side of the truss, whichever of the two was laid first
    const facing = (plan: string) => Math.cos(under(plan)[1].h);
    expect(facing('DT280 HS140')).toBeCloseTo(1, 9);
    expect(facing('HS140 DT280')).toBeCloseTo(-1, 9);
  });

  it('keeps a lower line further off the wider it is', () => {
    /** Is a line on the table that runs this far from the end of a bridge in the way of what stands there? */
    const blocked = (def: string, off: number, count = 1): boolean => {
      const track = new Track();
      const { laid } = track.line(pose(0, 0, 0, LEVEL), `${def}*${count}`);
      const low = new Track().line(pose(-off, -140, Math.PI / 2), 'S280').laid[0].piece;
      return trackConflict({ ...low, id: 'low' }, [laid[0].piece]) === 'pier';
    };
    expect(blocked('TB280', 19)).toBe(true);
    expect(blocked('TB280', 21)).toBe(false);
    expect(blocked('AR140', 41)).toBe(true);
    expect(blocked('AR140', 43)).toBe(false);
    // under two tracks it stands between them
    expect(blocked('DTB280', 26)).toBe(true);
    expect(blocked('DTB280', 28)).toBe(false);
  });

  it('is not there where plain track lies on a hill, but at the end of a bridge that leads to it', () => {
    const line = (plan: string) => {
      const made = new Track();
      made.line(pose(-280, 0, 0, 30), plan);
      return made.pieces;
    };
    // the ground comes up to the track a little beyond what that needs, and is lower than that beside it
    const hill = (x: number, y: number) => (x < 10 ? (Math.abs(y) < 8 ? 30.3 : 27.5) : 0);
    const spots = (plan: string) => piersUnder(line(plan), hill).map(({ x, form }) => [x, form]);
    expect(spots('S140*4')).toEqual([[140, 'post'], [280, 'post']]);
    expect(spots('S140*2 TB280')).toEqual([[0, 'brick'], [280, 'brick']]);
    expect(piersUnder(line('S140*4'))).toHaveLength(5);
  });

  it('is not there at all where the line lies on the table', () => {
    const track = new Track();
    track.line(pose(0, 0), 'S280 DS280 HS280 TN280');
    expect(track.pieces.flatMap((piece) => piersOf(piece))).toEqual([]);
  });
});
