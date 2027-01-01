import { BOARDS_TOP, HALF_LENGTH as LONG, HALF_WIDTH as WIDE, PLATFORM_TOP as TOP, columnsOf, getSceneryDef, handOf, japaneseOf, plainKind } from '../../../core/scenery';
import { type Paint, lamplit, paint } from '../../drawing/ink';
import { cider, medicine, milk, spa } from '../kit/adverts';
import { P, awning, bars, bicycle, posy, sash, vending } from '../kit/parts';
import { ASPHALT, EAVE, EDGE, FRAME, SLAB, STONE, type Size, WALL, back, canopy, floor, leaf, roof, roofAt, rowsOf, stairs, stairwell } from '../kit/platform';
import { INKS } from '../kit/shell';
import { Site } from '../kit/site';
import { bins, clock, haltSign, kioskSign, ledSign, lineSign, nameBoard, noEntrySign, papers, plates, seats, signpost, timetable, wares } from '../kit/station';

/**
 * Platforms, as they are in both countries: for trains on one side or on both,
 * open, under a roof, with stairs, with doors along the edge, and what comes at
 * the end of a row. An island is given as somebody sees it who stands in front
 * of its first track, and is much the same from the second.
 */

const LAMP = lamplit('#f4e6b0');
const [BLUE, ORANGE] = ['#5a8f9a', '#d98a3a'];
const SEATS = [ORANGE, BLUE, ORANGE, BLUE];

/** Whatever is alike from both tracks. */
const bothWays = (b: Site, make: (track: 1 | 2) => void): void => {
  b.at(0, 0, 0, () => make(1));
  b.at(0, 0, 0, () => make(2), Math.PI);
};

/** The post of a lamp with the name on it, and an arm for each track. */
function lamp(b: Site, u: number, w: number, island: boolean): void {
  b.block(P.steel, u - 0.4, u + 0.4, 0, 24, w - 0.4, w + 0.4, false);
  for (const turn of island ? [0, Math.PI] : [0]) {
    b.at(u, 0, w, () => b.block(P.steel, -0.3, 0.3, 23.4, 24, 0.4, 5.6, false).block(LAMP, -0.9, 0.9, 22.7, 23.4, 2.4, 6.4, false).shine([0, 22, 4.4], 56), turn);
  }
  plates(b, u, 7.4, w, 0.4);
}

/** A bed of bricks with flowers in it. */
function flowers(b: Site, u: number, w: number): void {
  b.block(paint('#b5714f', 'bricks'), u - 4, u + 4, 0, 2.2, w - 1.3, w + 1.3);
  for (const x of [u - 2, u + 2]) posy(b, x, 2, w, 1.5, ['#d9566a', '#f1e8d3', '#efc33a'], 1.9);
}

/** Machines with drinks, which stand on the floor here. */
const drinks = (b: Site, u: number, w: number, colour = '#c03a2c'): void => void b.at(0, -0.6, 0, () => vending(b, u, w, colour));

/** When the trains go, on a post. */
function times(b: Site, u: number, w: number, island: boolean): void {
  for (const turn of island ? [0, Math.PI] : [0]) b.at(u, 4.4, w, () => b.board(timetable(), P.steel, 0, 0, 0, 0.4), turn);
  b.block(P.steel, u - 0.3, u + 0.3, 0, 4.4, w - 0.2, w + 0.4, false);
}

/** A clock with two faces, which hangs from something so high up. */
function hungClock(b: Site, u: number, w: number, from: number): void {
  for (const turn of [0, Math.PI]) b.at(u, 0, w, () => clock(b, 0, 16.6, 0.8, 2.1), turn);
  b.block(FRAME, u - 0.2, u + 0.2, 18.6, from, w - 0.2, w + 0.2, false);
}

/** What hangs from the roof along a track: lamps, and a sign that says where its trains go. */
function hangings(b: Site, size: Size, track: 1 | 2, at: number): void {
  const [lamps, sign] = [size.wide / 2 - 7.25, Math.max(size.wide / 2 - 10, 1)];
  for (const u of [-58, -35, -12, 12, 35, 58]) {
    b.block(LAMP, u - 4, u + 4, EAVE - 0.9, EAVE - 0.4, lamps - 0.35, lamps + 0.35, false);
    for (const x of [u - 3, u + 3]) b.block(FRAME, x - 0.12, x + 0.12, EAVE - 0.4, roofAt(size, lamps) + 0.04, lamps - 0.1, lamps + 0.1, false);
  }
  b.shine([-60, EAVE - 1.6, lamps], 42, { to: [60, EAVE - 1.6, lamps], strong: 0.8, hue: [1, 0.92, 0.74], air: 0 });
  for (const turn of [0, Math.PI]) b.at(at, 14.6, sign, () => b.drawn(lineSign(track), 0, 0, 0.35), turn);
  b.block(P.dark, at - 12.2, at + 12.2, 14.5, 18.7, sign - 0.3, sign + 0.3, false);
  for (const u of [at - 10, at + 10]) b.block(FRAME, u - 0.15, u + 0.15, 18.7, roofAt(size, sign) + 0.04, sign - 0.15, sign + 0.15, false);
}

// ---------------------------------------------------------------------------
// In the open

function open(size: Size): Site {
  const b = back(floor(size), size, { adverts: [[milk(), -34, 13], [medicine(), 27, 11]] });
  signpost(b, 2, -4.4);
  for (const u of [-46, 46]) lamp(b, u, -7, false);
  seats(b, -19.8, 0, -6.6, [BLUE, BLUE, ORANGE, BLUE]);
  flowers(b, 62, -6.3);
  return b;
}

const [SHED_POST, SHED_ROOF] = [paint('#cfcbbb'), paint('#a9b8bb', 'ribs')];
/** Half as long as a shelter is. */
const SHED = 13;

/** A roof on four posts that opens to a track, with a wall behind the seats. */
function shelter(b: Site, u: number, deep: number): void {
  const [near, far] = [deep / 2, -deep / 2];
  b.at(u, 0, 0, () => {
    for (const s of [-1, 1]) {
      for (const [w, top] of [[near - 0.5, 17.1], [far + 0.5, 15.5]]) b.block(SHED_POST, s * (SHED - 1) - 0.4, s * (SHED - 1) + 0.4, 0, top, w - 0.4, w + 0.4, false);
      b.block(SHED_POST, s * (SHED - 1) - 0.3, s * (SHED - 1) + 0.3, 14.2, 14.9, far + 0.9, near - 0.9, false);
      b.block(P.glass, s * (SHED - 1) - 0.15, s * (SHED - 1) + 0.15, 2, 14.2, far + 0.9, 0, false);
    }
    leaf(b, -SHED - 1, SHED + 1, [far - 0.8, 15.2], [near + 1.2, 17.3], SHED_ROOF, 0.6);
    b.block(SHED_POST, 1 - SHED + 0.4, SHED - 1.4, 0.6, 5.4, far + 0.35, far + 0.65).block(P.glass, 1 - SHED + 0.4, SHED - 1.4, 5.4, 13.6, far + 0.4, far + 0.6, false).block(SHED_POST, 1 - SHED + 0.4, SHED - 1.4, 13.6, 14.6, far + 0.3, far + 0.7, false);
    for (const x of [-4, 4]) b.block(SHED_POST, x - 0.25, x + 0.25, 5.4, 13.6, far + 0.3, far + 0.7, false);
    seats(b, 0, 0, far + 2.7, [BLUE, BLUE, BLUE, BLUE, BLUE]);
  });
}

/** In the middle a sign for either track, and to its left and right a shelter for each. */
function openIsland(size: Size): Site {
  const b = floor(size);
  const deep = Math.min(12, size.wide - 14);
  signpost(b, 0, 0);
  bothWays(b, () => shelter(b, -33, deep));
  for (const u of [-64, 64]) lamp(b, u, 0, true);
  bothWays(b, (track) => {
    if (track === 1) drinks(b, -52, -2.4);
    else flowers(b, -53, 0);
  });
  return b;
}

// ---------------------------------------------------------------------------
// Under a roof

const POSTS = [-46.67, 0, 46.67] as const;
/** With stairs there is no room for one of them. */
const POSTS_BY_STAIRS = [-60, 0, 46.67] as const;

/** The roof with what hangs from it, and the name on its posts. */
function covered(b: Site, size: Size, posts: readonly number[], sign: number): void {
  roof(b, size, posts);
  const row = size.island ? rowsOf(size.wide) : 2;
  for (const u of posts) for (const w of size.island && row ? [-row, row] : [-row]) plates(b, u, 4.4, w, 0.7);
  if (size.island) bothWays(b, (track) => hangings(b, size, track, sign));
  else hangings(b, size, 1, sign);
  hungClock(b, 4.8, size.island ? 0 : -2, size.island ? EAVE - 0.2 : EAVE + 0.2);
}

/** Papers, sweets and lunch, over a counter on either side. */
function kiosk(b: Site, u: number): void {
  const [wall, boards] = [paint('#e9dfc6'), paint('#9a7450', 'boards')];
  b.block(wall, u - 8, u + 8, 0, 14.4, -3, 3).block(P.concrete, u - 8.6, u + 8.6, 14.4, 15, -3.6, 3.6);
  for (const turn of [0, Math.PI]) {
    b.at(u, 0, 0, () => {
      b.rect(paint('#8a7a62', 'bare'), -7.1, 7.1, 4.8, 13.9, 3.1).drawn(wares(), 0, 5.1, 3.2).block(boards, -7.4, 7.4, 0, 4.8, 3, 5.2);
      b.at(0, 4.86, 4.1, () => b.drawn(papers(), 0, -1, 0), 0, Math.PI / 2).board(kioskSign(), P.steel, 0, 1.4, 5.2, 0.2);
      b.at(0, 0, 3, () => awning(b, ['#3f8a5e', INKS.cream], -8, 8, 14.4, 3.6, 1.8, 6));
    }, turn);
  }
}

function roofed(size: Size): Site {
  const { island, wide } = size;
  const b = floor(size);
  if (!island) back(b, size, { adverts: [[spa(), -56, 14], [cider(), -23, 13], [milk(), 60, 13]] });
  covered(b, size, POSTS, -24);
  if (island) {
    signpost(b, 23, 0);
    bothWays(b, (track) => b.at(track === 1 ? -23 : 23, 0, 0, () => seats(b, 0, 0, 2.1, SEATS)));
    bothWays(b, (track) => drinks(b, track === 1 ? -40 : 40, 0, track === 1 ? '#c03a2c' : '#e9e4d6'));
    times(b, -10.4, 0, true);
    if (wide >= 40) kiosk(b, 59);
    else bins(b, 56, 0, 0);
    return b;
  }
  signpost(b, 23, -6.4);
  seats(b, -23, 0, -5.8, SEATS);
  drinks(b, -40, -9.6);
  times(b, -10.4, -6, false);
  bins(b, -33, 0, -8.4);
  bars(b, FRAME, 41, 52, 0, 6.8, -5.2, 5, 0.4);
  return b;
}

function withStairs(size: Size): Site {
  const { island } = size;
  const b = floor(size, { hole: stairwell(size), columns: columnsOf('stairs', 2 * LONG) });
  if (!island) back(b, size, { adverts: [[cider(), 2, 13], [spa(), 44.4, 14]] });
  stairs(b, size);
  covered(b, size, POSTS_BY_STAIRS, -36);
  signpost(b, 23, island ? 0 : -6.4);
  if (island) {
    bothWays(b, (track) => b.at(track === 1 ? 58 : -58, 0, 0, () => seats(b, 0, 0, 2.1, SEATS)));
    bothWays(b, (track) => drinks(b, track === 1 ? -9 : 9, 0, track === 1 ? '#c03a2c' : '#e9e4d6'));
  } else {
    seats(b, 59.6, 0, -5.8, SEATS);
    drinks(b, -9, -9.6, '#e9e4d6');
  }
  times(b, -16.4, island ? 0 : -6, island);
  return b;
}

// ---------------------------------------------------------------------------
// With doors along the edge

const PAVING = paint('#c3bcac', 'plain', 0.4);
const [CABINET, LEAF, BAND] = [paint('#e9e6dc'), paint('#a9adab'), paint('#c9483c', 'bare')];
/** From one door to the next, and half as wide as one opens. The cabinets that the leaves slide into are so wide. */
const [PITCH, OPENS, BOX] = [35, 7, 4.4];
/** How far the barrier stands behind the edge. */
const BEHIND = 1.9;

/** A fence between the people and the trains, with a door in it for every door of a car. */
function gates(b: Site, half: number): void {
  const w = half - BEHIND;
  /** Two boards with a gap between them, which one can look through. */
  const panel = (coat: Paint, u0: number, u1: number, thick: number): void => {
    b.block(coat, u0, u1, 0.5, 3.4, w - thick, w + thick, false).block(coat, u0, u1, 5.2, 7.4, w - thick, w + thick, false).block(P.pane, u0, u1, 3.4, 5.2, w - 0.12, w + 0.12, false);
  };
  for (const middle of [-1.5, -0.5, 0.5, 1.5].map((i) => i * PITCH)) {
    for (const s of [-1, 1]) {
      const span = (from: number, to: number): [number, number] => (s > 0 ? [middle + from, middle + to] : [middle - to, middle - from]);
      const [u0, u1] = span(OPENS, OPENS + BOX);
      b.block(CABINET, u0, u1, 0, 8.7, w - 0.95, w + 0.7).block(P.dark, u0 - 0.1, u1 + 0.1, 8.7, 8.95, w - 1.05, w + 0.8, false);
      for (const turn of [0, Math.PI]) b.at((u0 + u1) / 2, 0, w, () => b.rect(BAND, -BOX / 2, BOX / 2, 7.5, 8.1, turn ? 1.02 : 0.77), turn);
      const [a, c] = span(0.12, OPENS);
      panel(LEAF, a, c, 0.35);
      b.block(paint('#e0b83c', 'bare'), a, c, 7.4, 7.9, w - 0.4, w + 0.4, false);
      panel(CABINET, ...span(OPENS + BOX, PITCH / 2), 0.45);
    }
  }
}

/** What there is behind a new platform: panes of glass as high as a man, with the name on them. */
function screen(b: Site): void {
  const w = 1 - WIDE;
  b.block(P.concrete, -LONG, LONG, -0.02, 2.2, w - 0.9, w, false).block(P.pane, -LONG, LONG, 2.2, 13, w - 0.55, w - 0.35).block(P.steel, -LONG, LONG, 13, 13.7, w - 0.8, w - 0.1, false);
  for (let i = 0; i < 8; i++) b.block(P.steel, i * 17.5 - 61.6, i * 17.5 - 60.9, 2.2, 13, w - 0.75, w - 0.15, false);
  for (const u of [-35, 35]) b.block(P.steel, u - 10.4, u + 10.4, 4.4, 11.6, w - 0.15, w + 0.2, false).drawn(nameBoard(), u, 4.6, w + 0.26, 20.1, 6.7);
}

/** A room of glass to wait in, out of the wind. */
function waitingRoom(b: Site, u: number, deep: number): void {
  const [half, w] = [14, deep / 2];
  b.block(P.steel, u - half - 0.5, u + half + 0.5, 14, 15, -w - 0.5, w + 0.5);
  for (const turn of [0, Math.PI]) {
    b.at(u, 0, 0, () => {
      // a door in the middle of each side, and seats to its left and right that one sees through the glass
      b.block(P.steel, -half, half, 0, 1, w - 0.6, w, false).rect(P.pane, 0.5 - half, half - 0.5, 1, 14, w - 0.5).rect(P.white, 0.5 - half, half - 0.5, 6.6, 7.3, w - 0.35);
      for (const x of [0.3 - half, -9, -3.5, 0, 3.5, 9, half - 0.3]) b.rect(P.steel, x - 0.3, x + 0.3, 1, 14, w - 0.2);
    }, turn);
    b.at(u, 0, 0, () => b.rect(P.pane, 0.2 - w, w - 0.2, 0, 14, half - 0.5).rect(P.white, 0.2 - w, w - 0.2, 6.6, 7.3, half - 0.35).rect(P.steel, 0.2 - w, w - 0.2, 0, 1, half - 0.2), turn + Math.PI / 2);
  }
}

function withDoors(size: Size): Site {
  const { island, wide } = size;
  const b = floor(size, { paving: PAVING });
  canopy(b, size, POSTS);
  const lights = (track: 1 | 2): void => {
    const w = Math.max(wide / 2 - 11, 2);
    for (const turn of [0, Math.PI]) b.at(-23, 14.4, w, () => b.drawn(ledSign(track), 0, 0, 0.5), turn);
    b.block(P.dark, -34.4, -11.6, 14.1, 19.1, w - 0.45, w + 0.45, false);
    for (const u of [-31, -15]) b.block(P.steel, u - 0.2, u + 0.2, 19.1, EAVE + 0.84, w - 0.2, w + 0.2, false);
    gates(b, wide / 2);
  };
  if (island) {
    bothWays(b, lights);
    signpost(b, 23, 0);
    const rows = wide >= 34 ? [58] : [58, -16, -30];
    bothWays(b, (track) => rows.forEach((u) => b.at(track === 1 ? u : -u, 0, 0, () => seats(b, 0, 0, 2.1, [BLUE, BLUE, BLUE, BLUE]))));
    if (wide >= 34) waitingRoom(b, -23, 10);
    return b;
  }
  lights(1);
  screen(b);
  for (const u of [-12, 12]) seats(b, u, 0, -7.4, [BLUE, BLUE, BLUE, BLUE]);
  drinks(b, 57, -9.8, '#e9e4d6');
  bins(b, 0, 0, -8.6);
  return b;
}

// ---------------------------------------------------------------------------
// At the end of a row

/** Half its length, how long it is level, and where its ramp comes down to the ground. */
const [SHORT, LEVEL, FOOT] = [LONG / 2, 10, 33];

/** Bars from one side to the other, with a notice that nobody goes on from here. `way` is where that is, along the platform. */
function barrier(b: Site, { wide, island }: Size, x: number, way: 1 | -1, v: number): void {
  const [near, far] = [wide / 2 - 1.6, island ? wide / 2 - 1.6 : wide / 2 - 0.9];
  // to be read by those who come along the platform, with its front to the right or to the left
  b.facing((-way * Math.PI) / 2, x, v, 0);
  const [u0, u1] = way > 0 ? [-near, far] : [-far, near];
  for (let i = 0; i <= 4; i++) {
    const u = u0 + 0.3 + ((u1 - u0 - 0.6) * i) / 4;
    b.block(P.white, u - 0.3, u + 0.3, 0, 7.4, -0.3, 0.3, false);
  }
  for (const h of [2.6, 6.7]) b.block(P.white, u0, u1, h, h + 0.6, -0.2, 0.2, false);
  const across = Math.min(12, u1 - u0 - 3);
  const high = (4.2 * across) / 12;
  b.block(P.white, (u0 + u1) / 2 - across / 2 - 0.2, (u0 + u1) / 2 + across / 2 + 0.2, 7.3, 7.7 + high, -0.25, 0.25, false);
  for (const turn of [0, Math.PI]) b.at((u0 + u1) / 2, 7.5, 0, () => b.drawn(noEntrySign(), 0, 0, 0.31, across, high), turn);
}

/** The board at which a driver stops, on a post beside the track. */
function halt(b: Site, u: number, w: number): void {
  b.block(P.steel, u - 0.25, u + 0.25, 0, 13.4, w - 0.25, w + 0.25, false);
  for (const turn of [Math.PI / 2, -Math.PI / 2]) b.at(u, 9.8, w, () => b.board(haltSign(), P.steel, 0, 0, 0.2, 0.2), turn);
}

/** The last of a row. On the ground it runs out in a ramp, for those who look after the track, and high up there is a wall. */
function ending(size: Size, way: 1 | -1): Site {
  const { wide, level, island } = size;
  const [half, top] = [wide / 2, level + TOP];
  const [begin, edge] = [-way * SHORT, -way * (SHORT - LEVEL)];
  if (level) {
    const b = floor(size, { from: -SHORT, to: SHORT });
    if (!island) back(b, size, { from: -SHORT, to: SHORT });
    const [x0, x1] = way > 0 ? [SHORT - 0.9, SHORT] : [-SHORT, 0.9 - SHORT];
    b.facing(0).block(P.concrete, x0, x1, top - 0.02, top + 8.8, -half, island ? half : half - 1).block(P.steel, x0 - 0.06, x1 + 0.06, top + 8.8, top + 9.4, -half - 0.06, island ? half + 0.06 : half - 1.2, false);
    barrier(b, size, -way * 4, way, top);
    b.facing(Math.PI, 0, top, 0);
    // beyond it, what works the signals
    for (const [u, high] of [[-way * 12, 9.4], [-way * 18.4, 7.6]]) b.block(paint('#b9bdb4'), u - 2.8, u + 2.8, 0, high, -3.4, 0.4).rect(P.steel, u - 0.12, u + 0.12, 0.8, high - 0.8, 0.5).rect(P.dark, u + 0.6, u + 1.6, high / 2, high / 2 + 0.5, 0.52);
    lamp(b, way * 14, island ? 0 : -7, island);
    halt(b, -way * 27, half - 3.4);
    if (island) b.at(0, 0, 0, () => halt(b, way * 27, half - 3.4), Math.PI);
    return b;
  }
  const [from, to] = [Math.min(begin, edge), Math.max(begin, edge)];
  const b = floor(size, { from, to });
  if (!island) back(b, size, { from, to, first: way > 0 ? edge - 1 : edge });
  b.facing(0);
  const long = FOOT + SHORT - LEVEL;
  const at = (x: number): number => (TOP * (way * FOOT - x)) / (way * long);
  /** Where the underside of its floor comes to the ground. */
  const thin = edge + way * long * (1 - SLAB / TOP);
  const outline = (points: [number, number][]): [number, number][] => (way > 0 ? points : points.reverse());
  b.prism(WALL, outline([[edge, 0], [thin, 0], [edge, TOP - SLAB]]), 1 - half, island ? half - 1 : half);
  b.prism(EDGE, outline([[edge, TOP - SLAB], [thin, 0], [way * FOOT, 0], [edge, TOP - 0.02]]), -half, half);
  const strip = (coat: Paint, near: number, far: number): void => {
    const [xa, xb] = way > 0 ? [edge, way * FOOT - 0.1] : [way * FOOT + 0.1, edge];
    b.facet(coat, [[xa, at(xa) + 0.03, far], [xb, at(xb) + 0.03, far], [xb, at(xb) + 0.03, near], [xa, at(xa) + 0.03, near]], false);
  };
  strip(STONE, -half, 2.4 - half);
  strip(ASPHALT, 2.4 - half, island ? half - 2.4 : half);
  if (island) strip(STONE, half - 2.4, half);
  barrier(b, size, edge - way * 1.2, way, TOP);
  b.facing(Math.PI, 0, TOP, 0);
  lamp(b, way * 30.6, island ? 0 : -7, island);
  // on the ramp, beside each track
  for (const side of island ? [1, -1] : [1]) b.at(way * 12, at(-way * 12) - TOP, side * (half - 3.4), () => halt(b, 0, 0));
  return b;
}

// ---------------------------------------------------------------------------
// Of boards

/** Half as deep as its ground is, and how deep the deck is. */
const [HALT, DECK] = [15, 14];
/** From where to where the deck reaches, and how many steps lead up to it. */
const [HEAD, TAIL, STEPS] = [66, -56, 5];

/** A halt in the country, long enough for one car: boards on posts, a sign, and a hut for bad weather. */
function wooden(): Site {
  const b = new Site().facing(0);
  const [deck, post, old, white] = [paint('#a8987d', 'ribs', 0.5), paint('#7d6c58'), paint('#8c7b64'), P.white];
  const [near, far, under] = [-HALT, DECK - HALT, BOARDS_TOP - 0.7];
  b.block(deck, TAIL, HEAD, under, BOARDS_TOP, near, far);
  for (const z of [near + 1.2, (near + far) / 2, far - 1.2]) b.block(old, TAIL, HEAD, under - 1.6, under, z - 0.5, z + 0.5);
  for (let x = TAIL + 1; x <= HEAD; x += 12) {
    for (const z of [near + 1.2, far - 1.2]) b.block(post, x - 0.6, x + 0.6, 0, under - 1.6, z - 0.6, z + 0.6);
    b.block(old, x - 0.45, x + 0.45, under - 2.8, under - 1.6, near + 0.4, far - 0.4, false);
  }
  // the steps, between two boards that carry them
  const tread = (TAIL + 2 * LONG - LONG) / STEPS;
  for (let i = 0; i < STEPS; i++) {
    const [x, v] = [TAIL - i * tread, BOARDS_TOP - ((i + 1) * BOARDS_TOP) / (STEPS + 1)];
    b.block(deck, x - tread, x + 0.3, v - 0.6, v, near + 1, far - 1);
    for (const z of [near + 1.6, far - 1.6]) b.block(old, x - tread + 0.3, x - tread + 1.1, 0, v - 0.6, z - 0.4, z + 0.4, false);
  }
  // a white line that nobody has painted anew for a while
  b.facet(paint('#e8e1cd', 'plain', 0.4), [[TAIL, BOARDS_TOP + 0.05, near + 3.6], [HEAD, BOARDS_TOP + 0.05, near + 3.6], [HEAD, BOARDS_TOP + 0.05, near + 3], [TAIL, BOARDS_TOP + 0.05, near + 3]], false);

  // the hut stands on its own posts behind the deck, with its door to that
  const [wall, tin] = [paint('#d5c8a8', 'boards'), paint('#8f5a48', 'ribs')];
  const [left, right, rear] = [-34, -8, 12];
  const [middle, half] = [(far + rear) / 2, (rear - far) / 2];
  b.block(old, left, right, under - 1.4, BOARDS_TOP, far, rear);
  for (const x of [left + 1, (left + right) / 2, right - 1]) for (const z of [far + 1.4, rear - 1]) b.block(post, x - 0.6, x + 0.6, 0, under - 1.4, z - 0.6, z + 0.6);
  // higher at the front than at the back, as seen from its side
  b.facing(Math.PI / 2, 0, BOARDS_TOP, middle).prism(wall, [[-half, 0], [half, 0], [half, 16.05], [-half, 13.5]], left, right);
  leaf(b.facing(Math.PI, 0, BOARDS_TOP, middle), -right - 1.4, 1.4 - left, [-half - 1.2, 13.2], [half + 2, 16.4], tin, 0.6);
  b.facing(Math.PI, 0, BOARDS_TOP, far);
  b.rect(P.brown, 9.2, 16.6, 0, 11.4, 0.12).rect(P.glass, 9.9, 12.6, 5.2, 10.4, 0.26).rect(P.glass, 13.2, 15.9, 5.2, 10.4, 0.26);
  sash(b, 28, 5, 9, 5.4, { frame: P.brown, leaves: 2 });
  b.block(old, 17.9, 22.3, 4, 9, 0, 0.2, false).drawn(timetable(), 20.1, 4.2, 0.26, 4, 4.57);
  b.facing(0, 0, BOARDS_TOP, rear);
  sash(b, -21, 5.4, 10, 5, { frame: P.brown, leaves: 3 });

  // the sign in a frame of white pipes, on the deck
  b.facing(Math.PI, 0, BOARDS_TOP, far - 2);
  for (const turn of [0, Math.PI]) b.at(-20, 6.4, 0, () => b.drawn(nameBoard(), 0, 0, 0.36), turn);
  b.block(white, -33.6, -6.4, 6.3, 15.6, -0.3, 0.3);
  for (const u of [-34, -6]) b.rod(white, [u, 0, 0], [u, 17, 0], 0.45, { sides: 6 });
  b.rod(white, [-34.3, 17, 0], [-5.7, 17, 0], 0.45, { sides: 6 });
  // a lamp on a pole, a bench, and a bicycle on the grass
  b.rod(old, [-58, -BOARDS_TOP, -3], [-58, 19, -3], 0.6, { to: 0.45, sides: 7 }).rod(P.iron, [-58, 18, -3], [-58, 18.6, 2], 0.2, { sides: 4 }).rod(P.steel, [-58, 17.6, 2], [-58, 18.8, 2], 1.5, { to: 0.3, sides: 9 });
  b.block(old, 41, 53, 2.6, 3.2, -0.8, 1.2, false);
  for (const u of [42.4, 51.6]) b.block(post, u - 0.4, u + 0.4, 0, 2.6, -0.6, 1, false);
  b.facing(Math.PI, 0, 0, 0);
  b.at(0, -0.5, 0, () => bicycle(b, -44, -6.5, '#5f7f6a', 0.2));
  for (const [u, w, r] of [[-20, -7, 1.9], [-12, -9, 1.6], [0, -6.4, 1.7], [44, -7.4, 1.8], [52, -5.8, 1.6]]) posy(b, u, 0, w, r, ['#d98fa0', '#efc33a', '#f1e8d3'], r * 1.2);
  return b;
}

// ---------------------------------------------------------------------------

const MODELS: Readonly<Record<string, (size: Size) => Site>> = {
  platform: open,
  'platform-roof': roofed,
  'platform-stairs': withStairs,
  'platform-doors': withDoors,
  'platform-wood': wooden,
  island: openIsland,
  'island-roof': roofed,
  'island-stairs': withStairs,
  'island-doors': withDoors,
  'island-end': (size) => ending(size, 1),
};

/** What a platform of this kind looks like, and the name of that look. The last one of a row can fall away to either side. */
export function platform(kind: string, variant: number): { name: string; make: () => Site } {
  const { footprint, level = 0, island = false } = getSceneryDef(kind);
  const size: Size = { wide: footprint.shape === 'rect' ? footprint.d : 0, level, island };
  const plain = japaneseOf(plainKind(kind));
  if (plain !== 'platform-end') return { name: '', make: () => MODELS[plain](size) };
  const hand = handOf(variant);
  return { name: hand, make: () => ending(size, hand === 'left' ? 1 : -1) };
}
