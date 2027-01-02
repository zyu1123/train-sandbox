import type { Livery } from '../../../data/trains';
import { type Assembly, box, facePolygon, rod, shade } from '../../drawing/build';
import { paint } from '../../drawing/ink';
import { type Car, GASKET, M, type SidePen, buildStreamliner, coupler, diamond, hung, oval, prism, slabUp } from '../kit';
import { onRelief, outlineOf, ruled, st, table } from './relief';

/** Limited expresses of the private railways. */

// ---------------------------------------------------------------------------
// Nankai 50000 series, "rapi:t". Measured from line-scan photographs of 50701
// and 50203, which show them square on. A helmet with a wrap-round window
// stands over a keel and a plough like a ship's bow, in front of a round body
// whose edge carries three lamps on each side.

const RAPIT = 143.3;
const RAPIT_MIDDLE = 133.3;
const RAPIT_FULL = st(36, 25.1, 5.9, 9.5, 13, 2.6, 0.9);

/** Where the round edge of the body is, which leans back. */
const rim = (y: number): number => 15.9 + (y - 9.3) * 0.313;
/** The centre line of the helmet behind its ridge, and how it curves away from there to both sides. */
const brow = table([16.2, 6.2], [21.2, 7.9], [22.4, 9.3], [23.4, 11], [24.4, 13.4], [25.1, 15.9], [25.4, 18.2], [25.6, 20.4]);
const SWEEP = 2.14;
const helmet = (a: number, y: number): number => brow(y) + (a / SWEEP) ** 2;
/** How far out the helmet has come at a distance behind the tip. */
const outAt = (d: number, y: number): number => SWEEP * Math.sqrt(Math.max(d - brow(y), 0));

const RAPIT_NOSE = [
  st(0, 4.6, 2.1, 1.1, 3.2, 6, 0),
  st(0.35, 6.3, 2.1, 1.25, 3.6, 5, 0),
  st(0.95, 8.6, 2.1, 1.35, 4.4, 4, 0.1),
  st(1.9, 12, 2.1, 1.5, 5.4, 3, 0.1),
  st(3.4, 15.6, 2.1, 1.8, 6, 2, 0.2),
  st(5.5, 16.2, 2.1, 2.5, 6.6, 1.35, 0.3),
  st(7.5, 17.6, 2, 3.4, 6.8, 1.2, 0.4),
  st(9.5, 20.5, 1.7, 4.5, 6.9, 1.2, 0.5),
  st(11.6, 22, 1.4, 5.6, 7, 1.2, 0.6),
  st(13.6, 23, 1.2, 6.6, 7.1, 1.25, 0.7),
  st(17.7, 24, 0.95, 8, 7.4, 1.35, 0.8),
  st(19.4, 24.3, 0.95, 8.4, 7.6, 1.45, 0.9),
  st(20.4, 24.5, 2.4, 8.55, 8, 1.6, 0.9),
  st(21.4, 24.6, 4.2, 8.7, 8.2, 1.6, 0.8),
  st(23, 24.6, 5.3, 8.85, 8.4, 1.6, 0.6),
  st(24.6, 24.6, 5.85, 9, 8.6, 1.6, 0.5),
  st(24.8, 25.3, 5.9, 9.5, 13.2, 2.6, 1.2),
  RAPIT_FULL,
];
/** The outline of the rim. The body draws in towards it at the bottom. */
const RAPIT_RIM = outlineOf(st(0, 25.3, 9, 9.5, 14.4, 2.6, 3.3));

const ORANGE = '#e88a2c';

/** An oval window: a thin bright rim, and glass that is paler where it catches the sky. */
function porthole(pen: SidePen, x: number, rx: number, ry = 3.86, y = 16.75, edge = '#8d9cb8'): void {
  pen.poly(oval(x, y, rx + 0.24, ry + 0.24), edge);
  pen.poly(oval(x, y, rx, ry), '#55615f');
  pen.poly(oval(x, y, rx, ry).filter(([, h]) => h > y + 0.9), '#87949a');
  pen.shineThrough(oval(x, y, rx, ry));
}

function sideRapit(pen: SidePen, livery: Livery, kind: string): void {
  const L = pen.width;
  const blue = livery.body;
  const seam = shade(blue, 0.5);
  const at = (d: number): number => L - d;
  pen.fill(0, L, pen.low, pen.high, blue);
  const door = (x0: number, x1: number, y0: number, y1: number, middle: number, rx: number): void => {
    pen.seam(x0, x1, y0, y1, seam, 0.2);
    porthole(pen, middle, rx);
  };
  const name = (x: number): void => {
    pen.fill(x - 1.4, x + 1.4, 22.4, 23.8, '#c9d0d6');
    pen.text(`50${kind === 'cab' ? 701 : kind === 'motor' ? 203 : 103}`, x, 7.9, 1.05, '#c4ccdc');
  };
  if (kind === 'cab') {
    // the hollow cheek under the helmet, in its own shadow
    pen.poly([[at(3.6), 16.4], [at(5.9), 15.6], [at(6.6), 12.4], [at(8.3), 10.6], [at(10.2), 9.9], [at(15.6), 9.9], [at(20.4), 16.6]], shade(blue, 0.42));
    pen.line([[at(1), 8.9], [at(5.5), 7.7], [at(17.6), 7.2], [at(28), 6.9]], 0.16, seam);
    for (let i = 0; i < 7; i++) pen.disc(at(5.5 + i * 2.02), 7.7 - i * 0.07, 0.32, shade(blue, 1.35));
    for (const x of [5.4, 14]) pen.line([[at(x), 7.4], [at(x - (x > 6 ? 1.6 : 0)), 1]], 0.12, seam);
    for (let i = 0; i < 17; i++) pen.line([[at(25 + i * 0.5), 24], [at(26.2 + i * 0.5), 25.6]], 0.2, '#1b2440');
    pen.seam(at(39.3), at(35.8), 7.1, 21.5, seam, 0.24);
    porthole(pen, at(37.4), 1, 3.5, 16.6, GASKET);
    for (const d of [35.3, 39.8]) pen.fill(at(d) - 0.12, at(d) + 0.12, 8.4, 17.8, '#aab6cc');
    for (let i = 0; i < 11; i++) porthole(pen, at(47.3 + i * 6.86), 2.63);
    pen.quiet(at(130), at(122), 17.9, 20.2);
    pen.text('rapi:t', at(126), 19, 2, '#dfe5ee');
    name(at(126));
    door(at(139.1), at(131.3), 6.4, 22.3, at(135.2), 1.64);
    pen.poly([[at(141.6), 21.7], [at(140.9), 20.9], [at(141.6), 20.1], [at(142.3), 20.9]], ORANGE);
  } else {
    door(at(12.4), at(4.65), 6.4, 22.3, at(8.4), 1.64);
    name(at(17.5));
    const count = kind === 'motor' ? 15 : 14;
    for (let i = 0; i < count; i++) porthole(pen, at(31.1 + i * 6.79), 2.63);
    if (kind !== 'motor') pen.seam(4, 7, 6.8, 21.4, seam, 0.2);
  }
}

/** The long cover over the machines on the roof, with grilles in its sides. */
function saddle(kit: Assembly, coat: string, x0: number, x1: number, grilles: number[]): void {
  kit.add(paint(shade(coat, 1.35)), prism([[5.5, 24.1], [5, 26.5], [4.7, 26.7], [-4.7, 26.7], [-5, 26.5], [-5.5, 24.1]], x0, x1));
  for (const x of grilles) for (const z of [-5.12, 5.12]) kit.add(M.grille, box(3, 0.85, 0.16, x, 25.7, z));
}

export function rapit(kind: string, livery: Livery): Car {
  const cab = kind === 'cab';
  const L = cab ? RAPIT : RAPIT_MIDDLE;
  const blue = paint(livery.body);
  return buildStreamliner({
    length: L,
    px: 14,
    endWall: livery.body,
    stations: cab ? RAPIT_NOSE : [{ ...RAPIT_FULL, d: 0 }],
    side: (pen) => sideRapit(pen, livery, kind),
    fit: (kit) => {
      const x = L / 2;
      const along = (d: number): number => x - d;
      if (kind === 'motor') {
        saddle(kit, livery.body, along(102.4), along(30.5), [-31, -5.5, 5, 30, 34]);
        for (const d of [21.2, 111]) diamond(kit, along(d), 24.9, 8, 7);
        kit.add(M.light, box(6.6, 1.5, 6, along(124.5), 25.6, 0), rod(0.6, 1.6, 'y', along(11), 25.7, 0, 10));
      } else {
        saddle(kit, livery.body, -x + 0.4, cab ? along(34.4) : x - 0.4, cab ? [24.6, 20.6, 4, 0, -6.5, -10.5, -34, -38, -60] : [44, 40, 14, 10, -14, -18, -42, -46]);
      }
      kit.add(M.dark, box(L - (cab ? 46 : 12), 0.8, 5, cab ? -16 : 0, 7, 0));
      for (const z of [-5.2, 5.2]) {
        const gear = cab ? [[-6.5, 6], [6, 4], [-27, 23], [18, 4], [-62, 6]] : [[-19, 4], [-12, 5], [-3, 9], [18, 5], [30, 4], [60, 4]];
        for (const [middle, long] of gear) kit.add(M.dark, hung(middle, long, z, 4.4, 4.4, 6.8));
      }
      coupler(kit, -x, -1, 5.2);
      if (!cab) {
        coupler(kit, x, 1, 5.2);
        return;
      }

      // the wedge in front of the cover on the roof
      kit.add(paint(shade(livery.body, 1.5)), slabUp([[along(29.9), 25.2], [along(29.9), 26.5], [along(34.5), 26.8], [along(34.5), 25.2]], 4.4));
      // the body behind the helmet, up to its leaning rim
      kit.add(blue, ruled(RAPIT_RIM, outlineOf(RAPIT_NOSE[16]), (y) => along(rim(y)), along(25)));
      // over the sill one sees past it into the cab
      const face = facePolygon(RAPIT_RIM.filter(([, y]) => y < 16.4), 0);
      const p = face.attributes.position;
      for (let i = 0; i < p.count; i++) p.setX(i, along(rim(p.getY(i))));
      face.computeVertexNormals();
      kit.add(paint(shade(livery.body, 1.5)), face);
      for (const side of [-1, 1]) {
        for (const [y, z, name] of [[20.7, 7.6, null], [16.7, 8.55, 'tail'], [13.1, 8.6, 'head']] as const) {
          const d = rim(y);
          kit.add(blue, rod(0.8, 5.2, 'x', along(d + 2.4), y, side * (z + 0.45), 10, 0));
          kit.add(M.dark, rod(0.86, 0.5, 'x', along(d - 0.1), y, side * z, 18));
          if (name) kit.lamp(name, 0.66, along(d - 0.3), y, side * z);
          else kit.add(M.bright, rod(0.66, 0.3, 'x', along(d - 0.3), y, side * z, 18));
        }
      }

      kit.add(blue, onRelief(L, helmet, 16.2, 25.6, 0, (y) => outAt(rim(y), y), 0, 26, 18));
      const sill = onRelief(L, (a) => helmet(a, 16.2), 15.7, 16.2, 0, () => outAt(rim(16), 16.2));
      kit.add(blue, sill);
      const pane = (y0: number, y1: number, from: (y: number) => number, to: (y: number) => number, rimmed = 0.22): void => {
        kit.add(M.black, onRelief(L, helmet, y0 - rimmed, y1 + rimmed, (y) => Math.max(from(y) - rimmed, 0.05), (y) => to(y) + rimmed, 0.05));
        kit.add(paint('#a9b6b6'), onRelief(L, helmet, y0, y1, from, to, 0.1));
      };
      pane(16.8, 21.4, () => 0.5, (y) => 6.1 - (y - 16.8) * 0.02);
      const [front, back] = [table([17, 16.8], [19.8, 17.1], [21.2, 17.8]), table([17, 17.2], [18, 18], [19.6, 18.7], [21.2, 18.9])];
      pane(17.1, 21.2, (y) => outAt(front(y), y), (y) => outAt(back(y), y), 0.12);
      // the ridge down the middle of the helmet, which becomes the keel
      const ridge: [number, number][] = [[2.9, 14.4], [3.5, 15.7], [4.3, 17.2], [5.5, 19], [6.7, 20.4], [7.8, 21.5], [9, 22.5], [10.8, 23.5], [13.1, 24.5], [15.4, 25.2], [17.8, 25.55], [20.6, 25.7]];
      const inner = [...ridge].reverse().map(([d, y]): [number, number] => [d + 2.6, y - 0.9]);
      kit.add(paint('#8296c4'), slabUp([...ridge, ...inner].map(([d, y]) => [along(d), y]), 0.4));
    },
  });
}
