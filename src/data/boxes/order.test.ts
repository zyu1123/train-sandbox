import { describe, expect, it } from 'vitest';
import { partsOf } from '../../core/inventory';
import type { PlacedPiece } from '../../core/layout';
import { pose } from '../../core/math';
import { PIECES, getDef } from '../../core/pieces';
import { SAMPLES, sampleById } from '../../core/samples';
import { Stage, Track } from '../../core/samples/kit';
import { touched } from '../../core/terrain/brush';
import type { Terrain } from '../../core/terrain/field';
import { PIERS, SIGNAL_BOXES, WITH_PIERS, WITH_TRACK, inBox } from './index';
import { type Line, boxesOf, orderFor } from './order';

const orderOf = (pieces: PlacedPiece[]) => orderFor({ pieces, scenery: [] });
const layOut = (plan: string) => {
  const track = new Track();
  track.line(pose(-1100, 0), plan);
  return track.pieces;
};
/** So many pieces of a sort, each somewhere by itself. */
const lots = (def: string, count: number): PlacedPiece[] => Array.from({ length: count }, (_, i) => ({ id: `${def}-${i}`, def, pose: pose(0, 200 * i, 0, getDef(def).level) }));
/** The number of each line, how many it is about, how many of them come with others, and how many boxes that takes. */
const short = (lines: Line[]) => lines.map(({ no, wanted, given, boxes }) => [no, wanted.reduce((sum, { count }) => sum + count, 0), given, boxes]);

describe('what is in the boxes', () => {
  it('is known for every part of the track, for the piers and for the signals', () => {
    const parts = PIECES.flatMap((def) => partsOf(def)).filter((part) => !getDef(part).made).map((part) => ({ part, no: getDef(part).model!.no }));
    const numbers = [...parts.map(({ no }) => no), ...Object.values(SIGNAL_BOXES)];
    expect([...new Set(numbers)].filter((no) => !(inBox(no, no) > 0))).toEqual([]);
    for (const no of [...Object.keys(WITH_TRACK), ...WITH_PIERS]) expect(numbers).toContain(no);
    for (const { part, no } of parts) expect(inBox(no, part), part).toBeGreaterThan(0);
  });

  it('has a pier for every height, for either maker and for one track or two', () => {
    for (const { slopes, top } of Object.values(PIERS).flatMap(({ one, two }) => [one, two])) {
      const steps = [...slopes.flatMap((box) => box.steps), top.step].sort((a, b) => a - b);
      expect(steps).toEqual(Array.from({ length: top.step }, (_, i) => i + 1));
    }
  });
});

describe('an order', () => {
  it('is for whole boxes', () => {
    expect(short(orderOf(layOut('S280*4 S140 L280*5')).track)).toEqual([['1802', 4, 0, 1], ['1801', 1, 0, 1], ['1851', 5, 0, 2]]);
    expect(orderOf([])).toEqual({ track: [], own: [], piers: [], signals: [] });
    expect(boxesOf(orderOf(layOut('S280*4 S140 L280*5')))).toBe(4);
  });

  it('has one line for lengths that come in one box, and as many boxes as the one takes that is wanted most', () => {
    // two S37 in a box, and one of each of the others
    const pieces = [...lots('S37-WT', 5), ...lots('S47.5-WT', 1), ...lots('S18.5-WT', 2)];
    const [line, ...more] = orderOf(pieces).track;
    expect(more).toEqual([]);
    expect(line).toMatchObject({ no: '1798', wanted: [{ part: 'S47.5-WT', count: 1 }, { part: 'S37-WT', count: 5 }, { part: 'S18.5-WT', count: 2 }], boxes: 3 });
    expect(line.pieces).toHaveLength(8);
  });

  it('leaves out what comes with crossings and small points', () => {
    expect(short(orderOf([...lots('X37-90', 1), ...lots('S33', 3), ...lots('S18.5', 5)]).track)).toEqual([['1099', 8, 7, 1], ['1324', 1, 0, 1]]);
    expect(short(orderOf([...lots('X37-90', 1), ...lots('S33', 4)]).track)).toEqual([['1099', 4, 4, 0], ['1324', 1, 0, 1]]);
    expect(short(orderOf([...lots('PL140-30', 1), ...lots('PR140-30', 1), ...lots('C140-30', 5)]).track)).toEqual(expect.arrayContaining([['1112', 5, 2, 2]]));
    // nobody is given more than is wanted
    expect(short(orderOf([...lots('PL140-30', 3), ...lots('C140-30', 1)]).track)).toEqual(expect.arrayContaining([['1112', 1, 1, 0]]));
  });

  it('has the piers for a slope: a step, two sets of them for up and down in one box, and those of the full height', () => {
    // up by eleven steps, along for a while, and down again
    const { piers } = orderOf(layOut('S140+*11 S140*3 S140-*11'));
    expect(short(piers)).toEqual([['3020', 2, 0, 1], ['3234', 18, 0, 1], ['3235', 4, 2, 1]]);
    expect(piers.flatMap(({ spots }) => spots)).toHaveLength(24);
  });

  it('needs a second box of them for a second slope', () => {
    const up = layOut('S140+*11');
    const beside = up.map((piece) => ({ ...piece, id: `${piece.id}-b`, pose: { ...piece.pose, y: 300 } }));
    const third = up.map((piece) => ({ ...piece, id: `${piece.id}-c`, pose: { ...piece.pose, y: -300 } }));
    expect(short(orderOf([...up, ...beside]).piers)[1]).toEqual(['3234', 18, 0, 1]);
    expect(short(orderOf([...up, ...beside, ...third]).piers)[1]).toEqual(['3234', 27, 0, 2]);
  });

  it('has none for what lies on a hill, and lower ones where the ground comes nearer', () => {
    const line = (y: number, z: number) => layOut('S280*3').map((piece) => ({ ...piece, id: `${piece.id} ${y}`, pose: { ...piece.pose, x: piece.pose.x + 680, y, z } }));
    let terrain: Terrain | undefined;
    for (let i = 0; i < 60; i++) terrain = touched(terrain, { brush: 'level', size: 2, from: { x: -460, y: -300 }, to: { x: 460, y: -300 }, seconds: 0.5, start: 25 });
    const piers = (pieces: PlacedPiece[]) => orderFor({ pieces, scenery: [], terrain }).piers;
    expect(piers(line(-300, 25))).toEqual([]);
    // a viaduct beside the hill has those of the full height, and one over it such as would be half way up a slope
    const full = piers(line(300, 55)).map(({ no }) => no);
    const half = piers(line(-300, 55)).map(({ no }) => no);
    expect([full, half].map((all) => all.length)).toEqual([1, 1]);
    expect(half).not.toEqual(full);
  });

  it('takes the two piers that come with a bridge off the count, and has wide ones under two tracks', () => {
    expect(short(orderOf(lots('TB280', 1)).piers)).toEqual([['3235', 2, 2, 0]]);
    // these come without
    expect(short(orderOf(lots('TR70', 1)).piers)).toEqual([['3235', 2, 0, 1]]);
    expect(short(orderOf(lots('HDS280', 3)).piers)).toEqual([['3048', 6, 0, 2]]);
    expect(short(orderOf(lots('DTB280', 1)).piers)).toEqual([['3048', 2, 2, 0]]);
    expect(short(orderOf(layOut('DS280+*2')).piers)).toEqual([['3044', 2, 0, 1]]);
  });

  it('has the track of either maker by its own numbers, with its own piers under it', () => {
    expect(short(orderOf([...lots('KS248', 5), ...lots('KS45.5', 3), ...lots('KX90', 1)]).track)).toEqual([['20-000', 5, 0, 2], ['20-091', 3, 3, 0], ['20-320', 1, 0, 1]]);
    const both = [...lots('KS248V', 3), ...lots('KWS248V', 1).map((piece) => ({ ...piece, pose: { ...piece.pose, x: 500 } })), ...lots('HS280', 1).map((piece) => ({ ...piece, pose: { ...piece.pose, x: -500 } }))];
    expect(short(orderOf(both).piers)).toEqual([['3235', 2, 0, 1], ['23-017-1', 6, 0, 2], ['23-019', 2, 0, 1]]);
  });

  it('goes up a slope of K on two sorts of boxes, whose highest piers it does not buy again', () => {
    const slope = Array.from({ length: 11 }, (_, i): PlacedPiece => ({ id: `k${i}`, def: 'KS248^5', pose: pose(248 * i, 0, 0, 5 * i) }));
    expect(short(orderOf(slope).piers)).toEqual([['23-015-1', 4, 0, 1], ['23-016-1', 5, 0, 1], ['23-017-1', 2, 2, 0]]);
  });

  it('lists what nobody sells by itself, and in no box', () => {
    const { track, own } = orderOf([...lots('OS55', 2), ...lots('KOC300-10', 1), ...lots('S280', 1)]);
    expect(short(track)).toEqual([['1802', 1, 0, 1]]);
    expect(own).toMatchObject([{ no: '', wanted: [{ part: 'KOC300-10', count: 1 }], boxes: 0 }, { no: '', wanted: [{ part: 'OS55', count: 2 }], boxes: 0, pieces: ['OS55-0', 'OS55-1'] }]);
  });

  it('has the signals, each by its kind and where it stands', () => {
    const track = new Track();
    const run = track.line(pose(-800, 0), 'S280*5');
    const stage = new Stage(track.pieces, 1);
    stage.signal(run, 1, 100);
    stage.signal(run, 2, 100);
    stage.signal(run, 3, 100, { home: true });
    const { signals } = orderFor(stage.layout);
    expect(short(signals)).toEqual([['5564', 2, 0, 2], ['5562', 1, 0, 1]]);
    expect(signals[0].spots).toEqual(stage.items.slice(0, 2).map((item) => item.pose));
  });

  it('knows for every line which pieces on the table it is about', () => {
    for (const { build } of SAMPLES) {
      const { layout } = build();
      const { track, piers, signals } = orderFor(layout);
      expect(new Set(track.flatMap(({ pieces }) => pieces))).toEqual(new Set(layout.pieces.map(({ id }) => id)));
      for (const line of track) expect(line.wanted.reduce((sum, { count }) => sum + count, 0)).toBeGreaterThanOrEqual(new Set(line.pieces).size);
      for (const line of [...piers, ...signals]) expect(line.spots).toHaveLength(line.wanted[0].count);
      for (const line of [...track, ...piers, ...signals]) expect(line.boxes > 0 || line.given === line.wanted.reduce((sum, { count }) => sum + count, 0)).toBe(true);
    }
  });

  it('is right for a whole table, counted by hand', () => {
    // nine straights and eight curves, two points and the curve that follows each of them, and nine signals
    const { track, piers, signals } = orderFor(sampleById('town')!.build().layout);
    expect(short(track)).toEqual([['1802', 9, 0, 3], ['1853', 2, 0, 1], ['1851', 8, 0, 2], ['1272', 1, 0, 1], ['1271', 1, 0, 1]]);
    expect(piers).toEqual([]);
    expect(short(signals)).toEqual([['5564', 7, 0, 7], ['5562', 2, 0, 2]]);
  });
});
