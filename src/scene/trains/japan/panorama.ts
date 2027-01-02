import * as THREE from 'three';
import type { Livery } from '../../../data/trains';
import { bar, box, facePolygon, rod, shade, skin } from '../../drawing/build';
import { paint } from '../../drawing/ink';
import { madeUp, ringFrom } from '../../drawing/makeup';
import { Car, FacePen, M, SASH, type Shape, type SidePen, buildCar, diamond, hung, loft, plainEnd, prism, roofAt, rounded, tank } from '../kit';

/**
 * Meitetsu 7000 series, the "Panorama Car", measured with cameras fitted to
 * seven photographs of its front and one of a middle car. The driver sits on the
 * roof, so that the passengers can look out ahead through flat sheets of glass.
 */

const LEAD = 126.7;
const MIDDLE = 120;
const HALF = LEAD / 2;
/** The front with its hump is put together by hand as far back as this. The rest is a car like any other. */
const JOINT = 39.8;
const PLAIN = 38;

const S7: Shape = { half: 9, bottom: 5.95, gutter: 19.6, rise: 2.9, flat: 2.5, tuck: 0.7, waist: 9 };

/** The steel of the front is beaten into curves without an edge, however sharply they turn. */
const SMOOTH = 1.3;

type Point = [number, number];
/** A point of the front: how far back from its tip, how far to the side, how high. */
type Spot = [d: number, a: number, h: number];

const at = ([d, a, h]: Spot): Spot => [HALF - d, h, a];

/**
 * Lines round the front at one height after another, from its middle to where
 * the plain body begins. The columns are the middle, a point beside it, the two
 * edges of the corner post, the rear edge of the corner pane, and the joints
 * between the panes along the side.
 */
const ring = (h: number, ...points: Point[]): Spot[] => points.map(([d, a]) => [d, a, h]);

/** The driver's cab on the roof: ridge, eaves, upper and lower edge of its windows. */
const RIDGE: Spot[] = [[24.7, 0, 26.42], [24.9, 0, 26.42], [25.2, 0, 26.42], [26, 0, 26.42], [27, 0, 26.42], [29, 0, 26.42], [33, 0, 26.42], [35, 0, 26.4], [JOINT, 0, 26.4]];
const EAVES: Spot[] = [[24, 0, 26.25], [24.1, 1.7, 26.2], [24.4, 2.7, 26.1], [25.5, 3.7, 25.95], [27, 3.8, 25.85], [28.8, 3.8, 25.75], [33, 3.7, 25.8], [35, 3.5, 25.95], [JOINT, 3.5, 25.95]];
const CAB_TOP: Spot[] = [[23.5, 0, 25.9], [23.68, 1.7, 25.86], [23.86, 3.36, 25.81], [25.08, 4.66, 25.46], [26.9, 4.66, 25.32], [28.71, 4.66, 25.18], [33.2, 4.6, 25.3], [35, 4.45, 25.45], [JOINT, 4.45, 25.45]];
const CAB_FOOT: Spot[] = [[22, 0, 23.2], [22.2, 2.1, 23.23], [22.41, 4.21, 23.27], [25.09, 6.19, 23.2], [26.97, 6.25, 23.25], [28.86, 6.3, 23.3], [32.21, 6.44, 23.3], [35, 6.4, 23.25], [JOINT, 6.4, 23.25]];

/** From there down to the upper edge of the passengers' windows. */
const BROW: Spot[][] = [
  ring(22.6, [21.5, 0], [21.6, 2.5], [21.9, 4.6], [24.6, 6.75], [26.6, 6.85], [28.9, 6.9], [32.3, 6.95], [35, 6.85], [JOINT, 6.85]),
  ring(22.2, [18.5, 0], [18.9, 3], [20, 5.2], [22.5, 7], [25, 7.25], [28, 7.3], [31.5, 7.3], [35, 7.2], [JOINT, 7.2]),
  ring(21.5, [12.8, 0], [13.4, 3], [15, 5.4], [16.7, 6.6], [19.5, 7.45], [24, 7.85], [29, 7.9], [35, 7.8], [JOINT, 7.8]),
  ring(20.8, [8.6, 0], [9.3, 3.1], [11.2, 5.6], [13, 6.8], [16.3, 7.8], [21.5, 8.2], [28, 8.28], [35, 8.2], [JOINT, 8.2]),
  ring(20.2, [7.1, 0], [7.8, 3.2], [9.4, 5.9], [11.2, 7.1], [14.3, 8], [20, 8.4], [27, 8.45], [35, 8.45], [JOINT, 8.45]),
  ring(19.4, [6.4, 0], [7, 3.4], [8.5, 6.3], [10, 7.4], [13, 8.2], [19.5, 8.5], [27, 8.55], [35, 8.65], [JOINT, 8.65]),
  ring(18.5, [5.9, 0], [6.6, 3.5], [7.9, 6.75], [9.3, 7.35], [12.3, 8.35], [19.2, 8.6], [27, 8.6], [35, 8.75], [JOINT, 8.75]),
];
const GLASS_TOP: Spot[] = [[5.66, 0, 17.72], [6.68, 3.48, 17.7], [7.69, 6.95, 17.68], [8.91, 7.05, 17.75], [11.66, 8.37, 17.74], [18.99, 8.61, 17.7], [26.7, 8.62, 17.7], [29.9, 8.68, 17.71], [JOINT, 8.82, 17.71]];
const GLASS_FOOT: Spot[] = [[3.13, 0, 12.16], [4.04, 3.49, 12.17], [4.94, 6.97, 12.18], [6.4, 7.01, 12.18], [9.62, 8.54, 12.13], [19.15, 8.71, 12.03], [26.84, 8.78, 12.02], [36.07, 8.9, 12.04], [JOINT, 8.98, 12.04]];
/** Below them the body swells out, and is drawn in again towards the rail. */
const BELLY: Spot[][] = [
  ring(11.4, [1.4, 0], [1.7, 3.6], [3, 6.4], [4.7, 7.7], [9.2, 8.85], [19, 9], [27, 9.02], [36, 9.03], [JOINT, 9.03]),
  ring(10.6, [0.35, 0], [0.55, 3.6], [1.85, 6.3], [3.9, 7.6], [9, 8.93], [19, 9.02], [27, 9.03], [36, 9.03], [JOINT, 9.03]),
  ring(8.6, [0.1, 0], [0.25, 3.6], [1.5, 6.1], [3.9, 7.45], [9, 8.85], [19, 9], [27, 9.02], [36, 9.03], [JOINT, 9.03]),
  ring(7, [0.3, 0], [0.5, 3.5], [1.8, 5.8], [4.2, 7.15], [9.1, 8.5], [19, 8.74], [27, 8.76], [36, 8.76], [JOINT, 8.76]),
  ring(5.6, [0.9, 0], [1.1, 3.4], [2.5, 5.55], [4.9, 6.9], [9.5, 8.1], [19, 8.32], [27, 8.33], [36, 8.33], [JOINT, 8.33]),
];
/** The front comes down lower than the sides, as far back as the wheels allow. */
const CHIN: Spot[][] = [
  ring(5.6, [0.9, 0], [1.1, 3.4], [2.5, 5.55], [4.9, 6.9], [9.5, 8.1], [13.7, 8.28]),
  ring(3.95, [2, 0], [2.1, 3.2], [3.4, 5.2], [5.5, 6.5], [9.5, 7.6], [12.7, 7.85]),
];

/** Both halves of a line, from the rear on the right round the front to the rear on the left: a smooth curve, or straight from point to point. */
function whole(half: Spot[], straight = false, per = 4): Spot[] {
  const right = [...half].reverse();
  const points = [...right, ...half.slice(1).map(([d, a, h]): Spot => [d, -a, h])].map((p) => new THREE.Vector3(...at(p)));
  const curve = new THREE.CatmullRomCurve3(points, false, 'centripetal');
  const last = points.length - 1;
  return Array.from({ length: last * per + 1 }, (_, k) => {
    const i = Math.min(Math.floor(k / per), last - 1);
    const p = straight ? points[i].clone().lerp(points[i + 1], k / per - i) : curve.getPoint(k / (last * per));
    return [p.x, p.y, p.z];
  });
}

/** A flat sheet between four points, given as one sees them from outside: lower left, lower right, upper right, upper left. */
function sheetOf(...corners: [Spot, Spot, Spot, Spot]): THREE.BufferGeometry {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(corners.flatMap(at), 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 1], 2));
  g.setIndex([0, 1, 2, 0, 2, 3]);
  g.computeVertexNormals();
  return madeUp(g, { rings: [ringFrom(0, 4)] });
}

/** A sheet of glass in its frame, with the backs of the seats behind it where there are any. */
function glass(width: number, height: number, seats: Point[] = [], frame = SASH, rim = 0.3): HTMLCanvasElement {
  const pen = new FacePen(width / 2, 0, height, 24);
  pen.fill(-width / 2, width / 2, 0, height, frame);
  pen.pane(rim - width / 2, width / 2 - rim, rim, height - rim, 0.15, '#3b3f3e', 0.1);
  for (const [a, wide] of seats) {
    pen.round(a - wide / 2, a + wide / 2, rim, 1.75, 0.45, '#6f6660');
    pen.round(a - wide / 2 + 0.12, a + wide / 2 - 0.12, 0.95, 1.7, 0.3, '#aeaca2');
    pen.quiet(a - wide / 2, a + wide / 2, rim, 1.75);
  }
  return pen.canvas;
}

/** The plate on the front, in the shape of a wedge, with the terminus and the kind of train. It is made of steel leaves that are turned over by hand, and has no lamp in it. */
function plate(blind: string): HTMLCanvasElement {
  const pen = new FacePen(4.84, 7.43, 10.98, 48);
  pen.fill(-4.84, 4.84, 7.43, 10.98, '#c9cdcc');
  pen.poly([[-4.5, 10.8], [4.5, 10.8], [1.25, 7.6], [-1.25, 7.6]], '#f3f1ea');
  pen.poly([[-2.95, 9.3], [2.95, 9.3], [1.25, 7.6], [-1.25, 7.6]], '#c4303a');
  pen.text(blind, 0, 10.02, 1.35, '#22262a', 6);
  pen.text('特急', 0, 8.55, 1.15, '#f6f4ee', 3);
  return pen.canvas;
}

/** One of the housings either side of the plate: a round lamp towards the middle, frosted glass outside. */
const POD = { a: 5.75, wide: 2.47, h: 8.65, tall: 1.22, front: 0.05 };
function podFace(): HTMLCanvasElement {
  const { wide, h, tall } = POD;
  const pen = new FacePen(wide, h - tall, h + tall, 48);
  pen.fill(-wide, wide, h - tall, h + tall, '#d5d8d6');
  pen.round(-wide + 0.2, -0.32, h - tall + 0.2, h + tall - 0.2, 0.95, '#aeb1ad');
  pen.fill(-0.26, -0.1, h - tall, h + tall, '#6d706d');
  pen.disc(0.93, h, 1.02, '#e9ebe9');
  pen.disc(0.93, h, 0.78, '#4b4744');
  return pen.canvas;
}
const oblong = (a: number, h: number, wide: number, tall: number): Point[] =>
  Array.from({ length: 29 }, (_, i): Point => {
    const t = (i / 28) * Math.PI * 2;
    const bend = (v: number): number => Math.sign(v) * Math.abs(v) ** 0.72;
    return [a - wide * bend(Math.sin(t)), h + tall * bend(Math.cos(t))];
  });

/** The letter M with a wing, as the railway signs itself, on the shoulder. */
function mark(): HTMLCanvasElement {
  const pen = new FacePen(1.1, 0, 2.2, 60);
  pen.fill(-1.1, 1.1, 0, 2.2, '#f0eee6');
  return pen.canvas;
}

function front(kit: Car, livery: Livery): void {
  const body = paint(livery.body);
  const flip = (corners: [Spot, Spot, Spot, Spot]): [Spot, Spot, Spot, Spot] => {
    const [p, q, r, s] = corners.map(([d, a, h]): Spot => [d, -a, h]);
    return [q, p, s, r];
  };
  /** The same sheet on either side. On the right one sees the front on the right hand. */
  const both = (drawing: HTMLCanvasElement, ...corners: [Spot, Spot, Spot, Spot]): void => {
    kit.paste(drawing, sheetOf(...corners)).paste(drawing, sheetOf(...flip(corners)));
  };
  const flat = (coat: ReturnType<typeof paint>, ...corners: [Spot, Spot, Spot, Spot]): void => {
    kit.add(coat, sheetOf(...corners), sheetOf(...flip(corners)));
  };

  kit.add(body, loft([whole(RIDGE), whole(EAVES), whole(CAB_TOP, true)]));
  kit.add(body, loft([whole(CAB_FOOT, true), ...BROW.map((line) => whole(line)), whole(GLASS_TOP, true)], SMOOTH));
  kit.add(body, loft([whole(GLASS_FOOT, true), ...BELLY.map((line) => whole(line))], SMOOTH), loft(CHIN.map((line) => whole(line))));

  // the glass: two sheets ahead, one round each corner and three along each side, the last of them cut off at a slant
  const band = (lower: Spot[], upper: Spot[], i: number, j: number): [Spot, Spot, Spot, Spot] => [lower[j], lower[i], upper[i], upper[j]];
  both(glass(7.2, 5.8, [[-1.7, 1.7], [1.2, 1.7]]), ...band(GLASS_FOOT, GLASS_TOP, 0, 2));
  flat(paint('#a9aeac'), ...band(GLASS_FOOT, GLASS_TOP, 2, 3));
  both(glass(3.6, 5.7), ...band(GLASS_FOOT, GLASS_TOP, 3, 4));
  both(glass(8.5, 5.7, [[-1.2, 1.5], [2.2, 1.5]]), ...band(GLASS_FOOT, GLASS_TOP, 4, 5));
  both(glass(7.7, 5.7, [[-1.8, 1.5], [1.8, 1.5]]), ...band(GLASS_FOOT, GLASS_TOP, 5, 6));
  both(glass(6.4, 5.7), ...band(GLASS_FOOT, GLASS_TOP, 6, 7));
  flat(body, ...band(GLASS_FOOT, GLASS_TOP, 7, 8));
  const pilot = glass(4.3, 3, [], '#b9bdbb', 0.24);
  both(pilot, ...band(CAB_FOOT, CAB_TOP, 0, 2));
  for (const [i, j] of [[2, 3], [3, 5], [5, 6]]) both(pilot, ...band(CAB_FOOT, CAB_TOP, i, j));
  flat(body, ...band(CAB_FOOT, CAB_TOP, 6, 8));

  // the hump ends in a wall, with a groove round it for the ladders
  const edge = [GLASS_TOP, ...[...BROW].reverse(), CAB_FOOT, CAB_TOP, EAVES].map((line): Point => [line[line.length - 1][1], line[line.length - 1][2]]);
  const outline = [...edge, ...[...edge].reverse().map(([a, h]): Point => [-a, h])];
  kit.add(body, facePolygon(outline, JOINT - HALF).rotateY(Math.PI));
  const over = outline.map(([a, h]): Point => [a * 1.008, h + 0.05]);
  kit.add(paint(shade(livery.body, 0.62)), skin(over, HALF - 37.8, HALF - 35.8));
  for (const s of [-1, 1]) {
    kit.add(paint(shade(livery.body, 0.8)), box(2, 10.6, 0.1, HALF - 36.8, 12.4, s * 9.02));
    for (const y of [7.6, 8.9, 10.1, 11.4, 12.7, 14, 15.2, 16.4]) kit.add(M.grille, box(1.1, 0.55, 0.12, HALF - 36.8, y, s * 9.05));
    // slits in the flank behind the driver's windows
    for (let i = 0; i < 8; i++) kit.add(M.grille, bar(at([30.6 + i * 0.36, s * 6.85, 22.78]), at([31.6 + i * 0.42, s * 7.92, 21.45]), 0.16));
  }

  // the searchlight on the brow, and a headlamp above either corner of the windscreen
  kit.add(body, rod(0.92, 2.2, 'x', HALF - 8.6, 21.1, 0, 20), box(2.6, 0.7, 1.1, HALF - 9, 20.4, 0));
  kit.add(M.light, rod(0.66, 0.2, 'x', HALF - 7.45, 21.1, 0, 20));
  kit.lamp('head', 0.56, HALF - 7.3, 21.1, 0);
  for (const s of [-1, 1]) {
    kit.add(M.black, rod(0.94, 1.6, 'x', HALF - 8.8, 19.15, s * 6.15, 22));
    kit.add(M.light, rod(0.72, 0.2, 'x', HALF - 7.95, 19.15, s * 6.15, 22));
    kit.lamp('head', 0.58, HALF - 7.8, 19.15, s * 6.15);
  }

  // the housings of the lower lamps grow out of the body as they come forward
  const shell: [d: number, a: number, h: number, wide: number, tall: number][] = [[9.6, 8.3, 8.8, 0.4, 0.3], [7, 7.6, 8.75, 1.35, 0.85], [4, 6.5, 8.68, 2.1, 1.1], [1.7, 5.9, 8.65, 2.44, 1.21], [POD.front, POD.a, POD.h, POD.wide, POD.tall]];
  const face = podFace();
  for (const s of [-1, 1]) {
    kit.add(body, loft(shell.map(([d, a, h, wide, tall]) => oblong(s * a, h, wide, tall).map(([z, y]): Spot => [HALF - d, y, z]))));
    const front = facePolygon(oblong(-s * POD.a, POD.h, POD.wide, POD.tall).slice(1), HALF - POD.front);
    if (s < 0) for (let i = 0, { uv } = front.attributes; i < uv.count; i++) uv.setX(i, 1 - uv.getX(i));
    kit.paste(face, front);
    kit.lamp('head', 0.72, HALF - POD.front + 0.1, POD.h, s * 4.82);
    kit.lens('tail', rod(0.74, 0.3, 'x', HALF - POD.front + 0.16, POD.h, s * 4.82, 20), true);
  }
  kit.paste(plate(livery.blind ?? ''), facePolygon([[-4.84, 10.98], [-1.29, 7.43], [1.29, 7.43], [4.84, 10.98]], HALF + 0.12));
  kit.add(M.bright, box(0.3, 0.2, 9.4, HALF - 0.05, 10.95, 0));

  // coupler in its opening, hoses, and white guards either side of it
  kit.add(M.grille, box(0.5, 1.8, 4.6, HALF - 0.5, 5.75, 0));
  kit.add(M.bogie, box(3, 1.7, 2.2, HALF + 0.6, 5.7, 0), box(1.3, 1.2, 1.4, HALF + 1.6, 5.6, -1.4), rod(0.95, 2.9, 'z', HALF + 0.3, 2.9, 0, 16));
  for (const s of [-1, 1]) {
    kit.add(M.bogie, box(0.5, 3.2, 0.4, HALF + 0.4, 4, s * 1.35));
    kit.add(body, box(1.1, 1.9, 1, HALF - 0.1, 6.2, s * 2.7));
    kit.add(M.grille, box(0.3, 0.9, 2, HALF - 1.7, 5, s * 4.4));
    const guard = (points: Spot[]): Spot[] => points.map(([d, a, h]) => at([d, s * a, h]));
    const rows = [
      guard([[6.93, 7.53, 3.75], [5.5, 6.6, 3.75], [4.6, 5, 3.75], [4.05, 3.2, 3.75], [3.85, 1.56, 3.75]]),
      guard([[5.84, 7.26, 2.05], [4.6, 6.35, 2.05], [3.7, 4.9, 2.05], [3.15, 3.2, 2.05], [2.94, 1.83, 2.05]]),
    ];
    kit.add(paint('#eceae2'), loft(s > 0 ? rows : rows.map((row) => [...row].reverse())));
  }
  for (const [z, cock] of [[5.1, '#4f7f5b'], [4.4, '#e6e4dc'], [3.8, '#b8323a']] as const) {
    kit.add(M.black, bar([HALF - 0.4, 6.3, z], [HALF + 0.5, 5.4, z], 0.34), bar([HALF + 0.5, 5.4, z], [HALF + 0.3, 3.7, z - 0.1], 0.34));
    kit.add(paint(cock, 'bare'), box(0.6, 0.5, 0.5, HALF - 0.1, 6.35, z));
  }

  // the wing of the railway's M, white on the shoulder
  const wing = mark();
  for (const s of [-1, 1]) {
    for (const [d0, d1] of [[29.9, 29.4], [29.2, 28.7], [28.5, 28]]) {
      const [low, high] = [[d0, s * 8.72, 19], [d1 - 0.5, s * 8.5, 20.5]] as Spot[];
      const quad: [Spot, Spot, Spot, Spot] = [low, [low[0] - 0.42, low[1], low[2]], [high[0] - 0.42, high[1], high[2]], high];
      kit.paste(wing, s > 0 ? sheetOf(...quad) : sheetOf(quad[1], quad[0], quad[3], quad[2]));
    }
  }
}

/** Two leaves that slide, or one, in an opening that lies a little deeper than the side. */
function doors(pen: SidePen, body: string, x0: number, x1: number, panes: Point[]): void {
  pen.fill(x0, x1, 7.5, 19.2, shade(body, 0.6));
  pen.fill(x0 + 0.3, x1 - 0.3, 7.5, 18.9, body);
  for (const [a, b] of panes) pen.pane(a, b, 12.7, 18, 0.4, '#a9aeac', 0.14);
  if (panes.length > 1) pen.line([[(x0 + x1) / 2, 7.5], [(x0 + x1) / 2, 18.9]], 0.16, shade(body, 0.5));
  pen.fill(x0 - 0.2, x1 + 0.2, 7.2, 7.5, '#b9b4aa');
}

/** A window in a bright frame, whose panes meet at the posts given. */
function window7(pen: SidePen, x0: number, x1: number, posts: number[]): void {
  pen.pane(x0, x1, 12.55, 18.25, 0.7, SASH, 0.28);
  for (const x of posts) {
    pen.fill(x - 0.2, x + 0.2, 12.55, 18.25, '#3d4342');
    pen.fill(x + 0.75, x + 0.95, 12.55, 18.25, '#8b9492');
  }
}

/** The recess at the end of a car with steps in it. */
function ladder(pen: SidePen, body: string, x0: number, x1: number): void {
  pen.fill(x0, x1, 7.8, 17.6, shade(body, 0.72));
  for (let y = 8.6; y < 17; y += 1.35) pen.fill(x0 + 0.3, x1 - 0.3, y, y + 0.4, shade(body, 0.35));
}

/** The low rounded box of an air conditioner, with a grille in its flank. */
function cooler(kit: Car, x: number, long: number, z: number, wide: number, top: number): void {
  const section = rounded(-wide / 2, wide / 2, 0, 2.3, 0.75);
  kit.add(paint('#cbc7b9'), prism(section, x - long / 2, x + long / 2).translate(0, top, z));
  for (const s of [-1, 1]) kit.add(M.grille, box(long * 0.36, 1, 0.12, x + long * 0.12, top + 1.25, z + s * (wide / 2 + 0.01)));
}

/** The red of the sides goes over the shoulders. Only the top is grey. */
function deckOver(kit: Car, x0: number, x1: number): void {
  const line = Array.from({ length: 17 }, (_, i): Point => {
    const z = 6.1 * Math.cos((Math.PI * i) / 16);
    return [z, roofAt(S7, z) + 0.05];
  });
  kit.add(M.roof, skin(line, x0, x1));
}

const END = { bow: 1.5, flat: 7, soft: true } as const;

export function mei7000(kind: string, livery: Livery): Car {
  const body = livery.body;
  const number = livery.number ?? 7001;
  if (kind !== 'cab') return middle(livery, kind === 'mid-b' ? number + 150 : number + 50);

  const long = LEAD - PLAIN;
  const plain = buildCar({
    length: long,
    shape: S7,
    roof: paint(body),
    side: (pen) => {
      const X = (d: number): number => LEAD - d;
      pen.fill(0, pen.width, pen.low, pen.high, body);
      pen.modelling(0.12);
      doors(pen, body, X(47.8), X(39.6), [[X(45.6), X(40.4)]]);
      window7(pen, X(95.4), X(50), [61.4, 73.3, 84.7].map(X));
      doors(pen, body, X(104.9), X(96.5), [[X(103.9), X(101.2)], [X(100.2), X(97.5)]]);
      window7(pen, X(119.3), X(107.9), [X(113.6)]);
      ladder(pen, body, X(124.3), X(122));
      pen.text(String(number), X(92.4), 9.1, 1.5, '#d8d2c2');
    },
    face: (pen) => plainEnd(pen, body),
    front: END,
    bothEnds: true,
    end: () => undefined,
    gangways: { front: false, rear: true },
  });
  const kit = new Car();
  kit.include(plain, new THREE.Matrix4().makeTranslation(-PLAIN / 2, 0, 0));
  front(kit, livery);
  const X = (d: number): number => HALF - d;
  deckOver(kit, X(LEAD - 1.6), X(JOINT));
  // on the right the resistors in their black cages, on the left the coolers, and behind them the pantograph
  for (let i = 0; i < 5; i++) kit.add(paint('#5f5a53', 'boards'), box(9.4, 2, 4.2, X(47 + i * 10.4), 23.3, 3.2));
  for (const d of [52.2, 70.6, 88]) cooler(kit, X(d), 13, -3.2, 4.8, 22.1);
  diamond(kit, X(109), 22.6, 9.2, 9.4);
  for (const d of [99, 121]) kit.add(M.insulator, rod(0.5, 1.6, 'y', X(d), 23, 2.6, 10), rod(0.5, 1.6, 'y', X(d), 23, -2.6, 10));
  for (const [d, w] of [[44, 9], [56, 11], [70, 8], [82, 10]]) kit.add(M.dark, hung(X(d), w, 5.4, 4.4, 4, 6.4), hung(X(d + 1), w - 2, -5.4, 4.4, 3.6, 6.4));
  kit.add(M.dark, box(LEAD - 20, 1, 13, X(70), 6.2, 0), tank(X(63), 9, 0));
  return kit;
}

function middle(livery: Livery, number: number): Car {
  const body = livery.body;
  return buildCar({
    length: MIDDLE,
    shape: S7,
    roof: paint(body),
    side: (pen) => {
      pen.fill(0, pen.width, pen.low, pen.high, body);
      pen.modelling(0.12);
      window7(pen, 1.9, 18.6, [8.5]);
      doors(pen, body, 20.9, 29.5, [[21.9, 24.6], [25.8, 28.5]]);
      window7(pen, 32, 88, [43.2, 54.4, 65.6, 76.8]);
      doors(pen, body, 90.5, 99.1, [[91.5, 94.2], [95.4, 98.1]]);
      window7(pen, 101.4, 118.1, [111.5]);
      pen.text(String(number), 34.6, 9.1, 1.5, '#d8d2c2');
    },
    face: (pen) => plainEnd(pen, body),
    front: END,
    bothEnds: true,
    end: () => undefined,
    gangways: { front: true, rear: true },
    fit: (kit) => {
      const X = (d: number): number => MIDDLE / 2 - d;
      deckOver(kit, 1.6 - MIDDLE / 2, MIDDLE / 2 - 1.6);
      for (const d of [16.4, 42, 77, 102]) cooler(kit, X(d), 13.2, 0, 9, 22.1);
      for (const [d, w] of [[5.2, 5.6], [57, 11]]) kit.add(paint('#5f5a53', 'boards'), box(w, 2.3, 7.4, X(d), 23.4, 0));
      for (const [d, w] of [[36, 9], [48, 10], [61, 9], [74, 11], [86, 7]]) kit.add(M.dark, hung(X(d), w, 5.4, 4.4, 4, 6.4), hung(X(d), w - 2, -5.4, 4.4, 3.6, 6.4));
      kit.add(M.dark, box(MIDDLE - 8, 1, 13, 0, 6.2, 0), tank(X(55), 9, 0));
    },
  });
}
