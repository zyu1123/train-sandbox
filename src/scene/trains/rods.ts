import type * as THREE from 'three';
import type { Stock } from './stock';

/**
 * The wheels and rods of a steam engine: what there is to say about them, and
 * how they go round. The engines themselves, each with wheels of its own make,
 * are with the trains of their country.
 */

/** The driving wheels of an engine and what turns them. Places are (x, y) in the engine's own frame. */
export interface Gear {
  /** Radius of the driving wheels, where they stand, front first, and which of them the main rod turns. */
  wheel: number;
  axles: number[];
  main: number;
  /** Half the piston stroke, and the length of the main rod. */
  crank: number;
  rod: number;
  /** Height of the cylinders and where they begin and end; height of the bar above that guides the crosshead. */
  bore: number;
  cylinder: [x0: number, x1: number];
  slide: number;
  /** Where the expansion link hangs, the length of the rod that rocks it, and the valve spindle that it moves. */
  link: [x: number, y: number];
  eccentric: number;
  spindle: [x: number, y: number];
  /** The openings in the driving wheels: how many, how wide, and how long from the middle outwards. */
  holes: [count: number, wide: number, long: number];
  /** The two cylinders between the frames of an engine that has four, and the axle that they turn. */
  inner?: Inner;
  /** How the parts of its valve gear take hold of each other, if not as on the engines of Japan. */
  reach?: Reach;
}

/** What is between the frames: which axle has cranks in it, how far to either side of the middle these are, how long their rods are, how steeply the cylinders slope down towards that axle, as an angle, and how far above the middle of it the line through the right and the left one goes by. */
export interface Inner {
  axle: number;
  out: number;
  rod: number;
  slope: number;
  above: readonly [right: number, left: number];
}

const FOOT = 2.9; // from the link's pivot down to where the eccentric rod takes hold
const RETURN = 1.6; // from the axle to the other end of that rod
const TRAIL = 1.25; // the return crank follows the main one by a little less than a quarter turn
const UNION = [3.4, -1.5] as const; // from the crosshead's pin to the foot of the combination lever

/** How far out from the middle of the engine each layer of the gear is. */
const OUT = { wheel: 5.1, coupling: 6.5, main: 7.1, cross: 7.1, eccentric: 7.8, link: 8.1, lever: 8.3 };

/** These five things together. The engines of Japan have them as above, and others say how theirs differ. */
export interface Reach {
  foot: number;
  back: number;
  trail: number;
  union: readonly [number, number];
  out: typeof OUT;
}

export const USUAL: Reach = { foot: FOOT, back: RETURN, trail: TRAIL, union: UNION, out: OUT };

/** What puts the wheels and rods of an engine where they are after so many millimetres of travel. */
const mover = (g: Omit<Gear, 'holes'>) => (engine: THREE.Object3D) => {
  const reach = g.reach ?? USUAL;
  const part = (name: string): THREE.Object3D => engine.getObjectByName(name) as THREE.Object3D;
  const sides = ([1, -1] as const).map((side) => ({
    side,
    // the right-hand crank leads the left by a quarter turn, so the engine can always start
    lead: side > 0 ? 0 : Math.PI / 2,
    z: (layer: keyof typeof OUT): number => side * reach.out[layer],
    wheels: g.axles.map((_, i) => part(`wheel:${i}:${side}`)),
    coupling: part(`coupling:${side}`),
    main: part(`main:${side}`),
    cross: part(`cross:${side}`),
    eccentric: part(`eccentric:${side}`),
    link: part(`link:${side}`),
    lever: part(`lever:${side}`),
    // the rod from the link to the valve, on engines where it is seen to move
    valve: engine.getObjectByName(`valve:${side}`),
    within: g.inner && { main: part(`inner-main:${side}`), cross: part(`inner-cross:${side}`), above: g.inner.above[side > 0 ? 0 : 1] },
  }));
  /** Lay a rod between the pins at its two ends. */
  const span = (piece: THREE.Object3D, x0: number, y0: number, x1: number, y1: number, z: number): void => {
    piece.position.set((x0 + x1) / 2, (y0 + y1) / 2, z);
    piece.rotation.z = Math.atan2(y1 - y0, x1 - x0);
  };
  const cranked = g.inner && part('inner-axle');
  return (travelled: number): void => {
    if (cranked) cranked.rotation.z = -travelled / g.wheel;
    for (const s of sides) {
      const a = -travelled / g.wheel + s.lead;
      for (const wheel of s.wheels) wheel.rotation.z = a;
      const [px, py] = [g.crank * Math.cos(a), g.crank * Math.sin(a)];
      s.coupling.position.set(px, g.wheel + py, s.z('coupling'));

      const pin = [g.axles[g.main] + px, g.wheel + py] as const;
      const head = pin[0] + Math.sqrt(g.rod ** 2 - (g.bore - pin[1]) ** 2);
      span(s.main, ...pin, head, g.bore, s.z('main'));
      s.cross.position.set(head, g.bore, s.z('cross'));

      const back = [g.axles[g.main] + reach.back * Math.cos(a + reach.trail), g.wheel + reach.back * Math.sin(a + reach.trail)] as const;
      const [lx, ly] = g.link;
      const foot = back[0] + Math.sqrt(g.eccentric ** 2 - (ly - reach.foot - back[1]) ** 2);
      const swing = Math.asin(Math.max(-0.8, Math.min(0.8, (foot - lx) / reach.foot)));
      span(s.eccentric, ...back, lx + reach.foot * Math.sin(swing), ly - reach.foot * Math.cos(swing), s.z('eccentric'));
      s.link.position.set(lx, ly, s.z('link'));
      s.link.rotation.z = swing;

      const top = [g.spindle[0] - swing * 0.7, g.spindle[1]] as const;
      s.lever.position.set(...top, s.z('lever'));
      s.lever.rotation.z = Math.atan2(head + reach.union[0] - top[0], top[1] - g.bore - reach.union[1]);
      s.valve?.position.setX(-swing * 0.7);
      if (!g.inner || !s.within) continue;
      // on either side the inner piston goes back while the outer one comes forward
      const { axle, out, rod, slope } = g.inner;
      const { above, main, cross: guided } = s.within;
      const [ix, iy] = [g.axles[axle] - px, g.wheel - py];
      // the piston and the crosshead slide along the slope of the cylinder, and the rod swings between them and the crank
      const [ux, uy] = [Math.cos(slope), Math.sin(slope)];
      const [dx, dy] = [-px, -py - above];
      const way = dx * ux + dy * uy + Math.sqrt(rod ** 2 - (dy * ux - dx * uy) ** 2);
      const end = [g.axles[axle] + way * ux, g.wheel + above + way * uy] as const;
      span(main, ix, iy, ...end, s.side * out);
      guided.position.set(...end, s.side * out);
      guided.rotation.z = slope;
    }
  };
};

/** What there is to say about the wheels of an engine for those who build a train with it. */
export const driven = (g: Omit<Gear, 'holes'>): Pick<Stock, 'gear' | 'axles'> => {
  const move = mover(g);
  return { gear: (kind, body) => (kind === 'engine' ? move(body) : undefined), axles: (kind) => (kind === 'engine' ? g.axles : []) };
};
