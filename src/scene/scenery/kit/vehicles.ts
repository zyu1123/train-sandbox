import { type Paint, lamplit, paint } from '../../drawing/ink';
import { here } from './country';
import { type Drawing, drawing } from './sheet';
import type { Site } from './site';
import { TOWN } from './town';

/**
 * What drives on the roads. Every one of them stands with its nose towards the
 * viewer and its middle at (u, v, w), and is given as seen from its right-hand
 * side: `x` along it with the nose to the right, and up. No make of any maker.
 */

type Point = readonly [x: number, up: number];

const GLASS = paint('#6d8288', 'bare');
const TYRE = paint('#3d3834', 'bare');
const HUB = paint('#b4b3a8', 'bare');
/** They are lit at night, but for those of a car that is parked. */
const [LAMP, TAIL] = [paint('#f3ecd6', 'head'), paint('#c23a2a', 'tail')];
const [LAMP_OFF, TAIL_OFF] = [paint('#f3ecd6', 'bare'), paint('#4e0f0c', 'bare')];
/** The windows of a bus, in which there is light. */
const LIT_GLASS = paint('#6d8288', 'inner');
const PLATE = paint('#efe9d8', 'bare');
const SMALL_PLATE = paint('#f0cf55', 'bare');
export const UNDER = paint('#4b4641');

/** One side of a vehicle, or the other: what is drawn there keeps to its place along it, and lettering still reads from left to right. */
class Flank {
  constructor(
    private readonly b: Site,
    private readonly half: number,
    private readonly to: 1 | -1,
  ) {}

  shape(coat: Paint, points: readonly Point[], out = 0.12): this {
    this.b.shape(coat, this.to > 0 ? points : points.map(([x, v]): Point => [-x, v]).reverse(), this.half + out);
    return this;
  }

  rect(coat: Paint, x0: number, x1: number, v0: number, v1: number, out = 0.12): this {
    this.b.rect(coat, Math.min(x0 * this.to, x1 * this.to), Math.max(x0 * this.to, x1 * this.to), v0, v1, this.half + out);
    return this;
  }

  disc(coat: Paint, x: number, v: number, r: number, out = 0.12, sides = 12): this {
    this.b.disc(coat, x * this.to, v, r, this.half + out, sides);
    return this;
  }

  drawn(what: Drawing, x: number, v: number, out = 0.14): this {
    this.b.drawn(what, x * this.to, v, this.half + out);
    return this;
  }
}

/** Work on both sides of a vehicle that is so wide. */
export function flanks(b: Site, half: number, make: (side: Flank) => void): void {
  b.at(0, 0, 0, () => make(new Flank(b, half, 1)), -Math.PI / 2);
  b.at(0, 0, 0, () => make(new Flank(b, half, -1)), Math.PI / 2);
}

/** A solid with this outline from the side, so wide to either side. */
export const hull = (b: Site, coat: Paint, outline: readonly Point[], half: number, casts = true): Site => b.at(0, 0, 0, () => b.prism(coat, outline, -half, half, casts), -Math.PI / 2);

/** Wheels on both sides, at these places along it. Those with hubs in a colour of their own are made rounder, to be looked at from nearby. */
export function wheels(b: Site, half: number, r: number, at: readonly number[], wide = 1.7, hub: Paint = HUB): void {
  const [sides, round] = hub === HUB ? [11, 8] : [18, 14];
  b.at(0, 0, 0, () => {
    for (const x of at) {
      for (const s of [-1, 1]) {
        b.rod(TYRE, [x, r, s * (half - wide)], [x, r, s * (half + 0.16)], r, { sides });
        b.at(x, r, s * (half + 0.22), () => {
          b.disc(hub, 0, 0, r * 0.52, 0, round);
          if (hub !== HUB) b.disc(TYRE, 0, 0, r * 0.2, 0.06, 8);
        }, s > 0 ? 0 : Math.PI);
      }
    }
  }, -Math.PI / 2);
}

/** The light of its lamps on the road before it, given by where they are. */
export const lightsRoad = (b: Site, nose: number, v: number, strong = 1.1): Site => b.beam([0, v, nose + 0.3], [0, v - 9, nose + 50], 86, 0.75, { hue: [1, 0.93, 0.74], strong, air: 0.16 });

/** Lamps, a bumper and a number plate at both ends of something from `rear` to `nose`. */
function lamps(b: Site, half: number, nose: number, rear: number, v: number, { wide = 1.8, high = 1.3, small = false, off = false }: { wide?: number; high?: number; small?: boolean; off?: boolean } = {}): void {
  const plate = small ? SMALL_PLATE : PLATE;
  const [lamp, tail] = off ? [LAMP_OFF, TAIL_OFF] : [LAMP, TAIL];
  if (!off) lightsRoad(b, nose, v + high / 2);
  for (const s of [-1, 1]) {
    const u = s * (half - 0.5 - wide / 2);
    b.rect(SIDE_TRIM, u - wide / 2 - 0.25, u + wide / 2 + 0.25, v - 0.25, v + high + 0.25, nose + 0.08).rect(lamp, u - wide / 2, u + wide / 2, v, v + high, nose + 0.16);
    b.at(0, 0, 0, () => b.rect(tail, u - wide * 0.35, u + wide * 0.35, v, v + high * 1.3, rear + 0.12), Math.PI);
  }
  b.rect(SIDE_TRIM, -1.6, 1.6, v - 1.8, v - 0.2, nose + 0.08).rect(plate, -1.4, 1.4, v - 1.6, v - 0.4, nose + 0.16);
  b.at(0, 0, 0, () => b.rect(plate, -1.4, 1.4, v - 1.4, v - 0.2, rear + 0.14), Math.PI);
}

/** The outline of a car: from its rear along the bottom to its nose, up over the bonnet, the roof, and down again. */
interface Shape {
  long: number;
  half: number;
  /** The body up to the lower edge of the windows, and the cabin on it: bottom rear, bottom front, top front, top rear. */
  body: readonly Point[];
  cabin: readonly [Point, Point, Point, Point];
  /** Pillars between the windows. */
  doors: readonly number[];
  axles: readonly [number, number];
  small?: boolean;
}

const SHAPES = {
  /** As short as the law wants them that pay the least tax, and high. */
  kei: { long: 11.3, half: 4.9, body: [[-11.3, 1.7], [11.2, 1.7], [11.3, 4.6], [10.5, 6.2], [7.4, 6.9], [-11.3, 6.9]], cabin: [[-11, 6.8], [7.6, 6.8], [4.5, 11.4], [-10.4, 11.4]], doors: [-5.4, 0.4], axles: [7.4, -7.6], small: true },
  hatch: { long: 13.4, half: 5.5, body: [[-13.4, 1.7], [13.3, 1.7], [13.4, 4.3], [12.4, 5.9], [6.8, 6.8], [-13, 7], [-13.4, 5]], cabin: [[-13, 6.9], [7, 6.7], [2.4, 10.7], [-10.2, 10.7]], doors: [-7, -0.8], axles: [8.6, -8.4] },
  saloon: { long: 15, half: 5.6, body: [[-15, 1.7], [14.9, 1.7], [15, 4.2], [14, 5.7], [7.4, 6.6], [-9, 6.8], [-14.6, 6.4], [-15, 5]], cabin: [[-10.4, 6.6], [7.6, 6.5], [2.6, 10.2], [-6.4, 10.2]], doors: [-6, -0.6], axles: [9.6, -9.4] },
  cab: { long: 14.7, half: 5.6, body: [[-14.7, 1.7], [14.6, 1.7], [14.7, 4.6], [13.8, 6.4], [9.4, 7.2], [-14.7, 7.2]], cabin: [[-14.3, 7.1], [9.6, 7.1], [5.2, 11.9], [-13, 11.9]], doors: [-6.6, 1], axles: [9.6, -9] },
} satisfies Record<string, Shape>;
export type CarShape = keyof typeof SHAPES;

const SIDE_TRIM = paint('#5a544d', 'bare');

/** A car. `roof` colours its cabin another way than the rest; one that is parked has its lamps off. */
export function motorCar(b: Site, colour: string, shape: CarShape = 'hatch', { roof = colour, u = 0, v = 0, w = 0, turn = 0, parked = false }: { roof?: string; u?: number; v?: number; w?: number; turn?: number; parked?: boolean } = {}): void {
  const { long, half, body, cabin, doors, axles, small }: Shape = SHAPES[shape];
  const [coat, top] = [paint(colour), paint(roof)];
  const [[rx, rv], [fx, fv], [tx, tv], [bx, bv]] = cabin;
  /** How far along the slanting front and back windows are at a height. */
  const [front, back] = [(at: number): number => fx + ((tx - fx) * (at - fv)) / (tv - fv), (at: number): number => rx + ((bx - rx) * (at - rv)) / (bv - rv)];
  b.at(u, v, w, () => {
    hull(b, coat, body, half);
    hull(b, top, cabin, half - 0.45);
    const [low, high] = [fv + 0.4, tv - 0.7];
    flanks(b, half - 0.45, (side) => {
      const posts = [back(low) + 0.8, ...doors, front(low) - 0.9];
      for (let i = 0; i + 1 < posts.length; i++) {
        const [a, c] = [posts[i] + 0.35, posts[i + 1] - 0.35];
        const [first, last] = [i === 0, i + 2 === posts.length];
        side.shape(GLASS, [[a, low], [c, low], [last ? front(high) - 0.9 : c, high], [first ? back(high) + 0.8 : a, high]]);
      }
    });
    flanks(b, half, (side) => {
      side.rect(SIDE_TRIM, -long + 1.4, long - 1.6, 1.75, 2.5, 0.1).rect(SIDE_TRIM, doors[1] - 0.1, doors[1] + 0.1, 2.6, fv - 0.3, 0.1);
      for (const x of doors) side.rect(PLATE, x + 0.9, x + 2.1, fv - 1.5, fv - 1.1, 0.16);
    });
    // the glass in front and behind
    b.facet(GLASS, [[0.7 - half, low, front(low) + 0.12], [half - 0.7, low, front(low) + 0.12], [half - 1.1, high, front(high) + 0.12], [1.1 - half, high, front(high) + 0.12]], false);
    b.at(0, 0, 0, () => b.facet(GLASS, [[0.8 - half, low + 0.2, 0.12 - back(low)], [half - 0.8, low + 0.2, 0.12 - back(low)], [half - 1.1, high, 0.12 - back(high)], [1.1 - half, high, 0.12 - back(high)]], false), Math.PI);
    b.rect(SIDE_TRIM, 1.9 - half, half - 1.9, 3.1, 4, long + 0.1);
    lamps(b, half, long, long, 3.6, { small, off: parked });
    for (const s of [-1, 1]) b.block(coat, s * (half + 0.4) - 0.5, s * (half + 0.4) + 0.5, fv, fv + 0.9, front(low) - 2.6, front(low) - 1.8, false);
    wheels(b, half, 2, axles);
  }, turn);
}

const TAXI_LAMP = (): Drawing => drawing('taxi:lamp', 4.6, 1.7, (pen) => pen.ground('#f3e7b8').text(here('TAXI', '出租', 'TAXI'), 2.3, 0.85, 1.3, '#3b332a', { type: here('latin', 'heavy', 'latin'), max: 4 }));

export function taxi(b: Site, colour: string): void {
  motorCar(b, colour, 'cab');
  b.block(paint('#f3e7b8', 'lamp'), -2.4, 2.4, 11.9, 13.4, 0.4, 1.8, false).drawn(TAXI_LAMP(), 0, 11.75, 1.9);
  flanks(b, 5.6, (side) => side.rect(paint('#efe6cf'), -13, 12.6, 4.4, 5.1, 0.1).drawn(drawing('taxi:door', 7, 1.6, (pen) => pen.ground(colour).text(here(`${TOWN}交通`, '出租汽车', 'CITY CAB'), 3.5, 0.8, 1.2, '#f4eedd', { type: 'round', max: 6.6 })), -2.8, 2.7));
}

/** A van for parcels and tradesmen, with the name of whoever sent it on its side. */
export function van(b: Site, colour: string, sign?: Drawing, { stripe, blue = false }: { stripe?: string; blue?: boolean } = {}): void {
  const half = 5.6;
  hull(b, paint(colour), [[-15.4, 1.8], [15.2, 1.8], [15.4, 5.4], [14.4, 7.4], [10.4, 13.2], [9.4, 13.7], [-15.4, 13.7]], half);
  flanks(b, half, (side) => {
    side.shape(GLASS, [[6.6, 7.9], [13, 7.9], [10, 12.5], [6.6, 12.5]]).rect(SIDE_TRIM, 5.9, 6.1, 2.6, 13).rect(SIDE_TRIM, -5.2, -5, 2.6, 13).rect(SIDE_TRIM, -14, 14, 1.8, 2.5, 0.1);
    if (stripe) side.rect(paint(stripe), -15.2, 5.9, 5, 6.4, 0.1).rect(paint(stripe), 6.1, 14.8, 5, 6.4, 0.1);
    if (sign) side.drawn(sign, -4.8, 7.6);
    else side.rect(GLASS, -13.8, -5.8, 8, 12.4).rect(GLASS, -4.4, 5.4, 8, 12.4);
  });
  b.facet(GLASS, [[-4.7, 7.9, 14.25], [4.7, 7.9, 14.25], [4.3, 12.7, 10.9], [-4.3, 12.7, 10.9]], false);
  b.at(0, 0, 0, () => b.rect(GLASS, -4.4, 4.4, 8.2, 12.6, 15.55).rect(SIDE_TRIM, -0.1, 0.1, 2.6, 8, 15.55), Math.PI);
  if (blue) b.block(lamplit('#c4483a'), -4.6, 4.6, 13.7, 14.9, 8.4, 9.9, false);
  lamps(b, half, 15.4, 15.4, 4, { wide: 1.6 });
  wheels(b, half, 2.1, [10.2, -9.6]);
}

/** The cab of a lorry, with its nose at `nose`. */
export function lorryCab(b: Site, colour: string, nose: number, half: number, long: number, high: number, floor = 3): void {
  const rear = nose - long;
  hull(b, paint(colour), [[rear, floor], [nose, floor], [nose + 0.2, high * 0.55], [nose - 0.9, high], [rear, high]], half);
  flanks(b, half, (side) => {
    side.shape(GLASS, [[rear + 1.7, high * 0.56], [nose - 0.7, high * 0.56], [nose - 1.5, high - 1.5], [rear + 1.7, high - 1.5]]).rect(SIDE_TRIM, rear + 1, rear + 1.2, floor + 1.4, high - 0.9).rect(UNDER, rear, nose, floor, floor + 1, 0.1);
    side.rect(PLATE, rear + 1.8, rear + 3, high * 0.47, high * 0.47 + 0.45, 0.16);
  });
  b.facet(GLASS, [[0.8 - half, high * 0.56, nose + 0.32], [half - 0.8, high * 0.56, nose + 0.32], [half - 1, high - 1.3, nose - 0.5], [1 - half, high - 1.3, nose - 0.5]], false);
  b.rect(UNDER, 0.6 - half, half - 0.6, floor + 0.2, floor + 1.8, nose + 0.12).rect(PLATE, -1.6, 1.6, floor + 0.3, floor + 1.6, nose + 0.2);
  lightsRoad(b, nose, floor + 2.8);
  for (const s of [-1, 1]) {
    b.rect(LAMP, s * (half - 1.7) - 1.1, s * (half - 1.7) + 1.1, floor + 2.2, floor + 3.5, nose + 0.22).block(UNDER, s * (half + 0.7) - 0.4, s * (half + 0.7) + 0.4, high * 0.6, high * 0.86, nose - 0.9, nose - 0.1, false);
  }
}

/** The frame under a lorry, from its rear on. */
export const chassis = (b: Site, rear: number, nose: number, half: number, floor: number): Site => hull(b, UNDER, [[rear, floor - 1.6], [nose, floor - 1.6], [nose, floor], [rear, floor]], half - 1.6);

/** A small lorry of the shortest sort, with an open tray and what is on it. */
export function keiTruck(b: Site, colour: string, load?: (b: Site) => void): void {
  const half = 4.9;
  lorryCab(b, colour, 11.2, half, 7.6, 12, 2);
  chassis(b, -11.2, 5, half, 3.6);
  const coat = paint(colour);
  hull(b, coat, [[-11.3, 3.6], [3.4, 3.6], [3.4, 4.3], [-11.3, 4.3]], half);
  hull(b, coat, [[-11.3, 4.3], [-10.8, 4.3], [-10.8, 6.4], [-11.3, 6.4]], half, false);
  b.at(0, 0, 0, () => {
    for (const s of [-1, 1]) b.block(coat, -11.3, 3.4, 4.3, 6.4, s * half - (s > 0 ? 0.5 : 0), s * half + (s > 0 ? 0 : 0.5));
  }, -Math.PI / 2);
  if (load) b.at(0, 4.3, -4, () => load(b));
  b.at(0, 0, 0, () => {
    for (const s of [-1, 1]) b.rect(TAIL, s * 3.8 - 0.7, s * 3.8 + 0.7, 2.5, 3.5, 11.4);
    b.rect(SMALL_PLATE, -1.4, 1.4, 2.3, 3.5, 11.4);
  }, Math.PI);
  wheels(b, half, 2, [7.6, -7.4]);
}

/** A lorry with a box on it. */
export function boxTruck(b: Site, cab: string, box: string, sign?: Drawing): void {
  const half = 7.6;
  lorryCab(b, cab, 28, half, 9.6, 17.4);
  chassis(b, -28, 19, half, 5.4);
  const coat = paint(box, 'ribs');
  hull(b, coat, [[-28, 5.4], [17.4, 5.4], [17.4, 24.4], [-28, 24.4]], half + 0.2);
  flanks(b, half + 0.2, (side) => {
    side.rect(HUB, -28, 17.4, 5.4, 6.1, 0.1).rect(HUB, -28, 17.4, 23.7, 24.4, 0.1);
    if (sign) side.drawn(sign, -5.3, 9);
    side.rect(UNDER, -10, 8, 2.4, 3, 0).rect(UNDER, -8.6, -8, 3, 5.4, 0).rect(UNDER, 6, 6.6, 3, 5.4, 0);
  });
  b.at(0, 0, 0, () => {
    b.rect(HUB, -7.4, 7.4, 5.8, 24, 28.1).rect(paint(box), -6.8, -0.15, 6.6, 23.4, 28.2).rect(paint(box), 0.15, 6.8, 6.6, 23.4, 28.2);
    for (const u of [-1.1, 1.1]) b.rect(SIDE_TRIM, u - 0.12, u + 0.12, 7.2, 22.8, 28.35);
    for (const s of [-1, 1]) b.rect(TAIL, s * 6 - 1.2, s * 6 + 1.2, 3.4, 4.6, 28.1);
    b.rect(PLATE, -1.6, 1.6, 3.2, 4.6, 28.1);
  }, Math.PI);
  wheels(b, half, 3, [21.6, -17], 2.4);
}

/** A tractor for a trailer, and the trailer with a container on it, given as whatever draws that from its lower edge on. */
export function trailer(b: Site, cab: string, load: (b: Site) => void): void {
  const half = 8;
  lorryCab(b, cab, 51, half, 13, 20.4);
  chassis(b, 18, 40, half, 6);
  hull(b, UNDER, [[-51, 4.8], [35, 4.8], [35, 6.6], [-51, 6.6]], 4.2);
  for (const x of [-49.6, -20, 12, 33.6]) hull(b, UNDER, [[x - 1, 5.4], [x + 1, 5.4], [x + 1, 6.7], [x - 1, 6.7]], half, false);
  b.at(0, 6.7, 0, () => load(b));
  b.at(0, 0, 0, () => {
    b.block(UNDER, -8, 8, 4.4, 6, 50.4, 51, false);
    for (const s of [-1, 1]) b.rect(TAIL, s * 6.2 - 1.3, s * 6.2 + 1.3, 4.6, 5.8, 51.1);
    b.rect(PLATE, -1.7, 1.7, 3.2, 4.6, 51.1);
    // the axles at the back, and the springs between them and the frame
    for (const w of [31, 39, 47]) b.rod(UNDER, [-6, 3.1, w], [6, 3.1, w], 0.7, { sides: 5 });
    for (const s of [-1, 1]) b.block(UNDER, s * 3.4 - 0.4, s * 3.4 + 0.4, 3, 4.9, 29, 49, false);
  }, Math.PI);
  wheels(b, half, 3.1, [44, 24.6, -31, -39, -47], 2.6);
}

export interface Livery {
  /** From the top to the bottom. */
  body: string;
  band: string;
  line?: string;
}

/** Where a bus goes to, as its front says. */
const destination = (text: string): Drawing => drawing(`bus:${text}`, 9.6, 2, (pen) => pen.ground('#33302d').text(text, 4.8, 1, 1.35, '#f2b23e', { type: 'plain', max: 9 }));

/** A town bus. People get in from the pavement, by the door in front and the one in the middle: on its left in Japan, and on its right in China. */
export function bus(b: Site, { body, band, line = '#efe6cf' }: Livery, to: string): void {
  const [half, long] = [8.3, 35.4];
  const kerb = here(1, -1, -1);
  hull(b, paint(body), [[-long, 2.2], [long, 2.2], [long, 9.2], [long - 0.7, 19.4], [long - 1.6, 20.4], [1.2 - long, 20.4], [-long, 19.6]], half);
  hull(b, paint('#ddd6c4'), [[-22, 20.3], [-10, 20.3], [-10.8, 21.8], [-21.2, 21.8]], 5, false);
  flanks(b, half, (side) => side.rect(paint(band), -long, long, 4.4, 8.4, 0.08).rect(paint(line), -long, long, 8.4, 9, 0.08).rect(UNDER, -long + 1, long - 1, 2.2, 3, 0.1));
  /** Something flat on one of the sides, given by how far it is from the middle of the bus towards its rear. */
  const on = (side: number) => (coat: Paint, x0: number, x1: number, y0: number, y1: number, out: number): void => void b.rect(coat, side > 0 ? x0 : -x1, side > 0 ? x1 : -x0, y0, y1, half + out);
  // away from the pavement there are windows only, and an emergency exit at the end
  b.at(0, 0, 0, () => {
    const flat = on(-kerb);
    for (let i = 0; i < 8; i++) flat(LIT_GLASS, 25.7 - i * 8.1, 33 - i * 8.1, 10.4, 17.8, 0.12);
    flat(SIDE_TRIM, 33, 33.2, 3.4, 18, 0.1);
  }, (-kerb * Math.PI) / 2);
  b.at(0, 0, 0, () => {
    const flat = on(kerb);
    for (const [x0, x1] of [[-30, -25], [-24.4, -17.2], [-16.6, -9.4], [4.6, 11.8], [12.4, 19.6], [20.2, 27.4], [28, 33.4]]) flat(LIT_GLASS, x0, x1, 10.4, 17.8, 0.12);
    flat(SIDE_TRIM, -34.4, -30.6, 3, 18.4, 0.1);
    flat(SIDE_TRIM, -6.4, 3.6, 3, 18.4, 0.1);
    for (const [x0, x1] of [[-34, -32.7], [-32.3, -31], [-5.8, -1.7], [-1.1, 3]]) flat(LIT_GLASS, x0, x1, 4, 17.6, 0.2);
  }, (kerb * Math.PI) / 2);
  b.facet(GLASS, [[-7.6, 8.6, long + 0.12], [7.6, 8.6, long + 0.12], [7.4, 16.6, long - 0.42], [-7.4, 16.6, long - 0.42]], false);
  b.at(0, 17, long - 0.42, () => b.drawn(destination(to), 0, 0, 0.05));
  lightsRoad(b, long, 5.6);
  b.rect(paint(band), -8.3, 8.3, 4.4, 7.6, long + 0.08).rect(LAMP, -7.4, -4.8, 4.9, 6.3, long + 0.15).rect(LAMP, 4.8, 7.4, 4.9, 6.3, long + 0.15).rect(PLATE, -1.7, 1.7, 3, 4.3, long + 0.15);
  b.at(0, 0, 0, () => {
    b.rect(LIT_GLASS, -6.6, 6.6, 11, 17.6, long + 0.12).rect(paint(band), -8.3, 8.3, 4.4, 8.4, long + 0.08).rect(TAIL, -7.4, -5.6, 5.2, 8, long + 0.15).rect(TAIL, 5.6, 7.4, 5.2, 8, long + 0.15).rect(PLATE, -1.7, 1.7, 3, 4.3, long + 0.15);
    for (const v of [5, 5.8, 6.6]) b.rect(SIDE_TRIM, -3.4, 3.4, v, v + 0.3, long + 0.15);
  }, Math.PI);
  for (const s of [-1, 1]) b.block(UNDER, s * 9 - 0.4, s * 9 + 0.4, 12, 16, long - 0.6, long + 0.4, false).block(UNDER, s * 8.4 - 0.6, s * 8.4 + 0.6, 15.2, 15.8, long - 0.6, long - 0.1, false);
  wheels(b, half, 3.2, [22, -18.6], 2.4);
}

/** A pumper of the fire brigade: red, with hoses, a ladder on its roof and a lamp that turns. */
export function fireEngine(b: Site): void {
  const [half, red, chrome] = [7.8, paint('#b7352a'), paint('#c9c7bc')];
  lorryCab(b, '#b7352a', 26.6, half, 15.4, 17);
  chassis(b, -26.5, 12, half, 5);
  hull(b, red, [[-26.6, 4], [10.8, 4], [10.8, 16.4], [-26.6, 16.4]], half);
  flanks(b, half, (side) => {
    side.shape(GLASS, [[12.4, 9.4], [17.6, 9.4], [17.6, 15.4], [12.4, 15.4]]).rect(paint('#efe6cf'), -26.4, 10.6, 5, 5.7, 0.1);
    for (const x of [-25.6, -13.6, -1.6]) {
      side.rect(chrome, x, x + 11.2, 6.6, 15.4);
      for (let v = 7.4; v < 15.2; v += 1.1) side.rect(SIDE_TRIM, x + 0.3, x + 10.9, v, v + 0.16, 0.2);
    }
    side.drawn(drawing('fire:door', 6, 1.6, (pen) => pen.ground('#b7352a').text(here(`${TOWN}消防`, '消防', 'FIRE'), 3, 0.8, 1.05, '#f4eedd', { type: 'plain', max: 5.8 })), 18.8, 6.2);
  });
  // the ladder lies along the roof
  b.at(0, 16.4, 0, () => {
    for (const s of [2, 5]) b.block(chrome, -25, 8, 1.6, 2.3, s - 0.25, s + 0.25, false);
    for (let x = -24; x < 8; x += 2.6) b.block(chrome, x, x + 0.4, 1.7, 2.2, 2, 5, false);
    for (const x of [-22, 5]) b.block(UNDER, x, x + 0.8, 0, 1.6, 1.6, 5.4, false);
    b.rod(paint('#d9c9a0'), [-20, 1, -3], [2, 1, -3], 1, { sides: 7 });
  }, -Math.PI / 2);
  b.shine([0, 19.4, 22.3], 60, { hue: [1, 0.2, 0.12], strong: 0.9, air: 0.3 });
  b.block(lamplit('#c4483a'), -5.6, 5.6, 17, 18.7, 21.4, 23.2, false).block(chrome, -1.2, 1.2, 17, 18.9, 21.2, 23.4, false);
  b.at(0, 0, 0, () => {
    b.rect(chrome, -6.6, 6.6, 6.4, 15.4, 26.75);
    for (const s of [-1, 1]) b.rect(TAIL, s * 6.4 - 1, s * 6.4 + 1, 4.4, 5.8, 26.75).disc(paint('#d9c9a0'), s * 3, 10.4, 2.2, 26.9, 12).disc(UNDER, s * 3, 10.4, 0.8, 27, 8);
  }, Math.PI);
  wheels(b, half, 3, [19.4, -15.4], 2.4);
}

/** A farm tractor with a roll bar, and a plough behind it. */
export function tractor(b: Site, colour: string): void {
  const coat = paint(colour);
  hull(b, coat, [[-1, 4.4], [9.4, 4.4], [9.8, 6.4], [9, 9.4], [-1, 10]], 2.2).rect(UNDER, -1.6, 1.6, 5, 8.8, 9.75);
  for (const s of [-1, 1]) b.rect(LAMP, s * 1.3 - 0.4, s * 1.3 + 0.4, 9, 9.7, 9.3);
  hull(b, UNDER, [[-8, 3.4], [8, 3.4], [8, 4.6], [-8, 4.6]], 1.6, false);
  hull(b, coat, [[-9.4, 9], [-1.6, 9], [-2.4, 10.2], [-8.8, 10.2]], 5.4, false);
  hull(b, paint('#4b4641'), [[-6.6, 8.4], [-3, 8.4], [-3, 9.6], [-5.6, 9.6], [-6, 12.4], [-6.8, 12.4]], 1.8, false);
  b.at(0, 0, 0, () => {
    b.rod(UNDER, [-0.6, 9.8, 0], [-1.8, 11.4, 0], 0.25, { sides: 5 }).rod(UNDER, [-1.8, 11.4, -1.3], [-1.8, 11.4, 1.3], 0.3, { sides: 5 });
    b.rod(UNDER, [5, 9.6, 1.2], [5, 13.6, 1.2], 0.45, { sides: 6 });
    for (const s of [-1, 1]) b.rod(UNDER, [-7.4, 5, s * 3], [-7.6, 15.4, s * 3], 0.4, { sides: 5 });
    b.rod(UNDER, [-7.6, 15.2, -3], [-7.6, 15.2, 3], 0.4, { sides: 5 });
    // the axles
    b.rod(UNDER, [-6, 4.2, -3], [-6, 4.2, 3], 0.8, { sides: 6 }).rod(UNDER, [7, 3, -3], [7, 3, 3], 0.6, { sides: 6 });
    // and what it draws, on two arms
    for (const s of [-1, 1]) b.rod(UNDER, [-7.4, 4, s * 1.2], [-11, 3.6, s * 2.4], 0.4, { sides: 5 });
    b.block(paint('#8f8a80'), -11.6, -10.6, 2, 5, -4.4, 4.4, false);
    for (let i = 0; i < 6; i++) b.rod(paint('#8f8a80'), [-11.2, 2.6, -4 + i * 1.6], [-11.8, 0.4, -4 + i * 1.6], 0.35, { sides: 4 });
  }, -Math.PI / 2);
  wheels(b, 5.6, 4.2, [-6], 2.8);
  wheels(b, 4.4, 2.5, [7], 1.7);
}

/** A digger on its tracks, with its arm out in front. */
export function digger(b: Site, colour = '#d9a02f', turn = 0.5): void {
  const [coat, iron] = [paint(colour), paint('#5f5a52')];
  b.at(0, 0, 0, () => {
    for (const s of [-1, 1]) {
      b.prism(UNDER, [[-11, 0.8], [-9.4, 0], [9.4, 0], [11, 0.8], [11.4, 3], [10, 5], [-10, 5], [-11.4, 3]], s * 6.3 - 2, s * 6.3 + 2);
      for (let x = -8.6; x < 9; x += 2.9) b.at(x, 2.3, s * 8.35, () => b.disc(HUB, 0, 0, 1.1, 0, 8), s > 0 ? 0 : Math.PI);
    }
    b.block(UNDER, -4, 4, 2.6, 6.4, -4.4, 4.4);
  }, -Math.PI / 2);
  b.at(0, 6.4, 0, () => {
    // the house turns on the tracks; the cab is on its left
    hull(b, coat, [[-12.4, 0], [6.4, 0], [6.4, 3.6], [-2.4, 7.4], [-11.4, 7.4], [-12.4, 6]], 7.2);
    b.block(coat, 2.6, 7.2, 3, 14.4, -1.6, 6.6).rect(GLASS, 3.1, 6.7, 6.4, 13.6, 6.7);
    b.at(7.2, 0, 2.5, () => b.rect(GLASS, -3.4, 3.4, 6.4, 13.6, 0.12), Math.PI / 2);
    b.at(2.6, 0, 2.5, () => b.rect(GLASS, -3.4, 3.4, 8, 13.6, 0.12), -Math.PI / 2);
    b.at(-1, 0, 0, () => {
      const arm = (from: Point, to: Point, a: number, c: number): void => {
        const [dx, dv] = [to[0] - from[0], to[1] - from[1]];
        const long = Math.hypot(dx, dv);
        const [nx, nv] = [-dv / long, dx / long];
        b.prism(coat, [[from[0] - nx * a, from[1] - nv * a], [to[0] - nx * c, to[1] - nv * c], [to[0] + nx * c, to[1] + nv * c], [from[0] + nx * a, from[1] + nv * a]], -1.2, 1.2);
      };
      arm([4, 3], [14, 24], 1.8, 1.8);
      arm([14, 24], [24, 25], 1.8, 1.3);
      arm([22, 27], [31, 6], 1.4, 1);
      b.rod(iron, [8, 4, 0], [14, 20, 0], 0.8, { sides: 6 }).rod(iron, [16, 26.6, 0], [22, 28, 0], 0.7, { sides: 6 });
      b.prism(iron, [[27.6, -2.6], [31.6, -4.4], [35, 0.4], [32.4, 6.4], [29.8, 6.2]], -3, 3);
      for (const w of [-2.4, 0, 2.4]) b.prism(HUB, [[26.4, -2.2], [28, -3], [28.4, -2], [27.4, -1.6]], w - 0.4, w + 0.4, false);
    }, -Math.PI / 2);
    b.at(0, 0, 0, () => b.rect(UNDER, -5.6, 1.4, 1.6, 5, 12.5), Math.PI);
  }, turn);
}
