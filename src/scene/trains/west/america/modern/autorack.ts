import * as THREE from 'three';
import type { Lit } from '../../../../../data/trains/kinds';
import { bar, box, shade, skin } from '../../../../drawing/build';
import { paint } from '../../../../drawing/ink';
import { onSide, papered, wallOf } from '../../../china/modern';
import { type Car, FacePen, Half, type Outline, SidePen, gableAt, mirrored, rounded, slabUp } from '../../../kit';
import { AMBER, INK, UNDER, coupled, dates, lines, stirrup } from './parts';

/**
 * The wagon 820249 for new cars, which stand in it on two or three floors behind
 * sheets with holes. The real one is 5.79 m high; to pass under the wires and
 * the bridges here, everything above its sill is a fifth lower than that.
 */
const LENGTH = 172.4;
const PIVOT = 60.95;
const END = 85.1;
/** The floor, where the sides begin, and the eaves. */
const FLOOR = 6.25;
const EAVES = 24.4;
const SKIN = 9.5;
/** The sill is not as deep over the trucks. */
const SILL: Outline = [[-END, FLOOR], [-END, 2.4], [-69.6, 2.4], [-67.2, 3.5], [-55.9, 3.5], [-53.3, 2.4], [53.3, 2.4], [55.9, 3.5], [67.2, 3.5], [69.6, 2.4], [END, 2.4], [END, FLOOR]];
const ROOF: Outline = [[9.8, 24.5], [9.5, 25.4], [8.8, 26.6], [7.7, 27.7], [6.1, 28.7], [4.1, 29.4], [2, 29.75], [0, 29.8]];
const POSTS = [8.7, 26.2, 43.9, 56.6, 74.2];
/** The joints between the sheets, one above the other. */
const TIERS = [FLOOR, 10.4, 15.1, 19.9, EAVES];

const YELLOW = '#d6a959';
const COAT = paint(YELLOW);
const THIN = paint(shade(YELLOW, 0.92), 'bare');
const SHEET = '#a3a8a5';
const ROOFING = '#dcdad2';

function side(pen: SidePen): void {
  const mid = pen.width / 2;
  pen.fill(0, pen.width, pen.low, pen.high, SHEET);
  // corrugations with rows of holes between them
  for (let y = FLOOR + 0.5; y < EAVES; y += 1.15) {
    pen.fill(0, pen.width, y, y + 0.45, 'rgba(60, 68, 68, 0.13)');
    pen.fill(0, pen.width, y + 0.45, y + 0.6, 'rgba(255, 255, 255, 0.16)');
  }
  for (const y of TIERS.slice(1, -1)) pen.fill(0, pen.width, y - 0.1, y + 0.1, '#5d6362');
  // the rust of the clips in the middle of each bay
  const bays = [...POSTS.map((x) => -x).reverse(), ...POSTS];
  bays.slice(1).forEach((x, i) => {
    const c = mid + (x + bays[i]) / 2;
    pen.fill(c - 0.4, c + 0.4, 23.2, EAVES, shade(SHEET, 0.84));
    pen.poly([[c - 0.5, 23.2], [c + 0.5, 23.2], [c + 0.16, 20], [c - 0.16, 20]], 'rgba(128, 84, 58, 0.17)');
  });
  // one bay has plates instead of sheets, where owners put their name
  pen.fill(mid - 56.6, mid - 43.9, TIERS[2], EAVES, YELLOW);
  for (const s of [-1, 1]) {
    pen.fill(mid + Math.min(s * 74.2, s * END), mid + Math.max(s * 74.2, s * END), FLOOR, EAVES, YELLOW);
    const at = (x: number): number => mid + s * x;
    pen.line([[at(81.8), FLOOR], [at(81.8), EAVES]], 0.16, shade(YELLOW, 0.5));
    pen.fill(Math.min(at(77.9), at(79.1)), Math.max(at(77.9), at(79.1)), 22.6, 23.4, '#5b4a30');
    pen.fill(Math.min(at(77.4), at(79.4)), Math.max(at(77.4), at(79.4)), 9.4, 10.8, '#e0c653');
    lines(pen, at(78.4), 10.3, 0.36, ['CAUTION', 'LOW CLEARANCE'], INK);
  }
  pen.modelling(0.08);
  sill(pen, mid);
}

function sill(pen: SidePen, mid: number): void {
  pen.fill(0, pen.width, pen.low, FLOOR, YELLOW);
  pen.fill(0, pen.width, FLOOR - 0.16, FLOOR, shade(YELLOW, 0.62));
  for (let x = -78; x <= 78; x += 13) pen.stripe(mid + x - 1.5, mid + x + 1.5, 4.9, 5.7, AMBER);
  pen.fill(mid - 53, mid - 31, 2.5, 6, '#3b3e40');
  pen.text('820249', mid - 38.4, 4.25, 2.6, '#e6e2d6', 9.6, 'latin');
  dates(pen, mid + 71.4, 3.1, 1.6);
  lines(pen, mid - 73, 4.6, 0.5, ['EXW 9-11 H 7-0', 'EH 19-0', 'PLATE J']);
}

/** The doors that close an end, and the gable of the roof over them. */
function end(pen: FacePen): void {
  pen.fill(-10, 10, pen.low, pen.high, YELLOW);
  pen.modelling(0.12);
  const dark = shade(YELLOW, 0.52);
  pen.fill(-10, 10, 24.1, 24.4, dark);
  for (const x of [-8.7, -4.4, 0, 4.4, 8.7]) pen.line([[x, FLOOR], [x, 24.1]], x ? 0.12 : 0.24, dark);
  for (const y of [10.7, 19.8]) for (const s of [-1, 1]) pen.round(Math.min(s * 5.2, s * 8), Math.max(s * 5.2, s * 8), y - 0.25, y + 0.25, 0.1, '#4a4438');
  pen.text('820249', -3.2, 22.6, 1.1, INK, 3.2, 'narrow');
}

function half(): Half {
  const part = new Half(LENGTH);
  const [low, high] = [2.4, EAVES];
  const pen = new SidePen(2 * END, low, high, false, 14);
  side(pen);
  const paper = onSide(2 * END, low, high, 1);
  part.paste(pen.canvas, papered(new THREE.PlaneGeometry(2 * END, high - FLOOR).translate(0, (high + FLOOR) / 2, SKIN), paper));
  part.add(COAT, slabUp(SILL, 0.3, 9.42));
  part.paste(pen.canvas, papered(wallOf(SILL, 9.75, 1), paper));
  for (const x of POSTS) for (const s of [-1, 1]) part.add(COAT, box(1.45, EAVES - 5.6, 0.7, s * x, (EAVES + 5.6) / 2, 9.7), box(2.6, 0.9, 0.66, s * x, 6.1, 9.68));
  part.add(paint(ROOFING), box(2 * END - 0.1, 0.45, 0.7, 0, 24.5, 9.55));
  for (const s of [-1, 1]) {
    for (const x of [82.6, 84.9]) part.add(COAT, box(0.3, 17.6, 0.5, s * x, 15.2, 9.72));
    for (let i = 0; i < 8; i++) part.add(THIN, bar([s * 82.6, 7.4 + i * 2.25, 9.82], [s * 84.9, 7.4 + i * 2.25, 9.82], 0.22));
    part.add(THIN, ...stirrup(s * 81.9, s * 84.7, 2.6, 0.9, 9.4));
  }
  return part;
}

/** The roof is corrugated from side to side: a short piece of the drawing serves for all of it. */
function roof(kit: Car): void {
  const [pieces, long] = [8, (2 * END) / 8];
  const pen = new SidePen(long, 0, 4, false, 10);
  pen.fill(0, long, 0, 4, ROOFING);
  for (let i = 0; i < 18; i++) pen.fill(((i + 0.5) * long) / 18 - 0.3, ((i + 0.5) * long) / 18 + 0.3, 0, 4, 'rgba(70, 76, 80, 0.12)');
  for (let i = 0; i < pieces; i++) kit.paste(pen.canvas, skin(mirrored(ROOF), i * long - END, (i + 1) * long - END));
}

/** A reservoir of the brake, between the sill in the middle and one of the beams. */
const reservoir = (x: number, long: number): THREE.BufferGeometry => slabUp(rounded(x, x + long, 3, 5, 0.6), 1.1, 2.7);

export function autorack(lit: Lit): Car {
  const kit = half().whole();
  roof(kit);
  const paper = new FacePen(9.8, FLOOR, 29.8, 14);
  end(paper);
  const outline = mirrored([[9.5, FLOOR], [9.5, 24.4], ...ROOF]);
  for (const s of [-1, 1]) {
    kit.paste(paper.canvas, gableAt(outline, s * END, s));
    kit.add(COAT, box(1.4, 3.6, 19, s * 84.4, 4.4, 0));
    kit.add(UNDER, box(16, 1.3, 3.4, s * 60.95, 5.2, 0), box(17.2, 3.2, 3.4, s * 77.4, 4.3, 0), box(2.4, 1.5, 18.6, s * PIVOT, 5.1, 0), box(3, 1.6, 3, s * PIVOT, 4, 0));
  }
  // the deep sill along the middle, and the beams to the sides
  kit.add(UNDER, box(2 * END - 0.6, 0.5, 18.6, 0, 5.9, 0), box(106, 3.6, 3.4, 0, 4.1, 0), ...[-44, -22, 0, 22, 44].map((x) => box(1, 1.5, 18.6, x, 5, 0)));
  kit.add(UNDER, reservoir(-12, 5.2), reservoir(9, 3.6));
  coupled(kit, 89.4, 5.2, lit);
  return kit;
}
