import * as THREE from 'three';
import { toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js';
import type { Livery } from '../../../data/trains';
import { Assembly, bar, box, rod } from '../../drawing/build';
import { type Paint, paint } from '../../drawing/ink';
import { type BogieStyle, Car, M, type SidePen, arched, bothSides, loft, slab, slabUp, tapered } from '../kit';
import {
  DARK, GILT, type Point, SIDES, type Side, type Spot, type Works,
  belt, bent, bowed, button, cladding, drawn, fitRods, lathed, over, papered, shifted, pierced, pipe, plate, rounded, stick, strip, turned,
} from '../china/engines';
import { CREW, person } from '../people';
import { driven } from '../rods';
import { type Stock, steam } from '../stock';

/**
 * Baden IV h, later class 18.3, a Pacific by Maffei with four cylinders, and
 * its short tender: 1013 with everything in blue and red, and 1002 with black
 * fittings as Trix makes it (22182). Wheels and wheelbases are as published.
 * All else was measured in photographs of these two as models, of the one by
 * Lematec, and of 18 323.
 */

/** Places along the engine were measured backwards from its leading axle: this is where that is in its own frame. */
const at = (d: number): number => 36.475 - d;

const RED = '#b23c2e';
const BRASS = '#d8ac4c';
const TYRE = '#9a948a';
const coat = (livery: Livery) => paint(livery.body);
const CRIMSON = paint(RED);
const BLACK = paint('#34353a', 'bare');
/** Turned steel that nobody paints. */
const AXLE = paint('#b4b0a6', 'bare');
const RAIL = paint('#3d3d40', 'bare');
/** Decks are lighter than what stands on them, or nobody could see its shape. */
const DECK = paint('#4b4b50');
const DOOR_BLACK = paint('#36373c', 'bare');

/** How the two differ: what is fixed to the engine, its rails, its valve gear, what is red below, the wires along the boiler, and the brass or steel of the lamps. */
interface Look {
  fit: Paint;
  rail: Paint;
  gear: Paint;
  low: Paint;
  wires: Paint;
  lamps: Paint;
  isTrix: boolean;
}
const lookOf = (livery: Livery): Look =>
  livery.id === '1002'
    ? { fit: BLACK, rail: RAIL, gear: BLACK, low: BLACK, wires: RAIL, lamps: M.steel, isTrix: true }
    : { fit: coat(livery), rail: coat(livery), gear: CRIMSON, low: CRIMSON, wires: paint('#b9793f', 'bare'), lamps: GILT, isTrix: false };

/** Height of the boiler's axis, and its radius. */
const [AXIS, BARREL] = [18.6, 5.95];
const { on } = cladding(AXIS, BARREL);

/** The chimney's radius where its number is. */
const CHIMNEY = 1.55;

/** Height of the running boards, half the width over them, and over the cab. */
const [BOARD, EDGE, CAB] = [13.6, 9.55, 9.5];

const WORKS: Works = {
  wheel: 6.56, // 2100 mm across
  axles: [at(24.8), at(38.42), at(52.05)],
  main: 1,
  crank: 2.125,
  rod: 19.3,
  bore: 6.56,
  cylinder: [at(11.3), at(3.9)],
  slide: 8.1,
  link: [at(26.4), 10],
  eccentric: 12,
  spindle: [at(15.6), 10.1],
  reach: { foot: 3, back: 1.3, trail: 1.5, union: [3.8, -1.9], out: { wheel: 5.1, coupling: 6.25, main: 6.9, cross: 6.9, eccentric: 7.6, link: 7.8, lever: 8.2 } },
  cuts: [],
  spokes: 20,
  rim: 0.945,
  // those on the first wheels are there for the inner rods as well, which push the other way
  weights: [bowed(4.6, 31, 5.98), shifted(bowed(5.15, 32, 5.98), 39), bowed(5.35, 15, 5.98)],
  // measured from a drawing of 18 314: the cylinders slope by 1 in 15, and the line through the lower one meets the axle
  inner: { axle: 0, out: 1.55, rod: 13, slope: Math.atan(0.068), above: [0.8, 0] },
  hub: 1.1,
  bars: { coupling: { high: 0.62, channel: 0.3, eye: 0.75, cup: [0.4, 0.45] }, main: { high: 0.78, channel: 0.36 } },
  joints: { at: [at(36)], size: 0.42 },
  colours: { disc: RED, tyre: TYRE, hub: RED, rods: '#a8a298', groove: RED, cross: '#77736c' },
};

// ---------------------------------------------------------------------------
// Boiler

/** An outline of (x, z) points for a slab: straight sides, and round at both ends. */
const loaf = (d0: number, d1: number, half: number, r: number): Point[] =>
  [[at(d1) + r, half - r, 90], [at(d1) + r, r - half, 180], [at(d0) - r, r - half, 270], [at(d0) - r, half - r, 0]].flatMap(([x, z, from]) =>
    Array.from({ length: 7 }, (_, i): Point => {
      const a = ((from + i * 15) * Math.PI) / 180;
      return [x + r * Math.cos(a), z + r * Math.sin(a)];
    }),
  );

function boiler(kit: Car, livery: Livery): void {
  const blue = coat(livery);
  const look = lookOf(livery);
  kit.add(blue, rod(BARREL, 64.6, 'x', at(36.4), AXIS, 0, 48));
  // the firebox goes straight down from the middle of it
  kit.add(blue, slabUp([[at(68.6), AXIS], [at(68.6), 12.6], [at(56), 12.6], [at(56), AXIS]], BARREL - 0.03));
  // the sheets that cover it overlap a little
  for (const d of [14.2, 23.9, 32.3, 39.7, 47.1, 55.5]) kit.add(blue, rod(BARREL + 0.07, 0.42, 'x', at(d), AXIS, 0, 48));
  // on 1013 there are bands of polished brass over the joints
  if (!look.isTrix) for (const d of [23.9, 32.3, 39.7, 47.1, 55.5]) kit.add(GILT, rod(BARREL + 0.1, 0.34, 'x', at(d), AXIS, 0, 56));
  // the chimney on its saddle
  kit.add(blue, lathed([[3, 23.3], [2.3, 24.4], [1.72, 25], [1.66, 25.3], [0, 25.3]], at(8.75), 0, 32));
  kit.add(look.isTrix ? blue : BLACK, lathed([[1.7, 25], [1.7, 25.35], [CHIMNEY, 25.4], [CHIMNEY, 28.2], [1.72, 28.25], [1.72, 28.55], [1.6, 28.6], [1.66, 29], [1.84, 29.15], [1.84, 29.5], [1.35, 29.5]], at(8.75), 0, 32));
  kit.add(DARK, rod(1.4, 0.1, 'y', at(8.75), 29.42, 0, 24));
  cover(kit, livery);
  // two safety valves on one seat. The lever on each has a rod that bends down behind it, and runs back close over the boiler into the cab.
  const metal = look.isTrix ? BLACK : GILT;
  const IN = 68.8;
  kit.add(blue, box(1.8, 0.7, 2.7, at(57.6), 24.55, 0));
  for (const z of [-0.72, 0.72]) {
    kit.add(metal, lathed([[0.42, 24.8], [0.42, 25], [0.54, 25.05], [0.54, 26.15], [0.4, 26.35], [0, 26.4]], at(57.6), z, 18));
    kit.add(look.rail, box(1.4, 0.16, 0.24, at(57.5), 26.45, z), ...bent(0.2, 0.45, [at(57.7), 26.45, z], [at(58.75), 26.45, z], [at(58.75), 25.15, z], [at(IN), 25.15, z]));
  }
  // the whistle stands between these rods, and has one of its own
  kit.add(blue, rod(0.36, 0.5, 'y', at(64.1), 24.7, 0, 14));
  kit.add(metal, lathed([[0.15, 24.8], [0.15, 25.1], [0.27, 25.2], [0.27, 25.42], [0.16, 25.5], [0.27, 25.58], [0.27, 26.2], [0, 26.35]], at(64.1), 0, 14));
  kit.add(look.rail, ...bent(0.15, 0.3, [at(64.1), 26.32, 0], [at(64.8), 26.32, 0], [at(64.8), 25.35, 0], [at(IN), 25.35, 0]));
  for (const side of SIDES) {
    wires(kit, look, side);
    const z = side * (BARREL + 0.55);
    kit.add(look.rail, rod(0.15, 54, 'x', at(40.4), 20, z, 8));
    for (const d of [14, 24.5, 36, 47.8, 58.6, 67]) kit.add(look.rail, stick(on(at(d), 19.9, side, -0.1), [at(d), 20, z], 0.12, 6));
    for (const [d, y] of [[60.6, 21.9], [54, 18.2]]) kit.add(blue, button(on(at(d), y, side, -0.15), [0, (y - AXIS) / BARREL, side * 0.9], 0.75, 0.35, 16));
  }
}

/** So many thin wires lie side by side along the boiler in a row, held by clips. In front each of them leaves the others: it turns down at a right angle, in a small bend, to what it serves. */
function wires(kit: Car, look: Look, side: Side): void {
  const [THICK, BEND] = [0.13, 0.7];
  const off = THICK / 2 + 0.1;
  // how far down the flank a place is: so many millimetres along the plates below y
  const down = (y: number, s: number): number => AXIS + BARREL * Math.sin(Math.asin((y - AXIS) / BARREL) - s / BARREL);
  const ends: [bend: number, s: number][] = [[7.3, 0], [9.2, 1.9], [11.9, 2.9], [13.9, 2.7]];
  ends.forEach(([bend, s], k) => {
    const y = 23.15 - k * 0.19;
    const path = [67.9, 56, 44, 32, 20].map((d) => on(at(d), y, side, off));
    if (!s) path.push(on(at(bend), y, side, off));
    for (let i = 0; s && i <= 6; i++) {
      const a = (i * Math.PI) / 12;
      path.push(on(at(bend + BEND * (1 - Math.sin(a))), down(y, BEND * (1 - Math.cos(a))), side, off));
    }
    for (let i = 1; s && i <= 4; i++) path.push(on(at(bend), down(y, BEND + ((s - BEND) * i) / 4), side, off));
    const last = path[path.length - 1];
    if (side < 0 && k > 1) {
      // on the left the last two go over to the pump for the air
      kit.add(look.wires, ...pipe(THICK, ...path.slice(0, -1), ...rounded(0.6, last, [at(bend), last[1] - 0.45, -6.6], [at(bend), 20.1, -7.45], [at(bend), 19.6, -7.55])));
      return;
    }
    kit.add(look.wires, ...pipe(THICK, ...path));
    const foot = on(last[0], last[1], side, -0.1);
    kit.add(look.rail, button(foot, [0, foot[1] - AXIS, foot[2]], 0.2, 0.42, 8));
  });
  for (let d = 18; d < 67; d += 5.4) kit.add(look.rail, bar(on(at(d), 23.34, side, 0.1), on(at(d), 22.4, side, 0.1), 0.24));
}

/** The cover of the sand box and the steam dome: as wide as it is round at both ends, with a lid in front, a low dome behind and a rod along either side. */
function cover(kit: Car, livery: Livery): void {
  const blue = coat(livery);
  const look = lookOf(livery);
  const ring = (inset: number): Point[] => loaf(19.4 + inset, 32 - inset, 3.3 - inset, 2.75 - inset);
  // its foot spreads on to the boiler, and its shoulder is round
  const steps: [inset: number, y: number][] = [[-0.55, 22.5], [-0.4, 23.5], [-0.12, 24.1], [0, 24.6], [0, 25.55], [0.1, 25.95], [0.34, 26.25], [0.7, 26.42]];
  for (const [i, [inset, y]] of steps.slice(1).entries()) kit.add(blue, tapered(ring(steps[i][0]), ring(inset), steps[i][1], y));
  kit.add(blue, slab(ring(0.7), 26.3, 26.43));
  // the lid of the sand box is square with a raised middle
  const lid = (d0: number, d1: number, half: number): Point[] => [[at(d1), half], [at(d0), half], [at(d0), -half], [at(d1), -half]];
  kit.add(blue, slab(lid(20.7, 25.5, 1.85), 26.35, 26.62), tapered(lid(21, 25.2, 1.55), lid(21.3, 24.9, 1.25), 26.62, 26.82));
  for (const d of [21.9, 24.3]) kit.add(blue, box(0.5, 0.2, 0.35, at(d), 26.66, 1.75), box(0.5, 0.2, 0.35, at(d), 26.66, -1.75));
  kit.add(blue, lathed([[2.35, 26.3], [2.35, 26.55], [2.1, 26.8], [1.5, 27.02], [0.8, 27.12], [0, 27.16]], at(28.7), 0, 32));
  for (const side of SIDES) {
    // the rod that works the valves reaches beyond the cover, and bends down there
    const z = side * 3.75;
    kit.add(look.rail, ...bent(0.24, 0.6, [at(23.6), 25.5, z], [at(33.6), 25.5, z], [at(33.6), 23.3, side * 3.6]));
    for (const d of [24.2, 29.6]) kit.add(look.rail, bar([at(d), 25.5, side * 3.1], [at(d), 25.5, z], 0.3), rod(0.27, 0.5, 'x', at(d), 25.5, z, 10));
    kit.add(look.rail, button([at(33.6), 24.7, side * 3.4], [0, 0, side], 0.3, 0.6, 10));
    // two valves, and from each a pipe for the sand that stands free of the boiler all the way down
    for (const [d, ...way] of [[24, [21.4, 24.75, 0.75], [20.6, 24.3, 0.75], [20.3, 23.2, 0.75], [20.2, 21, 0.7], [20.4, 18.6, 0.6], [20.9, 15, 0.45], [20.9, BOARD, 0.5]], [26.2, [27.4, 24.7, 0.75], [28.3, 24, 0.75], [30, 22.3, 0.75], [31.6, 20, 0.7], [32.2, 18, 0.6], [32.4, 15, 0.45], [32.4, BOARD, 0.5]]] as [number, ...Spot[]][]) {
      kit.add(look.rail, button([at(d), 24.75, side * 3.1], [0, 0, side], 0.42, 0.85, 12), rod(0.24, 0.8, 'y', at(d), 24.95, side * 3.8, 8));
      // beside the cover it keeps clear of that
      const free = way.map(([x, y, off]): Spot => [at(x), y, side * Math.max(Math.abs(on(0, y, side, off)[2]), 3.95)]);
      kit.add(look.rail, ...bent(0.3, 1.2, [at(d), 24.75, side * 3.9], ...free));
      // one clip holds it at the height of the lower rail
      kit.add(look.rail, stick(on(at(way[3][0]), way[3][1], side, -0.1), free[3], 0.12, 6));
    }
  }
}

/** How far along the smokebox door is at a distance from its middle: a flat ring with rivets, a round shoulder, the edge of the part that opens, which is no more than a thin bead all round, and from there a cone with a blunt tip. */
const DOOR: [r: number, d: number][] = [
  [0, 0.4], [0.22, 0.43], [0.45, 0.55], [1, 0.87], [1.8, 1.31], [2.6, 1.74], [3.3, 2.08], [3.62, 2.22], [3.64, 2.14], [3.67, 2.12], [3.71, 2.14], [3.73, 2.28],
  [4, 2.44], [4.3, 2.68], [4.65, 3.05], [4.88, 3.43], [5, 3.72],
];
const doorAt = (r: number): number => {
  const k = Math.max(1, DOOR.findIndex(([one]) => one >= r));
  const [[r0, d0], [r1, d1]] = [DOOR[k - 1], DOOR[k]];
  return d0 + ((d1 - d0) * (r - r0)) / (r1 - r0);
};

/** A very small square holder that stands upright with its opening on top. Seen from above it is turned by 45 degrees, so that one of its edges looks forwards. */
function socket(kit: Car, [x, y, z]: Spot): void {
  const [half, wall, high] = [0.24, 0.07, 0.55];
  const sides = [box(wall, high, half * 2, half - wall / 2, 0, 0), box(wall, high, half * 2, wall / 2 - half, 0, 0), box(half * 2, high, wall, 0, 0, half - wall / 2), box(half * 2, high, wall, 0, 0, wall / 2 - half), box(half * 2, 0.14, half * 2, 0, 0.07 - high / 2, 0)];
  kit.add(BLACK, ...sides.map((one) => one.rotateY(Math.PI / 4).translate(x, y, z)));
}

/** The end of the smokebox, and its door. */
function face(kit: Car, livery: Livery): void {
  const look = lookOf(livery);
  kit.add(BLACK, rod(BARREL + 0.06, 0.6, 'x', at(4), AXIS, 0, 56));
  kit.add(DOOR_BLACK, turned(DOOR.map(([r, d]): [number, number] => [r, at(d)]), AXIS, 0, 56));
  /** A spot on the door, which sticks out by so much, as somebody sees it who stands in front: `across` is to their right. */
  const spot = (across: number, up: number, out = 0): Spot => [at(doorAt(Math.hypot(across, up)) - out), AXIS + up, -across];
  const round = (a: number, r: number, out = 0): Spot => spot(r * Math.cos((a * Math.PI) / 180), r * Math.sin((a * Math.PI) / 180), out);
  for (let i = 0; i < 28; i++) kit.add(BLACK, rod(0.14, 0.24, 'x', at(3.62), AXIS + 5.48 * Math.sin((i * Math.PI) / 14), 5.48 * Math.cos((i * Math.PI) / 14), 6));
  // outside of the bead another strip follows it, from the hinges up to the top
  kit.add(DOOR_BLACK, ...pipe(0.1, ...Array.from({ length: 8 }, (_, i) => round(36 + i * 6.4, 4.42, 0.02))));
  for (const a of [38, 84, 140, 180, 222, 262, 318]) kit.add(BLACK, bar(round(a, 3.45, 0.3), round(a, 4.4, 0.3), 0.34), button(round(a, 4.05, 0), [1, 0, 0], 0.18, 0.62, 8));
  // two long hinges stand out from it, each with its bolts at the edge, and a pin goes through both
  for (const up of [1.55, -1.55]) {
    const along = [1.35, 2, 2.7, 3.4, 4.1, 4.6].map((across) => spot(across, up, 0.16));
    kit.add(BLACK, ...along.slice(1).map((to, i) => bar(along[i], to, 0.46)), button(spot(1.35, up, -0.1), [1, 0, 0], 0.23, 0.5, 10));
    for (const across of [3.35, 4.25]) kit.add(BLACK, rod(0.26, 0.95, 'y', at(doorAt(Math.hypot(across, up)) - 0.42), AXIS + up, -across, 10));
  }
  for (const across of [3.35, 4.25]) kit.add(BLACK, bar(spot(across, 1.55, 0.42), spot(across, -1.55, 0.42), 0.15));
  // above the tip a thick peg stands straight out, and a thinner one in front of it carries a small square socket
  const low = spot(0, 1.62);
  kit.add(BLACK, rod(0.27, 0.9, 'x', low[0], low[1], 0, 14), stick(low, [at(0.3), low[1], 0], 0.15, 10));
  socket(kit, [at(0.12), low[1], 0]);
  // There are two more at the top, and all of this lies level: one stick comes straight forwards out of a block, parts to the left and to the right at right angles, and both ends turn forwards again, each to a socket of its own.
  const y = AXIS + 4.5;
  const [part, tip, apart] = [at(1.95), at(1.1), 1.2];
  kit.add(BLACK, box(0.7, 0.55, 0.7, at(2.95), y, 0), stick([at(2.8), y, 0], [part, y, 0], 0.15, 10), box(0.26, 0.26, 2 * apart + 0.26, part, y, 0));
  for (const z of [-apart, apart]) {
    kit.add(BLACK, box(tip - part, 0.24, 0.24, (tip + part) / 2, y, z));
    socket(kit, [tip + 0.2, y, z]);
  }
  // a rail goes over the smokebox from side to side
  const arch = Array.from({ length: 9 }, (_, i): Spot => {
    const a = ((38 + i * 13) * Math.PI) / 180;
    return [at(5.2), AXIS + (BARREL + 0.6) * Math.sin(a), (BARREL + 0.6) * Math.cos(a)];
  });
  kit.add(look.rail, ...pipe(0.16, ...arch));
  for (const i of [0, 4, 8]) kit.add(look.rail, stick([at(5.2), AXIS + (arch[i][1] - AXIS) * 0.89, arch[i][2] * 0.89], arch[i], 0.15, 6));
  // rails to hold on to, from the barrel forwards and down past the boards, with treads on them
  for (const side of SIDES) {
    kit.add(look.rail, ...bent(0.2, 1.1, ...over(side, [at(11.5), 19, 6.55], [at(2.7), 19, 6.55], [at(2.5), BOARD, 8.9], [at(2.5), 3, 9.1])));
    for (const d of [5.5, 11]) kit.add(look.rail, stick(on(at(d), 19, side, -0.1), [at(d), 19, side * 6.55], 0.13, 6));
    for (const [y, z] of [[15.6, 8.2], [3.1, 9], [6.2, 9], [9.4, 9], [12.2, 9]]) kit.add(look.fit, box(1.6, 0.2, 1, at(2.5), y, side * z));
  }
  // its number goes round the chimney
  kit.sign(2.9, 1.15, (pen) => {
    if (!look.isTrix) pen.fill(-pen.width, pen.width, 0, pen.high, BRASS);
    const edge = look.isTrix ? 0 : 0.08;
    pen.fill(edge - pen.width, pen.width - edge, edge, pen.high - edge, look.isTrix ? '#202226' : '#25376b');
    pen.text(`${livery.number}`, 0, 0.56, 1, BRASS, 2.6);
  }, (board) => board.translate(at(8.75), 26.25, 0), CHIMNEY + 0.05);
}

/** The number on a plate of its own, in brass. */
function numbers(pen: { fill: SidePen['fill']; text: SidePen['text'] }, livery: Livery, x: number, y: number, size: number): void {
  const half = size * 1.28;
  pen.fill(x - half, x + half, y - size * 0.56, y + size * 0.56, BRASS);
  pen.fill(x - half + 0.08, x + half - 0.08, y - size * 0.47, y + size * 0.47, '#22252b');
  pen.text(`${livery.number}`, x, y, size * 0.9, '#e6c987', half * 1.8);
}

// ---------------------------------------------------------------------------
// Running boards, and what stands on them

function boards(kit: Car, livery: Livery): void {
  const blue = coat(livery);
  for (const side of SIDES) {
    kit.add(DECK, box(64.8, 0.24, 5.7, at(36.2), BOARD, side * (EDGE - 2.85)));
    kit.add(CRIMSON, box(64.8, 0.36, 0.14, at(36.2), BOARD - 0.28, side * (EDGE - 0.05)));
    // a tread in front, and the splashers' place is taken by brackets
    kit.add(blue, drawn([[5, BOARD], [8.5, BOARD], [6.6, 17.2], [5, 17.2]].map(([z, y]): Point => [side * z, y]), at(10.9), at(5.2)));
    for (const d of [6.2, 8, 9.9]) kit.add(blue, rod(0.16, 0.5, 'z', at(d), 16.6, side * 6.85, 6));
    for (const d of [31.6, 45.2, 57.6]) kit.add(CRIMSON, box(0.35, 1.3, 5, at(d), BOARD - 0.72, side * 6.6));
    // a lamp under the board over each of the drivers, a little ahead of the axle, where no rod comes in its way, and a pipe for the wires
    for (const axle of WORKS.axles) {
      const x = axle + 1.9;
      // a small white bulb: straight sides, and a round end
      const end = Array.from({ length: 7 }, (_, i): [number, number] => [0.3 * Math.sin((i * Math.PI) / 12), 12.95 - 0.3 * Math.cos((i * Math.PI) / 12)]);
      kit.lens('gear', lathed([...end, [0.3, 13.5]], x, side * 8.35, 18));
    }
    kit.add(BLACK, rod(0.09, WORKS.axles[0] - WORKS.axles[2], 'x', WORKS.axles[1] + 1.9, 13.42, side * 8.35, 6));
    // a long box in front of the cab, on the left only. On the right the casing of the firebox comes down in one sweep past the board.
    if (side < 0) kit.add(blue, box(9.6, 2.7, 4.2, at(63.6), BOARD + 1.45, side * 7.1));
    else kit.add(blue, drawn([[5, 12.6], [7.4, 12.6], [7.4, 13.8], [7.12, 15], [6.5, 16.9], [5.9, 19], [5, 19]], at(68.6), at(57)));
  }
  // over the inner cylinders they come together, a step lower
  kit.add(DECK, box(6.9, 0.24, 17.4, at(0.75), 12.95, 0));
  kit.add(CRIMSON, box(6.9, 0.3, 17.3, at(0.75), 12.7, 0), box(0.16, 1, 17.4, at(4.2), 13.3, 0));
  for (const side of SIDES) kit.add(DECK, lathed([[0.5, 13], [0.5, 13.7], [0.25, 13.9], [0.25, 14.4], [0, 14.5]], at(0.5), side * 4.6, 12));
  pumps(kit, lookOf(livery));
}

/** What is only on the left: the air pump, the heater for the water, and the pump that feeds it. */
function pumps(kit: Car, { fit }: Look): void {
  const z = -7.55;
  for (const [d, r] of [[11.9, 0.78], [13.9, 0.95]]) {
    kit.add(fit, rod(r, 2.2, 'y', at(d), 15.1, z, 18), rod(r * 1.15, 0.24, 'y', at(d), 16.3, z, 18), rod(r * 0.55, 0.7, 'y', at(d), 16.6, z, 12), rod(r, 2.2, 'y', at(d), 18, z, 18), rod(r * 1.15, 0.24, 'y', at(d), 19.1, z, 18), rod(0.3, 0.7, 'y', at(d), 19.5, z, 10));
  }
  const y = 16.2;
  kit.add(fit, turned([[0, at(16.4)], [0.9, at(16.5)], [1.45, at(16.8)], [1.45, at(29.2)], [1.72, at(29.25)], [1.72, at(30.6)], [1.3, at(30.9)], [0, at(31)]], y, z, 28));
  for (const d of [19.6, 28]) kit.add(fit, box(0.7, 2, 1.8, at(d), 14.4, z));
  kit.add(fit, lathed([[0.55, 17.2], [0.55, 18.1], [0.3, 18.2], [0.3, 18.9], [0, 19]], at(19.2), z, 12), ...pipe(0.4, [at(14.6), 17, z], [at(15.6), y, z], [at(16.8), y, z]), ...pipe(0.4, [at(30.8), y, z], [at(32.4), y, z], [at(33.6), 15.2, z]));
  // it hangs beside the board, half of it below
  const f = [at(34.3), -8.7] as const;
  kit.add(fit, lathed([[0.9, 9.2], [0.9, 13.2], [0.5, 13.4], [0.5, 14.1], [0.95, 14.2], [0.95, 16.7], [0.6, 17.1], [0.25, 17.3], [0.25, 17.9], [0, 18]], ...f, 20));
  for (const high of [9.5, 10.1, 10.7, 11.3, 11.9]) kit.add(fit, rod(1.06, 0.22, 'y', f[0], high, f[1], 20));
  const clack = on(at(36.6), 18.3, -1, -0.2);
  kit.add(GILT, button(clack, [0, 0, -1], 0.5, 0.5, 14));
  kit.add(fit, ...bent(0.3, 0.6, [at(34.3), 17.6, -8.6], [at(36.6), 17.6, -8.3], [at(36.6), 18.3, -6.1]));
}

// ---------------------------------------------------------------------------
// Cylinders

/** An outline of (distance, y) points in the engine's own frame. */
const place = (points: Point[]): Point[] => points.map(([d, y]) => [at(d), y]);

/** What is on the casing of an outer cylinder, and the valve of the inner one in front of it. */
function fittings(kit: Car, livery: Livery, side: Side): void {
  const blue = coat(livery);
  const z = side * 6.35;
  // the valve lies in a barrel under the board, which comes down to it on both sides. Its lid is a dome that stands back behind the rim, with a stub in the middle.
  const barrel = Array.from({ length: 21 }, (_, i): Point => {
    const a = ((20 - i * 11) * Math.PI) / 180;
    return [z + 1.98 * Math.cos(a), 10.5 + 1.98 * Math.sin(a)];
  });
  kit.add(blue, drawn([...barrel, [z - 2.2, 12], [z - 2.45, 12.7], [z + 2.45, 12.7], [z + 2.1, 12]], at(4), at(-1.3)));
  kit.add(blue, turned([[0, at(-3.7)], [0.28, at(-3.7)], [0.33, at(-3.6)], [0.33, at(-2.6)], [0.9, at(-2.4)], [1.4, at(-1.95)], [1.68, at(-1.3)], [1.68, at(-1)]], 10.5, z, 30));
  // a flange with rivets goes along its foot to the frame
  kit.add(blue, box(5.4, 0.3, 1.6, at(1.3), 8.45, side * 5.1), slabUp(place([[4, 10.5], [-1.2, 10.5], [-1.2, 8.4], [4, 8.4]]).reverse(), 0.5, side * 4.95));
  for (let d = -1; d < 3.9; d += 0.6) kit.add(blue, rod(0.1, 0.14, 'y', at(d), 8.66, side * 5.7, 6));
  kit.add(blue, button([at(1.4), 10.5, side * 8.3], [0, 0, side], 0.3, 0.14, 14));
  // two sockets close under the board, and a thin rod from the gear that goes into the front one
  const { rail } = lookOf(livery);
  for (const d of [5.3, 7.7]) kit.add(blue, stick([at(d), 11.9, side * 8.7], [at(d + 0.35), 12.05, side * 9.5], 0.42, 14, 0.26));
  kit.add(rail, ...bent(0.13, 0.4, [at(5.6), 12.05, side * 9.3], [at(6.6), 12.1, side * 9.6], [at(20), 12.75, side * 9.2], [at(25), 12.7, side * 7]));
  // where the casing opens, with its catch, and the plugs below that
  kit.add(blue, box(3.1, 0.07, 0.1, at(9.7), 7.3, side * 9.75), box(0.3, 0.75, 0.2, at(8.1), 7.3, side * 9.75), box(0.12, 1.5, 0.14, at(11), 9.7, side * 8.94));
  for (const d of [5.5, 10.2]) kit.add(blue, button([at(d), 5, side * 9.3], [0, -0.5, side], 0.2, 0.3, 8));
  // its cover has a ring round it, a bracket for the tail of the rod, and a plug
  kit.add(blue, button([at(3.4), 4.9, side * 6.85], [1, 0, 0], 0.3, 0.3, 12), box(0.35, 0.8, 0.26, at(3.1), 8, side * 6.85));
  // and a bar hangs under it on two brackets, to step on
  kit.add(blue, rod(0.2, 8, 'x', at(7), 2.55, side * 8, 10));
  for (const d of [5.2, 9.2]) kit.add(blue, slabUp([[at(d) - 0.28, 2.5], [at(d) + 0.28, 2.5], [at(d) + 0.5, 3.9], [at(d) - 0.5, 3.9]], 0.14, side * 7.9));
}

/** On the right the rod for reversing lies level along the boiler, in a thicker sleeve in front, and a hanger takes its movement down to the gear. There are also two oil pumps, and a valve on a bent pipe. */
function reverser(kit: Car, { fit, rail }: Look): void {
  const [y, z] = [15.9, 7.7];
  kit.add(rail, rod(0.2, 33, 'x', at(50), y, z, 12), rod(0.3, 8.4, 'x', at(30), y, z, 14), rod(0.36, 0.5, 'x', at(33.5), y, z, 14));
  for (const d of [29.6, 50]) kit.add(rail, box(0.6, 1.1, 0.8, at(d), y, z), slabUp([[at(d) - 0.4, 13.6], [at(d) + 0.4, 13.6], [at(d) + 0.22, y], [at(d) - 0.22, y]], 0.14, z));
  kit.add(rail, bar([at(25.1), 12.4, 8.2], [at(29.6), 12.9, 8.2], 0.5), rod(0.16, 1.4, 'y', at(29.6), 13.3, 8, 8));
  for (const d of [18.3, 20.6]) {
    kit.add(fit, rod(0.66, 0.24, 'y', at(d), 13.84, z, 16), rod(0.9, 0.2, 'y', at(d), 14.7, z, 18), rod(0.8, 1.5, 'y', at(d), 15.45, z, 18), lathed([[0.86, 16.15], [0.86, 16.3], [0.5, 16.45], [0.16, 16.5], [0.16, 16.7], [0, 16.75]], at(d), z, 16));
    for (const [dx, dz] of [[0.45, 0.4], [-0.45, 0.4], [0.45, -0.4], [-0.45, -0.4]]) kit.add(fit, rod(0.13, 1, 'y', at(d) + dx, 14.3, z + dz, 6));
    kit.add(fit, button([at(d), 15.7, z + 0.7], [0, 0, 1], 0.28, 0.3, 10));
  }
  const spot = on(at(37.3), 17.6, 1, 0.75);
  kit.add(rail, ...bent(0.26, 0.5, [at(38), 13.6, 7.3], [at(37.3), 14.6, 7.3], [at(37.3), 16.4, 7.1], spot), button(spot, [0, 0, 1], 0.36, 0.7, 12), stick(spot, [at(37), 17.9, 7.5], 0.14, 8));
  handwheel(kit, rail, [at(37), 17.9, 7.5], [0, 0, 1], 0.62, 0.11);
}

/** A wheel to be turned by hand, with four spokes, that looks this way: backwards or to the side. */
export function handwheel(kit: Assembly, color: Paint, [x, y, z]: Spot, [nx]: Spot, r: number, thick: number): void {
  const spot = (a: number): Spot => (nx ? [x, y + r * Math.sin(a), z + r * Math.cos(a)] : [x + r * Math.cos(a), y + r * Math.sin(a), z]);
  kit.add(color, ...pipe(thick * 2, ...Array.from({ length: 19 }, (_, i) => spot((i * Math.PI) / 9))));
  for (let i = 0; i < 4; i++) kit.add(color, stick([x, y, z], spot((i * Math.PI) / 2 + 0.5), thick * 0.9, 6));
  kit.add(color, rod(thick * 2.2, thick * 3, nx ? 'x' : 'z', x, y, z, 12));
}

function cylinders(kit: Car, livery: Livery): void {
  const blue = coat(livery);
  const look = lookOf(livery);
  const steel = paint(WORKS.colours.rods, 'bare');
  for (const side of SIDES) {
    // the large ones for low pressure are outside, each in one casing with its valve
    // round below and narrower above, where its side is hollow and spreads again to meet the board
    const round = Array.from({ length: 25 }, (_, i): Point => {
      const a = ((38 - i * 9.5) * Math.PI) / 180;
      return [6.85 + 2.98 * Math.cos(a), WORKS.bore + 2.98 * Math.sin(a)];
    });
    const wrap = [...round, [4.55, 8.9], [4.55, 13.4], [9.45, 13.4], [9.38, 12.9], [9.12, 12.3], [8.93, 11.6], [8.86, 10.8], [8.88, 10], [9, 9.1]].map(([a, y]): Point => [side * a, y]);
    const z = side * 6.85;
    kit.add(blue, drawn(wrap, at(11.3), at(3.9)));
    kit.add(blue, turned([[0, at(3)], [0.7, at(3.05)], [2, at(3.35)], [2.45, at(3.6)], [2.45, at(3.95)]], WORKS.bore, z, 32), rod(0.42, 2.6, 'x', at(1.8), WORKS.bore, z, 14));
    kit.add(CRIMSON, rod(2.2, 0.4, 'x', at(11.45), WORKS.bore, z, 28), rod(0.75, 1.4, 'x', at(12.2), WORKS.bore, z, 16), rod(1.2, 0.5, 'x', at(11.5), WORKS.spindle[1], side * 7.9, 18));
    plate(kit, side, [at(8.8), at(6.4), 9.7, 11], 9, (pen) => {
      pen.fill(0, pen.width, pen.low, pen.high, BRASS);
      pen.fill(0.12, 2.28, 9.82, 10.88, '#2a2d33');
      pen.text('J.A. MAFFEI', 1.2, 10.55, 0.36, '#e6c987', 2);
      pen.text('MÜNCHEN', 1.2, 10.1, 0.3, '#e6c987', 2);
    }, 48);
    fittings(kit, livery, side);
    // a slide bar for the crosshead, and the gear's bracket behind it
    kit.add(look.isTrix ? steel : CRIMSON, box(12.4, 0.62, 1, at(17.6), WORKS.slide, z));
    // that is one plate: under the board it reaches back like a wing, and in the middle a leg comes down to the bar, with a round-cornered opening where it forks
    const arm: Point[] = [[10.8, 13.2], [30.3, 13.2], [30.3, 11.7], [32, 10.8], [32.1, 10.2], [31.4, 9.6], [31.2, 10.1], [28.8, 10.8], [27.1, 11.7], [26.2, 11.8], [26.2, 10.4], [25.9, 9.6], [24.6, 9], [24.1, 8.1], [22.9, 8.1], [22.8, 9], [21.6, 10.8], [20.2, 12], [10.8, 12.6]];
    const fork: Point[] = [[22.8, 11.9], [23.2, 12.1], [24.8, 12.1], [25, 11.8], [24.5, 10.7], [24.1, 10.3], [23.6, 10.3], [23.4, 10.6]];
    kit.add(look.gear, pierced(place(arm).reverse(), [place(fork)], 0.3, side * 6.9));
    for (const [d, y] of [[29.7, 12.4], [25.7, 10.3], [31.5, 10.5]]) kit.add(look.gear, rod(0.3, 0.2, 'z', at(d), y, side * 7.28, 12));
    kit.add(look.gear, box(0.8, 1.6, 4, at(26.6), 11.9, side * 5), box(1.5, 1, 1.4, at(26.5), 11.2, side * 7.6), box(2.4, 0.9, 0.5, at(26.4), 10, side * 8.15));
    // what lifts the rod in the link when the driver reverses, and the long rod to the cab
    kit.add(steel, bar([at(25.1), 12.4, side * 8.2], [at(24.9), 10.2, side * 8.2], 0.28));
    if (side > 0) reverser(kit, look);
  }
  // the inner ones, for high pressure, lie between the barrels and further forward: covers for their piston rods stick out, one higher than the other
  kit.add(blue, slabUp(place([[4, 12.6], [-1.3, 12.6], [-1.3, 8.3], [4, 8.3]]).reverse(), 4.5));
  // to either side of them a plate slopes down to the deck
  for (const side of SIDES) kit.add(blue, slabUp(place([[-1.2, 9.9], [-3.6, 8.3], [-1.2, 8.3]]), 0.8, side * 3.7));
  kit.add(blue, box(0.24, 0.2, 8.4, at(-1.4), 11.45, 0));
  for (const z of [-3.1, 3.1]) kit.add(blue, box(0.24, 0.9, 0.55, at(-1.4), 12, z), rod(0.17, 1.1, 'y', at(-1.5), 12, z, 8));
  for (let z = -4; z <= 4; z += 0.8) kit.add(blue, rod(0.1, 0.14, 'x', at(-1.36), 11.75, z, 6));
  const { axle, out, slope, above: [right, left] } = WORKS.inner!;
  for (const [z, above] of [[out, right], [-out, left]]) {
    // all that belongs to one of them is made level, and then tilted about the axle that it points at
    const [x0, y] = [WORKS.axles[axle], WORKS.wheel + above];
    const add = (coating: Paint, ...parts: THREE.BufferGeometry[]): void => void kit.add(coating, ...parts.map((g) => g.translate(-x0, -y, 0).rotateZ(slope).translate(x0, y, 0)));
    // behind it each has a gland for the rod, and over that a bar for the crosshead to slide on
    add(blue, rod(1.2, 0.5, 'x', at(4.2), y, z, 20), rod(0.62, 0.9, 'x', at(4.7), y, z, 14));
    add(steel, box(12.2, 0.42, 1, at(10), y + 1.15, z), box(0.5, 0.5, 1, at(4.1), y + 1.15, z));
    const hangs = y + (at(15.8) - x0) * Math.tan(slope) + 1.3;
    kit.add(BLACK, box(0.6, 13 - hangs, 0.9, at(15.8), (hangs + 13) / 2, z));
    add(blue, rod(1.15, 0.7, 'x', at(-1.6), y, z, 22));
    // each is a long tube on a neck that is turned like a vase, and has a cap
    add(look.fit, turned([[0, at(-6.95)], [0.3, at(-6.95)], [0.4, at(-6.8)], [0.4, at(-6.5)], [0.33, at(-6.4)], [0.33, at(-3.5)], [0.52, at(-3.4)], [0.52, at(-3.1)], [0.34, at(-2.95)], [0.4, at(-2.6)], [0.72, at(-2.2)], [0.72, at(-1.9)]], y, z, 18));
    for (let i = 0; i < 8; i++) add(blue, rod(0.1, 0.16, 'x', at(-2), y + 0.95 * Math.sin((i * Math.PI) / 4), z + 0.95 * Math.cos((i * Math.PI) / 4), 6));
  }
}

// ---------------------------------------------------------------------------
// Frame

/** A spring of straight steel plates, one under the other, each of them shorter than the one above it. */
const leaves = (x: number, y: number, z: number, long: number, half = 0.42): THREE.BufferGeometry[] =>
  Array.from({ length: 5 }, (_, k) => box(long * (1 - k * 0.17), 0.18, half * 2, x, y - k * 0.21, z)).concat(box(long * 0.3, 0.9, half * 1.8, x, y - 0.42, z));

/** The frame is cut out of thick plate, with the axles in the middle of its height, and one can look through it between the wheels. */
function frame(kit: Car): void {
  const gaps: [number, number][] = [[13.4, 21.6], [28, 35.2], [41.6, 48.9], [55.2, 59.4]];
  const windows = gaps.map(([d0, d1]) => place([[d0, 5.6], [d1, 5.6], [d1, 7.6], [d0, 7.6]]).reverse());
  const long: Point[] = [[4, 8.7], [72, 8.7], [72, 7.3], [62, 7.1], [60.4, 4.5], [14, 4.5], [11, 5.6], [5, 5.6], [4, 7]];
  for (const side of SIDES) {
    kit.add(CRIMSON, pierced(place(long).reverse(), windows, 0.3, side * 3.2));
    // in front the plate goes over the first wheels in an arch, and a strip stands out all along that to keep their water off
    const arch = (r: number): Point[] => Array.from({ length: 15 }, (_, i): Point => {
      const a = ((22 + i * 9) * Math.PI) / 180;
      return [r * Math.cos(a), 3.09 + r * Math.sin(a)];
    });
    kit.add(CRIMSON, pierced(place([[4.2, 9], [4.2, 4.7], ...arch(4.2), [-4.9, 5.5], [-7, 5.9], [-7, 8.1], [-3, 8.4]]), [], 0.3, side * 3.6));
    kit.add(CRIMSON, ...strip(place(arch(4.25).slice(1, -1)), 0.18, side * 3.6, side * 5.9));
    for (const d of [2.6, 3.1, 3.6]) kit.add(CRIMSON, rod(0.11, 0.14, 'z', at(d), 7.9, side * 3.95, 6));
    for (const x of WORKS.axles) {
      // each axle turns in a box that can go up and down in the frame
      kit.add(CRIMSON, box(2.5, 2.9, 0.9, x, WORKS.wheel, side * 3.4), box(0.45, 4.4, 1, x - 1.5, WORKS.wheel, side * 3.4), box(0.45, 4.4, 1, x + 1.5, WORKS.wheel, side * 3.4));
      // its spring hangs below, held in the middle by a clasp, and its ends pull at brackets on the frame
      const z = side * 3.7;
      kit.add(CRIMSON, ...leaves(x, 3.2, z, 6.6), box(0.7, 1.5, 1, x, 2.75, z), rod(0.22, 2.2, 'y', x, 4.2, z, 8));
      for (const off of [-3.1, 3.1]) kit.add(CRIMSON, rod(0.16, 1.9, 'y', x + off, 3.9, z, 8), rod(0.27, 0.25, 'y', x + off, 2.98, z, 8), box(0.65, 0.7, 0.7, x + off, 4.75, side * 3.55));
      // behind each wheel hangs a brake: a lever from a pin on the frame, and a shoe that is as round as the tyre. A pipe brings sand down beside it.
      const round = (r: number): Point[] => [200, 206, 212, 218, 224].map((deg): Point => [x + r * Math.cos((deg * Math.PI) / 180), WORKS.wheel + r * Math.sin((deg * Math.PI) / 180)]);
      const near = side * 5;
      kit.add(CRIMSON, slabUp([...round(6.75), ...round(7.25).reverse()], 0.42, near));
      kit.add(CRIMSON, slabUp([[x - 7.1, 4.9], [x - 6.95, 2.6], [x - 6.5, 1.2], [x - 5.9, 1.2], [x - 5.6, 1.9], [x - 6.3, 3.6], [x - 6.5, 4.9]], 0.22, near));
      for (const [dx, y] of [[-6.8, 4.9], [-6.25, 2.8], [-6.2, 1.4]]) kit.add(CRIMSON, rod(0.32, 0.9, 'z', x + dx, y, near, 10));
      kit.add(CRIMSON, rod(0.2, 2, 'z', x - 6.8, 4.9, side * 4.2, 8), ...bent(0.13, 0.6, [x - 6.8, 4.6, side * 4.4], [x - 6.8, 1.9, side * 4.4], [x - 5.2, 0.7, side * 4.5]));
    }
  }
  for (const x of WORKS.axles.slice(1)) kit.add(AXLE, rod(0.85, 9.4, 'z', x, WORKS.wheel, 0, 18));
  // the bars of the inner crossheads end at a plate across
  kit.add(BLACK, box(0.5, 1, 14.2, at(15.8), 12.8, 0));
  // what holds both halves together, and carries the boiler. In front the inner rods go through between two walls.
  for (const side of SIDES) kit.add(M.dark, box(7.2, 6.4, 1.5, at(7.6), 10, side * 3.95));
  kit.add(M.dark, box(7.2, 0.9, 9.4, at(7.6), 12.75, 0));
  for (const d of [31.6, 45.2, 60]) kit.add(M.dark, box(0.5, 6.2, 6.6, at(d), 10, 0));
  // behind the last drivers is the ash pan, of two trapezes with their narrow sides together: the upper one is the funnel under the grate, and the lower one stands on its wide side
  kit.add(BLACK, slabUp(place([[60.3, 6.4], [60.3, 7], [66, 9], [70.9, 9.7], [70.9, 6.6], [70.2, 5.3], [61.4, 5.3]]).reverse(), 6.9));
  kit.add(BLACK, slabUp(place([[61.4, 5.34], [70.2, 5.34], [70.9, 2.6], [60.7, 2.6]]).reverse(), 6.9), box(9.2, 0.2, 14.2, at(65.8), 5.32, 0));
  for (const side of SIDES) {
    // a flap with its handle, and below it a long rod from the last brake to the one behind
    kit.add(BLACK, box(2.6, 1.5, 0.2, at(65.6), 4, side * 6.95), ...bent(0.14, 0.2, [at(64.8), 4.2, side * 6.95], [at(64.8), 4.2, side * 7.3], [at(66.4), 4.2, side * 7.3], [at(66.4), 4.2, side * 6.95]));
    kit.add(CRIMSON, stick([at(58.9), 1.75, side * 5], [at(71.3), 2.7, side * 5], 0.15, 8), slabUp(place([[70.6, 8], [72.2, 8], [72, 2.2], [71, 2.2]]).reverse(), 0.3, side * 5));
  }
}

/** Pipes and valves in front of the cab and under its floor. */
function underCab(kit: Car, side: Side, rail: Paint, low: Paint): void {
  const z = side * 8.6;
  // a valve on a long spindle stands in front of the two pipes, on a round flange over the ash pan
  const [v, w] = [at(64.3), side * 8.05];
  kit.add(rail, rod(0.17, 6.6, 'y', v, 10.3, w, 10), rod(0.4, 0.9, 'y', v, 12.4, w, 12), rod(0.5, 0.2, 'y', v, 11.9, w, 12), rod(0.34, 0.7, 'y', v, 10.4, w, 12), rod(0.46, 0.18, 'y', v, 10, w, 12), rod(0.26, 0.5, 'y', v, 8.6, w, 10));
  kit.add(rail, rod(0.95, 0.24, 'y', v, 7.1, w, 24), rod(0.55, 0.3, 'y', v, 7.35, w, 16), rod(0.3, 1.5, 'z', v, 6.9, side * 7.5, 10), button([v, 10.4, w + side * 0.3], [0, 0, side], 0.3, 0.3, 10));
  // the injector: a body with nuts at both ends that lies along the two pipes, with three more that go up through the floor
  const cone: [number, number][] = [[0, at(73.4)], [0.5, at(73.4)], [0.5, at(73.9)], [0.66, at(73.95)], [0.66, at(74.5)], [0.48, at(74.6)], [0.56, at(76.4)], [0.74, at(76.5)], [0.74, at(77)], [0.5, at(77.1)], [0.5, at(77.7)], [0, at(77.7)]];
  kit.add(low, turned(cone, 6.75, z, 16));
  for (const [d, r] of [[74.3, 0.2], [75.5, 0.26], [76.75, 0.2]]) kit.add(low, rod(r, 2.9, 'y', at(d), 8.35, z, 10), rod(r + 0.16, 0.36, 'y', at(d), 7.6, z, 10), rod(r + 0.14, 0.2, 'y', at(d), 9.2, z, 10));
  kit.add(low, button([at(75.5), 7.9, z + side * 0.2], [0, 0, side], 0.34, 0.4, 12));
  // what it spills runs out of a pipe that bends down and back, and another goes on below to the tender
  kit.add(low, ...bent(0.26, 0.9, [at(75.6), 6.5, z], [at(75.6), 4.3, z], [at(78.6), 4.1, z], [at(79.2), 3, z]));
  kit.add(low, ...bent(0.24, 0.8, [at(73.7), 6.5, z], [at(73.7), 5.3, side * 8.1], [at(82.6), 5.3, side * 8.1]), rod(0.12, 4.4, 'y', at(81), 7.4, side * 8.1, 8), rod(0.12, 4.4, 'y', at(78.4), 7.4, side * 8.1, 8));
  // a bracket with a slot in it hangs from the edge of the floor
  const [half, x] = [0.9, at(70.9)];
  const edge: Point[] = [[x - half, 9.5], [x - half * 0.62, 5.5], [x + half * 0.62, 5.5], [x + half, 9.5]];
  kit.add(low, pierced(edge, [[[x - 0.34, 8.9], [x - 0.22, 7], [x + 0.22, 7], [x + 0.34, 8.9]]], 0.13, side * 9.05), box(1.5, 0.5, 0.7, x, 5.5, side * 8.85));
  // from its foot a thin shaft goes forwards to the middle of the last driving wheel, for the gauge that shows the speed, and two lugs hold it to the ash pan
  if (side > 0) {
    const end: Spot = [at(52.05), WORKS.wheel, 7.6];
    kit.add(low, stick([x, 5.6, 8.9], end, 0.1, 8), rod(0.34, 0.36, 'z', ...end, 12), rod(0.2, 1.7, 'z', end[0], end[1], 6.8, 10));
  }
  // a rail under the ash pan for the rod that opens it
  kit.add(low, rod(0.13, 8.6, 'x', at(66), 1.95, side * 6.6, 8), ...[62, 66, 70].map((d) => bar([at(d), 2.7, side * 6.6], [at(d - 0.4), 1.95, side * 6.6], 0.22)));
}

function apron(kit: Car, livery: Livery): void {
  kit.add(coat(livery), slabUp(place([[56.4, 13.4], [56.4, 12.3], [57.6, 11.1], [58.6, 9.4], [59.1, 7.6], [59.1, 6.5], [60.3, 6.6], [66, 8.3], [68.6, 9], [68.6, 13.4]]), 7.4));
  for (const side of SIDES) {
    // two pipes come out from under the board, bend down in front of the cab, and sweep back under it. What is below their nuts has the colour of the frame.
    const { low, rail } = lookOf(livery);
    for (const [n, y, nut] of [[0, 6.4, 9.7], [0.75, 7.1, 10.8]]) {
      const [x, z] = [at(66.1 + n), side * 8.6];
      kit.add(rail, ...bent(0.28, 1, [at(62), 12.9 + n * 0.45, z], [x, 12.9 + n * 0.45, z], [x, nut, z]));
      kit.add(low, rod(0.3, 0.6, 'y', x, nut, z, 10), ...bent(0.36, 1.8 - n * 0.6, [x, nut, z], [x, y, z], [at(81.2), y, z]));
    }
    // a thinner one runs along under the edge of the board, held by clips
    kit.add(rail, rod(0.13, 26, 'x', at(51), 12.95, side * 9.05, 8));
    for (const d of [39, 45.2, 51.4, 57.6, 63.6]) kit.add(rail, box(0.34, 0.85, 0.34, at(d), 13.1, side * 9.05));
    underCab(kit, side, rail, low);
    for (const d of [63, 65]) kit.add(rail, box(0.3, 1.2, 0.4, at(d), 13.2, side * 8.6));
    for (const d of [71, 76]) kit.add(low, rod(0.16, 3.4, 'y', at(d), 8.1, side * 8.6, 8));
  }
}

/** The beam with its buffers, the deck over it, and the lamps. */
function front(kit: Car, livery: Livery): void {
  const beam = at(-7.1);
  kit.add(CRIMSON, box(0.5, 2, 17.6, beam - 0.25, 6.9, 0));
  kit.add(DECK, box(5.4, 0.22, 17, at(-4.5), 8.15, 0));
  kit.add(CRIMSON, box(5.2, 0.5, 0.3, at(-4.5), 7.8, 8.3), box(5.2, 0.5, 0.3, at(-4.5), 7.8, -8.3));
  buffers(kit, beam, 1, 4.1);
  for (const side of SIDES) {
    lantern(kit, 'head', [at(-6.1), 10.3, side * 6], 1, lookOf(livery));
    // rods that show how wide the engine is
    kit.add(DECK, rod(0.14, 8.8, 'y', at(-6.9), 9.4, side * 8.4, 6, 0.1), rod(0.26, 0.5, 'y', at(-6.9), 14, side * 8.4, 8));
    kit.add(BLACK, box(0.3, 4.4, 0.3, at(-6.9), 4.9, side * 8.95), box(1.5, 0.22, 1.5, at(-6.9), 5.4, side * 8.7), box(1.5, 0.22, 1.5, at(-6.9), 2.8, side * 8.7));
  }
}

/** A pair of buffers on a beam whose face is at x, the one flat and the other domed, and the hook between them. */
function buffers(kit: Car, x: number, end: Side, long: number): void {
  const y = 6.56;
  for (const side of SIDES) {
    const z = side * 5.47;
    kit.add(CRIMSON, stick([x, y, z], [x + end * long * 0.55, y, z], 0.95, 18, 0.62), rod(0.44, long * 0.5, 'x', x + end * long * 0.68, y, z, 14));
    // seen from the train the left one is flat and the right one a little domed, so that a flat one always meets a domed one
    const flat = side * end < 0;
    const face: [r: number, off: number][] = flat ? [[0, 0], [1.4, 0], [1.45, 0.05]] : [[0, 0], [0.4, 0.02], [0.8, 0.08], [1.15, 0.17], [1.38, 0.26], [1.45, 0.32]];
    const plate: [number, number][] = [...face, [1.45, 0.42], [0.9, 0.55], [0.5, 0.7], [0, 0.7]].map(([r, off]) => [r, long - off]);
    const line = plate.map(([r, off]): [number, number] => [r, x + end * off]);
    kit.add(M.steel, turned(end > 0 ? line : line.reverse(), y, z, 32));
    kit.add(CRIMSON, box(0.3, 2.3, 2.3, x + end * 0.1, y, z));
    for (const [dy, dz] of [[0.9, 0.9], [0.9, -0.9], [-0.9, 0.9], [-0.9, -0.9]]) kit.add(CRIMSON, rod(0.16, 0.2, 'x', x + end * 0.3, y + dy, z + dz, 6));
    // hoses hang beside the hook
    kit.add(CRIMSON, ...pipe(0.34, [x - end * 0.1, 6.3, side * 3.2], [x + end * 1.1, 6, side * 3.3], [x + end * 1.3, 4.6, side * 3.2], [x + end * 0.6, 3.9, side * 2.9]));
  }
  const links: Spot[] = [[1.5, 6.4, 0], [1.9, 5.2, 0], [1.7, 3.4, 0]].map(([d, high, z]): Spot => [x + end * d, high, z]);
  kit.add(M.steel, box(1.8, 0.7, 0.5, x + end * 0.8, 6.6, 0), box(0.4, 1.1, 0.5, x + end * 1.6, 7, 0), ...pipe(0.42, ...links), rod(0.3, 1.4, 'z', x + end * 1.9, 5, 0, 8));
  for (const z of [-0.42, 0.42]) kit.add(M.steel, bar([x + end * 1.7, 3.5, z], [x + end * 1.6, 1.9, z], 0.2));
  kit.add(M.steel, rod(0.24, 1.1, 'z', x + end * 1.7, 3.45, 0, 8), bar([x + end * 1.6, 1.9, -0.5], [x + end * 1.6, 1.9, 0.5], 0.22));
}

/**
 * An oil lamp, the same in front and behind: a black drum with a rim round its
 * glass, on a stand whose foot is 2 below the middle, with a chimney on top and
 * a wire over that to carry it by, which is hooked into the drum on both sides.
 * It shows red when it is at the end of the train.
 */
function lantern(kit: Car, name: 'head' | 'rear-head', [x, y, z]: Spot, end: Side, { lamps }: Look): void {
  const back = x - end * 0.55;
  kit.add(BLACK, rod(0.95, 1.3, 'x', back, y, z, 24), box(1.3, 1, 1.7, back, y - 0.75, z), box(0.9, 0.6, 1.1, back, y - 1.45, z), box(1.5, 0.3, 1.9, back, y - 1.85, z));
  kit.add(lamps === GILT ? GILT : BLACK, rod(0.42, 0.8, 'y', back, y + 1.15, z, 14), rod(0.52, 0.16, 'y', back, y + 1.35, z, 14), rod(0.3, 0.2, 'y', back, y + 1.62, z, 12));
  const ring: [number, number][] = [[0.76, x + end * 0.34], [1.02, x + end * 0.34], [1.06, x + end * 0.22], [1.06, x + end * 0.02], [0.95, x]];
  kit.add(lamps, turned(end > 0 ? ring : ring.reverse(), y, z, 26));
  const wire: Spot[] = [[back, y + 0.45, z - 0.72], ...Array.from({ length: 9 }, (_, i): Spot => [back, y + 1.75 + 0.72 * Math.sin((Math.PI * i) / 8), z - 0.72 * Math.cos((Math.PI * i) / 8)]), [back, y + 0.45, z + 0.72]];
  kit.add(lamps, ...pipe(0.15, ...wire));
  const glass = (off: number): THREE.BufferGeometry => rod(0.8, 0.16, 'x', x + end * (0.2 + off), y, z, 24);
  kit.lens(name, glass(0));
  kit.lens(name === 'head' ? 'tail' : 'rear-tail', glass(0.05), true);
}

// ---------------------------------------------------------------------------
// Cab

/** Its roof, from eaves to eaves. */
const ROOF: Point[] = arched(CAB + 0.25, 22.6, 3.6);

/** An outline of (z, y) points: a rectangle with round corners. */
const rounding = (z0: number, z1: number, y0: number, y1: number, r: number): Point[] =>
  [[z1 - r, y1 - r, 0], [z0 + r, y1 - r, 90], [z0 + r, y0 + r, 180], [z1 - r, y0 + r, 270]].flatMap(([z, y, from]) =>
    Array.from({ length: 6 }, (_, i): Point => {
      const a = ((from + i * 18) * Math.PI) / 180;
      return [z + r * Math.cos(a), y + r * Math.sin(a)];
    }));

/** The rear wall of the boiler with all that the two men on the engine look at. */
function hearth(kit: Car): void {
  const IRON = paint('#2c2d31', 'bare');
  const COPPER = paint('#b87440', 'bare');
  const WOOD = paint('#8a5f38');
  const wall = at(69.6);
  /** So far behind the wall. */
  const out = (off: number): number => wall - off;
  // it is straight below and round above, as the boiler is
  const top = Array.from({ length: 19 }, (_, i): Point => {
    const a = ((-8 + i * 10.9) * Math.PI) / 180;
    return [5.5 * Math.cos(a), AXIS + 5.5 * Math.sin(a)];
  });
  const hole = rounding(-1.35, 1.35, 13.35, 15.25, 0.45);
  kit.add(IRON, drawn([...top, [-5, 9.9], [5, 9.9]], wall, at(68.4)));
  for (let i = 0; i < 20; i++) kit.add(IRON, rod(0.09, 0.14, 'x', out(0.05), top[0][1] + (i % 10) * 0.9 - 7.6, (i < 10 ? -1 : 1) * 4.75, 6));
  // The fire hole is a rectangle with round corners, in a frame. Two doors slide to either side of it between two rails; each has slots for the air, and a lever like the letter A.
  kit.add(IRON, drawn(rounding(-1.75, 1.75, 12.95, 15.65, 0.7), out(0.3), wall, [hole]));
  kit.lens('fire', drawn(hole, out(0.1), wall + 0.05));
  kit.add(IRON, box(0.34, 0.24, 8.4, out(0.2), 16, 0), box(0.34, 0.24, 8.4, out(0.2), 12.6, 0), box(0.5, 0.3, 3, out(0.3), 15.95, 0));
  for (const side of SIDES) {
    const z = side * 2.95;
    kit.add(DECK, box(0.24, 2.9, 2.2, out(0.2), 14.3, z));
    for (let i = 0; i < 6; i++) kit.add(BLACK, box(0.1, 0.62, 0.17, out(0.34), 15.05, z + (i - 2.5) * 0.31));
    const [peak, low] = [out(0.75), out(0.6)];
    kit.add(M.steel, stick([out(0.3), 16.3, z + 0.75], [peak, 14.3, z - 0.1], 0.09, 6), stick([peak, 14.5, z - 0.05], [low, 12.5, z - 0.85], 0.08, 6), stick([peak, 14.5, z - 0.05], [low, 12.5, z + 0.75], 0.08, 6), stick([low, 12.5, z - 0.85], [low, 12.5, z + 0.75], 0.08, 6), box(0.7, 0.14, 0.14, out(0.35), 12.5, z));
  }
  // a plug for washing out the boiler
  kit.add(M.steel, rod(0.34, 0.2, 'x', out(0.1), 11.5, 0, 18), rod(0.16, 0.34, 'x', out(0.15), 11.5, 0, 10));
  // two glasses in brass cases show how high the water is, and from each a copper pipe goes to the left and down to the floor
  for (const [k, z] of [-1.7, -0.35].entries()) {
    kit.add(GILT, box(0.4, 2.3, 0.6, out(0.5), 18.7, z), box(0.7, 0.3, 0.3, out(0.3), 19.7, z), box(0.7, 0.3, 0.3, out(0.3), 17.7, z));
    kit.add(paint('#dfe4d8'), box(0.1, 1.7, 0.24, out(0.72), 18.75, z));
    kit.add(COPPER, ...bent(0.15, 0.35, [out(0.45), 17.6, z], [out(0.45), 16.55 + k * 0.2, z], [out(0.45), 16.55 + k * 0.2, -4.35 - k * 0.2], [out(0.45), 10.1, -4.35 - k * 0.2]));
  }
  kit.add(IRON, box(0.5, 0.6, 1.4, out(0.5), 11.9, -4.45), box(0.5, 0.2, 0.9, out(0.3), 15, -4.45));
  // gauges in a row under the roof, white with a black rim and a hand
  for (const z of [-4, -3, -2, 2.4, 3.3, 4.3]) {
    const y = 21.35 - 0.055 * z * z;
    kit.add(BLACK, rod(0.5, 0.35, 'x', out(0.45), y, z, 18), rod(0.12, 0.6, 'x', out(0.15), y, z, 8));
    kit.add(paint('#e8e6da'), rod(0.41, 0.06, 'x', out(0.64), y, z, 18));
    kit.add(BLACK, bar([out(0.68), y - 0.05, z], [out(0.68), y + 0.27, z + 0.17], 0.06));
  }
  // a row of valves with red wheels, on a pipe that goes over the wall from side to side, and thicker ones that come down on both sides
  kit.add(IRON, rod(0.28, 7, 'z', out(0.45), 20.15, 0, 12), ...[-3.2, 0.9, 3.2].map((z) => rod(0.34, 0.8, 'x', out(0.35), 20.15, z, 10)));
  for (const [y, z, r] of [[19, -2.85, 0.42], [19.2, 2.7, 0.42], [18.9, 4.1, 0.42], [20.15, 0.9, 0.5], [16.9, -5.55, 0.5], [17, 5.4, 0.48]]) {
    kit.add(IRON, rod(0.16, 1, 'x', out(0.3), y, z, 8));
    handwheel(kit, CRIMSON, [out(0.85), y, z], [-1, 0, 0], r, 0.09);
  }
  kit.add(GILT, rod(0.3, 0.9, 'z', out(0.5), 18.7, 1.5, 12), rod(0.2, 1, 'y', out(0.5), 18.7, 1.5, 10), rod(0.14, 0.9, 'x', out(0.2), 18.7, 1.5, 8));
  for (const side of SIDES) kit.add(IRON, ...bent(0.34, 0.8, [out(0.4), 20.15, side * 3.4], [out(0.4), 18.3, side * 3.5], [out(0.4), 17.6, side * 5], [out(0.4), 10, side * 5.2]));
  kit.add(COPPER, ...bent(0.13, 0.35, [out(0.5), 18.5, 1.5], [out(0.5), 16.6, 1.6], [out(0.5), 16.6, 4.55], [out(0.5), 10.1, 4.55]), ...bent(0.13, 0.35, [out(0.5), 19.5, 3.2], [out(0.55), 17.5, 2.2], [out(0.55), 17.3, 4.8], [out(0.5), 10.1, 4.8]));
  // the driver's place is on the right: the large red wheel that reverses the engine, on a column, and the handle of the brake over it
  const [x, z] = [at(71.5), 7.15];
  kit.add(IRON, box(0.8, 4.8, 0.7, x + 0.9, 12.1, z), rod(0.3, 2, 'x', x + 0.9, 14.6, z, 12), rod(0.45, 1.2, 'y', x + 0.8, 16.5, z, 12), stick([x + 0.8, 17.1, z], [x + 0.1, 17.3, z - 0.9], 0.11, 6), rod(0.25, 2, 'y', x + 0.8, 15.4, z, 10));
  handwheel(kit, CRIMSON, [x, 14.6, z], [-1, 0, 0], 1.5, 0.15);
  kit.add(IRON, stick([x, 15.5, z + 1.15], [x - 0.7, 15.5, z + 1.15], 0.11, 6));
  // a seat on a post on either side
  for (const side of SIDES) {
    const seat: Spot = [at(75.8), 13.1, side * 7.3];
    kit.add(WOOD, rod(1.15, 0.26, 'y', ...seat, 22)).add(IRON, rod(0.2, 3, 'y', seat[0], 11.6, seat[2], 10), rod(0.5, 0.2, 'y', seat[0], 12.9, seat[2], 12));
  }
}

/** The same wall by itself, for the cabs of other engines: where it stands, and the axis and the size of its boiler. */
export function backhead(): { body: THREE.Group; wall: number; axis: number; r: number } {
  const kit = new Car();
  hearth(kit);
  return { body: kit.body(), wall: at(69.6), axis: AXIS, r: 5.5 };
}

function cab(kit: Car, livery: Livery): void {
  const blue = coat(livery);
  const look = lookOf(livery);
  const hole = (d0: number, d1: number, y0: number, y1: number): Point[] => {
    const r = 0.45;
    return place([[d1 - r, y0], [d1, y0 + r], [d1, y1 - r], [d1 - r, y1], [d0 + r, y1], [d0, y1 - r], [d0, y0 + r], [d0 + r, y0]]);
  };
  const side2: Point[] = [[68.5, 22.8], [68.5, 9.9], [79.5, 9.9], [79.5, 22.8]];
  for (const side of SIDES) {
    // a window with a frame for its panes, which are too clear to be seen, and an open one behind it
    kit.add(blue, pierced(place(side2).reverse(), [hole(70.1, 74, 18, 21.7), hole(75, 78.9, 17.6, 22.1)], 0.14, side * (CAB - 0.14)));
    kit.add(blue, box(0.16, 3.8, 0.12, at(72.05), 19.85, side * (CAB - 0.14)), box(4, 0.14, 0.12, at(72.05), 18.1, side * (CAB - 0.14)));
    kit.add(blue, box(11.2, 0.5, 0.3, at(74), 22.5, side * (CAB - 0.05)));
    kit.add(blue, slabUp(place([[79.2, 17.2], [79.2, 10], [83.4, 10], [83.4, 17.2]]), 0.18, side * (CAB - 0.34)), box(11, 0.2, 0.2, at(74), 17.1, side * (CAB + 0.04)));
    kit.add(CRIMSON, box(15, 0.5, 0.4, at(76), 9.7, side * (CAB - 0.1)));
    // the name and the number are on thin plates of their own
    const ground = look.isTrix ? '#202226' : '#2b4379';
    const sign = ([d0, d1, y0, y1]: [number, number, number, number], draw: (pen: SidePen, middle: number) => void): void => {
      const thick = 0.2;
      kit.add(look.isTrix ? BLACK : GILT, box(d1 - d0, y1 - y0, thick, at((d0 + d1) / 2), (y0 + y1) / 2, side * (CAB + thick / 2)));
      plate(kit, side, [at(d1), at(d0), y0, y1], CAB + thick + 0.015, (pen) => {
        pen.fill(0, pen.width, pen.low, pen.high, look.isTrix ? ground : BRASS);
        const edge = look.isTrix ? 0 : 0.09;
        pen.fill(edge, pen.width - edge, y0 + edge, y1 - edge, ground);
        draw(pen, pen.width / 2);
      }, 40);
    };
    sign([72.7, 75.3, 14.75, 15.75], (pen, middle) => {
      if (look.isTrix) pen.fill(0, pen.width, pen.low, pen.high, '#e9e6dc');
      pen.text('BADEN', middle, 15.25, 0.66, look.isTrix ? '#2b2d33' : BRASS, 2.2);
    });
    sign([70.2, 77.8, 11.5, 13.9], (pen) => {
      // it reads from left to right on either side
      const word = (text: string, x: number, y: number, size: number, most: number): void => pen.text(text, pen.far ? pen.width - x : x, y, size, BRASS, most);
      word('IV', 1.25, 12.7, 1.7, 1.35);
      word('h', 2.4, 13, 1, 0.7);
      word(`${livery.number}`, 5, 12.7, 1.7, 3.9);
    });
    // rails beside the way in, and the steps to it
    for (const d of [79.7, 83.2]) kit.add(look.rail, bar([at(d), 9.8, side * (CAB + 0.1)], [at(d), d < 80 ? 22.2 : 17, side * (CAB + 0.1)], 0.2));
    for (const y of [3.6, 6.2]) kit.add(look.low, box(3, 0.24, 1.5, at(81.4), y, side * 8.6));
    for (const d of [80, 82.8]) kit.add(look.low, box(0.26, 6.2, 0.26, at(d), 6.7, side * 8.9));
  }
  // in front it has two windows beside the boiler, higher than wide and round at both ends, each in a ring
  const oval = (z: number, r: number): Point[] => Array.from({ length: 24 }, (_, i): Point => {
    const a = ((i + 0.5) * Math.PI) / 12;
    return [z + r * Math.cos(a), 19.8 + (Math.sin(a) > 0 ? 0.85 : -0.85) + r * Math.sin(a)];
  });
  for (const side of SIDES) {
    const z = side * 7.75;
    kit.add(blue, drawn([[side * 6.05, 9.8], [side * 9.35, 9.8], [side * 9.35, 22.6], [side * 6.05, 22.6]], at(68.72), at(68.48), [oval(z, 0.95)]), box(0.24, 2.6, 6, at(68.6), 23.4, side * 3), box(0.24, 13, 1.8, at(68.6), 16.2, side * 5.25));
    kit.add(BLACK, drawn(oval(z, 1.15), at(68.8), at(68.4), [oval(z, 0.95)]));
  }
  hearth(kit);
  // and a lamp hangs under the middle of the roof
  kit.add(BLACK, rod(1, 0.3, 'y', at(75.2), 22.5, 0, 20));
  kit.lens('cab', lathed([[0, 21.8], [0.5, 21.9], [0.75, 22.15], [0.75, 22.4], [0, 22.4]], at(75.2), 0, 18));
  kit.add(paint('#a98a5a'), box(15.4, 0.4, 18, at(76.2), 10, 0));
  kit.add(M.dark, box(13, 1.2, 7, at(77), 9, 0));
  kit.add(DECK, drawn(ROOF, at(86), at(67.5)));
  for (const [d0, d1] of [[68.2, 74.4], [77, 82.8]]) {
    kit.add(DECK, slab([[at(d1), -2.6], [at(d1), 2.6], [at(d0), 2.6], [at(d0), -2.6]], 25.9, 26.7), box(d1 - d0 + 0.5, 0.34, 5.8, at((d0 + d1) / 2), 26.85, 0));
  }
  kit.add(DECK, lathed([[0.3, 26], [0.3, 26.5], [0.5, 26.7], [0, 27.1]], at(75.6), 0, 12));
}

// ---------------------------------------------------------------------------
// Between the frames

/** A web of the cranked axle: thick, round at both ends, with its edges taken off, and standing at an angle. */
function web(angle: number, z: number): THREE.BufferGeometry {
  const [thick, edge] = [0.7, 0.1];
  const shape = new THREE.Shape(belt([0, 0, 1.38 - edge], [WORKS.crank, 0, 1.08 - edge]).map(([x, y]) => new THREE.Vector2(x, y)));
  const g = new THREE.ExtrudeGeometry(shape, { depth: thick - 2 * edge, bevelThickness: edge, bevelSize: edge, bevelSegments: 1 });
  // whoever makes it more plainly for those far off knows only solids without such edges, and has to leave this one as it is
  return new THREE.BufferGeometry().copy(toCreasedNormals(g, 0.6)).translate(0, 0, edge - thick / 2).rotateZ(angle).translate(0, 0, z);
}

/**
 * The first axle has two cranks in it, one for each of the inner cylinders,
 * which get the steam first: four rods in all drive the engine, and the outer
 * two have the second axle. Each crank is opposite to that of the wheel on its
 * side.
 */
function innards(engine: THREE.Group): void {
  const { crank, inner } = WORKS;
  const { out, rod: long } = inner!;
  const put = (name: string, draw: (kit: Assembly) => void): void => {
    const kit = new Assembly();
    draw(kit);
    const part = Object.assign(kit.mesh(), { name });
    // the rods are put in their places with every move, but the axle only turns
    if (name === 'inner-axle') part.position.set(WORKS.axles[inner!.axle], WORKS.wheel, 0);
    engine.add(part);
  };
  put('inner-axle', (kit) => {
    kit.add(AXLE, rod(0.85, 0.9, 'z', 0, 0, 0, 20));
    for (const side of SIDES) {
      const angle = side > 0 ? Math.PI : 1.5 * Math.PI;
      kit.add(AXLE, rod(0.85, 2.3, 'z', 0, 0, side * 3.65, 20), rod(1, 0.3, 'z', 0, 0, side * 4.4, 20));
      kit.add(CRIMSON, web(angle, side * (out - 0.87)), web(angle, side * (out + 0.87)));
      kit.add(AXLE, rod(0.78, 1.1, 'z', crank * Math.cos(angle), crank * Math.sin(angle), side * out, 24));
    }
  });
  const steel = paint(WORKS.colours.rods, 'bare');
  for (const side of SIDES) {
    put(`inner-main:${side}`, (kit) => {
      // the big end is a strap round the pin, held by a wedge and two bolts
      const [big, small] = [-long / 2, long / 2];
      kit.add(steel, rod(1.12, 0.86, 'z', big, 0, 0, 24), box(1.5, 1.9, 0.86, big + 0.75, 0, 0), box(0.3, 2.3, 0.5, big + 1.15, 0, 0));
      kit.add(steel, box(long - 1.6, 0.84, 0.46, 0.2, 0, 0), rod(0.66, 0.7, 'z', small, 0, 0, 18));
      kit.add(CRIMSON, box(long - 3.4, 0.42, 0.54, 0.5, 0, 0));
    });
    put(`inner-cross:${side}`, (kit) => {
      kit.add(steel, box(2, 0.5, 1.1, 0.1, 0.7, 0), box(0.9, 1.5, 0.95, 0.75, 0.1, 0), rod(0.3, 1.15, 'z', 0, 0, 0, 12));
      for (const z of [-0.47, 0.47]) kit.add(steel, box(1.2, 1.1, 0.16, 0, 0.1, z));
      kit.add(M.bright, rod(0.33, 10.6, 'x', 6.2, 0, 0, 12));
    });
  }
}

function ivh(livery: Livery): THREE.Group {
  const kit = new Car();
  boiler(kit, livery);
  face(kit, livery);
  boards(kit, livery);
  cylinders(kit, livery);
  frame(kit);
  apron(kit, livery);
  front(kit, livery);
  cab(kit, livery);
  // the driver sits on the right with a hand on the wheel, and the fireman stands in the gap of the tender with the blade of his shovel in the coal
  kit.folk((crew) => person(crew, CREW.driver, [at(75.5), 13.2, 7], 0.1, 3));
  kit.mate((crew) => person(crew, CREW.fireman, [at(81.9), 10.2, -2.9], -2.2, null));
  const engine = kit.body();
  fitRods(engine, WORKS);
  innards(engine);
  return engine;
}

// ---------------------------------------------------------------------------
// Tender

/** The same places for the tender, which has a frame of its own. */
const aft = (d: number): number => 108.5 - d;
const behind = (points: Point[]): Point[] => points.map(([d, y]) => [aft(d), y]);

/** Half the width of its tank, its two ends, and the underside, below which there is daylight down to the running gear. */
const [TANK, HEAD, TAIL, UNDER] = [9.45, 84.7, 129.7, 7.1];

/** The bunker: half its width outside and the thickness of its walls, and the height of its rim along the tender. */
const [BUNKER, WALL] = [7.2, 0.3];
const rim = (d: number): number => (d > 96 ? 22.8 : 22.8 - (96 - d) * 0.27);
/** Where it begins and ends. */
const [FORE, BACK] = [88.4, 120.7];

/** Coal as it lies in the bunker: below the rim along the walls, and heaped up in the middle. */
function heap(kit: Car): void {
  const coating = paint('#2f3033', 'stones');
  const [x0, x1, half] = [aft(BACK - WALL), aft(FORE + WALL), BUNKER - WALL];
  const high = (x: number, z: number): number => rim(aft(x)) - 0.55 + 1.5 * (1 - (z / half) ** 2) * Math.min(1, (x - x0) / 4, (x1 - x) / 4);
  const [along, across] = [30, 13];
  kit.add(coating, loft(Array.from({ length: along + 1 }, (_, i) => Array.from({ length: across + 1 }, (_, j): Spot => {
    const [x, z] = [x0 + ((x1 - x0) * i) / along, half - (2 * half * j) / across];
    return [x, high(x, z) - 0.3, z];
  }))));
  const size = 0.72;
  for (let i = 0; i < along; i++) {
    for (let j = 0; j < across; j++) {
      const stir = (n: number): number => (((i * 7 + j * 13) * n + i * j) % 17) / 17 - 0.5;
      // no lump reaches as far as the walls
      const keep = (v: number, low: number, top: number): number => Math.min(Math.max(v, low + size), top - size);
      const x = keep(x0 + ((x1 - x0) * (i + 0.5 + stir(3) * 0.8)) / along, x0, x1);
      const z = keep(-half + (2 * half * (j + 0.5 + stir(5) * 0.8)) / across, -half, half);
      const lump = new THREE.IcosahedronGeometry(size * (0.8 + stir(2) * 0.4), 0).rotateY(i + j * 2).rotateX(j).scale(1, 0.8, 1);
      kit.add(coating, lump.translate(x, high(x, z) - 0.2 + stir(11) * 0.3, z));
    }
  }
}

/** Half the width of the opening that the coal comes out of in front. */
const CHUTE = 2.3;
/** The coal slides down to the fireman between two cheeks. A few boards keep it back below, and two doors stand open beside it. */
function chute(kit: Car): void {
  const coal = paint('#2f3033', 'stones');
  const slope = behind([[89.2, 9.7], [85.9, 9.7], [85.9, 11.8], [88, 15.6], [88.9, 19.6], [89.2, 19.6]]);
  kit.add(coal, slabUp(slope, CHUTE));
  // lumps lie on all of it, the larger ones at the foot
  const way = [[85.8, 11.8], [86.9, 13.9], [88, 15.9], [88.5, 17.8], [88.9, 19.3]];
  for (let i = 0; i < 9; i++) for (let j = 0; j < 6; j++) {
    const stir = (n: number): number => (((i * 7 + j * 13) * n + i * j) % 17) / 17 - 0.5;
    const t = Math.min(Math.max((i + 0.5 + stir(3) * 0.7) / 9, 0), 0.999) * (way.length - 1);
    const [[d0, y0], [d1, y1]] = [way[Math.floor(t)], way[Math.floor(t) + 1]];
    const k = t % 1;
    const size = 0.5 + stir(2) * 0.2;
    const z = Math.min(Math.max(-CHUTE + (2 * CHUTE * (j + 0.5 + stir(5) * 0.7)) / 6, size - CHUTE), CHUTE - size);
    kit.add(coal, new THREE.IcosahedronGeometry(size, 0).rotateY(i + j * 2).rotateX(j).scale(1, 0.85, 1).translate(aft(d0 + (d1 - d0) * k), y0 + (y1 - y0) * k, z));
  }
  const wood = paint('#7d5f3e', 'bare');
  for (let k = 0; k < 2; k++) kit.add(wood, box(0.25, 0.95, 2 * CHUTE + 0.1, aft(85.6), 10.25 + k, 0));
  kit.add(BLACK, box(1.6, 0.14, 2 * CHUTE, aft(85.3), 9.8, 0), box(0.3, 0.4, 2 * CHUTE + 0.8, aft(HEAD + 0.1), 18, 0));
  for (const side of SIDES) {
    // a strip along either edge, and the door on its hinges, folded back against the tank
    kit.add(BLACK, box(0.3, 8.4, 0.36, aft(HEAD), 13.9, side * (CHUTE + 0.1)), box(0.16, 6.6, 2.1, aft(HEAD - 0.16), 14.3, side * (CHUTE + 1.45)));
    for (const y of [12, 16.6]) kit.add(BLACK, rod(0.16, 0.6, 'y', aft(HEAD - 0.2), y, side * (CHUTE + 0.35), 8), box(0.1, 0.24, 1.7, aft(HEAD - 0.28), y, side * (CHUTE + 1.3)));
    kit.add(RAIL, rod(0.08, 0.5, 'x', aft(HEAD - 0.4), 14.3, side * (CHUTE + 2.1), 6), rod(0.16, 0.12, 'x', aft(HEAD - 0.6), 14.3, side * (CHUTE + 2.1), 10));
  }
}

/** How full the tank is, from 0 to 1, and how many degrees from upright the hand of its gauge stands when it is quite full. */
const [WATER, FULL] = [0.8, 40];

/** It shows how much water there is: a hand on a pin, which a float in the tank turns, in front of a bowed scale of brass that stands on two studs. */
function gauge(kit: Car, side: Side): void {
  const [x, y, r] = [aft(109.6), 12.45, 2.1];
  const spot = (deg: number, r: number): Point => [x + r * Math.sin((deg * Math.PI) / 180), y + r * Math.cos((deg * Math.PI) / 180)];
  const bow = (r: number): Point[] => Array.from({ length: 17 }, (_, i) => spot(44 - i * 5.5, r));
  const wall = side * TANK;
  const out = (off: number): number => wall + side * off;
  kit.add(GILT, slabUp([...bow(r + 0.2), ...bow(r - 0.2).reverse()], 0.07, out(0.2)));
  for (const deg of [-30, 30]) kit.add(GILT, rod(0.13, 0.4, 'z', ...spot(deg, r), out(0.12), 10));
  for (const deg of [-FULL, -FULL / 2, 0, FULL / 2, FULL]) kit.add(DARK, stick([...spot(deg, r - 0.12), out(0.27)], [...spot(deg, r + 0.12), out(0.27)], 0.03, 4));
  // The hand grows narrower towards its tip. Whoever stands beside the tender reads the scale from left to right, so that the two sides are mirrored and show the same.
  const lean = side * FULL * (2 * WATER - 1);
  const [tip, across] = [spot(lean, r + 0.05), (lean * Math.PI) / 180];
  const beside = ([a, b]: Point, w: number): Point => [a + w * Math.cos(across), b - w * Math.sin(across)];
  kit.add(GILT, slabUp([beside([x, y], -0.2), beside([x, y], 0.2), beside(tip, 0.1), beside(tip, -0.1)], 0.05, out(0.42)));
  kit.add(GILT, rod(0.36, 0.14, 'z', x, y, out(0.07), 18), rod(0.27, 0.5, 'z', x, y, out(0.28), 16), rod(0.13, 0.14, 'z', x, y, out(0.57), 6));
}

function tank(kit: Car, livery: Livery): void {
  const blue = coat(livery);
  const flank = behind([[TAIL, UNDER], [88.5, UNDER], [88.5, 18], [121.4, 18], [121.4, 16.5], [TAIL, 16.5]]);
  const p = (d: number): number => TAIL - d; // from its rear edge forwards
  bothSides(TAIL - 88.5, UNDER, 18, 20, (pen) => {
    pen.fill(0, pen.width, pen.low, pen.high, livery.body);
    // rows of rivets
    const rivet = '#22386c';
    for (const d of [93.6, 98.6, 98.95, 104, 109.2, 114.4, 119.6, 124.8]) {
      for (let y = UNDER + 0.6; y < 16.3; y += 0.42) pen.fill(p(d) - 0.06, p(d) + 0.06, y, y + 0.12, rivet);
    }
    pen.line([[0.4, 16.35], [p(96.4), 16.35], [p(90.6), 14.6], [p(88.9), 14.6]], 0.07, rivet);
    pen.fill(p(91.9), p(90.3), 7.75, 8.25, '#cdb27a');
  }).forEach((drawing, far) => papered(kit, drawing, flank, [aft(TAIL), aft(88.5), UNDER, 18], far ? -TANK : TANK));
  kit.add(blue, slabUp(flank, TANK - 0.03));
  // in front it is narrower, beside the way to the coal
  const beside = (TANK - 0.75 - CHUTE) / 2;
  for (const side of SIDES) kit.add(blue, slabUp(behind([[88.6, 9.7], [HEAD, 9.7], [HEAD, 18], [88.6, 18]]), beside, side * (CHUTE + beside)));
  chute(kit);
  kit.add(BLACK, box(32.6, 0.1, TANK * 2 - 0.5, aft(105), 18.02, 0), box(8, 0.1, TANK * 2 - 0.5, aft(125.6), 16.52, 0));
  // the bunker stands on it, further in: four walls and no lid
  const wall = behind([[BACK, 17.9], [FORE, 17.9], [FORE, rim(FORE)], [96, rim(96)], [BACK, rim(BACK)]]);
  for (const side of SIDES) {
    kit.add(BLACK, slabUp(wall, WALL / 2, side * (BUNKER - WALL / 2)));
    kit.add(BLACK, ...pipe(0.26, [aft(BACK), rim(BACK), side * BUNKER], [aft(96), rim(96), side * BUNKER], [aft(FORE), rim(FORE), side * BUNKER]));
    for (const d of [95.8, 104, 112.4]) kit.add(BLACK, box(0.24, 4.6, 0.12, aft(d), 20.2, side * (BUNKER + 0.03)));
  }
  kit.add(BLACK, box(WALL, rim(BACK) - 17.9, BUNKER * 2, aft(BACK - WALL / 2), (rim(BACK) + 17.9) / 2, 0));
  // in the front wall there is an opening, down to where the fireman stands
  const open = rim(FORE) - 0.9;
  kit.add(BLACK, drawn([[-BUNKER, 17.9], [-CHUTE, 17.9], [-CHUTE, open], [CHUTE, open], [CHUTE, 17.9], [BUNKER, 17.9], [BUNKER, rim(FORE)], [-BUNKER, rim(FORE)]], aft(FORE + WALL), aft(FORE)));
  heap(kit);
  for (const side of SIDES) {
    gauge(kit, side);
    // A thin rail runs close above either wall on short posts. From the last of them it begins to sink, slowly at first and then more and more, in one long bow, and hooks back into the front wall of the bunker.
    const z = side * (BUNKER - 0.12);
    const top = rim(BACK) + 0.85;
    const sinking = [[96.2, 0], [94, 0.1], [92, 0.33], [90.3, 0.75], [89, 1.35], [88.1, 2.05], [87.65, 2.65], [87.5, 3.1]].map(([d, low]) => new THREE.Vector3(aft(d), top - low, z));
    const bow = new THREE.CatmullRomCurve3([new THREE.Vector3(aft(98.8), top, z), ...sinking], false, 'centripetal').getPoints(36).map(({ x, y }): Spot => [x, y, z]);
    kit.add(RAIL, ...pipe(0.17, [aft(120.3), top, z], ...bow, ...rounded(0.45, [aft(87.5), top - 3.1, z], [aft(87.5), 20, z], [aft(FORE + 0.1), 20, z])));
    kit.add(RAIL, button([aft(FORE), 20, z], [1, 0, 0], 0.24, 0.15, 10));
    for (const d of [120.3, 112, 104, 98.8, 96.2]) kit.add(RAIL, rod(0.09, top - rim(d), 'y', aft(d), (top + rim(d)) / 2, z, 8), rod(0.18, 0.3, 'x', aft(d), top, z, 10));
    // rails beside the way up in front
    kit.add(RAIL, ...pipe(0.18, [aft(85.2), 11, side * 8.6], [aft(85.2), 11, side * 9.15], [aft(85.2), 17.2, side * 9.15], [aft(85.2), 17.2, side * 8.6]));
    kit.add(BLACK, slab([[aft(128.9), 5.2], [aft(128.9), 8.8], [aft(124.9), 8.8], [aft(124.9), 5.2]].map(([x, a]): Point => [x, side * a]), 16.5, 16.9));
  }
  // an air tank lies across its rear end, over a locker
  kit.add(BLACK, box(3, 3.9, 11, aft(122.1), 18.5, 0), turnedAcross(1.35, 12.6, aft(122.3), 21.9));
  for (const side of SIDES) kit.add(RAIL, ...pipe(0.16, [aft(122.3), 21.9, side * 6.3], [aft(122.3), 21.9, side * 6.75], [aft(122.9), 21, side * 6.8], [aft(122.9), 18.6, side * 6.8], [aft(122.9), 16.6, side * 6.8]));
}

/** A drum that lies across, with its ends a little domed. */
function turnedAcross(r: number, long: number, x: number, y: number): THREE.BufferGeometry {
  const half = long / 2;
  return turned([[0, half], [r * 0.6, half - 0.08], [r * 0.9, half - 0.3], [r, half - 0.6], [r, 0.6 - half], [r * 0.9, 0.3 - half], [r * 0.6, 0.08 - half], [0, -half]], 0, 0, 28).rotateY(-Math.PI / 2).translate(x, y, 0);
}

/** The beams that carry the tank lie close under it. Nothing but pivots and a few posts goes down from there, so that one can see right through. */
function sole(kit: Car, livery: Livery): void {
  const look = lookOf(livery);
  kit.add(CRIMSON, box(40.6, 0.5, 15, aft(109), UNDER - 0.2, 0));
  for (const d of [96.95, 117]) kit.add(M.dark, rod(1.3, 3.2, 'y', aft(d), 5.5, 0, 16));
  for (const side of SIDES) {
    // a long box for tools hangs on either side
    kit.add(look.isTrix ? CRIMSON : look.fit, box(17, 2.3, 0.9, aft(109), 6.1, side * 8.7));
    for (const d of [101.6, 105.2, 107, 110, 111.8, 115.9]) kit.add(look.isTrix ? CRIMSON : look.fit, rod(0.16, 0.16, 'z', aft(d), 5.9, side * 9.2, 8));
    // in front of it there are a bracket and a pipe to the engine, and at the tail a plate with rivets goes down to guard the last wheels
    kit.add(CRIMSON, box(1.6, 1, 1.6, aft(99.3), 6.25, side * 7.3));
    kit.add(BLACK, ...bent(0.3, 0.8, [aft(86.6), 6.4, side * 7.9], [aft(90.5), 6.4, side * 7.9], [aft(92), 6.05, side * 7.9], [aft(98.8), 6.05, side * 7.9]));
    kit.add(CRIMSON, slabUp(behind([[125.2, 6.9], [125.2, 5.2], [126, 4.4], [126.3, 2.2], [127.8, 2.2], [129.5, 3.4], [129.5, 6.9]]), 0.16, side * 7));
    for (const [d, y] of [[126.7, 2.6], [127.6, 2.6], [126.7, 3.5], [126.7, 4.4], [129.1, 3.9], [129.1, 4.8], [129.1, 5.7], [126, 5.7], [127, 5.7], [128, 5.7]]) kit.add(CRIMSON, rod(0.11, 0.14, 'z', aft(d), y, side * 7.2, 6));
    // steps under the front end
    kit.add(look.fit, box(2.6, 4.3, 0.3, aft(86.5), 7.9, side * 8.72), box(2.6, 0.24, 1.6, aft(86.5), 5.8, side * 8.5), box(2.6, 0.24, 1.6, aft(86.5), 3.4, side * 8.5));
    for (const d of [85.4, 87.6]) kit.add(look.fit, bar([aft(d), 3.3, side * 8.9], [aft(d), 6, side * 8.9], 0.24));
  }
  kit.add(M.dark, box(6, 1.2, 3, aft(86.9), 7, 0));
}

function rear(kit: Car, livery: Livery): void {
  const blue = coat(livery);
  const beam = aft(TAIL - 0.1);
  kit.add(CRIMSON, box(0.5, 1.9, 17.2, beam + 0.05, 6.5, 0));
  buffers(kit, beam - 0.2, -1, 2.9);
  const wall = aft(TAIL);
  for (const side of SIDES) {
    lantern(kit, 'rear-head', [wall - 1.45, 9.5, side * 4.9], -1, lookOf(livery));
    kit.add(BLACK, box(1.9, 0.3, 2.1, wall - 0.9, 7.4, side * 4.9));
    // ladders at both corners
    for (const z of [7.4, 9]) kit.add(blue, bar([wall - 0.9, 2.2, side * z], [wall - 0.9, 16.6, side * z], 0.2));
    for (let y = 2.4; y < 16.6; y += 2) kit.add(blue, bar([wall - 0.9, y, side * 7.4], [wall - 0.9, y, side * 9], 0.18));
    for (const y of [8.4, 16.4]) kit.add(blue, bar([wall + 0.1, y, side * 8.2], [wall - 0.9, y, side * 8.2], 0.2));
    kit.add(blue, bar([wall + 0.1, 16.2, side * 5.2], [wall - 0.9, 8.4, side * 7.4], 0.16));
  }
  kit.add(blue, box(1, 0.18, 9.2, wall - 0.5, 13.3, 0), ...[-3.2, 3.2].map((z) => box(0.6, 1, 0.24, wall - 0.3, 12.8, z)));
  kit.sign(2.9, 1.3, (pen) => numbers(pen, livery, 0, 0.65, 1.13), (board) => board.rotateY(Math.PI).translate(wall - 0.06, 10.9, 0));
}

function tender(livery: Livery): Car {
  const kit = new Car();
  tank(kit, livery);
  sole(kit, livery);
  rear(kit, livery);
  return kit;
}

// ---------------------------------------------------------------------------
// Wheels that find their own way

/** The bar that holds the two leading axles lies between their wheels. */
function leading(kit: Assembly): void {
  for (const side of SIDES) {
    kit.add(CRIMSON, slabUp([[-9.2, 2.4], [9.2, 2.4], [9.2, 3.9], [3.4, 4], [2.4, 4.9], [-2.4, 4.9], [-3.4, 4], [-9.2, 3.9]], 0.3, side * 3.5));
    for (const x of [-7.19, 7.19]) kit.add(CRIMSON, box(2, 2.2, 0.8, x, 3.1, side * 3.6));
    kit.add(CRIMSON, box(6.2, 0.34, 0.7, 0, 2, side * 4.9), ...[-3.3, 3.3].flatMap((x) => [box(0.9, 2.6, 0.6, x, 2.7, side * 4.9), box(0.5, 0.5, 1.6, x, 3.6, side * 4.2)]));
  }
  kit.add(CRIMSON, box(3, 1, 7, 0, 4.3, 0), box(0.5, 1, 7, -8.9, 3.1, 0));
  // across its front goes a plate with a notch in it, and under that a round boss. Two arms slope down from there to a bar whose ends bend down in front of the wheels and sweep the rails.
  kit.add(CRIMSON, box(0.5, 1.5, 7, 9, 3.5, 0), ...[-2.3, 2.3].map((z) => box(0.5, 0.8, 2.4, 9, 4.6, z)), rod(0.95, 0.9, 'y', 9.4, 2.9, 0, 18));
  const nose = 11;
  for (const side of SIDES) {
    kit.add(CRIMSON, slabUp([[9, 2.2], [nose, 2.2], [nose, 2.75], [9.4, 4.3], [9, 4.3]], 0.16, side * 2.6));
    kit.add(CRIMSON, slabUp([[nose - 0.35, 0.75], [nose + 0.25, 0.75], [nose + 0.25, 2.7], [nose - 0.35, 2.7]], 0.5, side * 4.6));
    // and a rod joins the brakes between the wheels
    kit.add(CRIMSON, bar([-3.3, 1.9, side * 5], [3.3, 2.2, side * 5], 0.24), ...[-3.3, 3.3].map((x) => rod(0.3, 0.9, 'z', x, 3.5, side * 4.9, 10)));
  }
  kit.add(CRIMSON, box(0.6, 0.5, 10.2, nose - 0.05, 2.45, 0));
}

function trailing(kit: Assembly): void {
  for (const side of SIDES) {
    kit.add(CRIMSON, slabUp([[-5, 6.3], [-4.6, 3.2], [-2, 2.9], [2, 2.9], [4.6, 3.2], [5, 6.3], [4, 6.3], [3, 4.9], [-3, 4.9], [-4, 6.3]], 0.3, side * 3.5));
    kit.add(CRIMSON, ...leaves(0, 8.8, side * 3.6, 9.4, 0.4), ...[-4.5, 4.5].map((x) => rod(0.18, 3.1, 'y', x, 7.4, side * 3.6, 8)));
  }
  kit.add(CRIMSON, box(0.8, 0.9, 7, 4.5, 5.4, 0), box(0.8, 0.9, 7, -4.5, 5.4, 0));
}

/** The tender's axles turn in boxes outside of their wheels, in a plate with openings. */
const outside = (base: number, over: readonly [back: number, front: number]) => (kit: Assembly): void => {
  const half = base / 2;
  // the axles are in the middle of its height
  const [low, high] = [1.45, 4.75];
  const plateOf: Point[] = [[-half - over[0], 2.2], [-half - over[0] + 0.8, low], [half + over[1] - 0.8, low], [half + over[1], 2.2], [half + over[1], 4.1], [half + 1.9, high], [-half - 1.9, high], [-half - over[0], 4.1]];
  const open = Math.max(half - 4.25, 0.9);
  const windows: Point[][] = [-open, open].map((x) => [[x - 0.45, 2.5], [x + 0.45, 2.5], [x + 0.45, 3.9], [x - 0.45, 3.9]]);
  for (const side of SIDES) {
    const z = side * 6.9;
    const red = (...solids: THREE.BufferGeometry[]): unknown => kit.add(CRIMSON, ...solids);
    red(pierced(plateOf, windows, 0.25, z));
    // edges folded outwards along its foot and its top between the axles
    red(box(base + 2.6, 0.22, 0.7, 0, low + 0.1, side * 7.3), box(base - 4.4, 0.2, 0.55, 0, high - 0.1, side * 7.25));
    for (const x of [-half, half]) {
      // a box with a lid, on which there are four bolts and a spout for the oil, goes up and down between two guides
      red(box(2.2, 2.2, 1.7, x, 3.1, side * 7.45), box(1.75, 1.8, 0.24, x, 3.15, side * 8.4), box(0.75, 0.42, 0.6, x, 2.6, side * 8.65));
      red(...[-1.3, 1.3].map((off) => box(0.36, 3.1, 1.2, x + off, 3, side * 7.3)));
      for (const off of [-0.65, 0.65]) for (const y of [2.5, 3.8]) red(rod(0.13, 0.16, 'z', x + off, y, side * 8.55, 6));
      // the spring over it is held by a clasp, and hangs on two long bolts that go through lugs on the plate
      red(...leaves(x, 5.85, side * 7.4, 5.9, 0.4), box(0.62, 2, 1.05, x, 5.05, side * 7.4));
      for (const off of [-2.6, 2.6]) {
        red(rod(0.38, 0.8, 'y', x + off, 3.85, side * 7.4, 12), box(0.6, 0.6, 0.6, x + off, 3.85, side * 7.15));
        kit.add(BLACK, rod(0.14, 3, 'y', x + off, 4.7, side * 7.4, 8), rod(0.27, 0.4, 'y', x + off, 6.1, side * 7.4, 8), rod(0.25, 0.34, 'y', x + off, 3.3, side * 7.4, 8));
      }
      // bolts under the guides
      for (const off of [-1.3, 1.3]) kit.add(BLACK, rod(0.19, 0.3, 'z', x + off, low + 0.2, side * 7.75, 8));
      // a brake shoe on the inner side of every wheel, held by the beam across
      const shoe = Math.sign(x) * (half - 3.3);
      red(box(0.4, 1.7, 0.8, shoe, 3.1, side * 4.7), box(0.24, 1.4, 0.3, shoe, 4.2, side * 4.7), box(Math.abs(shoe) + 0.1, 0.26, 0.4, shoe / 2, 4.4, side * 4.7));
    }
    // rows of rivets, for those who come close
    kit.afar(0.25, () => {
      for (let x = -half - 1; x <= half + 1; x += 0.72) if (Math.abs(Math.abs(x) - half) > 1.6) red(rod(0.08, 0.12, 'z', x, 1.95, side * 7.18, 5), rod(0.08, 0.12, 'z', x, 4.4, side * 7.18, 5));
    }, () => {});
  }
  kit.add(CRIMSON, box(2, 1.2, 13.6, 0, 4.1, 0));
};

const PAINTED = [TYRE, RED, RED] as const;
const LEADING: BogieStyle = { base: 14.375, wheel: 3.094, frame: 'none', wheels: PAINTED, spokes: 10, own: leading };
const TRAILING: BogieStyle = { base: 0, wheel: 3.75, frame: 'none', wheels: PAINTED, spokes: 12, own: trailing };
const FRONT: BogieStyle = { base: 11.9, wheel: 3.1, frame: 'none', wheels: PAINTED, spokes: 10, own: outside(11.9, [2.6, 2.6]) };
const REAR: BogieStyle = { base: 9.06, wheel: 3.1, frame: 'none', wheels: PAINTED, spokes: 10, own: outside(9.06, [3, 2.4]) };

export const IVH: Stock = {
  body: (kind, livery) => (kind === 'engine' ? ivh(livery) : tender(livery).body()),
  trucks: (kind) => (kind === 'engine' ? [null, null, LEADING, TRAILING] : [FRONT, REAR]),
  ...driven(WORKS),
  stacks: steam([at(8.75), 29.6, 0], (Math.PI / 2) * WORKS.wheel, [at(4.4), 2.6, 7]),
};
