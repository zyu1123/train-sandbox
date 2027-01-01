import * as THREE from 'three';
import type { Livery } from '../../../data/trains';
import { bar, box, facePolygon, rod, shade } from '../../drawing/build';
import { paint } from '../../drawing/ink';
import { Car, FacePen, M, SidePen, loft, prism, rounded, slabUp } from '../kit';
import { type Point, type Spot, floor, read, trued } from './shell';
import { crest, eased, glass, hose, janney, loop, pipe } from './gear';
import { END, SLOPE, TRUE, type Tank, airTank, covers, deck, deckAt, grille, handles, hangers, hoisting, outlets, resistors, ridge, sandbox, slope, tank, tub, whole, wide } from './qishuyan';

/**
 * One engine of a DF11G pair, measured with cameras fitted to photographs of
 * 0009, 0026, 0051, 0055, 0057 and 0059 all at once; the livery and the
 * drawings follow 0057. It has a round head in front and a flat wall behind,
 * where the other one is coupled to it back to back.
 */

const LENGTH = 134.8;
const HALF = LENGTH / 2;
/** Distances `d` run backwards from a line this far behind the tip of the nose, `a` from the middle to the right. */
const TIP = 0.52;
const X = (d: number): number => HALF - TIP - d;
/** Where the trucks turn. */
const PIVOTS: Point = [30.73, 108.83];
/** Where the round of the head has passed into the straight side, and where the engine ends. */
const [STRAIGHT, BACK] = [13.4, LENGTH - TIP];

/** The head as lines of equal height: the height, how far back the line begins, and its radius where it faces 0, 15, 30, 50, 70, 80 and 90 degrees away from ahead. */
const LINES = [
  [7.05, 2.03, 118.5, 8.5, 6.4, 4, 4.4, 18.4, 80.8],
  [8.4, 0.55, 85.9, 13.4, 4.3, 1.9, 3.2, 29.4, 158.7],
  [10, -0.2, 106.4, 23.8, 3.4, 1, 1.7, 19, 381.7],
  [12, -0.52, 115.2, 27.6, 3.8, 0.9, 1.4, 12.7, 370.9],
  [14.5, -0.23, 93.9, 19.5, 4.2, 1.4, 1.6, 9.9, 345.8],
  [17.5, 1.69, 117.7, 13.4, 3.3, 1.3, 1.8, 14, 269.7],
  [21, 3.84, 151.5, 14.7, 2.4, 0.9, 1.9, 17.8, 209.7],
  [23.5, 4.79, 71.2, 10.9, 2.8, 2.2, 6.3, 18.7, 41.8],
  [25.5, 6.09, 43.8, 15.1, 4.5, 3.5, 15.1, 19, 4.2],
  [27, 8.28, 31.2, 21.5, 10.9, 6.3, 12.3, 9, 1.4],
  [28, 10.01, 25.5, 30.8, 23, 10.8, 8.2, 3.9, 0.8],
  [28.6, 11.14, 22.4, 37.6, 35.9, 15.4, 6.4, 2.4, 0.5],
  [28.88, 12.1, 22.4, 37.6, 35.9, 15.4, 6.4, 2.4, 0.5],
];
const FACING = [0, 15, 30, 50, 70, 80, 90];
const STEPS = 30;

/** Half of such a line, from the middle round to the side, as (a, d). */
function line(y: number): Point[] {
  const bend = FACING.map((way, k): Point => [way, read(LINES.map((l): Point => [l[0], Math.log(l[k + 2])]), y)]);
  const steps = Array.from({ length: STEPS }, (_, i): Point => {
    const way = (90 * (i + 0.5)) / STEPS;
    const [r, turn] = [Math.exp(read(bend, way)), (way * Math.PI) / 180];
    return [r * Math.cos(turn), r * Math.sin(turn)];
  });
  const start = read(LINES.map((l): Point => [l[0], l[1]]), y);
  const k = wide(y) / steps.reduce((sum, [a]) => sum + a, 0);
  const points: Point[] = [[0, start]];
  for (const [a, d] of steps) points.push([points[points.length - 1][0] + a * k, points[points.length - 1][1] + d * k]);
  return points;
}

/** How far back the surface of the head lies, `a` off the middle at height y. */
const depth = (a: number, y: number): number => read(line(y), Math.abs(a));

let levels: { y: number; points: Point[] }[] | undefined;
/** How high the head is, `a` off the middle and `d` back. */
function rise(d: number, a: number): number {
  levels ??= Array.from({ length: 70 }, (_, i) => 12 + (i * 16.88) / 69).map((y) => ({ y, points: line(y) }));
  return read(levels.filter(({ y }) => wide(y) >= Math.abs(a)).map(({ y, points }): Point => [read(points, Math.abs(a)), y]), d);
}

/** Points on the front and on the top of the head, `off` the surface. */
const on = (a: number, y: number, off = 0): Spot => [X(depth(a, y)) + off, y, a];
const top = (d: number, a: number, off = 0): Spot => [X(d), rise(d, a) + off, a];

/** The lower edge of the sides, which leaves room for the front wheels. */
const FOOT: Point[] = [[6.3, 4.5], [7.64, 6], [8.14, 6.36], [8.86, 6.82], [9.77, 7.23], [10.7, 7.5], [11.6, 7.7]];
/** Where the body ends below and the beam under it begins, and how far back that edge reaches it. */
const SILL = 7.05;
const MEET = read(FOOT.map(([d, y]): Point => [y, d]), SILL);

// ---------------------------------------------------------------------------
// The body, papered with three drawings

/** What the drawings of the front and the sides reach over. */
const [LOW, HIGH, BROAD] = [4.3, 28.9, 10.4];

/** Height of the lip of the deck, which lies on the shoulders behind the head. */
const LIP = 27.6;

/** A line round the engine from its rear end on the right to that on the left. */
function round(y: number, points: Point[]): Spot[] {
  const front = points.slice(0, 21);
  const from = front[20][1];
  const back = points.map(([a, d]): Point => [d, a]);
  const places = Array.from({ length: 12 }, (_, i) => from + (Math.max(STRAIGHT, back[STEPS][0]) - from) * ((i + 1) / 12) ** 1.3);
  // one of them where the body, the beam and their lower edge meet
  const meeting = places.reduce((best, d, i) => (Math.abs(d - MEET) < Math.abs(places[best] - MEET) ? i : best), 0);
  const side = places.map((d, i) => (i === meeting && MEET > from ? MEET : d)).map((d): Point => [read(back, d), d]);
  // what lies under the deck is left out
  const right: Point[] = [...front, ...side, y > LIP ? side[side.length - 1] : [wide(y), BACK]];
  const at = (s: number) => ([a, d]: Point): Spot => [X(d), Math.max(y, read(FOOT, d)), s * a];
  return [...[...right].reverse().map(at(1)), ...right.slice(1).map(at(-1))];
}

const BODY = [SILL, 7.7, 8.4, 9.2, 10, 11, 12, 13.2, 14.5, 16, 17.5, 19.2, 21, 22.2, 22.87, 23.5, 24.2, 24.9, 25.5, 26, 26.5, 27, 27.35, LIP, 27.8, 28, 28.2, 28.4, 28.6, 28.78, 28.88];

/** Lines that follow each other upwards as one smooth shape. What faces to the side by more than a third of a right angle is cut from the drawing of that side, the rest from that of the front. */
function papered(kit: Car, rows: Spot[][], front: HTMLCanvasElement, right: HTMLCanvasElement, left: HTMLCanvasElement): void {
  const point = (r: number, c: number): THREE.Vector3 => new THREE.Vector3(...rows[Math.min(Math.max(r, 0), rows.length - 1)][Math.min(Math.max(c, 0), rows[0].length - 1)]);
  const facing = rows.map((row, r) => row.map((_, c) => {
    // where the lower edge cuts off both rows they lie on each other
    const up = point(r + 1, c).sub(point(r - 1, c));
    const way = point(r, c + 1).sub(point(r, c - 1)).cross(up.length() > 1e-6 ? up : new THREE.Vector3(0, 1, 0));
    return way.length() > 1e-6 ? way.normalize() : new THREE.Vector3(0, 1, 0);
  }));
  const high = (y: number): number => (y - LOW) / (HIGH - LOW);
  const sheets: { canvas: HTMLCanvasElement; uv(at: Spot): Point }[] = [
    { canvas: front, uv: ([, y, z]) => [0.5 - z / (2 * BROAD), high(y)] },
    { canvas: right, uv: ([x, y]) => [0.5 + x / LENGTH, high(y)] },
    { canvas: left, uv: ([x, y]) => [0.5 - x / LENGTH, high(y)] },
  ];
  sheets.forEach(({ canvas, uv }, sheet) => {
    const [position, normal, places, index]: number[][] = [[], [], [], []];
    const known = new Map<string, number>();
    const corner = (r: number, c: number): number => {
      const key = `${r},${c}`;
      if (!known.has(key)) {
        known.set(key, position.length / 3);
        position.push(...rows[r][c]);
        normal.push(...facing[r][c].toArray());
        places.push(...uv(rows[r][c]));
      }
      return known.get(key)!;
    };
    for (let r = 1; r < rows.length; r++) {
      for (let c = 1; c < rows[0].length; c++) {
        const aside = facing[r - 1][c - 1].z + facing[r - 1][c].z + facing[r][c - 1].z + facing[r][c].z;
        if (sheet !== (Math.abs(aside) < 2.3 ? 0 : aside > 0 ? 1 : 2)) continue;
        index.push(corner(r - 1, c - 1), corner(r - 1, c), corner(r, c), corner(r - 1, c - 1), corner(r, c), corner(r, c - 1));
      }
    }
    const shape = new THREE.BufferGeometry();
    shape.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
    shape.setAttribute('normal', new THREE.Float32BufferAttribute(normal, 3));
    shape.setAttribute('uv', new THREE.Float32BufferAttribute(places, 2));
    kit.paste(canvas, shape.setIndex(index));
  });
}

// ---------------------------------------------------------------------------
// What is painted on it

interface Look {
  white: string;
  blue: string;
  /** The mask round the windscreens, which runs on over the top of the head. */
  mask: string;
  /** The band along the foot of the sides. */
  band: string;
  apron: string;
  deck: string;
  depot: string;
}

const LOOKS: Record<string, Look> = {
  blue: { white: '#ebe8dd', blue: '#024cfa', mask: '#3d4a60', band: '#3e4757', apron: '#66748a', deck: '#5c5e69', depot: '京局京段' },
};

const WHITE = '#eeece4';
const RED = '#d62f45';
const GOLD = '#dcb765';
const THIN = 'rgba(40, 44, 52, 0.45)';
const DARK = '#23272c';

/** The edge of the mask up the front, as (a, y), and on over the top, as (d, a). */
const MASK: Point[] = [[0, 8.4], [1.67, 8.52], [3.3, 8.87], [4.2, 9.1], [5.4, 9.55], [6.3, 10.05], [6.95, 10.45], [7.38, 11], [7.55, 11.9], [7.62, 12.8], [7.65, 14], [7.65, 16], [7.65, 18], [7.65, 20], [7.65, 21.8]];
const CROWN: Point[] = [[4.8, 7.65], [5.4, 7.65], [6.2, 7.65], [7, 7.65], [8, 7.62], [9, 7.6], [10, 7.67], [11, 7.75], [12, 7.9], [12.6, 8], [13.2, 8.13]];
const maskEdge = (): { a: number; d: number; y: number }[] => [...MASK.map(([a, y]) => ({ a, y, d: depth(a, y) })), ...CROWN.map(([d, a]) => ({ a, d, y: rise(d, a) }))];

/** Half the outline of the front drawn on both sides. */
const twice = (draw: (s: 1 | -1) => void): void => { draw(1); draw(-1); };
const mirrored = (points: readonly Point[], s: number): Point[] => points.map(([a, y]) => [s * a, y]);
/** An outline that is the same on both sides, given from its lowest point on the middle up the right side. */
const both = (right: readonly Point[]): Point[] => [...right, ...mirrored(right, -1).reverse()];

function face(pen: FacePen, p: Look): void {
  const w = BROAD;
  const seam = shade(p.mask, 0.45);
  pen.fill(-w, w, LOW, HIGH, p.blue);
  pen.poly(both([...maskEdge().map(({ a, y }): Point => [a, y]), [8.2, 27.8], [8.2, HIGH]]), p.mask);
  pen.fill(-w, w, LOW, SILL, p.band);
  pen.modelling(0.08);
  // the windscreens lie in one frame, under a moulding
  const frame: Point[] = [[7.53, 16.89], [7.43, 22.41]];
  pen.poly(both(frame), shade(p.mask, 0.82));
  pen.line([...both(frame), frame[0]], 0.1, seam);
  pen.fill(-7.35, 7.35, 22.2, 22.4, seam);
  // the hatch below them, with the wire mesh in it
  pen.line(both([[3.15, 9.45], [3.1, 15.15]]), 0.09, seam);
  pen.line([[-3.15, 9.45], [3.15, 9.45]], 0.09, shade(p.mask, 1.5));
  twice((s) => {
    glass(pen, mirrored([[6.95, 21.94], [6.55, 17.69], [0.23, 17.35], [0.24, 21.92]], s), 0.12, seam, 0.06);
    pen.poly(mirrored([[6.65, 15.17], [5.07, 14.89], [4.6, 11.95], [6.15, 12.15]], s), '#1f2328');
    pen.poly(mirrored([[6.4, 14.92], [5.25, 14.7], [4.85, 12.18], [5.97, 12.33]], s), '#a9aca6');
    // slits in front of the horns
    for (let i = 0; i < 13; i++) {
      const y = 27 - i * 0.131;
      pen.line(mirrored([[read([[25.43, 3], [26.2, 2.95], [27, 2.55]], y), y], [read([[25.43, 4.35], [26.2, 4.35], [27, 3.75]], y), y]], s), 0.07, DARK);
    }
    pen.quiet(s > 0 ? 2.5 : -4.4, s > 0 ? 4.4 : -2.5, 25.35, 27.1);
    pen.text('400V交流供电插座', s * 6.5, 6.72, 0.32, WHITE, 2.1, 'hei');
    pen.text(s > 0 ? '电空插座' : '集控插座', s * 6.55, 9.1, 0.28, shade(WHITE, 0.8), 1.05, 'hei');
  });
  mesh(pen);
  pen.disc(0, LAMP.y, LAMP.r + 0.17, seam);
  for (const [words, a, y] of [['总风管', 2.5, 6.65], ['总风管', -4.2, 6.65], ['列车管', -2.2, 6.05]] as const) pen.text(words, -a, y, 0.32, WHITE, 0.8, 'hei');
}

/** Bars of bright metal in a frame that comes to a point below, round a small badge. */
function mesh(pen: FacePen): void {
  const [metal, high, foot] = ['#cdc6b8', 13.05, (a: number): number => read([[0, 11.02], [2.58, 11.47]], Math.abs(a))];
  const half = (y: number): number => read([[11.47, 2.58], [high, 2.87]], y);
  pen.poly(both([[0, foot(0)], [2.58, 11.47], [2.87, high]]), metal);
  pen.poly(both([[0, foot(0) + 0.16], [2.42, 11.6], [2.68, high - 0.16]]), DARK);
  for (let i = 1; i < 9; i++) {
    const y = (a: number): number => high - ((high - foot(a)) * i) / 9;
    pen.line([[-half(y(2.6)), y(2.6)], [0, y(0)], [half(y(2.6)), y(2.6)]], 0.075, metal);
  }
  for (const a of [-2, -1.35, -0.65, 0.65, 1.35, 2]) pen.line([[a, foot(a)], [a, high]], 0.05, metal);
  pen.disc(0, 12, 0.42, metal);
  pen.disc(0, 12, 0.3, '#8f8776');
  pen.quiet(-2.95, 2.95, 10.95, 13.1);
}

/** A curve through all of the points. */
function smooth(points: readonly Point[]): Point[] {
  const curve = new THREE.CatmullRomCurve3(points.map(([x, y]) => new THREE.Vector3(x, y)), false, 'centripetal');
  return curve.getPoints(points.length * 5).map(({ x, y }): Point => [x, y]);
}

/** Height of the gutter over the sides. */
const GUTTER = 22.86;
/** Lines on the sides as (d, y): where the blue of the head ends, both edges of the red stripe, the upper edge of the dark band, and where the blue of the engine room begins. */
const HEAD: Point[] = [[5.86, SILL], [6.3, 8.8], [6.86, 10.45], [7.6, 12.3], [8.86, 14.18], [9.95, 15.86], [11.6, 17.73], [13.77, 19.95], [16.14, 21.9], [17.77, 23.32], [19.3, 24.1], [21.4, 25.15], [23.9, 25.88], [25.96, 26.3], [27.8, 26.5], [30.3, 26.6], [33, 26.67]];
const STRIPE_FRONT: Point[] = [[16.27, 21.44], [14.05, 19.68], [11.6, 17.14], [9.95, 15.14], [8.86, 13.4], [7.95, 11.95], [7.23, 10.27], [6.77, 8.77]];
const STRIPE_REAR: Point[] = [[6.86, 9.1], [7.4, 10], [8.32, 11.64], [9.6, 13.45], [11.6, 16.1], [12.77, 17.45], [14.05, 19.05], [15.23, 20.1]];
const BAND: Point[] = [[6.12, SILL], [6.4, 7.64], [7.05, 8.32], [8.14, 9.05], [9.14, 9.73], [10.4, 10.02], [11.6, 10.06]];
const ROOM: Point[] = [[28.15, GUTTER], [26.8, 21.7], [25.33, 20.25], [24.5, 18.8], [23.98, 17.96], [23.63, 17.25]];
/** The dark patch round the window of the cab, and that window. */
const PATCH: Point[] = [[16.05, 22.52], [7.86, 22.52], [7.05, 22.05], [6.5, 21.14], [5.5, 19.59], [4.41, 17.82], [3.73, 16.41], [3.75, 15.72], [4.59, 15.36], [7.05, 15.86], [9.77, 16.41], [11.05, 18], [12.77, 19.73], [14.14, 21], [15.2, 21.82]];
const PANE: Point[] = [[9.05, 21.45], [7.77, 21.44], [6.86, 20.95], [5.95, 19.9], [5.05, 18.45], [4.68, 17.55], [4.73, 16.64], [5.3, 16.36], [6.14, 16.53], [8.9, 17.05]];

/** Heights of the thin lines along the sides, and of the edge of the white on the shoulder. */
const LINE = { high: 17.25, blue: 16.72, low: 16.22, white: 26.67, dark: 27.03 };

function side(pen: SidePen, p: Look, number: number): void {
  const at = (d: number): number => BACK - d;
  const place = (points: readonly Point[]): Point[] => points.map(([d, y]) => [at(d), y]);
  const fill = (d0: number, d1: number, y0: number, y1: number, color: string): void => pen.fill(at(d1), at(d0), y0, y1, color);
  const seam = shade(p.band, 0.6);
  // the white, the blue round the head and along the roof, the red stripe
  pen.fill(0, LENGTH, LOW, HIGH, p.white);
  pen.poly(place([...smooth(HEAD), [BACK, LINE.white], [BACK, HIGH], [-1, HIGH], [-1, LOW], [5.86, LOW]]), p.blue);
  pen.poly(place([...smooth(ROOM), [BACK, LINE.high], [BACK, GUTTER]]), p.blue);
  pen.poly(place([[23.37, LINE.blue], [BACK, LINE.blue], [BACK, LINE.low], [23.2, LINE.low]]), p.blue);
  pen.poly(place([...smooth(STRIPE_FRONT), ...smooth(STRIPE_REAR)]), RED);
  pen.poly(place([[-1, SILL], ...smooth(BAND), [BACK, 10.06], [BACK, LOW], [-1, LOW]]), p.band);
  // over the top of the head comes the mask, and behind it the dirt of the deck
  pen.poly(place([...maskEdge().map(({ d, y }): Point => [d, y]), [13.8, 27.7], [13.8, HIGH], [-1, HIGH], [-1, 8.4]]), p.mask);
  pen.poly(place([[13.8, 27.6], [18, LINE.dark], [BACK, LINE.dark], [BACK, HIGH], [13.8, HIGH]]), '#565f74');
  pen.quiet(at(BACK), at(20), LINE.dark - 0.15, HIGH);
  pen.modelling(0.08);
  pen.quiet(at(BACK), at(23), LINE.low - 0.1, LINE.high + 0.1);
  // the gutter, which begins as a flat strip over the door of the cab
  pen.line(place([[13.95, GUTTER], [BACK, GUTTER]]), 0.09, '#5b5f63');
  pen.line(place([[17.6, 23.2], [BACK, 23.2]]), 0.06, shade(p.white, 0.8));
  pen.line(place([[9.4, 22.95], [9.4, 23.2], [14, 23.2], [14, 22.95], [9.4, 22.95]]), 0.09, shade(p.blue, 0.45));
  // the cab
  pen.poly(place(smooth(PATCH)), p.mask);
  glass(pen, place(PANE), 0.3, '#22262b', 0.16);
  pen.line(place([[6, 20], [6, 16.5]]), 0.2, '#6c7178');
  pen.line(place([[6.1, 17.05], [6.9, 17.75], [8.5, 17.85], [8.55, 17.05]]), 0.1, '#7d838a');
  const door = eased(place([[9.6, 11.8], [9.6, 22.43], [12.79, 22.43], [12.79, 11.8]]), 0.7);
  pen.line([...door, door[0]], 0.1, THIN);
  pen.round(at(12.5), at(10.05), 8.85, 9.95, 0.5, '#9c9688');
  pen.round(at(12.42), at(10.13), 9, 9.9, 0.45, '#1f2327');
  plate(pen, at(pen.far ? 4 : 8), at(pen.far ? 8 : 4), number, p.blue);
  // the engine room: blinds that are shut in front of the resistors, and open ones to the coolers behind
  for (const [a, b, open] of [[22.9, 32.3, 0.2], [44.6, 54.05, 0.2], [88.55, 95.8, 0.5], [97.25, 104.45, 0.5], [105.94, 113.1, 0.5], [114.48, 123.96, 0.5]]) grille(pen, at(b), at(a), 11.55, 21.95, 21, open);
  const windows = pen.far ? [[17.7, 21.45], [39.5, 43.2], [61.3, 65]] : [[17.7, 21.45], [39.5, 43.2], [77.35, 81.15]];
  for (const [a, b] of windows) pen.pane(at(b) + 0.2, at(a) - 0.2, 18, 21.55, 0.55, '#33373a', 0.2);
  for (const [a, b] of pen.far ? [[69.35, 72.3], [78.35, 81.25]] : [[58.73, 61.6], [66.8, 69.8]]) {
    fill(a, b, 19, 21.88, shade(p.blue, 0.6));
    fill(a + 0.15, b - 0.15, 19.12, 21.76, '#3d3a37');
    fill((a + b) / 2 - 0.1, (a + b) / 2 + 0.1, 19.12, 21.76, '#5b5650');
  }
  crest(pen, at(pen.far ? 75.2 : 64.1), 19.97, 1.117, WHITE);
  pen.line(circle(at(59.15), 12.65, 0.95), 0.1, shade(p.white, 0.72));
  if (pen.far) {
    const rear = eased(place([[125.8, 12], [125.8, 22.2], [129.4, 22.2], [129.4, 12]]), 0.8);
    pen.line([...rear, rear[0]], 0.1, THIN);
    pen.round(at(129.3), at(126.6), 9, 9.9, 0.45, '#1f2327');
  }
  lettering(pen, p, at, fill, seam);
  // vents in the shoulder
  slotted(pen, at(86.95), at(84.6), 23.3, 26.25, 7, 0.28, p.white, '#4a4d50');
  if (!pen.far) slotted(pen, at(130.1), at(124.75), 23.25, 26.9, 7, 0.68, shade(p.white, 0.75), '#26292d');
}

const circle = (x: number, y: number, r: number): Point[] => Array.from({ length: 25 }, (_, i) => [x + r * Math.cos((i * Math.PI) / 12), y + r * Math.sin((i * Math.PI) / 12)]);

/** Slats in a frame: `gap` is how much of each of them is a dark hole. */
function slotted(pen: SidePen, x0: number, x1: number, y0: number, y1: number, count: number, gap: number, slat: string, hole: string): void {
  pen.fill(x0, x1, y0, y1, slat);
  const pitch = (y1 - y0) / count;
  for (let i = 0; i < count; i++) pen.fill(x0 + 0.15, x1 - 0.15, y0 + (i + 1 - gap) * pitch, y0 + (i + 1) * pitch, hole);
  pen.quiet(x0, x1, y0, y1);
  pen.seam(x0, x1, y0, y1, shade(slat, 0.55), 0.1);
}

/** The class with its small number, and the number of the engine, from the viewer's left to the right. */
function plate(pen: SidePen, from: number, to: number, number: number, blue: string): void {
  const x = (t: number): number => from + (to - from) * t;
  pen.fill(from, to, 13.6, 14.55, shade(blue, 0.62));
  pen.text('DF', x(0.14), 14.07, 1.02, WHITE, 0.95, 'hei');
  pen.text('11G', x(0.37), 13.92, 0.6, WHITE, 0.8, 'hei');
  pen.text(String(number).padStart(4, '0'), x(0.73), 14.07, 1.02, WHITE, 2, 'hei');
}

/** What is written on the dark band, the plate of the works, and the box beside the name of the depot. */
function lettering(pen: SidePen, p: Look, at: (d: number) => number, fill: (d0: number, d1: number, y0: number, y1: number, color: string) => void, seam: string): void {
  fill(16.1, 19.7, 8.4, 9.9, '#6d4d31');
  fill(16.2, 19.6, 8.5, 9.8, '#a97c50');
  pen.text('戚墅堰机车车辆厂', at(17.9), 9.38, 0.42, '#5a3f28', 2.9, 'hei');
  pen.text('2003', at(17.9), 8.86, 0.42, '#5a3f28', undefined, 'hei');
  pen.text('最大速度170km/h', at(pen.far ? 22.3 : 22.15), 8.15, 0.5, GOLD, 3.5, 'hei');
  if (pen.far) for (const [words, d, long] of [['充电插座', 17.05, 1.3], ['220V外电源插座', 19.2, 2.3]] as const) pen.text(words, at(d), 8.07, 0.3, WHITE, long, 'hei');
  pen.text(p.depot, at(pen.far ? 75.05 : 63.9), 9.3, 0.95, GOLD, 4, 'song');
  const box = pen.far ? 62.6 : 69;
  fill(box - 0.82, box + 0.82, 8.4, 10, seam);
  fill(box - 0.72, box + 0.72, 8.5, 9.9, '#a08d62');
  hoisting(pen, at(PIVOTS[0] - 0.2), at(PIVOTS[0] - 3.1), GOLD);
  hoisting(pen, at(PIVOTS[1] - 0.2), at(PIVOTS[1] + 2.9), GOLD);
  pen.text('救援吊座', at(7.5), 7.92, 0.3, GOLD, 1.1, 'hei');
  if (!pen.far) pen.text('机车吊座', at(8.75), 7.92, 0.3, GOLD, 1.1, 'hei');
  pen.text('吊车处', at(130.8), 7.95, 0.3, GOLD, 2.1, 'hei');
  pen.line(circle(at(130.5), 9.15, 0.5).slice(0, 13), 0.09, shade(p.band, 1.5));
}

/** The wall at the rear, as it is seen from behind: the colours of the sides run round its corners as far as the bellows. */
function end(pen: FacePen, p: Look): void {
  const w = HALF_WIDE;
  pen.fill(-w, w, pen.low, pen.high, shade(p.band, 0.62));
  for (const [a, b] of [[-w, -8.1], [6.9, w]]) {
    pen.fill(a, b, 10.06, LINE.white, p.white);
    pen.fill(a, b, LINE.high, 23.1, p.blue);
    pen.fill(a, b, LINE.low, LINE.blue, p.blue);
    pen.fill(a, b, LINE.white, pen.high, shade(p.blue, 0.8));
    pen.fill(a, b, pen.low, 10.06, p.band);
  }
  pen.quiet(-w, w, LINE.low - 0.1, LINE.high + 0.1);
  for (const y of [12.6, 11.1]) pen.text('重联插座', -9.2, y, 0.34, '#4c4f50', 1.4, 'hei');
}

// ---------------------------------------------------------------------------
// What stands out from it

const HALF_WIDE = 10.325;
/** The lamp under its cover on top of the head, and the pairs beside the hatch. */
const LAMP = { y: 26.2, r: 1.18 };
const LOWER = { white: [5.5, 12.75], red: [5.75, 14.25] } as const;

/** The cover of the big lamp, which follows the round of the head. */
function cover(r: number, off: number): THREE.BufferGeometry {
  const ring = (q: number): Spot[] => Array.from({ length: 25 }, (_, i): Spot => {
    const t = (i * Math.PI) / 12;
    return on(q * Math.cos(t), LAMP.y + q * Math.sin(t), off);
  });
  return loft([1, 0.7, 0.35, 0].map((q) => ring(q * r)), 1);
}

/** What stands on the front: wipers, the frames of the lamps, the cocks on the chin, rails beside the doors. */
function fittings(kit: Car): void {
  const iron = paint('#c3baa8', 'bare');
  twice((s) => {
    const wire = (from: Point, to: Point, off: number, thick: number) => bar(on(s * from[0], from[1], 0.12), on(s * to[0], to[1], off), thick);
    kit.add(M.grille, wire([6.1, 16.45], [2.8, 17.25], 0.3, 0.13), wire([0.6, 17.35], [4.7, 17.1], 0.25, 0.17), rod(0.22, 0.3, 'x', ...on(s * 6.1, 16.45, 0.1), 10));
    // rails beside the door, held by a foot at either end, and its handle
    for (const d of s < 0 ? [9.5, 13.55, 126.8, 130.8] : [9.5, 13.55]) {
      const lean = d < 20 ? 0.35 : -0.35;
      kit.add(iron, ...pipe(0.17, [X(d - lean), 21.75, s * 10.3], [X(d - lean * 0.6), 21.85, s * 10.6], [X(d), 21.45, s * 10.65], [X(d), 9.5, s * 10.65], [X(d - lean * 0.6), 9.15, s * 10.6], [X(d - lean), 9.2, s * 10.3]));
    }
    kit.add(iron, box(0.3, 1, 0.14, X(10.25), 13.2, s * 10.33), box(0.28, 0.7, 0.14, X(10.05), 18.6, s * 10.3));
  });
  // a socket for the cables on either cheek, only one of them with a bright handle
  kit.add(paint('#33383f'), box(0.7, 0.62, 0.72, ...on(6.4, 9.75, 0.05)), box(0.7, 0.62, 0.55, ...on(-6.8, 9.75, 0.05)));
  kit.add(paint('#c9cdca', 'bare'), bar(on(6.2, 9.65, 0.6), on(5.6, 9.62, 0.55), 0.13));
}

/** The aerials, the horn and what else stands on the head just before the deck. */
function hoodGear(kit: Car): void {
  const dark = paint('#45464a');
  const blade = (a: number): void => {
    const [x, y, z] = top(11.7, a);
    kit.add(dark, box(0.95, 0.72, 0.16, x, y + 0.2, z - 0.36), box(0.95, 0.72, 0.16, x, y + 0.2, z + 0.36), box(1.05, 0.12, 0.95, x, y + 0.6, z));
    kit.add(dark, prism([[z + 0.32, y + 0.6], [z + 0.29, y + 1.45], [z + 0.12, y + 1.6], [z - 0.12, y + 1.6], [z - 0.29, y + 1.45], [z - 0.32, y + 0.6]], x - 0.2, x + 0.16));
  };
  blade(4.45);
  blade(-4.4);
  // a box with a round top, a relay with a knob, the horn on its four legs, two low boxes
  kit.add(dark, box(1.5, 0.7, 0.95, X(12.15), 28.85, 1.3), slabUp([[-0.6, 29.2], [0.6, 29.2], [0.55, 29.8], [0.4, 29.93], [-0.4, 29.93], [-0.55, 29.8]], 0.34, 1.3).translate(X(12.15), 0, 0));
  const [x, y] = top(11.55, -0.05);
  kit.add(dark, box(0.75, 0.85, 0.9, x, y + 0.3, -0.05), box(0.4, 0.2, 0.55, x, y + 0.78, -0.05), rod(0.15, 0.2, 'y', x, y + 0.93, -0.05, 8));
  kit.add(dark, rod(0.24, 1.5, 'x', X(12.35), 29.3, -1.65, 14, 0.6), rod(0.6, 0.2, 'x', X(11.5), 29.3, -1.65, 14));
  for (const [d, a] of [[11.7, -1.15], [11.7, -2.15], [12.9, -1.3], [12.9, -2]]) kit.add(dark, box(0.28, 1, 0.22, X(d), 28.75, a));
  kit.add(dark, box(0.8, 0.55, 0.95, ...top(12.5, -2.9, 0.2)), box(0.7, 0.45, 0.8, ...top(12.9, -3.9, 0.15)));
  kit.add(dark, ...pipe(0.12, top(11.9, -4.9, 0.5), top(12.3, -5.4, 0.55), top(12.9, -5.6, 0.45), top(13.3, -5.6, 0.1)));
}

/** The apron under the beam, which leans forwards down to its foot, with slots for snow and wind and a bar under it. */
function apron(kit: Car, p: Look): void {
  const foot: Point[] = [[0, 0.62], [2, 0.66], [4, 0.74], [5.6, 0.86], [6.6, 1], [7.27, 1.27], [7.93, 1.88], [8.26, 2.5], [8.47, 3.1], [8.6, 3.8], [8.63, 4.7]];
  const brow: Point[] = [[0, 1.85], [2, 1.87], [4, 1.93], [6, 2.05], [7.3, 2.2], [8, 2.42], [8.75, 2.85], [9.25, 3.4], [9.6, 4.1], [9.8, 4.9], [9.85, 6.2]];
  const row = (points: Point[], y: number, off = 0): Spot[] => [...points].reverse().map(([a, d]): Spot => [X(d + off), y, a]).concat(points.slice(1).map(([a, d]): Spot => [X(d + off), y, -a]));
  const coat = paint(p.apron);
  // rows go from the back of the foot up the front to the beam behind it
  const turned = (rows: Spot[][]): Spot[][] => rows.map((r) => r.reverse());
  kit.add(coat, loft(turned([row(foot, 1.6, 0.6), row(foot, 1.45), row(brow, 4.25), row(brow, 4.5, 0.75)]), 0.5));
  kit.add(paint(shade(p.apron, 0.6)), loft(turned([row(brow, 4.4, 0.8), row(foot, 1.6, 0.6)]), 0.5));
  const lean = Math.atan2(1.23, 2.8);
  for (const [a, high] of [[0.66, 3.8], [1.92, 3.7], [3.32, 3.5], [4.9, 3.35]]) {
    twice((s) => {
      const mid = (high + 1.75) / 2;
      const back = read(brow, a) + ((read(foot, a) - read(brow, a)) * (4.25 - mid)) / 2.8;
      const slot = prism(rounded(-0.28, 0.28, 1.75 - mid, high - mid, 0.28), -0.06, 0.06).rotateZ(lean);
      kit.add(M.grille, slot.translate(X(back) + 0.03, mid, s * a));
    });
  }
  kit.add(paint('#6d675d'), box(0.5, 0.28, 13, X(1.1), 1.02, 0), box(0.5, 0.7, 1.2, X(1.6), 1.3, 5.6), box(0.5, 0.7, 1.2, X(1.6), 1.3, -5.6));
}

/** The coupler, the hoses and their cocks, the sockets for the current to the train, and the lever. */
function couplings(kit: Car): void {
  const [iron, brass, red, pale] = [paint('#55504b'), paint('#b79a63'), paint('#b8342f'), paint('#b9bdbd')];
  const wall = X(2.35);
  kit.add(iron, box(1.7, 0.5, 3.7, wall + 0.6, 6.92, 0), box(1.5, 2.2, 0.5, wall + 0.5, 5.6, 1.5), box(1.5, 2.2, 0.5, wall + 0.5, 5.6, -1.5));
  janney(kit, HALF + 0.3, 5.6);
  twice((s) => {
    for (const a of [5.5, 7.45]) {
      const x = X(depth(a, SILL));
      kit.add(M.black, rod(0.6, 0.5, 'x', x + 0.1, 5.85, s * a, 16));
      kit.add(pale, rod(0.47, 0.95, 'x', x + 0.5, 5.85, s * a, 18), bar([x + 1, 5.7, s * a - 0.75], [x + 1, 5.7, s * a + 0.75], 0.16));
      for (const side of [-0.75, 0.75]) kit.add(paint('#c9cdca', 'bare'), bar([x + 1, 5.7, s * a + side], [x + 1.15, 4.4, s * a + side], 0.12));
      kit.add(paint('#c9cdca', 'bare'), bar([x + 1.15, 4.4, s * a - 0.75], [x + 1.15, 4.4, s * a + 0.75], 0.12));
    }
  });
  for (const [a, y, foot] of [[3.25, 6.4, 3.7], [-3.75, 6.4, -3.75]]) {
    kit.add(M.black, box(0.7, 0.4, 0.5, wall + 0.2, 6.75, a), ...hose([wall + 0.75, 6, a], [wall + 1.5, 4.4, a], [wall + 1.45, 2.9, foot], 0.26));
    kit.add(brass, bar([wall + 0.4, y, a], [wall + 0.8, 5.9, a], 0.42), bar([wall + 1.45, 2.95, foot], [wall + 1.35, 2.15, foot], 0.34));
    kit.add(red, bar([wall + 0.5, 6.75, a + 0.35], [wall + 0.7, 6.5, a + 0.95], 0.13));
  }
  kit.add(brass, bar([wall + 0.3, 5.5, -2.65], [wall + 0.8, 5, -2.65], 0.5)).add(red, bar([wall + 0.5, 5.6, -3.1], [wall + 0.6, 4.95, -3.5], 0.13));
  kit.add(M.black, ...hose([wall + 0.8, 5, -2.65], [wall + 1.4, 2.7, -2.6], [wall + 1.6, 2.1, -0.9], 0.42));
  kit.add(M.steel, ...pipe(0.13, [wall + 1.4, 3.8, 0.8], [wall + 1.1, 4.3, 3.4], [X(2), 4.35, 6], [X(2.4), 4.3, 8.8], [X(2.4), 3.2, 8.9]));
}

/** Where the two chargers breathe out through the roof. */
const EXHAUSTS = [59.4, 79.4].map(X);

/** Blinds up the shoulder in front of the resistors, in the colours that the shoulder has there under the soot. */
function blinds(p: Look, long: number): HTMLCanvasElement {
  const pen = new FacePen(long / 2, 0, SLOPE, 16);
  const pitch = SLOPE / 14;
  // the height above the rail that a point up the slope has
  const high = (t: number): number => read([[0, 23.3], [1.03, 24.2], [2.07, 25.15], [3.1, 26.05], [4.13, 26.85], [5.17, 27.58], [6.2, 28.2]], t);
  const [white, blue, black] = [p.white, p.blue, p.deck].map((c, i) => shade(c, [0.92, 0.5, 0.95][i]));
  pen.fill(-long / 2, long / 2, 0, SLOPE, '#26292d');
  for (let i = 0; i < 14; i++) {
    const y = high((i + 0.5) * pitch);
    pen.fill(-long / 2, long / 2, (i + 0.05) * pitch, (i + 0.5) * pitch, y < 25.6 ? white : y < LINE.white ? shade(white, 0.72) : y < LINE.dark ? blue : black);
  }
  pen.quiet(-long / 2, long / 2, 0, SLOPE);
  return pen.canvas;
}

/** A cooler in an opening of the deck: a frame that follows the round of the roof, and in it four rows of blades on either side of the middle. They lie shut like a sheet, or while the fan is running they are all turned to the left by the same angle. */
function cooler(kit: Car, p: Look, [d0, d1]: Point, half: number, bays: number, running: boolean): void {
  const [frame, metal] = [paint(shade(p.deck, 0.72)), '#a4a7a8'];
  const [x0, x1] = [X(d1), X(d0)];
  const rim: Point[] = [[half + 1.2, LIP], [half + 1.2, 28.2], [half + 0.9, 28.45], [half + 0.3, 28.72], [half + 0.1, 28.72], [half + 0.1, LIP]];
  kit.add(frame, prism(rim, x0, x1), prism(mirrored(rim, -1).reverse(), x0, x1), box(x1 - x0, 0.1, half * 2, (x0 + x1) / 2, 28.3, 0));
  const rib = (x: number): THREE.BufferGeometry => prism(whole([[half + 0.2, 28], ...[1, 0.66, 0.33, 0].map((t): Point => [t * (half + 0.2), deckAt(t * half) + 0.1])]), x - 0.15, x + 0.15);
  const [bay, pitch] = [(x1 - x0) / bays, half / 4];
  kit.add(frame, ...Array.from({ length: bays + 1 }, (_, i) => rib(x0 + i * bay)));
  const pen = new FacePen(bay / 2, -half, half, 12);
  pen.fill(-bay / 2, bay / 2, -half, half, metal);
  for (let i = -3; i < 4; i++) pen.fill(-bay / 2, bay / 2, i * pitch - 0.05, i * pitch + 0.05, shade(metal, 0.5));
  pen.quiet(-bay / 2, bay / 2, -half, half);
  for (let k = 0; k < bays; k++) {
    const from = x0 + k * bay;
    if (!running) kit.paste(pen.canvas, loft([from + 0.15, from + bay - 0.15].map((x) => Array.from({ length: 17 }, (_, i): Spot => [x, deckAt(half * (1 - i / 8)) + 0.06, half * (1 - i / 8)])), 1));
    else for (let i = -3.5; i < 4; i++) {
      const lean = Math.atan((deckAt((i - 0.5) * pitch) - deckAt((i + 0.5) * pitch)) / pitch) - 0.42;
      kit.add(paint(shade(metal, 0.7)), box(bay - 0.45, 0.09, pitch, 0, 0, 0).rotateX(lean).translate(from + bay / 2, deckAt(i * pitch) + 0.1, i * pitch));
    }
  }
  twice((s) => { for (const t of [0.12, 0.37, 0.63, 0.88]) kit.add(M.steel, loop(x0 + t * (x1 - x0), 28.15, s * (half + 1.3), 0.25)); });
}

function roofGear(kit: Car, p: Look): void {
  const [coat, dark] = [paint(p.deck), paint(shade(p.deck, 0.72))];
  const over = (d0: number, d1: number, make: (x0: number, x1: number) => THREE.BufferGeometry): THREE.BufferGeometry => make(X(d1), X(d0));
  kit.add(coat, ...[[13.5, 55.55], [55.75, 88.4], [112.4, 113.9], [121.1, 134.15]].map(([a, b]) => over(a, b, deck)));
  // over the fans it is open but for a ledge at either edge
  for (const [a, b] of [[88.4, 112.4], [113.9, 121.1]]) {
    kit.add(coat, box(b - a, 0.1, 15.9, X((a + b) / 2), LIP, 0));
    twice((s) => { kit.add(coat, box(b - a, 0.35, 0.25, X((a + b) / 2), 27.78, s * 8.02)); });
  }
  cooler(kit, p, [89.7, 101.2], 5, 2, true);
  cooler(kit, p, [101.7, 112.3], 5, 2, false);
  cooler(kit, p, [114.2, 120.9], 4, 1, false);
  resistors(kit, coat, X(46.5), X(33.2), blinds(p, 12.8), paint(shade(p.white, 0.9)), [X(46.45), X(39.85), X(33.45)]);
  kit.add(coat, slope(X(46.5), X(52.4), 4.9), slope(X(33.2), X(26.6), 4.95));
  tub(kit, EXHAUSTS[0], 8.8);
  covers(kit, coat, ...([[75.7, 81], [69.9, 74.9], [64.1, 69.2], [58.3, 63.4]] as Point[]).map(([a, b]): Point => [X(b), X(a)]));
  for (const x of EXHAUSTS) outlets(kit, x, paint('#c58645'));
  ridge(kit, X(75.3), X(61.8), [75.3, 69.55, 63.75].map(X));
  kit.add(dark, box(1.9, 0.95, 1.3, X(82.65), deckAt(3.7) + 0.4, 3.75));
  // the round cover over the pipe of the boiler
  kit.add(paint('#7a6350'), rod(1.85, 0.85, 'y', X(124.9), 29.85, -1.3, 20, 2.55));
  kit.add(paint('#66625e'), rod(1.6, 0.5, 'y', X(124.9), 29.25, -1.3, 16), rod(2.55, 0.3, 'y', X(124.9), 30.42, -1.3, 20, 1.6));
  const at = (...places: Point[]): Point[] => places.map(([d, a]) => [X(d), a]);
  handles(kit, at([16.4, 4.7], [30.4, 5.2], [55.1, 4.8], [63.2, 1.75], [74.3, 1.75], [83.2, 4.8], [87.1, 4.8], [123.6, 4.7]), at([34.2, 1.95], [45.9, 1.95]));
  // a rail across the rear end
  const rail = Array.from({ length: 13 }, (_, i): Spot => [X(132.5), deckAt(-7.6 + (i * 15.2) / 12) + 0.55, -7.6 + (i * 15.2) / 12]);
  kit.add(M.steel, ...pipe(0.13, [X(132.5), deckAt(7.9), -7.9], ...rail, [X(132.5), deckAt(7.9), 7.9]), ...[1, 3, 5, 7, 9, 11].map((i) => box(0.12, 0.55, 0.12, rail[i][0], rail[i][1] - 0.27, rail[i][2])));
}

const TANK: Omit<Tank, 'coat'> = { long: 22.8, foot: 1.9, low: 3.3, high: 7.5, top: 7.78, doors: [[0.005, 0.145], [0.152, 0.297], [0.305, 0.45], [0.695, 0.84], [0.845, 0.99]], gauge: [0.633, 1.85], hole: [0.523, 1.94], lid: '#80756a', dial: true, words: false };

/** Between the trucks: the tank, and behind it two tanks for air across the engine; steps below the doors, and the feet by which it is lifted. */
function underfloor(kit: Car, p: Look): void {
  const [coat, steps] = [shade(p.band, 0.85), paint('#8d7c5e')];
  twice((s) => {
    tank(kit, { ...TANK, coat }, X(66.1), s);
    for (const d of [78.5, 82.1]) airTank(kit, paint(coat), X(d), 4.88, 1.75, s);
    for (const d of s < 0 ? [11.6, 128] : [11.6]) {
      kit.add(steps, box(2.35, 0.24, 1, X(d), 5.8, s * 9.65), box(2, 0.24, 1, X(d), 2.85, s * 9.65));
      for (const side of [-1, 1]) {
        const strip: Point[] = [[0.93, 2.6], [1.1, 2.6], [1.25, 5.8], [1.35, 7.6], [1.18, 7.6], [1.08, 5.8]];
        kit.add(steps, slabUp(side > 0 ? strip : mirrored(strip, -1).reverse(), 0.25, s * 9.9).translate(X(d), 0, 0));
      }
    }
    // at the rear the sides come down behind the last wheel
    kit.add(paint(p.band), slabUp([[0.04 - HALF, 4.3], [X(134.1), 4.3], [X(131.56), 7.12], [X(128.58), 7.12], [X(127.9), 7.75], [0.04 - HALF, 7.75]], 0.16, s * 10.1));
  });
}

/** The gangway to the other engine, ribbed like a bellows, and what hangs on the wall beside it. */
function rear(kit: Car, p: Look): void {
  const outline = whole([[HALF_WIDE, 4.3], ...END]);
  const pen = new FacePen(HALF_WIDE, 4.3, 28.88, 16);
  end(pen, p);
  kit.paste(pen.canvas, facePolygon(outline, HALF).rotateY(Math.PI));
  // below the floor one can look at it from the other side
  kit.add(M.dark, facePolygon([[-HALF_WIDE, 4.3], [HALF_WIDE, 4.3], [HALF_WIDE, 7.8], [-HALF_WIDE, 7.8]], -HALF + 0.05));
  kit.add(M.black, box(3.45, 19.5, 8, -HALF - 1.72, 15.6, 0), box(3.4, 1.2, 1.1, -HALF - 1.7, 5, 0));
  for (const i of [0, 1, 2, 3]) kit.add(M.grille, box(0.35, 20.1, 8.6, -HALF - 0.4 - i * 0.9, 15.6, 0));
  kit.add(paint(p.blue), ...pipe(0.2, [-HALF, 22.6, 7.65], [-HALF - 0.6, 22.3, 7.65], [-HALF - 0.6, 16.8, 7.65], [-HALF, 16.5, 7.65]));
  for (const y of [15.35, 13.1, 10.55, 8.4]) kit.add(M.steel, ...pipe(0.13, [-HALF, y, 6.6], [-HALF - 0.5, y, 6.6], [-HALF - 0.5, y, 8], [-HALF, y, 8]));
  kit.add(paint('#b9bdbd'), box(0.7, 1.5, 0.9, -HALF - 0.35, 12.3, -8.4), rod(0.46, 0.4, 'x', -HALF - 0.2, 5.98, -8.67, 16));
}

export function df11g(livery: Livery): Car {
  const p = LOOKS[livery.id] ?? LOOKS.blue;
  const number = livery.number ?? 0;
  const body = new Car();
  const front = new FacePen(BROAD, LOW, HIGH, 26);
  face(front, p);
  const [right, left] = [false, true].map((far) => {
    const pen = new SidePen(LENGTH, LOW, HIGH, far, 16);
    side(pen, p, number);
    return pen.canvas;
  });
  papered(body, BODY.map((y) => round(y, line(y))), front.canvas, right, left);
  // the beam below draws in a little towards its foot
  const sill = line(SILL);
  const beam = (y: number): Spot[] => {
    const t = (SILL - y) / (SILL - 4.5);
    return round(y, sill.map(([a, d]): Point => [a * (1 - 0.025 * t), d + 0.35 * t])).map(([x, high, z]): Spot => [x, Math.min(high, SILL), z]);
  };
  papered(body, [4.5, 5.2, 5.9, 6.5, SILL].map(beam), front.canvas, right, left);
  body.add(M.dark, floor(round(SILL, sill), 7.7));
  fittings(body);
  hoodGear(body);
  apron(body, p);
  couplings(body);
  roofGear(body, p);
  underfloor(body, p);
  rear(body, p);
  const kit = trued(body, TRUE);
  const coat = paint(shade(p.band, 0.85));
  hangers(kit, coat, X(PIVOTS[0]), 1);
  hangers(kit, coat, X(PIVOTS[1]), -1);
  // the frame before the first wheels
  kit.add(coat, box(4, 2, 15.4, X(8.4), 6.2, 0), box(2.4, 3.4, 14.4, X(5.6), 3.7, 0), box(3.4, 0.4, 14.8, X(6), 2.1, 0));
  twice((s) => { sandbox(kit, coat, X(12.6), 2.2, s, X(14.75)); sandbox(kit, coat, X(126.2), 2.2, s, X(124.7)); });
  kit.lens('head', cover(LAMP.r, 0.12).scale(1, TRUE.y, TRUE.z));
  twice((s) => {
    for (const [name, [a, y]] of [['head', LOWER.white], ['tail', LOWER.red]] as const) kit.lamp(name, 0.44, X(depth(a, y)) - 0.02, y * TRUE.y, s * a * TRUE.z);
  });
  return kit;
}

/** Where the engine breathes out. */
export const stacks11g = (): Spot[] => EXHAUSTS.map((x) => [x, 30, 0]);
