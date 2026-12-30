import * as THREE from 'three';
import { DEG } from '../../core/math';
import { type PieceDef, spacingOf } from '../../core/pieces';
import { type Assembly, bar, box as solid } from '../drawing/build';
import { CONCRETE, STEEL, lighter } from './coats';

/**
 * Bridges, each after a part of TOMIX or of KATO. All of them are straight,
 * even one under a curve: x runs along the track, y up from the underside of
 * its bed and z to the right of it.
 */

type Spot = readonly [x: number, y: number, z: number];

/** A panel of a truss lies between two of its joints, which are so many and stand so far apart. */
const panels = (length: number, count: number): number[] => Array.from({ length: count + 1 }, (_, i) => (i * length) / count);

/** From one joint to the next, all along. */
const chain = (joints: Spot[], thickness: number): THREE.BufferGeometry[] => joints.slice(1).map((to, i) => bar(joints[i], to, thickness));

/** The bracing between the tops of two trusses: a strut over every joint, and a cross between each and the next. */
function bracing(left: Spot[], right: Spot[], strut: number, cross: number): THREE.BufferGeometry[] {
  return [
    ...left.map((spot, i) => bar(spot, right[i], strut)),
    ...left.slice(1).flatMap((spot, i) => [bar(left[i], right[i + 1], cross), bar(right[i], spot, cross)]),
  ];
}

/** A railing beside a footway along the bridge, on posts. */
function railing(length: number, z: number, from: number): THREE.BufferGeometry[] {
  const posts = Math.round(length / 14);
  return [
    ...[2.9, 5.6].map((y) => solid(length, 0.4, 0.4, length / 2, from + y, z)),
    ...Array.from({ length: posts + 1 }, (_, i) => solid(0.5, 5.6, 0.5, Math.min(Math.max((i * length) / posts, 0.3), length - 0.3), from + 2.8, z)),
  ];
}

/** The floor of a truss: a beam from side to side under every joint, a girder under every rail, and a footway along either edge with a railing to it. The beams end a little below the head of a pier, which is as high as the bed. */
function floor(def: PieceDef, joints: number[], left: number, right: number, edge: number): THREE.BufferGeometry[] {
  const { length = 0, paths } = def;
  const middle = (left + right) / 2;
  const rails = paths.flatMap((_, i) => [-5, 5].map((z) => i * spacingOf(def) + z));
  return [
    ...joints.map((x) => solid(2, 2.25, right - left, Math.min(Math.max(x, 1), length - 1), -1.275, middle)),
    ...rails.map((z) => solid(length, 2.1, 1.2, length / 2, -0.6, z)),
    ...[[left, -1], [right, 1]].flatMap(([side, out]) => {
      const rim = side + out * edge;
      return [solid(length, 0.6, edge - 1, length / 2, 0.1, (side + rim) / 2 + out * 0.4), ...railing(length, rim - out * 0.2, 0.4)];
    }),
  ];
}

const LOW = 1.1;

/** After Warren: there are no posts, and the members of the web lean this way and that all along. */
function warren(length: number, count: number, high: number, z: number, thick: { chord: number; web: number }): { members: THREE.BufferGeometry[]; tops: Spot[]; joints: number[] } {
  const joints = panels(length, count);
  const half = length / count / 2;
  const tops = joints.slice(0, -1).map((x): Spot => [x + half, high, z]);
  const members = [
    solid(length, thick.chord, thick.chord, length / 2, LOW, z),
    ...chain(tops, thick.chord),
    ...tops.flatMap((top, i) => {
      const last = i === tops.length - 1;
      return [bar([joints[i], LOW, z], top, i ? thick.web : thick.chord), bar(top, [joints[i + 1], LOW, z], last ? thick.chord : thick.web)];
    }),
  ];
  return { members, tops, joints };
}

/** The frame round the mouth of a bridge, between the leaning posts at one end of it: a deep beam under their tops, and a knee in either corner. */
function portal(top: Spot, foot: Spot, over: number): THREE.BufferGeometry[] {
  const [x, y, z] = top;
  const lean = (foot[0] - x) / (y - foot[1]);
  /** So far below the tops, in the plane of the posts. */
  const under = (drop: number, side: number): Spot => [x + lean * drop, y - drop, side];
  return [
    ...[1.6, 3.6].map((drop) => bar(under(drop, z), under(drop, over), 2.1)),
    ...[[z, 1], [over, -1]].map(([side, way]) => bar(under(10.5, side), under(4, side + way * Math.sign(over - z) * 6), 1.1)),
  ];
}

/** Where the trusses stand on either side of one track or of two, and how far out from them the footway reaches. */
const flanks = (def: PieceDef, out: number): [left: number, right: number] => {
  const { kind, half = 0 } = def;
  return [out - half, (kind === 'double' ? spacingOf(def) : 0) + half - out];
};

/** A through truss: the trains run between its two sides and under the bracing that holds their tops apart. */
function truss(def: PieceDef): THREE.BufferGeometry[] {
  const { length = 0, kind } = def;
  const edge = kind === 'double' ? 4.4 : 3.2;
  const [left, right] = flanks(def, edge);
  const [count, high] = kind === 'double' ? [6, 49] : [8, 46];
  const thick = { chord: 2.3, web: 1.6 };
  const [a, b] = [warren(length, count, high, left, thick), warren(length, count, high, right, thick)];
  return [
    ...a.members, ...b.members, ...bracing(a.tops, b.tops, 1.3, 0.8), ...portal(a.tops[0], [0, LOW, left], right), ...portal(a.tops[count - 1], [length, LOW, left], right),
    ...floor(def, a.joints, left, right, edge),
  ];
}

/** The long one: its top rises to the middle like a bow, on a post at every joint. */
function bowed(def: PieceDef): THREE.BufferGeometry[] {
  const { length = 0 } = def;
  const [left, right] = flanks(def, 4.4);
  const count = 12;
  const joints = panels(length, count);
  const height = (i: number): number => 50 + 30 * (1 - ((i - count / 2) / (count / 2 - 1)) ** 2);
  const sides = [left, right].map((z) => {
    const foot = (i: number): Spot => [joints[i], LOW, z];
    const tops = joints.slice(1, -1).map((x, i): Spot => [x, height(i + 1), z]);
    const top = (i: number): Spot => tops[i - 1];
    const members = [solid(length, 2.4, 2.4, length / 2, LOW, z), ...chain([foot(0), ...tops, foot(count)], 2.4)];
    for (let i = 1; i < count; i++) {
      members.push(bar(foot(i), top(i), 1.5));
      // from every other top the diagonals go down to the joints on either side
      if (i % 2) for (const to of [i - 1, i + 1]) if (to && to < count) members.push(bar(top(i), foot(to), 1.6));
    }
    return { members, tops };
  });
  const [a, b] = sides;
  return [
    ...a.members, ...b.members, ...bracing(a.tops, b.tops, 1.4, 0.8), ...portal(a.tops[0], [0, LOW, left], right), ...portal(a.tops[count - 2], [length, LOW, left], right),
    ...floor(def, joints, left, right, 4.4),
  ];
}

/** Between two low trusses, which need nothing over the train to hold them. */
function pony(def: PieceDef): THREE.BufferGeometry[] {
  const { length = 0 } = def;
  const [left, right] = flanks(def, 1.4);
  const beams = panels(length, 12);
  return [
    ...[left, right].flatMap((z) => warren(length, 6, 17, z, { chord: 2.6, web: 1.5 }).members),
    ...beams.map((x) => solid(1.5, 1.8, right - left, Math.min(Math.max(x, 0.8), length - 0.8), -1, 0)),
    ...[-11.4, -5, 5, 11.4].map((z) => solid(length, 2, 1.4, length / 2, -0.6, z)),
  ];
}

/** What a bridge is made of. The ribs that stiffen its plates are painted a little lighter, or the pen would leave them out. */
interface Steelwork {
  members: THREE.BufferGeometry[];
  ribs?: THREE.BufferGeometry[];
}

/** Between two plates as high as the wheels of the train, stiffened by ribs on the outside and by brackets on the inside. */
function through(def: PieceDef): Steelwork {
  const { length = 0 } = def;
  const [low, high] = [-4, 9.6];
  const [left, right] = flanks(def, 1.2);
  const middle = (left + right) / 2;
  const deep = high - low;
  const sides = [[left, -1], [right, 1]];
  // the plates of K stand further apart than the head of a pier is wide: a beam across either end rests on it
  const beams = def.system === 'k' ? [1.2, length - 1.2].map((x) => solid(2.4, 3.1, right - left - 0.9, x, -2.45, middle)) : [];
  return {
    members: [
      ...beams,
      // the bed lies a little sunk into it, and it above the banks that it ends on
      solid(length, 1.4, right - left, length / 2, -0.55, middle),
      ...sides.flatMap(([z, out]) => [
        solid(length, deep, 0.9, length / 2, (low + high) / 2, z),
        ...[low, high].map((y) => solid(length, 0.8, 2.3, length / 2, y, z)),
        ...panels(length, 5).slice(1, -1).map((x) => bar([x, high - 1, z - out * 0.6], [x, -0.2, z - out * 3], 0.9)),
      ]),
    ],
    ribs: sides.flatMap(([z, out]) => panels(length, 10).map((x) => solid(0.8, deep - 0.8, 1.1, Math.min(Math.max(x, 0.5), length - 0.5), (low + high) / 2, z + out * 0.7))),
  };
}

/** The side of a plate girder, which is less deep at its ends, where it rests on the piers. */
const plate = (length: number, deep: number, shallow: number, z: number): THREE.BufferGeometry => {
  const [rest, slope] = [9, 9];
  const outline = [[0, 0], [0, -shallow], [rest, -shallow], [rest + slope, -deep], [length - rest - slope, -deep], [length - rest, -shallow], [length, -shallow], [length, 0]];
  const shape = new THREE.Shape(outline.map(([x, y]) => new THREE.Vector2(x, y)));
  return new THREE.ExtrudeGeometry(shape, { depth: 1, bevelEnabled: false }).translate(0, 0, z - 0.5);
};

/** On top of two plate girders, stiffened every few millimetres and braced against each other. Under a curve they lie along its chord, a little further apart. */
function girder(def: PieceDef): Steelwork {
  const { radius, angle = 0 } = def;
  if (!radius) return girders(def.length ?? 0, 6.2);
  const half = (angle / 2) * DEG;
  const bulge = radius * (1 - Math.cos(half));
  const { members, ribs = [] } = girders(2 * radius * Math.sin(half), 6.2 + bulge / 4);
  const lie = (all: THREE.BufferGeometry[]): THREE.BufferGeometry[] => all.map((g) => g.translate(0, 0, bulge / 2).rotateY(half));
  return { members: lie(members), ribs: lie(ribs) };
}

/** Two of them, so far to either side of the middle. */
function girders(length: number, apart: number): Steelwork {
  const [deep, shallow] = [10, 5];
  const depthAt = (x: number): number => {
    const end = Math.min(x, length - x);
    return end < 9 ? shallow : end > 18 ? deep : shallow + ((deep - shallow) * (end - 9)) / 9;
  };
  const ribs = panels(length, Math.round(length / 10));
  const foot: [number, number][] = [[0, shallow], [9, shallow], [18, deep], [length - 18, deep], [length - 9, shallow], [length, shallow]];
  const sides = [-apart, apart];
  return {
    members: [
      ...sides.flatMap((z) => [plate(length, deep, shallow, z), solid(length, 1.2, 2.8, length / 2, -0.2, z), ...chain(foot.map(([x, y]): Spot => [x, 0.4 - y, z]), 0.9)]),
      ...ribs.slice(2, -2).filter((_, i) => i % 3 === 0).flatMap((x) => [bar([x, -1.6, -apart], [x, 1.4 - deep, apart], 0.8), bar([x, 1.4 - deep, -apart], [x, -1.6, apart], 0.8)]),
    ],
    ribs: sides.flatMap((z) => ribs.map((x) => solid(0.8, depthAt(x) - 1.5, 2.3, Math.min(Math.max(x, 0.5), length - 0.5), -depthAt(x) / 2 - 0.1, z))),
  };
}

/** Its rails lie right on two girders, with ties between them and nothing but air between those. */
function trough({ length = 0 }: PieceDef): THREE.BufferGeometry[] {
  const ties = Math.round(length / 11.7);
  return [
    ...[-5, 5].flatMap((z) => [solid(length, 6.4, 2.6, length / 2, 0.5, z), solid(length, 0.8, 4.4, length / 2, 3.35, z), solid(length, 0.8, 4.4, length / 2, -2.6, z)]),
    ...Array.from({ length: ties }, (_, i) => solid(3.4, 3.4, 8, ((i + 0.5) * length) / ties, 1.4, 0)),
  ];
}

/** On top of two trusses that hang down from the track, with a post at every joint. */
function deckTruss({ length = 0, depth = 0 }: PieceDef): THREE.BufferGeometry[] {
  const count = 6;
  const joints = panels(length, count).map((x) => Math.min(Math.max(x, 0.9), length - 0.9));
  const [high, low, apart] = [-1.2, 1 - depth, 9.6];
  const spot = (i: number, top: boolean, z: number): Spot => [joints[i], top ? high : low, z];
  const members = [-apart, apart].flatMap((z) => [
    ...[high, low].map((y) => solid(length, 1.9, 1.9, length / 2, y, z)),
    ...joints.map((_, i) => bar(spot(i, false, z), spot(i, true, z), i % count ? 1.3 : 1.8)),
    ...joints.slice(1).map((_, i) => bar(spot(i, i % 2 > 0, z), spot(i + 1, i % 2 === 0, z), 1.6)),
    // planks to walk on beside the track
    solid(length, 0.7, 4.6, length / 2, 0.05, z + Math.sign(z) * 1.5),
    // and what carries the rails from one strut to the next
    solid(length, 1.4, 1.2, length / 2, -0.2, Math.sign(z) * 5),
  ]);
  const bottoms = [-apart, apart].map((z) => joints.map((_, i) => spot(i, false, z)));
  return [
    ...members,
    ...bracing(bottoms[0], bottoms[1], 1.1, 0.8),
    ...joints.map((_, i) => bar(spot(i, true, -apart), spot(i, true, apart), 1.3)),
    ...[0, count].flatMap((i) => [bar(spot(i, true, -apart), spot(i, false, apart), 0.9), bar(spot(i, false, -apart), spot(i, true, apart), 0.9)]),
  ];
}

/** An arch of concrete from one leg to the other. The legs are half a pier each, and make a whole one with those of the next arch. */
function arch(kit: Assembly, { length = 0, level = 0 }: PieceDef): void {
  const long = length > 100;
  const [leg, crown] = long ? [14, 8] : [11.5, 10.5];
  const spring = 34; // how far down the arch begins
  const foot = leg + 4; // the legs grow wider towards the ground
  const span = length / 2 - leg;
  const outline = [new THREE.Vector2(0, 0), new THREE.Vector2(0, -spring), new THREE.Vector2(leg, -spring)];
  for (let i = 1; i < 24; i++) {
    const t = Math.PI * (1 - i / 24);
    outline.push(new THREE.Vector2(length / 2 + span * Math.cos(t), -spring + (spring - crown) * Math.sin(t)));
  }
  outline.push(new THREE.Vector2(length - leg, -spring), new THREE.Vector2(length, -spring), new THREE.Vector2(length, 0));
  const wide = 19;
  kit.add(CONCRETE, new THREE.ExtrudeGeometry(new THREE.Shape(outline), { depth: wide, bevelEnabled: false }).translate(0, 0, -wide / 2));
  kit.add(CONCRETE, solid(length, 1.5, wide + 2, length / 2, -0.6, 0));
  // each leg stands on a block with sloping sides, with a ledge round its top
  const drop = level - spring;
  for (const end of [0, 1]) {
    const block = new THREE.BoxGeometry(1, drop, 1);
    const { position } = block.attributes;
    for (let i = 0; i < position.count; i++) {
      const low = position.getY(i) < 0;
      const inward = position.getX(i) > 0 ? (low ? foot : leg + 0.8) : 0;
      position.setX(i, end ? length - inward : inward);
      position.setZ(i, position.getZ(i) * (low ? wide + 6 : wide + 1.6));
      position.setY(i, position.getY(i) - spring - drop / 2);
    }
    if (end) block.index?.array.reverse(); // seen in a mirror, its faces would look inwards
    block.computeVertexNormals();
    kit.add(CONCRETE, block);
  }
}

const ONLY_MEMBERS = (build: (def: PieceDef) => THREE.BufferGeometry[]) => (def: PieceDef): Steelwork => ({ members: build(def) });

const OF_STEEL: Partial<Record<NonNullable<PieceDef['frame']>, (def: PieceDef) => Steelwork>> = {
  truss: ONLY_MEMBERS(truss), bowed: ONLY_MEMBERS(bowed), pony: ONLY_MEMBERS(pony), trough: ONLY_MEMBERS(trough), decktruss: ONLY_MEMBERS(deckTruss), through, girder,
};

/** Adds the bridge to a piece that is one, and to a double one the plate between its tracks, on a girder along either edge. */
export function bridge(kit: Assembly, def: PieceDef): void {
  const { frame, tint = 'red', length = 0 } = def;
  if (frame === 'arch') return arch(kit, def);
  const build = frame && OF_STEEL[frame];
  if (!build) return;
  const { members, ribs = [] } = build(def);
  kit.add(STEEL[tint], ...members).add(lighter(STEEL[tint]), ...ribs);
  const apart = spacingOf(def);
  if (def.kind === 'double') kit.add(STEEL[tint], solid(length, 0.8, apart - 16, length / 2, 2.4, apart / 2), ...[11, apart - 11].map((z) => solid(length, 2.4, 1, length / 2, 0.9, z)));
}
