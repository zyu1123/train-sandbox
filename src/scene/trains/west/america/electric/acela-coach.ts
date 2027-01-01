import type * as THREE from 'three';
import { box, facePolygon, rod, shade } from '../../../../drawing/build';
import { paint } from '../../../../drawing/ink';
import { Car, M, type SidePen, bothSides, slabUp, tapered } from '../../../kit';
import { type Paper, type Point, type Spot, papered, smooth } from '../../kit/papered';
import { RED, SILVER, SKIRT } from './acela-paint';

/**
 * The coaches of an Acela. Their windows are where a photograph of 3412 from above and one of a whole train square on have them, their section and
 * their roof where the photographs of the power cars see them behind these. `d` is a distance from the coupling at the end with the door.
 */

const LONG = 162.1;
/** Half the gap between two bodies. */
const GAP = 2.2;
const X = (d: number): number => LONG / 2 + GAP - d;
const END = GAP + LONG;

/** Half a section over the skirts, from the foot of the side to the crown. */
const SECTION: Point[] = [[9.3, 6.7], [9.7, 9.2], [9.88, 11.5], [9.74, 14.5], [9.55, 17.4], [9.35, 20.4], [9.15, 21.7], [8.7, 22.85], [7.6, 23.7], [6.2, 24.25], [4.2, 24.6], [2.1, 24.75], [0, 24.8]];
const [LOW, EAVES, HALF] = [3.2, 23, 9.9];
/** Where the skirts reach down, from the end with the door to the middle, and how far where there are wheels. */
const FOOT: Point[] = [[GAP, LOW], [13.2, LOW], [14.6, 6.55], [38.6, 6.55], [40, LOW], [126.5, LOW], [127.9, 6.55], [151.9, 6.55], [153.3, LOW], [END, LOW]];

const ROOF = '#8f989c';
const TURQUOISE = '#6db4bb';
const NIGHT = '#34526f';
const [SEAM, FINE] = ['rgba(38, 42, 46, 0.5)', 'rgba(38, 42, 46, 0.3)'];

type Span = readonly [from: number, to: number];
interface Look {
  number: string;
  /** Where the doors are, and the windows of either side. */
  doors: readonly number[];
  right: readonly Span[];
  left: readonly Span[];
  /** Shapes of colour, those of the right side and those of the left. */
  shapes: readonly (readonly [color: string, right: boolean, left: boolean, line: Point[]])[];
}

const PITCH = 13.27;
const large = (from: number, count: number): Span[] => Array.from({ length: count }, (_, i) => [from + PITCH * i, from + PITCH * i + 10.7]);
const [SMALL, NARROW]: [Span, Span[]] = [[18.2, 22.1], [[31.2, 35], [38.3, 42]]];

/** Crescents of colour: beside the door, lower down, and at the other end. */
const AT_DOOR: Point[] = [[8.7, 19.7], [10.9, 19.67], [15, 18.75], [18.8, 16.31], [21.2, 14.41], [22.6, 11.72], [23.2, 10.1], [18.8, 11.75], [15, 13.84], [13.1, 15.91], [11.9, 17.21], [7.2, 17.37], [7.3, 18.85]];
const BELOW: Point[] = [[37.1, 12.01], [39.4, 11.45], [40.3, 10.65], [37.9, 9.67], [33.2, 8.05], [32.3, 8.54], [34.2, 10.1], [35.5, 11.27]];
const AT_END: Point[] = [[149.4, 15.25], [153.6, 13.52], [152.9, 11.83], [150.4, 10.39], [146.7, 9.55], [146.1, 11.61], [149.7, 13.29]];
const ON_LEFT: Point[] = [[8.7, 17.2], [11.6, 19.9], [13.4, 19.5], [15.4, 18.3], [17.7, 13.8], [15.6, 14.8], [13.9, 16.6], [13.4, 17.6], [10, 17.6]];
const LOWER_LEFT: Point[] = [[22.8, 10.2], [25, 9.3], [28, 9.4], [30.2, 10.6], [30, 11.4], [27, 11.3], [24, 11.2]];
const FAR_DOOR = AT_DOOR.map(([d, h]): Point => [END + GAP - d, h]);
/** On the café a bowl with its stem between two windows, and a broad wing over the small ones at the end. */
const BOWL: Point[] = [[52.5, 10.7], [57.6, 10.7], [57.7, 16.8], [59.3, 16.8], [59.4, 10.7], [72, 10.7], [70.6, 9.3], [68, 8.2], [64.5, 7.5], [60.5, 7.5], [57, 8.2], [54.2, 9.3]];
const WING: Point[] = [[158, 17.5], [156, 19.4], [152, 19.8], [147, 19], [141, 17.5], [136.5, 15.5], [133, 13], [128, 11.2], [125.5, 9.6], [125.2, 8.2], [130, 8.8], [136, 10], [142, 11.2], [147, 12], [152, 13], [156, 14.6]];

const CAFE: Span[] = [[27.1, 30.7], ...large(33.2, 3), ...[0, 1, 2, 3].map((i): Span => [74.65 + 13.1 * i, 83.95 + 13.1 * i]), [133.65, 137.35], [145.15, 148.65]];
const FIRST: Span[] = [SMALL, ...NARROW, ...large(44.35, 7), [141, 144.4]];
const [RIGHT, LEFT]: Span[][] = [[NARROW[1], ...large(44.35, 8)], [SMALL, ...NARROW, ...large(44.35, 8)]];
const crescents = (color: string): Look['shapes'] => [[color, true, false, AT_DOOR], [color, true, false, BELOW], [color, false, true, ON_LEFT], [color, false, true, LOWER_LEFT]];

const LOOKS: Record<string, Look> = {
  first: { number: '3214', doors: [11.35], right: FIRST, left: FIRST, shapes: [...crescents(NIGHT), [NIGHT, true, true, AT_END]] },
  business: { number: '3532', doors: [11.35, 155.15], right: RIGHT, left: LEFT, shapes: [...crescents(TURQUOISE), [TURQUOISE, true, true, FAR_DOOR]] },
  cafe: { number: '3314', doors: [11.35, 154.7], right: CAFE, left: CAFE, shapes: [[TURQUOISE, true, true, BOWL], [TURQUOISE, true, true, WING], [TURQUOISE, true, false, AT_DOOR], [TURQUOISE, false, true, ON_LEFT]] },
  end: { number: '3412', doors: [11.35], right: RIGHT, left: LEFT, shapes: [...crescents(TURQUOISE), [TURQUOISE, true, true, AT_END]] },
};

function side(pen: SidePen, { number, doors, right, left, shapes }: Look): void {
  const x = (d: number): number => END - d;
  const level = (h: number, width: number, color: string): void => pen.line([[0, h], [LONG, h]], width, color);
  pen.fill(0, LONG, pen.low, pen.high, SILVER);
  pen.fill(0, LONG, pen.low, 6.68, SKIRT);
  pen.fill(0, LONG, 6.65, 6.97, RED);
  for (const [color, onRight, onLeft, line] of shapes) if (pen.far ? onLeft : onRight) pen.poly((line === BOWL ? line : smooth([...line, line[0]])).map(([d, h]) => [x(d), h]), color);
  level(11.1, 0.07, FINE);
  level(17.8, 0.07, FINE);
  level(20.45, 0.3, '#d3d7d7');
  level(20.25, 0.07, FINE);
  level(22.75, 0.1, SEAM);
  for (const c of doors) {
    pen.line([[x(c - 3.55), 7.1], [x(c - 3.55), 19.6], [x(c - 3.2), 19.95], [x(c + 3.2), 19.95], [x(c + 3.55), 19.6], [x(c + 3.55), 7.1]], 0.13, SEAM);
    pen.pane(x(c + 1.65), x(c - 1.65), 12.1, 17.45, 0.8);
  }
  for (const [d0, d1] of pen.far ? left : right) {
    pen.pane(x(d1), x(d0), 12.1, 17.45, 1);
    if (d1 - d0 > 6) pen.fill(x((d0 + d1) / 2) - 0.1, x((d0 + d1) / 2) + 0.1, 12.1, 17.45, '#2f3332');
    pen.fill(x(d1) + 0.6, x(d0) - 0.6, 11.62, 11.86, '#d9dcda');
  }
  pen.text(number, x(39.9), 19, 1.4, '#46525a', undefined, 'gill');
  // small slots in the skirt, four together
  for (let i = 0; i < 13; i++) for (let k = 0; k < 4; k++) pen.fill(x(44 + 6.15 * i + 0.75 * k) - 0.2, x(44 + 6.15 * i + 0.75 * k) + 0.2, 4.6, 5.65, shade(SKIRT, 0.55));
  pen.quiet(0, LONG, 4.5, 5.8);
}

/** The roof from above, with ribs along it all the way. It runs from the rear to the front, and up the sheet from the right side to the left. */
function ribs(): HTMLCanvasElement {
  const [canvas] = bothSides(LONG, -HALF, HALF, 9, (pen) => {
    pen.fill(0, LONG, -HALF, HALF, ROOF);
    for (let i = -14; i <= 14; i++) pen.fill(0, LONG, i * 0.6 - 0.12, i * 0.6 + 0.12, shade(ROOF, 0.74));
    pen.quiet(0, LONG, -HALF, HALF);
  });
  return canvas;
}

/** A hood on the roof with two fans in it, and slots on both of its flanks. */
function hood(kit: Car, d0: number, d1: number): void {
  const plate = (inside: number, half: number): Point[] => [[X(d1 - inside), 1.4 - half], [X(d1 - inside - 1.4), -half], [X(d0 + inside + 1.4), -half], [X(d0 + inside), 1.4 - half], [X(d0 + inside), half - 1.4], [X(d0 + inside + 1.4), half], [X(d1 - inside - 1.4), half], [X(d1 - inside), half - 1.4]];
  kit.add(paint('#a3abae'), tapered(plate(0, 6.3), plate(2.6, 4.7), 23.9, 26));
  for (const by of [10.3, 16.2]) kit.add(paint('#59646a'), rod(1.75, 0.16, 'y', X(d0 + by), 26.02, 0, 20));
  // the grating lies on the flank, which leans over, with slats along it
  const lean = Math.atan2(1.6, 2.1);
  for (const s of [1, -1]) {
    const on = (shape: THREE.BufferGeometry, up: number, out: number): THREE.BufferGeometry => shape.translate(0, up, s * out).rotateX(-s * lean).translate(X(d0 + 14), 23.9, s * 6.3);
    kit.add(paint('#3a4348', 'bare'), on(box(9.6, 1.6, 0.1), 1.55, 0.02));
    for (const up of [1.05, 1.55, 2.05]) kit.add(paint('#a3abae'), on(box(9.4, 0.2, 0.12), up, 0.09));
  }
}

export function coach(kind: string): Car {
  const kit = new Car();
  const look = LOOKS[kind];
  const [right, left] = bothSides(LONG, LOW, EAVES, 14, (pen) => side(pen, look));
  const along = (x: number): number => x / LONG + 0.5;
  const up = (h: number): number => (h - LOW) / (EAVES - LOW);
  const papers: Paper[] = [
    { canvas: ribs(), at: ([x, , z]) => [along(x), 0.5 - z / (2 * HALF)], shows: (way) => way.y > 0.58 },
    { canvas: right, at: ([x, h]) => [along(x), up(h)], shows: (way) => way.z > 0 },
    { canvas: left, at: ([x, h]) => [1 - along(x), up(h)], shows: () => true },
  ];
  // from the foot of the right side over the roof to that of the left
  const row = (at: (h: number) => Point): Spot[] => [...FOOT].reverse().map(([d, h]) => { const [a, y] = at(h); return [X(d), y, a]; });
  const foot = (h: number): Point => [h > LOW ? 9.28 : 8.9, h];
  const half = [row(foot), ...SECTION.map(([a, h]) => row(() => [a, h]))];
  papered(kit, [...half, ...half.slice(0, -1).map((line) => line.map(([x, y, z]): Spot => [x, y, -z])).reverse()], papers);

  const section: Point[] = [foot(LOW), ...SECTION];
  const round = [...section, ...section.slice(0, -1).map(([a, h]): Point => [-a, h]).reverse()];
  for (const way of [1, -1]) {
    const end = facePolygon(round, LONG / 2);
    kit.add(paint('#59636a'), way > 0 ? end : end.rotateY(Math.PI));
    kit.add(paint('#30383d', 'bare'), box(GAP - 0.01, 15.6, 15.6, way * (LONG / 2 + GAP / 2 - 0.005), 14.9, 0));
    kit.add(paint('#454f56'), box(GAP - 0.01, 1.1, 1.8, way * (LONG / 2 + GAP / 2 - 0.005), 5, 0));
  }
  // what closes it below: under the whole floor, between the trucks, and at both ends
  kit.add(M.black, box(LONG - 0.4, 0.4, 18, 0, 6.85, 0));
  for (const [d0, d1, by] of [[40.2, 126.3, 1.4], [GAP + 0.2, 13, 0], [153.5, END - 0.2, 0]]) {
    kit.add(M.black, slabUp([[X(d1), 3.4], [X(d0), 3.4], [X(d0 - by), 6.9], [X(d1 + by), 6.9]], 8.6));
  }
  hood(kit, 22.8, 44.9);
  hood(kit, 136.5, 158.3);
  return kit;
}
