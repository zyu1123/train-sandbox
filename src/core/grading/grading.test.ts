import { describe, expect, it } from 'vitest';
import { BOARD } from '../board';
import { HEADROOM } from '../conflict';
import { gradeOf } from '../gradient';
import { type Layout, type PlacedPiece, type SceneryItem, buildTopology, portPose } from '../layout';
import { pose } from '../math';
import { getDef, steepnessOf } from '../pieces';
import { Track } from '../samples/kit';
import { type Brush, type Size, touched } from '../terrain/brush';
import { groundOf } from '../terrain/ground';
import { Following } from './index';
import { bedOf, reachOf } from './onto';

/** A table with such track on it, as plans like those of the samples have it. */
function tableOf(lay: (track: Track) => void, scenery: SceneryItem[] = []): Layout {
  const track = new Track();
  lay(track);
  return { board: BOARD, pieces: track.pieces, scenery };
}
const item = (id: string, kind: string, x: number, y: number, z = 0, h = 0): SceneryItem => ({ id, kind, pose: pose(x, y, h, z), variant: 0.5 });

type Place = readonly [x: number, y: number];
/** One stroke of a brush, which stays at a place for so many seconds or goes over to another one, with the track going along. Level ground is made as high as `start`. */
function stroke(layout: Layout, brush: Brush, size: Size, from: Place, seconds: number, { to = from, gradient = 36, start = 0 }: { to?: Place; gradient?: number; start?: number } = {}): Layout {
  const following = new Following(layout, buildTopology(layout), gradeOf(gradient));
  const steps = Math.round(seconds * 30);
  const at = (i: number) => ({ x: from[0] + ((to[0] - from[0]) * i) / steps, y: from[1] + ((to[1] - from[1]) * i) / steps });
  let now = layout;
  for (let i = 0; i < steps; i++) {
    const touch = { brush, size, from: at(i), to: at(i + 1), seconds: 1 / 30, start };
    now = following.on(touched(now.terrain, touch), touch);
  }
  following.done();
  return now;
}
/** A hill with a level top so high above the table, for a good way to both sides of such a place. */
function plateau(layout: Layout, x: number, y: number, high: number, gradient?: number): Layout {
  const [west, east]: Place[] = [[x - 160, y], [x + 160, y]];
  let now = stroke(layout, 'raise', 2, west, 2, { to: east, gradient });
  for (const [from, to] of [[east, west], [west, east], [east, west]]) now = stroke(now, 'level', 2, from, 2.5, { to, gradient, start: high });
  return now;
}
/** All of the ground as level as the table again. */
function flattened(layout: Layout): Layout {
  const following = new Following(layout, buildTopology(layout), gradeOf(36));
  const now = following.on(undefined);
  following.done();
  return now;
}
/** The same without the track going along. */
function hill(layout: Layout, x: number, y: number, seconds: number): Layout {
  return { ...layout, terrain: touched(layout.terrain, { brush: 'raise', size: 2, from: { x, y }, to: { x, y }, seconds, start: 0 }) };
}

/** How high a line is at its joints, in the order that it has been laid. */
const heights = (pieces: readonly PlacedPiece[]): number[] => [...pieces.map((piece) => portPose(piece, 0).z), portPose(pieces.at(-1)!, 1).z];
const steepest = (pieces: readonly PlacedPiece[]): number => Math.max(...pieces.map(({ def }) => steepnessOf(getDef(def))));
const named = (layout: Layout, id: string): SceneryItem => layout.scenery.find((one) => one.id === id)!;
/** Every end is joined to the one that it was joined to. */
const isWhole = (before: Layout, now: Layout): boolean => {
  const [was, is] = [before, now].map((one) => buildTopology(one).joints);
  return was.size === is.size && [...was].every(([key, { piece, port }]) => is.get(key)?.piece === piece && is.get(key)?.port === port);
};

describe('track on the ground', () => {
  const line = tableOf((track) => track.line(pose(-1120, 0), 'S140*16'));

  it('goes up with a hill, with slopes to both sides of that', () => {
    const now = stroke(line, 'raise', 2, [0, 0], 0.5);
    const all = heights(now.pieces);
    expect(Math.max(...all)).toBeGreaterThan(20);
    expect(all.indexOf(Math.max(...all))).toBe(8);
    expect([all[0], all[16]]).toEqual([0, 0]);
    expect(steepest(now.pieces)).toBeLessThanOrEqual(0.0361);
    expect(isWhole(line, now)).toBe(true);
    // it is the same track, lying where it lay
    expect(now.pieces.map(({ id, pose: { x, y, h } }) => [id, x, y, h])).toEqual(line.pieces.map(({ id, pose: { x, y, h } }) => [id, x, y, h]));
  });

  it('lies level where the ground has been levelled', () => {
    const now = plateau(line, 0, 0, 30);
    const all = heights(now.pieces);
    expect(all.slice(7, 10)).toEqual([30, 30, 30]);
    expect(now.pieces.slice(7, 9).map(({ def }) => def)).toEqual(['S140', 'S140']);
    // the way down is as steep as is wished for, and no steeper than it has to be at the end of it
    expect(all.slice(0, 8).every((z, i) => z <= all[i + 1] + 1e-9)).toBe(true);
    expect(steepest(now.pieces)).toBeCloseTo(0.036, 3);
    expect(steepest(plateau(line, 0, 0, 30, 60).pieces)).toBeCloseTo(0.06, 3);
  });

  it('comes down to the table rather than end a hair above it', () => {
    // it is 5 mm lower after each of these pieces, so among hills of that many heights there is one where it would
    const hills = Array.from({ length: 13 }, (_, i) => heights(plateau(line, 0, 0, 25 + 0.4 * i).pieces));
    expect(hills.flat().filter((z) => z > 0 && z <= 0.5)).toEqual([]);
    const steps = hills.flatMap((all) => all.slice(1).map((z, i) => Math.abs(z - all[i])));
    expect(Math.max(...steps)).toBeGreaterThan(5.1);
    expect(Math.max(...steps)).toBeLessThan(5.6);
  });

  it('lies quite level there even if the ground does not', () => {
    const level = plateau(line, 0, 0, 30);
    /** The ground gets a little higher at one of the joints while somebody goes over all of it once more. */
    const uneven = (layout: Layout, more: number): number[] => {
      const terrain = touched(layout.terrain, { brush: 'raise', size: 0, from: { x: 0, y: 0 }, to: { x: 0, y: 0 }, seconds: more / 40, start: 0 });
      const now = new Following(layout, buildTopology(layout), gradeOf(36)).on(terrain, { brush: 'level', size: 2, from: { x: -160, y: 0 }, to: { x: 160, y: 0 }, seconds: 0, start: 30 });
      return heights(now.pieces).slice(7, 10);
    };
    const [a, b, c] = uneven(level, 0.4);
    expect(b).toBeGreaterThan(30);
    expect([a, c]).toEqual([b, b]);
    // whatever lay there already stays as it is
    expect(uneven({ ...level, pieces: [...level.pieces] }, 0.4)).toEqual([30, 30, 30]);
    // more than that is a hill
    const [d, e] = uneven(level, 4);
    expect(e).toBeGreaterThan(d + 1);
  });

  it('is as it was once the ground is', () => {
    const hilly = plateau(line, 0, 0, 30);
    expect(hilly.pieces).not.toEqual(line.pieces);
    expect(flattened(hilly)).toEqual(line);
  });

  it('stays on the table where somebody digs', () => {
    const now = stroke(line, 'dig', 2, [0, 0], 2);
    expect(now.terrain).toBeDefined();
    expect(now.pieces).toBe(line.pieces);
  });

  it('goes straight across to the next hill if that is near, and down between them where there is room for that', () => {
    const over = (apart: number, gradient: number): number[] => heights(plateau(plateau(line, -apart / 2, 0, 40, gradient), apart / 2, 0, 40, gradient).pieces);
    expect(over(840, 36).slice(4, 13)).toEqual([40, 40, 40, 40, 40, 40, 40, 40, 40]);
    const valley = over(1400, 100);
    expect(valley[8]).toBe(0);
    expect([valley[3], valley[13]]).toEqual([40, 40]);
  });

  it('can be laid otherwise as long as nothing else has happened', () => {
    const now = plateau(line, 0, 0, 30);
    const topo = buildTopology(now);
    const steeper = Following.again(now, topo, gradeOf(80))!.on(now.terrain);
    expect(steepest(steeper.pieces)).toBeCloseTo(0.08, 3);
    expect(heights(steeper.pieces).slice(7, 10)).toEqual([30, 30, 30]);
    expect(heights(steeper.pieces).filter((z) => z === 0).length).toBeGreaterThan(heights(now.pieces).filter((z) => z === 0).length);
    expect(Following.again({ ...now, pieces: now.pieces.slice(1) }, topo, gradeOf(80))).toBeNull();
  });

  it('is no higher after many strokes than after one', () => {
    let now = plateau(line, 0, 0, 30);
    const once = heights(now.pieces);
    for (let i = 0; i < 5; i++) now = stroke(now, 'level', 2, [0, 0], 0.3, { start: 30 });
    expect(heights(now.pieces)).toEqual(once);
  });
});

describe('what lies level', () => {
  it('goes up as one: points and all that is joined to them without room for a slope', () => {
    const station = tableOf((track) => {
      track.line(pose(-1120, 0), 'S280*3 PR541-15 S280*3');
      track.line(portPose(track.pieces[3], 2), 'L541-15 S140*2');
    });
    const now = plateau(station, -200, 0, 20);
    const points = now.pieces.findIndex(({ def }) => def === 'PR541-15');
    expect(now.pieces[points].pose.z).toBeGreaterThan(15);
    expect(getDef(now.pieces[points].def).rise).toBeUndefined();
    expect(isWhole(station, now)).toBe(true);
  });
});

describe('a line in the air', () => {
  it('stays as high as it is, and the way up to it begins further on', () => {
    const before = tableOf((track) => track.line(pose(-2000, 0), 'S280*2 S280+*6 HS280*2 S280-*6'));
    const now = plateau(before, -1580, 0, 20);
    const all = heights(now.pieces);
    expect(heights(before.pieces).slice(2, 11)).toEqual([0, 10, 20, 30, 40, 50, 55, 55, 55]);
    expect(all.slice(2, 11)).toEqual([20, 20, 20, 30, 40, 50, 55, 55, 55]);
    expect(now.pieces.slice(10)).toEqual(before.pieces.slice(10));
    expect(isWhole(before, now)).toBe(true);
  });

  it('goes up if all of the ground does that it comes from', () => {
    const before = tableOf((track) => track.line(pose(-1120, 0), 'S280*2 S280+*6 HS280*2'));
    const now = plateau(before, -700, 0, 20);
    expect(heights(now.pieces).slice(-3)).toEqual([75, 75, 75]);
  });

  it('makes room for the one below that', () => {
    const before = tableOf((track) => {
      track.line(pose(-1120, 0), 'S140*16');
      track.line(pose(0, -420, Math.PI / 2, 55), 'HS280*3');
    });
    const now = plateau(before, 0, 0, 30);
    const [low, high] = [heights(now.pieces.slice(0, 16)), heights(now.pieces.slice(16))];
    expect(low[8]).toBe(30);
    expect(Math.min(...high.slice(1, 3))).toBeGreaterThanOrEqual(30 + HEADROOM);
    expect(Math.max(...high)).toBeLessThan(30 + HEADROOM + 12);
  });
});

describe('track that leads through a hill', () => {
  const line = tableOf((track) => track.line(pose(-1120, 0), 'S140*16'));

  it('stays there as that grows, in a tunnel and in a cutting', () => {
    for (const [seconds, bores] of [[3, 1], [0.8, 0]]) {
      const mountain = hill(line, 70, 0, seconds);
      expect(groundOf(mountain).tunnels.bores.length).toBe(bores);
      const now = stroke(mountain, 'raise', 2, [70, 0], 0.2);
      expect(now.terrain).not.toBe(mountain.terrain);
      const all = heights(now.pieces);
      expect(all.slice(8, 10)).toEqual([0, 0]);
      // at the foot of the hill it lies on the ground
      expect(Math.max(...all)).toBeLessThan(1.5);
    }
  });

  it('comes up out of a cutting where somebody levels the ground, and down with that where somebody digs it away', () => {
    const now = plateau(hill(line, 0, 0, 0.7), 0, 0, 30);
    expect(heights(now.pieces).slice(7, 10)).toEqual([30, 30, 30]);
    const cutting = { ...now, terrain: hill(now, 0, 0, 0.8).terrain };
    expect(stroke(cutting, 'dig', 2, [0, 0], 0.2).pieces[8].pose.z).toBe(30);
    // no further than the track on both sides of it lets it
    expect(stroke(cutting, 'dig', 2, [0, 0], 3).pieces[8].pose.z).toBeLessThan(29);
  });
});

describe('what belongs to a track', () => {
  const along = [item('platform', 'platform', 0, 22.8, 0, Math.PI), item('mast', 'pole', 70, -18.1), item('lamp', 'signal', -70, 18.1, 0, Math.PI), item('bench', 'person', 0, 24, 12.7), item('house', 'house', 0, 120)];
  const line = tableOf((track) => track.line(pose(-1120, 0), 'S140*16'), along);

  it('goes up and down with that, and whoever stands there with it', () => {
    const now = plateau(line, 0, 0, 30);
    expect(['platform', 'mast', 'lamp'].map((id) => named(now, id).pose.z)).toEqual([30, 30, 30]);
    // these are as high as what they stand on
    expect(['bench', 'house'].map((id) => named(now, id))).toEqual([along[3], along[4]]);
    expect(groundOf(now).standing(along[3])).toBeCloseTo(42.7, 6);
    expect(flattened(now).scenery).toEqual(line.scenery);
  });

  it('goes by the ground if the track is not there', () => {
    const alone = { ...line, pieces: [] };
    const now = plateau(alone, 0, 0, 30);
    expect(['platform', 'mast', 'lamp'].map((id) => named(now, id).pose.z)).toEqual([30, 30, 30]);
    expect(flattened(now).scenery).toEqual(line.scenery);
    // nothing comes below the table
    expect(stroke(alone, 'dig', 2, [0, 0], 2).scenery).toBe(line.scenery);
  });

  it('stands on higher columns beside a viaduct that has had to go up', () => {
    const before = tableOf((track) => {
      track.line(pose(0, -560, Math.PI / 2), 'S140*8');
      track.line(pose(-1120, 0, 0, 55), 'HS280*8');
    }, [item('platform', 'platform^55', 420, 22.8, 0, Math.PI)]);
    const now = plateau(before, 0, 0, 30);
    const high = heights(now.pieces.slice(8));
    expect(high[4]).toBeGreaterThanOrEqual(30 + HEADROOM);
    const { kind, pose: { z } } = named(now, 'platform');
    expect([kind === 'platform^55', z]).toEqual([high[5] === 55, 0]);
  });
});

describe('new track', () => {
  const hilly = plateau(tableOf(() => undefined), 0, 0, 40);

  it('lies on the ground, and never below the table', () => {
    expect(bedOf(hilly, true)(0, 0)).toBe(40);
    expect(bedOf(hilly, true)(900, 0)).toBe(0);
    expect(bedOf(hilly, false)(0, 0)).toBe(0);
    expect(bedOf(stroke(hilly, 'dig', 2, [800, 0], 2), true)(800, 0)).toBe(0);
  });

  it('climbs no higher than the ground that it comes to, or than a viaduct above that', () => {
    /** From west to east, over the hill in the middle of the table. */
    const reach = (from: number, z: number, to: number) => reachOf(pose(from, 0, Math.PI, z), pose(to, 0), hilly);
    // from the table up to the hill, and as high as that, even if only its flank is there yet; and from there down to the table
    expect(reach(-500, 10, 0)).toEqual({ least: 0, most: 40, ends: true });
    expect(bedOf(hilly, true)(-290, 0)).toBeLessThan(20);
    expect(reach(-430, 36, -290)).toEqual({ least: 0, most: 40, ends: true });
    expect(reach(0, 40, 500)).toEqual({ least: 0, most: 95, ends: false });
    // one that has been in the hill all the way comes out of it as high as its top
    expect(reach(0, 34, 500)).toEqual({ least: 0, most: 40, ends: true });
    // on the table there is nothing but a viaduct
    expect(reach(900, 0, 1000)).toEqual({ least: 0, most: 55, ends: false });
    // along the top of the hill it can only go up, and from above that down to it
    expect(reach(-100, 40, 0)).toEqual({ least: 40, most: 95, ends: false });
    expect(reach(-430, 50, -290)).toEqual({ least: 40, most: 55, ends: false });
    // who is above all that already goes no higher
    expect(reach(900, 120, 1000)).toEqual({ least: 0, most: 120, ends: false });
  });
});
