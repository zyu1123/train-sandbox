import { describe, expect, it } from 'vitest';
import { DEG, pose } from './math';
import { type Manner, Ride } from './motion';
import type { CarPose, CarSpec } from './train';

const FRAME = 1 / 60;
const manner: Manner = { sway: 0, lean: 1, nod: 0.3, slack: 0.9 };
const cars = (count: number): CarSpec[] => Array.from({ length: count }, () => ({ length: 130, insets: [20, 20] }));

/** A car in a curve that turns by `turn` radians between its bogies, to the left if that is positive. */
const inCurve = (turn: number): CarPose => ({
  body: pose(0, 0, 0),
  climb: 0,
  bogies: [pose(45, 0, turn / 2), pose(-45, 0, -turn / 2)],
  slopes: [0, 0],
});
const TIGHT_LEFT = 90 / 280;

describe('couplings', () => {
  it('open one after the other when the engine pulls away', () => {
    const ride = new Ride(cars(5), manner);
    // brake hard first, so that everything has run up on the engine
    for (let v = 200; v > 0; v -= 60 * FRAME) ride.couple(v, FRAME);
    for (let i = 0; i < 600; i++) ride.couple(0, FRAME);
    expect(ride.closed[1]).toBeGreaterThan(0.2);

    const taut: number[] = [];
    let v = 0;
    for (let i = 1; i < 600 && taut.length < 4; i++) {
      v += 30 * FRAME;
      ride.couple(v, FRAME);
      ride.closed.forEach((closed, car) => {
        if (car && closed === 0 && !taut.includes(car)) taut.push(car);
      });
    }
    expect(taut).toEqual([1, 2, 3, 4]);
  });

  it('close when the engine pushes back, and never by more than there is play', () => {
    const ride = new Ride(cars(4), manner);
    for (let i = 0; i < 300; i++) {
      ride.couple(-80, FRAME);
      for (const closed of ride.closed) {
        expect(closed).toBeGreaterThanOrEqual(0);
        expect(closed).toBeLessThanOrEqual(manner.slack);
      }
    }
    expect(ride.closed.slice(1)).toEqual([0.9, 0.9, 0.9]);
  });

  it('come to rest after the engine has stopped', () => {
    const ride = new Ride(cars(6), manner);
    // so short a stop that the last cars have not yet run up on the others
    for (let v = 20; v > 0; v -= 55 * FRAME) ride.couple(v, FRAME);
    let after = 0;
    while (ride.couple(0, FRAME) && after < 1000) after++;
    expect(after).toBeGreaterThan(0);
    expect(after).toBeLessThan(600);
    const still = [...ride.closed];
    expect(ride.couple(0, FRAME)).toBe(false);
    expect(ride.closed).toEqual(still);
  });

  it('hold a tender to its engine without any play', () => {
    const train = cars(3);
    train[0].gap = 1;
    const ride = new Ride(train, manner);
    for (let i = 0; i < 120; i++) ride.couple(-80, FRAME);
    expect(ride.closed[1]).toBe(0);
    expect(ride.closed[2]).toBeCloseTo(0.9);
  });

  it('are drawn taut where trains are taken apart, and stay so', () => {
    const ride = new Ride(cars(4), manner);
    // it stands with all its cars run up on the engine
    for (let v = 200; v > 0; v -= 60 * FRAME) ride.couple(v, FRAME);
    while (ride.couple(0, FRAME));
    expect(ride.closed[1]).toBeCloseTo(0.9);
    let seconds = 0;
    for (let before = [...ride.closed]; ride.couple(0, FRAME, true); before = [...ride.closed]) {
      // little by little, and never the other way
      ride.closed.forEach((closed, i) => expect(before[i] - closed).toBeGreaterThanOrEqual(0));
      ride.closed.forEach((closed, i) => expect(before[i] - closed).toBeLessThan(0.1));
      seconds += FRAME;
    }
    expect(seconds).toBeGreaterThan(0.2);
    expect(seconds).toBeLessThan(0.6);
    expect(ride.closed).toEqual([0, 0, 0, 0]);
    for (let i = 0; i < 60; i++) ride.couple(-80, FRAME, true);
    expect(ride.closed).toEqual([0, 0, 0, 0]);
  });

  it('close up in a moment where two trains have been made one', () => {
    for (const open of [2.5, -2.5]) {
      const ride = new Ride(cars(4), { ...manner, slack: 0 });
      ride.part(2, open);
      let seconds = 0;
      while (ride.couple(0, FRAME)) seconds += FRAME;
      expect(seconds).toBeGreaterThan(0.2);
      expect(seconds).toBeLessThan(0.9);
      expect(ride.closed).toEqual([0, 0, 0, 0]);
    }
  });

  it('do not move at all in a train without play', () => {
    const ride = new Ride(cars(4), { ...manner, slack: 0 });
    for (const v of [50, 120, 60, 0, -70, 0]) for (let i = 0; i < 30; i++) ride.couple(v, FRAME);
    expect(ride.closed).toEqual([0, 0, 0, 0]);
  });
});

describe('bodies', () => {
  const settle = (ride: Ride, poses: CarPose[], pace: number, push = 0): void => {
    for (let i = 0; i < 600; i++) ride.rock(poses, pace, push, 0, FRAME);
  };

  it('lean out of a curve, whichever way the train is going', () => {
    for (const pace of [1, -1]) {
      const ride = new Ride(cars(1), manner);
      settle(ride, [inCurve(TIGHT_LEFT)], pace);
      expect(ride.leans[0]).toBeCloseTo(1 * DEG, 5); // to the right in a curve to the left
      settle(ride, [inCurve(-TIGHT_LEFT)], pace);
      expect(ride.leans[0]).toBeCloseTo(-1 * DEG, 5);
    }
  });

  it('lean into it if they are built to', () => {
    const ride = new Ride(cars(1), { ...manner, lean: -7 });
    settle(ride, [inCurve(TIGHT_LEFT)], 1);
    expect(ride.leans[0]).toBeCloseTo(-7 * DEG, 5);
  });

  it('lean much less at half the speed, and not at all on the straight', () => {
    const ride = new Ride(cars(1), manner);
    settle(ride, [inCurve(TIGHT_LEFT)], 0.5);
    expect(ride.leans[0]).toBeCloseTo(0.25 * DEG, 5);
    settle(ride, [inCurve(0)], 1);
    expect(ride.leans[0]).toBe(0);
  });

  it('nod when the train brakes, and swing back before they come to rest', () => {
    const ride = new Ride(cars(1), manner);
    settle(ride, [inCurve(0)], 0.5, -1);
    expect(ride.pitch).toBeCloseTo(-0.3 * DEG, 5);
    let highest = -1;
    let frames = 0;
    while (ride.rock([inCurve(0)], 0, 0, 0, FRAME) && frames < 1000) {
      highest = Math.max(highest, ride.pitch);
      frames++;
    }
    expect(highest).toBeGreaterThan(0.05 * DEG);
    expect(frames).toBeLessThan(240);
    expect(ride.pitch).toBe(0);
  });

  it('rock the more the faster the train goes, each in its own time, and stand still with it', () => {
    const ride = new Ride(cars(3), { ...manner, sway: 0.8 });
    const poses = [inCurve(0), inCurve(0), inCurve(0)];
    const widest = (pace: number): number => {
      let most = 0;
      for (let i = 0; i < 400; i++) {
        ride.rock(poses, pace, 0, i * FRAME * pace, FRAME);
        most = Math.max(most, Math.abs(ride.leans[0]));
      }
      return most / DEG;
    };
    expect(widest(1)).toBeGreaterThan(0.6);
    expect(widest(1)).toBeLessThanOrEqual(0.8);
    expect(widest(0.5)).toBeLessThanOrEqual(0.4);
    ride.rock(poses, 1, 0, 0.3, FRAME);
    expect(new Set(ride.leans.map((lean) => lean.toFixed(6))).size).toBe(3);
    expect(ride.rock(poses, 0, 0, 0.3, FRAME)).toBe(false);
    expect(ride.leans.every((lean) => lean === 0)).toBe(true);
  });

  it('survive a frame that took far too long', () => {
    const ride = new Ride(cars(1), manner);
    for (let i = 0; i < 200; i++) ride.rock([inCurve(TIGHT_LEFT)], 1, -1, 0, 0.05);
    expect(ride.leans[0]).toBeCloseTo(1 * DEG, 4);
    expect(ride.pitch).toBeCloseTo(-0.3 * DEG, 4);
  });
});
