import { describe, expect, it } from 'vitest';
import { BOARD as board } from '../board';
import { whyNot } from '../laying';
import { type Layout, type PlacedPiece, type SceneryItem, pieceTrace } from '../layout';
import { type Pose, pose } from '../math';
import { LEVEL } from '../pieces';
import { type Pier, isOnTrack, piersUnder } from '../piers';
import { drawnRoad } from '../roads/drawn';
import { SAMPLES } from '../samples';
import { Track } from '../samples/kit';
import { SCENERY, sceneryConflict } from '../scenery';
import { touched } from '../terrain/brush';
import type { Terrain } from '../terrain/field';
import { groundOf } from '../terrain/ground';
import { footings } from '.';
import { keptBy } from './kept';
import { shapeOf, standsOn } from './shape';

let count = 0;
const item = (kind: string, x: number, y: number, h = 0, z = 0): SceneryItem => ({ id: `i${count++}`, kind, pose: pose(x, y, h, z), variant: 0.5 });
/** A road from one spot to another, through these. */
const road = (kind: string, ...spots: [number, number][]): SceneryItem => {
  const [[x0, y0], [x1, y1]] = spots;
  const h = Math.atan2(y1 - y0, x1 - x0);
  return drawnRoad(`i${count++}`, kind, spots.map(([x, y]) => ({ x, y, h })));
};
const viaduct = (plan = 'HS280*4', from: Pose = pose(-560, 0, 0, LEVEL)): PlacedPiece[] => {
  const track = new Track();
  track.line(from, plan);
  return track.pieces;
};
const table = (pieces: PlacedPiece[], ...scenery: SceneryItem[]): Layout => ({ board, pieces, scenery });
const why = (one: SceneryItem, { pieces, scenery }: Layout) => sceneryConflict(one, pieces, scenery, board);

/** The pier that is usually at (x, y). */
function pierFrom(layout: Layout, x: number, y = 0): Pier {
  const which = piersUnder(layout.pieces).findIndex((pier) => Math.hypot(pier.x - x, pier.y - y) < 1);
  return footings(layout)[which];
}

/** Does any pier stand on a road or on something else, or in another one's place? */
function troubles(layout: Layout): string[] {
  const piers = footings(layout);
  const found: string[] = [];
  for (const [i, pier] of piers.entries()) {
    const shape = shapeOf(pier);
    for (const one of layout.scenery) if (keptBy(one).some(({ ground }) => standsOn(shape, ground))) found.push(`${one.kind} at ${pier.x.toFixed()},${pier.y.toFixed()}`);
    for (const other of piers.slice(i + 1)) if (Math.hypot(other.x - pier.x, other.y - pier.y) < 24.9) found.push(`two at ${pier.x.toFixed()},${pier.y.toFixed()}`);
  }
  return found;
}

describe('a pier in the way of a road', () => {
  it('stays where it is as long as there is nothing', () => {
    const plain = table(viaduct(), item('house', 0, 60), road('road-own', [-140, -200], [-140, 200]));
    expect(footings(plain)).toEqual(piersUnder(plain.pieces));
  });

  it('is moved along the line for one that crosses below', () => {
    const across = table(viaduct(), road('road-own', [0, -200], [0, 200]));
    expect(why(across.scenery[0], table(across.pieces))).toBeNull();
    const pier = pierFrom(across, 0);
    // the road is 34 mm wide, and the foot of the pier 10 mm long
    expect(pier).toMatchObject({ x: 23, y: 0, z: LEVEL, beam: undefined });
    expect(troubles(across)).toEqual([]);
    // the others are not concerned
    expect(footings(across).filter(({ x }) => x !== 23)).toEqual(piersUnder(across.pieces).filter(({ x }) => Math.abs(x) > 1));
  });

  it('goes the shorter way, and moves only as far as it has to', () => {
    const beside = table(viaduct(), road('path-own', [6, -200], [6, 200]));
    expect(pierFrom(beside, 0).x).toBe(-4);
  });

  it('gives way to a beam where the road runs along below the line', () => {
    const along = table(viaduct(), road('road-own', [-500, 0], [500, 0]));
    expect(why(along.scenery[0], table(along.pieces))).toBeNull();
    for (const x of [-280, 0, 280]) {
      const { beam, x: at } = pierFrom(along, x);
      expect(at).toBeCloseTo(x, 6);
      expect(beam).toEqual({ from: -26.5, to: 26.5, legs: [{ at: -22, foot: 0 }, { at: 22, foot: 0 }] });
    }
    expect(troubles(along)).toEqual([]);
  });

  it('has one leg if there is room for one below the deck or right beside it', () => {
    const aside = table(viaduct(), road('road-own', [-500, 14], [500, 14]));
    const { beam } = pierFrom(aside, 0);
    expect(beam!.legs).toHaveLength(1);
    expect(beam!.legs[0].at).toBe(-8);
    expect([beam!.from, beam!.to]).toEqual([-12.5, 11]);
    expect(troubles(aside)).toEqual([]);
  });

  it('finds a place for a road that goes askew, whichever way', () => {
    for (let degrees = 0; degrees < 180; degrees += 7.5) {
      for (const kind of ['road-own', 'lane-own', 'dirt-own', 'path-own']) {
        const [c, s] = [Math.cos((degrees * Math.PI) / 180), Math.sin((degrees * Math.PI) / 180)];
        const askew = table(viaduct(), road(kind, [5 - 300 * c, 3 - 300 * s], [5 + 300 * c, 3 + 300 * s]));
        expect(why(askew.scenery[0], table(askew.pieces)), `${kind} at ${degrees}`).toBeNull();
        expect(troubles(askew), `${kind} at ${degrees}`).toEqual([]);
      }
    }
  });

  it('is back in its place when the road has gone', () => {
    const { pieces } = table(viaduct());
    expect(footings(table(pieces, road('road-own', [0, -200], [0, 200])))).not.toEqual(footings(table(pieces)));
    expect(footings(table(pieces))).toEqual(piersUnder(pieces));
  });

  it('makes room at a junction as well, where one road runs along and another across', () => {
    const junction = table(viaduct(), road('road-own', [-500, 0], [500, 0]), road('road-own', [0, -200], [0, 200]));
    expect(troubles(junction)).toEqual([]);
    const pier = pierFrom(junction, 0);
    expect(pier.beam!.legs).toHaveLength(2);
    expect(Math.abs(pier.x)).toBeGreaterThan(21);
  });

  it('does so on a slope and round a curve, under two tracks, and side by side with another line', () => {
    const slope = viaduct('S140-*4', pose(0, 0, 0, LEVEL));
    expect(troubles(table(slope, road('road-own', [140, -200], [140, 200])))).toEqual([]);
    const [moved] = [pierFrom(table(slope, road('road-own', [140, -200], [140, 200])), 140)];
    expect(moved.z).toBeCloseTo(LEVEL - (moved.x * 5) / 140, 6);

    const curve = viaduct('HL541*3', pose(0, 0, 0, LEVEL));
    const { x, y } = piersUnder(curve)[1];
    const below = table(curve, road('road-own', [x, y - 200], [x, y + 200]));
    expect(troubles(below)).toEqual([]);
    const there = pierFrom(below, x, y);
    expect(Math.hypot(there.x, there.y - 541)).toBeCloseTo(541, 3);

    const pair = [...viaduct('HS280*4', pose(-560, 0, 0, LEVEL)), ...viaduct('HS280*4', pose(560, 37, Math.PI, LEVEL))].map((piece, i) => ({ ...piece, id: `p${i}` }));
    for (const at of [0, 6, 12, 18.5, 25, 31, 37]) expect(troubles(table(pair, road('road-own', [-500, at], [500, at]))), `along at ${at}`).toEqual([]);
    const both = table(pair, road('road-own', [0, -200], [0, 200]));
    // those of two lines side by side stay side by side
    expect([pierFrom(both, 0).x, pierFrom(both, 0, 37).x].map((at) => Math.round(at))).toEqual([23, 23]);
  });
});

describe('a road under a line', () => {
  it('cannot lie where that is still too low, and a path sooner than a road', () => {
    // 5 mm in 140 on the way up from the table
    const slope = viaduct('S140+*11', pose(-770, 0));
    const at = (height: number) => -770 + height * 28;
    const across = (kind: string, height: number) => why(road(kind, [at(height), -200], [at(height), 200]), table(slope));
    expect(across('road-own', 30)).toBe('low');
    expect(across('road-own', 38)).toBeNull();
    expect(across('path-own', 22)).toBe('low');
    expect(across('path-own', 30)).toBeNull();
    expect(why(item('field', at(18), 0), table(slope))).toBe('low');
    expect(why(item('field', at(30), 0), table(slope))).toBeNull();
  });

  it('cannot go through the legs of an arch, nor under a bridge that hangs down', () => {
    const arch = viaduct('AR140*3', pose(-210, 0, 0, LEVEL));
    expect(why(road('road-own', [0, -200], [0, 200]), table(arch))).toBeNull();
    expect(why(road('road-own', [70, -200], [70, 200]), table(arch))).toBe('pillar');
    expect(why(road('road-own', [0, -200], [0, 200]), table(viaduct('DT280', pose(-140, 0, 0, LEVEL))))).toBe('low');
  });

  it('has a beam across it where a bridge of steel ends', () => {
    const bridges = viaduct('TB280*2', pose(-280, 0, 0, LEVEL));
    const along = table(bridges, road('road-own', [-250, 0], [250, 0]));
    expect(why(along.scenery[0], table(bridges))).toBeNull();
    expect(pierFrom(along, 0)).toMatchObject({ x: 0, form: 'brick' });
    expect(pierFrom(along, 0).beam!.legs).toHaveLength(2);
    // a bridge rests on its ends, and so its pier cannot be moved away from there
    expect(why(road('road-own', [0, -200], [0, 200]), table(bridges))).toBe('pillar');
  });
});

describe('a field under a line', () => {
  const open = SCENERY.filter((def) => def.open);

  it('has the piers standing in it, wherever it lies', () => {
    expect(open.map(({ id }) => id)).toEqual(expect.arrayContaining(['field', 'vegetables', 'tea', 'orchard', 'vineyard-west', 'pasture-west', 'river', 'pond', 'car-park', 'car-park-cn']));
    for (const { id } of open) {
      for (const [x, y, h] of [[0, 0, 0], [13, 21, 0], [-22, -8, Math.PI / 2], [30, 14, 0.7], [5, -30, 2.4]]) {
        const under = table(viaduct('HS140*6', pose(-420, 0, 0, LEVEL)), item(id, x, y, h));
        expect(why(under.scenery[0], table(under.pieces)), id).toBeNull();
        expect(troubles(under), id).toEqual([]);
      }
    }
  });

  it('keeps what stands on the ground of its own away from them', () => {
    const { pieces } = table(viaduct());
    for (const kind of ['greenhouse', 'camp', 'conbini', 'bush', 'person']) expect(why(item(kind, 0, 0), table(pieces)), kind).toBe('pillar');
    for (const kind of ['greenhouse', 'conbini', 'bush']) expect(why(item(kind, 140, 0), table(pieces)), kind).toBeNull();
    for (const kind of ['house', 'tree']) expect(why(item(kind, 140, 0), table(pieces)), kind).toBe('low');
  });
});

describe('a platform beside a line on a viaduct', () => {
  it('has its columns in the field as well, but not its stairs, nor a column on a cow', () => {
    const { pieces } = table(viaduct());
    const beside = (kind: string, x: number) => item(`${kind}^55`, x, 22.8, Math.PI);
    expect(why(beside('platform', 0), table(pieces, item('field', 0, 0)))).toBeNull();
    expect(why(item('field', 0, 0), table(pieces, beside('platform', 0)))).toBeNull();
    expect(why(beside('platform-stairs', 0), table(pieces, item('field', 0, 0)))).toBe('scenery');
    // its columns stand 35 mm to either side of its middle, and 29 mm from the line
    expect(why(beside('platform', 33), table(pieces, item('pasture-west', 0, 0)))).toBe('scenery');
    expect(why(beside('platform', 0), table(pieces, item('road', 0, 0)))).toBeNull();
    expect(why(beside('platform', 0), table(pieces, item('road', 35, 0, Math.PI / 2)))).toBe('scenery');
  });
});

describe('what is on the table already', () => {
  it('is kept clear of by a pier that has to move', () => {
    const crossing = road('road-own', [0, -200], [0, 200]);
    expect(pierFrom(table(viaduct(), crossing), 0).x).toBe(23);
    const blocked = table(viaduct(), crossing, item('conbini', 62, 0));
    expect(pierFrom(blocked, 0).x).toBe(-23);
    expect(troubles(blocked)).toEqual([]);
  });

  it('may stand on the road where the pier would have been, but not where that is now', () => {
    const now = table(viaduct(), road('road-own', [0, -200], [0, 200]));
    expect(why(item('car', 0, 0, Math.PI / 2, 0.6), now)).toBeNull();
    expect(why(item('bush', 30, 0), now)).toBe('pillar');
    expect(why(item('bush', 45, 0), now)).toBeNull();
  });

  it('may have a line led over it, as long as its piers find a place', () => {
    const crossing = road('road-own', [0, -200], [0, 200]);
    const [first, second] = viaduct('HS140*2', pose(-140, 0, 0, LEVEL));
    expect(whyNot(first, table([], crossing))).toBeNull();
    expect(whyNot(second, table([first], crossing))).toBeNull();
    expect(whyNot(second, table([first], crossing, item('conbini', 62, 0), item('conbini', -62, 0)))).toBeNull();
    const walled = [-1, 1].flatMap((side) => [item('conbini', side * 60, 0), item('conbini', side * 60, 60), item('conbini', side * 60, -60)]);
    expect(why(crossing, table([first, second], ...walled))).toBe('pillar');
    expect(whyNot(first, table([], crossing, ...walled))).toBe('scenery');
    // but the second does no more harm if the first is there
    expect(whyNot(second, table([first], crossing, ...walled))).toBeNull();
  });

  it('has not moved a pier in any of the samples', () => {
    for (const sample of SAMPLES) {
      const { layout } = sample.build();
      expect(troubles(layout), sample.id).toEqual([]);
    }
  });
});

describe('a line on a hill', () => {
  /** A hill in the middle of the table with a level top, which is so high. */
  function hill(start: number): Terrain | undefined {
    let terrain: Terrain | undefined;
    for (let i = 0; i < 60; i++) terrain = touched(terrain, { brush: 'level', size: 2, from: { x: 0, y: -60 }, to: { x: 0, y: 60 }, seconds: 0.5, start });
    return terrain;
  }
  /** One line over the hill from west to east, with a joint right in the middle of that, and one on the table from south to north below it. */
  const over = (z: number): PlacedPiece[] => viaduct('S140*6', pose(-420, 0, 0, z));
  const through = viaduct('S140*6', pose(0, -420, Math.PI / 2)).map((piece) => ({ ...piece, id: `low ${piece.id}` }));
  const nothing = (terrain?: Terrain): Layout => ({ board, pieces: [], scenery: [], terrain });
  /** What is in the way of any of these pieces where those are already. */
  const against = (pieces: PlacedPiece[], others: PlacedPiece[], terrain?: Terrain) => [...new Set(pieces.map((piece) => whyNot(piece, { ...nothing(terrain), pieces: [...others, ...pieces.filter((one) => one !== piece)] })))];

  it('has no piers there that a tunnel would run into', () => {
    expect(against(through, over(90))).toContain('pier');
    expect(against(through, over(90), hill(90))).toEqual([null]);
    expect(against(over(90), through, hill(90))).toEqual([null]);
    // through a low hill it is a cutting, and the line above needs its pier
    expect(against(through, over(50), hill(50))).toContain('pier');
  });

  it('has them beside the line below once the hill is gone', () => {
    const layout: Layout = { ...nothing(), pieces: [...over(90), ...through] };
    const usual = piersUnder(layout.pieces);
    const now = footings(layout, undefined, usual);
    const inWay = (pier: Pier) => layout.pieces.some((piece) => isOnTrack(pier, pieceTrace(piece)));
    expect(usual.filter(inWay)).toHaveLength(1);
    expect(now).toHaveLength(usual.length);
    expect(now.filter((pier, i) => pier !== usual[i])).toHaveLength(1);
    const moved = now.find((pier, i) => pier !== usual[i])!;
    // either it stands somewhere else, or it has a leg on either side
    expect(moved.beam ? moved.beam.legs.every(({ at }) => Math.abs(at) > 16) : !inWay(moved)).toBe(true);
  });

  it('may be crossed by a road even where many piers would find no place beside that', () => {
    const terrain = hill(40);
    const z = groundOf(nothing(terrain)).at(0, 30);
    // short pieces, of which every other joint would want a pier
    const line = viaduct('S70*12', pose(-420, 0, 0, z));
    const layout: Layout = { ...nothing(terrain), pieces: line, scenery: [road('road-own', [-45, -100], [-45, 100]), road('road-own', [45, -100], [45, 100])] };
    const ground = groundOf(layout);
    const between = road('road-own', [0, -100], [0, 100]);
    const conflict = (groundAt?: (x: number, y: number) => number) => sceneryConflict(between, line, layout.scenery, board, undefined, groundAt);
    expect(conflict()).toBe('pillar');
    expect(conflict((x, y) => ground.at(x, y))).toBeNull();
  });
});
