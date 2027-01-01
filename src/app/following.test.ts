import { beforeEach, describe, expect, it } from 'vitest';
import { type PlacedPiece, type SceneryItem, buildTopology, midOf, portPose } from '../core/layout';
import { pose } from '../core/math';
import { type Run, Stage, Track, placeOn } from '../core/samples/kit';
import { parseSave, serializeSave } from '../core/save';
import { getSceneryDef } from '../core/scenery';
import { groundOf } from '../core/terrain/ground';
import { useStore } from './store';
import { saveOf, tableFrom } from './store/saved';
import { front, lay as layOut } from './testing';

/** Track that goes up and down with the ground, as somebody meets it who builds a table. */

const s = () => useStore.getState();
const said = () => s().toast?.text ?? '';
const pieces = () => s().layout.pieces;
const thing = (kind: string): SceneryItem => s().layout.scenery.find((one) => one.kind === kind)!;
/** How high the joints of the first so many pieces are. */
const heights = (many = pieces().length): number[] => [...pieces().slice(0, many).map((piece) => portPose(piece, 0).z), portPose(pieces()[many - 1], 1).z];
const standing = (item: SceneryItem): number => groundOf(s().layout).standing(item);

/** Track from west to east across the table, and whatever else there is to go with it. */
function lay(plan: string, dress: (stage: Stage, run: Run) => void = () => undefined): void {
  const track = new Track();
  const run = track.line(pose(-1120, 0), plan);
  const stage = new Stage(track.pieces, 1);
  dress(stage, run);
  const { layout } = stage;
  useStore.setState({ layout, topo: buildTopology(layout), switches: {}, held: [] });
}

/** Press with a brush, go to and fro between two places, and let go. */
function brush(kind: 'raise' | 'level' | 'dig' | 'river', west: number, east: number, seconds: number, y = 0): void {
  if (s().tool.type !== 'terrain' || (s().tool as { brush: string }).brush !== kind) s().pickBrush(kind);
  s().setBrushSize(2);
  const steps = Math.round(seconds * 30);
  const spot = (i: number) => {
    const t = (2 * i) / steps;
    return { x: west + (east - west) * (t < 1 ? t : 2 - t), y };
  };
  for (let i = 0; i < steps; i++) s().stroke(spot(i), spot(i + 1), 1 / 30);
  s().endStroke();
}
/** A hill in the middle of the table with a level top, and how high that is. */
function plateau(y = 0): number {
  brush('raise', -160, 160, 2, y);
  brush('level', 0, 0, 0.2, y);
  for (let i = 0; i < 3; i++) brush('level', -160, 160, 4, y);
  s().cancel();
  return groundOf(s().layout).at(0, y + 60);
}

beforeEach(() => {
  s().loadSample('start');
  s().clearTable();
  s().setMode('build');
  s().setFollows(true);
  s().setGradient(60);
  s().dismissToast(s().toast?.id ?? 0);
  useStore.setState({ past: [], future: [] });
});

describe('the ground is made higher', () => {
  it('and the track stays where it is unless somebody wants it otherwise', () => {
    lay('S140*16');
    s().setFollows(false);
    const before = pieces();
    plateau();
    expect(pieces()).toBe(before);
    s().undo();
    s().setFollows(true);
    plateau();
    expect(Math.max(...heights())).toBeGreaterThan(10);
  });

  it('and the track lies level on top of it once that is level, with a slope on either side', () => {
    lay('S140*16');
    const high = plateau();
    const all = heights();
    expect(all[8]).toBeGreaterThan(20);
    expect(all.slice(7, 10)).toEqual([all[8], all[8], all[8]]);
    // the ground beside it is as high, but for the little that it is higher than the foot of the track
    expect(Math.abs(high - all[8])).toBeLessThan(0.6);
    expect([all[0], all[16]]).toEqual([0, 0]);
    expect(s().topo.freePorts).toHaveLength(2);
    // whoever goes on there makes it no higher
    for (let i = 0; i < 4; i++) brush('level', 0, 0, 0.5);
    expect(heights()[8]).toBe(all[8]);
  });

  it('in as many steps as there were strokes, which can be taken back', () => {
    lay('S140*16');
    const before = s().layout;
    brush('raise', -160, 160, 2);
    const raised = s().layout;
    brush('level', -160, 160, 2);
    expect(s().past).toHaveLength(2);
    s().undo();
    expect(s().layout).toBe(raised);
    s().undo();
    expect(s().layout).toBe(before);
    s().redo();
    expect(s().layout).toBe(raised);
    expect(s().shaping).toBe(false);
  });

  it('while a train stands there, which goes up with it', () => {
    const track = new Track();
    const run = track.line(pose(-1120, 0), 'S280*8');
    layOut(new Stage(track.pieces, 1), [{ type: 'e235', livery: 'yamanote', cars: 4, at: placeOn(run, 4, 140) }]);
    s().setMode('build');
    const [{ id }] = s().trains;
    const was = front(id);
    plateau();
    expect(s().trains).toHaveLength(1);
    const now = front(id);
    expect([now.x, now.y]).toEqual([expect.closeTo(was.x, 3), expect.closeTo(was.y, 3)]);
    expect(now.z).toBeGreaterThan(was.z + 10);
  });

  it('but a river flows round the track, or under a bridge', () => {
    lay('S140*16');
    const before = pieces();
    brush('river', 0, 0, 1, 0);
    expect(pieces()).toBe(before);
  });
});

describe('the slopes that have come about', () => {
  it('can be made steeper or less so, which is one step however often', () => {
    lay('S140*16');
    plateau();
    const [usual, steps] = [heights(), s().past.length];
    s().regrade(80);
    const steep = heights();
    expect(steep[8]).toBe(usual[8]);
    expect(steep.filter((z) => z === 0).length).toBeGreaterThan(usual.filter((z) => z === 0).length);
    s().regrade(60);
    s().regrade(20);
    expect(s().past).toHaveLength(steps + 1);
    expect(s().gradient).toBe(20);
    s().undo();
    expect(heights()).toEqual(usual);
    // what was laid by hand stays as it is
    s().clearTable();
    lay('S280 S280^10 S280^10 S280');
    const before = s().layout;
    s().regrade(50);
    expect(s().layout).toBe(before);
  });

  it('are gone when all of the ground is flattened, and the track is as it was', () => {
    lay('S140*16', (stage) => stage.put('platform', pose(0, 22.8, Math.PI)));
    const before = s().layout;
    plateau();
    s().levelAll();
    expect(s().layout).toEqual(before);
    s().undo();
    expect(heights()[8]).toBeGreaterThan(20);
  });
});

describe('what stands by the track', () => {
  it('goes along with it, and can be read again from a file', () => {
    lay('S140*16', (stage) => {
      stage.put('platform', pose(0, 22.8, Math.PI));
      stage.put('pole', pose(70, -18.1));
      stage.put('signal', pose(-60, -18.1));
      stage.put('house', pose(0, 110));
    });
    expect(s().layout.scenery).toHaveLength(4);
    plateau();
    const high = heights()[8];
    expect(['platform', 'pole', 'signal'].map((kind) => thing(kind).pose.z)).toEqual([high, high, high]);
    expect(thing('house').pose.z).toBe(0);
    expect(standing(thing('house'))).toBeGreaterThan(20);
    expect(s().topo.signals).toHaveLength(1);
    const { layout } = s();
    // the ground is a little coarser in a file, which moves nothing that lies on it
    const again = tableFrom(parseSave(serializeSave(saveOf(s())))!)!;
    expect({ ...again.layout, terrain: null }).toEqual({ ...layout, terrain: null });
    useStore.setState(again);
    brush('raise', 700, 800, 0.5, 400);
    expect(pieces()).toEqual(layout.pieces);
    expect(s().layout.scenery).toEqual(layout.scenery);
  });

  it('can be put there, where the track lies', () => {
    lay('S140*16');
    plateau();
    const high = heights()[8];
    for (const [kind, x, y] of [['platform', 10, 24], ['pole', -60, -18], ['signal', 100, -20]] as const) {
      s().pickScenery({ kind });
      s().pointerAt(x, y);
      expect(s().prop, kind).toMatchObject({ snapped: true, blocked: null });
      expect(s().prop!.item.pose.z, kind).toBeCloseTo(high, 6);
      s().clickTable(x, y);
      s().cancel();
    }
    expect(s().layout.scenery).toHaveLength(3);
  });

  it('stands on the ground even without any track, and goes along with that', () => {
    const high = plateau();
    s().pickScenery({ kind: 'platform' });
    s().pointerAt(0, 0);
    s().clickTable(0, 0);
    s().cancel();
    expect(thing('platform').pose.z).toBeCloseTo(high, 0);
    s().levelAll();
    expect(thing('platform').pose.z).toBe(0);
  });

  it('comes down if there is neither a track nor any ground under it', () => {
    lay('S140*16', (stage) => stage.put('signal', pose(-70, -18.1)));
    plateau();
    const { id } = pieces()[7];
    useStore.setState({ selected: id });
    s().deleteSelected();
    // it still stands on the hill
    expect(s().layout.scenery).toHaveLength(1);
    s().setFollows(false);
    s().levelAll();
    expect(s().layout.scenery).toHaveLength(0);
    expect(said()).toContain('收起来了');
  });
});

describe('new track', () => {
  it('lies on the ground that is pointed at, and on the table if that is not wanted', () => {
    const high = plateau();
    s().pickPart('S140');
    s().pointerAt(-70, 0);
    expect(s().ghost!.piece.pose.z).toBeCloseTo(high, 0);
    expect(s().ghost!.blocked).toBeNull();
    s().setFollows(false);
    s().pointerAt(-71, 0);
    expect(s().ghost!.piece.pose.z).toBe(0);
    s().setFollows(true);
    // a viaduct is so much higher than that
    s().pickPart('HS280');
    s().pointerAt(-140, 0);
    expect(s().ghost!.piece.pose.z).toBeCloseTo(high + 55, 0);
  });

  it('climbs up to the top of a hill and goes on level there, and comes down to the table again', () => {
    const high = plateau();
    s().pickPart('S140');
    const slope = () => (s().tool as { slope: number }).slope;
    const click = (times: number): void => {
      for (let i = 0; i < times; i++) s().clickTable(-980, 0);
    };
    s().pointerAt(-980, 0);
    click(4);
    s().setSlope(1);
    for (let i = 0; i < 12 && slope(); i++) click(1);
    // it has come up to the top with the last of them and no higher, and there it goes on level
    const up = heights();
    expect(slope()).toBe(0);
    expect(up.every((z, i) => !i || z >= up[i - 1])).toBe(true);
    expect(up.at(-1)).toBeCloseTo(high, 0);
    expect(up.at(-2)).toBeLessThan(high - 0.5);
    const many = pieces().length;
    click(2);
    expect(heights().slice(many)).toEqual([up.at(-1), up.at(-1), up.at(-1)]);
    // who wants it to go up from there gets a viaduct, and down it goes as far as the table
    s().setSlope(1);
    click(1);
    expect(slope()).toBe(1);
    expect(heights().at(-1)).toBeGreaterThan(high + 5);
    s().undo();
    s().setSlope(-1);
    click(16 - pieces().length);
    expect(heights().at(-1)).toBe(0);
    expect(s().topo.freePorts).toHaveLength(2);
  });
});

describe('track that is carried about', () => {
  /** Press on something in the middle of it, go so far, and let go. */
  function move(id: string, dx: number, dy: number): void {
    const piece = pieces().find((one) => one.id === id);
    const { x, y, z } = piece ? midOf(piece) : s().layout.scenery.find((one) => one.id === id)!.pose;
    expect(s().lift(id, { x, y, lean: { x: 0, y: 0 }, grain: 1 }, z)).toBe(true);
    s().pointerAt(x + dx, y + dy, { x: 0, y: 0 }, 1);
    s().putDown(true);
  }
  const named = (id: string): PlacedPiece => pieces().find((one) => one.id === id)!;

  it('comes down from a hill, and goes up on one', () => {
    lay('S140*16');
    plateau();
    const high = heights()[8];
    move('s9', 0, 400);
    expect(named('s9').pose).toMatchObject({ x: 0, y: 400, z: 0 });
    move('s9', 0, -300);
    expect(named('s9').pose.y).toBe(100);
    expect(named('s9').pose.z).toBeGreaterThan(5);
    // back in its place it is as high as its neighbours
    move('s9', 0, -100);
    expect(named('s9').pose.z).toBe(high);
    expect(s().topo.freePorts).toHaveLength(2);
  });

  it('takes along what belongs to it, all as high above the ground as it was', () => {
    lay('S140*16', (stage) => {
      stage.put('platform', pose(70, 22.8, Math.PI));
      stage.put('signal', pose(70, -18.1));
      stage.put('tree', pose(70, 60));
    });
    plateau();
    const high = heights()[8];
    s().takeArea();
    const all = ['s8', 's9', ...s().layout.scenery.map(({ id }) => id)];
    s().pickOut(all);
    expect(s().tool).toMatchObject({ type: 'area', picked: { length: 5 } });
    move('s9', 0, 420);
    expect(['s8', 's9'].map((id) => named(id).pose)).toMatchObject([{ y: 420, z: 0 }, { y: 420, z: 0 }]);
    expect(['platform', 'signal', 'tree'].map((kind) => thing(kind).pose.z)).toEqual([0, 0, 0]);
    // and back, where it is joined to the rest again
    move('s9', 4, -415);
    expect(named('s9').pose).toMatchObject({ x: 0, y: 0, z: high });
    expect(['platform', 'signal', 'tree'].map((kind) => thing(kind).pose.z)).toEqual([high, high, 0]);
    expect(s().topo.freePorts).toHaveLength(2);
  });

  it('stays as high as it is if the track does not go by the ground', () => {
    lay('S140*16');
    plateau();
    const high = heights()[8];
    s().setFollows(false);
    move('s9', 0, 400);
    expect(named('s9').pose.z).toBe(high);
  });

  it('never comes below the table, even out of a tunnel', () => {
    s().setFollows(false);
    lay('S140*16');
    brush('raise', -60, 60, 8);
    expect(groundOf(s().layout).tunnels.bores.length).toBe(1);
    s().setFollows(true);
    s().cancel();
    move('s9', 0, 420);
    expect(named('s9').pose).toMatchObject({ y: 420, z: 0 });
  });
});

it('a raised platform keeps to its viaduct on a hill, and stands on the ground there', () => {
  plateau();
  const high = Math.round(groundOf(s().layout).at(0, 0));
  s().pickPart('HS280');
  s().pointerAt(-140, 0);
  s().clickTable(-140, 0);
  s().cancel();
  s().pickScenery({ kind: 'platform' });
  s().pointerAt(0, 24);
  const { item, snapped, blocked } = s().prop!;
  expect({ snapped, blocked }).toEqual({ snapped: true, blocked: null });
  expect(item.pose.z).toBe(high);
  expect(item.pose.z + getSceneryDef(item.kind).level!).toBeCloseTo(pieces()[0].pose.z, 1);
});
