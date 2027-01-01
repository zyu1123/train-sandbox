import { describe, expect, it } from 'vitest';
import { BOARD as board } from './board';
import { HEADROOM, trackConflict } from './conflict';
import { STEEPEST, gradeOf } from './gradient';
import { type PlacedPiece, buildTopology, nearestFreePort, portPose, snapPose } from './layout';
import { type Pose, pose } from './math';
import { GRADE, LEVEL, PIECES, canSlope, getDef, isPieceId, levelForm, sloped } from './pieces';
import { piersOf, piersUnder } from './piers';
import { Track } from './samples/kit';
import { getSceneryDef, sceneryConflict, tracksidePose } from './scenery';
import { holdOf } from './traffic';
import { carPoses, placeTrain } from './train';
import { wayAhead } from './way';

const put = (id: string, def: string, at: Pose, via = 0): PlacedPiece => ({ id, def, pose: snapPose(getDef(def), via, at) });

describe('a piece on a slope', () => {
  it('is the same piece with one end higher than the other', () => {
    const up = getDef('S280^10');
    expect(up.ports[0].pose.z).toBe(0);
    expect(up.ports[1].pose.z).toBeCloseTo(10, 9);
    expect(up.paths[0].len).toBe(280);
    expect(levelForm(up)).toBe(getDef('S280'));
    expect(getDef('C317-45^-8.892').ports[1].pose.z).toBeCloseTo(-8.892, 9);
  });

  it('can only be plain track, and climbs no higher than a viaduct', () => {
    for (const def of PIECES.filter(canSlope)) expect([def.frame, def.states, def.kind === 'stop']).toEqual([undefined, undefined, false]);
    expect(['S18.5', 'C103-60', 'S280-PC', 'S140-SL', 'DS280', 'DC465-45-SL'].every((id) => canSlope(getDef(id)))).toBe(true);
    expect(['E70', 'X37-90', 'PY280-15', 'HS140', 'TN140', 'AR70', 'S140-WT', 'S70-WT-G'].some((id) => canSlope(getDef(id)))).toBe(false);
    for (const id of ['S280^10', 'C280-45^-7.854', 'S140^55']) expect(isPieceId(id)).toBe(true);
    for (const id of ['PL541-15^5', 'HS280^10', 'TB280^10', 'S280^0', 'S280^56', 'S280^', 'S280^1e1', 'S280^10^2', 'Q1^3']) expect(isPieceId(id)).toBe(false);
  });

  it('gains 5 mm in 140, less where the top or the table is nearer, and nothing where it is there already', () => {
    const [s280, s140] = [getDef('S280'), getDef('S140')];
    expect(GRADE * 140).toBeCloseTo(5, 9);
    expect(sloped(s280, 0, 1, 0).id).toBe('S280^10');
    expect(sloped(s140, 0, 1, 20).id).toBe('S140^5');
    // laid by its far end, the same climb is a fall from its first end to its second
    expect(sloped(s280, 1, 1, 0).id).toBe('S280^-10');
    expect(sloped(s280, 0, -1, 30).id).toBe('S280^-10');
    expect(sloped(s280, 0, 1, 50).id).toBe('S280^5');
    expect(sloped(s280, 0, -1, 4).id).toBe('S280^-4');
    expect(sloped(s280, 0, 1, LEVEL)).toBe(s280);
    expect(sloped(s280, 0, -1, 0)).toBe(s280);
    expect(sloped(getDef('S280^10'), 0, 0, 20)).toBe(s280);
    expect(sloped(getDef('HS280'), 0, 1, 0)).toBe(getDef('HS280'));
  });

  it('a slope of eleven straights of 140 ends level with a viaduct, and joins it', () => {
    const track = new Track();
    const run = track.line(pose(-800, 0), 'S140+*12 HS140');
    expect(run.laid.map(({ piece }) => piece.def)).toEqual([...Array<string>(11).fill('S140^5'), 'S140', 'HS140']);
    expect(run.end.z).toBeCloseTo(LEVEL, 9);
    expect(buildTopology({ pieces: track.pieces }).freePorts).toHaveLength(2);
    // and down again from there
    const down = new Track().line(pose(0, 0, 0, LEVEL), 'R317-*8');
    expect(down.end.z).toBeCloseTo(0, 6);
    expect(down.laid.at(-1)?.piece.def).toBe('C317-45');
  });

  it('takes much less room if it is steeper', () => {
    const track = new Track();
    const run = track.line(pose(-800, 0), 'S140+*4 HS140 S140-*4 S140', STEEPEST);
    expect(run.laid.map(({ piece }) => piece.def)).toEqual(['S140^14', 'S140^14', 'S140^14', 'S140^13', 'HS140', 'S140^-14', 'S140^-14', 'S140^-14', 'S140^-13', 'S140']);
    expect(buildTopology({ pieces: track.pieces }).freePorts).toHaveLength(2);
    expect(run.end.z).toBe(0);
    // what lies on the table can pass below after three and a half of them
    expect(HEADROOM / gradeOf(STEEPEST)).toBeLessThan(3.5 * 140);
  });

  it('does not join an end that is at another height', () => {
    const low = put('a', 'S280', pose(0, 0));
    const high = put('b', 'S280', pose(280, 0, 0, 3));
    expect(buildTopology({ pieces: [low, high] }).freePorts).toHaveLength(4);
    expect(buildTopology({ pieces: [low, put('b', 'S280', pose(280, 0))] }).freePorts).toHaveLength(2);
  });
});

describe('what stands on piers', () => {
  it('lies 55 mm up when it is joined to nothing, and as high as what it is joined to otherwise', () => {
    for (const def of PIECES) expect(def.level, def.id).toBe(def.frame && def.frame !== 'tunnel' ? LEVEL : undefined);
    const joined = put('v', 'HS280', pose(0, 0, 0, 25));
    expect(portPose(joined, 1).z).toBe(25);
  });

  it('has a pier under each end, one for two ends that meet, and none on the table', () => {
    const track = new Track();
    track.line(pose(0, 0), 'S280 S140+*3 S18.5+ S18.5+ S280');
    expect(piersOf(track.pieces[0])).toHaveLength(0);
    expect(piersOf(track.pieces[1]).map((p) => p.z)).toEqual([5]);
    expect(piersOf(track.pieces[2]).map((p) => +p.z.toFixed(2))).toEqual([5, 10]);
    // 5, 10 and 15 mm up, then nothing under the two joints of the short pieces, and the far end
    expect(piersUnder(track.pieces).map((p) => +p.z.toFixed(1))).toEqual([5, 10, 15, 16.3]);
  });

  it('is found by where it is seen from, not by the ground under it', () => {
    const bridge = put('b', 'TB280', pose(0, 0, 0, LEVEL));
    const { freePorts } = buildTopology({ pieces: [bridge] });
    // looking down at an angle, the line of sight meets the table well beyond the end it passes through
    const lean = { x: 0.2, y: -1.1 };
    const [gx, gy] = [280 - lean.x * LEVEL, 0 - lean.y * LEVEL];
    expect(nearestFreePort(freePorts, 280, 0, 42)?.ref.port).toBe(1);
    expect(nearestFreePort(freePorts, gx, gy, 42)).toBeNull();
    expect(nearestFreePort(freePorts, gx, gy, 42, lean)?.ref.port).toBe(1);
  });
});

describe('one line over another', () => {
  const ground = put('g', 'S280', pose(-140, 0));
  const over = (id: string, def: string, x: number, z: number): PlacedPiece => put(id, def, pose(x, -140, Math.PI / 2, z));

  it('needs room for a train between them', () => {
    expect(trackConflict(over('o', 'S280', 0, 0), [ground])).toBe('overlap');
    expect(trackConflict(over('o', 'S280', 0, 30), [ground])).toBe('headroom');
    expect(trackConflict(over('o', 'S280', 0, HEADROOM), [ground])).toBeNull();
    expect(trackConflict(over('o', 'TB280', 0, LEVEL), [ground])).toBeNull();
    // and the same seen from below
    expect(trackConflict(ground, [over('o', 'S280', 0, 30)])).toBe('headroom');
    expect(trackConflict(ground, [over('o', 'TB280', 0, LEVEL)])).toBeNull();
  });

  it('cannot have a pier standing on the lower one', () => {
    // two viaducts end on end, with their joint right over the line below
    const [first, second] = [put('a', 'HS140', pose(0, -140, Math.PI / 2, LEVEL)), put('b', 'HS140', pose(0, 0, Math.PI / 2, LEVEL))];
    expect(trackConflict(second, [ground, first])).toBe('pier');
    expect(trackConflict(ground, [first, second])).toBe('pier');
    // moved along, so that the joint is 70 mm from the line, it is clear of it
    const aside = [put('a', 'HS140', pose(0, -210, Math.PI / 2, LEVEL)), put('b', 'HS140', pose(0, -70, Math.PI / 2, LEVEL))];
    expect(trackConflict(ground, aside)).toBeNull();
  });

  it('lets trains go by each other, one above and one below', () => {
    const track = new Track();
    const low = track.line(pose(-280, 0), 'S280*2');
    const high = track.line(pose(0, -280, Math.PI / 2, LEVEL), 'HS140 TB280 HS140');
    const topo = buildTopology({ pieces: track.pieces });
    const below = placeTrain(topo, {}, { piece: low.laid[0].piece.id, path: 0, s: 200 }, 100)!.train;
    const above = placeTrain(topo, {}, { piece: high.laid[0].piece.id, path: 0, s: 80 }, 60)!.train;
    // the one below holds the track right under the bridge, and the one above goes over it all the same
    const held = [holdOf(topo, {}, 1, below, 200)];
    const way = wayAhead(topo, {}, above, 1, 400, held);
    expect(way.by).toBeNull();
    expect(way.shared).toEqual([]);
    expect(way.room).toBeCloseTo(400, 6);
    // on the level the same two lines would be a crossing
    const flat = new Track();
    const a = flat.line(pose(-280, 0), 'S280*2');
    const b = flat.line(pose(0, -280, Math.PI / 2), 'S140 S280 S140');
    const level = buildTopology({ pieces: flat.pieces });
    const first = placeTrain(level, {}, { piece: a.laid[0].piece.id, path: 0, s: 200 }, 100)!.train;
    const second = placeTrain(level, {}, { piece: b.laid[0].piece.id, path: 0, s: 80 }, 60)!.train;
    expect(wayAhead(level, {}, second, 1, 400, [holdOf(level, {}, 1, first, 200)]).by).toBe(1);
  });

  it('carries a train uphill with its nose up', () => {
    const track = new Track();
    const run = track.line(pose(0, 0), 'S280+*3');
    const topo = buildTopology({ pieces: track.pieces });
    const train = placeTrain(topo, {}, { piece: run.laid[1].piece.id, path: 0, s: 200 }, 130)!.train;
    const [car] = carPoses(topo, train, [{ length: 130, insets: [20, 20] }], 0);
    expect(car.climb).toBeCloseTo(Math.atan(GRADE), 6);
    // its middle is 65 mm behind its front, which is 480 mm up the slope
    expect(car.body.z).toBeCloseTo((480 - 65) * GRADE, 6);
    expect(car.bogies[0].z).toBeGreaterThan(car.bogies[1].z);
  });

  it('keeps every bogie along the track under it', () => {
    const track = new Track();
    const run = track.line(pose(0, 0), 'S280 S280+');
    const topo = buildTopology({ pieces: track.pieces });
    const uphill = placeTrain(topo, {}, { piece: run.laid[1].piece.id, path: 0, s: 60 }, 130)!.train;
    const [at] = carPoses(topo, uphill, [{ length: 130, insets: [20, 20] }], 0);
    // the one in front is on the slope already, and the one behind it still on the level
    expect(at.slopes[0]).toBeCloseTo(Math.atan(GRADE), 6);
    expect(at.slopes[1]).toBe(0);
    expect(at.climb).toBeGreaterThan(0);
    expect(at.climb).toBeLessThan(at.slopes[0]);
    const downhill = placeTrain(topo, {}, { piece: run.laid[1].piece.id, path: 0, s: 100, dir: -1 }, 130)!.train;
    const [other] = carPoses(topo, downhill, [{ length: 130, insets: [20, 20] }], 0);
    expect(other.slopes[0]).toBeCloseTo(-Math.atan(GRADE), 6);
  });
});

describe('a tunnel', () => {
  const tunnel = put('t', 'TN280', pose(0, 0));

  it('has a hill that no other line may lie under, except the one that runs into it', () => {
    expect(trackConflict(put('s', 'S280', pose(0, 37)), [tunnel])).toBe('hill');
    expect(trackConflict(put('s', 'S280', pose(0, -37)), [tunnel])).toBe('hill');
    expect(trackConflict(put('s', 'S280', pose(0, 60)), [tunnel])).toBeNull();
    expect(trackConflict(put('s', 'S280', pose(280, 0)), [tunnel])).toBeNull();
    expect(trackConflict(put('c', 'C280-45', pose(280, 0)), [tunnel])).toBeNull();
    // the hill is higher than any line can pass over
    expect(trackConflict(put('o', 'HS280', pose(140, -140, Math.PI / 2, LEVEL)), [tunnel])).toBe('hill');
    expect(trackConflict(tunnel, [put('s', 'S280', pose(0, 37))])).toBe('hill');
  });

  it('for two lines takes both of them through one hill', () => {
    const double = put('d', 'TN280-2', pose(0, 0));
    const def = getDef('TN280-2');
    expect(def.ports.map(({ pose: p }) => [p.x, p.y])).toEqual([[0, 0], [280, 0], [0, -37], [280, -37]]);
    const lines = [put('a', 'S280', pose(280, 0)), put('b', 'S280', pose(280, -37)), put('c', 'S280', portPose(double, 0)), put('e', 'S280', portPose(double, 2))];
    expect(buildTopology({ pieces: [double, ...lines] }).freePorts).toHaveLength(4);
    for (const line of lines) expect(trackConflict(line, [double])).toBeNull();
    expect(trackConflict(put('s', 'S280', pose(0, -74)), [double])).toBe('hill');
  });

  it('keeps scenery off its hill, and has no platform beside it', () => {
    const house = (y: number) => ({ id: 'h', kind: 'house', pose: pose(140, y), variant: 0 });
    expect(sceneryConflict(house(50), [tunnel], [], board)).toBe('track');
    expect(sceneryConflict(house(62), [tunnel], [], board)).toBeNull();
    expect(tracksidePose([tunnel], 140, 25, getSceneryDef('platform'), 48)).toBeNull();
    expect(tracksidePose([put('s', 'S280', pose(0, 0))], 140, 25, getSceneryDef('platform'), 48)).not.toBeNull();
  });
});

describe('a tunnel on a curve', () => {
  const bend = put('t', 'TC317-45', pose(0, 0));

  it('has a hill that bends with it, and joins the line at both ends', () => {
    // the curve goes round (0, 317): so far from there, half way along it
    const line = (radius: number) => {
      const at = pose(radius * Math.sin(Math.PI / 8), 317 - radius * Math.cos(Math.PI / 8), Math.PI / 8);
      return put('s', 'S18.5', at);
    };
    expect(trackConflict(line(317 - 37), [bend])).toBe('hill');
    expect(trackConflict(line(317 + 37), [bend])).toBe('hill');
    expect(trackConflict(line(317 + 50), [bend])).toBeNull();
    expect(trackConflict(put('n', 'C317-45', portPose(bend, 1)), [bend])).toBeNull();
    expect(trackConflict(put('b', 'S280', portPose(bend, 0)), [bend])).toBeNull();
  });

  it('for two lines joins the double curves on the table', () => {
    const track = new Track();
    const { end } = track.line(pose(0, 0), 'DL317*2 TL317-45-2*2 DL317*4');
    expect([end.x, end.y].map((v) => Math.abs(+v.toFixed(6)))).toEqual([0, 0]);
    expect(buildTopology({ pieces: track.pieces }).freePorts).toEqual([]);
    for (const piece of track.pieces) expect(trackConflict(piece, track.pieces), piece.def).toBeNull();
  });
});

describe('under a truss that hangs down', () => {
  it('there is no room for a line, nor for a road', () => {
    const truss = put('t', 'DT280', pose(-140, 0, 0, LEVEL));
    expect(trackConflict(put('g', 'S280', pose(0, -140, Math.PI / 2)), [truss])).toBe('headroom');
    expect(trackConflict(truss, [put('g', 'S280', pose(0, -140, Math.PI / 2))])).toBe('headroom');
    const road = { id: 'r', kind: 'road', pose: pose(0, 0, Math.PI / 2), variant: 0 };
    expect(sceneryConflict(road, [truss], [], board)).toBe('low');
    expect(sceneryConflict(road, [put('t', 'TB280', pose(-140, 0, 0, LEVEL))], [], board)).toBeNull();
    // the road goes between the legs of an arch too, but not through them
    expect(sceneryConflict(road, [put('a', 'AR140', pose(-70, 0, 0, LEVEL))], [], board)).toBeNull();
    expect(sceneryConflict(road, [put('a', 'AR140', pose(-30, 0, 0, LEVEL))], [], board)).toBe('pillar');
  });
});

describe('under a viaduct', () => {
  const viaduct = [put('a', 'HS280', pose(-280, 0, 0, LEVEL)), put('b', 'HS280', pose(0, 0, 0, LEVEL))];
  const item = (kind: string, x: number, h = Math.PI / 2) => ({ id: 'i', kind, pose: pose(x, 0, h), variant: 0 });

  it('a road or a field may lie, and nothing that stands up as high', () => {
    // the piers stand at -280, 0 and 280, and make room if they have to
    for (const x of [140, 0]) for (const kind of ['road', 'field']) expect(sceneryConflict(item(kind, x), viaduct, [], board)).toBeNull();
    expect(sceneryConflict(item('house', 140), viaduct, [], board)).toBe('low');
    expect(sceneryConflict(item('tree', 140), viaduct, [], board)).toBe('low');
  });

  it('and not where the line is still on its way up', () => {
    const slope = new Track();
    slope.line(pose(-280, 0), 'S280+*2');
    expect(sceneryConflict(item('road', 140), slope.pieces, [], board)).toBe('low');
    expect(tracksidePose(viaduct, 140, 25, getSceneryDef('platform'), 48)).toBeNull();
  });
});
