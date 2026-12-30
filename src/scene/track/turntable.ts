import type * as THREE from 'three';
import { type PieceDef, getDef } from '../../core/pieces';
import { Assembly, type Model, bar, once, rod, box as solid } from '../drawing/build';
import { type Paint, paint } from '../drawing/ink';
import { TRACK } from '../drawing/look';
import { BRICK, CONCRETE, DECK, PALE, RAIL, STEEL, WOOD, lighter } from './coats';
import { straightRails } from './rails';
import { turned } from './sweep';

/**
 * Turntables: a ring that lies on the table with a pit inside it, which is let
 * into the table, and a bridge across the pit. Only the ring and the pit
 * belong to the model of the piece; the bridge turns, and the rails over the
 * ring are only where a line has been joined to it.
 */

const { bedHeight, sleeperTop, sleeperPitch, sleeperWidth, sleeperLength } = TRACK;

/** The floor of the pit, and the rail round it that the ends of the bridge run on. */
const [FLOOR, RUNWAY] = [-7, -5.3];
/** What the rails over the ring lie on, and the coping of the pit. */
const [PAD, COPING] = [bedHeight + 0.2, bedHeight + 0.35];

const EARTH = paint('#c2b499', 'ground');
/** Dark with the ash that has been raked out here for years. */
const CINDERS = paint('#aba08d', 'stones');
const TIMBER = paint('#b39a78');
const GLAZING = paint('#7f9297', 'bare');

/** How far from the middle the pit ends, its coping and all of it, and where the runway is. */
function reachOf({ bridge = 0, paths }: PieceDef): { pit: number; coping: number; rim: number; runway: number } {
  const half = bridge / 2;
  return { pit: half + 1, coping: half + 7.5, rim: paths[0].len / 2 - 0.2, runway: half - 6 };
}

/** Everything about it that stays where it is. Returns the ring, for showing where the whole of it would lie. */
export function ringAndPit(kit: Assembly, def: PieceDef): THREE.BufferGeometry[] {
  const { places = 0, system } = def;
  const { pit, coping, rim, runway } = reachOf(def);
  const k = system === 'k';
  const step = (2 * Math.PI) / places;
  /** The same thing at so many places round the middle. */
  const round = (count: number, make: () => THREE.BufferGeometry): THREE.BufferGeometry[] => Array.from({ length: count }, (_, i) => make().rotateY((i * 2 * Math.PI) / count));

  const ground = turned([[rim, 0], [rim, bedHeight], [coping, bedHeight]]);
  const edge = turned([[coping, bedHeight], [coping, COPING], [pit, COPING]]);
  const wall = turned([[pit, COPING], [pit, FLOOR]]);
  // one for every line that may come to it, as wide as there is room for at its narrow end
  const pads = round(places, () => solid(rim - coping, PAD - bedHeight + 0.4, 2 * Math.min(7, (coping * step) / 2 - 0.9), (rim + coping) / 2, (PAD + bedHeight - 0.4) / 2, 0));
  const rail = (bottom: number, top: number): THREE.BufferGeometry => turned([[runway + 0.4, bottom], [runway + 0.4, top], [runway - 0.4, top], [runway - 0.4, bottom]]);
  const sleepers = round(48, () => solid(5.4, 0.7, 1.7, runway, FLOOR + 0.25, 0));

  const parts: [Paint, THREE.BufferGeometry[]][] = [
    [CINDERS, [ground]],
    [k ? PALE : CONCRETE, [edge]],
    [k ? BRICK : CONCRETE, [wall]],
    [CONCRETE, [...pads, rod(5, 4, 'y', 0, FLOOR + 1.8, 0, 18)]],
    [EARTH, [turned([[pit, FLOOR], [0, FLOOR]])]],
    [WOOD, [rail(FLOOR + 0.5, RUNWAY - 0.25), ...sleepers]],
    [RAIL, [rail(RUNWAY - 0.25, RUNWAY)]],
  ];
  for (const [coat, solids] of parts) kit.add(coat, ...solids.map((g) => g.translate(rim + 0.2, 0, 0)));
  return [ground, edge, wall];
}

/** The rails from the pit out to a line that is joined to it: they begin at the origin, where that ends, and run in along x. */
export const stubModel = (id: string): Model =>
  once(`rails to a turntable: ${id}`, () => {
    const { pit, coping, rim } = reachOf(getDef(id));
    const kit = new Assembly();
    const inner = rim + 0.2 - pit;
    straightRails(kit, 0, inner - 0.2, PAD - 0.05);
    const spots = [0.16, 0.5, 0.84].map((part) => (rim + 0.2 - coping) * part);
    kit.add(DECK, ...spots.flatMap((x) => [1, -1].map((side) => solid(1.3, 0.5, 2.7, x, PAD + 0.1, side * (TRACK.gauge / 2 + TRACK.railWidth / 2)))));
    return kit.model();
  });

/** Posts and two rails, from one spot along the bridge to another. */
function railing(from: number, to: number, z: number): THREE.BufferGeometry[] {
  const [length, middle, foot] = [to - from, (from + to) / 2, 2.8];
  const fields = Math.round(length / 12.6);
  return [
    ...[3.6, 7].map((high) => solid(length, 0.55, 0.55, middle, foot + high, z)),
    ...Array.from({ length: fields + 1 }, (_, i) => solid(0.8, 7, 0.8, from + 0.4 + ((length - 0.8) * i) / fields, foot + 3.5, z)),
  ];
}

/** Two plates as high as the wheels of the engine, with ribs outside to stiffen them. */
function plates(long: number, z: number): { members: THREE.BufferGeometry[]; ribs: THREE.BufferGeometry[] } {
  const [low, high] = [-3.6, 9];
  const count = Math.round((2 * long) / 10.6);
  return {
    members: [solid(2 * long, high - low, 0.9, 0, (low + high) / 2, z), ...[low, high].map((y) => solid(2 * long, 0.8, 2.3, 0, y, z))],
    ribs: Array.from({ length: count + 1 }, (_, i) => solid(0.8, high - low - 0.8, 1.1, 0.6 - long + ((2 * long - 1.2) * i) / count, (low + high) / 2, z + Math.sign(z) * 0.7)),
  };
}

/** The cabin of whoever turns it, beside one end: panels up to the waist, and glass all round above them. */
function cabin(kit: Assembly, coat: Paint, x: number, z: number): void {
  const [long, wide, waist, eaves] = [9.4, 8.6, 10, 17];
  kit.add(coat, solid(long, waist - 2, wide, x, (waist + 2) / 2, z));
  kit.add(GLAZING, solid(long - 0.5, eaves - waist, wide - 0.5, x, (eaves + waist) / 2, z));
  const posts = [-1, 1].flatMap((end) => [-1, 1].map((side) => solid(1, eaves - waist, 1, x + end * (long / 2 - 0.5), (eaves + waist) / 2, z + side * (wide / 2 - 0.5))));
  const bars = [...[-1, 1].map((side) => solid(0.7, eaves - waist, 0.4, x, (eaves + waist) / 2, z + side * (wide / 2 - 0.15))), solid(0.4, eaves - waist, 0.7, x + long / 2 - 0.15, (eaves + waist) / 2, z)];
  kit.add(coat, ...posts, ...bars);
  kit.add(PALE, solid(long + 1.6, 1, wide + 1.6, x, eaves + 0.5, z), solid(long - 1, 0.7, wide - 1, x, eaves + 1.3, z));
  // its door, on the side of the engine
  kit.add(PALE, solid(3.6, 11.5, 0.4, x - 2, 8.6, z + wide / 2 + 0.05)).add(GLAZING, solid(2.4, 4.4, 0.4, x - 2, 11.4, z + wide / 2 + 0.15));
}

/** An arch of lattice over the middle, which the current comes down from: high enough for whatever has its pantograph up. */
function arch(out: number): THREE.BufferGeometry[] {
  const [foot, shoulder, top] = [2.4, 45, 55];
  /** Half the width of the leg at such a height. */
  const half = (y: number): number => 7.6 - (5.4 * (y - foot)) / (shoulder - foot);
  const levels = [foot, 13, 23, 32, 39.5, shoulder];
  const legs = [-out, out].flatMap((z) => [
    ...[-1, 1].map((side) => bar([side * half(foot), foot, z], [side * half(shoulder), shoulder, z], 1.2)),
    ...levels.slice(1).map((y) => solid(2 * half(y), 0.7, 0.7, 0, y, z)),
    ...levels.slice(1).map((y, i) => bar([(i % 2 ? 1 : -1) * half(levels[i]), levels[i], z], [(i % 2 ? -1 : 1) * half(y), y, z], 0.7)),
  ]);
  const over = [-1, 1].flatMap((side) => {
    const x = side * half(shoulder);
    return [solid(1.2, 1.2, 2 * (out - 5) + 0.6, x, top, 0), ...[-1, 1].map((way) => bar([x, shoulder, way * out], [x, top, way * (out - 5)], 1.2))];
  });
  const ties = [-0.9, -0.3, 0.3, 0.9].map((part) => solid(2 * half(shoulder), 0.7, 0.7, 0, top, part * (out - 5)));
  return [...legs, ...over, ...ties];
}

/** The bridge, by itself: its middle is at the origin, and it runs along x to its head, where the cabin is. */
export const bridgeModel = (id: string): Model =>
  once(`bridge of a turntable: ${id}`, () => {
    const def = getDef(id);
    const { bridge = 0, system } = def;
    const k = system === 'k';
    const { runway } = reachOf(def);
    const end = bridge / 2 - 0.5;
    const kit = new Assembly();
    const steel = STEEL[k ? 'grey' : 'green'];
    // its floor ends where its corners would come too near to the wall of the pit
    const wide = k ? 11.9 : 13.4;
    const long = Math.sqrt(end ** 2 - wide ** 2) - 0.7;
    const count = Math.round((2 * end) / sleeperPitch);

    kit.add(TIMBER, solid(2 * long, 1, 2 * wide, 0, 2.3, 0));
    kit.add(WOOD, ...Array.from({ length: count }, (_, i) => solid(sleeperWidth, sleeperTop - 2.6, sleeperLength, -end + ((i + 0.5) * 2 * end) / count, (sleeperTop + 2.6) / 2, 0)));
    straightRails(kit, -end, end);

    const [arm, trucks] = [wide + 2, Math.sqrt(runway ** 2 - 9 ** 2)];
    const members = [
      ...[-6, 6].map((z) => solid(2 * end - 3, 5.2, 1.3, 0, -0.8, z)),
      ...[-1, 1].map((side) => solid(3.2, 2, 21, side * trucks, -2.4, 0)),
      // what the arch and the cabin stand on
      ...[-7.6, 7.6].map((x) => solid(1.8, 1.4, 2 * arm + 1.6, x, 1.4, 0)),
      ...[-3.4, 3.4].map((x) => solid(1.4, 1.4, wide + 10, end - 13 + x, 1.3, -(wide + 10) / 2)),
      ...arch(arm),
    ];
    kit.add(steel, ...members).add(DECK, solid(6, 3.4, 6, 0, 57.2, 0), ...[-1, 1].flatMap((side) => [-9, 9].map((z) => rod(1.5, 1.2, 'x', side * trucks, RUNWAY + 1.5, z, 14))));
    cabin(kit, steel, end - 13, -(wide + 6.2));
    if (k) {
      for (const { members: sides, ribs } of [plates(long, wide + 0.5), plates(long, -wide - 0.5)]) kit.add(steel, ...sides).add(lighter(steel), ...ribs);
    } else {
      // the way to the cabin is left open
      kit.add(steel, ...railing(0.3 - long, long - 0.3, wide - 0.4), ...railing(0.3 - long, end - 19, 0.4 - wide));
    }
    return kit.model();
  });

/** How wide the pit is that one can look into. */
export const pitOf = (def: PieceDef): number => reachOf(def).pit;
