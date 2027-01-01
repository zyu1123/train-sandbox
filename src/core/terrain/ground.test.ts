import { describe, expect, it } from 'vitest';
import { BOARD } from '../board';
import type { Layout, SceneryItem } from '../layout';
import { pose } from '../math';
import { Track } from '../samples/kit';
import { type Brush, type Size, touched } from './brush';
import { type Terrain, madeOn } from './field';
import { Ground } from './ground';

/** A ridge or a river from one place to another. */
export function drawn(terrain: Terrain | undefined, brush: Brush, size: Size, x0: number, y0: number, x1: number, y1: number, seconds = 3): Terrain | undefined {
  const steps = Math.max(1, Math.round(seconds * 12));
  const spot = (i: number) => ({ x: x0 + ((x1 - x0) * i) / steps, y: y0 + ((y1 - y0) * i) / steps });
  for (let i = 0; i < steps; i++) terrain = touched(terrain, { brush, size, from: spot(i), to: spot(i + 1), seconds: 1 / 12, start: 0 });
  return terrain;
}

/** A table with a line of track from the west to the east, or what else is laid on it. */
function table(lay: (track: Track) => void, terrain?: Terrain, scenery: SceneryItem[] = []): Layout {
  const track = new Track();
  lay(track);
  return { board: BOARD, pieces: track.pieces, scenery, terrain };
}

const through = (track: Track) => track.line(pose(-840, 0), 'S280*6');
/** A mountain across the middle of the table, higher than any train. */
const ridge = (x = 0) => drawn(drawn(undefined, 'raise', 2, x, -300, x, 300, 6), 'raise', 2, x, 300, x, -300, 6);

describe('the ground under the tracks', () => {
  it('is as level as before where nobody has touched it', () => {
    const ground = new Ground(table(through));
    expect([...ground.uneven()]).toEqual([]);
    expect([ground.at(0, 0), ground.at(-1200, 600)]).toEqual([0, 0]);
  });

  it('is a cutting through a low hill, and a bank across a river', () => {
    const hill = drawn(undefined, 'raise', 1, 0, 0, 0, 0, 0.7)!;
    expect(madeOn(hill, 0, 0)).toBeGreaterThan(25);
    const cut = new Ground(table(through, hill));
    expect(cut.tunnels.bores).toEqual([]);
    for (let x = -80; x <= 80; x += 5) for (const y of [-9, 0, 9]) expect(cut.at(x, y)).toBe(0);
    expect(cut.at(0, 40)).toBeGreaterThan(8);

    const river = drawn(undefined, 'river', 1, 0, -300, 0, 300)!;
    const bank = new Ground(table(through, river));
    for (let x = -80; x <= 80; x += 5) for (const y of [-9, 0, 9]) expect(bank.at(x, y)).toBe(0);
    expect(bank.at(0, 100)).toBeLessThan(-18);
    // under a bridge it flows on, as wide as it was
    const bridged = new Ground(table((track) => track.line(pose(-700, 0), 'S280*2 TB280 S280*2'), river));
    for (let x = -100; x <= 100; x += 10) expect(bridged.at(x, 0)).toBeCloseTo(madeOn(river, x, 0), 5);
  });

  it('is a tunnel through a mountain, with a portal at either end', () => {
    const ground = new Ground(table(through, ridge()));
    const { bores, gates } = ground.tunnels;
    expect([bores.length, gates.length]).toEqual([1, 2]);
    const [west, east] = [...gates].sort((a, b) => a.x - b.x);
    expect([Math.abs(west.y), Math.abs(east.y)]).toEqual([0, 0]);
    expect(Math.abs(Math.cos(west.h) + 1)).toBeLessThan(1e-6);
    expect(Math.cos(east.h)).toBeCloseTo(1);
    // all of the track is under the ground between them, and under the sky outside
    for (let x = -840; x <= 840; x += 5) {
      for (const y of [-17, 0, 17]) {
        const h = ground.at(x, y);
        if (x > west.x + 1 && x < east.x - 1) expect(h).toBeGreaterThan(47);
        else if (x < west.x - 1 || x > east.x + 1) expect(h).toBeLessThan(6);
      }
    }
  });

  it('comes out the same whether it is worked out at once or bit by bit', () => {
    const lay = (track: Track) => {
      track.line(pose(-840, 0), 'S280*6');
      track.line(pose(-840, 37), 'S280*6');
      track.line(pose(-100, 300), 'R280*4');
    };
    const base = table(lay, undefined, [{ id: 'h', kind: 'house', pose: pose(120, 180, 0.3), variant: 0 }, { id: 't', kind: 'tree', pose: pose(20, 160), variant: 0 }]);
    let terrain: Terrain | undefined;
    let before: Ground | null = null;
    for (let i = 0; i < 200; i++) {
      const [x, y] = [Math.sin(i / 20) * 200, Math.cos(i / 31) * 150];
      terrain = touched(terrain, { brush: i % 50 > 40 ? 'dig' : 'raise', size: 2, from: { x, y }, to: { x: x + 3, y }, seconds: 0.05, start: 0 });
      before = new Ground({ ...base, terrain }, before);
      if (i % 20) continue;
      const afresh = new Ground({ ...base, terrain });
      expect(before.tunnels.gates.length).toBe(afresh.tunnels.gates.length);
      for (let b = -40; b < 40; b++) for (let a = -60; a < 60; a++) expect(before.corner(a, b)).toBe(afresh.corner(a, b));
      for (const item of base.scenery) expect(before.standing(item)).toBe(afresh.standing(item));
    }
    expect(before!.tunnels.bores.length).toBeGreaterThan(0);
  });
});

describe('tunnels', () => {
  it('share a portal where tracks lie side by side', () => {
    const ground = new Ground(table((track) => {
      track.line(pose(-840, 0), 'S280*6');
      track.line(pose(-840, 37), 'S280*6');
      track.line(pose(-840, -37), 'S140 S280*5 S140');
    }, ridge()));
    expect(ground.tunnels.bores.length).toBe(3);
    expect(ground.tunnels.gates.map(({ mouths }) => mouths.map(({ t }) => Math.round(t) + 0))).toEqual([[-37, 0, 37], [-37, 0, 37]]);
  });

  it('are not made over points, nor too near them', () => {
    const ground = new Ground(table((track) => {
      const { on } = track.split('L', track.line(pose(-840, 0), 'S280*3').end);
      track.line(on, 'S280*3');
    }, ridge()));
    for (const { x } of ground.tunnels.gates) expect(Math.abs(x - 70)).toBeGreaterThan(70);
    for (let x = 0; x <= 140; x += 10) expect(ground.at(x, 0)).toBe(0);
  });

  it('are open at both ends, wherever on the grid these are', () => {
    for (const off of [0, 5, 7]) {
      for (const h of [0, Math.PI / 2, 0.6]) {
        const [c, s] = [Math.cos(h), Math.sin(h)];
        const peak = drawn(undefined, 'raise', 2, -60 * s, 60 * c, 60 * s, -60 * c, 9);
        const ground = new Ground(table((track) => track.line(pose(-(420 + off) * c, -(420 + off) * s, h), 'S280*3'), peak));
        expect(ground.tunnels.gates.length).toBe(2);
        for (const { x, y, h: out } of ground.tunnels.gates) {
          const at = (u: number, t = 0) => ground.at(x + Math.cos(out) * u - Math.sin(out) * t, y + Math.sin(out) * u + Math.cos(out) * t);
          for (const t of [-9, 0, 9]) expect([at(0.01, t), at(9, t)]).toEqual([0, 0]);
          for (const t of [-17, 0, 17]) expect(Math.min(at(-0.01, t), at(-9, t))).toBeGreaterThan(47);
          // that is only so because the squares it stands in are divided there
          expect([...ground.cutSquares()].some(({ a, b }) => a * 10 <= x + 1e-6 && a * 10 + 10 >= x - 1e-6 && b * 10 <= y + 1e-6 && b * 10 + 10 >= y - 1e-6)).toBe(true);
        }
      }
    }
  });

  it('never come out right in front of the next one', () => {
    const found = new Set<number>();
    for (let apart = 120; apart <= 360; apart += 12) {
      let terrain: Terrain | undefined;
      for (const x of [-apart / 2, apart / 2]) terrain = drawn(terrain, 'raise', 2, x, -120, x, 120, 5);
      const { bores, gates } = new Ground(table(through, terrain)).tunnels;
      found.add(bores.length);
      const [, a, b] = gates.map(({ x }) => x).sort((p, q) => p - q);
      if (bores.length === 2) expect(b - a).toBeGreaterThanOrEqual(70);
    }
    // where the hills run into each other it is one tunnel
    expect([...found].sort()).toEqual([1, 2]);
  });

  it('go on round a ring, and end where the track does', () => {
    const ring = new Ground(table((track) => track.line(pose(-140, -280), 'S280 L280*4 S280 L280*4'), ridge()));
    expect(ring.tunnels.gates.length).toBe(4);
    const end = new Ground(table((track) => track.line(pose(-840, 0), 'S280*3'), ridge()));
    expect([end.tunnels.bores.length, end.tunnels.gates.length]).toEqual([1, 1]);
  });
});

describe('what stands on the ground', () => {
  const at = (kind: string, x: number, y: number, z = 0): SceneryItem => ({ id: `${kind}${x}`, kind, pose: pose(x, y, 0, z), variant: 0 });

  it('goes up with it', () => {
    const things = [at('house', 0, 120), at('tree', 60, 200), at('person', 600, 300)];
    const ground = new Ground(table(through, ridge(), things));
    const [house, tree, person] = things.map((thing) => ground.standing(thing));
    expect(house).toBeGreaterThan(50);
    // the house on a place that is level
    for (const [dx, dy] of [[-26, -21], [26, -21], [26, 21], [-26, 21], [0, 0]]) expect(ground.at(dx, 120 + dy)).toBeCloseTo(house, 5);
    expect(tree).toBeGreaterThan(30);
    expect(tree).toBeLessThanOrEqual(ground.at(60, 200));
    expect(person).toBe(0);
  });

  it('goes down into a hollow, but not where it would be buried in the bank of its neighbour', () => {
    const hollow = drawn(undefined, 'dig', 1, 0, 200, 0, 200, 1 / 3);
    const [low, beside] = [at('house', 0, 200), at('house', 58, 200)];
    expect(new Ground(table(through, hollow, [low])).standing(low)).toBeLessThan(-5);
    const both = new Ground(table(through, hollow, [low, beside]));
    expect([low, beside].map((house) => both.standing(house))).toEqual([0, 0]);
  });

  it('stays with the track if it belongs there, and what leads to it as well', () => {
    const things = [at('platform', 0, 22.8), at('person', 0, 25, 12.7), at('road', 0, 200)];
    const ground = new Ground(table(through, ridge(), things));
    expect(things.slice(0, 2).map((thing) => ground.standing(thing))).toEqual([0, 12.7]);
    // there is no roof over a station
    expect(ground.at(0, 0)).toBe(0);
    for (const { x } of ground.tunnels.gates) expect(Math.abs(x)).toBeGreaterThan(70);
  });

  /** Track on a hill, and a hill with a level top under that which is so high. */
  const up = (z: number) => (track: Track) => track.line(pose(-280, 0, 0, z), 'S280*2');
  const plateau = (start: number, from = { x: -60, y: 0 }, to = { x: 60, y: 0 }): Terrain | undefined => {
    let terrain: Terrain | undefined;
    for (let i = 0; i < 60; i++) terrain = touched(terrain, { brush: 'level', size: 2, from, to, seconds: 0.5, start });
    return terrain;
  };

  it('has ground under it as high as the track that it belongs to, whether there is a hill or not', () => {
    const [crossing, platform] = [{ ...at('crossing', 0, 0), pose: pose(0, 0, Math.PI / 2, 30) }, at('platform', -140, 22.8, 30)];
    for (const terrain of [plateau(30), undefined]) {
      const ground = new Ground(table(up(30), terrain, [crossing, platform]));
      expect([crossing, platform].map((thing) => ground.standing(thing))).toEqual([30, 30]);
      for (const [x, y] of [[0, 30], [0, -30], [-140, 30], [-180, 24]]) expect(ground.at(x, y)).toBeCloseTo(30, 0);
      // it goes down from there to the table where there is nothing else
      expect(ground.at(0, 300)).toBe(0);
      expect(ground.isLevel).toBe(false);
    }
    expect(new Ground(table(through, undefined, [at('crossing', 0, 0), at('platform', -140, 22.8)])).isLevel).toBe(true);
  });

  it('leads up to a crossing on a hill as far as the hill goes, and on the table however far that is', () => {
    const road = (y: number): SceneryItem => ({ id: `road${y}`, kind: 'road', pose: pose(0, y, Math.PI / 2), variant: 0 });
    const ways = [140, 280, 420].map(road);
    const made = (z: number, lay: (track: Track) => void, terrain?: Terrain): Ground => new Ground(table(lay, terrain, [{ ...at('crossing', 0, 0), pose: pose(0, 0, Math.PI / 2, z) }, ...ways]));
    const standing = (ground: Ground): number[] => ways.map((way) => Math.round(ground.standing(way)));
    expect(standing(made(30, up(30), plateau(30, undefined, { x: 0, y: 160 })))).toEqual([30, 0, 0]);
    // a hill that ends at the crossing leaves them all on the table, and the bank before the first one takes no more room of that than it has to
    const small = made(30, up(30), plateau(30));
    expect(standing(small)).toEqual([0, 0, 0]);
    expect([80, 100, 120].map((y) => Math.round(small.at(0, y)))).toEqual([30, 0, 0]);
    // where the crossing is on the table none of them goes down into a pit
    const pit = drawn(undefined, 'dig', 2, 0, 280, 0, 280, 0.5);
    expect(standing(made(0, through, pit))).toEqual([0, 0, 0]);
  });

  it('is not piled up round a mast beside a line in the air, and buries no street at the foot of a platform', () => {
    const mast = { ...at('pole', 70, -18.1), pose: pose(70, -18.1, 0, 30) };
    const bare = new Ground(table(up(30), undefined, [mast]));
    expect(bare.standing(mast)).toBe(30);
    expect(bare.isLevel).toBe(true);
    // the platform reaches out to 32 mm from the track, and the street begins 20 mm further on
    const [platform, street] = [at('platform', 0, 22.8, 30), at('road', 0, 69)];
    const ground = new Ground(table(up(30), undefined, [platform, street]));
    expect(ground.standing(platform)).toBe(30);
    expect(ground.at(0, 30)).toBeCloseTo(30, 0);
    for (const x of [-60, 0, 60]) expect(ground.at(x, 60)).toBe(0);
    // where there is no street it is a bank like any other
    expect(new Ground(table(up(30), undefined, [platform])).at(0, 50)).toBeGreaterThan(10);
  });
});
