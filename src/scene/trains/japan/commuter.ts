import type { Livery } from '../../../data/trains';
import { type Assembly, box, rod, shade } from '../../drawing/build';
import { paint } from '../../drawing/ink';
import {
  type Car,
  GASKET,
  M,
  SASH,
  type Shape,
  type SidePen,
  type FacePen,
  aerial,
  buildCar,
  coupler,
  crown,
  diamond,
  hung,
  plainEnd,
  roofAt,
  singleArm,
  slab,
  tank,
  ventilator,
} from '../kit';

// ---------------------------------------------------------------------------
// JNR 103 series, early type with the low cab. From photographs of クハ103,
// クモハ103-131 and サハ103-318: four pairs of doors 4.7 m apart, every window
// with its head and sill on the same two lines, globe ventilators and one
// cooler on a low roof, three front windows in one recess under the train
// number, the headlight and the destination blind.

const S103: Shape = { half: 9.35, bottom: 6.4, gutter: 22.8, rise: 1.9, flat: 2.3 };
const LETTERING = '#f3f0e4';
const TYPE_103: Record<string, string> = { Tc: 'クハ103', M: 'モハ103', "M'": 'モハ102', T: 'サハ103' };
const DOORS_103 = [18, 49.33, 80.67, 112];

function side103(pen: SidePen, livery: Livery, kind: string): void {
  const body = livery.body;
  const seam = shade(body, 0.55);
  const L = pen.width;
  const y0 = 13.5;
  const y1 = 19.4;
  pen.fill(0, L, 6.4, 22.8, body);
  pen.modelling();
  pen.fill(0, L, 6.4, 6.8, shade(body, 0.7));
  pen.fill(0, L, 22.25, 22.8, shade(body, 0.72)); // rain gutter

  for (const c of DOORS_103) {
    pen.fill(c - 4.33, c + 4.33, 8.2, 20.5, 'rgba(0, 0, 0, 0.04)');
    pen.seam(c - 4.33, c + 4.33, 8.2, 20.5, seam);
    pen.line([[c, 8.2], [c, 20.5]], 0.14, seam);
    pen.fill(c - 4.33, c + 4.33, 7.9, 8.2, SASH);
    pen.pane(c - 3.6, c - 0.9, 13.7, y1);
    pen.pane(c + 0.9, c + 3.6, 13.7, y1);
  }
  for (let k = 0; k < 3; k++) {
    const edge = DOORS_103[k] + 4.33;
    pen.pane(edge + 1.33, edge + 3.53, 13.7, y1);
    pen.sashes(edge + 5, 2, 6.13, y0, y1);
    pen.pane(edge + 19.13, edge + 21.33, 13.7, y1);
  }
  const rear = DOORS_103[0] - 4.33;
  const front = DOORS_103[3] + 4.33;
  pen.pane(rear - 3.53, rear - 1.33, 13.7, y1);
  pen.sashes(rear - 11.13, 1, 6.13, y0, y1);
  pen.pane(front + 1.33, front + 3.53, 13.7, y1);
  if (kind === 'Tc') {
    pen.seam(123, 127, 7.4, 20.1, seam); // crew door
    pen.pane(123.75, 126.25, 14.1, 19.3);
    for (const x of [122.4, 127.6]) pen.fill(x - 0.09, x + 0.09, 10.8, 17.8, SASH);
    pen.fill(126.3, 126.75, 12.5, 12.85, GASKET);
  } else {
    pen.sashes(front + 5, 1, 6.13, y0, y1);
  }
  if (kind === 'M' || kind === "M'") {
    for (const x0 of [rear - 3.53, front + 1.33]) pen.louvre(x0, x0 + 2.2, 20.1, 21.7, 4, shade(body, 0.5), shade(body, 0.88));
  }
  pen.text(`${TYPE_103[kind]}-${livery.number}`, L / 2, 9.9, 1.05, LETTERING);
}

function face103(pen: FacePen, livery: Livery): void {
  const body = livery.body;
  const top = pen.high;
  pen.fill(-9.35, 9.35, 6.4, top, body);
  pen.modelling();
  pen.fill(-9.35, 9.35, 6.4, 6.8, shade(body, 0.7));
  // the windscreen: three panes in one shallow recess
  pen.round(-8.35, 8.35, 13.9, 19.4, 0.9, shade(body, 0.8));
  pen.round(-8.1, 8.1, 14.1, 19.15, 0.7, SASH);
  for (const a of [-7.85, -2.58, 2.69]) pen.pane(a, a + 5.16, 14.35, 18.9, 0.35, SASH, 0);
  // train number, white on black; destination, black on white
  pen.round(-7.3, -3.0, 19.8, 21.85, 0.45, SASH);
  pen.round(-7.1, -3.2, 20.0, 21.65, 0.3, '#1c1e20');
  pen.text(livery.run ?? '', -5.15, 20.78, 1.3, LETTERING, 3.4);
  pen.round(2.7, 7.7, 19.75, 22.4, 0.5, SASH);
  pen.round(2.9, 7.5, 19.95, 22.2, 0.35, '#f5f2e7');
  pen.text(livery.blind ?? '', 5.2, 21.05, 1.55, '#1d1f22', 4.2);
  pen.backlit(-7.1, -3.2, 20, 21.65);
  pen.backlit(2.9, 7.5, 19.95, 22.2);
  for (const a of [-6.95, 6.95]) pen.disc(a, 8.5, 0.78, '#33373a');
  for (const a of [-6.15, 3.75]) pen.fill(a, a + 2.4, 13.1, 13.26, SASH); // hand rails
}

function gear103(kit: Assembly, kind: string): void {
  const top = crown(S103);
  const vents: Record<string, number[]> = {
    Tc: [-53, -37, -21, 23, 41],
    M: [-53, -37, -21, 21],
    "M'": [-53, -37, -21, 21, 37, 53],
    T: [-53, -37, -21, 21, 37, 53],
  };
  for (const x of vents[kind]) ventilator(kit, x, top);
  // the roof-top cooler: a long box with sloped shoulders and two fans
  kit.add(M.light, box(19.6, 2, 12.2, 0, top + 0.55, 0), box(18.2, 0.9, 9.4, 0, top + 1.95, 0));
  for (const x of [-4.7, 4.7]) kit.add(M.grille, rod(2.7, 0.12, 'y', x, top + 2.42, 0, 20));
  for (const z of [-6.13, 6.13]) for (let i = 0; i < 6; i++) kit.add(M.roof, box(2.2, 0.55, 0.1, -7.5 + i * 3, top + 0.8, z));
  if (kind === 'M') {
    for (const z of [-6.4, 6.4]) kit.add(M.light, box(24, 0.3, 1.5, 44, roofAt(S103, z) + 0.55, z)); // walkways
    diamond(kit, 44, top);
  }

  kit.add(M.dark, box(120, 0.8, 5, 0, 7.5, 0));
  if (kind === 'Tc') {
    kit.add(M.dark, tank(-14, 11, 4.8), tank(-14, 11, -4.8), hung(5, 10, 5, 4.4), hung(19, 8, -5, 4.4, 4.2));
    kit.add(M.dark, hung(-29, 7, 5.2, 4, 4.4), hung(21, 6, 5.2, 3.6, 3.8), hung(3, 9, -5.1, 4.2, 4.4), hung(-29, 7, -5.1, 4, 3.6));
  } else if (kind === 'M') {
    kit.add(paint('#6b665f'), hung(-9, 31, -5.2, 4.6, 4.4)); // the main resistors take most of one side
    for (let i = 0; i < 9; i++) kit.add(M.grille, box(0.3, 3.6, 0.2, -22.5 + i * 3.4, 5.5, -7.55));
    kit.add(M.dark, hung(13, 16, 5, 5, 5), hung(-9, 9, 5.2, 4, 4.4), hung(30, 7, -5.2, 4, 4.4), hung(-21, 8, 5.2, 4, 4.8));
    kit.add(M.dark, hung(29, 8, 5.1, 4.4, 4.2), hung(16, 10, -5.2, 4.2, 4.6));
  } else if (kind === "M'") {
    kit.add(M.dark, rod(2.1, 9, 'x', -10, 5.2, 0, 14), hung(-10, 5, 0, 7, 3), hung(12, 10, 5, 4.6, 4.6));
    kit.add(M.dark, hung(27, 9, -5.2, 4.2, 4.6), hung(-28, 9, 5.2, 4.2, 4.4), tank(-27, 10, -4.8, 1.15), hung(28, 7, 5.2, 4, 4));
    kit.add(M.dark, hung(-19, 6, -5.2, 4, 4.6), hung(1, 7, 5.2, 4, 4.4), hung(12, 6, -5, 4.2, 3.6));
  } else {
    kit.add(M.dark, tank(-4, 12, 4.8), tank(-4, 12, -4.8), hung(14, 9, 5.2, 4.2, 4.4), hung(-24, 7, -5.2, 4, 4.2));
    kit.add(M.dark, hung(26, 6, -5.2, 3.6, 3.8), hung(-22, 8, 5.2, 4, 4.6), hung(13, 8, -5.2, 4.2, 4), hung(29, 6, 5.2, 3.8, 4.4));
  }
  coupler(kit, -65, -1);
  coupler(kit, 65, 1);
}

export function jnr103(kind: string, livery: Livery): Car {
  const cab = kind === 'Tc';
  return buildCar({
    length: 130,
    shape: S103,
    side: (pen) => side103(pen, livery, kind),
    face: cab ? (pen) => face103(pen, livery) : undefined,
    front: { knee: 13.4, lean: 0.6, bow: 0.35, flat: 4 },
    end: (pen) => plainEnd(pen, livery.body),
    fit: (kit, nose) => {
      gear103(kit, kind);
      if (!cab) return;
      kit.add(M.dark, box(0.9, 1.3, 16.6, 64.55, 5.75, 0)); // buffer beam
      kit.add(M.steel, box(0.9, 0.25, 6, 65.45, 7.3, 0)); // step
      kit.add(M.light, rod(1.35, 0.8, 'x', nose(23) + 0.2, 23, 0, 24)); // headlight housing
      kit.add(M.light, rod(0.3, 1.7, 'y', 59.5, roofAt(S103, 4.3) + 0.8, -4.3, 8)); // signal flare
      kit.lamp('head', 1.05, nose(23) + 0.6, 23, 0);
      for (const z of [-6.95, 6.95]) kit.lamp('tail', 0.52, nose(8.5, z) + 0.1, 8.5, z);
    },
  });
}

// ---------------------------------------------------------------------------
// JR East E235 series, Yamanote line. Measured from line-scan photographs of
// a whole train, which show it square on without perspective.

const S235: Shape = { half: 9.83, bottom: 6.1, gutter: 22.4, rise: 1.8, flat: 3.2, tuck: 0.75, waist: 12 };
const STAINLESS = '#ccd0d2';

function side235(pen: SidePen, livery: Livery, cab: boolean): void {
  const L = pen.width;
  const green = livery.body;
  pen.fill(0, L, 6.1, 22.4, STAINLESS);
  pen.fill(0, L, 20.4, 22.1, '#e3e5e3'); // the paler panel over the windows
  pen.modelling(0.16);
  for (const y of [20.4, 12.2]) pen.fill(0, L, y - 0.07, y + 0.07, '#9ea3a6');
  pen.fill(0, L, 22.1, 22.4, '#a9aeb0');

  const doors = cab ? [16, 48.8, 81.4, 105.7] : [15.8, 48.5, 81.3, 114.2];
  for (const c of doors) {
    pen.fill(c - 4.4, c + 4.4, 7.2, 20.1, green);
    for (let i = 0; i < 4; i++) pen.fill(c - 4.2, c + 4.2, 20.5 + i * 0.55, 20.5 + i * 0.55 + 0.42 - i * 0.08, green); // thinning out above
    pen.seam(c - 4.4, c + 4.4, 7.2, 20.1, '#71777a', 0.2);
    pen.line([[c, 7.2], [c, 20.1]], 0.18, shade(green, 0.6));
    pen.pane(c - 3.6, c - 0.55, 12.8, 19.5, 0.35);
    pen.pane(c + 0.55, c + 3.6, 12.8, 19.5, 0.35);
  }
  const panes = cab
    ? [[1.6, 6.4], [25.5, 39], [58.2, 71.8], [91.2, 95.9]]
    : [[1.4, 6.2], [25.3, 38.7], [58.1, 71.7], [90.9, 104.4], [123.7, 128.5]];
  for (const [a, b] of panes) pen.pane(a, b, 12.8, 19.5, 0.9);
  if (cab) {
    pen.seam(117.2, 121.1, 7.2, 20.1, '#7c8285', 0.16);
    pen.pane(117.9, 120.4, 14, 19.3, 0.2);
    pen.pane(122.4, 127.7, 16, 20.4, 0.7);
    pen.fill(127.9, L, 6.1, 22.4, green);
    pen.text('JR', 125.5, 21.4, 1.3, '#6a7073');
  }
  pen.round(64, 68, 21.1, 22, 0.15, '#1e2224');
  pen.text(`${cab ? 'クハE235' : 'モハE235'}-${livery.number}`, 65, 8.2, 0.95, '#3c4144');
}

function face235(pen: FacePen, livery: Livery): void {
  const green = livery.body;
  pen.fill(-9.83, 9.83, 6.1, pen.high, green);
  pen.round(-9.2, 9.2, 12.6, 23.7, 2.6, '#17191b');
  // the dots, from almost solid black under the glass to nothing
  for (let row = 0; row < 9; row++) {
    const y = 12.75 - row * 0.42;
    const r = 0.26 - row * 0.024;
    for (let i = -21; i <= 21; i++) pen.fill(i * 0.43 - r + (row % 2) * 0.215, i * 0.43 + r + (row % 2) * 0.215, y - r, y + r, '#17191b');
  }
  pen.pane(-8.8, 8.8, 14.7, 20.9, 0.4, '#0c0e0f', 0.2);
  pen.text(livery.run ?? '', -6.6, 20.1, 0.95, '#e9f2ef');
  pen.fill(-4.8, 4.6, 21.7, 23.35, '#0a1410');
  pen.text(livery.blind ?? '', -2.5, 22.52, 1.25, '#dff5e6');
  pen.text('Yamanote Line', 2, 22.45, 0.68, '#dff5e6');
  pen.fill(-4.7, 4.5, 21.72, 21.86, green);
  pen.backlit(-4.8, 4.6, 21.7, 23.35);
  pen.backlit(-8.4, -4.8, 19.5, 20.7);
  pen.line([[-8.6, 8.9], [-7.4, 8.1], [7.4, 8.1], [8.6, 8.9]], 0.16, shade(green, 0.72));
}

export function e235(kind: string, livery: Livery): Car {
  const cab = kind === 'cab';
  const L = cab ? 130.5 : 130;
  const top = crown(S235);
  return buildCar({
    length: L,
    shape: S235,
    roof: paint('#b7b3a8'),
    side: (pen) => side235(pen, livery, cab),
    face: cab ? (pen) => face235(pen, livery) : undefined,
    front: { bow: 1, flat: 6 },
    end: (pen) => plainEnd(pen, STAINLESS),
    fit: (kit, nose) => {
      const mid = cab ? -5.7 : 0;
      kit.add(M.light, box(27, 2.4, 12.6, mid, top + 1, 0), box(25, 0.5, 10.4, mid, top + 2.4, 0));
      for (const z of [-6.36, 6.36]) for (let i = 0; i < 7; i++) kit.add(M.grille, box(1.9, 0.8, 0.12, mid - 10.5 + i * 2.5, top + 1.4, z));
      if (kind === 'motor') singleArm(kit, 47, top, -1);
      for (const x of cab ? [40, 58] : [-44, -31]) aerial(kit, x, top);
      kit.add(M.dark, box(L - 12, 0.8, 5, 0, 7.3, 0));
      for (const z of [-5.4, 5.4]) {
        kit.add(M.dark, hung(-25, 15, z, 4.4, 5, 7.4), hung(-6, 13, z, 4.4, 4.6, 7.4), hung(9, 10, z, 4.4, 5, 7.4), hung(23, 12, z, 4.4, 4.4, 7.4));
      }
      coupler(kit, -L / 2, -1);
      if (!cab) {
        coupler(kit, L / 2, 1);
        return;
      }
      const x = L / 2;
      // the plough, with its corners cut back, and the coupler above it
      kit.add(M.dark, slab([[x + 0.4, 6], [x - 1.6, 8.2], [x - 3, 8.2], [x - 3, -8.2], [x - 1.6, -8.2], [x + 0.4, -6]], 1.3, 3.9));
      kit.add(M.dark, box(3, 1, 11, x - 2.2, 4.9, 0), box(1.6, 1.8, 2.2, x + 0.6, 4.9, 0), ...[-4, 4].map((z) => box(1.2, 2.6, 1.2, x - 2.4, 5, z)));
      for (const z of [-6.3, 6.3]) kit.lamp('head', [0.95, 0.85], nose(22.4, z) + 0.1, 22.4, z);
      for (const z of [-7.7, 7.7]) kit.lamp('tail', [0.7, 0.7], nose(22.3, z) + 0.1, 22.3, z);
    },
  });
}
