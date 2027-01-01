import * as THREE from 'three';
import type { Lit } from '../../../../../data/trains/kinds';
import { type Point, bar, box, pipe, rod } from '../../../../drawing/build';
import { paint } from '../../../../drawing/ink';
import { type Barrel, type Car, Half, type SidePen, halfBarrel, prism } from '../../../kit';
import { UNDER, brakeWheel, coupled, lever, reflector, stirrup } from './parts';

/**
 * The tank car 160119 for 30,000 gallons of alcohol. It has no frame under the
 * tank, which carries itself: the couplers pull at short sills under its ends.
 */
const LENGTH = 107.6;
const PIVOT = 44.4;
/** The radius of the tank, the height of its axis, and how far from the middle its ends begin to bulge out. */
const R = 9.55;
const AXIS = 15.35;
const REACH = 47;
const BARREL: Barrel = { from: LENGTH / 2 - REACH, to: LENGTH / 2 + REACH, deep: 4.75, low: AXIS - R, high: AXIS + R, at: () => ({ r: R, y: AXIS }) };
/** The platform on top and the rail round it. */
const DECK = 25.1;
const RAIL = 28.2;
const EDGE = 5.5;

const BLACK = '#4a4e50';
const WHITE = '#e4e1d7';
const TANK = paint('#454a4c');
const FRAME = paint('#4c5153');
const THIN = paint('#43484a', 'bare');

/** How far out the tank is at a height. */
const shell = (y: number): number => Math.sqrt(R * R - (y - AXIS) ** 2);

function side(pen: SidePen, on: (u: number) => number): void {
  const at = (x: number): number => on(x + LENGTH / 2);
  const small = (rows: readonly string[], x: number, y: number, size: number): void => rows.forEach((row, i) => pen.text(row, at(x), y - i * size * 1.45, size, WHITE, undefined, 'narrow'));
  pen.fill(0, pen.width, pen.low, pen.high, BLACK);
  pen.modelling(0.2);
  for (const x of [-47, -28.2, -9.4, 9.4, 28.2, 47]) pen.line([[at(x), pen.low], [at(x), pen.high]], 0.12, '#3a3e41');
  for (const x of [-46.3, 46.3]) reflector(pen, at(x), 10, 15.5, 0.9);
  for (const x of [-26.9, -10.7, 10.1, 27.4]) reflector(pen, at(x), 12.8, 15.5);
  pen.text('160119', at(-35.4), 13.4, 2.5, WHITE, 8.6, 'latin');
  small(['LD LMT  195800 LB  88800 KG', 'LT WT      90200 LB  40900 KG'], -34.6, 11.6, 0.86);
  small(['60% EMPTY LOAD', '2 INCH TREAD COND. SHOES'], -34.6, 9, 0.6);
  small(['THERMAL PROTECTION', 'SYSTEM EQUIPPED'], -14.8, 13.4, 0.65);
  small(['VENT TANK CAR PRIOR TO', 'OPENING BOTTOM OUTLET'], 13.6, 9.4, 0.6);
  small(['FOR CHEMICAL EMERGENCY'], 20, 12.6, 0.6);
  pen.seam(at(-24), at(-22.6), 12.3, 14.2, WHITE, 0.14);
  small(['PLATE', 'C'], -23.3, 13.7, 0.5);
  // the table of its inspections
  const [x0, x1, y0, y1] = [at(36.4), at(43.2), 13.2, 16.3];
  pen.seam(x0, x1, y0, y1, WHITE, 0.12);
  for (let i = 0; i < 5; i++) {
    const y = y0 + (i * (y1 - y0)) / 5;
    pen.line([[x0, y], [x1, y]], 0.06, WHITE);
    for (const [a, b] of [[0.3, 2.7], [3.6, 4.3], [5, 6.3]]) pen.fill(x0 + a, x0 + b, y + 0.22, y + 0.38, 'rgba(228, 225, 215, 0.7)');
  }
  for (const x of [3.2, 4.7]) pen.line([[x0 + x, y0], [x0 + x, y1]], 0.06, WHITE);
  pen.quiet(x0, x1, y0, y1);
  // what is in it: a number on a red square that stands on its corner
  for (const x of [-42.1, 42.1]) {
    const diamond = (r: number): [number, number][] => [[at(x) - r, 10], [at(x), 10 + r], [at(x) + r, 10], [at(x), 10 - r]];
    pen.poly(diamond(1.75), WHITE);
    pen.poly(diamond(1.5), '#b8463c');
    pen.fill(at(x) - 1, at(x) + 1, 9.6, 10.4, WHITE);
    pen.text('1987', at(x), 10, 0.75, '#33383b', 1.8, 'narrow');
  }
}

/** The ladder beside the middle, which bends over the tank up to the platform. */
function ladder(part: Half): void {
  const out = R + 0.7;
  const bent = [22, 40, 56].map((turn): [number, number] => [AXIS + out * Math.sin((turn * Math.PI) / 180), out * Math.cos((turn * Math.PI) / 180)]);
  const path: [y: number, z: number][] = [[2.95, 9.35], [6, 10.1], [AXIS, out], ...bent, [DECK, 5.3]];
  for (const x of [1.3, 4.5]) {
    part.add(THIN, ...pipe(path.map(([y, z]): Point => [x, y, z]), 0.3));
    part.add(THIN, bar([x, 11.8, shell(11.8) - 0.1], [x, 11.8, out - 0.1], 0.24));
  }
  const straight = [8.3, 10.7, 13.1].map((y): [number, number] => [y, 10.1 + ((y - 6) * (out - 10.1)) / (AXIS - 6)]);
  for (const [y, z] of [[3.05, 9.38], ...straight, ...path.slice(2, -1)]) part.add(THIN, bar([1.3, y, z], [4.5, y, z], 0.24));
}

/** The rail round the platform is open where the ladder comes up. */
function railing(part: Half): void {
  part.add(THIN, ...pipe([[-7.2, DECK - 0.2, EDGE], [-7.2, RAIL, EDGE], [0.4, RAIL, EDGE], [0.95, RAIL - 0.6, EDGE], [0.95, DECK - 0.2, EDGE]], 0.3));
  part.add(THIN, ...pipe([[4.85, DECK - 0.2, EDGE], [4.85, RAIL - 0.6, EDGE], [5.4, RAIL, EDGE], [7, RAIL, EDGE], [7, DECK - 0.2, EDGE]], 0.3));
}

function half(): Half {
  const part = new Half(LENGTH);
  halfBarrel(part, BARREL, side, 1);
  // a long rail beside the tank, held off it by struts
  part.add(THIN, bar([-43.7, 6, 10], [43.7, 6, 10], 0.32));
  for (const x of [-29.2, -14.6, -0.4, 12.3, 27.5]) part.add(THIN, bar([x, 6, 10], [x + 1.2, 9, 6.95], 0.34));
  part.add(paint('#8f9391'), box(14.6, 0.24, 2.7, -0.1, DECK, 4.25));
  for (const x of [-6.7, 6.5]) part.add(FRAME, box(0.5, 1.9, 0.5, x, 24.1, 5.1));
  for (const s of [-1, 1]) {
    part.add(FRAME, box(11.4, 1.3, 0.6, s * 49.2, 6.25, 9.8));
    // what the tank rests on at either end
    part.add(FRAME, prism([[9.9, 6.6], [10.05, 7.4], [8.5, 10.7], [7.7, 10.4], [7, 8.9], [6.4, 6.6]], s * 45 - 0.9, s * 45 + 0.9));
    part.add(THIN, ...pipe([[s * 54.6, 6.6, 9.8], [s * 54.6, 11.9, 9.8], [s * 53.8, 11.9, 9.8], [s * 53.8, 6.6, 9.8]], 0.24));
    part.add(THIN, ...stirrup(s * 51.2, s * 54.5, 6, 2.1, 9.7), bar([s * 51.2, 4.6, 9.7], [s * 54.5, 4.6, 9.7], 0.24));
  }
  // round the end to the right there is a rail as well, fastened to the tank
  part.add(THIN, ...pipe([[50.8, 6.5, 9.8], [50.8, 13.5, 9.8], [51.1, 14.2, 9.1], [52.5, 14.2, 4], [52.5, 14.2, -4], [51.1, 14.2, -9.1], [50.8, 13.5, -9.8], [50.8, 6.5, -9.8]], 0.32), bar([51.4, 14.2, 0], [52.5, 14.2, 0], 0.4));
  lever(part, 54.6, 57, 5.8, 9.2);
  return part;
}

export function tank(lit: Lit): Car {
  const part = half();
  ladder(part);
  const kit = part.whole();
  // the platform is the same on both sides of the wagon, the ladders opposite each other
  for (const s of [1, -1]) {
    const rails = new Half(LENGTH);
    railing(rails);
    kit.include(rails, new THREE.Matrix4().makeScale(1, 1, s));
  }
  kit.add(THIN, ...[-7.2, 7].map((x) => bar([x, RAIL, -EDGE], [x, RAIL, EDGE], 0.3)));
  kit.add(paint('#8f9391'), box(8.6, 0.24, 5.9, 2.9, DECK, 0));
  // the manhole under its lid, and the valves beside it
  kit.add(TANK, rod(2.8, 2.5, 'y', -4.45, 25.5, 0, 22), rod(2.98, 0.32, 'y', -4.45, 26.8, 0, 22), rod(2.3, 0.3, 'y', -4.45, 27.05, 0, 18));
  kit.add(TANK, rod(0.6, 1.4, 'y', 1.4, 25.8, 0, 10), rod(0.5, 1, 'y', 3.4, 25.7, 1.2, 10), box(1.5, 0.9, 1.1, 5, 25.6, -0.6));
  for (const s of [-1, 1]) {
    kit.add(FRAME, box(18.6, 2.6, 3.2, s * 45.2, 6.25, 0), box(2.2, 1.3, 19, s * PIVOT, 6.26, 0), box(0.9, 1.5, 20, s * 54.4, 6.25, 0));
    kit.add(UNDER, box(3, 1.3, 3, s * PIVOT, 4.65, 0));
  }
  // the outlet in the middle of the floor behind a shoe that keeps it from being torn off, and the pipe of the brake
  kit.add(TANK, rod(1.1, 1.6, 'y', 0, 5.3, 0, 12), box(4.8, 0.9, 3.4, 0, 4.3, 0));
  kit.add(THIN, bar([-36.2, 5.3, 1.7], [36.2, 5.3, 1.7], 0.28));
  kit.add(FRAME, rod(1.15, 6.6, 'x', -26, 5.2, 4.4, 14), ...[-28, -24].map((x) => box(0.5, 2.2, 1.4, x, 6, 4.4)));
  brakeWheel(kit, -55.6, 11.6, -5.2, 6.9, FRAME);
  coupled(kit, 57, 5.4, lit);
  return kit;
}
