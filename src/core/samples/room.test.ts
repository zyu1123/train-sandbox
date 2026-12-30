import { describe, expect, it } from 'vitest';
import { turningOf } from '../../app/fleet';
import { TRAINS, type Unit, streamlined } from '../../data/trains';
import { type PlacedPiece, type SceneryItem, type Topology, buildTopology, nearestTrackPoint } from '../layout';
import { compose, pose } from '../math';
import { isStraight, pathPoseAt, tightest } from '../path';
import { getDef } from '../pieces';
import { TRACK_CLEARANCE, footprintDistance } from '../scenery';
import { type Seg, advance, carPoses, neighbour, placeTrain, trackFor } from '../train';
import { SAMPLES } from '.';
import { Track } from './kit';

/**
 * Every shape of vehicle there is, and the tightest curve that a train with it
 * goes round at its own pace. The noses of the fast trains taper, so only the part of a
 * driving car behind its front bogie is as wide as the car says.
 */
const SHAPES: (Unit & { reach: [back: number, front: number]; least: number })[] = [];
for (const type of TRAINS) {
  const least = turningOf({ type: type.id, livery: '', cars: type.cars.usual }).easy;
  const wagons = type.goods?.wagons.map(({ models, shape }) => ({ model: models[0], ...shape })) ?? [];
  for (const unit of [...type.units(type.cars.usual), ...wagons]) {
    const half = unit.length / 2;
    const tapers = streamlined(type) && unit.model === 'cab';
    const reach: [number, number] = [tapers && unit.turned ? unit.insets[1] - half : -half, tapers && !unit.turned ? half - unit.insets[0] : half];
    const known = SHAPES.find((s) => s.length === unit.length && s.width === unit.width && String([s.insets, s.reach]) === String([unit.insets, reach]));
    if (known) known.least = Math.min(known.least, least);
    else SHAPES.push({ ...unit, reach, least });
  }
}
type Shape = (typeof SHAPES)[number];

const pathOf = (topo: Topology, { piece, path }: Seg) => getDef(topo.pieces.get(piece)!.def).paths[path];

/** How far beyond the points along the sides of a vehicle the nearest one of `items` is, wherever the vehicle goes on `route`. */
function closest(topo: Topology, route: Seg[], car: Shape, items: SceneryItem[]): { room: number; item: string } {
  let best = { room: Infinity, item: '' };
  const total = route.reduce((sum, seg) => sum + pathOf(topo, seg).len, 0);
  for (let front = car.length; front <= total; front += 6) {
    const [{ body }] = carPoses(topo, { route, front, length: car.length }, [car], 0);
    const near = items.filter((s) => Math.hypot(s.pose.x - body.x, s.pose.y - body.y) < 180);
    for (let along = car.reach[0]; near.length && along <= car.reach[1]; along += 6) {
      for (const side of [-1, 1]) {
        const p = compose(body, pose(along, (side * car.width) / 2));
        for (const s of near) {
          const room = footprintDistance(s, p.x, p.y);
          if (room < best.room) best = { room, item: `${s.kind} at ${s.pose.x.toFixed(0)}, ${s.pose.y.toFixed(0)}` };
        }
      }
    }
  }
  return best;
}

/** Every way through every joint: stretches of track long enough to hold any vehicle, over all settings of the points. */
function stretches(topo: Topology): Seg[][] {
  const out: Seg[][] = [];
  const thrown = Array.from({ length: 3 }, (_, state) => Object.fromEntries([...topo.pieces.keys()].map((id) => [id, state])));
  for (const piece of topo.pieces.values()) {
    getDef(piece.def).paths.forEach((path, index) => {
      const grow = (route: Seg[], length: number): void => {
        const next = thrown.map((switches) => neighbour(topo, switches, route[route.length - 1], 'front')?.seg);
        const ways = next.filter((seg, i) => seg && next.findIndex((o) => o && o.piece === seg.piece && o.path === seg.path) === i) as Seg[];
        if (length > 380 || !ways.length) {
          if (length > 175) out.push(route);
          return;
        }
        for (const seg of ways) grow([...route, seg], length + pathOf(topo, seg).len);
      };
      grow([{ piece: piece.id, path: index, dir: 1 }], path.len);
    });
  }
  return out;
}

describe.each(SAMPLES.map((s) => [s.id, s] as const))('the platforms of the sample "%s"', (_, sample) => {
  const { layout } = sample.build();
  const topo = buildTopology(layout);
  // everything else stands further off than any train reaches, as the next test shows
  const platforms = layout.scenery.filter((s) => s.kind.startsWith('platform'));

  it('stand clear of the widest train on the straight', () => {
    for (const { pose: at } of platforms) {
      const track = nearestTrackPoint(layout.pieces, at.x, at.y, 40)!;
      const piece = topo.pieces.get(track.piece)!;
      const on = compose(piece.pose, pathPoseAt(getDef(piece.def).paths[track.path], track.s));
      expect(Math.hypot(on.x - at.x, on.y - at.y) - 11).toBeGreaterThan(Math.max(...SHAPES.map(({ width }) => width / 2)) + 1);
    }
  });

  it('let every vehicle past that comes out of a curve or goes into one, whichever way the points lie', () => {
    const routes = stretches(topo).filter(
      (route) =>
        !route.every((seg) => isStraight(pathOf(topo, seg))) &&
        route.some((seg) => {
          const { pose: at } = topo.pieces.get(seg.piece) as PlacedPiece;
          return platforms.some((p) => Math.hypot(p.pose.x - at.x, p.pose.y - at.y) < 420);
        }),
    );
    for (const route of routes) {
      const tight = Math.min(...route.map((seg) => tightest(pathOf(topo, seg))));
      for (const car of SHAPES) {
        if (car.least > tight + 0.5) continue;
        const { room, item } = closest(topo, route, car, platforms);
        expect(room, `${car.model} ${car.length} x ${car.width} and the ${item}`).toBeGreaterThan(0);
      }
    }
  }, 20000);
});

describe('room beside the track', () => {
  /** How far a vehicle ever reaches from the middle of the nearest track, on all of a line. */
  function widest(plan: string, shapes: Shape[]): { reach: number; car: string } {
    const track = new Track();
    track.line(pose(0, 0, 0), plan);
    const topo = buildTopology({ pieces: track.pieces });
    let most = { reach: 0, car: '' };
    for (const car of shapes) {
      const own = trackFor(topo, { least: car.least, easy: car.least });
      let { train } = placeTrain(own, {}, { piece: 's1', path: 0, s: 270 }, car.length)!;
      for (let blocked = false; !blocked; ) {
        ({ train, blocked } = advance(own, {}, train, 9));
        const [{ body }] = carPoses(topo, train, [car], 0);
        for (let along = car.reach[0]; along <= car.reach[1]; along += 9) {
          for (const side of [-1, 1]) {
            const p = compose(body, pose(along, (side * car.width) / 2));
            const at = nearestTrackPoint(track.pieces, p.x, p.y, 60)!;
            const piece = topo.pieces.get(at.piece)!;
            const on = compose(piece.pose, pathPoseAt(getDef(piece.def).paths[at.path], at.s));
            const reach = Math.hypot(on.x - p.x, on.y - p.y);
            if (reach > most.reach) most = { reach, car: `${car.model} ${car.length}` };
          }
        }
      }
    }
    return most;
  }

  it('is enough for every vehicle on the usual curves', () => {
    // a bend to the left and one to the right with nothing in between is the hardest thing for a long car
    const { reach, car } = widest('S280 L280*4 R280*4 S280 L541*3 R541*3 S280 L317*3 R280*3 S280', SHAPES);
    expect(reach, car).toBeGreaterThan(15);
    expect(reach, car).toBeLessThan(TRACK_CLEARANCE);
  });

  it.each([243, 177, 140, 103])('is enough on curves of %i for those that get round them', (radius) => {
    const [left, right] = [`L${radius}`, `R${radius}`].map((way) => `${way}-${radius === 243 ? 45 : 60}`);
    const { reach, car } = widest(`S280 ${left}*3 ${right}*3 S280 ${left} ${right} ${left} S280`, SHAPES.filter(({ least }) => least <= radius + 0.5));
    expect(reach, car).toBeGreaterThan(11);
    // what stands beside so tight a curve stands further off: see `roomFor`
    expect(reach, car).toBeLessThan(20.5);
  });
});
