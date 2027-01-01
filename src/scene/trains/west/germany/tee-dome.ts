import type * as THREE from 'three';
import type { Lit } from '../../../../data/trains/kinds';
import { box, rod, shade } from '../../../drawing/build';
import { papered } from '../../china/modern';
import { Car, GASKET, SidePen, loft } from '../../kit';
import { type Row, checked } from './br103';
import { HOLLOW, INK, LINE, LONG, RED, SILVER, crown, cut, opening, roof, shell, side, valves, window } from './tee';

/**
 * The coach with a dome of glass, of which there were five from 1962 on. Three compartments are at one end and a
 * bar at the other, with a room for luggage below the dome. Measured from six photographs, among them one that
 * was taken close by when it was new. d runs from the end with the compartments, which leads.
 */

/** How much this roof has of the height of the usual one. */
const LOW = 0.9;
/** The dome in section, from its foot over the two creases up to the cover along its middle, as (a, y). */
const SECTION = [[8.87, 17.95], [7.95, 22.49], [5.76, 25.64], [1.7, 27.57]] as const;
/** The same as lengths along the glass from the foot upwards. */
const UP = SECTION.map((_, i) => SECTION.slice(1, i + 1).reduce((sum, [a, y], k) => sum + Math.hypot(a - SECTION[k][0], y - SECTION[k][1]), 0));
/** Where the first pane begins and how long each of the eight is; and where the ends lie, which lean, at the heights of the section. */
const FIRST = 54.9;
const EACH = 6.54;
const MIDDLE = FIRST + 4 * EACH;
const EDGE = [54.85, 54.9, 54.35, 52.9];
/** An end has a pane in the shape of a triangle and one with four corners on either side of the cover, as (d, a, y). */
const TIP: [number, number, number][] = [[54.9, 7.95, 22.49], [54.35, 5.76, 25.64], [53.26, 2.7, 27.05]];
const FEET: [number, number, number][] = [[52.77, 4, crown(4, LOW) + 0.04], [51.84, 1.9, crown(1.9, LOW) + 0.04]];

const METAL = '#b9bdba';
/** The glass overhead keeps the warmth of the sun out, and looks a little pink for that. */
const ROSE = 'rgba(222, 190, 172, 0.4)';

// ---------------------------------------------------------------------------
// The drawings

const COACH = checked('61 80 81-80 004');

/** What is the same on both sides: the compartments, the small windows in the red, and the door of the luggage room with its slits. */
function body(pen: SidePen, at: (d: number) => number): void {
  const span = (d0: number, d1: number): [number, number] => [Math.min(at(d0), at(d1)), Math.max(at(d0), at(d1))];
  window(pen, at(11.5), { half: 2.27, y: [13, 18.2], bar: true, blind: true });
  for (const c of [22.7, 37.35]) window(pen, at(c), { half: 4.16, bar: true });
  window(pen, at(49.1), { half: 2.5, bar: true });
  for (const c of [59.85, 65.05, 70.22, 91.22, 101.72]) pen.pane(at(c) - 1.7, at(c) + 1.7, 8.05, 11.4, 0.6, shade(LINE, 0.94), 0.24);
  pen.round(at(96.45) - 1.94, at(96.45) + 1.94, 7.81, 11.64, 0.8, shade(LINE, 0.94));
  pen.louvre(at(96.45) - 1.5, at(96.45) + 1.5, 8.2, 11.25, 9, shade(RED, 0.75), '#c9a59d');
  pen.quiet(...span(94.6, 98.3), 7.9, 11.5);
  for (const d of [76.04, 78.17, 83.2, 85.43]) pen.fill(...span(d - 0.05, d + 0.05), 3.6, 12.12, shade(RED, 0.55));
  pen.fill(...span(75.6, 85.9), 12.7, 12.88, shade(LINE, 0.8));
  for (const d of [77.2, 79.45, 82.05, 84.25]) pen.round(at(d) - 0.42, at(d) + 0.42, 8.1, 11.3, 0.2, HOLLOW);
  for (const d of [39, 44.2, 46.4, 53.2, 108.3]) opening(pen, at(d) - 0.25, at(d) + 0.25, 5.2, 5.9);
}

const near = (): HTMLCanvasElement =>
  side(LONG, [true, true], COACH, (pen) => {
    body(pen, (d) => LONG - d);
    for (const c of [114.2, 125.3, 136.5, 147.8]) window(pen, LONG - c, { half: 3.6, y: [12.85, 18.4], ring: 0.3 });
    valves(pen, LONG - 35.9, LONG - 33.4);
    valves(pen, LONG - 119.3, LONG - 115.3);
    opening(pen, LONG - 124.3, LONG - 120.7, 3.65, 5.5);
  }, LONG - 35.2);

const far = (): HTMLCanvasElement =>
  side(LONG, [true, true], COACH, (pen) => {
    body(pen, (d) => d);
    for (const c of [114.2, 125.25]) window(pen, c, { half: 3.6, y: [12.85, 18.4], ring: 0.3 });
    pen.louvre(152.9, 153.8, 16.9, 17.9, 4, INK, METAL);
    valves(pen, 34.5, 37.7);
    opening(pen, 115.05, 115.55, 5.2, 5.9);
  }, 37.2);

type Corner = readonly [number, number];

/** A pane, drawn a little smaller than the opening between its frames. */
function pane(pen: SidePen, corners: readonly Corner[], rim: number, tint?: string): void {
  const middle = [0, 1].map((k) => corners.reduce((sum, p) => sum + p[k], 0) / corners.length);
  const points = corners.map(([x, y]): [number, number] => [x + Math.sign(middle[0] - x) * rim, y + Math.sign(middle[1] - y) * rim]);
  pen.glazed(points, GASKET, 0.1);
  if (tint) pen.poly(points, tint);
}

/** Half the length of the drawing of a side, which is the same from either end. */
const REACH = 28.4;

/** One side of the dome, flattened out. */
function glass(): HTMLCanvasElement {
  const pen = new SidePen(2 * REACH, 0, UP[3], false, 11);
  pen.fill(0, 2 * REACH, 0, UP[3], METAL);
  pen.fill(0, 2 * REACH, 0, 0.46, INK);
  for (let tier = 0; tier < 3; tier++) {
    const [low, high] = [UP[tier] + (tier ? 0.06 : 0.66), UP[tier + 1] - (tier === 2 ? 0.2 : 0.06)];
    for (let i = 0; i < 8; i++) {
      const edge = (k: number, up: number): number => {
        const end = k === 0 ? 1 : k === 8 ? -1 : 0;
        return end ? REACH - end * (MIDDLE - EDGE[tier + up]) : REACH + (k - 4) * EACH;
      };
      pane(pen, [[edge(i, 0), low], [edge(i + 1, 0), low], [edge(i + 1, 1), high], [edge(i, 1), high]], 0.12, tier ? ROSE : undefined);
    }
  }
  return pen.canvas;
}

/** The two panes at an end, as they look from in front, outwards from the middle. */
const TIPS = [8.2, 22.2, 27.4] as const;
function tips(): HTMLCanvasElement {
  const [wide, low, high] = TIPS;
  const pen = new SidePen(wide, low, high, false, 14);
  const flat = ([, a, y]: readonly [number, number, number]): Corner => [a, y];
  pen.fill(0, wide, low, high, METAL);
  pane(pen, [TIP[1], TIP[2], FEET[1], FEET[0]].map(flat), 0.2, ROSE);
  const third: Corner[] = [[7.3, 22.9], [5.8, 25.05], [4.45, 24.25]];
  pen.glazed(third, GASKET, 0.1);
  pen.poly(third, ROSE);
  return pen.canvas;
}

// ---------------------------------------------------------------------------
// The dome

/** The cover along the middle of the dome goes on as a duct over the rest of the roof: at a place half its width, and the heights of its foot, its shoulder and its top. */
const DUCT: [d: number, half: number, foot: number, shoulder: number, top: number][] = [
  [0.4, 2.1, 22.6, 23.2, 23.5], [2, 2.2, 23.2, 25.1, 25.45], [4.4, 2.2, 24.2, 25.9, 26.25], [51.2, 2.1, 24.2, 25.9, 26.25], [53.3, 2.78, 24.2, 27.02, 27.6], [54.7, 1.8, 27.2, 27.6, 27.9],
  [107.4, 1.8, 27.2, 27.6, 27.9], [108.8, 2.78, 24.2, 27.02, 27.6], [110.9, 2.1, 24.2, 25.9, 26.25], [158.7, 2.2, 24.2, 25.9, 26.25], [161.1, 2.2, 23.2, 25.1, 25.45], [162.7, 2.1, 22.6, 23.2, 23.5],
];

function dome(kit: Car, at: (d: number) => number): void {
  const [sheet, front] = [glass(), tips()];
  const height = (y: number): number => {
    const i = Math.max(SECTION.findIndex(([, top]) => y <= top + 1e-6), 1);
    const [[, y0], [, y1]] = [SECTION[i - 1], SECTION[i]];
    return (UP[i - 1] + ((UP[i] - UP[i - 1]) * (y - y0)) / (y1 - y0)) / UP[3];
  };
  for (const s of [1, -1]) {
    const rows = [...SECTION.keys()].reverse().map((i): Row => {
      const [a, y] = SECTION[i];
      const row: Row = [[at(2 * MIDDLE - EDGE[i]), y, s * a], [at(EDGE[i]), y, s * a]];
      return s > 0 ? row : row.reverse();
    });
    kit.paste(sheet, papered(loft(rows, 0.05), (x, y) => [0.5 + (x - at(MIDDLE)) / (2 * REACH), height(y)]));
    for (const end of [1, -1]) {
      const [wide, low, high] = TIPS;
      const place = ([d, a, y]: readonly [number, number, number]): Row[number] => [at(end > 0 ? d : 2 * MIDDLE - d), y, s * a];
      const between = TIP[0].map((v, k) => (v + TIP[1][k]) / 2) as [number, number, number];
      for (const quad of [[[TIP[1], TIP[2]], [FEET[0], FEET[1]]], [[between, TIP[1]], [TIP[0], FEET[0]]]]) {
        const row = quad.map((points): Row => (s * end > 0 ? points : [...points].reverse()).map(place));
        kit.paste(front, papered(loft(row, 0.05), (_x, y, z) => [Math.abs(z) / wide, (y - low) / (high - low)]));
      }
      // the frame of the glass goes down to the roof, which falls away to the side
      const [out, inner] = [TIP[0], FEET[0]].map(place);
      const foot = s * end > 0 ? [out, inner] : [inner, out];
      kit.add(SILVER, loft([foot, foot.map(([x, y, z]): Row[number] => [x, y - 1, z])]));
    }
  }
  kit.add(SILVER, duct(at), cut(LONG, 1, EDGE[0], LOW), cut(LONG, -1, LONG - 2 * MIDDLE + EDGE[0], LOW));
}

const duct = (at: (d: number) => number): THREE.BufferGeometry =>
  loft([...DUCT].reverse().map(([d, half, foot, shoulder, top]): Row => {
    const right = [[half, foot], [half, shoulder], [half - 0.6, top]];
    return [...right, ...right.map(([a, y]) => [-a, y]).reverse()].map(([a, y]): Row[number] => [at(d), y, a]);
  }), 0.3);

export function domeCar(lit: Lit): Car {
  const kit = new Car();
  const at = (d: number): number => LONG / 2 - d;
  const rear = LONG - 2 * MIDDLE + EDGE[0];
  shell(kit, { length: LONG, sides: [near(), far()], doors: [true, true], skirt: 28.9, notch: [rear - LONG / 2, at(EDGE[0]), 18.1], lit });
  kit.add(SILVER, roof(LONG, 1, EDGE[0], LOW), roof(LONG, -1, rear, LOW));
  dome(kit, at);
  // a chimney over the heating of the bar, and two flat ventilators
  kit.add(SILVER, rod(0.47, 1.6, 'y', at(13.9), 26.95, 0, 10));
  for (const d of [24.6, 137.6]) kit.add(SILVER, box(4.4, 0.75, 2, at(d), 26.55, 0));
  return kit;
}
