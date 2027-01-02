import * as THREE from 'three';
import { describe, expect, it, vi } from 'vitest';
import { Site } from '../scenery/kit/site';
import { P, sash } from '../scenery/kit/parts';
import { motorCar } from '../scenery/kit/vehicles';
import { Copies } from './copies';
import { atWindow, brightnessOf, paint, shinesOf } from './ink';
import { type Lit, lightsOn, shineOn } from './town';

// there is a sheet to draw signs on as soon as a building is there, but nothing is drawn here
vi.hoisted(() => {
  const pen: unknown = new Proxy(() => undefined, { get: () => () => pen, set: () => true });
  Object.assign(globalThis, { document: { createElement: () => ({ getContext: () => pen }) } });
});

/** What shines of a house with one window in its front wall and a door without glass, standing at these places. */
function litAt(...places: [x: number, z: number, turn: number][]): number[][] {
  const b = new Site();
  b.block(P.white, -20, 20, 0, 30, -10, 10);
  b.facing(Math.PI, 0, 0, -10);
  sash(b, 0, 12, 10, 8);
  b.rect(P.brown, 8, 14, 0, 14);
  const group = new THREE.Group();
  const copies = new Copies(group, b.model(), places.length);
  for (const [i, [x, z, turn]] of places.entries()) copies.put(i, new THREE.Matrix4().makeRotationY(turn).setPosition(x, 0, z));
  copies.settle(places.length);
  const all = lightsOn([...(group.userData.lit as Map<Copies, Lit>).values()]);
  copies.dispose();
  expect(group.userData.lit.size).toBe(0);
  return Array.from({ length: all.length / 7 }, (_, i) => all.slice(i * 7, i * 7 + 7));
}

describe('the windows of a town at night', () => {
  it('throw light in front of the wall that they are in, whichever way the house is turned', () => {
    const places = Array.from({ length: 12 }, (_, i): [number, number, number] => [i * 100, 0, i % 2 ? Math.PI / 2 : 0]);
    const lights = litAt(...places);
    expect(lights.length).toBeGreaterThan(0);
    for (const [x, y, z, much, wayX, wayZ] of lights) {
      const [home, , turn] = places[Math.round(x / 100)];
      expect(y).toBeGreaterThan(11);
      expect(y).toBeLessThan(21);
      expect(much).toBeGreaterThan(0);
      if (turn) expect([x - home, wayX, wayZ].map(Math.round)).toEqual([-10, -1, 0].map((n) => expect.closeTo(n, 0)));
      else expect([z, wayX, wayZ].map(Math.round)).toEqual([-10, 0, -1].map((n) => expect.closeTo(n, 0)));
    }
  });

  it('are not all lit', () => {
    const lit = Array.from({ length: 64 }, (_, home) => [1, 2, 3, 4, 5, 6, 7].filter((group) => brightnessOf(group, home)).length);
    const share = lit.reduce((sum, count) => sum + count, 0) / 64 / 7;
    expect(share).toBeGreaterThan(0.5);
    expect(share).toBeLessThan(0.8);
  });
});

describe('the paint of a window', () => {
  it('says which group it belongs to, once and for all', () => {
    const glass = paint('#7f9297', 'window');
    const [one, other] = [atWindow(glass, 0, 0), atWindow(glass, 8, 20)];
    expect(shinesOf(one[3])).not.toEqual(shinesOf(other[3]));
    expect(atWindow(one, 8, 20)).toBe(one);
    expect(Math.max(...Array.from({ length: 200 }, (_, i) => atWindow(glass, i * 1.3, i)[3]))).toBeLessThan(256);
  });

  it('is the only one that is changed', () => {
    const wall = paint('#ffffff', 'bricks', 0.5);
    expect(atWindow(wall, 8, 20)).toBe(wall);
    expect(shinesOf(wall[3])).toBeNull();
    expect(shinesOf(paint('#ffffff', 'lamp', 0.4)[3])).toBe('lamp');
  });
});

describe('a car at night', () => {
  /** What there is to light up of a car that stands here, turned a quarter. */
  const lit = (parked: boolean): Lit[] => {
    const b = new Site();
    motorCar(b, '#a8402f', 'kei', { parked });
    const group = new THREE.Group();
    const copies = new Copies(group, b.model(), 1);
    copies.put(0, new THREE.Matrix4().makeRotationY(Math.PI / 2).setPosition(300, 0, 40));
    copies.settle(1);
    return [...((group.userData.lit as Map<Copies, Lit> | undefined)?.values() ?? [])];
  };

  it('has two headlamps and two tail lamps, which look opposite ways', () => {
    const shine = shineOn(lit(false)).filter(({ unseen }) => !unseen);
    expect(shine).toHaveLength(4);
    const [white, red] = [shine.filter(({ hue }) => hue !== '#ff2a18'), shine.filter(({ hue }) => hue === '#ff2a18')];
    expect([white.length, red.length]).toEqual([2, 2]);
    for (const { way } of white) expect(way!.dot(red[0].way!)).toBeCloseTo(-1);
  });

  it('lights the road ahead on the map, and throws red behind it', () => {
    const lights = lightsOn(lit(false));
    expect(lights.length / 7).toBe(2);
    const thrown = shineOn(lit(false)).filter(({ unseen }) => unseen);
    expect(thrown).toHaveLength(1);
    expect(thrown[0].way.x * lights[4]).toBeLessThan(0);
  });

  it('is dark when it is parked', () => {
    expect(shineOn(lit(true))).toHaveLength(0);
    expect(lightsOn(lit(true))).toHaveLength(0);
  });
});
