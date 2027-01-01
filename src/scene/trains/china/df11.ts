import * as THREE from 'three';
import type { Livery } from '../../../data/trains';
import { bar, box, rod, shade } from '../../drawing/build';
import { type Paint, paint } from '../../drawing/ink';
import { Car, FacePen, M, type SidePen, loft, prism, slab, slabUp } from '../kit';
import { type Level, type Point, Shell, type Spot, read, trued } from './shell';
import { crest, eased, glass, hose, janney, loop, pipe, warning } from './gear';
import { SLOPE, TRUE, type Tank, airTank, cooler, covers, deck, grille, handles, hangers, hoisting, lid, outlets, resistors, ridge, sandbox, shoulders, slatting, slope, steps, tank, tub, vent, wide } from './qishuyan';

/**
 * DF11 diesel locomotive, measured in a line scan of 0021 and with cameras
 * fitted to photographs of 0417, 1898, 0315, 0363, 0271 and 0418. Cab I is in
 * front, the cooling room with the two fans is next to cab II. Distances `d`
 * are from the foremost point of a cab backwards, `x` from the middle forwards.
 */

const LENGTH = 130.3;
const HALF = LENGTH / 2;
const WIDE = 10.325;
/** How far from the middle the trucks turn. */
const PIVOT = 37.35;

const SHELL = new Shell({
  length: LENGTH,
  half: WIDE,
  reach: 10.6,
  foot: 7.55,
  bend: { bow: 0, across: 2, along: 2.2 },
  // the plough, the front that slopes forwards, the band with the lamps, and the windscreens that lie back
  profile: [[0.95, 0.15], [4.1, 1.85], [6.75, 2.35], [13.2, 0], [15, 0], [24, 4.06]],
  eaves: [[0, 23.17], [13.1, 23.17], [13.5, 22.87]],
});

/** What differs between the first engines and those built later. */
interface Batch {
  /** Between which heights the windows of the engine room lie, and where along the right side and the left one. */
  sill: number;
  lintel: number;
  right: Point[];
  left: Point[];
  /** The door of a cab, the rails beside it, the step below it and the number in front of it, by their distances from the front. */
  door: Point;
  rails: Point;
  step: Point;
  plate: [d0: number, d1: number, y0: number, y1: number];
  /** Height of the rail below the windscreens. */
  rail: number;
  /** How the two wipers are parked, as (a, y): the foot of the arm, the knee where the blade hangs on it, and the ends of the blade. */
  wipers: [foot: Point, knee: Point, from: Point, to: Point][];
  /** The badge on the right side and on the left one, and how big it is. */
  badge: { x: Point; y: number; r: number; text: [y: number, size: number, wide: number] };
}

const FIRST: Batch = {
  sill: 18.93,
  lintel: 21.97,
  right: [[-48.8, -46], [-13.1, -10.2], [45.9, 48.8]],
  left: [[-48.8, -46], [9.1, 12.6], [45.9, 48.8]],
  door: [9.6, 12.58],
  rails: [9.23, 12.97],
  step: [10.05, 12.5],
  plate: [3.4, 7.45, 13.55, 14.5],
  rail: 16.1,
  wipers: [[[4.55, 17.25], [4.23, 19.85], [5.16, 19.09], [2.77, 20.66]], [[-4.55, 17.25], [-6.47, 19.12], [-6.32, 20.77], [-6.7, 18.13]]],
  badge: { x: [-0.94, -0.3], y: 14.69, r: 1.063, text: [11.86, 0.98, 4] },
};

const LATER: Batch = {
  sill: 18.03,
  lintel: 22.02,
  right: [[-48.95, -46], [-13.8, -10.2], [-5.3, -2.5], [27.8, 31.5], [46, 48.9]],
  left: [[-48.95, -46], [1.55, 4.3], [9, 12.75], [27.8, 31.5], [46, 48.9]],
  door: [9.3, 12.35],
  rails: [9, 12.88],
  step: [9.4, 11.85],
  plate: [3.3, 7.35, 13.87, 14.75],
  rail: 16.6,
  wipers: [[[4.5, 17.35], [6.75, 19.85], [7.55, 20.87], [5.92, 18.8]], [[-4.55, 17.35], [-5.55, 19.4], [-6.76, 21.25], [-5.34, 18.95]]],
  badge: { x: [0.31, -0.4], y: 14.5, r: 1, text: [11.64, 1.06, 4.3] },
};

interface Look {
  light: string;
  blue: string;
  /** The thin line above the pale one. */
  line: string;
  roof: string;
  deck: string;
  apron: string;
  rail: string;
  /** What the plate under the foot of the plough is painted. */
  sill: string;
  /** The shutters over the fans, and how far they are open: that of the fan next to the cab, and the other. */
  slat: string;
  open: Point;
  depot: string;
  batch: Batch;
}

const LOOKS: Record<string, Look> = {
  // 0021, and the face after 0363
  cream: { light: '#efe0b4', blue: '#0f3d96', line: '#1a4da0', roof: '#8597a5', deck: '#7a868f', apron: '#536579', rail: '#4a4a48', sill: '#77604f', slat: '#8b979c', open: [0.95, 0.3], depot: '广铁广段', batch: FIRST },
  // 0417
  white: { light: '#ebe7dd', blue: '#0a41cc', line: '#0a45c4', roof: '#8b99ab', deck: '#7d7b7a', apron: '#6a7480', rail: '#d3d1ca', sill: '#b0342b', slat: '#b3aea4', open: [0, 0], depot: '京局京段', batch: LATER },
};

const WHITE = '#eeece4';
const RED = '#c5332d';
const THIN = 'rgba(40, 44, 52, 0.3)';

/** Heights of the bands on the front: the line, the pale band under it, and the lower one. */
const BANDS = { line: [15.6, 16], pale: [15.1, 15.6], low: [10.45, 11] } as const;
/** How far the upper ones have risen, by the distance from the front. */
const RISE: Point[] = [[0, 0], [1.5, 0.1], [2.6, 0.35], [4.1, 0.62], [5.8, 0.93], [7.5, 1.2], [8.9, 1.36], [9.6, 1.4]];

/** The plate with the class and the number, between two points of a sheet from the viewer's left. */
function numberPlate(pen: FacePen | SidePen, from: number, to: number, y0: number, y1: number, number: number): void {
  const [at, w, h] = [(t: number): number => from + (to - from) * t, Math.abs(to - from), y1 - y0];
  pen.fill(from, to, y0, y1, RED);
  pen.text('DF', at(0.155), (y0 + y1) / 2 - 0.02 * h, 1.12 * h, WHITE, w * 0.26, 'hei');
  pen.text('11', at(0.365), y0 + 0.36 * h, 0.7 * h, WHITE, w * 0.12, 'hei');
  pen.text(String(number).padStart(4, '0'), at(0.71), (y0 + y1) / 2 - 0.02 * h, 1.16 * h, WHITE, w * 0.54, 'hei');
}

/** A thin line round a door or a hatch with round corners. */
function outline(pen: SidePen, [x0, x1]: Point, y0: number, y1: number, r: number, color: string): void {
  const edge = eased([[x0, y0], [x0, y1], [x1, y1], [x1, y0]], r);
  pen.line([...edge, edge[0]], 0.1, color);
}

const circle = (x: number, y: number, r: number): Point[] => Array.from({ length: 25 }, (_, i) => [x + r * Math.cos((i * Math.PI) / 12), y + r * Math.sin((i * Math.PI) / 12)]);

/** The part of the drawing of a side that belongs to a cab: what lies round the corner, its window, its door. */
function cabSide(pen: SidePen, p: Look, end: 1 | -1, number: number): void {
  const { batch } = p;
  const X = (y: number, d: number): number => HALF + end * SHELL.onSheet(y, d);
  const between = (y: number, [d0, d1]: Point): Point => [Math.min(X(y, d0), X(y, d1)), Math.max(X(y, d0), X(y, d1))];
  const ways = [-0.1, 0.4, 0.9, 1.5, 2, 2.6, 3.3, 4.1, 5, 5.8, 6.6, 7.5, 8.2, 8.9, 9.6, 13];
  const band = ([y0, y1]: readonly [number, number], color: string): void => {
    const edge = (y: number): Point[] => ways.map((d) => [X(y + read(RISE, d), d), y + read(RISE, d)]);
    pen.poly([...edge(y1), ...edge(y0).reverse()], color);
  };
  // all that lies above the line is pale already
  const under = ways.map((d): Point => [X(16 + read(RISE, d), d), 16 + read(RISE, d)]);
  pen.poly([...under, [X(9, 13), 7.5], [X(9, -0.1) + end * 3, 7.5], [X(16, -0.1) + end * 3, 16]], p.blue);
  band(BANDS.line, p.line);
  band(BANDS.pale, p.light);
  pen.poly([[X(10.45, -1), 10.45], [X(10.45, 9), 10.55], [X(10.45, 13), 10.55], [X(10.45, 13), 11.1], [X(11, 9), 11.1], [X(11, -1), 11]], p.light);
  // thin bands stay paint, without ink along their edges
  const reach = between(16, [-0.1, 13]);
  for (const [y0, y1] of [[15, 17.5], [10.35, 11.2]]) pen.quiet(...reach, y0, y1);
  const frame = '#3d4248';
  pen.poly([[X(17.55, 3.18), 17.55], [X(22.02, 5.2), 22.02], [X(22.02, 8.6), 22.02], [X(17.55, 8.6), 17.55]], frame);
  glass(pen, [[X(17.85, 3.65), 17.85], [X(21.72, 5.4), 21.72], [X(21.72, 8.3), 21.72], [X(17.85, 8.3), 17.85]], 0.1, '#2b3036', 0.05);
  pen.fill(...between(20, [5.55, 5.85]), 17.85, 21.72, frame);
  const [d0, d1] = batch.door;
  outline(pen, between(17, batch.door), 12, 22.7, 0.75, THIN);
  if (batch === FIRST) pen.pane(...between(20, [d0 + 0.35, d1 - 0.48]), 17.8, 21.6, 0.5, frame, 0.22);
  else outline(pen, between(17, [d0 - 0.75, d1 + 0.6]), 11.4, 23, 0.8, THIN);
  pen.round(...between(9.5, batch.step), 9.06, 9.98, 0.44, '#23272c');
  pen.text(end > 0 ? 'I' : 'II', X(21, 9.02), 21.3, 0.95, RED, undefined, 'song');
  // the plate starts where the viewer's left is
  const [from, to, y0, y1] = batch.plate;
  const [n0, n1] = between(14.3, [from, to]);
  numberPlate(pen, pen.far ? n1 : n0, pen.far ? n0 : n1, y0, y1, number);
  if (batch === FIRST) pen.text(p.depot, X(15, 5.3), 14.92, 0.5, WHITE, 2, 'song');
  pen.line(circle(X(8.9, 7), 8.9, 0.52), 0.09, shade(p.blue, 0.55));
  if (batch === FIRST) pen.text('救援吊座', X(8, 6.4), 8.05, 0.42, WHITE, 1.5, 'hei');
  else pen.text('救援吊座', X(8, 6.4), 8.03, 0.3, WHITE, 1.1, 'hei');
}

function side(pen: SidePen, p: Look, number: number): void {
  const { batch } = p;
  const X = (x: number): number => HALF + x;
  const s = pen.far ? -1 : 1;
  pen.fill(0, LENGTH, pen.low, pen.high, p.light);
  pen.fill(13, LENGTH - 13, pen.low, 17.4, p.blue);
  pen.fill(13, LENGTH - 13, 16.95, 17.4, p.line);
  pen.fill(13, LENGTH - 13, 16.45, 16.95, p.light);
  pen.fill(13, LENGTH - 13, 10.55, 11.1, p.light);
  cabSide(pen, p, 1, number);
  cabSide(pen, p, -1, number);
  pen.modelling(0.08);
  for (const [y0, y1] of [[16.35, 17.5], [10.45, 11.2]]) pen.quiet(13, LENGTH - 13, y0, y1);
  for (const [a, b] of [[-44.46, -37.3], [-35.96, -28.87], [-27.45, -20.4], [18.8, 25.8], [37.5, 44.6]]) grille(pen, X(a), X(b), 11.6, 21.9, 21);
  for (const [a, b] of pen.far ? batch.left : batch.right) pen.pane(X(a) + 0.2, X(b) - 0.2, batch.sill + 0.22, batch.lintel - 0.22, 0.62, '#3a3d40', 0.22);
  for (const x of pen.far ? [-3.15, -11.9] : [1.82, 10.6]) {
    pen.fill(X(x - 1.5), X(x + 1.5), 19.1, 22.1, shade(p.light, 0.72));
    pen.fill(X(x - 1.3), X(x + 1.3), 19.3, 21.9, batch === LATER ? '#5b4c3f' : '#a3937a');
    pen.fill(X(x - 0.12), X(x + 0.12), 19.3, 21.9, shade(p.light, 0.85));
  }
  const badge = batch.badge.x[pen.far ? 1 : 0];
  crest(pen, X(badge), batch.badge.y, batch.badge.r, WHITE);
  const [y, size, wide] = batch.badge.text;
  pen.text(p.depot, X(badge), y, size, WHITE, wide, 'song');
  pen.line(circle(X(5), 12.95, 0.9), 0.09, shade(p.blue, 0.75));
  // the plate of the works, at the viewer's left on both sides
  const plate = X(-47.8 * s);
  const [ground, ink] = batch === LATER ? ['#c39a4a', '#5a4630'] : ['#b5342e', WHITE];
  const foot = batch === LATER ? 7.95 : 8.68;
  pen.fill(plate - 1.7, plate + 1.7, foot, foot + 1.3, batch === LATER ? '#8d6d33' : WHITE);
  pen.fill(plate - 1.6, plate + 1.6, foot + 0.1, foot + 1.2, ground);
  pen.text('戚墅堰机车车辆厂', plate, foot + 0.86, 0.42, ink, 2.9, 'hei');
  pen.text('常州', plate, foot + 0.37, 0.42, ink, undefined, 'hei');
  pen.text('最大速度170km/h', X((batch === FIRST ? -43.45 : -44.5) * s), 8, 0.42, WHITE, batch === FIRST ? 3.5 : 2.75, 'hei');
  for (const e of [-1, 1]) hoisting(pen, X(e * PIVOT), X(e * (PIVOT + 3.4)), WHITE);
}

function face(pen: FacePen, p: Look): void {
  const w = SHELL.edge;
  pen.fill(-w, w, 16, pen.high, p.light);
  pen.fill(-w, w, pen.low, 16, p.blue);
  for (const [[y0, y1], color] of [[BANDS.line, p.line], [BANDS.pale, p.light], [BANDS.low, p.light]] as const) pen.fill(-w, w, y0, y1, color);
  pen.modelling(0.06);
  for (const [y0, y1] of [[15, 16.1], [10.35, 11.1]]) pen.quiet(-w, w, y0, y1);
  for (const s of [1, -1]) {
    pen.fill(s * 0.36, s * 8.3, 17.78, 22.95, '#4b4b55');
    pen.pane(s > 0 ? 0.83 : -7.83, s > 0 ? 7.83 : -0.83, 18.25, 22.48, 0.12, '#33353b', 0.1);
    // the lamps sit in a recess
    pen.fill(s * 4.22, s * 7.72, 13.24, 15.06, shade(p.blue, 0.4));
    pen.fill(s * 4.22, s * 7.72, 13.24, 13.42, shade(p.blue, 1.7));
    if (p.batch === LATER) warning(pen, s * 5.95, 11.93, 12.37, 0.46, 1.95, WHITE, 0.85);
    else for (const [words, y] of [['电 化 区 段', 12.64], ['严 禁 攀 登', 11.62]] as const) pen.text(words, s * 5.95, y, 0.8, WHITE, 2.4, 'song');
  }
  pen.text('重联插座', 2.42, 8.05, 0.42, WHITE, 1.3, 'song');
  pen.text('电空插座', 7.28, 8.53, 0.42, WHITE, 1.3, 'song');
}

/** The hood over a cab, fitted to its outline in six photographs, which passes into the round shoulders of the roof. */
const HOOD: Level[] = [23.6, 24, 24.45, 24.9, 25.4, 25.85, 26.2, 26.55, 26.86, 27.18, 27.6, 27.93, 28.15, 28.33, 28.56, 28.76, 28.88].map((y) => {
  const up = (y - 23.17) / 6.18;
  const end = wide(y);
  const half = Math.max(end - 0.11 * Math.sin(Math.PI * up), 0);
  return { y, half, end, back: 3.72 + 8.84 * (1 - (1 - up ** 1.6) ** (1 / 1.6)), bow: 4.19 * up ** 1.48, across: Math.min(half, 1.46 + 3.96 * up), along: 1.5 + 13.1 * up };
});
const HOOD_ENDS = 13.2;

const { height, width } = SHELL.onHood(HOOD, HOOD_ENDS);

/** A point on the hood, d back and a to the right. */
const onHood = (d: number, a: number, off = 0): Spot => [HALF - d, height(d, a) + off, a];

/** A patch on the top of the hood between two lines, each at `d` from one point to another across it. */
const patch = ([d0, a0, b0]: Spot, [d1, a1, b1]: Spot, off = 0.13): Spot[][] =>
  Array.from({ length: 7 }, (_, i) => Array.from({ length: 9 }, (_, k): Spot => {
    const [t, u] = [i / 6, k / 8];
    return onHood(d0 + (d1 - d0) * t, (a0 + (a1 - a0) * t) * (1 - u) + (b0 + (b1 - b0) * t) * u, off);
  }));

/** The grille in each shoulder of the hood, which leans back a little. */
function gill(s: number): Spot[][] {
  const rows = Array.from({ length: 6 }, (_, i) => Array.from({ length: 7 }, (_, k): Spot => {
    const [t, up] = [i / 5, k / 6];
    const y = 24.9 + 1.78 * up;
    const d = 12 - 2.55 * t + 0.42 * up;
    return [HALF - d + 0.04, y + 0.03 + 0.09 * up, s * (width(d, y) + 0.12 - 0.04 * up)];
  }));
  return s > 0 ? rows : rows.map((row) => row.reverse());
}

/** Height of the big lamp. */
const LAMP = 26.2;

/** What the hood carries: the housing of the big lamp, the horns, and on the later engines the grilles in front of the deck and aerials. */
function hoodGear(kit: Car, p: Look, first: boolean): void {
  const roof = paint(p.roof);
  const dark = paint(shade(p.roof, 0.55));
  // the housing is an arch that sinks into the hood behind it, closed by a plate that holds the lamp
  const arch = (half: number, foot: number, top: number): Point[] => [[half, foot], ...Array.from({ length: 13 }, (_, i): Point => [half * Math.cos((i * Math.PI) / 12), top - half + half * Math.sin((i * Math.PI) / 12)]), [-half, foot]];
  const row = (d: number, half: number, foot: number, top: number): Spot[] => arch(half, foot, top).map(([z, y]) => [HALF - d, y, z]);
  kit.add(roof, loft([row(10.2, 1.3, 27, 28.75), row(7.4, 1.45, 26, 28.3), row(5.4, 1.56, 24.5, 27.72), row(4.4, 1.58, 24.3, 27.58)], 0.5));
  kit.add(dark, prism(arch(1.6, 24.4, 27.68), HALF - 4.42, HALF - 4.26), rod(1.38, 0.26, 'x', HALF - 4.18, LAMP, 0, 32));
  kit.add(paint('#c9cdca'), rod(1.12, 0.1, 'x', HALF - 4.05, LAMP, 0, 28));
  // horns stand on the front edge of the deck, the one in the middle higher and turned backwards
  for (const a of [4.15, -4.15]) horn(kit, dark, onHood(10.65, a), 29.5, 1);
  horn(kit, dark, onHood(11.1, 0.2), 30.05, -1, 1.2);
  kit.add(dark, ...pipe(0.22, onHood(7.9, -0.75), onHood(7.9, -0.75, 1), onHood(7.9, 0.2, 0.8), onHood(7.9, 0.2)));
  if (p.batch !== LATER) return;
  const [hole, edge] = ['#2f3336', shade(p.roof, 0.9)];
  kit.paste(slatting(3.8, 6.7, 24, hole, edge), loft(patch([13.1, 3.4, -3.4], [9.35, 3.2, -3.2]), 0.9));
  const seam = paint(shade(p.roof, 0.72), 'bare');
  for (const s of [1, -1]) {
    kit.paste(slatting(2.9, 1.8, 5, hole, edge), loft(s > 0 ? patch([12.7, 7.6, 6.3], [9.9, 6.8, 4.65]) : patch([12.7, -6.3, -7.6], [9.9, -4.65, -6.8]), 0.9));
    kit.paste(slatting(2.55, 2.4, 8, hole, edge), loft(gill(s), 0.9));
    kit.add(seam, ...pipe(0.07, [HALF - 13.2, 27.85, s * 8.05], ...([[11.4, 7.9], [9.25, 7.75], [9.02, 6.72], [8.85, 5.43], [8.74, 4], [8.66, 2], [8.64, 0]] as Point[]).map(([d, a]) => onHood(d, s * a, 0.05))));
    if (!first) continue;
    const [x, y, z] = onHood(7.66, s * 5.45);
    kit.add(dark, box(0.55, 0.75, 0.85, x, y + 0.45, z), rod(0.24, 1.05, 'y', x, y + 1.3, z, 8, 0.15));
  }
  // under a cowl beside the horn, and on a stand behind the middle one
  if (!first) return;
  const cowl = [prism([[4.6, 28.95], [4.5, 29.3], [4.2, 29.7], [3.9, 30], [3.7, 29.97], [3.45, 29.65], [3.2, 29.5], [3.2, 29.3]], 1, 1.8), box(0.35, 1, 0.4, 1.6, 28.55, 4.4), box(0.35, 0.9, 0.35, 1.6, 28.9, 3.35)];
  const mast = [box(0.7, 1, 0.6, 3.95, 29.3, -0.9), box(1, 0.35, 0.9, 3.95, 29.9, -0.9), rod(0.3, 0.8, 'y', 3.95, 30.35, -0.9, 8, 0.2)];
  kit.add(dark, ...[...cowl, ...mast].map((g) => g.translate(HALF - 14.5, 0, 0)));
}

/** A horn on its bracket, which widens upwards to the sound box. */
function horn(kit: Car, coat: Paint, [x, foot, z]: Spot, y: number, way: 1 | -1, long = 1.6): void {
  const outline: Point[] = [[0.38, foot - 0.1], [0.6, y - 0.2], [0.55, y + 0.22], [0.28, y + 0.46], [-0.28, y + 0.46], [-0.55, y + 0.22], [-0.6, y - 0.2], [-0.38, foot - 0.1]];
  kit.add(coat, prism(outline.map(([a, h]): Point => [z + a, h]), x - 0.16, x + 0.16), rod(0.5, 0.4, 'x', x + way * 0.3, y, z, 14));
  const [bell, mouth] = [paint('#7b6a4c'), x + way * long];
  kit.add(bell, rod(0.16, long - 0.6, 'x', x + (way * long) / 2, y, z, 8), rod(way > 0 ? 0.18 : 0.5, 0.62, 'x', mouth - way * 0.31, y, z, 16, way > 0 ? 0.5 : 0.18));
  kit.add(paint('#4b4237', 'bare'), rod(0.4, 0.03, 'x', mouth + way * 0.01, y, z, 16));
}

/** The big lamp and the pairs low down. */
const LAMPS = { y: 14.13, white: 6.77, red: 5.1 };

/** What stands out from the front: the moulding over it, rails, wipers, lamps, the plate, the step board. */
function fittings(kit: Car, p: Look, number: number): void {
  const { batch } = p;
  const blue = paint(p.blue);
  const rail = paint(p.rail, 'bare');
  const on = (a: number, y: number, off: number): Spot => [SHELL.nose(y, a) + off, y, a];
  kit.add(paint(p.light), SHELL.gutter([[0, -0.16], [0.24, -0.14], [0.28, 0], [0.24, 0.12], [0, 0.14]], 13.45));
  kit.add(blue, SHELL.belt([[-0.3, 6.72, 6.7], [0, 6.75, 6.7], [0, 7.55, 7.45]].map(([off, y, d]) => ({ off, y, from: -SHELL.way(y, d), to: SHELL.way(y, d) })), 0.9));
  for (const a of [-6.55, -3.9, -1.3, 1.3, 3.9, 6.55]) kit.add(rail, batch === LATER ? rod(0.24, 0.4, 'x', ...on(a, batch.rail, 0.15), 10) : bar(on(a, batch.rail - 0.1, 0), on(a, batch.rail, 0.42), 0.14));
  kit.add(rail, bar(on(-6.55, batch.rail, 0.42), on(6.55, batch.rail, 0.42), 0.17));
  // the board to stand on slopes down to a pipe along its edge, and bolts hold it to the wall
  kit.add(blue, SHELL.belt([[0, 10.42], [0.82, 10.12], [0.95, 10.1], [1, 10.2], [0.93, 10.3], [0, 10.6]].map(([off, y]) => ({ off, y, from: -7, to: 7 })), 0.4));
  for (const a of [-4.2, -1.4, 1.4, 4.2]) kit.add(blue, rod(0.14, 0.3, 'x', ...on(a, 10.68, 0.12), 8));
  for (const a of [-6.95, 6.95]) kit.add(blue, bar(on(a, 9.7, 0), on(a, 10.15, 0.9), 0.18));
  // each wiper has an arm that is bent where the blade hangs on it
  for (const [foot, knee, from, to] of batch.wipers) kit.add(M.black, bar(on(...foot, 0.1), on(...knee, 0.25), 0.12), bar(on(...from, 0.2), on(...to, 0.2), 0.16), rod(0.2, 0.3, 'x', ...on(...foot, 0.05), 10));
  const post = paint('#c3b7a4', 'bare');
  const top = batch === LATER ? 22.3 : 19.95;
  for (const s of [1, -1]) {
    for (const a of [LAMPS.white, LAMPS.red]) kit.add(M.black, rod(0.7, 0.34, 'x', HALF, LAMPS.y, s * a, 20));
    // rails beside the doors
    for (const d of batch.rails) kit.add(post, bar([HALF - d, 9.15, s * 10.77], [HALF - d, top, s * 10.77], 0.15), ...[9.2, top - 0.05].map((y) => box(0.4, 0.2, 0.5, HALF - d, y, s * 10.56)));
  }
  kit.sign(5.66, 1.22, (pen) => numberPlate(pen, -2.83, 2.83, 0, 1.22, number), (board) => board.translate(HALF + 0.05, 14.19, 0));
  // sockets for the wires of a second engine
  const metal = paint(batch === LATER ? shade(p.blue, 1.2) : '#a9acab');
  kit.add(metal, rod(0.44, 0.7, 'x', SHELL.nose(8.93) + 0.2, 9, -2.45, 12), box(0.14, 0.14, 1.1, SHELL.nose(8.93) + 0.6, 8.95, -2.75), rod(0.26, 0.5, 'x', SHELL.nose(9.2) + 0.15, 9.21, -7.3, 10));
}

/** The apron under the front, which ends in a plough with a pattern of stripes and slots. */
function plough(kit: Car, p: Look): void {
  const around = (y: number, off: number, d: number) => ({ y, off, from: -SHELL.way(y, d), to: SHELL.way(y, d) });
  // it faces the sky below the bend, and the ground above it
  SHELL.plate(kit, paint(shade(p.apron, 1.12)), [around(0.95, -0.8, 3.95), around(2.5, -0.6, 4.6), around(4.1, -0.35, 5.35)]);
  SHELL.plate(kit, paint(shade(p.apron, 0.84)), [around(4.1, -0.35, 5.35), around(5.6, -0.3, 6.1), around(7.25, -0.25, 7.05)]);
  const [low, high] = [0.97, 4.08];
  const back = (y: number): number => read([[0.95, 0.95], [4.1, 2.2]], y);
  const tall = Math.hypot(high - low, back(high) - back(low));
  kit.sign(17, tall, (pen) => stripes(pen, shade(p.apron, 1.12), tall), (board) => board.rotateZ(Math.atan2(back(high) - back(low), high - low)).translate(HALF - back((low + high) / 2) + 0.05, (low + high) / 2, 0));
  kit.add(paint(p.sill), slab([[HALF - 1.3, 8.65], [HALF - 0.3, 8.65], [HALF + 0.25, 6.6], [HALF + 0.25, -6.6], [HALF - 0.3, -8.65], [HALF - 1.3, -8.65]], 0.7, 0.94));
}

/** Red and white stripes under an arc that lean towards the middle, and the slots through which snow and wind pass. */
function stripes(pen: FacePen, coat: string, tall: number): void {
  const k = tall / 3.11;
  const arc: Point[] = [[0, 2.96], [1.63, 2.82], [3, 2.36], [4.23, 1.87], [5.74, 1.26], [7.24, 0.6], [8.45, 0]];
  pen.fill(-8.5, 8.5, 0, tall, coat);
  const top = arc.map(([a, y]): Point => [a, y * k]);
  pen.poly([...top.map(([a, y]): Point => [-a, y]).reverse(), ...top], WHITE);
  // where the edge of a stripe that starts at a0 ends: under the arc or on the middle
  const lean = 0.58;
  const end = (a0: number): Point => {
    for (let y = 0; y < tall; y += 0.03) if (a0 - lean * y <= 0) return [0, y];
      else if (y >= read(top, a0 - lean * y)) return [a0 - lean * y, y];
    return [0, tall];
  };
  for (const s of [1, -1]) {
    for (let a = 0; a < 8; a += 1.32) {
      const [e0, e1] = [end(a), end(a + 0.68)];
      const corner: Point[] = !e0[0] && e1[0] ? [[0, top[0][1]]] : [];
      pen.poly([[a, 0], [a + 0.68, 0], e1, ...corner, e0].map(([x, y]): Point => [s * x, y]), '#c23a32');
    }
    for (const [a, y0, y1] of [[7.8, 0.75, 2.5], [6, 1.38, 2.52], [4.65, 0.36, 0.96], [3.4, 0.3, 1.42], [2.15, 0.32, 1.9], [0.95, 0.3, 2.33]]) pen.round(s * a - 0.28, s * a + 0.28, y0 * k, y1 * k, 0.28, '#23272a');
  }
}

/** The coupler in its pocket, the hoses and their cocks, and the lever that opens it. */
function couplings(kit: Car, p: Look): void {
  const at = HALF - 2.1;
  const [iron, brass, red] = [paint('#4f4a45'), paint('#c79a2b'), paint('#b23a30')];
  kit.add(paint(shade(p.apron, 0.78)), box(1, 3, 3.9, at - 0.05, 5.7, 0.1));
  kit.add(iron, box(0.6, 0.55, 1.28, at + 0.5, 6.85, 1.45), box(0.6, 0.55, 1.28, at + 0.5, 6.85, -1.25), box(0.5, 2.3, 2.5, at + 0.35, 5.5, 0.1));
  janney(kit, HALF + 1.25, 5.5);
  for (const z of [5.95, -6.05]) kit.add(paint('#8f8a80'), rod(0.2, 0.9, 'y', at + 0.45, 6.15, z, 10), box(0.9, 0.24, 0.24, at, 6.4, z)).add(red, box(0.22, 0.2, 0.62, at + 0.5, 6.7, z), bar([at + 0.55, 6.7, z - 0.3], [at + 0.75, 6.1, z - 0.95], 0.1));
  for (const z of [3.7, -3.65]) {
    kit.add(M.black, box(1, 0.4, 0.62, at + 0.23, 6.7, z), ...hose([at + 0.6, 5.5, z], [HALF + 0.35, 4, z * 0.93], [HALF - 0.1, 2.4, z * 0.97], 0.28));
    kit.add(brass, rod(0.27, 0.95, 'y', at + 0.55, 6.05, z, 10), bar([HALF - 0.15, 2.4, z * 0.97], [HALF - 0.4, 1.5, z * 0.97], 0.4), bar([at + 0.6, 6.6, z - 0.3], [at + 0.8, 6.1, z - 0.9], 0.09));
  }
  kit.add(red, bar([HALF - 1.6, 5.6, -2.95], [HALF - 1, 4.7, -2.4], 0.55)).add(M.black, box(1.1, 0.45, 0.75, HALF - 1.95, 5.9, -3.05));
  kit.add(M.black, ...hose([HALF - 1, 4.7, -2.4], [HALF - 0.1, 3, -1.4], [HALF - 0.2, 1.95, 1], 0.42));
  const lever: Spot[] = [[HALF - 1.6, 4.75, 7.95], [HALF - 1.55, 5.03, 7.4], [HALF - 1.55, 4.95, 4.5], [HALF - 1, 4.1, 3.1], [HALF - 0.4, 3.45, 1.9], [HALF + 0.2, 4.2, 0.1]];
  kit.add(M.steel, ...pipe(0.13, ...lever), box(0.5, 0.6, 0.6, HALF - 1.9, 5.3, 6.7));
  kit.add(red, bar([HALF - 1.6, 4.75, 7.95], [HALF - 1.5, 3.55, 8], 0.17));
}

/** Everything that belongs to a cab. */
function front(p: Look, number: number, first: boolean): Car {
  const kit = new Car();
  hoodGear(kit, p, first);
  fittings(kit, p, number);
  plough(kit, p);
  couplings(kit, p);
  return kit;
}

/** Where the two chargers breathe out through the roof. */
const EXHAUSTS = [-11.2, 9.4];

/** The ledge on either side of the opening over the fans, for the right side. */
const LEDGE: Point[] = [[6.6, 27.7], [8.15, 27.55], [8.15, 27.92], [6.6, 28.1]];

function roofGear(kit: Car, p: Look): void {
  const roof = paint(p.roof);
  const top = paint(p.deck);
  const dark = paint(shade(p.deck, 0.75));
  kit.add(top, ...[[-51.95, -45.2], [-19.7, -13.55], [-13.35, 12.1], [12.3, 21.6], [35.1, 51.95]].map(([a, b]) => deck(a, b)));
  // the fans stand in an opening of the deck, with a ledge along either edge
  kit.add(M.grille, box(25.5, 0.1, 16, -32.45, 27.6, 0)).add(top, prism(LEDGE, -45.2, -19.7), prism(LEDGE.map(([z, y]): Point => [-z, y]).reverse(), -45.2, -19.7));
  for (const [i, x] of [-38.3, -26.1].entries()) cooler(kit, dark, x, paint(p.slat), p.open[i]);
  kit.add(top, lid(-51.6, -47.3, 6.1));
  covers(kit, top, [-12.15, -7.1], [-6.65, -1.4], [-0.9, 4.45], [4.9, 10.1]);
  for (const x of EXHAUSTS) outlets(kit, x);
  ridge(kit, -7, 7, [-6.87, -1.15, 4.68]);
  kit.add(dark, box(2.2, 1, 1.2, -14.45, 29.5, 3.65));
  resistors(kit, top, 21.65, 34.95, slatting(12.8, SLOPE, 12, '#35393c', shade(p.roof, 0.95)), paint(shade(p.roof, 0.86)), [21.65, 34.7]);
  kit.add(top, slope(21.65, 15.75, 4.9), slope(34.95, 41.55, 4.95));
  handles(kit, [[-18.3, 4.8], [-14.2, 4.9], [-6.4, 1.75], [5.3, 1.75], [13.3, 4.9], [38.3, 5.05], [49.2, 4.8]], [[22.6, 1.95], [33.8, 1.95]]);
  if (p.batch === FIRST) {
    vent(kit, -51.3, -49.1, 23.75, 26.35, 6, '#2f3336', shade(p.roof, 1.1));
    // under a hat of its own the silencer of the first engines, and what stands over cab I
    kit.add(dark, rod(0.5, 0.9, 'y', 13.5, 29.5, 0, 12), rod(1.13, 0.35, 'y', 13.5, 29.98, 0, 20, 1.05), rod(1.05, 0.4, 'y', 13.5, 30.35, 0, 20, 0.45));
    kit.add(dark, rod(0.5, 2.6, 'x', 46.75, 29.95, 0, 10), box(1.6, 0.7, 0.5, 46.75, 29.4, 0), box(0.9, 0.7, 0.9, 50.7, 29.4, 0), loop(49.1, 29.4, 0, 0.5), box(0.2, 0.9, 0.2, 48.6, 29.5, 0));
  } else tub(kit, EXHAUSTS[1], 7.95);
  vent(kit, -18.6, -16.3, 23.75, 26.35, 7, p.batch === FIRST ? '#2f3336' : shade(p.roof, 0.42), shade(p.roof, 0.95), roof);
}

const TANK: Omit<Tank, 'coat' | 'dial'> = { long: 25.4, foot: 1.6, low: 2.62, high: 6.46, top: 6.6, doors: [[0.012, 0.137], [0.153, 0.278], [0.29, 0.423], [0.58, 0.713], [0.72, 0.853], [0.86, 0.988]], gauge: [0.454, 2.34], hole: [0.545, 2.34], lid: '#8b9298', words: true };

/** The tank, whose sides reach further to the end at the viewer's left; at the other end a tank for air, and above it all the cap of the filler. */
function underfloor(kit: Car, p: Look): void {
  for (const s of [1, -1]) {
    tank(kit, { ...TANK, coat: p.apron, dial: p.batch === LATER }, -s * 2.05, s);
    airTank(kit, paint(p.apron), s * 13.3, 4.82, 1.8, s);
    kit.add(paint('#b5b2a8'), rod(0.36, 0.35, 'z', -s * 0.95, 7.05, s * 9.75, 14)).add(M.steel, rod(0.22, 0.9, 'z', -s * 0.95, 7, s * 9.2, 8));
  }
}

/** What is in front of a truck, in true millimetres: the steps, a sand box behind them, and the frame over which the plough begins. `e` is the way to the cab. */
function threshold(kit: Car, p: Look, e: 1 | -1): void {
  const coat = paint(p.apron);
  kit.add(M.dark, box(3.1, 2, 16, e * 57.6, 6.35, 0));
  for (const s of [1, -1]) {
    steps(kit, coat, e * 54.25, s);
    sandbox(kit, coat, e * 54.65, 2.7, s, e * 53.1);
    kit.add(coat, slabUp([[53.6, 7.4], [53.6, 6.05], [58.8, 6.05], [58, 7.4]].map(([x, y]): Point => [e * x, y]), 0.12, s * 9.1));
  }
}

export function df11(livery: Livery): Car {
  const p = LOOKS[livery.id] ?? LOOKS.cream;
  const number = livery.number ?? 0;
  const body = new Car();
  SHELL.walls(body, (pen) => side(pen, p, number), (pen) => face(pen, p));
  const roof = paint(p.roof);
  const hood = SHELL.hood(HOOD, () => HOOD_ENDS);
  const turned = new THREE.Matrix4().makeRotationY(Math.PI);
  body.add(roof, hood, hood.clone().applyMatrix4(turned), shoulders(-HALF + HOOD_ENDS, HALF - HOOD_ENDS));
  body.include(front(p, number, true), new THREE.Matrix4()).include(front(p, number, false), turned);
  roofGear(body, p);
  underfloor(body, p);
  const kit = trued(body, TRUE);
  for (const s of [1, -1] as const) {
    hangers(kit, paint(p.apron), s * PIVOT, s, p.batch === FIRST);
    threshold(kit, p, s);
    const at = s > 0 ? '' : 'rear-';
    const lamp = (name: 'head' | 'tail', r: number, x: number, y: number, z: number): Car => kit.lamp(`${at}${name}`, r, s * x, y * TRUE.y, s * z * TRUE.z);
    lamp('head', 1.06, HALF - 4.13, LAMP, 0);
    for (const z of [1, -1]) {
      lamp('head', 0.54, HALF + 0.05, LAMPS.y, z * LAMPS.white);
      lamp('tail', 0.54, HALF + 0.05, LAMPS.y, z * LAMPS.red);
    }
  }
  return kit;
}

/** Where the engine breathes out. */
export const stacks11 = (): Spot[] => EXHAUSTS.map((x) => [x, 30, 0]);
