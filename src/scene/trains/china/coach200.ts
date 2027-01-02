import type * as THREE from 'three';
import type { Livery } from '../../../data/trains';
import { bar, box, keep, once, rod, sheet } from '../../drawing/build';
import { paint } from '../../drawing/ink';
import { st } from '../bullet';
import { type Car, M, type SidePen, type Station, buildStreamliner, loft, prism, slabUp } from '../kit';
import { bellows } from './crh';

/**
 * What all vehicles of a CR200J have in common at 1:160, and its coaches, which are of the 25T kind and not of a multiple unit.
 * Distances `d` are from the end of a vehicle inwards, heights from the rails up.
 */

export const COACH = 163;
export const [BAND, YELLOW, ROOF, SKIRT, DARK] = ['#34383e', '#e3bf45', '#8d9092', '#767c81', '#262a2e'];

/** Upright sides, and half an ellipse over them. */
export const SECTION = st(0, 28, 6.3, 9.71, 22.95, 2, 0);
/** The gangway between two vehicles, which is much narrower than they are. */
const NECK = st(0, 22.2, 6.6, 5.4, 21, 8, 0);
/** From the end of a coach to its end wall. The covers at the sides of the gap reach beyond the wall. */
export const WALL = 2;

/** The end wall of a body stands at its last station. Behind it the neck of the gangway goes on as far as `length`. */
export const shut = (stations: Station[], length: number): Station[] => [
  ...stations,
  { ...NECK, d: stations[stations.length - 1].d + 0.04 },
  { ...NECK, d: length },
];

// ---------------------------------------------------------------------------
// The sides

/** A window let flush into the band. */
export function pane(pen: SidePen, x: number, half: number, y0 = 13.62, y1 = 18.24): void {
  pen.round(x - half, x + half, y0, y1, 0.7, '#6a7478');
  pen.round(x - half + 0.15, x + half - 0.15, y0 + 0.15, y1 - 0.15, 0.58, '#505d64');
  const [x0, x1, sky] = [x - half + 0.3, x + half - 0.3, y1 - 0.45];
  pen.fill(x0, x1, (y0 + y1) / 2, sky, '#5c6a71');
  pen.shineThrough([[x - half + 0.15, y0 + 0.15], [x + half - 0.15, y0 + 0.15], [x + half - 0.15, y1 - 0.15], [x - half + 0.15, y1 - 0.15]]);
}

/** One that opens at the top, with a bar across. */
export function split(pen: SidePen, x: number, half: number): void {
  pane(pen, x, half, 13.62, 15.78);
  pane(pen, x, half, 16.28, 18.1);
}

/** The door at an end by its middle, with the rail over it that the rain drips from. `out` leads to that end. */
export function door(pen: SidePen, x: number, out: 1 | -1, body: string): void {
  pen.fill(x - 3.04, x + 3.04, 19.2, 21.16, DARK);
  pen.fill(x - 2.7, x + 2.7, 19.25, 20.82, body);
  for (const s of [-1, 1]) pen.fill(x + s * 2.88 - 0.14, x + s * 2.88 + 0.14, 6.3, 21.16, DARK);
  pen.round(x - 1.56, x + 1.56, 13.34, 19.76, 1.56, DARK);
  pen.round(x - 1.3, x + 1.3, 13.6, 19.5, 1.3, '#56636a');
  pen.lit();
  for (const y of [11.55, 7.2]) pen.fill(x - out * 0.85 - 0.08, x - out * 0.85 + 0.08, y, y + 1, '#1f4a33');
  pen.disc(x - out * 1.4, 10.45, 0.2, '#1f4a33');
  const [near, far] = [x + out * 3, x - out * 3.6];
  pen.fill(Math.min(near, far), Math.max(near, far), 21.66, 21.98, '#2a7b48');
  pen.fill(Math.min(near, far), Math.max(near, far), 21.8, 21.98, '#6cbd89');
}

/** The sign beside a door that tells where the train goes. */
export function sign(pen: SidePen, x: number, car: number): void {
  pen.round(x - 1.2, x + 1.2, 17.5, 19, 0.15, '#22262a');
  pen.text(String(car), x + (pen.far ? 0.72 : -0.72), 18.25, 1, '#e08a3c', 0.6, 'hei');
  for (const [y, half] of [[18.52, 0.5], [17.96, 0.62]]) pen.fill(x + (pen.far ? -0.35 : 0.35) - half, x + (pen.far ? -0.35 : 0.35) + half, y - 0.12, y + 0.12, '#c9793a');
  pen.quiet(x - 1.2, x + 1.2, 17.5, 19);
}

/** Number and class of a car at the end that `out` leads to, in the order in which one reads them. */
export function lettering(pen: SidePen, out: 1 | -1, number: string, title: string, english: string): void {
  const at = (d: number): number => (out > 0 ? pen.width - d : d);
  const first = out > 0 !== pen.far;
  pen.text(number, at(first ? 22.2 : 19.1), 9.68, 1, YELLOW, 4.2, 'hei');
  pen.text(title, at(first ? 18.4 : 22.9), 9.9, 0.68, YELLOW, 2.8, 'hei');
  pen.text(english, at(first ? 18.4 : 22.9), 9.32, 0.34, YELLOW, 2.8, 'hei');
}

/** The black band between `x0` and `x1`, and the yellow line under it. */
export function bands(pen: SidePen, x0: number, x1: number): void {
  pen.fill(x0, x1, 12.6, 19.25, BAND);
  pen.fill(x0, x1, 10.97, 11.97, YELLOW);
}

/** The ends of the paint: dark on the neck of the gangway, a shaded green on the wall that it comes out of. */
export function ends(pen: SidePen, body: string, wall: number, both = true): void {
  for (const x of both ? [0, pen.width - wall - 0.02] : [0]) {
    pen.fill(x, x + wall + 0.02, pen.low, pen.high, '#2c3033');
    pen.fill(x ? x - 0.03 : wall - 0.09, x ? x + 0.12 : wall + 0.05, pen.low, pen.high, body === '#eeece4' ? '#8d938f' : '#1f6a3f');
    pen.fill(x ? x - 0.23 : wall + 0.05, x ? x - 0.03 : wall + 0.25, pen.low, 24.6, '#1f4a33');
  }
}

/** Where the windows are from the middle of a coach forwards: wide ones, narrower ones, and those of them that open. */
interface Side {
  wide: number[];
  narrow: number[];
  split: number[];
  doors: (1 | -1)[];
  louvre?: number;
}
const SECOND: Side = { wide: [46.32, 34.81, 23.4, 11.85, 0.22, -11.48, -23.25, -35.03, -46.88, -58.8], narrow: [], split: [56.7], doors: [1, -1] };
/** The one with the bar has a room for machines at its rear end, and no door there. */
const BAR: Side = { wide: [26.9, 15.1, 4.4, -7.7, -18.7, -29.6, -58.5, -69.3], narrow: [48.8, -40.2], split: [37.2, -49.5], doors: [1], louvre: -40.2 };

const NAMES: Record<string, { side: Side; number: string; title: string; english: string; car: number }> = {
  coach: { side: SECOND, number: 'ZE 600301', title: '二等座车', english: 'Second Class Coach', car: 1 },
  bar: { side: BAR, number: 'ZEC 600304', title: '二等座车餐车', english: 'Second Class/Dining Coach', car: 4 },
};

function coachSide(pen: SidePen, livery: Livery, kind: string): void {
  const { side, number, title, english, car } = NAMES[kind];
  const at = (x: number): number => COACH / 2 + x;
  pen.fill(0, COACH, pen.low, pen.high, livery.body);
  bands(pen, WALL, COACH - WALL);
  for (const x of side.wide) pane(pen, at(x), 3.25);
  for (const x of side.narrow) pane(pen, at(x), 1.62);
  for (const x of side.split) split(pen, at(x), 1.62);
  for (const out of side.doors) {
    door(pen, at(out * 75.2), out, livery.body);
    sign(pen, at(out * 65.8), car);
    lettering(pen, out, number, title, english);
  }
  if (side.louvre) pen.louvre(at(side.louvre - 2.2), at(side.louvre + 2.2), 23.2, 24.5, 5, '#24603d', '#4fa871');
  pen.fill(0, COACH, 24.8, pen.high, ROOF);
  pen.fill(0, COACH, pen.low, pen.low + 0.14, '#33403a');
  ends(pen, livery.body, WALL);
}

// ---------------------------------------------------------------------------
// The roof

type Spot = readonly [d: number, y: number, a: number];

/** Half the arch of the cover from a ridge to the middle: distance from there, height. */
const ARCH = [[8, 27.2], [6.9, 27.78], [5.3, 28.38], [3.5, 28.84], [1.8, 29.1], [0, 29.2]] as const;
/** Where the plates beside it begin and end, at their foot and at the ridge. */
const [FOOT, RIDGE] = [{ y: 24.7, a: 9.12, outer: 2.5, inner: 22.9 }, { y: 27.2, a: 8, outer: 1.4, inner: 19.9 }];

/** One of the plates spread out, its outer end on the right: green at the foot, with notches for the steps and slats between them. */
const plate = (body: string): HTMLCanvasElement =>
  once(`cr200j-plate-${body}`, () => {
    const [w, h] = [FOOT.inner - FOOT.outer, 2.74];
    const { canvas, ctx } = sheet(w, h, 14);
    const at = (d: number, y: number): [number, number] => {
      const t = (y - FOOT.y) / (RIDGE.y - FOOT.y);
      const [inner, outer] = [FOOT.inner + (RIDGE.inner - FOOT.inner) * t, FOOT.outer + (RIDGE.outer - FOOT.outer) * t];
      return [(w * (inner - d)) / (inner - outer), h * t];
    };
    const area = (points: [number, number][], colour: string): void => {
      ctx.fillStyle = colour;
      ctx.beginPath();
      for (const [d, y] of points) ctx.lineTo(...at(d, y));
      ctx.fill();
    };
    area([[30, 24], [-5, 24], [-5, 28], [30, 28]], '#777d82');
    area([[30, 24], [-5, 24], [-5, 25.85], [30, 25.85]], body);
    for (const [d, y] of [[21.6, 25.15], [19.3, 25.15], [14.3, 25.15], [8.5, 25.15], [2.7, 25.15], [18.7, 26.2], [13.8, 26.2], [8, 26.2], [2.3, 26.2]]) {
      area([[d, y], [d, y + 0.72], [d + 0.3, y + 0.66], [d + 0.85, y]], '#2b3134');
    }
    for (const [d0, d1] of [[11.7, 13.1], [9.9, 11.3], [6.1, 7.4], [4.2, 5.6]]) {
      for (let y = 25.5; y < 26.8; y += 0.24) area([[d0, y], [d1, y], [d1, y + 0.11], [d0, y + 0.11]], '#3d4448');
    }
    // the outer end stands out against what is behind it
    area([[RIDGE.outer + 0.3, 24], [-5, 24], [-5, 28], [RIDGE.outer + 0.3, 28]], '#4a5054');
    return keep(canvas);
  });

/** The arch between the plates spread out, its outer end on the right: smooth at first, then three fields of slots on either slope. */
const arch = (): HTMLCanvasElement =>
  once('cr200j-arch', () => {
    const [w, h] = [RIDGE.inner - RIDGE.outer, 17];
    const { canvas, ctx } = sheet(w, h, 14);
    const area = (x0: number, x1: number, y0: number, y1: number, colour: string): void => {
      ctx.fillStyle = colour;
      ctx.fillRect(x0, y0, x1 - x0, y1 - y0);
    };
    area(0, w, 0, h, '#b9bcbb');
    for (const y of [0.55, h - 0.67]) area(0, w, y, y + 0.12, '#6f7475');
    area(6.6, 6.75, 0, h, '#7c8182');
    for (const [x0, x1] of [[7.5, 10.5], [11.2, 14.2], [14.9, 17.9]]) {
      for (const y0 of [1.5, h - 5.1]) {
        area(x0, x1, y0, y0 + 3.6, '#a7a8a5');
        for (let y = y0 + 0.2; y < y0 + 3.4; y += 0.5) area(x0 + 0.15, x1 - 0.15, y, y + 0.24, '#5f5751');
      }
    }
    area(w - 0.22, w, 0, h, '#5b6062');
    return keep(canvas);
  });

/** The housing of the air conditioning at an end of a car: a plate on either side, and an arch over them that is open towards the gap. */
export function cooler(kit: Car, end: number, body: string): void {
  const out = Math.sign(end);
  // rows are given from the outer end inwards, each from the right-hand side over to the left
  const lay = (rows: Spot[][]): THREE.BufferGeometry => {
    const placed = rows.map((row) => row.map(([d, y, a]): [number, number, number] => [end - out * d, y, a]));
    return loft(out > 0 ? placed.reverse() : placed, 0.5);
  };
  /** A drawing's right-hand end belongs at the outer end, and its foot at the foot of the plate. */
  const turn = (shape: THREE.BufferGeometry, upside: boolean): THREE.BufferGeometry => {
    const { uv } = shape.attributes;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, out > 0 ? uv.getX(i) : 1 - uv.getX(i), upside ? 1 - uv.getY(i) : uv.getY(i));
    return shape;
  };
  for (const s of [1, -1]) {
    const row = (which: 'outer' | 'inner'): Spot[] => {
      const spots = [FOOT, RIDGE].map((edge): Spot => [edge[which], edge.y, s * edge.a]);
      return s > 0 ? spots : spots.reverse();
    };
    kit.paste(plate(body), turn(lay([row('outer'), row('inner')]), s < 0));
  }
  const across = (point: (a: number, y: number) => Spot): Spot[] => [...ARCH.map(([a, y]) => point(a, y)), ...ARCH.slice(0, -1).reverse().map(([a, y]) => point(-a, y))];
  kit.paste(arch(), turn(lay([across((a, y) => [RIDGE.outer, y, a]), across((a, y) => [RIDGE.inner, y, a])]), false));
  // at its inner end it slopes down into the roof, between the slanting ends of the plates
  const roof = (a: number): number => SECTION.belt + (SECTION.top - SECTION.belt) * Math.sqrt(1 - (a / SECTION.half) ** 2);
  const ridge = across((a, y) => [RIDGE.inner, y, a]);
  const fine = [...ridge.slice(1).flatMap(([d, y, a], i) => [0, 0.25, 0.5, 0.75].map((t): Spot => [d, ridge[i][1] + (y - ridge[i][1]) * t, ridge[i][2] + (a - ridge[i][2]) * t])), ridge[ridge.length - 1]];
  const slope = [0, 1.1].map((t) =>
    fine.map(([d, y, a]): Spot => {
      const wide = a * (1 + (FOOT.a / RIDGE.a - 1) * (a / RIDGE.a) ** 2);
      return [d + (FOOT.inner - d) * t, y + (roof(wide) - y) * t, a + (wide - a) * t];
    }),
  );
  kit.add(paint('#aeb1b1'), lay(slope));
  const inside: [number, number][] = [[8.9, 24.6], [7.8, 27], ...ARCH.slice(1).map(([a, y]): [number, number] => [a * 0.98, y - 0.2])];
  const walls = [end - out * 3.1, end - out * (RIDGE.inner - 0.4)];
  kit.add(M.black, prism([...inside, ...inside.slice(0, -1).reverse().map(([a, y]): [number, number] => [-a, y])], Math.min(...walls), Math.max(...walls)));

  // a ventilator under a wide cap at the inner end
  const cap = end - out * 26.2;
  const lid = [[-2.4, 29.15], [2.4, 29.15], [1.75, 29.8], [-1.75, 29.8]].map(([x, y]) => [cap + x, y] as const);
  kit.add(paint('#3a3f43'), box(2.6, 1.5, 2, cap, 28.45, 0), slabUp(lid, 1.5, 0));
}

// ---------------------------------------------------------------------------
// Under the floor, and at the ends

/** How far a skirt has drawn in after so much of its height. */
const HEM = [[0, 0], [0.5, 0], [0.74, 0.16], [0.9, 0.48], [1, 0.9]] as const;

/** Skirts on both sides from `x0` to `x1` at their upper edge. They draw in at the foot, and each end leans by its own `lean` on the way down. */
export function apron(kit: Car, colour: string, [x0, x1]: readonly [number, number], lean: readonly [number, number], half: number, top: number, foot: number): void {
  for (const s of [1, -1]) {
    const rows = HEM.map(([t, inwards]) => {
      const ends = [x0 + lean[0] * t, x1 - lean[1] * t].map((x): [number, number, number] => [x, top + (foot - top) * t, s * (half - inwards)]);
      return s > 0 ? ends : ends.reverse();
    });
    kit.add(paint(colour), loft(rows, 0.9));
  }
  const [from, to] = [x0 + Math.max(lean[0], 0), x1 - Math.max(lean[1], 0)];
  kit.add(M.black, box(to - from, top - foot - 0.1, (half - 0.95) * 2, (from + to) / 2, (top + foot) / 2 + 0.05, 0));
}

/** A joint down a skirt. */
export const joint = (kit: Car, x: number, half: number, top: number, foot: number): void => {
  for (const s of [-1, 1]) {
    const rows = HEM.map(([t, inwards]) => [-s, s].map((side): [number, number, number] => [x + side * 0.09, top + (foot - top) * t, s * (half - inwards + 0.02)]));
    kit.add(paint('#3d4246', 'bare'), loft(rows, 0.9));
  }
};

/** The covers at the sides of the gap: from where to where before the end of a coach, how high, and how far from its middle. */
export const WING = { from: 0.5, to: WALL, high: 23.3, half: SECTION.half };

/** What an end of a vehicle has towards the next one. */
export function gap(kit: Car, end: number, body: string, wing: { from: number; to: number; high: number; half: number }): void {
  const out = Math.sign(end);
  bellows(kit, NECK, end, 6.6, '#3f4447', '#2b2f32');
  const [x, long] = [end - (out * (wing.from + wing.to)) / 2, wing.to - wing.from];
  for (const s of [-1, 1]) {
    kit.add(paint(body), box(long, wing.high - 7, 0.42, x, (wing.high + 7) / 2, s * (wing.half - 0.21)));
    // boxes and hoses for the current and the air on the wall beside the gangway
    kit.add(paint('#2f8050'), box(0.7, 2.6, 1.1, end - out * (wing.to - 0.3), 14.2, s * 7.4), box(0.6, 0.9, 1.4, end - out * (wing.to - 0.3), 9.4, s * 7.2));
    kit.add(M.grille, bar([end - out * (wing.to - 0.4), 9.2, s * 7.3], [end + out * 0.9, 6.2, s * 6.4], 0.26));
  }
}

/** The dark middle of a bogie behind the wheels, with the dampers on its outer side. */
export function under(kit: Car, pivot: number, long: number, floor = 6.05): void {
  kit.add(M.black, box(long, floor - 3.15, 0.8, pivot, (floor + 3.15) / 2, 0));
}

/** What hangs under a coach: skirts between the bogies and at the ends that have a door. */
export function skirts(kit: Car, length: number, ending: { front?: boolean; rear?: boolean }, front = 0): void {
  const L = length / 2;
  apron(kit, SKIRT, [-L + 41.5, L - (front || 41.5)], [4, 4], 9.68, 6.3, 2.7);
  if (ending.rear) {
    apron(kit, SKIRT, [-L + WALL, -L + 12.4], [0, 1.2], 9.68, 6.3, 2.7);
    for (const d of [3.44, 9.2]) joint(kit, -L + d, 9.68, 6.3, 2.7);
  }
  if (ending.front) {
    apron(kit, SKIRT, [L - 12.4, L - WALL], [1.2, 0], 9.68, 6.3, 2.7);
    for (const d of [3.44, 9.2]) joint(kit, L - d, 9.68, 6.3, 2.7);
    for (const s of [-1, 1]) kit.add(paint('#8f9ca6'), box(5.2, 2.6, 1.5, L - 15.4, 4.75, s * 8.7));
  }
}

export function coach(kind: string, livery: Livery): Car {
  const L = COACH / 2;
  const { doors } = NAMES[kind].side;
  return buildStreamliner({
    length: COACH,
    px: 14,
    stations: shut([{ ...NECK, d: 0 }, { ...NECK, d: WALL - 0.04 }, { ...SECTION, d: WALL }, { ...SECTION, d: COACH - WALL }], COACH),
    side: (pen) => coachSide(pen, livery, kind),
    endWall: DARK,
    fit: (kit) => {
      for (const end of [-L, L]) {
        gap(kit, end, livery.body, WING);
        cooler(kit, end, livery.body);
        under(kit, end - Math.sign(end) * 25.25, 19);
      }
      skirts(kit, COACH, { front: doors.includes(1), rear: doors.includes(-1) });
      for (const x of [-26, -13, 0, 13, 26]) joint(kit, x, 9.68, 6.3, 2.7);
      for (const x of [-32, 32]) kit.add(M.light, rod(0.4, 0.5, 'y', x, 28.1, 0, 10));
    },
  });
}
