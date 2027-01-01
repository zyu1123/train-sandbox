import { beforeEach, describe, expect, it } from 'vitest';
import { type PlacedPiece, type SceneryItem, buildTopology, midOf, pieceTrace } from '../core/layout';
import { inItsWay } from '../core/laying';
import { DEG, normAngle, pose } from '../core/math';
import { namesWithin } from '../core/moving';
import { SAMPLES } from '../core/samples';
import { type Run, Stage, Track, placeOn } from '../core/samples/kit';
import { sceneryConflict } from '../core/scenery';
import { groundOf } from '../core/terrain/ground';
import { trainFits } from '../core/train';
import { eventsOf } from '../sound/events';
import { type Aloft, liftedNow, tableSeen, useStore, whyNotThere } from './store';
import { drive, front, moving, until } from './testing';

const s = () => useStore.getState();
const said = () => s().toast?.text ?? '';
const named = (id: string): PlacedPiece | SceneryItem => [...s().layout.pieces, ...s().layout.scenery].find((one) => one.id === id)!;
const kindOf = (id: string): string => (named(id) as SceneryItem).kind;
const picked = (): readonly string[] => { const { tool } = s(); return tool.type === 'area' || tool.type === 'lift' ? tool.picked : []; };
const aloft = (): Aloft => s().aloft!;
/** Two ends that meet are two entries. */
const joints = (): number => s().topo.joints.size / 2;

/** Track as plans like those of the samples have it, each from a place of its own, and whatever else there is to go with it. The pieces are called s1, s2 and so on. */
function lay(lines: [x: number, y: number, plan: string, z?: number][], dress: (stage: Stage, runs: Run[]) => void = () => undefined): Run[] {
  const track = new Track();
  const runs = lines.map(([x, y, plan, z = 0]) => track.line(pose(x, y, 0, z), plan));
  const stage = new Stage(track.pieces, 1);
  dress(stage, runs);
  const { layout } = stage;
  useStore.setState({ layout, topo: buildTopology(layout), switches: {}, held: [] });
  return runs;
}

let from = { x: 0, y: 0 };
/** The mouse goes down on something, right in the middle of it, and stays there for long enough. It looks straight down, and a pixel is a millimetre. Returns whether that comes off. */
function press(id: string): boolean {
  const one = named(id);
  const { x, y, z } = 'def' in one ? midOf(one) : one.pose;
  from = { x, y };
  return s().lift(id, { x, y, lean: { x: 0, y: 0 }, grain: 1 }, z);
}
/** It is so far from there now. */
const go = (dx: number, dy: number): void => s().pointerAt(from.x + dx, from.y + dy, { x: 0, y: 0 }, 1);
/** The whole way, from picking something up to putting it down. */
function move(id: string, dx: number, dy: number): void {
  expect(press(id)).toBe(true);
  go(dx, dy);
  s().putDown(true);
}

/** Pick out all that has its middle in such a part of the table. */
function frame(west: number, east: number, south: number, north: number): void {
  if (s().tool.type !== 'area') s().takeArea();
  const { layout } = s();
  s().pickOut(namesWithin(layout, (item) => groundOf(layout).standing(item), (x, y) => x >= west && x <= east && y >= south && y <= north));
}

/** Press, go from one place to the other and back, and let go, with something that raises the ground. */
function hill(x: number, y0: number, y1: number): void {
  s().pickBrush('raise');
  s().setBrushSize(2);
  for (const [a, b] of [[y0, y1], [y1, y0]]) {
    for (let i = 0; i < 180; i++) s().stroke({ x, y: a + ((b - a) * i) / 180 }, { x, y: a + ((b - a) * (i + 1)) / 180 }, 1 / 30);
    s().endStroke();
  }
  s().cancel();
}

beforeEach(() => {
  s().loadSample('start');
  s().clearTable();
  s().setMode('build');
  s().dismissToast(s().toast?.id ?? 0);
  useStore.setState({ past: [], future: [] });
});

describe('a piece of track', () => {
  it('goes with the mouse, and is put down as one step', () => {
    lay([[-420, 0, 'S280*3']]);
    const before = s().layout;
    expect(press('s2')).toBe(true);
    expect(s().aloft).toMatchObject({ home: true, snapped: true });
    go(30, 200);
    // the table itself has not changed yet, but is seen without it
    expect(s().layout).toBe(before);
    expect(tableSeen(s()).layout.pieces.map(({ id }) => id)).toEqual(['s1', 's3']);
    expect(aloft()).toMatchObject({ home: false, snapped: false, motion: { x: 30, y: 200, h: 0, z: 0 } });
    s().putDown(true);
    expect(s().layout.pieces.map(({ id }) => id)).toEqual(['s1', 's2', 's3']);
    expect(named('s2').pose).toMatchObject({ x: -110, y: 200, z: 0 });
    expect([s().tool.type, s().aloft, s().selected, s().past.length, joints()]).toEqual(['select', null, 's2', 1, 0]);
    s().undo();
    expect(s().layout).toBe(before);
    expect(joints()).toBe(2);
    s().redo();
    expect(named('s2').pose.y).toBe(200);
  });

  it('stays where it is joined until the mouse has gone some way', () => {
    lay([[-420, 0, 'S280*3']]);
    press('s3');
    go(10, 15);
    expect(aloft().home).toBe(true);
    go(0, 40);
    expect(aloft().home).toBe(false);
    // and goes back to it from as near as that
    go(0, 15);
    expect(aloft().home).toBe(true);
  });

  it('is no step if nothing has come of it', () => {
    lay([[-420, 0, 'S280*3']]);
    const before = s().layout;
    move('s3', 0, 5);
    expect(s().selected, 'it is picked out by that all the same').toBe('s3');
    // let go over a panel
    press('s3');
    go(0, 200);
    s().putDown(false);
    expect([s().tool.type, s().aloft]).toEqual(['select', null]);
    // Escape
    press('s3');
    go(0, 200);
    s().cancel();
    s().putDown(true);
    expect(s().layout).toBe(before);
    expect(s().past).toHaveLength(0);
    expect(said()).toBe('');
  });

  it('is joined to an open end that it comes near to', () => {
    lay([[-420, 0, 'S280'], [0, 300, 'S140']]);
    press('s2');
    // its middle belongs 70 mm beyond the end at -140
    go(-70 - 70 + 12, -300 + 9);
    expect(aloft()).toMatchObject({ snapped: true, home: false });
    s().putDown(true);
    expect(named('s2').pose).toMatchObject({ x: -140, y: 0 });
    expect(joints()).toBe(1);
  });

  it('is joined by its other end with a key', () => {
    lay([[-420, 0, 'S280'], [0, 300, 'L280']]);
    press('s2');
    go(-140 - from.x, -from.y);
    const bends = (): number => Math.sign(midOf(aloft().pieces[0]).y);
    for (const way of [1, -1, 1]) {
      expect([aloft().snapped, bends()]).toEqual([true, way]);
      s().turn(1);
    }
    s().putDown(true);
    expect([joints(), midOf(named('s2') as PlacedPiece).y < 0]).toEqual([1, true]);
  });

  it('is turned by the same key where there is nothing to join it to, and right round by another', () => {
    lay([[0, 300, 'S280'], [0, 0, 'L280']]);
    press('s2');
    go(0, 60);
    expect(aloft().snapped).toBe(false);
    s().turn(1);
    s().turn(1);
    const [turned] = aloft().pieces;
    // the mouse keeps its hold
    expect(normAngle(turned.pose.h - named('s2').pose.h)).toBeCloseTo(30 * DEG, 9);
    expect(Math.hypot(midOf(turned).x - from.x, midOf(turned).y - from.y - 60)).toBeLessThan(1e-6);
    s().flip();
    expect(Math.abs(normAngle(aloft().pieces[0].pose.h - turned.pose.h))).toBeCloseTo(Math.PI, 9);
  });

  it('is put back if it cannot lie there, and that is told', () => {
    lay([[-420, 0, 'S280*3'], [0, 300, 'S140']]);
    const before = s().layout;
    press('s4');
    go(-100, -300);
    expect([...aloft().against]).toEqual([['s4', 'overlap']]);
    s().putDown(true);
    expect(s().layout).toBe(before);
    expect(said()).toBe('这里放不下，放回原处了：已经有轨道');
    move('s4', 5000, 0);
    expect(said()).toContain('超出桌面了');
    expect(s().past).toHaveLength(0);
  });

  it('goes on climbing as it did, but no higher than a viaduct', () => {
    lay([[-420, 0, 'S280'], [0, 300, 'S140+', 5], [-420, 200, 'S280', 52]]);
    const ends = (): number[] => { const { heights } = pieceTrace(aloft().pieces[0]); return [heights[0], heights.at(-1)!].map((z) => +z.toFixed(3)); };
    press('s2');
    go(-140 - 70, -300);
    expect(ends()).toEqual([0, 5]);
    go(-140 - 70, -100);
    expect(ends()).toEqual([52, 55]);
    s().putDown(true);
    expect(joints()).toBe(1);
  });

  it('has the signals with it that hang on it in the air, but not those beside it on the ground', () => {
    lay([[-420, 0, 'HS280*2', 55], [-420, 300, 'S280*2']], (stage, [high, low]) => {
      stage.signal(high, 1, 200);
      stage.signal(low, 1, 200);
    });
    press('s2');
    go(0, -150);
    expect(aloft().items.map(({ id }) => id)).toEqual(['sc1']);
    s().putDown(true);
    expect(named('sc1').pose).toMatchObject({ x: 60, z: 55 });
    expect(named('sc1').pose.y).toBeCloseTo(18.5 - 150, 0);
    // so that it is no use for a line without it
    expect(s().topo.signals.map(({ id }) => id).sort()).toEqual(['sc1', 'sc2']);
    move('s4', 0, 100);
    expect(named('sc2').pose.y).toBeCloseTo(318.5, 0);
  });

  it('has its points lie as they did', () => {
    lay([[-420, 0, 'S280 PL541-15 S140']]);
    s().setMode('run');
    s().toggleSwitch('s2');
    s().setMode('build');
    expect(s().switches.s2).toBe(1);
    move('s2', 0, 200);
    expect(s().switches.s2).toBe(1);
  });
});

describe('the trains', () => {
  const line = (): Run => lay([[-840, 0, 'S280*6']])[0];
  const put = (run: Run, n: number, along: number, cars = 1): void => {
    s().addTrain('kiha40');
    s().setCars(cars);
    s().putTrain(placeOn(run, n, along));
  };

  it('go along with what they stand on', () => {
    put(line(), 5, 200);
    const before = front(1);
    expect(press('s6')).toBe(true);
    expect(liftedNow(s())!.trains).toEqual([1]);
    go(0, 150);
    s().putDown(true);
    expect(front(1).y).toBeCloseTo(before.y + 150, 6);
    expect(front(1).x).toBeCloseTo(before.x, 6);
    expect(s().trains).toHaveLength(1);
    s().undo();
    expect(front(1).y).toBeCloseTo(before.y, 6);
  });

  it('hold down what they stand on only in part', () => {
    put(line(), 3, 60, 2);
    const before = s().layout;
    expect(moving(1).at.route.map(({ piece }) => piece).sort()).toEqual(['s3', 's4']);
    expect(press('s4')).toBe(false);
    expect(said()).toBe('列车正停在这段轨道上，先把车开走或收回');
    expect(s().tool.type).toBe('select');
    frame(100, 1000, -10, 10);
    expect(picked()).toEqual(['s4', 's5', 's6']);
    expect(press('s5')).toBe(false);
    expect(said()).toContain('列车只有一部分停在选中的轨道上');
    expect(s().tool.type).toBe('area');
    expect(s().layout).toBe(before);
  });

  it('have it put back if they come to it meanwhile', () => {
    put(line(), 1, 200);
    const before = s().layout;
    drive(1, 0.5);
    s().setMode('build');
    expect(press('s3')).toBe(true);
    go(0, 200);
    until(() => moving(1).at.route.some(({ piece }) => piece === 's3'), 20);
    s().putDown(true);
    expect(s().layout).toBe(before);
    expect(said()).toBe('列车开过来了，先放回原处');
    expect(trainFits(s().topo, moving(1).at)).toBe(true);
  });
});

describe('a thing that is no track', () => {
  it('lies where the mouse is, and turns there', () => {
    lay([[-420, 0, 'S280*3']], (stage) => void stage.put('house', pose(0, 200)));
    press('sc1');
    go(40, 30);
    s().turn(1);
    s().putDown(true);
    const { x, y, h } = named('sc1').pose;
    expect(Math.hypot(x - 40, y - 230)).toBeLessThan(1e-6);
    expect(h).toBeCloseTo(15 * DEG, 9);
    move('sc1', 0, -230);
    expect(named('sc1').pose.y).toBe(y);
    expect(said()).toBe('这里放不下，放回原处了：压到轨道了');
  });

  it('keeps to the track if it belongs there, and has whoever stands on it with it', () => {
    lay([[-420, 0, 'S280*3']], (stage) => {
      stage.platforms([[-140, 20]]);
      stage.stand('person', -100, 24, 0);
      stage.stand('person', 300, 200, 0);
    });
    const { y } = named('sc1').pose;
    press('sc1');
    go(63, 10);
    expect(aloft()).toMatchObject({ snapped: true, home: false });
    expect(aloft().items.map(({ id }) => id)).toEqual(['sc1', 'sc2']);
    s().putDown(true);
    expect(named('sc1').pose.y).toBeCloseTo(y, 6);
    const along = named('sc1').pose.x + 140;
    expect(named('sc2').pose.x + 100).toBeCloseTo(along, 6);
    expect(Math.abs(along - 63)).toBeLessThan(40);
    // over to the other side, where everybody faces the other way
    move('sc1', 0, -2 * y);
    expect(named('sc1').pose.y).toBeCloseTo(-y, 6);
    expect(named('sc2').pose.y).toBeCloseTo(-24, 0);
    expect(Math.abs(normAngle(named('sc2').pose.h))).toBeCloseTo(Math.PI, 6);
    // and away from the line
    move('sc1', 0, -200);
    expect(named('sc1').pose.y).toBeCloseTo(-y - 200, 6);
    expect(named('sc2').pose.z).toBeGreaterThan(5);
    expect(s().past).toHaveLength(3);
  });

  it('leaves nobody hanging in the air who does not go along', () => {
    lay([[-420, 0, 'S280*3']], (stage) => {
      stage.platforms([[-140, 20]]);
      stage.stand('person', -100, 24, 0);
    });
    // taken from it by itself
    move('sc2', 0, 100);
    expect(named('sc2').pose).toMatchObject({ y: 124, z: 0 });
    move('sc2', 0, -100);
    expect(named('sc2').pose.z).toBeGreaterThan(5);
  });

  it('is as high as the line that it stands beside, and as low as the ground without one', () => {
    lay([[-420, 0, 'HS280*3', 55]], (stage) => void stage.put('platform', pose(0, 200)));
    move('sc1', 0, -178);
    expect(kindOf('sc1')).not.toBe('platform');
    expect(named('sc1').pose.y).toBeLessThan(40);
    move('sc1', 0, 200);
    expect(kindOf('sc1')).toBe('platform');
  });

  it('runs on from others of its sort', () => {
    lay([], (stage) => {
      stage.put('road', pose(-300, 0));
      stage.put('road', pose(200, 200));
    });
    press('sc2');
    go(-360, -190);
    expect(aloft().snapped).toBe(true);
    s().putDown(true);
    expect(named('sc2').pose.y).toBeCloseTo(0, 6);
    expect(named('sc2').pose.x).toBeCloseTo(-160, 6);
  });
});

describe('part of the table', () => {
  /** Two lines apart from each other, with a house and a platform that somebody stands on. */
  const town = (): Run[] =>
    lay([[-420, 0, 'S280*3'], [-420, 300, 'S140*2']], (stage) => {
      stage.put('house', pose(-300, 200));
      stage.platforms([[-140, 20]]);
      stage.stand('person', -100, 24, 0);
      stage.put('tree', pose(300, -200));
    });

  it('is what has its middle in the frame, and whatever stands on that', () => {
    town();
    frame(-430, 0, 100, 400);
    expect(picked()).toEqual(['s4', 's5', 'sc1']);
    frame(-150, -130, 10, 60);
    expect(picked()).toEqual(['sc2', 'sc3']);
    frame(500, 600, 500, 600);
    expect(picked()).toEqual([]);
  });

  it('is added to and taken from by a click, and let go by one beside it', () => {
    town();
    frame(-430, 0, 100, 400);
    s().clickScenery('sc4');
    s().clickPiece('s4', 0, 0);
    expect(picked()).toEqual(['s5', 'sc1', 'sc4']);
    s().clickTable(700, 0);
    expect([s().tool.type, picked()]).toEqual(['area', []]);
  });

  it('is moved as one, and lies there as it did', () => {
    town();
    const before = s().layout;
    frame(-430, 0, 100, 400);
    expect(press('sc1')).toBe(true);
    go(400, 40);
    expect(aloft().against.size).toBe(0);
    s().putDown(true);
    const { pieces, scenery } = s().layout;
    expect(pieces.slice(0, 3)).toEqual(before.pieces.slice(0, 3));
    expect(scenery.slice(1)).toEqual(before.scenery.slice(1));
    for (const id of ['s4', 's5', 'sc1']) {
      const { pose: old } = [...before.pieces, ...before.scenery].find((one) => one.id === id)!;
      expect(named(id).pose).toMatchObject({ x: old.x + 400, y: old.y + 40, h: old.h });
    }
    expect(joints()).toBe(3);
    expect(s().past).toHaveLength(1);
    // it is still picked out, and can go on at once
    expect(picked()).toEqual(['s4', 's5', 'sc1']);
    move('s5', 0, 20);
    s().undo();
    s().undo();
    expect(s().layout).toBe(before);
    expect(picked()).toEqual(['s4', 's5', 'sc1']);
  });

  it('turns about the spot that the mouse has hold of', () => {
    town();
    frame(-430, 0, 100, 400);
    press('sc1');
    go(500, 0);
    for (let i = 0; i < 6; i++) s().turn(1);
    s().putDown(true);
    expect(named('sc1').pose).toMatchObject({ y: 200 });
    expect(named('sc1').pose.x).toBeCloseTo(200, 9);
    // the line above the house is to the left of it
    expect(named('s4').pose.x).toBeCloseTo(100, 9);
    expect(named('s4').pose.h).toBeCloseTo(90 * DEG, 9);
    expect(joints()).toBe(3);
  });

  it('is joined to the rest by an open end, and by the next one with a key', () => {
    lay([[-840, 0, 'S280'], [-100, 300, 'S140 L280']]);
    frame(-110, 400, 200, 600);
    press('s2');
    go(-560 + 70 - from.x + 8, -from.y - 6);
    expect(aloft()).toMatchObject({ snapped: true });
    expect(aloft().pieces[0].pose).toMatchObject({ x: -560 });
    s().turn(1);
    expect(aloft().snapped).toBe(true);
    // by the end of the curve now
    expect(aloft().pieces[0].pose.x).not.toBeCloseTo(-560, 0);
    s().putDown(true);
    expect(joints()).toBe(2);
  });

  it('is joined by its roads as well', () => {
    lay([], (stage) => {
      stage.put('road', pose(-300, 0));
      stage.put('road', pose(100, 200));
      stage.put('road', pose(240, 200));
      stage.put('house', pose(100, 260));
    });
    frame(0, 400, 100, 400);
    press('sc4');
    go(-160 - 100 + 7, -200 - 5);
    expect(aloft().snapped).toBe(true);
    s().putDown(true);
    expect(named('sc2').pose).toMatchObject({ x: -160 });
    expect(named('sc2').pose.y).toBeCloseTo(0, 9);
    expect(named('sc4').pose.y).toBeCloseTo(60, 9);
  });

  it('is not put down if any of it is in the way, and tells which', () => {
    town();
    const before = s().layout;
    frame(-430, 0, 100, 400);
    press('s4');
    go(0, -190);
    expect([...aloft().against]).toEqual([['sc1', 'track']]);
    expect(whyNotThere(aloft())).toBe('track');
    s().putDown(true);
    expect(s().layout).toBe(before);
    expect(s().tool.type).toBe('area');
    expect(said()).toContain('压到轨道了');
  });

  it('is thrown away in one go, also while it is in the hand', () => {
    town();
    frame(-430, 0, 100, 400);
    s().deleteSelected();
    expect([s().layout.pieces.length, s().layout.scenery.length, picked().length]).toEqual([3, 3, 0]);
    // whoever stood on something that has gone goes with it
    frame(-150, -130, 10, 60);
    press('sc2');
    s().deleteSelected();
    expect(s().layout.scenery.map(({ id }) => id)).toEqual(['sc4']);
    expect([s().tool.type, s().aloft, liftedNow(s())]).toEqual(['area', null, null]);
    s().undo();
    s().undo();
    expect(s().layout.scenery).toHaveLength(4);
  });

  it('is let go step by step', () => {
    town();
    frame(-430, 0, 100, 400);
    press('s4');
    go(0, 50);
    s().cancel();
    expect([s().tool.type, picked().length]).toEqual(['area', 3]);
    s().cancel();
    expect([s().tool.type, picked().length]).toEqual(['area', 0]);
    s().cancel();
    expect(s().tool.type).toBe('select');
    // the same button takes it and puts it back
    s().setMode('run');
    s().takeArea();
    expect([s().mode, s().tool.type]).toEqual(['build', 'area']);
    s().takeArea();
    expect(s().tool.type).toBe('select');
  });

  it('is back on the table if that becomes another one meanwhile', () => {
    town();
    move('sc4', 100, 0);
    frame(-430, 0, 100, 400);
    press('s4');
    go(0, 50);
    s().undo();
    expect([s().tool.type, liftedNow(s())]).toEqual(['area', null]);
    const { layout } = s();
    s().putDown(true);
    expect(s().layout).toBe(layout);
    s().loadSample('eight');
    expect(picked()).toEqual([]);
  });
});

describe('on hills', () => {
  it('everything stands on the ground where it is', () => {
    lay([], (stage) => {
      stage.put('tree', pose(-400, 0));
      stage.put('house', pose(-400, 120));
    });
    hill(0, -300, 300);
    move('sc1', 400, 0);
    expect(groundOf(s().layout).standing(named('sc1') as SceneryItem)).toBeGreaterThan(100);
    frame(-420, 20, -10, 200);
    expect(picked()).toHaveLength(2);
    press('sc2');
    go(400, -100);
    const [tree, house] = aloft().heights;
    expect(house).toBeGreaterThan(100);
    expect(tree).toBe(0);
    s().putDown(true);
    expect(groundOf(s().layout).standing(named('sc2') as SceneryItem)).toBeCloseTo(house, 0);
  });

  it('nothing is put where the ground is made level for it and a tree would come down on it', () => {
    lay([], (stage) => {
      stage.put('tree', pose(60, 0));
      stage.put('road', pose(-500, 0));
    });
    hill(0, -300, 300);
    const before = s().layout;
    move('sc2', 600, 0);
    expect(s().layout).toBe(before);
    expect(said()).toContain('有别的场景挡着');
    // nor out of the box
    s().pickScenery({ kind: 'road' });
    s().turn(1);
    s().pointerAt(100, 0);
    expect(s().prop?.blocked).toBe('scenery');
  });
});

describe('what is to be heard', () => {
  const heard = (change: () => void): string[] => {
    const before = s();
    change();
    return eventsOf(s(), before).map(({ name }) => name);
  };

  it('is that something is picked up, turned, found a place for and put down', () => {
    lay([[-420, 0, 'S280'], [0, 300, 'S140']], (stage) => void stage.put('house', pose(300, -200)));
    expect(heard(() => press('s2'))).toEqual(['unlay']);
    expect(heard(() => go(0, 100))).toEqual([]);
    expect(heard(() => s().turn(1))).toEqual(['turn']);
    s().turn(-1);
    expect(heard(() => go(-140, -300))).toEqual(['found']);
    expect(heard(() => s().putDown(true))).toEqual(['lay']);
    const [up, down] = [heard(() => press('sc1')), heard(() => s().putDown(true))];
    expect([up, down.length]).toEqual([['lift'], 1]);
    press('sc1');
    go(-300, 200);
    expect(heard(() => s().putDown(true))).toEqual(['refuse']);
  });
});

describe('whatever is moved about on a table', () => {
  it.each(['start', 'valley', 'red-rock', 'pass'])('has a place there afterwards: %s', (id) => {
    let seed = 11;
    const random = (): number => (seed = (seed * 16807) % 2147483647) / 2147483647;
    expect(SAMPLES.some((sample) => sample.id === id)).toBe(true);
    s().loadSample(id);
    s().setMode('build');
    let moved = 0;
    for (let i = 0; i < 200 && moved < 5; i++) {
      const before = s().layout;
      const { west, east, south, north } = before.board;
      const [x, y, far] = [west + random() * (east - west), south + random() * (north - south), 40 + random() * 200];
      frame(x - far, x + far, y - far, y + far);
      const [lead] = picked();
      if (!lead || !press(lead)) {
        while (s().tool.type !== 'select') s().cancel();
        continue;
      }
      go((random() - 0.5) * 400, (random() - 0.5) * 400);
      if (random() < 0.3) s().turn(1);
      const now = aloft();
      s().putDown(true);
      const { layout, topo } = s();
      if (layout === before) expect(now.home || now.against.size > 0 || said() !== '').toBe(true);
      else {
        moved++;
        expect(layout.pieces.map((one) => one.id)).toEqual(before.pieces.map((one) => one.id));
        expect(layout.scenery.map((one) => one.id)).toEqual(before.scenery.map((one) => one.id));
        expect(topo.joints.size).toBe(buildTopology(layout).joints.size);
        const ground = groundOf(layout);
        for (const { id: name } of now.pieces) expect(inItsWay(named(name) as PlacedPiece, layout), name).toBeNull();
        for (const { id: name } of now.items) expect(sceneryConflict(named(name) as SceneryItem, layout.pieces, layout.scenery, layout.board, (item) => ground.standing(item)), name).toBeNull();
      }
      while (s().tool.type !== 'select') s().cancel();
      s().dismissToast(s().toast?.id ?? 0);
    }
    expect(moved).toBe(5);
  });
});
