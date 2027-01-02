import * as THREE from 'three';
import type { Livery } from '../../../../data/trains';
import { bar, box, pipe, rod, shade } from '../../../drawing/build';
import { type Paint, paint } from '../../../drawing/ink';
import { eased } from '../../china/gear';
import { type Place, atEnd, onFace, onSide, papered, tubes, wallOf } from '../../china/modern';
import { Car, FacePen, GASKET, M, type SidePen, bothSides, loft, prism, rounded, slab, slabUp, tapered } from '../../kit';
import { roof } from './ge44iii-roof';
import { belly } from './ge44iii-truck';

/**
 * The Ge 4/4 III for metre gauge, after 644 in plain red, and 647 as it has been since 2019, with the name of its railway in large letters. Its body is made of flat sheets; the corners between them are
 * measured from five photographs, whose cameras were worked out together. d is the distance back from the red plate of the
 * front, a the distance to the right for whoever looks out of that cab; the two ends are alike.
 */

/** From the middle to the plate of a front, and from one of them to the other. */
const PLATE = 51.25;
const L = 2 * PLATE;
/** Heights: the foot of the skirt, the light line over it, the fold in the side, the gutter, the brow over the windscreen, the ridges of the roof. */
const FOOT = 3.7;
const LINE = 8.11;
const FOLD = 13.18;
const GUTTER = 20.23;
const BROW = 21.93;
const RIDGE = 23.81;
/** Half the width below the fold, and how far back the skirt begins at its foot. */
const HALF = 8.95;
const HEEL = 4.4;

type Flat = [number, number];
type Spot = [number, number, number];
type Corner = readonly [d: number, y: number, a: number];
/** The corners of one half of a front: on the gutter and on the brow, and under those on the fold of the side and over the upright plate. */
const EAVE: Corner = [6.03, GUTTER, 8.45];
const TEMPLE: Corner = [5.45, BROW, 7.215];
const CHEEK: Corner = [3.88, FOLD, HALF];
const CHIN: Corner = [0, 11.41, 5.6];
/** Where a ridge of the roof begins, and half the width there. */
const RISE: Corner = [14.14, RIDGE, 5.85];

const RED = '#b5322f';
const PALE = '#dcdad2';
const SKIRT = '#5a626a';
const SILVER = '#b3b8b9';
const DARK = '#33393c';

const COAT = paint(RED);
const SHEET = paint(SKIRT);
const IRON = paint('#34393c');
const PLOUGH = paint('#626869');
const RUBBER = paint('#4b5053');
const CABLE = paint('#8f9493');
const TREAD = paint('#b9bbb5');
const GREY = paint('#969c9a');

const placeAt = (end: 1 | -1): Place => (d, y, a) => [end * (PLATE - d), y, end * a];

// ---------------------------------------------------------------------------
// The drawings

/** Distances on a side read from one of its ends, where `X` tells the place on the sheet. */
const from = (X: (d: number) => number) => ({
  at: (points: readonly Flat[]): Flat[] => points.map(([d, y]) => [X(d), y]),
  span: (d0: number, d1: number): Flat => [Math.min(X(d0), X(d1)), Math.max(X(d0), X(d1))],
});

/** The middles of the light bars between the grilles in the edge of the roof, from one end as far as the middle. */
const BARS = [14.6, 23.72, 32.72, 41.7, 50.62];

/** A side, seen from the outside. Whatever is on it is on the other one as well, turned end for end. */
function side(pen: SidePen, number: string, isNamed: boolean): void {
  pen.fill(0, L, FOOT, LINE, SKIRT);
  pen.fill(0, L, LINE, GUTTER, RED);
  pen.fill(0, L, LINE, 8.6, PALE);
  pen.fill(0, L, GUTTER, RIDGE, SILVER);
  for (const end of [1, -1] as const) cabSide(pen, end);
  pen.fill(L / 2 - 0.15, L / 2 + 0.15, GUTTER, RIDGE, shade(SILVER, 1.14));
  // the door is behind the cab on the left of whoever stands beside the engine
  const X = (d: number): number => (pen.far ? L - d : d);
  door(pen, X);
  marks(pen, X, number);
  if (isNamed) named(pen, X);
}

/** What there is at both ends of a side. */
function cabSide(pen: SidePen, end: 1 | -1): void {
  const { at, span } = from((d) => (end > 0 ? L - d : d));
  pen.poly(eased(at([[6.2, 19.85], [12.1, 19.76], [12.58, 14.13], [5.64, 14.17]]), 0.75), GASKET);
  pen.glazed(eased(at([[6.55, 19.48], [8.94, 19.45], [8.94, 14.52], [6.05, 14.52]]), 0.4), GASKET, 0.1);
  pen.glazed(eased(at([[9.28, 19.44], [11.78, 19.41], [12.19, 14.5], [9.28, 14.5]]), 0.4), GASKET, 0.1);
  pen.seam(...span(4.72, 6.95), 11.4, 13, shade(RED, 0.66), 0.09);
  pen.disc(span(6.6, 6.6)[0], 12.3, 0.12, shade(RED, 0.5));
  pen.fill(...span(13.9, 14.14), GUTTER, RIDGE, shade(SILVER, 1.14));

  const [mesh, lit] = ['#3b3833', '#544f46'];
  for (let i = 1; i < BARS.length; i++) {
    const [d0, d1] = [BARS[i - 1] + 0.2, BARS[i] - 0.2];
    pen.fill(...span(d0 - 0.2, d1 + 0.2), 20.96, 23.27, shade(SILVER, 1.14));
    pen.louvre(...span(d0, d1), 21.12, 23.12, 7, mesh, lit);
    const [x0, x1] = span(d0 + 0.15, d1 - 0.15);
    pen.quiet(x0, x1, 21.25, 23);
    // clips that hold it, along both of its edges
    for (const d of [d0 + 1.1, d1 - 1.3]) for (const y of [20.72, 23.45]) pen.disc(span(d, d)[0], y, 0.13, DARK);
  }

  // round lids, behind which the engine is lifted
  for (const d of [7.25, 35.3]) {
    const [x] = span(d, d);
    pen.disc(x, 6.9, 1.08, shade(SKIRT, 0.42));
    pen.disc(x + 0.06, 6.92, 0.95, shade(SKIRT, 1.12));
    pen.fill(x - 0.45, x + 0.45, 5.72, 5.92, shade(SKIRT, 0.5));
  }
}

/** The door, which leans inwards with the side over the fold, and the steps below it. */
function door(pen: SidePen, X: (d: number) => number): void {
  const { at, span } = from(X);
  pen.fill(...span(15.4, 20.1), LINE, 8.6, RED);
  pen.fill(...span(15.4, 20.1), LINE, 8.42, shade(PALE, 0.88));
  pen.line(at([[15.6, 8.42], [15.62, FOLD], [16.28, 18.4], [16.5, 18.9], [16.95, 19.08], [19.1, 19.08], [19.52, 18.9], [19.7, 18.4], [19.9, FOLD], [19.9, 8.42]]), 0.12, shade(RED, 0.6));
  pen.poly(eased(at([[15.98, 10.2], [16.56, 18.75], [19.08, 18.75], [19.2, 10.2]]), 0.85), GASKET);
  pen.glazed(eased(at([[16.3, 10.5], [16.85, 18.45], [18.8, 18.45], [18.9, 10.5]]), 0.7), GASKET, 0.1);
  pen.fill(...span(18.45, 19.45), 9.4, 9.58, '#c9ccca');
  for (const [d0, d1, y0, y1] of [[16.35, 18.75, 6.3, 7.1], [16, 18.4, 4.3, 5.1]]) {
    pen.round(...span(d0, d1), y0, y1, 0.38, '#25292b');
    pen.fill(...span(d0 + 0.45, d1 - 0.3), y0 + 0.08, y0 + 0.24, '#8e9497');
  }
}

/** What is written on the skirt under the window with the door behind it, and the plate of the makers. */
function marks(pen: SidePen, X: (d: number) => number, number: string): void {
  const { span } = from(X);
  for (const [words, d, wide] of [['Ge 4/4', 10.1, 2.3], [number, 12.42, 1.15]] as const) pen.text(words, X(d), 6.68, 0.92, PALE, wide, 'latin');
  pen.seam(...span(8.95, 9.95), 5.5, 6.05, PALE, 0.06);
  pen.line(Array.from({ length: 17 }, (_, i): Flat => [X(12.84) + 0.3 * Math.cos((i * Math.PI) / 8), 5.78 + 0.3 * Math.sin((i * Math.PI) / 8)]), 0.06, PALE);
  for (const [d0, d1, y] of [[9.15, 9.75, 5.78], [10.4, 11.4, 5.9], [10.4, 11.2, 5.6], [11.6, 12.35, 5.78], [12.7, 12.98, 5.78], [10.3, 11.5, 5.25]]) pen.stripe(...span(d0, d1), y - 0.08, y + 0.08, shade(PALE, 0.86));
  pen.quiet(...span(8.7, 13.4), 5, 6.4);
  pen.fill(...span(25.6, 29.6), 6.7, 7.4, shade(SKIRT, 1.25));
}

/** A shield with its middle at (x, y), and what is on it: each colour with its outline, in halves of its width and height. */
function shield(pen: SidePen | FacePen, x: number, y: number, size: number, field: string, on: readonly (readonly [string, readonly Flat[]])[]): void {
  const place = (points: readonly Flat[]): Flat[] => points.map(([u, v]) => [x + u * size, y + v * size * 1.2]);
  const edge: Flat[] = [[-1, 1], [-1, -0.2], [-0.8, -0.62], [-0.42, -0.88], [0, -1], [0.42, -0.88], [0.8, -0.62], [1, -0.2], [1, 1]];
  pen.poly(place(edge.map(([u, v]): Flat => [u * 1.12, v * 1.1])), '#e9e7e0');
  pen.poly(place(edge), field);
  for (const [colour, points] of on) pen.poly(place(points), colour);
}
const block = (u0: number, u1: number, v0: number, v1: number): Flat[] => [[u0, v0], [u1, v0], [u1, v1], [u0, v1]];

/** The sign of the railway and its name in three languages, and the arms of Grüsch, after which 647 is called. */
function named(pen: SidePen, X: (d: number) => number): void {
  const { at } = from(X);
  const white = '#f1efe8';
  pen.poly(at([[28.5, 14.75], [30.55, 17.25], [41.3, 17.25], [41.3, 16.3], [31.35, 16.3], [30.05, 14.75]]), white);
  pen.poly(at([[37.3, 15.8], [41.3, 15.8], [41.3, 14.75], [37.3, 14.75]]), white);
  pen.poly(at([[25.7, 14.25], [39.6, 14.25], [38.7, 13.15], [25.7, 13.15]]), white);
  pen.text('RhB', X(34), 15.5, 1.9, white, 5, 'latin');
  pen.text('Rhätische Bahn', X(61), 15.1, 4.9, white, 36, 'latin');
  pen.text('Ferrovia retica   Viafier retica', X(61), 10.7, 2.2, white, 36, 'latin');
  shield(pen, X(8.2), 10.6, 0.72, '#e0b43c', [['#3565a8', block(-0.22, 0.22, -0.8, 1)], ['#3565a8', block(-1, 1, 0.05, 0.42)]]);
  pen.text('Grüsch', X(10.7), 10.8, 0.95, white, 3, 'latin');
}

/**
 * The arms of Graubünden on a front, which are those of its three leagues: black
 * beside white, a cross on four fields of blue and gold in which the colours are
 * changed over, and under both the ibex.
 */
function arms(pen: FacePen): void {
  const [black, blue, gold, white] = ['#22262a', '#2f62a8', '#e3b93a', '#f1efe8'];
  // the four fields, and the arms of the cross in each in the colour of the next
  const fields = ([[0, 1, blue, gold], [1, 1, gold, blue], [0, 0, gold, blue], [1, 0, blue, gold]] as const).flatMap(([u, v, own, other]) => {
    const [x, y] = [u * 0.5, v * 0.5];
    const [inner, low] = [u ? x : x + 0.36, v ? y : y + 0.36];
    return [[own, block(x, x + 0.5, y, y + 0.5)], [other, block(inner, inner + 0.14, y + (v ? 0 : 0.14), y + (v ? 0.36 : 0.5))], [other, block(x + (u ? 0 : 0.14), x + (u ? 0.36 : 0.5), low, low + 0.14)]] as const;
  });
  shield(pen, 0.35, 11.4, 0.78, white, [
    [black, block(-1, -0.5, 0, 1)], ...fields,
    [black, block(-1, 1, -0.02, 0.02)], [black, block(-0.02, 0.02, 0, 1)],
    // it climbs, and its horns reach over its back
    [black, [[-0.55, -0.2], [-0.38, -0.1], [-0.25, -0.18], [-0.2, -0.3], [0.1, -0.36], [0.34, -0.46], [0.44, -0.4], [0.42, -0.54], [0.36, -0.7], [0.32, -0.84], [0.2, -0.84], [0.22, -0.7], [0.12, -0.6], [0.02, -0.7], [0.04, -0.88], [-0.08, -0.88], [-0.09, -0.66], [0, -0.55], [-0.2, -0.5], [-0.42, -0.62], [-0.58, -0.56], [-0.56, -0.49], [-0.4, -0.52], [-0.3, -0.43], [-0.55, -0.44], [-0.68, -0.36], [-0.62, -0.3], [-0.5, -0.36], [-0.34, -0.33], [-0.4, -0.24]]],
    [black, [[-0.38, -0.12], [-0.25, -0.05], [0, -0.06], [0.22, -0.16], [0.3, -0.3], [0.17, -0.21], [0, -0.14], [-0.24, -0.15]]],
  ]);
}

/** Half the frame of the windscreen, as (x, y), and the glass in it. */
const FRAME: Flat[] = [[8.42, 13.55], [7.95, 19.72], [6.3, 19.88]];
const GLASS: Flat[] = [[8.2, 13.9], [7.74, 19.42], [6.24, 19.56]];

/** A front, seen from before it. */
function face(pen: FacePen, isNamed: boolean): void {
  const whole = (half: Flat[]): Flat[] => [...half, ...[...half].reverse().map(([x, y]): Flat => [-x, y])];
  pen.fill(-HALF, HALF, LINE, BROW, PALE);
  // the red comes down lower in the middle of the plate
  const bow = [-1, -0.75, -0.5, -0.25, 0, 0.25, 0.5, 0.75, 1].map((t): Flat => [t * CHIN[2], 8.2 + 0.4 * t * t]);
  pen.poly([[-HALF, BROW], [-HALF, 8.6], ...bow, [HALF, 8.6], [HALF, BROW]], RED);
  pen.poly(eased(whole(FRAME), 0.72), GASKET);
  pen.glazed(eased(whole(GLASS), 0.6), GASKET, 0.1);
  if (isNamed) arms(pen);
  // the upper lamp is behind a pane of its own, and a stub of an aerial beside it
  pen.fill(-1.36, 1.36, 20, 21.42, DARK);
  pen.poly([[-1.16, 20.16], [-0.8, 20.16], [-0.88, 21.16], [-1.06, 21.16]], PALE);
  pen.quiet(-1.24, -0.7, 20.08, 21.25);
}

// ---------------------------------------------------------------------------
// The body

/** How far out a side is at a height: upright up to the fold, leaning inwards over it, and far more so over the gutter. */
function outAt(y: number): number {
  if (y <= FOLD) return HALF;
  return y <= GUTTER ? HALF - ((y - FOLD) * (HALF - EAVE[2])) / (GUTTER - FOLD) : EAVE[2] - ((y - GUTTER) * (EAVE[2] - RISE[2])) / (RIDGE - GUTTER);
}

/** A flat sheet of a side, whose outline is given as (x, y). */
function leaning(outline: readonly Flat[], s: 1 | -1): THREE.BufferGeometry {
  const sheet = wallOf(outline, 0, s);
  const at = sheet.attributes.position;
  for (let i = 0; i < at.count; i++) at.setZ(i, s * outAt(at.getY(i)));
  sheet.computeVertexNormals();
  return sheet;
}

const mix = (p: Corner, q: Corner, t: number): Corner => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t, p[2] + (q[2] - p[2]) * t];

/** A line across a front from the side to its middle. It turns at the corner, sharply where `bend` is nothing. */
function halfRow(edge: Corner, corner: Corner, bend: number): Corner[] {
  const far = Math.hypot(edge[0] - corner[0], edge[1] - corner[1], edge[2] - corner[2]);
  const [here, there] = [mix(corner, edge, bend / far), mix(corner, [corner[0], corner[1], 0], bend / corner[2])];
  return [edge, ...[0, 0.25, 0.5, 0.75, 1].map((t) => mix(mix(here, corner, t), mix(corner, there, t), t))];
}

/** A front from the brow down to the foot of the plate. The glass is bent round the corners, and the sheet metal above and below it is folded. */
function front(): THREE.BufferGeometry {
  const rows = [[0, 0], [0.17, 0], [0.23, 0.5], [0.76, 0.5], [0.82, 0], [1, 0]].map(([t, bend]) => halfRow(mix(EAVE, CHEEK, t), mix(TEMPLE, CHIN, t), bend));
  rows.push(halfRow([CHEEK[0], LINE, HALF], [0, LINE, CHIN[2]], 0));
  const across = (half: Corner[]): [number, number, number][] => [
    ...half.map(([d, y, a]): [number, number, number] => [PLATE - d, y, a]),
    ...[...half].reverse().map(([d, y, a]): [number, number, number] => [PLATE - d, y, -a]),
  ];
  return loft(rows.map(across), 0.35);
}

/** An outline that is the same at both ends, from what it is at one of them, from the bottom up. */
const twofold = (end: readonly (readonly number[])[]): Flat[] => [...end.map(([d, y]): Flat => [PLATE - d, y]), ...[...end].reverse().map(([d, y]): Flat => [d - PLATE, y])];

function shell(kit: Car, number: string, isNamed: boolean): void {
  const sides = bothSides(L, FOOT, RIDGE, 16, (pen) => side(pen, number, isNamed));
  const pen = new FacePen(HALF, LINE, BROW, 26);
  face(pen, isNamed);
  for (const s of [1, -1] as const) {
    for (const sheet of [[[HEEL, FOOT], [CHEEK[0], LINE], CHEEK], [CHEEK, EAVE], [EAVE, TEMPLE, RISE]]) {
      kit.paste(sides[s > 0 ? 0 : 1], papered(leaning(twofold(sheet), s), onSide(L, FOOT, RIDGE, s)));
    }
    // the skirt has an inner side as well
    kit.add(SHEET, slabUp(twofold([[HEEL + 0.1, FOOT + 0.02], [CHEEK[0] + 0.2, 8]]), 0.12, s * 8.75));
  }
  for (const end of [1, -1] as const) kit.paste(pen.canvas, papered(atEnd(end, front()), onFace(HALF, LINE, BROW, end)));
  const floor: Flat[] = [[0.2, 5.5], [3.9, 8.75]];
  const half = floor.map(([d, a]): Flat => [PLATE - d, a]);
  const right = [...half, ...[...half].reverse().map(([x, a]): Flat => [-x, a])];
  kit.add(M.dark, slab([...right, ...[...right].reverse().map(([x, a]): Flat => [x, -a])], 7.8, 8.06));
}

// ---------------------------------------------------------------------------
// What stands out from a front. It is made for the front end, and turned round for the other one.

/** How far a front leans back over its plate. */
const LEAN = Math.atan2(TEMPLE[0], BROW - CHIN[1]);

const at = placeAt(1);
/** A place on the front in front of the driver, `off` from it, and one on the cut-off corner beside the plate. */
const onFront: Place = (off, y, a) => {
  const lean = y > CHIN[1] ? LEAN : 0;
  return at(Math.max(0, (y - CHIN[1]) * Math.tan(LEAN)) - off * Math.cos(lean), y + off * Math.sin(lean), a);
};
const CUT = CHEEK[0] / (HALF - CHIN[2]);
const TURN = Math.hypot(1, CUT);
const onCorner: Place = (off, y, a) => at((Math.abs(a) - CHIN[2]) * CUT - off / TURN, y, a + (Math.sign(a) * off * CUT) / TURN);
/** A solid that faces forwards, put on the slope and leaning with it. */
const tilted = (solid: THREE.BufferGeometry, off: number, y: number, a: number): THREE.BufferGeometry => solid.rotateZ(LEAN).translate(...onFront(off, y, a));

type Put = (coat: Paint, ...solids: THREE.BufferGeometry[]) => void;

/** The glass of a lamp that is wider than it is high, with its corners taken off, looking ahead. */
function oblong(wide: number, high: number, deep = 0.26): THREE.BufferGeometry {
  const [w, h, r] = [wide / 2, high / 2, 0.08];
  const edge: Flat[] = [[w - r, -h], [w, r - h], [w, h - r], [w - r, h], [r - w, h], [-w, h - r], [-w, r - h], [r - w, -h]];
  return new THREE.ExtrudeGeometry(new THREE.Shape(edge.map(([x, y]) => new THREE.Vector2(x, y))), { depth: deep, bevelEnabled: false }).translate(0, 0, -deep / 2).rotateY(Math.PI / 2);
}

function gear(kit: Car, end: 1 | -1, number: string, diodes: boolean): void {
  const put: Put = (coat, ...solids) => void kit.add(coat, ...solids.map((solid) => atEnd(end, solid)));
  const [head, tail] = end > 0 ? (['head', 'tail'] as const) : (['rear-head', 'rear-tail'] as const);

  // the number leans forwards, as italics do
  kit.sign(2.9, 1.5, (pen) => {
    pen.fill(-1.45, 1.45, 0, 1.5, RED);
    pen.text(number, 0, 0.75, 1.72, '#ecebe4', 2.75, 'latin');
  }, (board) => void atEnd(end, tilted(board.applyMatrix4(new THREE.Matrix4().makeShear(0, 0, 0, -0.16, 0, 0)), 0.04, 20.92, -5.48)));
  kit.lens(head, atEnd(end, tilted(diodes ? rod(0.42, 0.24, 'x', 0, 0, 0, 20) : oblong(1.05, 0.76, 0.24), 0.06, 20.66, -0.22)));

  onScreen(put);
  onPlate(put);
  besideCab(put);
  lampsAndSteps(put);
  underneath(put);
  // as they were built they have a white lamp and a red one beside it, both square, behind one glass. Those with diodes are round, and the other way about
  for (const s of [1, -1]) {
    const lamp = (shape: THREE.BufferGeometry, y: number, a: number): THREE.BufferGeometry => atEnd(end, shape.translate(...at(-0.68, y, s * a)));
    kit.lens(head, diodes ? lamp(rod(0.5, 0.26, 'x', 0, 0, 0, 20), 6.6, 7.2) : lamp(oblong(1.16, 1.02), 6.52, 6.2));
    kit.lens(tail, diodes ? lamp(rod(0.34, 0.26, 'x', 0, 0, 0, 16), 6.52, 6.05) : lamp(oblong(0.52, 1.02), 6.52, 7.14));
  }
}

/** A hose or a cable that hangs in a smooth line through some points. */
const hung = (r: number, ...points: Spot[]): THREE.BufferGeometry =>
  new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p))), 4 * (points.length - 1), r, 6);

/** The rail to hold on to while the glass is cleaned. */
function onScreen(put: Put): void {
  const y = 13.62;
  put(COAT, ...pipe([at(2.8, y, 7.6), at(0.72, y, 6.3), at(0.72, y, -6.3), at(2.8, y, -7.6)], 0.26));
  for (const a of [5.2, 2.7, -2.7, -5.2]) put(COAT, bar(at(0.74, y, a), onFront(-0.05, 13.2, a), 0.16));
}

/** Sockets, the cable from one engine to the next, the cocks of the brake with their hoses, and the grips on the corners. */
function onPlate(put: Put): void {
  for (const a of [2.46, -1.46]) {
    put(COAT, tilted(rod(0.6, 0.55, 'x', 0, 0, 0, 16), 0.22, 12.5, a), tilted(box(0.4, 0.8, 0.36), 0.15, 12.55, a - 0.92), tilted(box(0.24, 0.3, 0.5), 0.1, 12.5, a - 0.62));
    put(IRON, tilted(box(0.3, 0.16, 0.9), 0.4, 11.82, a + 0.1));
  }
  put(COAT, ...tubes([at(0.1, 13.15, 4.72), at(-0.79, 11.6, 4.63)], 0.34), bar(at(-0.05, 12.8, 4.7), at(0.75, 12.6, 4.7), 0.44));
  put(CABLE, hung(0.12, at(-0.75, 11.8, 4.63), at(-1, 9.4, 5.8), at(-1, 7.2, 6.62), at(-0.95, 5.4, 6.5), at(-0.85, 4.65, 5.6), at(-0.5, 5.2, 4.7), at(0.4, 6.5, 4.3)));
  put(GREY, box(0.45, 0.8, 0.66, ...at(-0.2, 10.2, -3.1)));
  for (const a of [3.96, 2.91, -2.34, -3.58]) {
    const s = Math.sign(a);
    put(COAT, box(0.55, 0.46, 0.5, ...at(-0.25, 9.15, a)));
    put(RUBBER, hung(0.15, at(-0.35, 9.1, a), at(-0.75, 7.9, a + 0.12 * s), at(-0.85, 6.6, a), at(-0.7, 6, a - 0.55 * s), at(-0.45, 5.95, a - 1.2 * s)));
    put(TREAD, box(0.34, 0.34, 0.4, ...at(-0.42, 5.95, a - 1.35 * s)));
  }
  for (const [a, to] of [[2.36, 2.91], [-1.87, -2.34]]) put(TREAD, box(0.12, 1, 0.22, ...at(-0.45, 9.66, a)), bar(at(-0.42, 9.24, a), at(-0.42, 9.24, to), 0.18));
  for (const s of [1, -1]) {
    for (const [a, y0, y1] of [[6.65, 8.36, 11.66], [8.42, 7.6, 12.72]]) {
      put(COAT, ...pipe([onCorner(-0.05, y0, s * a), onCorner(0.34, y0, s * a), onCorner(0.34, y1, s * a), onCorner(-0.05, y1, s * a)], 0.2));
    }
  }
}

/** The mirrors, half folded back, the strips that keep the rain off the windows, and what belongs to the door behind the cab. */
function besideCab(put: Put): void {
  for (const s of [1, -1]) {
    put(COAT, slabUp(rounded(PLATE - 7.2, PLATE - 5.8, 14.58, 17.73, 0.5), 0.27, s * 9.34));
    put(COAT, box(1.2, 1.35, 0.16, ...at(5.5, 16.2, s * 9.2)), box(0.36, 1.2, 0.7, ...at(5.1, 16.2, s * 8.95)));
    put(COAT, box(8.7, 0.16, 0.4, ...at(10.55, 20.3, s * 8.55)));
    put(SHEET, slabUp([[19.1, 4.15], [19.45, 3.35], [22.3, 3.35], [22.6, 4.15]].map(([d, y]): Flat => [PLATE - d, y]).reverse(), 0.14, s * 8.98));
  }
  for (const d of [14.75, 20.35]) put(COAT, ...pipe([at(d, 8.25, -8.9), at(d, 8.4, -9.3), at(d, 14.75, -9.22), at(d, 14.95, -8.78)], 0.22));
  put(TREAD, box(3.1, 0.16, 1.1, ...at(16.85, 2.4, -8.6)));
  for (const d of [15.45, 18.25]) put(IRON, box(0.2, 1.6, 0.9, ...at(d, 3.15, -8.55)));
}

/** Points (d, a) of a plan on one side of the engine, as (x, z). */
const plan = (points: readonly Flat[], s: number): Flat[] => points.map(([d, a]) => [PLATE - d, s * a]);

/** The corners go on below the light line in the grey of the skirt. Before them are the lower lamps in their boxes, with a step under each. */
function lampsAndSteps(put: Put): void {
  for (const s of [1, -1]) {
    put(SHEET, tapered(plan([[0.284, 5.6], [4.164, HALF], [4.164, 8.65], [0.634, 5.6]], s), plan([[0, 5.6], [3.88, HALF], [3.88, 8.65], [0.35, 5.6]], s), 5.7, LINE));
    put(SHEET, tapered(plan([[2.026, 6.9], [HEEL, HALF], [HEEL, 8.65], [2.376, 6.9]], s), plan([[1.79, 6.9], [4.164, HALF], [4.164, 8.65], [2.14, 6.9]], s), FOOT, 5.7));
    const lamp = plan([[-0.55, 5.35], [-0.55, 7.7], [0.1, 8.1], [2.95, 8.1], [0.2, 5.35]], s);
    put(SHEET, tapered(lamp, lamp, 5.7, 7.35));
    put(IRON, box(0.1, 1.4, 2.25, ...at(-0.58, 6.52, s * 6.53)));
    put(TREAD, slab(plan([[1.39, 7.2], [2.99, 8.75], [3.5, 8.1], [1.75, 6.5]], s), 3.6, 3.8));
    for (const cheek of [[[1.42, 7.24], [1.58, 7.4], [1.94, 6.68], [1.78, 6.52]], [[2.95, 8.7], [2.8, 8.55], [3.32, 7.92], [3.47, 8.07]]] as Flat[][]) put(SHEET, slab(plan(cheek, s), 3.75, 5.75));
  }
}

/** The beam with the cocks on it, the buffer on a plate of its own with a coupling on either side, and the plough. */
function underneath(put: Put): void {
  put(IRON, box(1.4, 1.75, 11.1, ...at(0.8, 7.2, 0)), box(0.3, 4.7, 15.8, ...at(2.9, 5.75, 0)), box(2.2, 1.5, 6, ...at(1.7, 4.1, 0)), box(0.3, 6.6, 9.4, ...at(4.7, 4.6, 0)));
  const both = (half: Flat[]): Flat[] => [...half, ...[...half].reverse().map(([a, y]): Flat => [-a, y])];
  put(PLOUGH, prism(both([[4, 3.15], [4.45, 3.95], [4.3, 5.05]]), PLATE - 0.75, PLATE - 0.4), rod(1.36, 0.24, 'x', ...at(0.3, 3.95, 0), 20));
  put(IRON, rod(1.1, 2.1, 'x', ...at(-0.75, 3.85, 0), 18));
  put(PLOUGH, prism(both([[2.12, 2.6], [2.12, 3.5], [0.62, 3.6], [0.62, 4.28], [2.12, 4.38], [2.12, 5.05]]), PLATE + 1.78, PLATE + 2.08));
  for (const s of [1, -1]) {
    put(IRON, box(0.1, 0.32, 1.3, ...at(0.38, 4.1, s * 2.9)), box(0.7, 0.5, 0.3, ...at(0.2, 4.4, s * 3.5)));
    for (const by of [-0.28, 0.28]) put(M.steel, bar(at(-0.1, 4.45, s * 3.5 + by), at(-1, 2.95, s * 3.6 + by), 0.18));
    put(IRON, rod(0.17, 0.9, 'z', ...at(-0.1, 4.45, s * 3.5), 8), rod(0.17, 1.6, 'z', ...at(-1, 2.95, s * 3.85), 8));
    // each half of the plough is a tall blade that slants outwards from a low nose
    const blade: Flat[] = [[0, 0.7], [6.78, 0.7], [6.78, 3.6], [1.3, 3.55], [0, 1.55]];
    put(PLOUGH, slabUp(blade, 0.13).rotateY(Math.atan2(-s * 6.05, -3.05)).translate(PLATE - 3.05, 0, s * 2.05));
    put(PLOUGH, box(2.4, 2.85, 0.24, ...at(7.2, 2.33, s * 8.6)), slab(plan([[6, 8], [6.3, 8.7], [6.6, 8.7], [6.35, 8]], s), 0.72, 3.58));
  }
  put(PLOUGH, slab(plan([[1.65, 0], [3.05, 2.05], [3.4, 2.05], [2.05, 0], [3.4, -2.05], [3.05, -2.05]], 1), 0.7, 1.55));
  // a hose and a pipe for air, and the caps of two cocks
  put(RUBBER, hung(0.17, at(0, 6.3, -2.6), at(-0.5, 5.5, -3.3), at(-0.4, 5, -4.2), at(0, 4.6, -5.2)));
  put(GREY, rod(0.2, 1.7, 'y', ...at(0, 7.1, -4.75), 8));
  put(COAT, rod(0.26, 0.4, 'x', ...at(-0.05, 6.3, -3.95), 10), rod(0.26, 0.4, 'x', ...at(-0.05, 6.3, 4.9), 10));
}

export function ge44iii(livery: Livery): Car {
  const kit = new Car();
  const number = `${livery.number}`;
  shell(kit, number, livery.id === '647');
  for (const end of [1, -1] as const) gear(kit, end, number, !!livery.diodes);
  roof(kit, placeAt);
  belly(kit, at);
  return kit;
}
