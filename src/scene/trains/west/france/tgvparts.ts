import { type Assembly, box, letter, rod, sheet } from '../../../drawing/build';
import { type Paint, paint } from '../../../drawing/ink';
import { type BogieStyle, M, type Outline, type SidePen, slabUp } from '../../kit';
import type { Rib } from '../kit/shell';

/**
 * What the power cars and the trailers of the first TGV have in common: its colours, the heights where they meet, and
 * the bogies. `d` is a distance back from the tip of the nose, or from the front end of a trailer.
 */

export const ORANGE = '#ee5c14';
export const WHITE = '#ebe6da';
export const BAND = '#5c6163';
export const GRILLE = '#3c4042';
export const ROOF = '#949899';
export const DARK = '#363a3b';
/** Seams between panels: in the orange, in the white, and in the grey. They are so dark that the pen draws no line along them. */
export const SEAM = '#6c361c';
export const FAINT = '#403d37';
export const DEEP = '#30363a';
/** How wide a seam is. */
export const FINE = 0.09;
/** What is between two bodies: from outside nothing is seen of it but a black gap. */
export const BELLOWS = paint('#474542');

/** Heights that are the same all along the train: the white band, the grey one of the windows, the white line over that, and the edge of the roof. */
export const [LOW, BELT, SILL, LINE, EAVES] = [6.4, 9.4, 16.2, 16.9, 20.45];

/** The skirt of a body that is so wide to either side: over a bogie, where its opening begins to slant, and in full. */
export const open = (half: number): Outline => [[0, 7.4], [half - 0.4, 5.4], [half - 0.4, 5.4]];
export const slant = (half: number): Outline => [[0, 6.4], [half - 0.45, 4.68], [half - 0.45, 4.68]];
export const full = (half: number): Outline => [[0, 1.7], [half - 2.25, 1.7], [half - 0.45, 4.68]];
export const at = (d: number, ...parts: Outline[]): Rib => parts.flat().map(([out, up]) => [out, up, d] as const);

/** Places on a side, measured from the front end, for a pen that measures them from the rear. */
export const placed = (pen: SidePen, line: Outline): [number, number][] => line.map(([d, y]) => [pen.width - d, y]);

/** The colours that run through the whole train, from `front` to the rear end. */
export function bands(pen: SidePen, front = 0): void {
  const L = pen.width - front;
  pen.fill(0, L, pen.low, LOW, ORANGE);
  pen.fill(0, L, LOW, BELT, WHITE);
  pen.fill(0, L, BELT, SILL, BAND);
  pen.fill(0, L, SILL, LINE, WHITE);
  pen.fill(0, L, LINE, EAVES, ORANGE);
  pen.fill(0, L, EAVES, pen.high, ROOF);
}

/** An upright seam, in the colour that suits each of the bands that it runs through. */
export function upright(pen: SidePen, d: number, y0: number, y1: number): void {
  const colours = [[pen.low, LOW, SEAM], [LOW, BELT, FAINT], [BELT, SILL, DEEP], [SILL, LINE, FAINT], [LINE, EAVES, SEAM]] as const;
  for (const [from, to, colour] of colours) {
    if (from < y1 && to > y0) pen.line(placed(pen, [[d, Math.max(from, y0)], [d, Math.min(to, y1)]]), FINE, colour);
  }
}

/** The seams of a door that ends in the orange at its head and its foot, and the gutter over it. */
export function doorSeams(pen: SidePen, d0: number, d1: number, y0: number, y1: number): void {
  for (const d of [d0, d1]) upright(pen, d, y0, y1);
  for (const y of [y0, y1]) pen.line(placed(pen, [[d0, y], [d1, y]]), FINE, y > LOW && y < BELT ? FAINT : SEAM);
  pen.line(placed(pen, [[d0 - 0.7, y1 + 0.75], [d1 + 0.7, y1 + 0.75]]), 0.18, SEAM);
}

/** A dark opening with upright slats. */
export function grille(pen: SidePen, d0: number, d1: number, y0: number, y1: number, pitch = 1.15): void {
  const [x0, x1] = [pen.width - d1, pen.width - d0];
  pen.fill(x0, x1, y0, y1, GRILLE);
  const count = Math.round((x1 - x0) / pitch);
  for (let i = 1; i < count; i++) pen.fill(x0 + ((x1 - x0) * i) / count - 0.12, x0 + ((x1 - x0) * i) / count + 0.12, y0 + 0.2, y1 - 0.2, '#4d5254');
  pen.quiet(x0 + 0.15, x1 - 0.15, y0 + 0.15, y1 - 0.15);
}

/** Numerals that lean forwards, with their middle at (x, y). */
export function leaning(pen: SidePen, text: string, x: number, y: number, size: number, colour: string): void {
  const [w, h] = [size * text.length, size * 1.4];
  const { canvas, ctx } = sheet(w, h, 48);
  letter(ctx, text, w / 2, h / 2, size, colour, undefined, 'latin');
  const on = pen.canvas.getContext('2d');
  if (!on) return;
  const m = on.getTransform();
  on.save();
  on.setTransform(1, 0, -0.2, 1, (pen.far ? pen.width - x : x) * m.a + m.e, (y - pen.low) * m.d + m.f);
  on.drawImage(canvas, (-w / 2) * m.a, (-h / 2) * m.a, w * m.a, h * m.a);
  on.restore();
  pen.quiet(x - w / 2, x + w / 2, y - h / 2, y + h / 2);
}

// ---------------------------------------------------------------------------
// Bogies

const PALE = paint('#939da0');

/** A coil spring standing upright. */
function coil(kit: Assembly, colour: Paint, x: number, [y0, y1]: readonly [number, number], z: number, r: number, turns: number): void {
  const step = (y1 - y0) / turns;
  kit.add(M.grille, rod(r * 0.75, y1 - y0, 'y', x, (y0 + y1) / 2, z, 8));
  for (let i = 0; i < turns; i++) kit.add(colour, rod(r, step * 0.55, 'y', x, y0 + (i + 0.5) * step, z, 12));
}

/** A damper lying along the frame, and the plate under the edge of the body, at `top`, that it is held by. The two sides are the same turned round. */
export function damper(kit: Assembly, s: 1 | -1, plate: number, top = 5.5): void {
  const along = (points: Outline): [number, number][] => points.map(([x, y]) => [x * s, y]);
  kit.add(PALE, slabUp(along([[plate - 1, top], [plate - 0.35, 2.2], [plate + 0.25, 2.2], [plate + 1, top]]), 0.16, s * 7.75));
  kit.add(PALE, rod(0.38, -plate - 0.6, 'x', (s * (plate - 0.6)) / 2, 2.75, s * 7.35, 10));
  kit.add(M.bogie, box(1.1, 1.2, 1.5, s * -0.5, 2.75, s * 7), box(0.5, 0.6, 0.9, s * plate, 2.7, s * 7.5));
}

/** The frame of a bogie from the side. */
export const SIDE: Outline = [[-12, 3.9], [-11.7, 2.4], [-7.2, 2.2], [-4.6, 1.5], [4.6, 1.5], [7.2, 2.2], [11.7, 2.4], [12, 3.9], [7.6, 4.5], [3.6, 3.5], [-3.6, 3.5], [-7.6, 4.5]];

/** Next to a power car and under it: springs over the axle boxes, and two larger ones between them. The edge of the body is at `top`. */
export function motored(kit: Assembly, top?: number): void {
  for (const s of [1, -1] as const) {
    kit.add(M.bogie, slabUp(SIDE, 0.45, s * 6.3));
    for (const x of [-9.375, 9.375]) {
      kit.add(M.bogie, rod(1.25, 1.3, 'z', x, 2.8, s * 6.9, 16));
      coil(kit, M.dark, x, [3.9, 5.5], s * 6.9, 0.8, 3);
    }
    for (const x of [-1.5, 1.5]) coil(kit, M.dark, x, [3.4, 6], s * 6.5, 0.95, 4);
    damper(kit, s, -5.6, top);
  }
  kit.add(M.bogie, box(4.4, 1.9, 12.4, 0, 3, 0));
}

/** Under the ends of two trailers, which hang from tall springs that stand in the gap between them. */
function shared(kit: Assembly): void {
  for (const s of [1, -1] as const) {
    kit.add(M.bogie, slabUp(SIDE, 0.45, s * 6.3));
    for (const x of [-9.375, 9.375]) kit.add(M.bogie, rod(1.25, 1.3, 'z', x, 2.8, s * 6.9, 16));
    for (const x of [-1.25, 1.25]) kit.add(M.bogie, slabUp([[x - 0.35, 3], [x + 0.35, 3], [x * 0.7 + 0.35, 5.5], [x * 0.7 - 0.35, 5.5]], 0.6, s * 7.2));
    coil(kit, paint('#ddd6c1'), 0, [5.5, 10.2], s * 7.4, 1.05, 6);
    kit.add(PALE, box(1.9, 1.7, 1.6, 0, 11, s * 7.3));
    damper(kit, s, -4.9);
  }
  kit.add(M.bogie, box(3.6, 2, 13.6, 0, 3.6, 0));
}

/** Three metres from axle to axle, on wheels of 920 mm. */
export const MOTOR: BogieStyle = { base: 18.75, wheel: 2.8, frame: 'none', own: motored };
export const SHARED: BogieStyle = { ...MOTOR, own: shared };
