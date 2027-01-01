import { bar, box, rod, shade } from '../../drawing/build';
import { paint } from '../../drawing/ink';
import { Car, M, loft, slab } from '../kit';
import { HALF, type Look, SHELL } from './df4d-shape';
import { hose, janney, pipe, yoke } from './gear';
import { type Point, type Spot, read } from './shell';

/** What stands out from a front of a DF4D. All of it is told for cab I, `s` being 1 on the right-hand side of the engine. */

const BLACK = paint('#3b3e40', 'bare');
/** What is seen through the slots of the plough. */
const HOLE = paint('#33302e', 'bare');
const HANDLE = paint('#b0382c', 'bare');

/** A strip along the front with this section, as (off the surface, height, from, to): the same as a belt of the shell, but with fewer steps, for short ones. */
const strip = (section: number[][], count: number) => loft(section.map(([off, y, from, to]) => SHELL.round(y, from, to, off, count)), 0.5);

/** The brow over the windscreens, the ledges to stand on, and the lower edge, which hangs deeper than that of the sides. */
function belts(kit: Car, p: Look): void {
  const deep = paint(p.deep);
  const way = (y: number, d: number): number => SHELL.way(y, d);
  kit.add(paint(p.light), SHELL.gutter([[0, -0.2], [0.2, -0.13], [0.28, 0.02], [0.2, 0.15], [0, 0.2]], 13.9));
  // as dark as the foot of the wall above it is drawn
  const hem = way(7.4, 7.35);
  kit.add(paint(shade(p.deep, 0.81)), SHELL.belt([[-0.3, 7.09], [0, 7.1], [0, 7.58]].map(([off, y]) => ({ off, y, from: -hem, to: hem }))));
  const ledge = (from: number, to: number, out: number, count: number) => strip([[-0.05, 9.95], [out - 0.05, 9.97], [out, 10.04], [out - 0.05, 10.11], [-0.05, 10.11]].map(([off, y]) => [off, y, from, to]), count);
  const [l0, l1] = [way(10.04, 1.9), way(10.04, 7.7)];
  kit.add(deep, ledge(-7.34, 7.34, 0.5, 14), ledge(l0, l1, 0.32, 10), ledge(-l1, -l0, 0.32, 10));
}

/** The apron below the front, and the plough with three slots on either side of the coupler. */
function plough(kit: Car, p: Look): void {
  const red = paint(p.plough);
  const around = (y: number, off: number, d: number) => ({ y, off, from: -SHELL.way(y, d), to: SHELL.way(y, d) });
  SHELL.plate(kit, paint(p.apron), [around(4.05, -0.3, 5.82), around(5.6, -0.3, 6.6), around(7.1, -0.3, 7.3), around(7.62, -0.3, 7.3)]);
  const lean: Point[] = [[1.29, -1.02], [2.6, -0.9], [4, -0.76]];
  SHELL.plate(kit, red, [around(1.29, -1.02, 3.54), around(2.6, -0.9, 4.5), around(4, -0.76, 5.5), around(4.06, -0.34, 5.6)]);
  for (const s of [1, -1]) {
    for (const [a0, a1, y0, y1] of [[1.15, 7.1, 3.1, 3.8], [0.8, 6.8, 2.3, 2.95], [0.4, 6.4, 1.45, 2.05]]) {
      const middle = (y0 + y1) / 2;
      const off = read(lean, middle) + 0.05;
      kit.add(HOLE, strip([[y0, 0.25], [middle, 0], [y1, 0.25]].map(([y, inset]) => [off, y, s > 0 ? a0 + inset : -a1 + inset, s > 0 ? a1 - inset : -a0 - inset]), 10));
    }
    // plates to step on along its foot
    kit.add(red, slab([[HALF - 2.6, s * 3.7], [HALF - 1.2, s * 4], [HALF - 1.35, s * 7.2], [HALF - 2, s * 8.3], [HALF - 2.9, s * 8.5]], 1.2, 1.34));
  }
}

/** The boxes with the lamps, and the big lamp in its cone on the hood. */
function lampBoxes(kit: Car, p: Look): void {
  const { from, to, low, high, y, white, red, r, coat } = p.lamps;
  const [mid, middle, wide, tall] = [(from + to) / 2, (low + high) / 2, to - from, high - low];
  for (const s of [1, -1]) {
    kit.add(paint(p.deep), slab([[HALF - 0.14, s * (from + 0.08)], [HALF - 0.14, s * (to - 0.08)], [HALF - 1.6, s * (to + 0.1)], [HALF - 1.6, s * (from + 0.08)]], low + 0.06, high - 0.06));
    kit.add(paint(coat), box(0.16, tall, wide, HALF - 0.08, middle, s * mid));
    kit.sign(wide - 0.24, tall - 0.24, (pen) => {
      const [w, h] = [wide / 2 - 0.12, tall - 0.24];
      pen.fill(-w, w, 0, h, p.isNew ? p.deep : '#a9afad');
      if (p.isNew) pen.seam(-w, w, 0, h, shade(p.deep, 0.6), 0.12);
      else for (let i = 0; i < 12; i++) pen.fill(-w + 0.1 + (i * w) / 6, -w + 0.2 + (i * w) / 6, 0.06, h - 0.06, '#c9cdca');
      for (const a of [...white, red]) {
        pen.disc(s * (mid - a), y - low - 0.12, r + 0.1, p.isNew ? '#d3d6d3' : '#5f6564');
      }
    }, (board) => board.translate(HALF + 0.015, middle, s * mid));
  }
  const roof = paint(p.roof);
  kit.add(roof, rod(1.55, 4.7, 'x', HALF - 4.05, 25.55, 0, 30, 1.17), rod(0.52, 0.5, 'y', HALF - 3.1, 26.95, 0, 14));
  kit.add(BLACK, rod(1.22, 0.2, 'x', HALF - 1.72, 25.55, 0, 30)).add(paint('#c9cdca'), rod(1.07, 0.1, 'x', HALF - 1.63, 25.55, 0, 28));
}

/** Three horns side by side on a rack over the cab, each a trumpet before a round chamber. */
function horns(kit: Car, p: Look): void {
  const brass = p.isFast ? paint('#8d8f8c') : M.brass;
  const wide = p.isNew ? 2.6 : 2.37;
  const x = HALF - (p.isNew ? 0.6 : 0);
  kit.add(BLACK, box(0.7, 0.22, wide * 2 + 1.5, x - 7.1, 28.02, 0), ...[-wide - 0.3, 0, wide + 0.3].map((z) => box(0.4, 0.9, 0.4, x - 7.1, 27.6, z)));
  for (const [z, back] of [[-wide, 0], [0, 0.4], [wide, 0]]) {
    kit.add(BLACK, rod(0.16, 0.9, 'x', x - 6.25 - back, 28.72, z, 8), rod(0.17, 0.75, 'x', x - 5.45 - back, 28.72, z, 14, 0.52)).add(brass, rod(0.43, 0.06, 'x', x - 5.07 - back, 28.72, z, 14));
    kit.add(BLACK, rod(0.52, 0.5, 'x', x - 6.95 - back, 28.72, z, 14), box(0.42, 0.7, 0.62, x - 6.95 - back, 28.3, z));
  }
}

/** The rails, the wipers, and the lamps on the corners. */
function fittings(kit: Car, p: Look): void {
  const rail = paint(shade(p.light, 0.68), 'bare');
  const { rail: r, round } = p;
  for (const s of [1, -1]) {
    const on = (a: number, y: number, off: number): Spot => [SHELL.nose(y, a) + off, y, s * a];
    kit.add(rail, ...pipe(0.2, on(r.from, r.y, 0), on(r.from, r.y, 0.36), on((r.from + r.to) / 2, r.y, 0.37), on(r.to, r.y, 0.36), on(r.to, r.y, 0)));
    kit.add(rail, ...pipe(0.2, ...SHELL.round(round.y, s * SHELL.way(round.y, round.from), s * SHELL.way(round.y, round.to), 0.3, 4)));
    if (p.isNew) {
      kit.add(BLACK, ...pipe(0.15, on(4.34, 16.37, 0.1), on(4.34, 16.37, 0.36), on(6.6, 18.3, 0.3)), bar(on(7, 19.8, 0.24), on(6.27, 17.3, 0.24), 0.17), rod(0.22, 0.3, 'x', SHELL.nose(16.37, 4.34) + 0.12, 16.37, s * 4.34, 10));
      continue;
    }
    kit.add(BLACK, box(0.4, 0.34, 0.5, SHELL.nose(22.6, 5.13) + 0.18, 22.6, s * 5.13), ...pipe(0.14, on(5.05, 22.55, 0.36), on(3.45, 20.62, 0.24)), bar(on(1.7, 20.56, 0.22), on(4.3, 20.56, 0.22), 0.17));
    kit.add(paint(p.isFast ? p.light : '#b5302a'), box(0.8, 1.25, 0.5, HALF - 3.05, 22.25, s * 9.3));
    if (!p.isFast) kit.add(paint('#e4e4dd'), rod(0.2, 0.7, 'x', HALF - 4.5, 14.8, s * 9.96, 12, 0.36));
  }
}

/** An upright rail beside a door, which on the later engines bends over into the wall at its top. */
export function handrail(kit: Car, p: Look, x: number, s: number): void {
  const z = s * 10.18;
  const foot = 9.12;
  const coat = paint(p.isNew ? '#c9cbc8' : p.isFast ? shade(p.deep, 0.85) : '#b9aba6', 'bare');
  const bracket = paint(p.isFast ? shade(p.light, 0.85) : p.isNew ? '#c9cbc8' : shade(p.deep, 1.1), 'bare');
  kit.add(coat, bar([x, foot, z], [x, p.post, z], 0.2));
  if (p.isNew) kit.add(coat, bar([x, p.post - 0.05, z], [x, p.post + 0.28, s * 9.7], 0.2));
  kit.add(bracket, ...(p.isNew ? [foot + 0.1] : [foot + 0.1, p.post - 0.1]).map((y) => box(0.32, 0.22, 0.5, x, y, s * 9.98)));
}

/** The coupler, the lever that opens it, and the hoses for the brakes and for the main air. */
function couplings(kit: Car, p: Look): void {
  janney(kit, HALF + 1.39, 5.3);
  yoke(kit, HALF + 1.39, 5.3);
  const [x, cock] = [HALF - 1.6, paint(p.isFast ? '#cfa53c' : '#c3c6c4')];
  for (const [a, end] of [[3.3, 2.87], [-4, -4.2]]) {
    kit.add(cock, box(0.7, 0.42, 0.42, x + 0.2, 6.25, a)).add(HANDLE, bar([x + 0.45, 6.6, a], [x + 0.5, 6.25, a + Math.sign(a) * 0.85], 0.14));
    kit.add(BLACK, ...hose([x + 0.45, 6.1, a], [x + 1.1, 4.2, (a + end) / 2], [x + 0.5, 2.2, end], 0.23));
  }
  kit.add(cock, box(0.7, 0.45, 0.45, x + 0.3, 4.95, -2.9)).add(HANDLE, bar([x + 0.55, 5.2, -2.9], [x + 0.55, 4.7, -3.65], 0.15));
  kit.add(BLACK, ...hose([x + 0.6, 4.8, -2.9], [x + 1.6, 2, -2.75], [x + 0.75, 1.8, -0.95], 0.31));
  const lever = p.isNew ? HANDLE : M.bright;
  kit.add(lever, ...pipe(0.17, [x + 0.1, 4.2, 6.7], [x + 0.15, 5.3, 6.74], [x + 0.3, 5.2, 5.8], [x + 0.6, 4.45, 1.3], [x + 0.6, 4, 0.3])).add(paint(p.apron), box(0.5, 0.7, 0.2, x + 0.05, 5.2, 5.9));
  // for running with a second engine: sockets, and cocks of one more pipe
  if (p.isNew) {
    const skin = SHELL.nose(6.2, 5.8) - 0.3;
    for (const s of [1, -1]) kit.add(cock, rod(0.24, 0.6, 'x', skin + 0.2, 6.2, s * 5.8, 10)).add(HANDLE, rod(0.17, 0.12, 'x', skin + 0.55, 6.2, s * 5.8, 10));
    kit.add(BLACK, box(0.4, 0.8, 0.75, SHELL.nose(8.6, 4.05) + 0.1, 8.6, -4.05), box(0.2, 0.18, 0.6, SHELL.nose(8.6, 4.05) + 0.3, 8.62, -4.35));
  }
  if (p.isFast) for (const [y, a] of [[8.8, 4], [9.2, 6.8]]) kit.add(paint(shade(p.light, 0.8)), rod(0.34, 0.5, 'x', SHELL.nose(y, a) + 0.15, y, -a, 12));
}

/** Everything that stands out from a front, and the rails beside the door behind it. */
export function front(p: Look): Car {
  const kit = new Car();
  belts(kit, p);
  plough(kit, p);
  lampBoxes(kit, p);
  horns(kit, p);
  fittings(kit, p);
  couplings(kit, p);
  for (const s of [1, -1]) for (const d of [8.58, 12.89]) handrail(kit, p, HALF - d, s);
  return kit;
}
