import * as THREE from 'three';
import type { Lit } from '../../../../../data/trains/kinds';
import { bar, box, rod, shade } from '../../../../drawing/build';
import { paint } from '../../../../drawing/ink';
import { onSide, papered } from '../../../china/modern';
import { type Car, FacePen, Half, type Outline, SidePen, gableAt, loft, mirrored, slabUp, tapered } from '../../../kit';
import { INK, IRON, UNDER, brakeWheel, coupled, dates, lever, lines, reflector, stirrup } from './parts';

/**
 * A covered hopper for grain, with three hoppers and one long hatch: the sizes
 * of the one for 5161 cubic feet, the look of its longer sister 621794.
 */
const LENGTH = 107.8;
const PIVOT = 43.58;
/** Where the sides, the roof and the sheets of the ends stop. */
const BODY = 52.45;
/** The sill: its lower and its upper edge, and how far out its face is. */
const SILL = [7, 9.8, 9.95] as const;
/** A side from the sill to the eaves, as (z, y), and one half of the roof. */
const SIDE: Outline = [[9.52, 9.75], [9.64, 12], [9.68, 14.5], [9.62, 17], [9.53, 18.2], [9.34, 20], [9, 22], [8.52, 23.8], [8, 25.1], [7.62, 25.9]];
const ROOF: Outline = [[7.62, 26.5], [6.3, 27.3], [4.4, 27.95], [2.2, 28.4], [0, 28.5]];
/** Heights of the rungs. */
const RUNGS = [9.9, 12.8, 15.65, 18.3, 21, 23.7, 26];
/** Where the bottom outlets are. */
const OUTLETS = [-30.8, 0, 30.8];

const GREY = '#cdcac1';
const STEEL = paint(GREY);
const FRAME = paint('#c2bfb6');
const GRATING = paint('#a7a9a5');
const THIN = paint('#b9b7af', 'bare');

/** The sides end aslant at both ends, along the sheets that the grain slides down on. */
const edge = (y: number): number => (y < 18.2 ? BODY - ((18.2 - y) * (BODY - 44.3)) / 8.4 : BODY);

function side(pen: SidePen): void {
  const [mid, width] = [pen.width / 2, pen.width];
  pen.fill(0, width, pen.low, pen.high, GREY);
  pen.modelling(0.1);
  pen.fill(0, width, SILL[1] - 0.12, SILL[1], shade(GREY, 0.7));
  for (const x of [-42.8, 42.6]) reflector(pen, mid + x, 10.1, 15.4);
  for (const x of [-28.4, -13.9, 0.4, 14.4, 28]) reflector(pen, mid + x, 10.1, 12.7);
  pen.text('621794', mid - 37.4, 15, 2.1, INK, 6.8, 'narrow');
  lines(pen, mid - 37.6, 12.9, 0.95, ['LD LMT  220200', 'LT WT    65800']);
  pen.seam(mid - 32.6, mid - 31.2, 15.6, 17.4, INK, 0.12);
  lines(pen, mid - 31.9, 16.9, 0.5, ['PLATE', 'C']);
  lines(pen, mid + 34.6, 18.4, 0.74, ['EXW 10-8  H 8-3', 'EW 8-2  H 15-2', 'CU FT  5161']);
  lines(pen, mid + 34.6, 14.6, 0.66, ['EXTERIOR PAINT', '06-16', 'INTERIOR LINING', '06-16']);
  dates(pen, mid + 29.4, 10.4, 2);
  // on the sill
  for (const x of [-46, 46]) lines(pen, mid + x, 8.7, 0.6, ['JACK HERE', '↓']);
  for (const x of [-22, 7.6, 22]) lines(pen, mid + x, 8.9, 0.5, ['CAR EQUIPPED WITH VENTED COVERS', 'CLEAR ALL SNOW AND ICE']);
  lines(pen, mid + 38.2, 8.8, 0.7, ['EMPTY LOAD', '1/4 ADJ. BLOCK']);
}

/** The end over the slope. */
const GABLE: [number, number][] = mirrored([...SIDE.slice(4), ...ROOF]);
function end(pen: FacePen): void {
  pen.fill(-9.6, 9.6, pen.low, pen.high, shade(GREY, 0.97));
  pen.text('621794', -5, 24.4, 1.5, INK, 4.4, 'narrow');
  for (let i = 0; i < 5; i++) pen.text(['SPRG 7 OC D5', '36 IN 1W WHLS', 'AAR NO 24 BRK BM', 'M901E DRAFT GEAR', 'LEVER BRAKE'][i], -5, 22.2 - i * 0.72, 0.5, INK, 4, 'narrow');
}

/** A side with its sill and its ladders, and what stands at the end to the right of it. */
function half(): Half {
  const part = new Half(LENGTH);
  const [low, top, out] = SILL;
  const pen = new SidePen(2 * BODY, low, 25.9, false, 16);
  side(pen);
  const paper = onSide(2 * BODY, low, 25.9, 1);
  part.paste(pen.canvas, papered(loft([-1, 1].map((s) => SIDE.map(([z, y]) => [s * edge(y), y, z]))), paper));
  part.add(FRAME, box(2 * BODY, top - low, 0.5, 0, (low + top) / 2, out - 0.3));
  part.paste(pen.canvas, papered(new THREE.PlaneGeometry(2 * BODY, top - low).translate(0, (low + top) / 2, out), paper));
  part.add(STEEL, box(2 * BODY, 0.75, 0.62, 0, 26.2, 7.62));
  // the board to walk on beside the hatch, on brackets from the eaves
  part.add(GRATING, box(107, 0.22, 2.9, 0, 28.7, 6.05));
  for (let i = 0; i <= 10; i++) part.add(STEEL, bar([i * 10 - 50, 26.3, 7.85], [i * 10 - 50, 28.65, 7.42], 0.24));
  for (const s of [-1, 1]) {
    part.add(FRAME, box(1.35, 19.6, 2.15, s * 53.05, 16.8, 8.68));
    part.add(THIN, bar([s * 49.5, low + 0.2, 9.96], [s * 49.5, 15.8, 9.96], 0.34));
    for (const y of RUNGS.slice(0, 3)) part.add(THIN, bar([s * 49.4, y + 0.05, 9.85], [s * 53, y + 0.05, 9.85], 0.24));
    part.add(THIN, ...stirrup(s * 49.9, s * 52.8, 7.2, 3.9, 9.6));
  }
  // at this end one ladder goes up to the roof and the other only as far as the rail between them
  const x = 53.8;
  for (const [z, y] of [[5.4, 28.65], [-4.9, 15.75]]) part.add(THIN, bar([x, 7.1, z], [x, y, z], 0.3));
  for (const y of RUNGS) part.add(THIN, bar([x, y, 5.4], [x, y, 7.8], 0.24));
  for (const y of RUNGS.slice(0, 2)) part.add(THIN, bar([x, y, -4.9], [x, y, -7.8], 0.24));
  part.add(THIN, bar([x, RUNGS[2], 5.4], [x, RUNGS[2], -7.8], 0.24));
  lever(part, 53.4, 57.2, 7.1, 8.8);
  return part;
}

/** The hopper over an outlet, with the gate below it and the shaft that opens that. */
function outlet(kit: Car, x: number): void {
  const rect = (a: number, b: number, z: number): [number, number][] => [[a, z], [b, z], [b, -z], [a, -z]];
  // the outer slope of those over the trucks reaches further
  const [rear, front] = [-1, 1].map((s) => x + s * (s * x > 1 ? 11.2 : 9.55));
  kit.add(paint(shade(GREY, 0.88)), tapered(rect(x - 3.45, x + 3.45, 4.6), rect(rear, front, 7.65), 3.7, 9.8));
  kit.add(FRAME, box(7.5, 0.4, 9.8, x, 3.6, 0));
  kit.add(paint('#a65a50'), box(6.3, 1, 8, x, 2.95, 0));
  kit.add(IRON, rod(0.3, 16.4, 'z', x + 2.5, 2.85, 0, 8), ...[-1, 1].map((s) => rod(0.62, 0.9, 'z', x + 2.5, 2.85, s * 7.9, 10)));
}

export function covered(lit: Lit): Car {
  const kit = half().whole();
  const paper = new FacePen(9.53, 18.2, 28.5, 16);
  end(paper);
  for (const s of [-1, 1] as const) {
    kit.paste(paper.canvas, gableAt(GABLE, s * BODY, s));
    kit.add(STEEL, slabUp([[42, 9.95], [42, 9.5], [BODY, 17.9], [BODY, 18.35]].map(([x, y]): [number, number] => [s * x, y]), 9.45));
    kit.add(FRAME, box(1.1, 3.5, 19.2, s * 53.1, 8.75, 0), box(20, 4.2, 3, s * 44.6, 7.75, 0), box(2.4, 2.3, 18.6, s * PIVOT, 8.2, 0), box(3, 1.8, 3, s * PIVOT, 5.2, 0));
    kit.add(GRATING, box(3.3, 0.22, 9.3, s * 52.3, 28.7, 0), box(1.9, 0.25, 9.6, s * 54.5, 7.5, 0));
  }
  kit.add(STEEL, loft([-BODY, BODY].map((x) => mirrored(ROOF).map(([z, y]) => [x, y, z]))));
  // the hatch is covered in pieces, each held down by a bar
  kit.add(paint('#d6d3ca'), box(90.8, 1, 3.8, 0, 28.9, 0));
  kit.add(IRON, ...Array.from({ length: 10 }, (_, i) => box(0.36, 0.2, 4.3, -40.5 + i * 9, 29.42, 0)));
  kit.add(UNDER, box(86, 0.3, 18.8, 0, 9.6, 0));
  for (const x of OUTLETS) outlet(kit, x);
  // the reservoir of the brake and its valve stand in the open under one of the slopes, and the wheel at that end
  kit.add(FRAME, rod(1.1, 6.6, 'z', -49.4, 10.85, 0, 14), box(1.6, 1.9, 1.5, -46.3, 10.7, 0.8));
  brakeWheel(kit, -55.3, 13.4, -4.2, 7.5, FRAME);
  coupled(kit, 57.2, 7, lit);
  return kit;
}
