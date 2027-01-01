import { describe, expect, it } from 'vitest';
import { trainType } from '../../data/trains';
import { insideBoard, overlapsAny } from '../conflict';
import { buildTopology } from '../layout';
import { compose } from '../math';
import { pathPoseAt } from '../path';
import { PIECES, getDef } from '../pieces';
import { SCENERY, TRACK_CLEARANCE, roomFor, sceneryConflict } from '../scenery';
import { STAND_OFF, blockOf, signalsAt, signalsOn } from '../signals';
import { damming } from '../terrain/changes';
import { groundOf } from '../terrain/ground';
import { PASSING, holdOf, inTheWay, trackBeyond, trackUnder } from '../traffic';
import { advance, consistLength, placeTrain, poseOnRoute } from '../train';
import { SAMPLES, sampleById } from '.';
import { APART, BESIDE } from './kit';

describe.each(SAMPLES.map((s) => [s.id, s] as const))('the sample "%s"', (_, sample) => {
  const { layout, trains } = sample.build();
  const topo = buildTopology(layout);

  it('closes: every end of every piece is joined to another', () => {
    expect(topo.freePorts).toEqual([]);
  });

  it('fits the board with nothing lying on anything else', () => {
    for (const piece of layout.pieces) {
      expect(insideBoard(piece, layout.board)).toBe(true);
      expect(overlapsAny(piece, layout.pieces)).toBe(false);
    }
    const ground = groundOf(layout);
    for (const item of layout.scenery) {
      expect(sceneryConflict(item, layout.pieces, layout.scenery, layout.board, (one) => ground.standing(one)), item.kind).toBeNull();
    }
  });

  it('is the same every time', () => {
    expect(sample.build().layout).toEqual(layout);
  });

  it('has a station', () => {
    expect(layout.scenery.some((s) => s.kind.startsWith('platform'))).toBe(true);
  });

  it('has only signals that are of use, and trains that stand far enough before them', () => {
    const signals = layout.scenery.filter(({ kind }) => kind.startsWith('signal')).map(({ id }) => id);
    expect(signalsAt(topo).sort()).toEqual(signals.sort());
    for (const id of signals) expect(blockOf(topo, {}, id).length, id).toBeGreaterThan(400);
    for (const { type: id, cars, load, at } of trains) {
      const type = trainType(id);
      const { train } = placeTrain(topo, {}, at, consistLength(type.units(cars, load), type.gap))!;
      let before = 0;
      for (const here of trackBeyond(topo, {}, train, 1, 2000)) {
        const [first] = signalsOn(topo, here);
        // where a train would stop before it, or further away
        if (first) expect(before + first.after, id).toBeGreaterThanOrEqual(STAND_OFF);
        if (first) break;
        before += Math.abs(here.to - here.from);
      }
    }
  });

  it('starts with its own trains standing on it, clear of each other and of every other track', () => {
    expect(trains.length).toBeGreaterThanOrEqual(2);
    const own = trains.map(({ type: id, livery, cars, load, at }) => {
      const type = trainType(id);
      expect(type.id).toBe(id);
      expect(type.liveries.some((l) => l.id === livery)).toBe(true);
      expect(cars).toBeGreaterThanOrEqual(type.cars.min);
      expect(cars).toBeLessThanOrEqual(type.cars.max);
      const units = type.units(cars, load);
      expect(units.length).toBe(cars);
      const length = consistLength(units, type.gap);
      const placed = placeTrain(topo, {}, at, length)!;
      expect(placed, id).not.toBeNull();
      expect(placed.throws).toEqual([]);
      // it did not have to be moved along to fit
      const front = poseOnRoute(topo, placed.train.route, placed.train.front);
      const piece = topo.pieces.get(at.piece)!;
      const wanted = compose(piece.pose, pathPoseAt(getDef(piece.def).paths[at.path], at.s));
      expect(Math.hypot(front.x - wanted.x, front.y - wanted.y), id).toBeLessThan(1e-6);
      // it can move off the way it faces, as far as the track goes
      expect(advance(topo, {}, placed.train, 200).blocked).toBe(false);
      return placed.train;
    });
    own.forEach((train, i) => {
      const others = own.filter((o) => o !== train).map((o, n) => holdOf(topo, {}, n, o, 0));
      expect(inTheWay(topo, train, others), trains[i].type).toBeNull();
      // nothing that runs on the track beside it would touch it: all of that is far enough away
      const beyond = [1, -1].flatMap((dir) => [...trackBeyond(topo, {}, train, dir as 1 | -1, 2 * PASSING)]);
      const mine = new Set([...trackUnder(topo, train), ...beyond].map((s) => `${s.piece.id}:${s.index}`));
      const rest = layout.pieces.flatMap((p) =>
        getDef(p.def).paths.flatMap(({ len }, path) =>
          mine.has(`${p.id}:${path}`) ? [] : trackUnder(topo, { route: [{ piece: p.id, path, dir: 1 }], front: len, length: len }),
        ),
      );
      expect(inTheWay(topo, train, [{ id: 0, track: rest }]), `${trains[i].type} is too near to another track`).toBeNull();
    });
  });
});

describe('the sample with the mountains', () => {
  const { layout } = sampleById('valley')!.build();

  it('has a tunnel through each of them, and no bank that dams the river between them', () => {
    const { bores, gates } = groundOf(layout).tunnels;
    expect([bores.length, gates.length]).toEqual([2, 4]);
    expect(damming(layout.terrain, layout.pieces)).toEqual([]);
  });
});

describe('the list of samples', () => {
  it('has names and descriptions, all different', () => {
    for (const field of ['id', 'name', 'about'] as const) {
      expect(new Set(SAMPLES.map((s) => s[field])).size).toBe(SAMPLES.length);
    }
    expect(sampleById('town')).toBe(SAMPLES[0]);
    expect(sampleById('nowhere')).toBeUndefined();
  });

  it('is made by looking far enough round whatever is put on a table', () => {
    const furthest = Math.max(...SCENERY.map(({ footprint: fp }) => (fp.shape === 'circle' ? fp.r : Math.hypot(fp.w, fp.d) / 2)));
    const clear = Math.max(...SCENERY.map(({ clearance = TRACK_CLEARANCE }) => clearance), ...PIECES.map(roomFor));
    expect(2 * furthest).toBeLessThan(APART);
    expect(furthest + clear).toBeLessThan(BESIDE);
  });

  it('shows every kind of train that needs its own sort of line, and every kind of track', () => {
    expect(new Set(SAMPLES.flatMap((s) => s.build().trains.map(({ type }) => trainType(type).family))).size).toBeGreaterThanOrEqual(4);
    const used = new Set(SAMPLES.flatMap((s) => s.build().layout.pieces.map((p) => p.def)));
    for (const id of ['X37-90', 'E70', 'C541-15', 'C317-45', 'C280-45']) expect(used).toContain(id);
  });

  it('has signals where trains share a line, and none where they are shown in the cab or where there is hardly room for one train', () => {
    const signalled = SAMPLES.filter((s) => s.build().layout.scenery.some(({ kind }) => kind.startsWith('signal'))).map(({ id }) => id);
    expect(signalled.sort()).toEqual(['alps', 'branch', 'eight', 'flyover', 'hub', 'old-town', 'red-rock', 'town', 'valley', 'yard']);
  });
});
