import { bar, box, facePolygon, pipe, rod, shade } from '../../../../drawing/build';
import { paint } from '../../../../drawing/ink';
import { SIDES } from '../../../china/engines';
import { atEnd } from '../../../china/modern';
import { Car, FacePen, type SidePen, flanked, loft, mirrored, prism } from '../../../kit';
import { BEAM, COMMON, FLOOR, IRON, WHITE, boards, crank, patches, slate, steps, underframe } from './frame';

/**
 * Covered goods wagon K3 of the thirties, of which there were thousands: boards between posts of iron, shutters in
 * place of windows, and a platform for the brakesman under the end of the roof. After a drawing of it by its makers
 * and a photograph of number 45798. On some the sliding doors are of aluminium.
 */

/** Between its ends, half its width, and up to the eaves. */
const [REAR, FRONT] = [-23.6, 26.72];
const [HALF, EAVES] = [8.69, 21];
const DOOR = [-2.95, 6.8] as const;
/** The posts, and where the shutters are. */
const POSTS = [-23.3, -17.5, -12.5, -7.9, 11.9, 16.7, 21.74, 26.5];
const SHUTTERS = [-20.05, -14.85, 19.2, 24.2];
/** The roof from its edge to the middle. */
const ARCH: [number, number][] = [[8.87, 20.95], [8.65, 21.4], [8.29, 21.95], [7.5, 22.7], [6.55, 23.23], [4.8, 23.87], [2.4, 24.34], [0, 24.5]];

/** The sheets that it is made of meet at these places. */
const SEAMS = [-22.8, -16.5, -10.3, -4, 2.2, 8.4, 14.7, 21];

const BROWN = '#7f4d3e';
const ALLOY = '#aeaca2';

function side(pen: SidePen): void {
  const X = (x: number): number => x - REAR;
  pen.fill(0, pen.width, pen.low, pen.high, BROWN);
  boards(pen, 0, pen.width, FLOOR + 0.35, EAVES, 0.94, shade(BROWN, 0.72));
  slate(pen, X(-22.6), X(-17.9), 7.7, 12.1);
  for (const c of SHUTTERS) {
    // a shutter of pressed steel, and the lever that opens it
    const [x0, x1] = [X(c - 2.05), X(c + 2.05)];
    pen.round(x0, x1, 16.1, 19.15, 0.3, shade(BROWN, 0.45));
    pen.round(x0 + 0.18, x1 - 0.18, 16.28, 18.97, 0.25, shade(BROWN, 1.1));
    pen.round(x0 + 0.5, x1 - 0.5, 16.55, 18.7, 0.2, shade(BROWN, 0.94));
    for (const [y0, y1] of [[16.75, 18.5], [18.5, 16.75]]) {
      pen.line([[x0 + 0.7, y0], [x1 - 0.7, y1]], 0.36, shade(BROWN, 0.6));
      pen.line([[x0 + 0.7, y0 + 0.1], [x1 - 0.7, y1 + 0.1]], 0.16, shade(BROWN, 1.25));
    }
    pen.line([[x0 + 1, 15.95], [X(c), 14.8], [x1 - 1, 15.95]], 0.22, '#3f3a36');
    pen.line([[X(c), 14.8], [X(c), 10.2]], 0.22, '#3f3a36');
    pen.disc(X(c), 10.2, 0.24, '#3f3a36');
  }
  pen.text('45798', X(-5.45), 11.1, 1.5, WHITE, 4.2, 'narrow');
  pen.text('K3', X(-5.45), 9.3, 1.25, WHITE, undefined, 'narrow');
  for (const [i, line] of ['15 t', '22 m2', '12 000'].entries()) pen.text(line, X(-10.2), 11.1 - i * 0.85, 0.62, WHITE, undefined, 'narrow');
  for (const x of [-22.95, 26.1]) patches(pen, X(x), 11.4);
}

function door(pen: SidePen, color: string): void {
  pen.fill(0, pen.width, pen.low, pen.high, color);
  boards(pen, 0, pen.width, pen.low, pen.high, 0.94, shade(color, 0.76));
  for (const x of [0.32, pen.width / 2, pen.width - 0.32]) pen.fill(x - 0.3, x + 0.3, pen.low, pen.high, shade(color, 0.93));
  pen.line([[0.9, 9.3], [0.9, 12.2]], 0.28, '#4c4540');
}

/** The end walls, of boards between two posts, under the arch of the roof. */
function ends(kit: Car): void {
  const pen = new FacePen(HALF, FLOOR - 0.1, 24.2, 16);
  pen.fill(-HALF, HALF, pen.low, pen.high, BROWN);
  boards(pen, -HALF, HALF, FLOOR + 0.35, pen.high, 0.94, shade(BROWN, 0.72));
  pen.text('45798', -6.1, 11.2, 1.1, WHITE, 3.2, 'narrow');
  const gable = mirrored([[HALF, pen.low], [HALF, 21], ...under(1).slice(1)]);
  for (const end of SIDES) {
    const x = end > 0 ? FRONT : -REAR;
    kit.paste(pen.canvas, atEnd(end, facePolygon(gable, x)));
    for (const a of [-3.77, 3.77]) kit.add(paint(BROWN), box(0.4, 16.2, 0.55, end * (x + 0.18), 15.4, a));
  }
}

/** A line below the roof, so many times as deep as its sheets are thick. */
const under = (deep: number): [number, number][] => ARCH.map(([a, y], i) => [a * (1 - 0.03 * deep), i ? y - 0.3 * deep : y]);

function roof(kit: Car): void {
  const sheet = paint('#b4b1a6');
  kit.add(sheet, prism([...mirrored(ARCH), ...mirrored(under(1)).reverse()], -27.76, 27.7));
  // it is dark on the inside, above the platform
  kit.add(paint('#5b4a42'), prism([...mirrored(under(0.9)), ...mirrored(under(1.6)).reverse()].map(([a, y]) => [a, y + 0.06] as const), -27.6, REAR - 0.02));
  const ridge = (x: number) => loft([-0.14, 0, 0.14].map((d) => mirrored(ARCH).map(([a, y]): [number, number, number] => (d ? [x + d, y, a] : [x, y + 0.11, a * 1.012]))));
  kit.add(sheet, ...SEAMS.map(ridge));
}

/** The platform, with a post at either corner that holds up the roof, a rail from one to the other, and grips at the corners of the body. */
function platform(kit: Car): void {
  const edge = BEAM - COMMON.long / 2;
  const x = edge - 0.1;
  kit.add(IRON, box(REAR - edge, 0.3, 16.4, (REAR + edge) / 2, FLOOR + 0.1, 0), bar([x, 12.9, -8.5], [x, 12.9, 8.5], 0.2));
  for (const s of SIDES) {
    kit.add(IRON, rod(0.17, 18.2, 'y', x, 12, s * 8.5, 8), box(0.6, 0.5, 0.6, edge + 0.1, 7.2, s * 8.3), bar([x, FLOOR, s * 3.2], [x, 12.9, s * 3.2], 0.2));
    kit.add(IRON, ...pipe([[REAR + 0.1, 7.9, s * 8.8], [REAR - 0.5, 8.2, s * 9], [REAR - 0.5, 13.6, s * 9], [REAR + 0.1, 13.9, s * 8.8]], 0.2));
  }
  steps(kit, edge + 0.1, edge + 3.7, [4.85, 2.95]);
  crank(kit, edge + 0.7, -1.1, 14.2);
}

export function covered(alloy: boolean): Car {
  const kit = new Car();
  const [coat, leaf] = [paint(BROWN), alloy ? ALLOY : shade(BROWN, 1.06)];
  underframe(kit, COMMON);
  flanked(kit, REAR, FRONT, FLOOR - 0.1, EAVES + 0.1, HALF, side);
  flanked(kit, ...DOOR, 7.65, 20.3, HALF + 0.43, (pen) => door(pen, leaf));
  const [c, wide] = [(DOOR[0] + DOOR[1]) / 2, DOOR[1] - DOOR[0]];
  for (const s of SIDES) {
    kit.add(coat, ...POSTS.map((x) => box(0.56, EAVES - 7.2, 0.4, x, (EAVES + 7.2) / 2, s * (HALF + 0.12))));
    kit.add(paint(leaf), box(wide - 0.04, 12.6, 0.36, c, 13.975, s * (HALF + 0.2)));
    // the rail that the door hangs from, as far as it can be pushed back, and the one below it
    kit.add(coat, box(20.6, 0.42, 0.62, 6.9, 20.52, s * (HALF + 0.24)), box(20.6, 0.3, 0.5, 6.9, 7.5, s * (HALF + 0.16)));
  }
  ends(kit);
  roof(kit);
  platform(kit);
  steps(kit, -3.9, 7.4, [3.85]);
  return kit;
}
