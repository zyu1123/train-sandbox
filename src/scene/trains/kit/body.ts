import * as THREE from 'three';
import { Assembly, box, skin } from '../../drawing/build';
import type { Paint } from '../../drawing/ink';
import { SKIN, grid, madeUp } from '../../drawing/makeup';
import { Car } from './car';
import { M } from './materials';
import { FacePen, SidePen, bothSides, numbered } from './pen';
import { type Outline, cutOut } from './solids';

/** A cross-section: straight sides, perhaps drawn in towards the bottom, under an arched roof. */
export interface Shape {
  /** Half the width over the sides. */
  half: number;
  bottom: number;
  gutter: number;
  /** How far the crown rises above the gutter, and how flat it is: 2 is an ellipse, more is flatter. */
  rise: number;
  flat?: number;
  /** How far the lower edge is drawn in, and the height where that begins. */
  tuck?: number;
  waist?: number;
}

export const crown = (s: Shape): number => s.gutter + s.rise;

/** Height of the roof `z` millimetres off the centre line. */
export function roofAt(s: Shape, z: number): number {
  const n = s.flat ?? 2.4;
  return s.gutter + s.rise * (1 - Math.min(Math.abs(z) / s.half, 1) ** n) ** (1 / n);
}

/** The roof as (z, y), from the +z gutter over the crown to the other. */
function arch(s: Shape): [number, number][] {
  return Array.from({ length: 25 }, (_, i) => {
    const z = s.half * Math.cos((Math.PI * i) / 24);
    return [z, roofAt(s, z)];
  });
}

/** One side as (half width, y), from the lower edge up to the gutter. */
function wall(s: Shape): [number, number][] {
  const waist = s.waist ?? s.bottom;
  const line: [number, number][] = [];
  if (s.tuck && waist > s.bottom) {
    for (let i = 0; i < 6; i++) {
      line.push([s.half - s.tuck * (1 - i / 6) ** 2, s.bottom + ((waist - s.bottom) * i) / 6]);
    }
  }
  line.push([s.half, waist], [s.half, s.gutter]);
  return line;
}

/** How a driving end departs from a flat wall. Setbacks are in millimetres. */
export interface Front {
  /** Above this height the front leans back, by `lean` at the crown. */
  knee?: number;
  lean?: number;
  /** How far the corners are set back, and how late the curve begins: 2 is an even curve, more keeps the middle flat. */
  bow?: number;
  flat?: number;
  /** Above this height the front rounds over into the roof, which it reaches `over` further back. */
  brow?: number;
  over?: number;
  /** For a front that these do not describe: how far back its middle lies at a row of heights, from the bottom to the crown. */
  profile?: readonly (readonly [y: number, back: number])[];
  /** The corners are so round that no edge shows where the front runs into the sides and the roof. */
  soft?: boolean;
}

/** The line through a row of points running upwards, read at height y. */
function readAt(points: readonly (readonly [y: number, back: number])[], y: number): number {
  const i = points.findIndex(([at]) => at > y);
  if (i < 0) return points[points.length - 1][1];
  if (!i) return points[0][1];
  const [[y0, d0], [y1, d1]] = [points[i - 1], points[i]];
  return d0 + ((d1 - d0) * (y - y0)) / (y1 - y0);
}

/** How far back from its foremost point a front lies at height y, z off the centre line. */
function setback(s: Shape, front: Front | undefined, y: number, z: number): number {
  if (!front) return 0;
  const { knee = 0, lean = 0, bow = 0, flat = 2, brow = crown(s), over = 0, profile } = front;
  const bowed = bow * Math.min(Math.abs(z) / s.half, 1) ** flat;
  if (profile) return readAt(profile, y) + bowed;
  const up = Math.max(y - knee, 0) / (crown(s) - knee);
  const round = over && y > brow ? 1 - Math.sqrt(1 - Math.min((y - brow) / (crown(s) - brow), 1) ** 2) : 0;
  return lean * up + bowed + over * round;
}

/** The wall with corners added where a front begins to lean, to round over or to bend, unless there are some there already. */
function wallTo(s: Shape, fronts: (Front | undefined)[]): [number, number][] {
  const line = wall(s);
  const from = s.waist ?? s.bottom;
  for (const front of fronts) {
    const brow = front?.over ? front.brow : undefined;
    const more = brow === undefined ? [] : [0, 0.35, 0.7].map((t) => brow + (s.gutter - brow) * t);
    const steps = front?.profile?.map(([y]) => y) ?? [];
    for (const y of [front?.lean ? front.knee : undefined, ...more, ...steps]) {
      if (y === undefined || y <= from || y >= s.gutter || line.some(([, at]) => at === y)) continue;
      line.push([s.half, y]);
    }
  }
  return line.sort((a, b) => a[1] - b[1]);
}

/**
 * A side as a strip to be papered: u from rear to front as its viewer reads
 * it, v from the lower edge up. It stops where the front and rear begin.
 */
function wallGeometry(
  s: Shape,
  length: number,
  side: 1 | -1,
  front: Front | undefined,
  rear: Front | undefined,
): THREE.BufferGeometry {
  const line = wallTo(s, [front, rear]);
  const position: number[] = [];
  const uv: number[] = [];
  const index: number[] = [];
  line.forEach(([z, y], i) => {
    const out = (end: Front | undefined): number => setback(s, end, y, end?.soft ? z : s.half);
    for (const x of [out(rear) - length / 2, length / 2 - out(front)]) {
      const along = x / length + 0.5;
      position.push(x, y, side * z);
      uv.push(side > 0 ? along : 1 - along, (y - s.bottom) / (s.gutter - s.bottom));
    }
    if (!i) return;
    const [a, b, c, d] = [i * 2 - 2, i * 2 - 1, i * 2 + 1, i * 2];
    if (side > 0) index.push(a, b, c, a, c, d);
    else index.push(a, c, b, a, d, c);
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(index);
  g.computeVertexNormals();
  return madeUp(g, { nets: [grid(0, line.length - 1, 1)] });
}

/** So many steps from side to side make a curve. */
const ACROSS = 20;

/** An end of a car, facing +x: strips from side to side, set back as the shape of the front asks. */
function endGeometry(s: Shape, length: number, front: Front | undefined): THREE.BufferGeometry {
  const across = front && (front.bow || front.soft) ? ACROSS : 1;
  const line = wallTo(s, [front]);
  const wide = Math.max(...line.map(([z]) => z));
  const top = crown(s);
  const n = s.flat ?? 2.4;
  const rows: [number, number][] = [...line];
  const steps = front?.soft ? 20 : 8;
  for (let i = 1; i <= steps; i++) {
    const up = Math.sin((Math.PI / 2) * (i / steps));
    rows.push([s.half * (1 - up ** n) ** (1 / n), s.gutter + s.rise * up]);
  }
  const position: number[] = [];
  const uv: number[] = [];
  const index: number[] = [];
  rows.forEach(([half, y], r) => {
    for (let c = 0; c <= across; c++) {
      const a = half * ((2 * c) / across - 1);
      position.push(length / 2 - setback(s, front, y, a), y, -a);
      uv.push((a + wide) / (2 * wide), (y - s.bottom) / (top - s.bottom));
      if (!r || !c) continue;
      const at = r * (across + 1) + c;
      const [p, q, t, u] = [at - across - 2, at - across - 1, at, at - 1];
      index.push(p, q, t, p, t, u);
    }
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(index);
  g.computeVertexNormals();
  if (front?.soft) {
    const facing = g.attributes.normal;
    rows.forEach(([half, y], r) => {
      const over = Math.max(y - s.gutter, 0) / s.rise;
      const [up, out] = [over ** (n - 1) / s.rise, (half / s.half) ** (n - 1) / s.half];
      const length = Math.hypot(up, out);
      for (const [c, side] of [[0, 1], [across, -1]]) facing.setXYZ(r * (across + 1) + c, 0, up / length, (side * out) / length);
    });
  }
  return madeUp(g, { nets: [grid(0, rows.length - 1, across)], play: SKIN });
}

/** A side with openings in it, which has to be upright and flat. What is drawn on it goes on as on any other. */
const openWall = (s: Shape, length: number, side: 1 | -1, openings: Outline[]): THREE.BufferGeometry => wallPiece(s, length, side, [0, s.half], [length, s.half], openings);

/** A piece of such a side, from one distance from the rear to another, and how far out it is at either end of it. */
export function wallPiece(s: Shape, length: number, side: 1 | -1, [x0, z0]: readonly [number, number], [x1, z1]: readonly [number, number], openings: Outline[] = []): THREE.BufferGeometry {
  const points = (line: Outline): THREE.Vector2[] => line.map(([x, y]) => new THREE.Vector2(x - length / 2, y));
  const shape = new THREE.Shape(points([[x0, s.bottom], [x1, s.bottom], [x1, s.gutter], [x0, s.gutter]]));
  shape.holes.push(...openings.map((line) => new THREE.Path(points(line))));
  const g = new THREE.ShapeGeometry(shape);
  const { position, normal, uv } = g.attributes;
  const [long, back] = [x1 - x0, z0 - z1];
  const whole = Math.hypot(long, back);
  for (let i = 0; i < position.count; i++) {
    const u = position.getX(i) / length + 0.5;
    uv.setXY(i, side > 0 ? u : 1 - u, (position.getY(i) - s.bottom) / (s.gutter - s.bottom));
    position.setZ(i, side * (z0 - (back * (u * length - x0)) / long));
    normal.setXYZ(i, back / whole, 0, (side * long) / whole);
  }
  if (side < 0) g.setIndex([...g.index!.array].reverse());
  return g;
}

export interface CarPlan {
  length: number;
  shape: Shape;
  /** Openings in both sides that one can look through, as distances from the rear. */
  openings?: Outline[];
  /** One in both ends, which are flat then: how far to the side, and how high. */
  through?: Outline;
  side(pen: SidePen): void;
  /** The driving end. Without it both ends are plain. */
  face?(pen: FacePen): void;
  /** How that end leans and curves. Without it, it is flat. */
  front?: Front;
  /** It is an engine, and the light in its cab is seen through the windows of that end. */
  cab?: boolean;
  /** There is a cab at the rear as well. */
  bothEnds?: boolean;
  end(pen: FacePen): void;
  roof?: Paint;
  /**
   * Everything that is bolted on. `nose` tells how far from the middle of the
   * car the surface of the driving end is, at a height y and z off centre.
   */
  fit?(kit: Car, nose: (y: number, z?: number) => number): void;
  /** Whether other cars can be walked through to at the front and at the rear. */
  gangways?: { front?: boolean; rear?: boolean };
  px?: number;
}

/** A car whose section is the same from end to end: most trains that are not trying to be fast. */
export function buildCar(plan: CarPlan): Car {
  const { length, shape, px = 16 } = plan;
  const front = plan.face && plan.front;
  const rear = plan.bothEnds ? front : undefined;
  const kit = new Car();
  const out = (y: number): number => readAt(wall(shape).map(([z, at]) => [at, z] as const), y);
  bothSides(length, shape.bottom, shape.gutter, px, (pen) => {
    plan.side(pen);
    numbered(kit, pen, -length / 2, (y) => (pen.far ? -out(y) : out(y)));
  }).forEach((drawing, i) => {
    kit.paste(drawing, plan.openings ? openWall(shape, length, i ? -1 : 1, plan.openings) : wallGeometry(shape, length, i ? -1 : 1, front, rear));
  });

  const wide = Math.max(...wall(shape).map(([z]) => z));
  const drawn = (draw: (pen: FacePen) => void, cab?: boolean): HTMLCanvasElement => {
    const pen = new FacePen(wide, shape.bottom, crown(shape), 24, cab);
    draw(pen);
    return pen.canvas;
  };
  const face = plan.face && drawn(plan.face, plan.cab);
  const plain = face && plan.bothEnds ? face : drawn(plan.end);
  const opened = (end: THREE.BufferGeometry): THREE.BufferGeometry => (plan.through ? cutOut(end, plan.through, (_, y, z) => [z, y], () => true) : end);
  kit.paste(face ?? plain, opened(endGeometry(shape, length, front)));
  kit.paste(plain, opened(endGeometry(shape, length, rear).rotateY(Math.PI)));

  const nose = (y: number, z = 0): number => length / 2 - setback(shape, front, y, z);
  kit.add(
    plan.roof ?? M.roof,
    skin(arch(shape), (z, y) => setback(shape, rear, y, z) - length / 2, (z, y) => nose(y, z)),
  );
  // a floor for the gear to hang from, flush with the lower edge of the sides
  const [back, tip] = [rear, front].map((end) => length / 2 - setback(shape, end, shape.bottom, shape.half) - 0.4);
  kit.add(M.dark, box(back + tip, 0.3, 2 * (wall(shape)[0][0] - 0.2), (tip - back) / 2, shape.bottom + 0.2, 0));
  const { front: ahead = !plan.face, rear: behind = !plan.bothEnds } = plan.gangways ?? {};
  if (ahead) kit.add(M.bellows, box(1.6, 12.6, 7.2, length / 2 + 0.8, shape.bottom + 8.3, 0));
  if (behind) kit.add(M.bellows, box(1.6, 12.6, 7.2, -length / 2 - 0.8, shape.bottom + 8.3, 0));
  plan.fit?.(kit, nose);
  return kit;
}

/**
 * The colour of the front carried back over the roof, as far as `back` from the
 * foremost point of the car, over the whole width or `half` to either side.
 */
export function hoodOver(
  kit: Assembly,
  shape: Shape,
  color: Paint,
  length: number,
  back: number,
  nose: (y: number, z?: number) => number,
  half = shape.half + 0.05,
  lift = 0.05,
): void {
  const line = Array.from({ length: 25 }, (_, i): [number, number] => {
    const z = half * Math.cos((Math.PI * i) / 24);
    return [z, roofAt(shape, z) + lift];
  });
  const from = length / 2 - back;
  kit.add(color, skin(line, () => from, (z, y) => Math.max(nose(y - lift, z), from)));
}
