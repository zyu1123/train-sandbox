import { beforeEach, describe, expect, it } from 'vitest';
import { type PlacedPiece, buildTopology, portPose, snapPose } from '../core/layout';
import { pose } from '../core/math';
import { getDef } from '../core/pieces';
import { placeTrain } from '../core/train';
import { stepSim } from './sim';
import { chosenTrain, useStore } from './store';
import { saveOf } from './store/saved';
import { DT, drive, front, moving, rear, until } from './testing';
import { turning } from './turner';

const s = () => useStore.getState();
const TABLE = { id: 't', def: 'TT160', pose: pose(-106, 0) };

/** A line from the west up to a turntable, one that leaves it to the north, and one straight across to the east. Its middle is at the origin. */
beforeEach(() => {
  const at = (id: string, def: string, to: PlacedPiece, port: number): PlacedPiece => ({ id, def, pose: snapPose(getDef(def), 0, portPose(to, port)) });
  const west = at('west', 'S280', TABLE, 0);
  const north = at('north', 'S280', TABLE, 18);
  const east = at('east', 'S280', TABLE, 12);
  const pieces = [TABLE, west, at('west2', 'S280', west, 1), at('west3', 'S280', at('west2', 'S280', west, 1), 1), north, at('north2', 'S280', north, 1), east, at('east2', 'S280', east, 1)];
  s().clearTable();
  turning.clear();
  useStore.setState({ layout: { ...s().layout, pieces, scenery: [] }, topo: buildTopology({ pieces }), switches: {}, mode: 'run', toast: null });
});

/** An engine or a whole train in the west, facing the turntable. */
const come = (type: string, cars: number): void => {
  s().addTrain(type);
  s().setCars(cars);
  s().putTrain({ piece: 'west2', path: 0, s: 140 });
  if (front(1).x < rear(1).x) s().turnTrain();
  expect(front(1).x).toBeGreaterThan(rear(1).x);
};
const stands = (): boolean => moving(1).v === 0 && chosenTrain(s())!.throttle === 0;
const middle = () => ({ x: (front(1).x + rear(1).x) / 2, y: (front(1).y + rear(1).y) / 2 });

describe('an engine that comes to a turntable', () => {
  it('stops in the middle of the bridge, is turned with it, and goes on from there', () => {
    come('dd51', 1);
    drive(1, 1);
    until(stands, 40);
    expect(Math.hypot(middle().x, middle().y)).toBeLessThan(0.6);
    expect(s().toast?.text).toContain('停在转车台上了');

    s().clickPiece('north', 0, 200);
    expect(turning.size).toBe(1);
    expect(s().switches.t).toBeLessThan(0);
    // for as long as it turns, nobody leaves the bridge
    drive(1, 1);
    until(() => turning.size === 0, 12, () => turning.size && expect(moving(1).v).toBe(0));
    expect(s().switches.t % 12).toBe(6);
    expect(front(1).y, 'it went round the shorter way, with its front to the north or the south').not.toBeCloseTo(0, 0);

    s().setDirection(front(1).y > 0 ? 1 : -1);
    until(() => middle().y > 300, 30);
    expect(Math.abs(middle().x)).toBeLessThan(1);
  });

  it('is turned right round by a click on the bridge, or by the button for that', () => {
    come('dd51', 1);
    drive(1, 1);
    until(stands, 40);
    const before = front(1);
    s().clickPiece('t', 30, 4);
    until(() => turning.size === 0, 14);
    expect(front(1).x).toBeCloseTo(-before.x, 0);
    s().turnTrain();
    expect(turning.size).toBe(1);
    until(() => turning.size === 0, 14);
    expect(front(1).x).toBeCloseTo(before.x, 0);
  });

  it('stops at the rim if the bridge lies elsewhere', () => {
    s().clickPiece('north', 0, 200);
    until(() => turning.size === 0, 12);
    come('dd51', 1);
    drive(1, 1);
    until(stands, 40);
    expect(front(1).x).toBeLessThan(-106 - 8);
    expect(front(1).x).toBeGreaterThan(-106 - 20);
    expect(s().toast?.text).toContain('停在转车台边上了');
    // it is told to come once the bridge is there
    s().clickPiece('west', -300, 0);
    until(() => turning.size === 0, 12);
    drive(1, 1);
    until(stands, 40);
    expect(Math.hypot(middle().x, middle().y)).toBeLessThan(0.6);
  });

  it('waits until nothing is on the way there that could not stop any more', () => {
    come('dd51', 1);
    drive(1, 1);
    until(() => front(1).x > -140, 40);
    s().clickPiece('north', 0, 200);
    expect(turning.size).toBe(0);
    expect(s().toast?.text).toMatch(/来不及停|还在转车台上/);
    until(stands, 40);
  });
});

describe('a whole train', () => {
  it('goes over the bridge without a stop, slowly, and holds it for as long as it is there', () => {
    come('103', 4);
    drive(1, 1);
    let over = 0;
    until(() => rear(1).x > 120, 60, () => {
      if (!(front(1).x > -100 && rear(1).x < 100)) return;
      over = Math.max(over, Math.abs(moving(1).v));
      s().clickPiece('north', 0, 200);
      expect(turning.size).toBe(0);
    });
    expect(over).toBeGreaterThan(0);
    drive(1, 0);
    until(() => moving(1).v === 0, 12);
  });

  it('is not left behind with one end on the way there while an engine is turned', () => {
    come('dd51', 1);
    drive(1, 1);
    until(stands, 40);
    // another one comes as near as it can, over the rim but not on the bridge
    s().addTrain('dd51');
    s().setCars(1);
    moving(2).at = placeTrain(s().topo, s().switches, { piece: 'east', path: 0, s: 100 }, moving(2).at.length)!.train;
    expect(moving(2).at.route.map(({ piece }) => piece)).toContain('t');
    s().clickPiece('north', 0, 200);
    expect(turning.size).toBe(0);
    expect(s().toast?.text).toContain('2 号车没有整列停在桥上');
  });

  it('is too long to be turned', () => {
    come('103', 4);
    drive(1, 1);
    until(() => front(1).x > 40, 60);
    s().setThrottle(0);
    until(() => moving(1).v === 0, 12);
    s().clickPiece('north', 0, 200);
    expect(turning.size).toBe(0);
    expect(s().toast?.text).toContain('没有整列停在桥上');
  });
});

describe('a bridge that turns', () => {
  it('counts as there already when the table is saved, and gets there without anybody turning it', () => {
    s().clickPiece('north', 0, 200);
    stepSim(DT);
    expect(s().switches.t).toBeLessThan(0);
    const { switches } = saveOf(s());
    expect(switches.t % 12).toBe(6);
    // as if the table had been put away and taken out again on the way
    turning.clear();
    stepSim(DT);
    expect(s().switches.t % 12).toBe(6);
  });

  it('is forgotten when the table is put back to what it was before', () => {
    stepSim(DT);
    const { switches } = s();
    s().clickPiece('north', 0, 200);
    useStore.setState({ switches });
    stepSim(DT);
    expect(turning.size).toBe(0);
    expect(s().switches).toBe(switches);
  });

  it('is left as it is by a click between two places without a line', () => {
    s().clickPiece('t', 70, -78);
    until(() => turning.size === 0, 12);
    expect(s().switches.t % 12).not.toBe(0);
  });
});
