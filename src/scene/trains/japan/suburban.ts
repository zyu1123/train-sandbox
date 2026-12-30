import * as THREE from 'three';
import type { Livery } from '../../../data/trains';
import { type Assembly, box, rod, shade } from '../../drawing/build';
import { paint } from '../../drawing/ink';
import { madeUp } from '../../drawing/makeup';
import {
  type Car,
  type FacePen,
  type Front,
  GASKET,
  M,
  SASH,
  type Shape,
  type SidePen,
  aerial,
  buildCar,
  coupler,
  crown,
  diamond,
  dome,
  doorway,
  hoodOver,
  hung,
  plainEnd,
  prism,
  roofAt,
  singleArm,
  slab,
  tapered,
} from '../kit';

/** Trains for the lines round the big cities, with three or four doors a side. */

/** Boxes under the floor of one side: where each begins, how long it is and how far down it hangs. */
function slung(kit: Assembly, side: 1 | -1, floor: number, boxes: readonly (readonly [x: number, length: number, height: number])[]): void {
  for (const [x, length, height] of boxes) kit.add(M.dark, hung(x + length / 2, length, side * 5.3, 4.2, height, floor));
}

// ---------------------------------------------------------------------------
// JR East E233 series. The front is measured from photographs of trains on the
// Chuo, Keihin-Tohoku, Keiyo, Nambu and Yokohama lines, the length of the cab
// from one that shows it at an angle; doors and windows are where the E235 has
// them.

const S233: Shape = { half: 9.83, bottom: 6.2, gutter: 22.4, rise: 1.7, flat: 3, tuck: 0.75, waist: 12 };
const FRONT233: Front = {
  bow: 2.2,
  flat: 4.2,
  profile: [[6.2, 0.8], [7, 0.35], [7.85, 0], [12, 0.1], [14, 0.15], [16.2, 0.35], [18, 0.75], [20, 1.35], [22.4, 2.2], [23, 2.5], [23.5, 2.9], [23.85, 3.5], [24.1, 5]],
  soft: true,
};
const CAB233 = 131.6;
const STAINLESS = '#c2c7c9';
const CHIN233 = '#bfc3c2';
const FRP = '#f3f2ec';
const HOOD233 = '#5d5a57';
const PANEL233 = '#23282b';
const TINTED = '#3b4348';

/** The same body on every line: what differs is the tape on it, and what its signs say. */
interface Line233 {
  /** Stripes from the top down, with their lower edges on the front and on the sides. */
  stripes: readonly (readonly [color: string, front: number, side: number])[];
  /** The kind of train, in a coloured box, in one line or two. */
  service: string;
  tint: string;
  set: string;
}

const LINES233: Record<string, Line233> = {
  chuo: { stripes: [['#ee7a2c', 9.5, 9.3]], service: '', tint: '#3a49c4', set: 'T23' },
  keihin: { stripes: [['#1c86c4', 9.5, 9.2]], service: '快速', tint: '#bf4b86', set: '175' },
  keiyo: { stripes: [['#d3253a', 9.5, 9.2]], service: '各駅 停車', tint: '#3f93ad', set: '501' },
  yokohama: { stripes: [['#8fc043', 10.35, 9.85], ['#12845a', 9.5, 9.05]], service: '横浜線 各駅停車', tint: '#5f9a3a', set: 'H028' },
  saikyo: { stripes: [['#148a62', 9.5, 9.2]], service: '通勤 快速', tint: '#93438f', set: '132' },
  nambu: { stripes: [['#f2bf2c', 10.6, 10.15], ['#e8762f', 9.85, 9.4], ['#4a2620', 9.5, 9.2]], service: '各駅 停車', tint: '#d08a35', set: 'N10' },
};

const line233 = (livery: Livery): Line233 => LINES233[livery.id] ?? LINES233.chuo;

function side233(pen: SidePen, livery: Livery, cab: boolean): void {
  const L = pen.width;
  const { stripes } = line233(livery);
  const chuo = stripes === LINES233.chuo.stripes;
  const edge = 127.1; // where the moulded front begins
  pen.fill(0, L, 6.2, 22.4, STAINLESS);
  pen.modelling(0.16);
  pen.fill(0, L, 20.75, 22.15, stripes[0][0]);
  stripes.forEach(([color, , low], i) => pen.fill(0, L, low, i ? stripes[i - 1][2] : 11.85, color));
  for (const y of [20.6, 12.3]) pen.fill(0, L, y - 0.07, y + 0.07, '#9ea3a6');
  for (const x of cab ? [32.4, 93.5] : [32.2, 97.8]) pen.fill(x - 0.2, x + 0.2, 20.7, 22.3, '#d3d6d5'); // drain pipes

  const doors = cab ? [16, 48.8, 81.4, 105.7] : [15.8, 48.5, 81.3, 114.2];
  for (const c of doors) doorway(pen, c, { half: 4.4, y: [7.2, 20.3], glass: [0.65, 0.85, 12.8, 19.5], seam: '#71777a' });
  const panes = cab
    ? [[1.6, 6.4], [25.5, 39], [58.2, 71.8], [91.2, 95.9]]
    : [[1.4, 6.2], [25.3, 38.7], [58.1, 71.7], [90.9, 104.4], [123.7, 128.5]];
  for (const [a, b] of panes) pen.pane(a, b, 12.9, 19.5, 0.8);
  if (cab) {
    pen.seam(116.9, 121.1, 7.2, 20.3, '#7c8285', 0.16);
    pen.pane(118, 120.3, 14.1, 19.4, 0.3);
    pen.louvre(118.1, 120.2, 7.9, 8.9, 3, '#6d7376', '#b9bdbe');
    for (const x of [116.6, 121.4]) pen.fill(x - 0.09, x + 0.09, 9.4, 17.1, '#f0f1ef');
    pen.pane(122.3, 126.7, 16.6, 20.2, 0.7);
    pen.fill(edge, L, 9.5, pen.high, FRP);
    if (chuo) pen.fill(edge, L, 9.5, 12.05, stripes[0][0]);
    pen.fill(edge, L, 6.2, 9.5, CHIN233);
    pen.line([[edge, 9.5], [edge + 0.5, 6.2]], 0.12, '#8e9496');
  }
  pen.round(64, 68, 20.95, 21.95, 0.15, '#1e2224');
  pen.text('JR', 32, 10.6, 1.15, '#f6f3ea');
  pen.text(`${cab ? 'クハE233' : 'モハE233'}-${livery.number}`, 65, 8.3, 0.95, '#3c4144');
}

function face233(pen: FacePen, livery: Livery): void {
  const { stripes, service, tint, set } = line233(livery);
  const chuo = !service;
  pen.fill(-9.9, 9.9, 6.2, pen.high, FRP);
  // a silver chin with a crease across it, cut out over the coupler
  pen.fill(-9.9, 9.9, 6.2, 9.5, CHIN233);
  pen.fill(-9.9, 9.9, 6.2, 7.85, '#b1b5b4');
  pen.line([[-9.2, 7.78], [9.2, 7.78]], 0.12, '#878d8f');
  for (const s of [-1, 1]) pen.line([[s * 8.15, 6.2], [s * 8.15, 7.2], [s * 9.9, 7.25]], 0.12, '#878d8f');
  pen.poly([[-2.65, 6.1], [-2.3, 7.05], [-2.05, 7.25], [2.05, 7.25], [2.3, 7.05], [2.65, 6.1]], '#35393a');
  pen.fill(-0.6, 0.6, 7.42, 7.55, '#35393a');

  if (!chuo) stripes.forEach(([color, low], i) => pen.fill(-9, 9, low, i ? stripes[i - 1][1] : 12.05, color));
  // one sheet of dark glass up to the hood, that can be looked through half way up
  pen.fill(-9.5, 9.5, 12.05, 24.2, PANEL233);
  pen.fill(-9.5, 9.5, 20.7, 24.2, TINTED);
  pen.pane(-9.5, 9.5, 16, 20.7, 0, PANEL233, 0);
  pen.line([[-8.1, 14.25], [8.1, 14.25]], 0.1, '#6d7577');
  pen.line([[-7.6, 13.55], [7.6, 13.55]], 0.1, '#4b5254');
  const brow = Array.from({ length: 21 }, (_, i): [number, number] => {
    const a = 9.3 * (i / 10 - 1);
    return [a, 23.65 - 1.25 * (a / 9.05) ** 2];
  });
  pen.poly([...brow, [9.9, 25], [-9.9, 25]], HOOD233);
  for (const s of [-1, 1]) {
    pen.poly([[s * 7.5, 9.5], [s * 7.75, 12.05], [s * 9.05, 22.4], [s * 9.35, 23.3], [s * 10, 23.3], [s * 10, 9.5]], FRP);
    if (chuo) pen.poly([[s * 7.5, 9.5], [s * 7.75, 12.05], [s * 9.9, 12.05], [s * 9.9, 9.5]], stripes[0][0]);
  }

  pen.fill(-5.2, 5.2, 21.35, 23, '#151b1f');
  if (chuo) {
    pen.text(livery.run ?? '', -3.1, 22.15, 1.25, '#c9d6cf', 2.5);
    pen.fill(-1.65, 3.6, 21.45, 22.9, tint);
    pen.text(livery.blind ?? '', 0.98, 22.15, 1.3, '#f2f4ee', 4.9);
  } else {
    pen.fill(-3.2, -0.6, 21.45, 22.9, tint);
    const lines = service.split(' ');
    lines.forEach((text, i) => pen.text(text, -1.9, lines.length > 1 ? 22.53 - i * 0.7 : 22.15, lines.length > 1 ? 0.68 : 1.2, '#f2f4ee', 2.4));
    pen.text(livery.blind ?? '', 1.45, 22.15, 1.3, '#f2f4ee', 3.5);
    pen.text(livery.run ?? '', -5.95, 14.85, 0.95, '#b9b6d6', 2.8);
  }
  pen.text(set, -6.95, 16.5, 0.72, '#f2f4ee');
  for (const [a, b, c, d] of [[2, -2, -4.6, -0.9], [6.05, 2.1, -0.45, 3.3]]) {
    pen.line([[a, 13.9], [b, 15.75]], 0.17, '#0d0f10');
    pen.line([[c, 15.8], [d, 15.8]], 0.13, '#0d0f10');
  }
  pen.line([[6.65, 13.9], [8.5, 17.7]], 0.17, '#0d0f10');
  pen.text('EAST JAPAN RAILWAY COMPANY', 3.5, 12.6, 0.48, '#e9ebe8', 5);
  pen.text('JR', 7, 12.72, 1.05, '#f3f4f1');
}

type Point = readonly [x: number, y: number, z: number];

/** A flat sheet of any outline standing free in space, `into` being its thickness as a way to go from the side that is seen. */
function plate(outline: readonly Point[], into: Point): THREE.BufferGeometry {
  const at = (p: Point): THREE.Vector3 => new THREE.Vector3(...p);
  const [a, b, c] = outline.map(at);
  const facing = b.clone().sub(a).cross(c.clone().sub(a)).dot(at(into));
  const seen = facing > 0 ? outline.map(at).reverse() : outline.map(at);
  const back = seen.map((p) => p.clone().add(at(into)));
  const corners: THREE.Vector3[] = [];
  const rings: number[][] = [];
  const face = (points: THREE.Vector3[]): void => {
    const first = corners.length;
    rings.push([first, ...points.slice(1, -1).map((_, i) => first + 3 * i + 1), first + 3 * points.length - 7]);
    for (let i = 2; i < points.length; i++) corners.push(points[0], points[i - 1], points[i]);
  };
  face(seen);
  face([...back].reverse());
  seen.forEach((p, i) => {
    const j = (i + 1) % seen.length;
    face([p, back[i], back[j], seen[j]]);
  });
  const g = new THREE.BufferGeometry().setFromPoints(corners);
  g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(corners.length * 2), 2));
  g.computeVertexNormals();
  return madeUp(g, { rings });
}

/** Below the front of an E233: two white wings swept back round the corners, a dark plough between them, and the coupler in its cut-out. */
function skirt233(kit: Assembly, x: number): void {
  const wing = paint('#ebeae4');
  // how far back the wing lies and where its lower edge is, from its inner end outwards
  const line = [[7.3, 1.45, 1.15], [8, 1.95, 1.8], [8.45, 2.85, 2.35], [8.7, 6.6, 2.7]];
  const back = (a: number): number => -0.1 + (a - 2.25) * 0.307;
  for (const s of [-1, 1]) {
    const inner: [number, number][] = [[2.25, 1.15], [7.3, 1.15], [7.3, 4.35], [4.45, 4.35], [2.25, 2]];
    kit.add(wing, plate(inner.map(([a, h]): Point => [x - back(a), h, s * a]), [-0.5, 0, 0]));
    line.slice(1).forEach(([a, d, low], i) => {
      const [b, e, from] = line[i];
      kit.add(wing, plate([[x - e, from, s * b], [x - d, low, s * a], [x - d, 4.35, s * a], [x - e, 4.35, s * b]], i < 2 ? [-0.4, 0, s * -0.2] : [0, 0, s * -0.4]));
    });
    // arms carry it, from the plate before the bogie
    kit.add(M.dark, box(2.65, 0.4, 0.8, x - 3.175, 4.1, s * 7.3), box(0.9, 1.5, 1, x - 2.6, 4.7, s * 3.9), box(0.4, 2.4, 0.45, x - 2.6, 5.2, s * 5.5), box(1.6, 0.4, 0.45, x - 3.2, 6.3, s * 5.5));
  }
  for (const h of [3.45, 3.95]) kit.add(M.black, plate([[x - back(5.5) + 0.05, h - 0.13, -5.5], [x - back(7.2) + 0.05, h - 0.13, -7.2], [x - back(7.2) + 0.05, h + 0.13, -7.2], [x - back(5.5) + 0.05, h + 0.13, -5.5]], [-0.1, 0, 0]));
  kit.add(M.black, prism([[2.3, 1.15], [2.3, 2.05], [-2.3, 2.05], [-2.3, 1.15]], x - 0.8, x - 0.2), prism([[2.3, 2.05], [3.4, 3.1], [-3.4, 3.1], [-2.3, 2.05]], x - 0.8, x - 0.2));
  kit.add(M.grille, box(0.3, 4.4, 15, x - 4.4, 4.1, 0));
  kit.add(M.dark, box(1.8, 0.8, 7, x - 3.55, 3.6, 0));
  kit.add(M.dark, prism([[1.5, 4.55], [1.5, 6.1], [1, 6.6], [-1, 6.6], [-1.5, 6.1], [-1.5, 4.55]], x - 3.4, x));
  kit.add(M.light, rod(0.55, 0.8, 'x', x + 0.35, 5.6, 0.3, 8, 0.3));
}

export function e233(kind: string, livery: Livery): Car {
  const cab = kind === 'cab';
  const L = cab ? CAB233 : 130;
  const top = crown(S233);
  return buildCar({
    length: L,
    shape: S233,
    roof: paint('#bdbab1'),
    side: (pen) => side233(pen, livery, cab),
    face: cab ? (pen) => face233(pen, livery) : undefined,
    front: FRONT233,
    end: (pen) => plainEnd(pen, STAINLESS),
    fit: (kit, nose) => {
      // the cooler is one smooth low dome, with louvres along the half that lies away from the cab
      const mid = cab ? -4 : 0;
      const base = roofAt(S233, 6.6) - 0.1;
      for (const e of [-1, 1]) kit.add(M.light, dome(mid + e * 14.5, mid, 6.6, base, 2.55));
      for (const s of [-1, 1]) {
        for (let i = 0; i < 5; i++) kit.add(M.grille, box(1.6, 0.36, 0.2, mid - 11.4 + i * 2.1, base + 0.5, s * 6.52), box(1.6, 0.36, 0.2, mid - 11.4 + i * 2.1, base + 1.05, s * 6.35));
      }
      if (kind === 'motor') singleArm(kit, 47, top, -1);
      if (!cab) aerial(kit, -44, top);
      kit.add(M.dark, box(L - 12, 0.8, 5, 0, 7.3, 0));
      slung(kit, 1, 7.4, cab ? [[-33, 9, 4.2], [-22, 14, 4.8], [-6, 10, 4.4], [6, 13, 4.8], [21, 8, 4]] : [[-34, 16, 4.8], [-16, 11, 4.4], [-3, 14, 5], [13, 8, 4.2], [23, 11, 4.6]]);
      slung(kit, -1, 7.4, cab ? [[-32, 12, 4.6], [-18, 8, 4.2], [-8, 15, 4.8], [9, 8, 4.2], [19, 11, 4.6]] : [[-34, 9, 4.4], [-23, 14, 4.8], [-7, 9, 4.2], [4, 17, 5], [23, 10, 4.4]]);
      coupler(kit, -L / 2, -1);
      if (!cab) {
        coupler(kit, L / 2, 1);
        return;
      }
      const x = L / 2;
      // the glass ends under a dark hood; outside it the white corners run up to the roof
      hoodOver(kit, S233, paint(FRP), L, 4.5, nose);
      hoodOver(kit, S233, paint(HOOD233), L, 6.3, nose, 9.32, 0.1);
      skirt233(kit, x);
      for (const s of [-1, 1]) {
        kit.add(M.steel, box(0.4, 4, 0.4, x - 12.6, 4.5, s * 9), box(0.4, 4, 0.4, x - 9.9, 4.5, s * 9), box(2.8, 0.35, 0.5, x - 11.25, 2.7, s * 9), box(2.8, 0.35, 0.5, x - 11.25, 4.6, s * 9));
        kit.lamp('head', 0.46, nose(22.3, 6.3) + 0.05, 22.3, s * 6.3);
        kit.lens('tail', box(0.3, 0.45, 0.7, nose(22.2, 7.4), 22.15, s * 7.4), true);
      }
      // on the roof of the cab: a capped post, a short pole and an aerial on a round plate
      kit.add(M.light, rod(0.3, 2.2, 'y', x - 9, top + 0.8, 4.7, 10), rod(0.48, 0.55, 'y', x - 9, top + 1.9, 4.7, 12));
      kit.add(M.light, rod(0.4, 1.3, 'y', x - 12, top + 0.5, 0.6, 12, 0.34));
      kit.add(M.light, rod(1.45, 0.6, 'y', x - 15, top + 0.3, -1.7, 20), rod(0.52, 1.8, 'y', x - 15, top + 1.4, -1.7, 14, 0.4));
    },
  });
}

// ---------------------------------------------------------------------------
// JNR 115 series, from set A13 seen from close in front and a drawing of the
// side: three pairs of doors, and between them the cross seats behind windows
// in pairs. The body is drawn in at the foot, the roof comes down to the front
// in a dome.

const S115: Shape = { half: 9.67, bottom: 6.8, gutter: 21.9, rise: 2.46, flat: 2.3, tuck: 0.45, waist: 11 };

/** Three colours: round the windows, at the foot, and along the edge of the roof. */
function paint115(livery: Livery): { belt: string; foot: string; mark: string } {
  if (livery.id === 'yokosuka') return { belt: '#e6d7ae', foot: livery.body, mark: '#ece3c8' };
  return { belt: livery.body, foot: '#2f5f45', mark: '#ece3c8' };
}

function side115(pen: SidePen, livery: Livery, kind: string): void {
  const L = pen.width;
  const cab = kind === 'cab';
  const { belt, foot, mark } = paint115(livery);
  const seam = shade(belt, 0.5);
  const at = (d: number): number => L - d;
  pen.fill(0, L, 6.8, 21.9, belt);
  pen.fill(0, L, 6.8, 11.95, foot);
  pen.fill(0, L, 21.2, 21.9, foot);
  pen.modelling(0.1);
  pen.fill(0, cab ? at(3.4) : L, 21.65, 21.9, shade(foot, 0.72)); // gutter

  for (const d of [24.5, 65, 105.6]) {
    doorway(pen, at(d), { half: 4.43, y: [7.9, 20.5], glass: [0.7, 0.8, 13.9, 18.9], r: 0.45, seam: shade(foot, 0.55) });
    pen.fill(at(d) - 4.43, at(d) + 4.43, 7.6, 7.9, SASH);
  }
  for (const d of [32.4, 56.8, 73, 97.4, 113.8, ...(cab ? [16.3] : [16.2])]) pen.pane(at(d) - 2.35, at(d) + 2.35, 13.9, 18.9, 0.55);
  // pairs of windows that go up, for two bays of seats
  const frame = shade(belt, 0.82);
  for (const d of [40.1, 49.3, 80.5, 89.7, 122.1, ...(cab ? [] : [7.9])]) {
    pen.fill(at(d) - 4.1, at(d) + 4.1, 12.9, 19.65, frame);
    pen.sashes(at(d) - 3.6, 1, 7.2, 13.45, 19.1, SASH);
  }
  if (kind === 'power' || kind === 'motor') pen.louvre(at(17.4), at(15), 19.8, 21, 4, shade(belt, 0.45), shade(belt, 0.85));
  if (cab) {
    pen.pane(at(3.6), L, 17.1, 20.8, 0.6, GASKET, 0.25); // the front windows come round the corner
    pen.pane(at(6.3), at(4.3), 16, 19.7, 0.25, frame, 0.25);
    pen.seam(at(11.1), at(7.9), 7.9, 20.5, seam, 0.18);
    pen.pane(at(10.45), at(8.55), 14.3, 19.6, 0.25);
    for (const d of [11.75, 7.25]) {
      pen.fill(at(d) - 0.13, at(d) + 0.13, 11.95, 16.4, shade(belt, 0.7));
      pen.fill(at(d) - 0.13, at(d) + 0.13, 9.1, 11.95, shade(foot, 0.7));
    }
  }
  const name = { cab: 'クハ115', power: 'モハ114', motor: 'モハ115' }[kind];
  pen.text(`${name}-${livery.number}`, L / 2 + 10.5, 9, 1, mark);
}

function face115(pen: FacePen, livery: Livery): void {
  const { belt, foot } = paint115(livery);
  const seam = shade(belt, 0.55);
  pen.fill(-9.7, 9.7, 6.8, pen.high, belt);
  pen.fill(-9.7, 9.7, 21.55, pen.high, foot);
  // the lower colour ends in a level line, with a rounded corner at the door
  for (const [a, b] of [[-9.7, -3.12], [3.12, 9.7]]) {
    pen.round(a, b, 6, 11.95, 1.5, foot);
    pen.fill(Math.sign(a) * 8, Math.sign(a) * 9.7, 6.8, 11.95, foot);
  }
  pen.fill(-9.7, 9.7, 6.8, 7.8, foot);
  pen.modelling(0.1);
  for (const s of [-1, 1]) {
    const span = (a: number, b: number): [number, number] => [Math.min(s * a, s * b), Math.max(s * a, s * b)];
    pen.pane(...span(3.55, 10.4), 17.15, 20.8, 0.65, GASKET, 0.27);
    pen.fill(...span(8.1, 8.32), 17.1, 20.85, SASH);
    pen.fill(...span(3.9, 8.5), 16.15, 16.3, seam); // hand rail
    pen.fill(...span(4, 8.4), 8.72, 8.9, shade(foot, 0.6)); // step
    pen.fill(...span(3.9, 4.9), 11.3, 11.42, shade(foot, 0.6));
    pen.disc(s * 4.2, 14.4, 0.78, seam); // shutter of the horn
    pen.disc(s * 4.2, 14.4, 0.64, belt);
    pen.fill(s * 4.2 - 0.06, s * 4.2 + 0.06, 13.8, 15, seam);
  }
  for (const [a, b] of [[-5.9, -4.5], [5.7, 4.2]]) pen.line([[a, 16.8], [b, 18.7]], 0.15, '#1f2325');
  // the door in its raised frame, with the plate to walk over folded up against it
  pen.round(-3.12, 3.12, 7.85, 21.5, 0.95, shade(belt, 0.62));
  pen.round(-2.96, 2.96, 8.02, 21.34, 0.85, belt);
  pen.round(-2.66, 2.66, 8.55, 21.05, 0.8, seam);
  pen.round(-2.52, 2.52, 8.68, 20.92, 0.7, belt);
  pen.pane(-2.2, 2.2, 16.95, 20.5, 0.6, GASKET, 0.27);
  pen.fill(-1.9, 1.7, 16.05, 16.18, seam);
  pen.fill(-0.9, 0.9, 13.75, 13.88, seam);
  pen.fill(-2.35, -1.6, 15.15, 15.35, SASH);
  pen.poly([[-2.1, 8.3], [-1.6, 10.3], [1.6, 10.3], [2.1, 8.3]], shade(belt, 0.72));
  pen.poly([[-1.9, 8.42], [-1.47, 10.16], [1.47, 10.16], [1.9, 8.42]], shade(belt, 0.93));
}

export function jnr115(kind: string, livery: Livery): Car {
  const cab = kind === 'cab';
  const L = 130;
  const top = crown(S115);
  const { belt, foot } = paint115(livery);
  return buildCar({
    length: L,
    shape: S115,
    side: (pen) => side115(pen, livery, kind),
    face: cab ? (pen) => face115(pen, livery) : undefined,
    front: { knee: 14, lean: 0.8, bow: 2.4, flat: 4.4, brow: 21.4, over: 7 },
    end: (pen) => plainEnd(pen, foot),
    fit: (kit, nose) => {
      // the cooler in the middle of the roof, flat ventilators on either side of it
      kit.add(M.light, box(27.5, 1.9, 13.6, 0, top + 0.35, 0), box(26, 0.8, 11.4, 0, top + 1.6, 0));
      for (const z of [-6.85, 6.85]) for (let i = 0; i < 7; i++) kit.add(M.grille, box(2, 0.7, 0.12, -10.2 + i * 3.4, top + 0.5, z));
      for (const x of [-4.6, 4.6]) kit.add(M.grille, rod(2.6, 0.12, 'y', x, top + 2.02, 0, 20));
      const vents = kind === 'power' ? [-54, -40, -26, 24] : cab ? [-54, -40, -26, 18.5, 32.5] : [-54, -40, -26, 26, 40, 54];
      const vent = (half: number, wide: number): [number, number][] => [[half, wide], [half, -wide], [-half, -wide], [-half, wide]];
      for (const x of vents) kit.add(M.light, tapered(vent(2.3, 2.4), vent(3.3, 2.9), top - 0.3, top + 1.5).translate(x, 0, 0));
      if (kind === 'power') diamond(kit, 44, top);
      kit.add(M.dark, box(L - 12, 0.8, 5, 0, 7.3, 0));
      slung(kit, 1, 7.4, cab ? [[22.5, 11.4, 4.2], [14.6, 7, 5.6], [-26.3, 40, 5.8], [-33, 5.8, 4.2]] : [[-34, 9, 4.6], [-23, 24, 5.8], [4, 13, 5], [20, 12, 5.6]]);
      slung(kit, -1, 7.4, cab ? [[22, 9, 4.6], [-2, 21, 5.4], [-17, 12, 4.8], [-32, 11, 5.4]] : [[-33, 14, 5.6], [-16, 10, 4.6], [-3, 20, 5.8], [21, 10, 4.8]]);
      coupler(kit, -L / 2, -1);
      if (!cab) {
        coupler(kit, L / 2, 1);
        return;
      }
      hoodOver(kit, S115, paint(foot), L, 8, nose, S115.half + 0.1, 0.1);
      const x = L / 2;
      // the box with the destination blind
      kit.add(paint(foot), box(7.4, 2.35, 5.6, x - 3.6, 22.9, 0));
      const blind = (pen: FacePen): void => {
        pen.round(-2.3, 2.3, 0, 1.75, 0.35, GASKET);
        pen.round(-2.1, 2.1, 0.2, 1.55, 0.2, '#f3efe2');
        pen.text(livery.blind ?? '', 0, 0.88, 1.15, '#22262a', 3.8);
      };
      kit.sign(4.6, 1.75, blind, (board) => board.translate(x + 0.16, 22.75, 0));
      // lamps in deep rings
      for (const z of [-6.7, 6.7]) {
        kit.add(paint(belt), rod(0.95, 1.3, 'x', nose(14.4, z) + 0.2, 14.4, z, 22));
        kit.lamp('head', 0.68, nose(14.4, z) + 0.75, 14.4, z);
        kit.add(paint(foot), rod(0.76, 0.9, 'x', nose(10.9, z) + 0.2, 10.9, z, 20));
        kit.lamp('tail', 0.5, nose(10.9, z) + 0.55, 10.9, z);
      }
      // a dark skirt with the coupler in its gap, jumper cables on one side
      const plate = (y0: number, y1: number, wide: number, back: number): void => {
        kit.add(M.dark, slab([[x - back, wide], [x - back - 1.4, wide], [x - back - 1.4, -wide], [x - back, -wide], [x - 0.6, -wide * 0.55], [x - 0.6, wide * 0.55]], y0, y1));
      };
      plate(1.3, 3.5, 8.2, 1.7);
      for (const s of [-1, 1]) kit.add(M.dark, box(3.6, 3.5, 1.6, x - 3.4, 5.1, s * 7.4), box(1.4, 3.5, 1.5, x - 2, 5.1, s * 3.9));
      kit.add(M.steel, box(3, 2.2, 2.9, x + 0.1, 5.3, 0), box(1, 1.1, 1.2, x + 1.8, 5.3, 0.25)).add(M.dark, box(5, 1.8, 1.8, x - 3.2, 6.2, 0));
      for (const z of [-4.6, -6, -7.4]) {
        kit.add(paint(foot), box(1.3, 1, 1, nose(7.4, z) + 0.2, 7.3, z));
        kit.add(M.steel, rod(0.22, 3.9, 'y', nose(7.4, z) + 0.5, 5, z, 6));
      }
      kit.add(M.light, rod(0.5, 2.4, 'y', x - 9.4, top + 1, 1.2, 10));
      kit.add(paint(foot), rod(0.5, 1.4, 'y', x - 6.2, roofAt(S115, 5) + 0.1, -5, 10));
    },
  });
}
