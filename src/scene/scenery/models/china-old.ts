import { type Paint, paint } from '../../drawing/ink';
import { BLUE, CREAM, GILT, GREEN, LACQUER, PAVING, RED, STONE, TILES, VERGE, lantern, sign } from '../kit/china';
import { curvedRoof, oblong, polygon } from '../kit/curved';
import { P, bars, gable } from '../kit/parts';
import { FOLK, figure } from '../kit/people';
import { INKS } from '../kit/shell';
import { type Floodlit, type Kinds, Site, type Spot } from '../kit/site';

/** Old China: red pillars, painted beams, and roofs that turn up at the corners. */

const { gold } = INKS;

/** Three gates in one across the street, of red posts and painted beams, a little roof over each. */
function archway(): Site {
  const b = new Site();
  b.facing(Math.PI);
  const teal = paint('#4a7f7a');
  for (const u of [-42, -22, 22, 42]) {
    const inner = Math.abs(u) < 30;
    b.block(STONE, u - 3.4, u + 3.4, 0, 4, -6.6, 6.6).block(STONE, u - 2.6, u + 2.6, 4, 8, -4, 4, false);
    b.rod(LACQUER, [u, 8, 0], [u, inner ? 56 : 44, 0], 1.7, { sides: 12, casts: true });
    for (const s of [-1, 1]) b.rod(LACQUER, [u, 26, s * 0.8], [u, 3.8, s * 5.7], 0.55, { sides: 5 });
  }
  /** Beams between two posts, a frieze between the beams, brackets, and the roof on them. */
  const bay = (u0: number, u1: number, v: number, plaque?: string): void => {
    const mid = (u0 + u1) / 2;
    const half = (u1 - u0) / 2;
    b.block(GREEN, u0, u1, v, v + 2.6, -1.1, 1.1).block(BLUE, u0, u1, v + 7.6, v + 10, -1.1, 1.1).block(LACQUER, u0, u1, v + 2.6, v + 7.6, -0.6, 0.6, false);
    for (const turn of [0, Math.PI]) {
      b.at(mid, 0, 0, () => {
        for (let k = 0; k < Math.round(half / 2.6); k++) {
          const u = -half + 2.6 + k * 5.2;
          b.rect(GILT, u - 1.6, u + 1.6, v + 1, v + 1.6, 1.2).rect(GILT, u - 1.6, u + 1.6, v + 8.5, v + 9.1, 1.2).disc(paint('#e2d6bb'), u, v + 1.3, 0.6, 1.3, 8);
          if (!plaque) b.rect(teal, u - 1.9, u + 1.9, v + 3.3, v + 6.9, 0.7).disc(GILT, u, v + 5.1, 1, 0.8, 10);
        }
        if (plaque) {
          for (const s of [-1, 1]) for (const k of [12, 16.6]) b.rect(teal, s * k - 1.9, s * k + 1.9, v + 3.3, v + 6.9, 0.7).disc(GILT, s * k, v + 5.1, 1, 0.8, 10);
          b.board(sign('archway', 17, 5.4, (pen) => pen.ground('#2f4a6b').frame(0.2, 16.8, 0.2, 5.2, 0.35, gold).text(plaque, 8.5, 2.7, 3.7, gold, { type: 'kai', apart: 0.12, max: 15.4 })), GILT, 0, v + 2.4, 1.2, 0.6);
        }
      }, turn);
    }
    for (let k = 0; k <= Math.round(half / 2); k++) {
      const u = u0 + (k * (u1 - u0)) / Math.round(half / 2);
      b.block(k % 2 ? GREEN : BLUE, u - 0.9, u + 0.9, v + 10, v + 11.6, -1.8, 1.8, false).block(k % 2 ? BLUE : GREEN, u - 1.2, u + 1.2, v + 11.6, v + 13, -3, 3, false);
    }
    b.at(mid, 0, 0, () => {
      curvedRoof(b, paint('#7a6a45', 'pantiles'), oblong(half + 2.4, 6.4), oblong(half - 1.6, 0), v + 13, v + 19, { lift: 1.8, thick: 0.8, verge: paint('#5f5236'), bead: 0.5 });
      b.block(paint('#5f5236'), -half + 1, half - 1, v + 18.6, v + 20.2, -0.7, 0.7, false);
      for (const s of [-1, 1]) b.prism(paint('#5f5236'), s > 0 ? [[half - 2, v + 19], [half, v + 19], [half + 0.8, v + 22.4], [half - 1, v + 21.4]] : [[-half, v + 19], [2 - half, v + 19], [1 - half, v + 21.4], [-half - 0.8, v + 22.4]], -0.6, 0.6, false);
    });
  };
  bay(-22, 22, 41, '古城老街');
  bay(-42, -22, 30);
  bay(22, 42, 30);
  return b.floodlit([{ half: [46, 3], from: 0, to: 62 }]);
}

/** Six posts and a roof: somewhere to sit when it rains, or when the plums are in flower. */
function pavilion(): Site {
  const b = new Site();
  const n = 6;
  const at = (i: number, r: number): readonly [number, number] => polygon(n, r)[((i % n) + n) % n];
  b.facing(0);
  const floor = (r: number, v0: number, v1: number): void => {
    b.facet(PAVING, polygon(n, r).map(([x, z]): Spot => [x, v1, z]));
    for (let i = 0; i < n; i++) {
      const [[x0, z0], [x1, z1]] = [at(i, r), at(i + 1, r)];
      b.facet(STONE, [[x0, v0, z0], [x1, v0, z1], [x1, v1, z1], [x0, v1, z0]]);
    }
  };
  floor(17.6, 0, 1.4);
  floor(15.6, 1.4, 2.8);
  for (let i = 0; i < n; i++) {
    const [[x0, z0], [x1, z1]] = [at(i, 12.4), at(i + 1, 12.4)];
    b.rod(LACQUER, [x0, 2.8, z0], [x0, 20, z0], 0.9, { sides: 9, casts: true }).rod(STONE, [x0, 2.8, z0], [x0, 3.8, z0], 1.5, { sides: 9 });
    b.rod(GREEN, [x0, 18.6, z0], [x1, 18.6, z1], 0.8, { sides: 4 }).rod(BLUE, [x0, 16.6, z0], [x1, 16.6, z1], 0.5, { sides: 4 });
    // seats between the posts, but for the side that one comes in by
    if (i === n - 1) continue;
    b.rod(LACQUER, [x0, 6, z0], [x1, 6, z1], 0.8, { sides: 4, casts: true });
    const [mx, mz] = [(x0 + x1) / 2, (z0 + z1) / 2];
    for (let k = 1; k < 6; k++) b.rod(LACQUER, [x0 + ((x1 - x0) * k) / 6, 2.8, z0 + ((z1 - z0) * k) / 6], [x0 + ((x1 - x0) * k) / 6, 6, z0 + ((z1 - z0) * k) / 6], 0.25, { sides: 4 });
    b.rod(LACQUER, [x0 + (mx * 1.12 - mx), 9, z0 + (mz * 1.12 - mz)], [x1 + (mx * 1.12 - mx), 9, z1 + (mz * 1.12 - mz)], 0.35, { sides: 4 });
  }
  const apex = polygon(n, 0.01);
  curvedRoof(b, paint('#5f7a6a', 'pantiles'), polygon(n, 19), apex, 18.4, 34, { lift: 3.4, thick: 0.9, verge: paint('#4a5f52'), bead: 0.6 });
  b.rod(GILT, [0, 33.4, 0], [0, 35, 0], 1.4, { sides: 9 }).ball(GILT, 0, 36.6, 0, 1.7).rod(GILT, [0, 37.8, 0], [0, 40, 0], 0.6, { to: 0.1, sides: 7 });
  // a table of stone with a pot of tea
  b.rod(STONE, [0, 2.8, 0], [0, 7, 0], 1.1, { sides: 9 }).rod(STONE, [0, 7, 0], [0, 7.8, 0], 3.4, { sides: 14 }).ball(paint('#8a5a3f'), 0.6, 8.6, 0, 0.9, 0.8, 0.9);
  for (const [x, z] of [[5.6, 1], [-5, 2.6], [0.4, -6]]) b.rod(STONE, [x, 2.8, z], [x, 5.8, z], 1.2, { to: 1.4, sides: 9 });
  b.facing(Math.PI);
  figure(b, -5.6, -1, { ...FOLK.grandfather, holds: undefined, sits: true }, Math.PI / 2, 5.8);
  return b.floodlit([{ half: [13.6, 13.6], round: true, from: 3, to: 24 }]);
}

/** Seven storeys of brick with eight sides, and a bell at every corner. */
function pagoda(): Site {
  const b = new Site();
  const n = 8;
  const [brick, trim] = [paint('#b79a78', 'bricks'), paint('#9c7f60')];
  // a lamp burns behind every window
  const within = paint('#c7a673', 'inner');
  const ring = (r: number, v0: number, v1: number, coat: Paint, to = r): void => {
    const [low, high] = [polygon(n, r), polygon(n, to)];
    b.facing(0).skin(coat, 1, n, (i, k) => {
      const [x, z] = (k ? high : low)[i % n];
      return [x, k ? v1 : v0, z];
    });
  };
  const lid = (r: number, v: number, coat: Paint): void => void b.facing(0).facet(coat, polygon(n, r).map(([x, z]): Spot => [x, v, z]));
  ring(26, 0, 3, STONE);
  lid(26, 3, PAVING);
  ring(22, 3, 6, STONE);
  lid(22, 6, PAVING);
  let v = 6;
  const storeys = 7;
  const lit: Floodlit[] = [];
  for (let i = 0; i < storeys; i++) {
    const [r, high] = [15.4 - i * 1.25, i ? 20.5 - i * 0.9 : 26];
    lit.push({ half: [r, r], round: true, from: v, to: v + high, lamps: { before: i ? 1.4 : 4, on: i ? v + 1.4 : v } });
    ring(r, v, v + high, brick, r - 0.5);
    ring(r - 0.2, v + high - 3.4, v + high - 2.2, trim, r + 0.8);
    ring(r + 0.8, v + high - 2.2, v + high - 1, trim, r + 1.8);
    for (let side = 0; side < n; side++) {
      const a = Math.PI + (side / n) * Math.PI * 2;
      const flat = (r - 0.25) * Math.cos(Math.PI / n);
      b.facing(a, flat * Math.sin(a), v, flat * Math.cos(a));
      if ((side + i) % 2 === 0) b.rect(trim, -2.4, 2.4, 1, high * 0.44, 0.12).disc(trim, 0, high * 0.44, 2.4, 0.12, 12).rect(P.dark, -1.7, 1.7, 1, high * 0.44, 0.24).disc(P.dark, 0, high * 0.44, 1.7, 0.24, 12);
      else {
        b.rect(trim, -2, 2, high * 0.26, high * 0.56, 0.12);
        b.rect(within, -1.6, 1.6, high * 0.28, high * 0.54, 0.17);
        bars(b, P.dark, -1.6, 1.6, high * 0.28, high * 0.54, 0.25, 4, 0.35);
      }
    }
    v += high;
    b.facing(0);
    curvedRoof(b, TILES, polygon(n, r + 4.6), polygon(n, r - 1.4), v - 1.6, v + 2, { lift: 1.2, thick: 0.7, verge: VERGE, bead: 0.42, fine: [4, 2] });
    if (i === storeys - 1) curvedRoof(b, TILES, polygon(n, r - 0.4), polygon(n, 0.01), v + 1.2, v + 13, { lift: 0, thick: 0.4, verge: VERGE, bead: 0.42, fine: [1, 4] });
    for (const [x, z] of polygon(n, r + 4.4)) b.rod(GILT, [x, v - 0.9, z], [x, v - 2.8, z], 0.24, { to: 0.5, sides: 6 });
  }
  const top = v + 12;
  const metal = GILT;
  b.rod(metal, [0, top, 0], [0, top + 3, 0], 1.6, { to: 1, sides: 10 });
  for (let i = 0; i < 4; i++) b.ball(metal, 0, top + 4.6 + i * 3.4, 0, 2 - i * 0.4, 1.6 - i * 0.2, 2 - i * 0.4, { round: 10, rows: 6 });
  b.rod(metal, [0, top + 3, 0], [0, top + 15, 0], 0.5, { sides: 6 }).rod(metal, [0, top + 15, 0], [0, top + 22, 0], 0.5, { to: 0.1, sides: 6 });
  b.facing(Math.PI);
  for (let i = 0; i < 4; i++) b.block(STONE, -4, 4, i * 1.5, (i + 1) * 1.5, 20, 26.4 - i * 1.6, false);
  figure(b, 8, 21, FOLK.photographer, 2.9, 3);
  return b.floodlit(lit);
}

/** The gate of a walled town: a tunnel through the brick, and a hall with two roofs on top. */
function gateTower(): Site {
  const b = new Site();
  const [X, Z, IN, BASE] = [75, 38, 19, 46];
  const [brick, dark] = [paint('#8f918a', 'bricks'), paint('#74776f')];
  // the wall leans in as it goes up
  const lean = 4;
  b.facing(0);
  const n = 12;
  const arch = (i: number): readonly [number, number] => {
    const a = Math.PI - (i / n) * Math.PI;
    return [IN * Math.cos(a), 34 + 6.4 * Math.sin(a)];
  };
  for (const s of [-1, 1]) {
    const at = (x: number, v: number, z: number): Spot => [x, v, s * (z - (v / BASE) * lean)];
    const face = (coat: Paint, list: Spot[]): void => void b.facet(coat, s > 0 ? list : [...list].reverse());
    // left and right of the tunnel, and above it
    face(brick, [at(-X, 0, Z), at(-IN, 0, Z), at(-IN, 34, Z), at(-IN, BASE, Z), at(-X + lean, BASE, Z)]);
    face(brick, [at(IN, 0, Z), at(X, 0, Z), at(X - lean, BASE, Z), at(IN, BASE, Z), at(IN, 34, Z)]);
    for (let i = 0; i < n; i++) {
      const [[x0, y0], [x1, y1]] = [arch(i), arch(i + 1)];
      face(brick, [at(x0, y0, Z), at(x1, y1, Z), at(x1, BASE, Z), at(x0, BASE, Z)]);
      // a ring of stones round the arch
      const [o0, o1] = [[x0 * 1.13, 34 + (y0 - 34) * 1.42], [x1 * 1.13, 34 + (y1 - 34) * 1.42]];
      face(dark, [at(x0, y0, Z + 0.3), at(x1, y1, Z + 0.3), at(o1[0], o1[1], Z + 0.3), at(o0[0], o0[1], Z + 0.3)]);
    }
    for (const k of [-1, 1]) face(dark, k < 0 ? [at(-IN * 1.13, 0, Z + 0.3), at(-IN, 0, Z + 0.3), at(-IN, 34, Z + 0.3), at(-IN * 1.13, 34, Z + 0.3)] : [at(IN, 0, Z + 0.3), at(IN * 1.13, 0, Z + 0.3), at(IN * 1.13, 34, Z + 0.3), at(IN, 34, Z + 0.3)]);
    b.facet(brick, s > 0 ? [[X, 0, Z], [X, 0, -Z], [X - lean, BASE, -Z + lean], [X - lean, BASE, Z - lean]] : [[-X, 0, -Z], [-X, 0, Z], [-X + lean, BASE, Z - lean], [-X + lean, BASE, -Z + lean]]);
    // the walls of the tunnel
    b.facet(brick, s > 0 ? [[IN, 0, -Z], [IN, 0, Z], [IN, 34, Z - 3], [IN, 34, -Z + 3]] : [[-IN, 0, Z], [-IN, 0, -Z], [-IN, 34, -Z + 3], [-IN, 34, Z - 3]]);
  }
  for (let i = 0; i < n; i++) {
    const [[x0, y0], [x1, y1]] = [arch(i), arch(i + 1)];
    b.facet(dark, [[x0, y0, -Z + 3], [x1, y1, -Z + 3], [x1, y1, Z - 3], [x0, y0, Z - 3]]);
  }
  b.block(PAVING, -X + lean + 0.1, X - lean - 0.1, BASE - 0.2, BASE + 0.4, -Z + lean + 0.1, Z - lean - 0.1, false);
  // battlements
  for (const s of [-1, 1]) {
    b.block(brick, -X + lean, X - lean, BASE, BASE + 3, s > 0 ? Z - lean - 1.8 : -Z + lean, s > 0 ? Z - lean : -Z + lean + 1.8);
    for (let i = 0; i < 18; i++) b.block(brick, -70.6 + i * 8.05, -66 + i * 8.05, BASE + 3, BASE + 7, s > 0 ? Z - lean - 1.8 : -Z + lean, s > 0 ? Z - lean : -Z + lean + 1.8, false);
    b.block(brick, s > 0 ? X - lean - 1.8 : -X + lean, s > 0 ? X - lean : -X + lean + 1.8, BASE, BASE + 3, -Z + lean, Z - lean);
    for (let i = 0; i < 8; i++) b.block(brick, s > 0 ? X - lean - 1.8 : -X + lean, s > 0 ? X - lean : -X + lean + 1.8, BASE + 3, BASE + 7, -33.6 + i * 8.5, -29.2 + i * 8.5, false);
  }
  // the hall
  const [HX, HZ, V] = [44, 15, BASE + 2];
  b.block(STONE, -HX - 6, HX + 6, BASE, V, -HZ - 7, HZ + 7).block(LACQUER, -HX, HX, V, V + 23.6, -HZ, HZ);
  const pillars = 8;
  for (const [turn, half, deep] of [[Math.PI, HX, HZ], [0, HX, HZ], [Math.PI / 2, HZ, HX], [-Math.PI / 2, HZ, HX]] as const) {
    b.facing(turn);
    const count = half === HX ? pillars : 3;
    for (let i = 0; i <= count; i++) b.rod(LACQUER, [-half - 4 + (i * (2 * half + 8)) / count, V, deep + 4], [-half - 4 + (i * (2 * half + 8)) / count, V + 16, deep + 4], 1, { sides: 9, casts: true });
    for (let i = 0; i < count; i++) {
      const [u, w] = [-half + ((i + 0.5) * 2 * half) / count, half / count - 0.9];
      b.rect(CREAM, u - w, u + w, V + 1.4, V + 13, deep + 0.1);
      bars(b, LACQUER, u - w, u + w, V + 1.4, V + 13, deep + 0.2, 6, 0.36);
      b.rect(LACQUER, u - w, u + w, V + 1.4, V + 5, deep + 0.3);
    }
    b.block(LACQUER, -half - 4.6, half + 4.6, V + 14, V + 18, deep + 3.2, deep + 4.8, false).rect(BLUE, -half - 4.6, half + 4.6, V + 14, V + 16.6, deep + 5).rect(GREEN, -half - 4.6, half + 4.6, V + 16.6, V + 18, deep + 5);
    for (let u = -half - 2; u <= half + 2; u += 5) b.rect(GILT, u - 1.2, u + 1.2, V + 15, V + 15.6, deep + 5.12);
  }
  b.facing(0);
  const [tiles, rim] = [paint('#6f7a5a', 'pantiles'), paint('#4f5a40')];
  curvedRoof(b, tiles, oblong(HX + 9.4, HZ + 9.4), oblong(HX - 2, HZ - 2), V + 17.6, V + 26, { lift: 3, verge: rim, bead: 0.8 });
  b.block(LACQUER, -HX + 2.4, HX - 2.4, V + 24, V + 41.7, -HZ + 2.4, HZ - 2.4);
  for (const turn of [0, Math.PI]) {
    b.facing(turn);
    for (let i = 0; i < 7; i++) {
      const u = -HX + 8 + i * 12;
      b.rect(CREAM, u - 4, u + 4, V + 27.4, V + 34, HZ - 2.3);
      bars(b, LACQUER, u - 4, u + 4, V + 27.4, V + 34, HZ - 2.2, 7, 0.36);
    }
    b.rect(BLUE, -HX + 2.4, HX - 2.4, V + 34.8, V + 37.4, HZ - 2.2);
    b.board(sign('gate-tower', 15, 8, (pen) => pen.ground('#2f4a6b').frame(0.3, 14.7, 0.3, 7.7, 0.5, gold).text('南门', 7.5, 4, 4.2, gold, { type: 'kai', apart: 0.08 }), 10), GILT, 0, V + 27.8, HZ - 2.3, 1.7);
  }
  b.facing(0);
  // the upper roof: a skirt all round, and a gable on it
  const E = V + 37;
  curvedRoof(b, tiles, oblong(HX + 5, HZ + 6), oblong(HX - 7, 7.6), E, E + 10, { lift: 3, verge: rim, bead: 0.8 });
  b.at(0, 0, 0, () => gable(b, tiles, { width: 2 * (HX - 7), depth: 15.2, eave: E + 9.4, rise: 11, over: 0.8, thick: 0.9, wall: LACQUER, verge: rim, ridge: rim }));
  for (const s of [-1, 1]) b.prism(rim, s > 0 ? [[HX - 8.4, E + 21], [HX - 5.4, E + 21], [HX - 4.4, E + 26.6], [HX - 7, E + 25]] : [[5.4 - HX, E + 21], [8.4 - HX, E + 21], [7 - HX, E + 25], [4.4 - HX, E + 26.6]], -0.9, 0.9);
  b.facing(Math.PI);
  for (const s of [-1, 1]) {
    lantern(b, s * 8, V + 11, HZ + 4, 2.4);
    lantern(b, s * 19, V + 11, HZ + 4, 2.4);
    b.rod(P.timber, [s * 62, BASE, 30], [s * 62, BASE + 26, 30], 0.4, { sides: 5 });
    b.at(s * 62, BASE + 16, 30, () => b.facet(paint(RED), [[0.3, 0, 0], [8, 1.4, 1.4], [0.3, 9, 0]], false).facet(paint(RED), [[8, 1.4, 1.4], [0.3, 0, 0], [0.3, 9, 0]], false));
  }
  return b.floodlit([
    { half: [X, Z], from: 0, to: BASE + 7 },
    { half: [HX, HZ], from: V, to: V + 20, lamps: { before: 6.4, on: V } },
    { half: [HX - 2, HZ - 2], from: V + 24, to: E + 4 },
  ]);
}

/** One of the two that sit before every gate of any importance: a lion of stone with curls, and a ball under its paw. */
function lion(): Site {
  const b = new Site();
  b.facing(Math.PI);
  const [stone, dark] = [paint('#b7b1a2'), paint('#8f897b')];
  b.block(stone, -5, 5, 0, 1.6, -5.6, 5.6).block(stone, -4.2, 4.2, 1.6, 7.4, -4.8, 4.8).block(stone, -4.8, 4.8, 7.4, 8.8, -5.4, 5.4, false);
  for (const turn of [0, Math.PI / 2, Math.PI, -Math.PI / 2]) b.at(0, 0, 0, () => b.rect(dark, -2.6, 2.6, 2.8, 6.2, turn % Math.PI ? 4.3 : 4.9), turn);
  b.at(0, 8.8, 0, () => {
    // haunches, chest and shoulders, then the legs before them
    b.ball(stone, 0, 2.6, -2.2, 3, 2.7, 2.5, { round: 11, rows: 7, casts: true }).ball(stone, 0, 5, 0, 2.6, 3.8, 2.2, { round: 11, rows: 7, casts: true });
    for (const s of [-1, 1]) b.rod(stone, [s * 1.7, 4.6, 1], [s * 1.8, 0.6, 2.6], 0.85, { sides: 8 }).ball(stone, s * 1.8, 0.6, 3.1, 1, 0.7, 1.2, { round: 8, rows: 4 }).ball(stone, s * 2.4, 1, -0.6, 1.2, 1.1, 1.9, { round: 8, rows: 5 });
    b.ball(dark, -1.8, 1.4, 3.6, 1.25, 1.25, 1.25, { round: 10, rows: 6 });
    // the head, with its curls all round, brows, a flat nose, and the mouth that is always open
    b.ball(stone, 0, 9.4, 1, 2.6, 2.4, 2.4, { round: 11, rows: 7, casts: true });
    for (let row = 0; row < 3; row++) for (let i = 0; i < 9; i++) {
      const [turn, up] = [((i + (row % 2) / 2) / 9) * Math.PI * 2, 0.95 - row * 0.62];
      const [x, z] = [Math.sin(turn) * Math.cos(up), Math.cos(turn) * Math.cos(up)];
      if (z > 0.45) continue;
      b.ball(dark, x * 2.8, 9.4 + Math.sin(up) * 2.5, 1 + z * 2.6, 0.75, 0.75, 0.75, { round: 7, rows: 4 });
    }
    for (const s of [-1, 1]) b.ball(stone, s * 1.05, 10.3, 3, 0.75, 0.55, 0.5, { round: 7, rows: 4 }).ball(P.dark, s * 1, 9.8, 3.2, 0.36, 0.36, 0.3, { round: 6, rows: 4 }).ball(stone, s * 2.5, 10.4, 0.8, 0.5, 0.9, 0.7, { round: 6, rows: 4 });
    b.ball(stone, 0, 9.1, 3.4, 1, 0.6, 0.7, { round: 8, rows: 5 }).block(P.dark, -1.2, 1.2, 7.6, 8.4, 2.4, 3.35, false).block(stone, -1.3, 1.3, 7, 7.7, 1.8, 3.5, false);
    // a bell on its collar, and the tail that stands up behind
    b.rod(dark, [0, 6.4, 0.6], [0, 7, 0.8], 2.45, { sides: 12 }).ball(stone, 0, 5.8, 2.8, 0.7, 0.8, 0.6, { round: 8, rows: 4 });
    b.ball(stone, 0, 4.6, -4, 1.3, 2.4, 0.9, { round: 8, rows: 5 });
  });
  return b;
}

export const OLD_CHINA: Kinds = {
  'stone-lion-cn': { '': lion },
  'archway-cn': { '': archway },
  'pavilion-cn': { '': pavilion },
  'pagoda-cn': { '': pagoda },
  'gate-tower-cn': { '': gateTower },
};
