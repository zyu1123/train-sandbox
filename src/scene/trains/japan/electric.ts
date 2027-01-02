import type { Livery } from '../../../data/trains';
import { type Assembly, bar, box, rod, shade } from '../../drawing/build';
import { type Paint, paint } from '../../drawing/ink';
import {
  type Car,
  type FacePen,
  GASKET,
  M,
  SASH,
  type Shape,
  type SidePen,
  buildCar,
  crown,
  diamond,
  dome,
  singleArm,
  slab,
  tapered,
} from '../kit';
import { TWILIGHT as TWILIGHT_BOARD, hang } from './signs';

// ---------------------------------------------------------------------------
// EF65-500 electric locomotive, after EF65 501 on the Takasaki Line.

const S65: Shape = { half: 9.33, bottom: 7, gutter: 21.7, rise: 2.4, flat: 2.6 };
const CREAM = '#ead8a8';

function side65(pen: SidePen, livery: Livery): void {
  const L = pen.width;
  const blue = livery.body === '#2b559c' ? '#27477f' : livery.body;
  pen.fill(0, L, 7, 21.7, blue);
  pen.modelling(0.12);
  pen.fill(0, L, 21, 21.7, CREAM); // under the gutter
  pen.fill(0, L, 11.3, 12, CREAM);
  for (const flip of [false, true]) {
    const X = (d: number): number => (flip ? d : L - d);
    const span = (a: number, b: number): [number, number] => [Math.min(X(a), X(b)), Math.max(X(a), X(b))];
    const [a0, a1] = span(0, 6.6);
    pen.fill(a0, a1, 11.3, 21.2, CREAM);
    const [w0, w1] = span(1.6, 5.2);
    pen.pane(w0, w1, 15.6, 20.8, 0.7);
    pen.fill((w0 + w1) / 2 - 0.15, (w0 + w1) / 2 + 0.15, 15.6, 20.8, CREAM);
    const [d0, d1] = span(7.8, 11.4);
    pen.seam(d0, d1, 7.6, 20.8, shade(blue, 0.45), 0.2);
    pen.pane(d0 + 0.8, d1 - 0.8, 15.4, 19.8, 0.3);
    for (const e of [d0 - 0.5, d1 + 0.5]) pen.fill(e - 0.1, e + 0.1, 8.6, 17.4, '#8fa0b8');
    for (let i = 0; i < 3; i++) {
      const [g0, g1] = span(15.4 + i * 10.6, 24.6 + i * 10.6);
      pen.pane(g0, g1, 19, 20.5, 0.6, SASH, 0.2);
      pen.fill((g0 + g1) / 2 - 0.14, (g0 + g1) / 2 + 0.14, 19, 20.5, SASH);
      pen.louvre(g0, g1, 14.2, 18.3, 9, shade(blue, 0.5), shade(blue, 1.25));
    }
  }
  pen.text(`EF65 ${livery.number}`, L / 2, 14.9, 1.05, '#d9dde0');
}

function face65(pen: FacePen, livery: Livery): void {
  const blue = '#27477f';
  pen.fill(-9.4, 9.4, 7, pen.high, blue);
  pen.fill(-9.4, 9.4, 11.3, 21.9, CREAM);
  pen.pane(-8.8, -0.7, 17.6, 21.3, 0.5, GASKET, 0.25);
  pen.pane(0.7, 8.8, 17.6, 21.3, 0.5, GASKET, 0.25);
  for (const s of [-1, 1]) pen.fill(s * 6.9 - 0.12, s * 6.9 + 0.12, 17.6, 21.3, '#3a4044');
  // the stainless strips either side of the number
  for (const s of [-1, 1]) pen.poly([[s * 9.3, 14.3], [s * 9.3, 15.3], [s * 4.4, 15.3], [s * 4.9, 14.3]], '#aab0b4');
  pen.text(`EF65 ${livery.number}`, 0, 14.75, 1.5, '#7d8388');
  for (const a of [-6.2, 4]) pen.louvre(a, a + 2.2, 12.4, 13.8, 4, shade(CREAM, 0.5), CREAM);
  for (const a of [-7.5, 7.5]) pen.disc(a, 11.4, 0.95, '#27303a');
  pen.fill(-8.4, 8.4, 16.5, 16.75, shade(CREAM, 0.78));
}

export function ef65(livery: Livery): Car {
  const L = 102.7;
  const top = crown(S65);
  return buildCar({
    length: L,
    shape: S65,
    bothEnds: true,
    cab: true,
    roof: paint('#5d7394'),
    side: (pen) => side65(pen, livery),
    face: (pen) => face65(pen, livery),
    front: { knee: 16.6, lean: 1, bow: 0.6, flat: 4 },
    end: () => undefined,
    fit: (kit, nose) => {
      kit.add(M.dark, box(36, 1.7, 9.4, 0, top + 0.6, 0), box(33, 0.5, 7.8, 0, top + 1.6, 0));
      for (const z of [-7.4, 7.4]) kit.add(M.light, box(80, 0.3, 1.4, 0, top - 0.5, z));
      for (const x of [-30, 30]) diamond(kit, x, top + 0.1, 9.6, 8.6);
      fitCabs(kit, nose, { lampY: 23.1, lampZ: 5.9, tailY: 11.4, tailZ: 7.5, skirt: '#808a92', roof: top, half: S65.half });
      underLoco(kit, L, S65.bottom);
    },
  });
}

interface CabFittings {
  lampY: number;
  lampZ: number;
  tailY: number;
  tailZ: number;
  skirt: string;
  roof: number;
  /** Half the width of the body. */
  half: number;
  /** Where the body ends and the skirt begins, and the skirt's lower edge. */
  hem?: number;
  low?: number;
  /** Half the width of a snow plough, if there is one instead of a plain bar. */
  plough?: number;
}

/** What both ends of an electric locomotive carry: lamps, skirt, coupler, plough and whistle. */
function fitCabs(kit: Car, nose: (y: number, z?: number) => number, f: CabFittings): void {
  const { half, hem = 7, low = 2.6 } = f;
  for (const s of [-1, 1]) {
    const x = s * nose(0);
    const [brow, waist] = [s * nose(f.lampY, f.lampZ), s * nose(f.tailY, f.tailZ)];
    for (const z of [-1, 1]) {
      kit.add(M.light, rod(1.3, 2.2, 'x', brow - s * 0.3, f.lampY, z * f.lampZ, 22));
      kit.lamp(s > 0 ? 'head' : 'rear-head', 1.02, brow + s * 0.85, f.lampY, z * f.lampZ);
      kit.lamp(s > 0 ? 'tail' : 'rear-tail', 0.66, waist + s * 0.3, f.tailY, z * f.tailZ);
      kit.add(M.light, rod(0.8, 0.5, 'x', waist + s * 0.1, f.tailY, z * f.tailZ, 18));
    }
    // the skirt follows the front above it, narrows towards the rail and is cut away behind, where the wheels are
    const skirt = (tip: number, wide: number, back: number): [number, number][] => [
      ...[1, 0.94, 0.8, 0, -0.8, -0.94, -1].map((v): [number, number] => [s * (nose(hem, v * half) - tip), v * wide]),
      [x - s * back, -wide],
      [x - s * back, wide],
    ];
    kit.add(paint(f.skirt), tapered(skirt(0.5, half * 0.86, 3.6), skirt(0.2, half * 0.955, 6), low, hem));
    if (f.plough) {
      const blade = (tip: number, wide: number): [number, number][] => [[x + s * tip, 0], [x + s * (tip - 1.6), wide], [x - s * 1.6, wide], [x - s * 1.6, -wide], [x + s * (tip - 1.6), -wide]];
      kit.add(M.dark, tapered(blade(1.6, f.plough * 0.82), blade(0.9, f.plough), 0.8, low));
    } else {
      kit.add(M.dark, slab([[x + s * 0.8, s * 7.4], [x + s * 0.8, -s * 7.4], [x - s * 1.4, -s * 7.4], [x - s * 1.4, s * 7.4]], 1.1, low));
    }
    kit.add(M.dark, box(2.6, 2.2, 2.4, x + s * 0.9, 5.6, 0));
    kit.add(M.bright, bar([x + s * 0.4, hem + 0.4, -7], [x + s * 0.4, hem + 0.4, 7], 0.3));
    kit.add(M.light, rod(0.8, 2.6, 'y', x - s * 8, f.roof + 1.1, 2.6, 14), rod(0.35, 1.8, 'y', x - s * 3.4, f.roof + 0.5, -2, 8));
  }
}

/** A pantograph whose lower arms cross each other, so that it takes up less of the roof. It stands `stand` high on its insulators. */
function crossedArms(kit: Assembly, x: number, top: number, reach: number, stand: number, glaze: Paint): void {
  const base = top + stand;
  const knee = base + (reach - stand) * 0.5;
  const head = top + reach;
  for (const dx of [-3.6, 3.6]) {
    for (const z of [-3.3, 3.3]) kit.add(glaze, rod(0.62, stand, 'y', x + dx, top + stand / 2, z, 10));
    kit.add(M.steel, box(0.4, 0.4, 7.2, x + dx, base, 0));
  }
  for (const z of [-2.9, 2.9]) kit.add(M.steel, box(9, 0.4, 0.4, x, base, z));
  for (const side of [-1, 1]) {
    for (const z of [-2.5, 2.5]) {
      kit.add(M.steel, bar([x - side * 2.6, base + 0.2, z], [x + side * 5.4, knee, z], 0.3));
      kit.add(M.steel, bar([x + side * 5.4, knee, z], [x + side * 0.7, head, z * 0.75], 0.26));
    }
    kit.add(M.steel, box(0.28, 0.28, 5, x + side * 5.4, knee, 0));
    kit.add(M.steel, box(0.35, 0.3, 9.4, x + side * 0.9, head + 0.2, 0));
    for (const z of [-1, 1]) kit.add(M.steel, bar([x + side * 0.9, head + 0.2, z * 4.7], [x + side * 0.9, head - 0.9, z * 5.9], 0.28));
  }
}

function underLoco(kit: Assembly, length: number, floor: number): void {
  kit.add(M.dark, box(length - 14, floor - 5.6, 7, 0, (floor + 6.2) / 2, 0));
  for (const z of [-7, 7]) for (const x of [-length * 0.17, length * 0.17]) kit.add(M.dark, box(5, 4, 2.6, x, 4.6, z), ...[-1.6, 1.6].map((d) => box(0.6, floor - 6.2, 2.2, x + d, (floor + 6.6) / 2, z)));
}

/** What the three trucks of an electric locomotive are like. */
export const LOCO_BOGIE = { base: 16.7, wheel: 3.73, frame: 'cast' } as const;

// ---------------------------------------------------------------------------
// EF210, "Momotaro", after EF210-117 and EF210-154.

const S210: Shape = { half: 9.9, bottom: 7, gutter: 21.6, rise: 1.4, flat: 3.4 };
const GREY = '#80848b';

function side210(pen: SidePen, livery: Livery): void {
  const L = pen.width;
  const blue = livery.body;
  pen.fill(0, L, 7, 21.6, GREY);
  pen.fill(0, L, 18.4, 21.6, blue);
  pen.modelling(0.1);
  pen.fill(0, L, 7, 8.4, '#9a9ea3');
  for (const flip of [false, true]) {
    const X = (d: number): number => (flip ? d : L - d);
    const span = (a: number, b: number): [number, number] => [Math.min(X(a), X(b)), Math.max(X(a), X(b))];
    pen.poly([[X(0), 8.5], [X(11.4), 8.5], [X(13.6), 21.6], [X(0), 21.6]], blue);
    pen.poly([[X(0), 11.7], [X(1.9), 11.7], [X(1.6), 14.4], [X(0), 14.4]], '#f1f1ec');
    const [w0, w1] = span(0.6, 3.9);
    pen.pane(w0, w1, 16.4, 21, 0.3, '#24282b', 0.25);
    const [d0, d1] = span(5.6, 9.6);
    pen.seam(d0, d1, 8.8, 21, shade(blue, 0.5), 0.2);
    pen.pane(d0 + 0.9, d1 - 0.9, 15.6, 20, 0.2);
    for (const e of [d0 - 0.4, d1 + 0.4]) pen.fill(e - 0.11, e + 0.11, 9, 19.4, '#9fb4dd');
  }
  // the grilles stand towards one end, the lettering towards the other
  const grille = (d: number, w: number, y0: number, y1: number): void => {
    pen.louvre(L - d - w, L - d, y0, y1, Math.round((y1 - y0) / 0.62), '#1d2023', '#6a6550');
  };
  grille(16.4, 8, 13.8, 20.6);
  grille(26.4, 6.6, 16.6, 20.6);
  grille(26.4, 6.6, 12, 15.6);
  grille(35, 6.6, 13.8, 20.6);
  grille(84, 8.4, 10.6, 16);
  for (const d of [48.4, 62, 76]) pen.pane(L - d - 2.6, L - d, 17.6, 20, 0.5, '#5a5e64', 0.2);
  // its name, a letter in pink and two in white, reads the same way on either side
  const [first, rest] = pen.far ? [52.8, 57.9] : [57.4, 52.4];
  pen.text('桃', L - first, 14.2, 3.2, '#e58aa6');
  pen.text('太郎', L - rest, 13.7, 2.6, '#eef0ec');
  pen.poly([[L - 78, 10.4], [L - 73, 9.2], [L - 45, 9.5]], '#d9dbd8');
  pen.quiet(L - 79, L - 44, 8.9, 10.7);
  pen.text(`EF210-${livery.number}`, L - 90, 17.3, 1, '#2a2d31');
}

function face210(pen: FacePen, livery: Livery): void {
  const blue = livery.body;
  pen.fill(-10, 10, 7, pen.high, '#a7abb0');
  pen.fill(-10, 10, 8.5, 11.8, blue);
  pen.fill(-10, 10, 11.8, 14.4, '#f3f3ee');
  pen.fill(-10, 10, 14.4, pen.high, '#23272b');
  pen.pane(-9.2, -0.35, 16.6, 21.4, 0.4, '#15181a', 0.2);
  pen.pane(0.35, 9.2, 16.6, 21.4, 0.4, '#15181a', 0.2);
  pen.fill(-7.4, 7.4, 15.9, 16.1, '#0f1112');
  pen.text(`EF210-${livery.number}`, 5.6, 15.2, 1.15, '#eef0ec');
  for (const a of [-8.4, 4.2]) {
    pen.round(a, a + 4.2, 12.1, 14.1, 0.3, '#9ea3a6');
    pen.round(a + 0.25, a + 3.95, 12.35, 13.85, 0.2, '#2a2e32');
  }
}

export function ef210(livery: Livery): Car {
  const L = 113.5;
  const top = crown(S210);
  const blue = paint(livery.body);
  return buildCar({
    length: L,
    shape: S210,
    bothEnds: true,
    cab: true,
    roof: paint('#928d82'),
    side: (pen) => side210(pen, livery),
    face: (pen) => face210(pen, livery),
    front: { knee: 14.4, lean: 2.2, bow: 1.5, flat: 2.6 },
    end: () => undefined,
    fit: (kit, nose) => {
      for (const s of [-1, 1]) {
        const x = (s * L) / 2;
        // the blue roof of the cab, rounded like the peak of a cap
        kit.add(blue, dome(s * (nose(21.6) + 0.35), x - s * 16, 9.95, 21.5, 3.3, 1.5));
        for (const z of [-5.5, 5.5]) {
          kit.lamp(s > 0 ? 'head' : 'rear-head', [1.5, 1.1], s * (nose(13.1, z) + 0.1), 13.1, z);
          kit.lamp(s > 0 ? 'tail' : 'rear-tail', [1.3, 1.1], s * (nose(13.1, z * 1.3) + 0.1), 13.1, z * 1.3);
        }
        const skirt = (tip: number, half: number, back: number): [number, number][] =>
          [-1, -0.8, -0.5, 0, 0.5, 0.8, 1].map((v): [number, number] => [x + s * (tip - 1.6 * Math.abs(v) ** 2.6), -v * half]).concat([[x - s * back, -half], [x - s * back, half]]);
        kit.add(paint('#b9bcbf'), tapered(skirt(-0.4, 8.3, 3), skirt(0, 9.6, 6), 2.6, 7));
        kit.add(M.dark, slab(skirt(0.5, 7.6, 1.6), 1.2, 2.6));
        kit.add(M.dark, box(2.6, 2.2, 2.4, x + s * 1, 5, 0));
        kit.add(M.bright, bar([x + s * 0.4, 8, -4.4], [x + s * 0.4, 8, 4.4], 0.3));
        singleArm(kit, s * 29, top + 0.4, s as 1 | -1, 9);
      }
      // the long low housing between the pantographs
      kit.add(paint('#908a7d'), box(40, 2.6, 13, 0, top + 1, 0));
      for (let i = 0; i < 4; i++) for (const z of [-6.6, 6.6]) kit.add(M.grille, box(6, 1.4, 0.15, -14 + i * 9.4, top + 1.2, z));
      underLoco(kit, L, S210.bottom);
    },
  });
}

// ---------------------------------------------------------------------------
// EF81, measured from EF81 103 and EF81 44 in the colours of the Twilight Express.

const S81: Shape = { half: 9.67, bottom: 9, gutter: 21.7, rise: 2.1, flat: 2.6 };

/** The green glazed insulators of engines that also run under alternating current. */
const GREEN = paint('#3f7f6a', 'bare');

interface Paint81 {
  body: string;
  /** The line along the sides, and the frame round the windscreen where that has a colour of its own. */
  line?: string;
  frame?: string;
  /** The strips either side of the number. */
  strip: string;
  roof: string;
  skirt: string;
}

const TWILIGHT: Paint81 = { body: '#2f5140', line: '#e8c52c', frame: '#e8c52c', strip: '#dcdfd8', roof: '#4d6155', skirt: '#8e9390' };

function side81(pen: SidePen, livery: Livery, p: Paint81): void {
  const L = pen.width;
  const dark = shade(p.body, 0.45);
  pen.fill(0, L, pen.low, pen.high, p.body);
  pen.modelling(0.1);
  pen.fill(0, L, 21.1, 21.7, shade(p.body, 0.75));
  if (p.line) pen.stripe(0, L, 11, 11.55, p.line);
  for (const flip of [false, true]) {
    const at = (x: number): number => L / 2 + (flip ? -x : x);
    const span = (a: number, b: number): [number, number] => (flip ? [at(b), at(a)] : [at(a), at(b)]);
    pen.pane(...span(51.6, 54.7), 16.2, 20.6, 0.4, dark, 0.2);
    pen.seam(...span(51.3, 55), 10, 12.7, dark, 0.16);
    const [d0, d1] = span(46.9, 50.7);
    pen.fill(d0, d1, 10.1, 20.9, p.body);
    pen.seam(d0, d1, 10.1, 20.9, dark, 0.2);
    pen.pane(d0 + 0.8, d1 - 0.8, 16, 20.2, 0.5, dark, 0.12);
    for (const e of [d0 - 0.6, d1 + 0.6]) pen.fill(e - 0.1, e + 0.1, 9.6, 17.6, '#b9c3b9');
  }
  // seven tall louvres, each with a skylight above it
  for (let i = -3; i <= 3; i++) {
    const x = L / 2 + i * 12.5;
    pen.pane(x - 5.2, x + 5.2, 18.2, 19.6, 0.55, dark, 0.2);
    for (let k = -1; k <= 1; k++) pen.louvre(x + k * 3.5 - 1.68, x + k * 3.5 + 1.68, 13.9, 17.8, 9, dark, shade(p.body, 1.25));
  }
  pen.text(`EF81 ${livery.number}`, L / 2, 12.75, 1.05, '#e4e6e0');
  pen.text('JR', L / 2 - 25.6, 12.75, 1.5, '#eceee8');
}

function face81(pen: FacePen, livery: Livery, p: Paint81): void {
  const dark = shade(p.body, 0.45);
  pen.fill(-9.7, 9.7, pen.low, pen.high, p.body);
  if (p.line) pen.stripe(-9.7, 9.7, 11, 11.55, p.line);
  if (p.frame) pen.fill(-9.7, 9.7, 17, 22.2, p.frame);
  // each windscreen goes round the corner, with a post where the glass begins to bend
  for (const s of [-1, 1]) {
    pen.pane(...((s < 0 ? [-9.6, -0.85] : [0.85, 9.6]) as [number, number]), 17.85, 21.35, 0.55, GASKET, 0.25);
    pen.fill(s * 7.1 - 0.12, s * 7.1 + 0.12, 17.85, 21.35, '#31383a');
    pen.poly([[s * 9.7, 14.7], [s * 9.7, 15.8], [s * 2.75, 15.8], [s * 3.2, 14.7]], p.strip);
    pen.line([[s * 9.2, 16.7], [s * 0.6, 16.7]], 0.18, dark);
    pen.line([[s * 7.6, 9.6], [s * 7.6, 12.6]], 0.14, '#b9c3b9');
  }
  pen.text(`EF81 ${livery.number}`, 0, 15.25, 0.95, '#e4e6e0', 4.9);
}

export function ef81(livery: Livery): Car {
  const L = 118.7;
  const p = TWILIGHT;
  const top = crown(S81);
  return buildCar({
    length: L,
    shape: S81,
    bothEnds: true,
    cab: true,
    roof: paint(p.roof),
    side: (pen) => side81(pen, livery, p),
    face: (pen) => face81(pen, livery, p),
    front: { knee: 17, lean: 0.9, bow: 3.4, flat: 7 },
    end: () => undefined,
    fit: (kit, nose) => {
      // the main switch and its insulators along the middle of the roof
      kit.add(M.dark, box(30, 1.4, 8.4, 0, top + 0.4, 0));
      for (const x of [-37, 37]) crossedArms(kit, x, top, 9.6, 2.6, GREEN);
      for (const x of [-22, -16, 16, 22]) kit.add(GREEN, rod(0.5, 1.9, 'y', x, top + 0.8, 4.4, 10));
      fitCabs(kit, nose, { lampY: 22.9, lampZ: 5, tailY: 11.3, tailZ: 6.6, skirt: p.skirt, roof: top, half: S81.half, hem: 9, low: 4.2, plough: 8.8 });
      hang(kit, TWILIGHT_BOARD, nose(12.5) + 0.15, 12.5, 2.2);
      underLoco(kit, L, S81.bottom);
    },
  });
}
