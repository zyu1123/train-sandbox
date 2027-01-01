import { describe, expect, it } from 'vitest';
import { BOARD as board } from '../board';
import type { PlacedPiece, SceneryItem } from '../layout';
import { type Pose, normAngle, pose } from '../math';
import {
  LANE,
  PLATFORM_TOP,
  SCENERY,
  UPRIGHT,
  floorAt,
  getSceneryDef,
  lanePose,
  linkedPose,
  loosePose,
  onTable,
  placeFor,
  sceneryConflict,
  settled,
  throughPose,
  trackHitsScenery,
  tracksidePose,
} from '.';

const item = (kind: string, at: Pose, id = kind): SceneryItem => ({ id, kind, pose: at, variant: 0.5 });
const piece = (def: string, at: Pose, id = def): PlacedPiece => ({ id, def, pose: at });

/** Two lines side by side along the x axis, from 0 to 560, the second one 37 mm to the left. */
const pair = [0, 37].flatMap((y) => [0, 280].map((x) => piece('S280', pose(x, y), `${x}:${y}`)));
const line = pair.slice(0, 2);

const why = (kind: string, at: Pose, pieces: PlacedPiece[] = [], scenery: SceneryItem[] = []) => sceneryConflict(item(kind, at), pieces, scenery, board);
const through = (kind: string, pieces: PlacedPiece[], x: number, y: number, turned = false) => throughPose(pieces, x, y, getSceneryDef(kind), 34, turned);

describe('what the track runs through', () => {
  it('stands over it, with its feet clear of the trains', () => {
    const shed = through('engine-shed', line, 200, 12)!;
    expect(shed.x).toBeCloseTo(200, 6);
    expect(shed.y).toBeCloseTo(0, 6);
    expect(Math.abs(Math.sin(shed.h))).toBeCloseTo(1, 6);
    expect(why('engine-shed', shed, line)).toBeNull();
    // but not across it, nor may anything else stand there
    expect(why('engine-shed', { ...shed, h: 0 }, line)).toBe('track');
    expect(why('house', shed, line)).toBe('track');
  });

  it('is over the two tracks that it is for', () => {
    const bridge = through('footbridge', pair, 200, 20)!;
    expect(bridge.y).toBeCloseTo(18.5, 6);
    expect(why('footbridge', bridge, pair)).toBeNull();
    // the leg of a crane for one track stands beside the other, which is too near
    expect(getSceneryDef('gantry').through!.at).toEqual([-40]);
    expect(why('gantry', through('gantry', line, 200, 0)!, line)).toBeNull();
  });

  it('can be turned about, and stands over curves as well, but not over points, bridges or tracks up in the air', () => {
    const [one, other] = [false, true].map((turned) => through('engine-shed', line, 200, 0, turned)!);
    expect(Math.abs(normAngle(one.h - other.h))).toBeCloseTo(Math.PI, 6);
    expect(through('crossing', [piece('C280-45', pose())], 100, 15)).not.toBeNull();
    expect(through('crossing', [piece('PL541-15', pose())], 70, 0)).toBeNull();
    expect(through('crossing', [piece('S280', pose(0, 0, 0, 55))], 100, 0)).toBeNull();
    expect(through('engine-shed', line, 200, 60)).toBeNull();
  });
});

describe('whatever belongs to the track', () => {
  it('finds a place at a plain line, and leaves the trains their room', () => {
    for (const def of SCENERY.filter(({ through, trackside }) => through || trackside)) {
      const tracks = def.through && def.through.at.length > 1 ? pair : line;
      const at = placeFor(def, { pieces: tracks, scenery: [] }, 280, 10, UPRIGHT);
      expect(at && why(def.id, at, tracks), def.id).toBeNull();
      expect(at, def.id).not.toBeNull();
    }
  });
});

describe('a level crossing', () => {
  it('has the rails in its road, along a line or round a curve, and no other way', () => {
    const at = through('crossing', line, 200, 5)!;
    expect(why('crossing', at, line)).toBeNull();
    expect(why('crossing', { ...at, h: at.h + 0.2 }, line)).toBe('track');
    expect(why('crossing', { ...at, y: 4 }, line)).toBe('track');
    // any other road is in the way of the trains
    expect(why('road', at, line)).toBe('track');
    for (const [def, x, y] of [['C243-45', 95, 20], ['C280-45', 110, 20], ['C541-15', 70, 5]] as const) {
      const curve = [piece(def, pose())];
      expect(why('crossing', through('crossing', curve, x, y)!, curve), def).toBeNull();
    }
  });

  it('for two tracks lies over both, and one for a single track over neither of them', () => {
    expect(why('crossing-2', through('crossing-2', pair, 200, 20)!, pair)).toBeNull();
    expect(why('crossing', through('crossing', pair, 200, 0)!, pair)).toBe('track');
  });

  it('lets no other track be laid across it', () => {
    const crossing = item('crossing', through('crossing', line, 200, 0)!);
    expect(trackHitsScenery(line[0], [crossing])).toBe(false);
    expect(trackHitsScenery(piece('S280', pose(60, 40)), [crossing])).toBe(true);
    expect(trackHitsScenery(piece('S280', pose(200, -140, Math.PI / 2)), [crossing])).toBe(true);
  });

  it('goes on into the roads that lead to it', () => {
    const crossing = item('crossing', through('crossing', line, 200, 0)!);
    const next = linkedPose([crossing], 200, 120, getSceneryDef('road'), 30)!;
    expect(next.x).toBeCloseTo(200, 6);
    expect(next.y).toBeCloseTo(140, 6);
    expect(why('road', next, line, [crossing])).toBeNull();
  });
});

describe('on the road', () => {
  const road = item('road', pose(0, 0));

  it('cars keep to the left, and look the way that they go', () => {
    const up = lanePose([road], 20, 9, getSceneryDef('car'))!;
    expect([up.x, up.y, up.z]).toEqual([20, expect.closeTo(LANE, 6), 0.6]);
    const down = lanePose([road], 20, -9, getSceneryDef('car'))!;
    expect(down.y).toBeCloseTo(-LANE, 6);
    // +y is where the front is: the left lane of the road along +x is on its +y side
    const ahead = ({ h }: Pose) => Math.round(Math.cos(h + Math.PI / 2));
    expect([ahead(up), ahead(down)]).toEqual([1, -1]);
    expect(ahead(lanePose([road], 20, 9, getSceneryDef('car'), true)!)).toBe(-1);
    for (const at of [up, down]) expect(why('car', at, [], [road])).toBeNull();
    expect(lanePose([road], 20, 40, getSceneryDef('car'))).toBeNull();
    expect(lanePose([road], 20, 0, getSceneryDef('house'))).toBeNull();
  });

  it('cars keep to the right in China', () => {
    const [japanese, chinese] = ['car', 'car-cn'].map((kind) => lanePose([road], 20, 9, getSceneryDef(kind))!);
    // the same side of the road, and the other way along it
    expect([chinese.x, chinese.y]).toEqual([japanese.x, japanese.y]);
    expect(Math.abs(normAngle(chinese.h - japanese.h))).toBeCloseTo(Math.PI, 6);
  });

  it('they go round a corner too', () => {
    const bend = item('road-bend', pose(0, 0));
    const at = lanePose([bend], 4, 4, getSceneryDef('car'))!;
    expect(Math.abs(Math.sin(2 * at.h))).toBeGreaterThan(0.6);
    expect(why('car', at, [], [bend])).toBeNull();
  });

  it('two cars cannot stand in the same place, but they can meet', () => {
    const [mine, theirs] = [9, -9].map((y) => lanePose([road], 20, y, getSceneryDef('car'))!);
    expect(why('car', mine, [], [road, item('car', { ...mine, x: 40 }, 'other')])).toBe('scenery');
    expect(why('car', mine, [], [road, item('car', theirs, 'other')])).toBeNull();
    // and nobody builds a house on the road
    expect(why('house', pose(0, 0), [], [road])).toBe('scenery');
  });

  it('another turn joins a corner by its other end', () => {
    const [once, twice, again] = [0, 1, 2].map((turn) => linkedPose([road], 95, 0, getSceneryDef('road-bend'), 60, turn)!);
    expect(Math.abs(normAngle(once.h - twice.h))).toBeCloseTo(Math.PI / 2, 6);
    expect(again.h).toBeCloseTo(once.h, 6);
    for (const at of [once, twice]) expect(why('road-bend', at, [], [road])).toBeNull();
  });
});

describe('on something else', () => {
  const platform = item('platform', tracksidePose(line, 140, -25, getSceneryDef('platform'), 40)!);

  it('people stand on a platform behind the line, or beside it on the ground', () => {
    const person = getSceneryDef('person');
    const { x, y } = platform.pose;
    const on = loosePose(person, { scenery: [platform] }, x, y, 0);
    expect(on.z).toBe(PLATFORM_TOP);
    expect(why('person', on, line, [platform])).toBeNull();
    // on the very edge the trains go by too near, and further back they fall off
    expect(why('person', { ...on, y: y + 10.5 }, line, [platform])).toBe('track');
    expect(why('person', { ...on, y: y - 10.5 }, line, [platform])).toBe('edge');
    expect(loosePose(person, { scenery: [platform] }, x, y - 20, 0).z).toBe(0);
    // seen from in front and above, that spot on the platform hides one further back on the table
    const lean = { x: 0, y: -1.2 };
    expect(loosePose(person, { scenery: [platform] }, x, y + 1.2 * PLATFORM_TOP, 0, lean)).toEqual({ ...on, y: expect.closeTo(y, 6) });
    // a house has no business up there
    expect(floorAt(getSceneryDef('house'), x, y, [platform])).toBe(0);
    expect(why('house', { ...on, z: 0 }, [], [platform])).toBe('scenery');
  });

  it('comes down with it', () => {
    const person = item('person', loosePose(getSceneryDef('person'), { scenery: [platform] }, platform.pose.x, platform.pose.y, 0));
    expect(settled([platform, person])[1]).toBe(person);
    expect(settled([person])[0].pose).toEqual({ ...person.pose, z: 0 });
    // there may be a road under it
    const road = item('road', pose(platform.pose.x, platform.pose.y));
    expect(settled([road, person])[1].pose.z).toBe(0.6);
  });

  it('boats float on the water, and a road goes through a gate and over a river', () => {
    const river = item('river', pose(0, 0));
    expect(why('rowing-boat', loosePose(getSceneryDef('rowing-boat'), { scenery: [river] }, 0, 0, 0), [], [river])).toBeNull();
    expect(why('house', pose(0, 0), [], [river])).toBe('scenery');
    expect(why('road-bridge', pose(0, 0, Math.PI / 2), [], [river])).toBeNull();
    expect(why('road', pose(0, 0, Math.PI / 2), [], [river])).toBe('scenery');
    const road = item('road', pose(0, 0));
    expect(why('torii', pose(0, 0, Math.PI / 2), [], [road])).toBeNull();
    expect(why('torii', pose(0, 0, 0), [], [road])).toBe('scenery');
  });
});

describe('where something goes that is held somewhere', () => {
  it('is where it belongs, whatever that is', () => {
    const table = { pieces: line, scenery: [item('road', pose(200, 300))] };
    const go = (kind: string, x: number, y: number) => placeFor(getSceneryDef(kind), table, x, y, { x: 0, y: 0 });
    expect(go('platform', 140, -30)!.y).toBeCloseTo(-22.8, 6);
    expect(go('crossing', 140, 10)!.y).toBeCloseTo(0, 6);
    expect(go('road', 340, 300)!.x).toBeCloseTo(340, 6);
    expect(go('car', 200, 305)!.y).toBeCloseTo(300 + LANE, 6);
    expect(go('house', 140, 30)).toBeNull();
    // and what is given in its own frame can be found on the table
    expect(onTable({ pose: pose(100, 50, Math.PI / 2) }, 10, 0)).toMatchObject({ x: expect.closeTo(100, 6), y: expect.closeTo(60, 6) });
  });
});
