import * as THREE from 'three';
import { facePolygon } from '../../../../drawing/build';
import { type Paint, paint } from '../../../../drawing/ink';
import { onFace, onSide, papered, wallOf } from '../../../china/modern';
import { type Car, FacePen, type Outline, SidePen, loft } from '../../../kit';

/**
 * The SD70ACe diesel locomotive: one body in two paintings. It is measured with
 * cameras fitted to photographs of 8444, 8461 and 8604, which are yellow, and of
 * 9004 and 9211, which are orange. Everything is told in its own frame: x from
 * the middle towards the cab, y up from the rail head, z to its right.
 */

export type Spot = [x: number, y: number, z: number];

/** Half the widths of the cab, of the frame that people walk on, and of the hood over the engine. */
export const CAB = 9.7;
export const DECK = 9.63;
export const HOOD = 5.84;
/** The lower and the upper edge of the frame. */
export const SILL = 10.58;
export const FLOOR = 11.54;
/** Where the frame ends in front and at the rear, and where the platforms before the couplers do. */
export const END = 66.75;
export const PORCH = 69.1;
/** Where the steps at the rear begin. */
const STEPS = 62.4;
/** The rear wall of the cab, and the edge where its side runs into the slanting plates of the nose. */
export const BACK = 39.61;
export const FOLD = 61.37;
/** Where the hood narrows at the rear, where it ends, and half its width there. */
export const TAIL = { from: -62.04, to: -66.4, half: 2.67 };
/** The radiators, which overhang the walkways: along the engine, and one half of their section as (z, y). */
export const COOLER = { from: -20.6, to: -52.2 };
export const FLARE: Outline = [[HOOD, 21.5], [9, 25.4]];
export const LID: Outline = [[9, 25.4], [9, 27.4], [7.5, 28.25]];

/** What an engine is painted like. */
export interface Look {
  /** Below the line and above it, the cab above its window sills, and the roofs. */
  body: string;
  upper: string;
  cab: string;
  roof: string;
  /** The slopes beside the nose, the housing of the radiators, and the edge of the frame. */
  shoulder: string;
  cooler: string;
  sill: string;
  digits: string;
  rim?: string;
  /** Whatever is under the floor, the trucks, and the tanks. */
  under: string;
  truck: string;
  tank: string;
  /** The rails along the walkways and their posts, those of the platforms, and the housings of the lamps there. */
  rail: string;
  post: string;
  porch: string;
  box: string;
  /** The headlights are in the nose, one above the other, instead of side by side over the windows. */
  low?: true;
}

const YELLOW: Look = {
  body: '#dba73a', upper: '#8f9495', cab: '#8a8f90', roof: '#a3a7a6', shoulder: '#b4b8b2', cooler: '#5f6668', sill: '#dba73a', digits: '#c9443c', rim: '#4a4544',
  under: '#6b6a67', truck: '#8b8177', tank: '#9a9084', rail: '#8c9090', post: '#53585b', porch: '#6d7274', box: '#5a5d5d',
};
const ORANGE: Look = {
  body: '#e0622d', upper: '#343b41', cab: '#e0622d', roof: '#d9683b', shoulder: '#50575b', cooler: '#3d454a', sill: '#3a4045', digits: '#2d3236',
  under: '#4d4e4f', truck: '#84705f', tank: '#94806a', rail: '#33393e', post: '#33393e', porch: '#dfa632', box: '#d59d35', low: true,
};
export const LOOKS: Record<string, Look> = { yellow: YELLOW, orange: ORANGE };

export const GOLD = '#e2aa36';
export const RED = '#c64138';
export const NIGHT = '#2b3035';

/** The other way round, for what the two ends have in common. */
export const HALF_TURN = new THREE.Matrix4().makeRotationY(Math.PI);

export const WHITE = paint('#e9e6dc', 'bare');
export const EDGE = paint('#d5d3c9', 'bare');
export const DUSK = paint('#4a4d4e');

// ---------------------------------------------------------------------------
// The sheets that it is drawn on

const [REACH, LOW, HIGH] = [66.8, 10.5, 29.2];
const [HALF_FACE, HALF_TAIL] = [9.8, 6];

/** A side, with its places told from the middle of the engine. */
export class Flank extends SidePen {
  constructor(isLeft: boolean) {
    super(2 * REACH, LOW, HIGH, isLeft, 15);
  }

  protected override at(x: number): number {
    return super.at(x + REACH);
  }
}

export const facePen = (): FacePen => new FacePen(HALF_FACE, LOW, HIGH, 20);
export const tailPen = (): FacePen => new FacePen(HALF_TAIL, LOW, HIGH, 18);

const bySide = (surface: THREE.BufferGeometry, s: 1 | -1): THREE.BufferGeometry => papered(surface, onSide(2 * REACH, LOW, HIGH, s));
/** A flat piece of a side, `z` off the centre line, with what is drawn there. */
export const panel = (points: Outline, z: number, s: 1 | -1): THREE.BufferGeometry => bySide(wallOf(points, z, s), s);
const byFace = (surface: THREE.BufferGeometry): THREE.BufferGeometry => papered(surface, onFace(HALF_FACE, LOW, HIGH, 1));
const byTail = (surface: THREE.BufferGeometry): THREE.BufferGeometry => papered(surface, onFace(HALF_TAIL, LOW, HIGH, -1));

// ---------------------------------------------------------------------------
// Flat pieces

/** A flat piece with its corners anywhere, given counter-clockwise for whoever looks at it. */
export function facet(...corners: Spot[]): THREE.BufferGeometry {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(corners.flat(), 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(new Array(corners.length * 2).fill(0), 2));
  g.setIndex(corners.slice(2).flatMap((_, i) => [0, i + 1, i + 2]));
  g.computeVertexNormals();
  return g;
}

/** A wall across the engine, facing forwards or backwards: an outline of (z, y) points that runs up the +z side. */
export const across = (points: Outline, x: number, way: 1 | -1 = 1): THREE.BufferGeometry =>
  way > 0 ? facePolygon(points.map(([z, y]) => [-z, y] as const).reverse(), x) : facePolygon(points, -x).rotateY(Math.PI);

/** The front of the nose and that of the cab are two plates each that meet at a blunt edge in the middle: how far ahead they are, `a` off the centre line. */
const BLUNT = 0.47;
const slant = (tip: number) => (a: number): number => tip - Math.max(Math.abs(a) - BLUNT, 0) * 0.376;
export const nose = slant(64.84);
export const brow = slant(57.3);

/** Such a front, given one half of it as (a, y): from the middle outwards, up its side, and back. */
function bent(half: Outline, at: (a: number) => number): THREE.BufferGeometry[] {
  const [low, high] = [half[0][1], half[half.length - 1][1]];
  const middle: Spot[] = [[at(0), low, BLUNT], [at(0), low, -BLUNT], [at(0), high, -BLUNT], [at(0), high, BLUNT]];
  const outer = half.map(([a, y]): [number, number] => [Math.max(a, BLUNT), y]);
  const plate = (s: 1 | -1): THREE.BufferGeometry => {
    const g = across(s > 0 ? outer : outer.map(([a, y]): [number, number] => [-a, y]).reverse(), 0);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) p.setX(i, at(p.getZ(i)));
    g.computeVertexNormals();
    return g;
  };
  return [facet(...middle), plate(1), plate(-1)];
}

/** The flat top of the nose, half its width, and the heights of the corners of the slopes beside it. */
export const TOP = { y: 23.69, half: 5.5, foot: 21.78, side: 21.82, tip: 20.94, from: 59.93 };
/** The roof of the cab: its height, half the width of its flat part, and the eaves. */
export const ROOF = { y: 29.1, half: 6.5, eaves: 27.45 };

/** The walls of the engine with everything that is drawn on them, and the plain roofs over them. */
export function walls(kit: Car, p: Look, sides: readonly HTMLCanvasElement[], face: HTMLCanvasElement, tail: HTMLCanvasElement): void {
  const [cab, shoulder, upper] = [paint(p.cab), paint(p.shoulder), paint(p.upper)];
  const { half, y, foot, side, tip, from } = TOP;
  const roof = paint(p.roof);
  for (const front of bent([[0, SILL], [CAB, SILL], [CAB, tip], [half, foot], [half, y], [0, y]], nose)) kit.paste(face, byFace(front));
  for (const front of bent([[0, 21], [CAB, 21], [CAB, ROOF.eaves], [ROOF.half, ROOF.y], [0, ROOF.y]], brow)) kit.paste(face, byFace(front));
  const lid = (at: (a: number) => number, back: number, wide: number, high: number): THREE.BufferGeometry =>
    facet([back, high, wide], [at(wide), high, wide], [at(0), high, BLUNT], [at(0), high, -BLUNT], [at(wide), high, -wide], [back, high, -wide]);
  kit.add(paint(p.body), lid(nose, 54, half, y)).add(roof, lid(brow, BACK, ROOF.half, ROOF.y));

  sides.forEach((drawing, i) => {
    const s = i ? -1 : 1;
    const wall = (points: Outline, z: number): Car => kit.paste(drawing, panel(points, z, s));
    wall([[BACK, FLOOR - 0.1], [FOLD, FLOOR - 0.1], [FOLD, tip], [from, side], [brow(CAB), side], [brow(CAB), ROOF.eaves], [BACK, ROOF.eaves]], CAB);
    wall([[-STEPS, SILL], [FOLD, SILL], [FOLD, FLOOR], [-STEPS, FLOOR]], DECK);
    wall([[TAIL.from, FLOOR], [BACK, FLOOR], [BACK, 28.8], [14.6, 28.8], [14.6, 28.3], [4.45, 28.3], [4.45, 25.4], [COOLER.from, 25.4], [COOLER.from, 21.5], [COOLER.to, 21.5], [COOLER.to, 28.17], [TAIL.from, 28.17]], HOOD);
    const row = (x: number): Spot[] => FLARE.map(([z, h]): Spot => [x, h, z * s]);
    const rows = [COOLER.to, COOLER.from].map(row);
    kit.paste(drawing, bySide(loft(s > 0 ? rows : rows.map((spots) => spots.reverse())), s));

    // the slopes beside the nose, and the step up to its top
    const at = (x: number, h: number, a: number): Spot => [x, h, a * s];
    const seen = (...corners: Spot[]): THREE.BufferGeometry => facet(...(s > 0 ? corners : corners.reverse()));
    kit.add(shoulder, seen(at(from, side, CAB), at(FOLD, tip, CAB), at(nose(half), foot, half), at(from, y, half)));
    kit.add(shoulder, seen(at(brow(CAB), side, CAB), at(from, side, CAB), at(from, y, half), at(brow(half), y, half)));
    kit.add(paint(p.body), seen(at(from, y, half), at(nose(half), foot, half), at(nose(half), y, half)));
    // the roof of the cab slopes down to the eaves
    kit.add(roof, seen(at(BACK, ROOF.eaves, CAB), at(brow(CAB), ROOF.eaves, CAB), at(brow(ROOF.half), ROOF.y, ROOF.half), at(BACK, ROOF.y, ROOF.half)));
  });

  hoodRoofs(kit, p, upper);
  tailWalls(kit, tail, upper);
  kit.add(cab, across([[CAB, FLOOR], [CAB, ROOF.eaves], [ROOF.half, ROOF.y], [-ROOF.half, ROOF.y], [-CAB, ROOF.eaves], [-CAB, FLOOR]], BACK, -1));
}

/** One half of the sections of the hood as (z, y), from its wall to the middle: over the cabinets, over the brakes and over the engine. */
const HIGHER: Outline = [[HOOD, 28.8], [5.4, 29.09]];
const PLAIN: Outline = [[HOOD, 28.3]];
const ENGINE: Outline = [[HOOD, 25.4], [4.7, 26.43], [2.6, 27.39]];

const both = (half: Outline): [number, number][] => [...half.map(([z, y]): [number, number] => [z, y]), ...[...half].reverse().map(([z, y]): [number, number] => [-z, y])];
const over = (half: Outline, x0: number, x1: number): THREE.BufferGeometry => loft([x0, x1].map((x) => both(half).map(([z, y]): Spot => [x, y, z])), 0.2);

function hoodRoofs(kit: Car, p: Look, upper: Paint): void {
  const dark = paint(p.cooler);
  kit.add(upper, over(HIGHER, 14.6, BACK), over(PLAIN, 4.45, 14.6), over(ENGINE, COOLER.from, 4.45));
  // where one section is higher than the next one
  const step = (higher: Outline, lower: Outline, x: number): THREE.BufferGeometry => across([...both(higher), ...both(lower).reverse()], x, -1);
  kit.add(upper, step(HIGHER, PLAIN, 14.6), step(PLAIN, ENGINE, 4.45));
  const section = both([...FLARE, ...LID.slice(1)]);
  kit.add(dark, over(LID, COOLER.to, COOLER.from), across(section, COOLER.from), across(section, COOLER.to, -1));
}

/** The rear end of the hood: a door in the middle, and a slanting wall on either side of it. */
function tailWalls(kit: Car, drawing: HTMLCanvasElement, upper: Paint): void {
  const { from, to, half } = TAIL;
  const [low, high] = [FLOOR, 28.17];
  for (const s of [1, -1] as const) {
    const wall: Spot[] = [[to, low, s * half], [from, low, s * HOOD], [from, high, s * HOOD], [to, high, s * half]];
    kit.paste(drawing, byTail(facet(...(s > 0 ? wall : wall.reverse()))));
  }
  kit.paste(drawing, byTail(facet([to, low, -half], [to, low, half], [to, high, half], [to, high, -half])));
  kit.add(upper, facet([COOLER.to, high, HOOD], [COOLER.to, high, -HOOD], [from, high, -HOOD], [to, high, -half], [to, high, half], [from, high, HOOD]));
}
