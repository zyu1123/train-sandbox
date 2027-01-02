import * as THREE from 'three';
import type { Livery } from '../../../data/trains';
import { Assembly, bar, box, rod, skin } from '../../drawing/build';
import { paint } from '../../drawing/ink';
import { Car, type FacePen, M, type SidePen, bothSides, cast, coupler, dome, opening, prism, slab, slabUp, spun, tapered } from '../kit';
import { type Gear, USUAL, driven } from '../rods';
import { TSUBAME_BLUE, hang } from './signs';

const IRON = M.black;
const BLACK = '#615d57'; // the same, for what is drawn

// ---------------------------------------------------------------------------
// Wheels and rods

/** How the engines here have their valve gear: the usual way. */
const { back: RETURN, trail: TRAIL, union: UNION, out: OUT } = USUAL;

/** A disc wheel with openings, a balance weight, and its crank pin at angle 0. The main one carries the return crank. */
function driver({ wheel: r, crank, holes: [openings, wide, long] }: Gear, side: 1 | -1, main: boolean): THREE.Mesh {
  const kit = new Assembly();
  const face = side * 0.55;
  const round = (...line: [number, number][]): THREE.BufferGeometry => spun(line.map(([at, out]) => new THREE.Vector2(at, out)), 44).rotateX((side * Math.PI) / 2);
  kit.add(IRON, round([r * 0.87, 0.12], [r * 0.87, -0.45], [r, -0.45], [r, 0.12]));
  kit.add(M.bright, round([r * 1.005, 0.12], [r * 1.005, 0.48], [r * 0.9, 0.48], [r * 0.9, 0.2])); // the polished tyre
  // one looks through the openings in the disc
  const holes = Array.from({ length: openings }, (_, i) => opening({ angle: ((i + 0.5) * 360) / openings, at: r * 0.58, long, wide }));
  kit.add(IRON, cast(0.9, r * 0.91, holes, side, (at) => 0.74 - 0.36 * Math.min(at / r, 1)));
  kit.add(IRON, rod(1.15, 1.1, 'z', 0, 0, face, 18));
  const weight = new THREE.Shape();
  weight.absarc(0, 0, r * 0.84, Math.PI * 0.72, Math.PI * 1.28, false);
  kit.add(M.dark, new THREE.ExtrudeGeometry(weight, { depth: 0.3, bevelEnabled: false }).translate(0, 0, side > 0 ? 0.62 : -0.92));
  const reach = (main ? OUT.eccentric : OUT.coupling + 0.4) - OUT.wheel;
  kit.add(M.bright, rod(0.62, reach, 'z', crank, 0, (side * reach) / 2, 14));
  if (main) {
    const end = [RETURN * Math.cos(TRAIL), RETURN * Math.sin(TRAIL), side * (reach - 0.1)] as const;
    kit.add(M.bright, bar([crank, 0, end[2]], end, 0.5), rod(0.45, 0.5, 'z', end[0], end[1], end[2] + side * 0.1, 12));
  }
  return kit.mesh();
}

/** The cylinders with the valve chests above them in one casing, `out` wide and up to `top`, and what guides the rods behind. */
function cylinders(kit: Car, g: Gear, out: number, top: number): void {
  const [x0, x1] = g.cylinder;
  for (const side of [-1, 1]) {
    const casing: [number, number][] = [[4.4, top], [4.4, g.bore - 2.6], [6.4, g.bore - 3], [8.2, g.bore - 2.5], [out - 0.3, g.bore - 1.2], [out, g.bore + 0.4], [out, top]];
    kit.add(IRON, lengthwise(casing.map(([z, y]) => [side * z, y]), x0, x1));
    const chest = g.spindle[1];
    kit.add(IRON, rod(1.1, x1 - x0 + 2.4, 'x', (x0 + x1) / 2, chest, side * 7.6, 18), rod(1.9, 0.5, 'x', x1 + 0.2, g.bore, side * 7.1, 22));
    kit.add(M.dark, rod(0.75, 0.2, 'z', (x0 + x1) / 2, g.bore + 3.6, side * (out + 0.08), 16));
    // the slide bar, and the bracket that the expansion link hangs in
    const [lx, ly] = g.link;
    kit.add(M.steel, box(10, 0.6, 0.9, x0 - 5, g.slide, side * OUT.cross));
    kit.add(IRON, box(1, 3.4, 1, x0 - 10, g.slide + 1.2, side * 6.9), box(9.5, 0.7, 0.7, lx - 1.6, ly - 1.7, side * 7.2), box(9.5, 0.7, 0.7, lx - 1.6, ly + 0.5, side * 7.2));
    kit.add(M.bright, bar([lx, ly, side * OUT.link], [g.spindle[0], chest, side * OUT.link], 0.32));
  }
}

/** The parts of the gear that move. */
function fitGear(engine: THREE.Group, g: Gear): void {
  const add = (name: string, part: THREE.Mesh): void => {
    part.name = name;
    engine.add(part);
  };
  for (const side of [1, -1] as const) {
    const plain = driver(g, side, false);
    g.axles.forEach((x, i) => {
      const wheel = i === g.main ? driver(g, side, true) : plain.clone();
      wheel.position.set(x, g.wheel, side * OUT.wheel);
      add(`wheel:${i}:${side}`, wheel);
    });
    const [first, last] = [g.axles[0], g.axles[g.axles.length - 1]];
    const coupling = new Assembly().add(M.bright, box(first - last, 0.75, 0.35, (first + last) / 2, 0, 0));
    for (const x of g.axles) coupling.add(M.bright, rod(0.85, 0.5, 'z', x, 0, 0, 16));
    add(`coupling:${side}`, coupling.mesh());
    add(
      `main:${side}`,
      new Assembly()
        .add(M.bright, box(g.rod, 0.75, 0.35), rod(0.95, 0.55, 'z', -g.rod / 2, 0, 0, 16), rod(0.7, 0.5, 'z', g.rod / 2, 0, 0, 14))
        .mesh(),
    );
    // the crosshead with the piston rod in front of it, and the link that takes its movement to the combination lever
    const up = g.slide - g.bore;
    add(
      `cross:${side}`,
      new Assembly()
        .add(M.bright, rod(0.38, 8.4, 'x', 4.6, 0, 0, 10), box(3, 1.9, 1.5, 0, up, 0), box(2.3, 3.6, 0.9, 0, 0, 0), box(0.9, 0.9, 1.4, 0, -1.6, side * 0.4))
        .add(M.bright, bar([0, UNION[1], side * 1], [UNION[0], UNION[1], side * 1], 0.34))
        .mesh(),
    );
    add(
      `eccentric:${side}`,
      new Assembly().add(M.bright, box(g.eccentric, 0.45, 0.28), rod(0.5, 0.4, 'z', -g.eccentric / 2, 0, 0, 12), rod(0.45, 0.4, 'z', g.eccentric / 2, 0, 0, 12)).mesh(),
    );
    add(`link:${side}`, new Assembly().add(M.bright, box(0.8, 5, 0.5, 0, -0.5, 0), rod(0.6, 0.7, 'z', 0, 0, 0, 14)).mesh());
    const drop = g.spindle[1] - g.bore - UNION[1];
    add(`lever:${side}`, new Assembly().add(M.bright, box(0.45, drop, 0.3, 0, -drop / 2, 0), rod(0.4, 0.4, 'z', 0, 0, 0, 12)).mesh());
  }
}

// ---------------------------------------------------------------------------
// Parts that all the engines have

/** An outline of (z, y) points stretched along x. Unlike a prism it need not be the same on both sides. */
const lengthwise = (outline: [number, number][], x0: number, x1: number): THREE.BufferGeometry =>
  new THREE.ExtrudeGeometry(new THREE.Shape(outline.map(([z, y]) => new THREE.Vector2(-z, y))), { depth: x1 - x0, bevelEnabled: false })
    .rotateY(Math.PI / 2)
    .translate(x0, 0, 0);

/** A cylinder lying along x whose ends are domed a little, like a smokebox door. */
const boiler = (x0: number, x1: number, y: number, r: number): THREE.BufferGeometry => rod(r, x1 - x0, 'x', (x0 + x1) / 2, y, 0, 40);

/** The door of the smokebox, domed, with its brass hand wheel, in front of a ring `r` wide at x. */
function smokeboxDoor(kit: Car, x: number, y: number, r: number): void {
  kit.add(IRON, rod(r * 0.9, 0.7, 'x', x + 0.3, y, 0, 40, r * 0.84), rod(r * 0.78, 0.5, 'x', x + 0.85, y, 0, 40, r * 0.5));
  for (const a of [45, 135, 225, 270, 315]) {
    const [c, s] = [Math.cos((a * Math.PI) / 180), Math.sin((a * Math.PI) / 180)];
    kit.add(M.brass, bar([x + 1.3, y, 0], [x + 1.3, y + s * 1.5, c * 1.5], 0.26));
  }
  kit.add(M.brass, new THREE.TorusGeometry(0.8, 0.15, 6, 20).rotateY(Math.PI / 2).translate(x + 1.34, y, 0));
}

/** A brass number plate facing forwards. */
function numberPlate(kit: Car, text: string, x: number, y: number): void {
  const draw = (pen: FacePen): void => {
    pen.fill(-3.2, 3.2, 0, 1.9, '#b8923f');
    pen.fill(-3, 3, 0.2, 1.7, '#1c1d1f');
    pen.text(text, 0, 0.93, 1.35, '#e2c67c');
  };
  kit.sign(6.4, 1.9, draw, (board) => board.translate(x, y, 0));
}

/** Coal, heaped over a floor from x0 to x1 and `half` to either side: a layer of it, and the lumps on top. */
function heap(kit: Car, x0: number, x1: number, half: number, y: number): void {
  const coal = paint('#353638', 'stones');
  const span = Math.round(x1 - x0);
  kit.add(coal, box(span, 1.6, half * 2 + 1.4, (x0 + x1) / 2, y - 0.1, 0));
  for (let i = 0; i < span; i++) {
    const lump = new THREE.IcosahedronGeometry(1.5 + ((i * 7) % 5) * 0.28, 0);
    lump.translate(x0 + ((i * 11) % span), y + ((i * 5) % 4) * 0.7, -half + ((i * 7) % (half * 2 + 1)));
    kit.add(coal, lump);
  }
}

// ---------------------------------------------------------------------------
// D51 steam locomotive and its tender, measured from a photograph of D51 200
// taken square on from the side. The engine's own frame has its origin half
// way between the front coupler and the back of the cab.

const GEAR_D51: Gear = {
  wheel: 4.65, // 1400 mm across
  axles: [18.4, 8.06, -2.27, -12.6],
  main: 2,
  crank: 2.2,
  rod: 21.8,
  bore: 5.1,
  cylinder: [25, 31.5],
  slide: 6.9,
  link: [11.6, 9.6],
  eccentric: 14.6,
  spindle: [22, 9.4],
  holes: [6, 1.44, 1.44],
};

export function d51(livery: Livery): THREE.Group {
  const kit = new Car();
  const red = paint('#8c2f2a', 'bare');

  // boiler, smokebox and its door
  kit.add(IRON, boiler(-29.7, 14.3, 16.95, 5.4), boiler(14.3, 33, 16.95, 5.25));
  smokeboxDoor(kit, 33, 16.95, 5.25);
  for (const x of [-23, -17.6, -10.8, -3, 4.6, 13]) kit.add(M.brass, rod(5.5, 0.32, 'x', x, 16.95, 0, 40)); // boiler bands
  kit.add(IRON, box(17, 6, 9, -21.4, 10.4, 0)); // firebox

  // chimney, the long dome over sand and steam, the preheater across the front, valves and whistle
  kit.add(IRON, rod(1.7, 4, 'y', 26, 23.7, 0, 24, 1.62), rod(1.95, 0.5, 'y', 26, 25.6, 0, 24));
  const dome: [number, number][] = [[-6.2, 21], [-5.4, 23.2], [-3.4, 25.2], [-1, 26], [8.9, 26], [10.7, 25], [11.6, 23.2], [11.8, 21]];
  for (const [half, lift] of [[2.7, 0], [2, 0.5], [1.1, 0.75]]) {
    kit.add(IRON, slabUp(dome.map(([x, y]) => [x, y + lift - 0.75] as const), half));
  }
  kit.add(IRON, rod(1.5, 11, 'z', 30.8, 23.1, 0, 22));
  for (const z of [-5.5, 5.5]) kit.add(M.dark, rod(1.65, 0.4, 'z', 30.8, 23.1, z, 22));
  kit.add(M.brass, rod(0.5, 2, 'y', -14.6, 23.2, 0.9, 10), rod(0.5, 2, 'y', -12.7, 23.2, 0.9, 10));
  kit.add(IRON, rod(1, 2.2, 'z', -21.4, 23.6, 0, 16), rod(1, 2.2, 'z', -25, 23.6, 0, 16), rod(0.6, 6, 'x', -23, 23.1, 0, 10));
  // headlamp, on a foot that stands on the smokebox
  kit.add(IRON, rod(1.45, 1.8, 'x', 33.8, 25.2, 0, 22), box(0.8, 2.6, 1, 32.8, 23, 0));
  kit.lamp('head', 1.2, 34.8, 25.2, 0);

  // cab, with its long roof reaching back over the tender
  const cabSide = (pen: SidePen): void => {
    pen.fill(0, pen.width, pen.low, pen.high, BLACK);
    pen.pane(0.9, 7, 16.6, 20.9, 0.3, '#b98a35', 0.35);
    pen.fill(3.7, 4.1, 16.6, 20.9, '#b98a35');
    pen.fill(1, 6.4, 13.3, 14.9, '#b8923f');
    pen.fill(1.2, 6.2, 13.5, 14.7, '#1c1d1f');
    pen.text(`D51${livery.number}`, 3.7, 14.08, 1.15, '#e2c67c');
    pen.fill(0, pen.width, 11.4, 11.7, '#ece7da');
  };
  bothSides(9.1, 11.4, 21.4, 16, cabSide).forEach((drawing, far) => {
    kit.paste(drawing, new THREE.PlaneGeometry(9.1, 10).rotateY(far * Math.PI).translate(-34.5, 16.4, far ? -9.2 : 9.2));
  });
  kit.add(IRON, box(8.9, 9.8, 18.2, -34.5, 16.3, 0));
  const cabRoof: [number, number][] = Array.from({ length: 17 }, (_, i) => {
    const z = 9.6 * Math.cos((Math.PI * i) / 16);
    return [z, 21.2 + 3.7 * Math.sqrt(Math.max(1 - (z / 9.7) ** 2, 0))];
  });
  kit.add(IRON, skin(cabRoof, -45.6, -29.6), prism([...cabRoof.map(([z, y]) => [z, y - 0.1] as const)], -39.2, -29.8));

  // running boards along the boiler, raised over the pump, with the red line on their edge
  cylinders(kit, GEAR_D51, 9.3, 12.5);
  for (const side of [-1, 1]) {
    const z = side * 7.3;
    const board = (x0: number, x1: number, y: number): void => {
      kit.add(IRON, box(x1 - x0, 0.5, 3.6, (x0 + x1) / 2, y, z));
      kit.add(red, box(x1 - x0, 0.3, 0.2, (x0 + x1) / 2, y, side * 9.15));
    };
    board(-29.6, -17.6, 12.5);
    board(-15.9, -10.9, 15.1);
    board(-9.2, 25.4, 12.65);
    kit.add(IRON, bar([-17.8, 12.5, z], [-15.7, 15.1, z], 0.5), bar([-11.1, 15.1, z], [-9, 12.6, z], 0.5));
    // smoke deflectors
    const plate: [number, number][] = [[25.6, 12.9], [32.2, 12.9], [38.4, 7.4], [38.4, 18.2], [35.4, 21.5], [25.6, 21.5]];
    kit.add(IRON, slabUp(plate, 0.18, side * 8.7));
    // pump and pipes: on the right the steam comes down to it through the board
    const pump = side > 0 ? -12.4 : -4;
    kit.add(IRON, rod(1.15, 6.2, 'y', pump, 9.7, side * 8.1, 14), rod(0.45, side > 0 ? 2.6 : 0.6, 'y', pump, side > 0 ? 13.8 : 12.6, side * 8.1, 10));
    kit.add(M.steel, bar([-29, 19.6, side * 5.2], [25, 19.2, side * 5.2], 0.3), bar([-30.2, 11.5, side * 9], [pump - 0.6, 10.2, side * 9], 0.35));
    // steps up to the front beam
    kit.add(IRON, box(1.6, 4.6, 1.6, 38.3, 4.4, side * 8.2));
  }

  // frames, buffer beam, coupler, cowcatcher
  kit.add(M.dark, box(70, 2.6, 5, 4, 7.6, 0), box(1.4, 3, 17.4, 39.6, 7.6, 0), box(2.2, 1.8, 2, 40.8, 6.4, 0));
  kit.add(IRON, slab([[38.6, -8.6], [38.6, 8.6], [36.8, 8.6], [36.8, -8.6]], 1.4, 4.2), box(10, 0.4, 14, 35.4, 12.2, 0));
  kit.add(M.dark, box(14, 3, 11, -32, 6.4, 0));
  kit.lamp('tail', 0.5, 40.4, 9.6, 7.4);
  numberPlate(kit, `D51${livery.number}`, 34.32, 20);
  for (const x of GEAR_D51.axles) kit.add(M.dark, rod(0.8, 9.4, 'z', x, GEAR_D51.wheel, 0, 12));
  const engine = kit.body();
  fitGear(engine, GEAR_D51);
  return engine;
}

export const wheelsD51 = driven(GEAR_D51);

export function tenderD51(): Car {
  const kit = new Car();
  // the top edge steps down towards the back, over the water tank, and again at the front
  const flank: [number, number][] = [[-23.3, 6.3], [22.4, 6.3], [22.4, 16.9], [21, 17.4], [19.2, 20.2], [-13, 20.2], [-15, 19.6], [-17, 17.4], [-23.3, 17.1]];
  for (const z of [-8.8, 8.8]) kit.add(IRON, slabUp(flank, 0.25, z));
  kit.add(IRON, box(45.6, 10.6, 17.2, -0.4, 11.6, 0), box(47, 1.6, 16.4, 0.4, 5.6, 0));
  kit.add(paint('#ece7da', 'bare'), box(32, 0.3, 0.3, 3, 20.2, 9.06), box(32, 0.3, 0.3, 3, 20.2, -9.06));
  heap(kit, -10, 17, 6, 17.6);
  kit.add(M.dark, box(1.2, 2.4, 15, -23.8, 6.4, 0), box(2, 1.6, 1.8, -24.4, 5.6, 0));
  kit.add(IRON, rod(1, 1.4, 'x', -23.6, 18.4, 0, 18), box(0.7, 1, 0.9, -23, 17.1, 0));
  for (const z of [-6.8, 6.8]) kit.add(M.bright, bar([-23.8, 7, z], [-23.8, 17, z], 0.25));
  return kit;
}

// ---------------------------------------------------------------------------
// C62 steam locomotive and its tender, measured from photographs of C62 3 at
// Naebo works, of C62 17 and of C62 2. The origin is half way again between
// the front coupler and the back of the cab.

const GEAR_C62: Gear = {
  wheel: 5.83, // 1750 mm across
  axles: [12.37, -0.5, -13.37],
  main: 1,
  crank: 2.2,
  rod: 21,
  bore: 5.83,
  cylinder: [26.2, 32.9],
  slide: 7.4,
  link: [11.1, 10],
  eccentric: 11.7,
  spindle: [23.9, 9.7],
  holes: [7, 1.8, 2.7],
};

const WHITE = paint('#ece7da', 'bare');

/** A solid turned about its upright middle line: points are (radius, y), from the foot upwards on the outside. */
const lathed = (points: [r: number, y: number][]): THREE.BufferGeometry => new THREE.LatheGeometry(points.map(([r, y]) => new THREE.Vector2(r, y)), 48);

/** One that lies along the engine at height y: points are (radius, x), from the rim inwards. */
const turned = (points: [r: number, x: number][], y: number): THREE.BufferGeometry => lathed(points).rotateZ(-Math.PI / 2).translate(0, y, 0);

/** A strip along a line of (x, y) points: `half` wide to either side of z, and `thick`. */
const strip = (points: [number, number][], thick: number, half: number, z: number): THREE.BufferGeometry[] =>
  points.slice(1).map(([x1, y1], i) => {
    const [x0, y0] = points[i];
    const t = thick / 2;
    return slabUp([[x0, y0 - t], [x1, y1 - t], [x1, y1 + t], [x0, y0 + t]], half, z);
  });

/** Flying to the right, with its wings swept back: the swallow on the smoke deflectors of C62 2. */
const SWALLOW: [number, number][] = [
  [1.9, 0.1], [1.45, 0.35], [1.2, 0.2], [0.95, 0.85], [0.4, 1.05], [-0.75, 1.1], [0.05, 0.7], [0.3, 0.3], [-0.6, 0.25], [-1.9, 0.45], [-1.2, 0.05],
  [-1.95, -0.2], [-0.7, -0.15], [0.35, -0.2], [0.2, -0.6], [-0.9, -0.95], [0.4, -1.05], [1.1, -0.85], [1.25, -0.25], [1.5, -0.1],
];

export function c62(livery: Livery): THREE.Group {
  const kit = new Car();
  const north = livery.id === 'niseko'; // as the engines ran in Hokkaido
  const Y = 17.5;

  // boiler with its bands, smokebox and door
  kit.add(IRON, boiler(-32, 16.5, Y, 6.3), boiler(16.5, 37.8, Y, 6.15));
  kit.add(IRON, turned([[6.15, 37.8], [6.05, 38.15], [5.75, 38.4], [5.2, 38.5]], Y));
  kit.add(IRON, turned([[5.2, 38.5], [5.15, 38.8], [4.7, 39.25], [3.8, 39.65], [2.4, 39.95], [1, 40.1], [0, 40.12]], Y));
  for (const x of [-24, -17, -9.5, -2, 5.5, 13]) kit.add(IRON, rod(6.38, 0.3, 'x', x, Y, 0, 48));
  // hinges on the right as one looks at the door, and the wheel that locks it
  for (const y of [Y + 1.9, Y - 1.9]) kit.add(IRON, box(0.5, 0.45, 2.6, 39.1, y, -4.1), rod(0.35, 1, 'y', 38.8, y, -5.3, 10));
  kit.add(M.brass, new THREE.TorusGeometry(0.72, 0.13, 6, 24).rotateY(Math.PI / 2).translate(40.6, Y, 0));
  for (const a of [0, 60, 120]) {
    const [c, s] = [0.7 * Math.cos((a * Math.PI) / 180), 0.7 * Math.sin((a * Math.PI) / 180)];
    kit.add(M.brass, bar([40.6, Y - s, -c], [40.6, Y + s, c], 0.14));
  }
  kit.add(M.brass, bar([40.5, Y, 0], [40.5, Y - 1.5, 0], 0.16));
  const plate = (pen: FacePen): void => {
    pen.fill(-2.4, 2.4, 0, 1.5, '#b8923f');
    pen.fill(-2.24, 2.24, 0.16, 1.34, north ? '#1c1d1f' : '#b3242e');
    pen.text(`C62 ${livery.number}`, 0, 0.74, 1.12, '#e9cf88', 3.9);
  };
  kit.sign(4.8, 1.5, plate, (board) => board.translate(40.05, Y + 2.75, 0));

  // chimney, the casing over dome and sand box, safety valves, and what stands on the firebox
  kit.add(IRON, lathed([[2.3, 0], [1.75, 0.6], [1.62, 1.2], [1.62, 2.6], [1.9, 2.7], [1.9, 3.1], [1.5, 3.1], [1.4, 2]]).translate(30.1, 23.35, 0));
  kit.add(IRON, dome(21.6, 15, 3.5, 22.3, 3.9), dome(-2.6, 2, 3.5, 22.3, 3.9));
  const casing = Array.from({ length: 21 }, (_, i): [number, number] => {
    const v = Math.cos((Math.PI * i) / 20);
    return [v * 3.5, 22.3 + 3.9 * (1 - Math.abs(v) ** 2.8) ** (1 / 2.8)];
  });
  kit.add(IRON, skin(casing, 2, 15));
  for (const x of [-9.6, -11.6]) kit.add(M.brass, rod(0.5, 1.9, 'y', x, 24.2, 0, 12), rod(0.62, 0.3, 'y', x, 25.3, 0, 12));
  kit.add(IRON, dome(-21, -32, 3.6, 22.6, 2.3), rod(0.9, 2.4, 'z', -18, 24.2, 0, 16));
  for (const z of [-1.5, 1.5]) kit.add(M.steel, bar([15, 25.4, z * 0.8], [-20, 24.6, z], 0.18));

  // the headlamp, and the second smaller one that engines in the north had
  const lamp = (x: number, y: number, z: number, r: number): void => {
    kit.add(IRON, rod(r, r * 1.9, 'x', x, y, z, 24, r), rod(r * 1.12, 0.3, 'x', x + r * 0.95, y, z, 24), box(0.9, 2, 0.9, x, y - r - 0.6, z));
    kit.lamp('head', r * 0.92, x + r * 1.1, y, z);
  };
  lamp(36.4, 25.15, 0, 1.2);
  if (north) lamp(36.9, 24.5, 3, 0.8);

  // running boards: up from the front deck, along the boiler, on the left over the air pump, and to the cab
  cylinders(kit, GEAR_C62, 9.4, 14.4);
  for (const side of [-1, 1] as const) {
    const over: [number, number][] = side < 0 ? [[-7.8, 14.65], [-10.2, 16.9], [-14.2, 16.9], [-17.8, 14.35]] : [[-17.8, 14.35]];
    const edge: [number, number][] = [[38.4, 7.45], [32.6, 14.65], ...over, [-32.4, 14.35]];
    kit.add(IRON, ...strip(edge, 0.4, 1.7, side * 7.5));
    kit.add(WHITE, ...strip([[41.9, 5.6], [41.95, 7.45], ...edge], 0.42, 0.07, side * 9.27));

    // smoke deflectors, on these engines with a way out for the air behind them
    const out = [[39.9, 7.7], [39.7, 19], [36.8, 22.75], [27.1, 22.85], [25.3, 21.6], [25.3, 14.9], [32.6, 14.9], [38.4, 7.7]].map(([x, y]) => new THREE.Vector2(x, y));
    const shape = new THREE.Shape(out);
    if (north) shape.holes.push(new THREE.Path([[25.9, 15.4], [32, 15.4], [32, 18.3], [25.9, 18.3]].map(([x, y]) => new THREE.Vector2(x, y))));
    kit.add(IRON, new THREE.ExtrudeGeometry(shape, { depth: 0.3, bevelEnabled: false }).translate(0, 0, side * 9 - 0.15));
    if (livery.number === 2) {
      const bird = SWALLOW.map(([x, y]) => new THREE.Vector2(x * 0.92 + 35.3, y * 0.92 + 18.6));
      kit.add(M.bright, new THREE.ExtrudeGeometry(new THREE.Shape(bird), { depth: 0.12, bevelEnabled: false }).translate(0, 0, side * 9.2 - 0.06));
    }
    kit.add(M.steel, bar([37.5, 21.9, side * 8.9], [36.5, 21.9, side * 4.6], 0.25));

    // pipes along the boiler, the air tank and the coil that cools the air on its way there
    for (const [y, z] of [[21.45, 4.98], [21.2, 5.22], [20.95, 5.44]]) kit.add(M.brass, bar([24.8, y, side * z], [-32, y - 0.1, side * z], 0.16));
    kit.add(M.steel, bar([24.8, 20.1, side * 6], [-32, 20, side * 6], 0.24));
    kit.add(IRON, rod(1.55, 12.6, 'x', -1.8, 11.7, side * 7.4, 22));
    for (const y of [14, 13.3, 12.6]) kit.add(M.bright, bar([8.5, y, side * 9], [-8.4, y, side * 9], 0.2));
    for (const x of [7.6, 0, -7.6]) kit.add(M.steel, bar([x, 14.5, side * 9], [x, 12.5, side * 9], 0.24));
    // steps
    kit.add(IRON, box(0.3, 4.8, 0.5, 41.4, 5, side * 8.9), box(1.6, 0.3, 1.8, 41.2, 2.6, side * 8.7), box(0.4, 7.6, 0.4, -40.4, 7.2, side * 8.8), box(0.4, 7.6, 0.4, -44.6, 7.2, side * 8.8));
    for (const y of [3.6, 6.1, 8.6]) kit.add(IRON, box(4.2, 0.3, 1.4, -42.5, y, side * 8.6));
  }
  // on the left the air pump, with the pipe that brings its steam, and on the board in front of it the feed pump behind its shield
  kit.add(IRON, rod(1.9, 3.3, 'y', -12.2, 13, -7.9, 24), rod(1.35, 3.6, 'y', -11, 9.1, -8.1, 20), rod(1.35, 3.6, 'y', -13.8, 9.1, -8.1, 20), rod(0.9, 0.8, 'y', -12.4, 11.1, -8, 16), rod(0.45, 2.4, 'y', -12.2, 15.6, -7.9, 10));
  for (const y of [11.6, 14.3]) kit.add(M.brass, rod(1.96, 0.3, 'y', -12.2, y, -7.9, 24));
  kit.add(IRON, box(3.4, 2.3, 2, -4, 16.6, -7.7), rod(0.95, 3, 'x', -7, 16.4, -7.7, 16));
  kit.add(IRON, slabUp([[5, 14.8], [1.8, 14.8], [1.8, 17.6], [2.6, 17.5], [4, 16.4]], 0.9, -7.8));
  // and on the right the lubricators
  kit.add(IRON, box(4.6, 2.6, 2.2, -8, 16, 7.7), box(2.4, 1.7, 1.6, 2, 15.6, 7.7), rod(1.2, 4.4, 'x', -20, 15.8, 7.4, 18));

  // cab: a closed one with a door at the back of either side
  const cabSide = (pen: SidePen): void => {
    pen.fill(0, pen.width, pen.low, pen.high, BLACK);
    pen.seam(0.5, 4.7, 11.4, 22.4, '#141517', 0.2);
    pen.pane(1.3, 3.8, 17.6, 21.8, 0.4, '#17181a', 0.25);
    pen.pane(5.7, 12.3, 17.4, 21.8, 0.2, '#17181a', 0.3);
    pen.fill(8.4, 8.8, 17.4, 21.8, '#17181a');
    pen.fill(8, 12.5, 15.3, 16.9, '#b8923f');
    pen.fill(8.17, 12.33, 15.47, 16.73, north ? '#1c1d1f' : '#b3242e');
    pen.text(`C62 ${livery.number}`, 10.25, 16.08, 1.15, '#e9cf88', 3.7);
    pen.fill(8.1, 10.1, 13.4, 14.6, '#b8923f');
    pen.fill(8.25, 9.95, 13.55, 14.45, '#1c1d1f');
  };
  const [back, front] = [-46, -32.5];
  bothSides(front - back, 10.9, 22.9, 18, cabSide).forEach((drawing, far) => {
    const wall = new THREE.PlaneGeometry(front - back, 12).rotateY(far * Math.PI).translate((front + back) / 2, 16.9, far ? -9.4 : 9.4);
    kit.paste(drawing, wall);
  });
  kit.add(IRON, box(13.3, 10.6, 18.6, (front + back) / 2, 17.5, 0), box(5, 2, 18.6, -43.4, 11.9, 0));
  const roof = Array.from({ length: 17 }, (_, i): [number, number] => {
    const z = 9.75 * Math.cos((Math.PI * i) / 16);
    return [z, 22.75 + 2.8 * Math.sqrt(Math.max(1 - (z / 9.8) ** 2, 0))];
  });
  kit.add(IRON, skin(roof, -49.8, front + 0.5), prism(roof.map(([z, y]) => [z, y - 0.12]), back, front + 0.4));
  // the middle of it reaches further back, over the front of the tender
  const lip = roof.filter(([z]) => Math.abs(z) < 7.7);
  kit.add(IRON, prism([...lip.map(([z, y]): [number, number] => [z, y - 0.05]), ...lip.map(([z, y]): [number, number] => [z, y - 0.4]).reverse()], -52.9, -49.5), box(4, 0.7, 6, -39, 25.6, 0));

  // firebox, ash pan and frames
  kit.add(IRON, box(14.5, 6.5, 12.6, -25, 11.3, 0));
  kit.add(M.dark, box(70, 2.6, 5, 4, 7.4, 0), box(13, 2.4, 11, -39, 9.2, 0));
  for (const x of GEAR_C62.axles) kit.add(M.dark, rod(0.8, 9.4, 'z', x, GEAR_C62.wheel, 0, 12));

  // front deck: buffer beam, the feed water heater lying across it with a box in front, rail and coupler
  kit.add(IRON, box(8.6, 0.4, 18.4, 39.2, 7.45, 0), rod(1.95, 14.8, 'z', 38.9, 9.6, 0, 26), box(2.2, 4.3, 12, 41.4, 9.8, 0));
  for (const z of [-7.45, 7.45]) kit.add(IRON, rod(2.1, 0.3, 'z', 38.9, 9.6, z, 26));
  const beam: [number, number][] = [[-9.3, 7.3], [-9.3, 5.4], [-7.8, 5.3], [-5.6, 4.5], [-4, 4.1], [4, 4.1], [5.6, 4.5], [7.8, 5.3], [9.3, 5.4], [9.3, 7.3]];
  kit.add(IRON, lengthwise(beam, 42.4, 43.3));
  kit.add(M.dark, box(2.6, 2.1, 2.3, 44.6, 5.7, 0));
  kit.add(M.bright, bar([43.2, 8.7, -8.8], [43.2, 8.7, 8.8], 0.24));
  for (const z of [-8.8, -3, 3, 8.8]) kit.add(M.bright, bar([43.2, 6.4, z], [43.2, 8.7, z], 0.22));
  if (north) {
    // the snow plough, with its white lower edge
    const blade = (tip: number, half: number): [number, number][] => [[tip, 0], [tip - 1.8, half], [40.4, half], [40.4, -half], [tip - 1.8, -half]];
    kit.add(IRON, tapered(blade(44.6, 8.5), blade(43.6, 8.8), 1.4, 4.2));
    kit.add(WHITE, tapered(blade(44.75, 8.55), blade(44.65, 8.55), 0.8, 1.4));
  } else {
    for (const z of [-5, 5]) kit.add(IRON, box(0.6, 3.2, 1.2, 41.8, 2.6, z));
    hang(kit, TSUBAME_BLUE, 42.6, 12.3, 2.5, 0.5);
  }
  kit.lamp('tail', 0.55, 43.1, 9.7, 7.4);
  const engine = kit.body();
  fitGear(engine, GEAR_C62);
  return engine;
}

export const wheelsC62 = driven(GEAR_C62);

export function tenderC62(): Car {
  const kit = new Car();
  // the bunker, and behind it the lower top of the water tank
  const flank: [number, number][] = [[-21.7, 9.3], [-21.3, 8.9], [23.6, 8.9], [23.9, 9.3], [23.9, 21.3], [-13.4, 21.3], [-14.2, 20.8], [-14.7, 19.4], [-15.4, 18.9], [-21.7, 18.9]];
  for (const z of [-9.15, 9.15]) kit.add(IRON, slabUp(flank, 0.2, z));
  kit.add(IRON, box(45.2, 9.8, 18.2, 1.1, 13.9, 0), box(0.5, 12, 18, 23.6, 15.2, 0), box(0.4, 2.4, 17.6, -14.4, 20, 0));
  kit.add(paint('#6d6860'), box(16, 2, 0.4, 9.4, 22.2, 8), box(16, 2, 0.4, 9.4, 22.2, -8), box(0.4, 2, 16, 17.4, 22.2, 0));
  heap(kit, -11, 18, 6, 19.6);
  kit.add(IRON, rod(1.4, 0.8, 'y', -18, 19.2, 0, 20), box(47, 1.4, 14, 0.6, 8.2, 0), box(1.2, 2.6, 17, -21.6, 7.2, 0));
  coupler(kit, -23, -1);
  // the frame under the tank: a beam along the middle and one on either side, and over each bogie one across that it turns under
  kit.add(IRON, box(44, 1.8, 4.4, 0.6, 6.7, 0));
  for (const z of [-6.3, 6.3]) kit.add(IRON, box(44.6, 1.3, 0.8, 0.6, 6.9, z));
  for (const x of [18.2, -12.4]) kit.add(M.dark, box(3, 2.8, 13, x, 6.2, 0));
  for (const z of [-9, 9]) kit.add(M.steel, bar([23.6, 7.6, z], [-14, 7.9, z], 0.3), ...[22, 10, -2, -13].map((x) => box(0.3, 1.5, 0.3, x, 8.4, z)));
  for (const z of [-5.6, -3.6]) kit.add(M.bright, bar([-22, 8, z], [-22, 19.6, z], 0.22));
  for (const y of [10, 12, 14, 16, 18]) kit.add(M.bright, bar([-22, y, -5.6], [-22, y, -3.6], 0.2));
  kit.add(IRON, rod(1, 1.3, 'x', -21.8, 20.3, 0, 20), box(0.7, 1, 0.9, -21.3, 19.1, 0));
  return kit;
}
