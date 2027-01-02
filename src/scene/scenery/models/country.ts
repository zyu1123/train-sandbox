import * as THREE from 'three';
import { getSceneryDef } from '../../../core/scenery';
import { Assembly, box, sheet } from '../../drawing/build';
import { type Paint, grown, paint } from '../../drawing/ink';
import { here } from '../kit/country';
import { fruitTree, stoneLantern } from '../kit/garden';
import { P, bars, bush, gable, pent, sash } from '../kit/parts';
import { type Drawing, drawing } from '../kit/sheet';
import { type Kinds, Site, type Spot, each } from '../kit/site';

/** Fields, and the farms among them. */

const EARTH = paint('#97805d', 'ground');
const BANK = paint('#8f8f55');
const GRASS = paint('#8f9259', 'lawn');
const THATCH = paint('#8d7a58', 'ribs');
const STRAW = paint('#cdb36c', 'needles');

const size = (kind: string): [w: number, d: number] => {
  const { w, d } = getSceneryDef(kind).footprint as { w: number; d: number };
  return [w, d];
};

// ---------------------------------------------------------------------------
// Rice

/** What is growing: the colour of the ground, of the plants, and how thickly they stand. */
const CROPS = [
  { ground: '#a9ad68', plants: '#7d8445', thick: 1 }, // summer
  { ground: '#b7b878', plants: '#8b9250', thick: 0.8 },
  { ground: '#cdb56c', plants: '#a88b43', thick: 1 }, // ready to cut
  { ground: '#b8beae', plants: '#8b9860', thick: 0.45 }, // just planted, still under water
];

function rice(crop: (typeof CROPS)[number]): Assembly {
  const [w, d] = size('field');
  const bank = 3;
  const [width, depth] = [w - bank * 2, d - bank * 2];
  const { canvas, ctx } = sheet(width, depth, 7);
  ctx.fillStyle = crop.ground;
  ctx.fillRect(0, 0, width, depth);
  // rows of plants, each a short upright stroke or two
  ctx.fillStyle = crop.plants;
  for (let row = 0; row * 4.2 < depth - 2; row++) {
    for (let i = 0; i * 2.1 < width - 2; i++) {
      const luck = Math.abs(Math.sin(row * 57.3 + i * 91.7) * 43758.5) % 1;
      if (luck > crop.thick) continue;
      ctx.fillRect(1.6 + i * 2.1 + luck * 0.5, 1.6 + row * 4.2, 0.45, 1.5 + luck * 1.1);
    }
  }
  const kit = new Assembly().paste(canvas, new THREE.PlaneGeometry(width, depth).rotateX(-Math.PI / 2).translate(0, 0.6, 0), crop === CROPS[3] ? paint('#ffffff', 'water', 0.25) : grown('#ffffff'));
  for (const z of [-1, 1]) kit.add(BANK, box(w, 1.5, bank, 0, 0.75, (z * (d - bank)) / 2));
  for (const x of [-1, 1]) kit.add(BANK, box(bank, 1.5, d - bank * 2, (x * (w - bank)) / 2, 0.75, 0));
  return kit;
}

/** Rice that has been cut, hung over poles to dry. */
function riceRack(): Site {
  const b = new Site();
  const pole = paint('#a38a5c');
  b.facing(0);
  for (const x of [-26, -13, 0, 13, 26]) {
    b.rod(pole, [x, 0, -3.4], [x, 13.4, 0.6], 0.42, { sides: 5 }).rod(pole, [x, 0, 3.4], [x, 13.4, -0.6], 0.42, { sides: 5 });
  }
  for (const v of [6.6, 11.6]) {
    b.rod(pole, [-28, v, 0], [28, v, 0], 0.42, { sides: 5 });
    // sheaves parted over the pole, one next to the other
    for (let i = 0; i < 24; i++) {
      const x = -26.2 + i * 2.28;
      for (const s of [-1, 1]) {
        const [low, lean] = [v - 4.9 + ((i * 5) % 4) * 0.35, (((i * 7) % 5) - 2) * 0.16];
        b.rod(STRAW, [x, v + 0.8, s * 0.2], [x + lean, low, s * 1.7], 0.55, { to: 1.35, sides: 6 });
      }
    }
  }
  return b;
}

/** Nobody is afraid of it, least of all the sparrow on its hat. */
function scarecrow(): Site {
  const b = new Site();
  const [pole, shirt, trousers] = [paint('#8a6f4c'), paint('#5f7790', 'plain', 0.6), paint('#7a5f4a')];
  b.facing(Math.PI).rod(pole, [0, 0, 0], [0, 11, 0], 0.32, { sides: 5 }).rod(pole, [-5.4, 8.2, 0], [5.4, 8.2, 0], 0.28, { sides: 5 });
  b.prism(shirt, [[-1.5, 4.4], [1.5, 4.4], [1.7, 8.9], [-1.7, 8.9]], -0.8, 0.8, false).prism(trousers, [[-1.4, 2.6], [1.4, 2.6], [1.4, 4.4], [-1.4, 4.4]], -0.7, 0.7, false);
  for (const s of [-1, 1]) {
    b.prism(shirt, s > 0 ? [[1.5, 7.3], [4.4, 7.1], [4.4, 9], [1.5, 8.9]] : [[-4.4, 7.1], [-1.5, 7.3], [-1.5, 8.9], [-4.4, 9]], -0.7, 0.7, false);
    b.rod(STRAW, [s * 4.4, 8.1, 0], [s * 5.8, 7.8, 0], 0.5, { to: 0.8, sides: 6 });
  }
  b.rect(paint('#c94f3a'), -1.2, 1.2, 8.3, 8.9, 0.85).ball(paint('#ddd0ab'), 0, 10.4, 0, 1.5, 1.6, 1.5);
  b.drawn(drawing('scarecrow:face', 2, 1.7, (pen) => {
    pen.ground('#ddd0ab');
    if (here(false, true, true)) return void pen.disc(0.6, 1.05, 0.16, '#38332e').disc(1.4, 1.05, 0.16, '#38332e').line([[0.45, 1.4], [0.8, 1.35]], 0.09, '#38332e').line([[1.2, 1.35], [1.55, 1.4]], 0.09, '#38332e').line([[0.55, 0.62], [0.8, 0.42], [1.2, 0.42], [1.45, 0.62]], 0.12, '#a8402f');
    // the letters that every scarecrow of Japan has for a face
    pen.text('へ', 0.5, 1.25, 0.6, '#38332e', { type: 'brush' }).text('へ', 1.5, 1.25, 0.6, '#38332e', { type: 'brush' }).text('の', 0.5, 0.9, 0.5, '#38332e', { type: 'brush' }).text('の', 1.5, 0.9, 0.5, '#38332e', { type: 'brush' }).text('も', 1, 0.75, 0.5, '#38332e', { type: 'brush' }).text('へ', 1, 0.25, 0.6, '#38332e', { type: 'brush' });
  }, 30), 0, 9.5, 1.52, 2, 1.7);
  b.rod(paint('#c4a45c', 'ribs'), [0, 11.3, 0], [0, 13.2, 0], 3, { to: 0.5, sides: 12 });
  b.ball(paint('#8a6a4a'), 0.9, 13.4, 0.2, 0.7, 0.6, 0.9, { round: 6, rows: 4 }).ball(paint('#8a6a4a'), 0.9, 14.1, 0.8, 0.45, 0.45, 0.45, { round: 6, rows: 4 });
  return b;
}

// ---------------------------------------------------------------------------
// Other crops

/** A bed of earth with furrows across it, seen from the front. */
function furrows(b: Site, x0: number, x1: number, z0: number, z1: number, count: number, high = 1.5): number[] {
  const wide = (z1 - z0) / count;
  return Array.from({ length: count }, (_, i) => {
    const z = z0 + (i + 0.5) * wide;
    b.at(0, 0, 0, () => b.prism(EARTH, [[z - wide * 0.42, 0.4], [z + wide * 0.42, 0.4], [z + wide * 0.24, high], [z - wide * 0.24, high]], -x1, -x0, false), -Math.PI / 2);
    return z;
  });
}

/** A row of plants as those see it who are too far off to tell one from the other: so wide at its foot and at its top. */
function drill(b: Site, coat: Paint, [x0, x1]: readonly [number, number], z: number, [foot, top]: readonly [number, number], v0: number, v1: number): void {
  b.at(0, 0, 0, () => b.prism(coat, [[z - foot, v0], [z + foot, v0], [z + top, v1], [z - top, v1]], -x1, -x0, false), -Math.PI / 2);
}

/** Cabbages, leeks, carrots, and beans on poles. */
function vegetables(): Site {
  const b = new Site();
  const [X, Z] = [35, 25];
  b.facing(0).block(EARTH, -X, X, 0, 0.4, -Z, Z, false);
  const [cabbage, heart, leek, white] = [paint('#8a9a5c', 'leaves'), paint('#b9c17c', 'leaves'), paint('#6f8752', 'needles'), paint('#e3dfc4')];
  for (const z of furrows(b, 2, 33, -23, -5, 4)) {
    b.afar(2, () => {
      for (let i = 0; i < 7; i++) {
        const x = 4.4 + i * 4.4;
        b.ball(cabbage, x, 1.7, z, 1.95, 0.95, 1.95, { round: 7, rows: 3, rough: 0.16 }).ball(heart, x, 2.3, z, 1.15, 1, 1.15, { round: 7, rows: 3 });
      }
    }, () => drill(b, cabbage, [2.6, 32.6], z, [1.9, 1.2], 1.4, 2.7));
  }
  for (const z of furrows(b, -33, -2, -23, -5, 5, 2)) {
    b.afar(1, () => {
      for (let i = 0; i < 16; i++) {
        const x = -31.6 + i * 1.9;
        b.rod(white, [x, 1.6, z], [x, 2.6, z], 0.32, { sides: 4 });
        for (const lean of [-0.8, 0.2, 0.9]) b.rod(leek, [x, 2.5, z], [x + lean, 6.4, z + lean * 0.4], 0.3, { to: 0.08, sides: 3, open: true });
      }
    }, () => drill(b, leek, [-32.4, -2.4], z, [0.7, 0.3], 1.6, 5.4));
  }
  for (const z of furrows(b, -33, -2, 0, 22, 5)) {
    b.afar(2, () => {
      for (let i = 0; i < 13; i++) b.ball(leek, -31.4 + i * 2.4, 2, z, 1.25, 1.2, 1.3, { round: 6, rows: 3, rough: 0.2 });
    }, () => drill(b, leek, [-32.6, -2.4], z, [1.3, 0.8], 1.4, 3.1));
  }
  // beans climb on poles that lean against each other
  for (const z of [5, 16]) {
    drill(b, EARTH, [2, 33], z, [4, 2.8], 0.4, 1.4);
    b.afar(2.8, () => {
      for (let i = 0; i < 8; i++) {
        const x = 3.6 + i * 4;
        for (const s of [-1, 1]) b.rod(paint('#a58d5b'), [x, 1, z + s * 2.6], [x, 12.4, z - s * 0.5], 0.2, { sides: 4 }).ball(P.leaves, x, 4.6 + ((i * 3) % 4), z + s * 1.6, 1.5, 3.2, 0.9, { round: 7, rows: 4, rough: 0.2 });
      }
    }, () => drill(b, P.leaves, [2.4, 32.8], z, [2.5, 0.7], 1.2, 9.6));
    b.rod(paint('#a58d5b'), [2.6, 11.4, z], [32.6, 11.4, z], 0.2, { sides: 4 });
  }
  for (const [x, v] of [[-10, 3.1], [8, 3], [20, 3.4]]) b.ball(paint('#c4483a'), x, v, 7.6, 0.4, 0.5, 0.4, { round: 5, rows: 3 });
  return b;
}

/** Flowers as far as one can see, in rows: each clump of leaves has its blossoms on top. */
function flowerField(colours: readonly string[], high: number): Site {
  const b = new Site();
  const [w, d] = size('flowers');
  b.facing(0).block(paint('#8c8a55', 'lawn'), -w / 2, w / 2, 0, 0.8, -d / 2, d / 2, false);
  const [rows, count] = [12, 24];
  const [deep, wide] = [(d - 5) / rows, (w - 6) / count];
  const green = paint('#76833f', 'leaves');
  for (let i = 0; i < rows; i++) {
    const z = -d / 2 + 2.5 + (i + 0.5) * deep;
    b.block(green, -w / 2 + 2, w / 2 - 2, 0.8, 0.8 + high * 0.45, z - deep * 0.34, z + deep * 0.34, false);
    const coat = paint(colours[Math.floor((i * colours.length) / rows)], 'leaves', 0.8);
    for (let k = 0; k < count; k++) {
      const luck = ((k * 7 + i * 5) % 6) / 6;
      b.ball(coat, -w / 2 + 3 + (k + 0.5) * wide, 0.8 + high * 0.5, z + (luck - 0.5) * 0.9, wide * (0.56 + luck * 0.08), high * (0.46 + luck * 0.12), deep * 0.42, { round: 7, rows: 4, rough: 0.14 });
    }
  }
  return b;
}

/** Sunflowers, all looking the same way. */
function sunflowers(): Site {
  const b = new Site();
  const [w, d] = size('flowers');
  b.facing(0).block(EARTH, -w / 2, w / 2, 0, 0.6, -d / 2, d / 2, false);
  b.facing(Math.PI);
  const [petals, heart, green] = [paint('#dfac35', 'bare'), paint('#6b4a2c', 'bare'), paint('#74833f', 'leaves')];
  const [rows, count] = [9, 19];
  for (let i = 0; i < rows; i++) {
    const z = -d / 2 + 6 + i * ((d - 12) / (rows - 1));
    b.block(green, -w / 2 + 3, w / 2 - 3, 0.6, 7.4, z - 1.9, z + 1.4, false);
    for (let k = 0; k < count; k++) {
      const u = -w / 2 + 6 + (k * (w - 12)) / (count - 1) + (i % 2 ? 1.6 : -1.6);
      const v = 9.4 + ((k * 5 + i * 3) % 4) * 0.6;
      b.rod(green, [u, 6, z], [u, v, z + 1.2], 0.35, { sides: 4, open: true });
      b.at(u, v, z + 1.4, () => {
        b.afar(1.4, () => {
          b.shape(petals, Array.from({ length: 16 }, (_, n): [number, number] => {
            const [a, r] = [(n / 16) * Math.PI * 2, n % 2 ? 2.4 : 3.2];
            return [r * Math.cos(a), r * Math.sin(a)];
          }), 0).disc(heart, 0, 0, 1.05, 0.12, 9);
        }, () => b.disc(petals, 0, 0, 2.9, 0, 6).dear(2, () => b.disc(heart, 0, 0, 1.1, 0.12, 4)));
        b.at(0, 0, 0, () => b.disc(green, 0, 0, 2.6, 0.05, 8), Math.PI);
      }, 0.12 * (((k * 3 + i) % 5) - 2), 0.35);
    }
  }
  return b;
}

const FLOWERS = {
  lavender: () => flowerField(['#8d7bab', '#9b86b4', '#7f70a3'], 6.4),
  stripes: () => flowerField(['#8d7bab', '#efe6d2', '#c9574a', '#dd93a0', '#dfab3c', '#efe6d2'], 5.4),
  sunflowers,
  rape: () => flowerField(['#d8c04a'], 7),
};

/** Hedges of tea along the slope, clipped round, with fans on poles that keep the frost off them. */
function tea(): Site {
  const b = new Site();
  const [X, Z] = [70, 50];
  const [leaves, young, steel] = [paint('#5f7440', 'leaves'), paint('#8b9a4e', 'leaves'), paint('#b9b9ae')];
  b.facing(0).block(EARTH, -X, X, 0, 0.6, -Z, Z, false);
  const rows = 10;
  const wide = (2 * Z - 3) / rows;
  const [half, high] = [wide * 0.42, 6.6];
  b.facing(Math.PI / 2);
  for (let i = 0; i < rows; i++) {
    const u = Z - 1.5 - (i + 0.5) * wide;
    const over = (k: number, from: number, sides = 10): [number, number][] => Array.from({ length: sides + 1 }, (_, n) => {
      const a = from + (n / sides) * (Math.PI - 2 * from);
      return [u + Math.cos(a) * half * k, 0.6 + Math.sin(a) * high * k];
    });
    // a gap in the middle to walk through
    for (const [w0, w1] of [[-X + 2, -2.4], [2.4, X - 2]]) {
      const row = (sides: number, size: number): void => void b.prism(leaves, over(1, 0, sides), w0 + half, w1 - half, false).prism(young, over(size, 0.75, sides - 2), w0 + half * 0.8, w1 - half * 0.8, false);
      // with fewer corners the young leaves have to lie further out, or the old ones would come through
      b.afar(1, () => row(10, 1.02), () => row(6, 1.05));
      for (const w of [w0 + half, w1 - half]) b.ball(leaves, u, 0.6, w, half, high, half, { round: 12, rows: 8 });
    }
  }
  b.facing(Math.PI);
  for (const [u, w, turn] of [[-38, 14, 0.4], [34, -16, -0.3]]) {
    b.rod(steel, [u, 0, w], [u, 42, w], 0.6, { to: 0.45, sides: 7 });
    b.at(u, 42, w, () => {
      b.rod(steel, [0, 0, -1.4], [0, -0.5, 2], 0.75, { sides: 7 });
      for (let k = 0; k < 3; k++) {
        const a = k * 2.094 + 0.5;
        const [c, s] = [Math.cos(a), Math.sin(a)];
        b.at(0, -0.5, 2.1, () => b.shape(P.white, [[-s * 0.3, c * 0.3], [c * 5 - s * 0.7, s * 5 + c * 0.7], [c * 5 + s * 0.7, s * 5 - c * 0.7], [s * 0.3, -c * 0.3]].reverse() as [number, number][], 0));
        b.at(0, -0.5, 2, () => b.shape(P.white, [[-s * 0.3, c * 0.3], [c * 5 - s * 0.7, s * 5 + c * 0.7], [c * 5 + s * 0.7, s * 5 - c * 0.7], [s * 0.3, -c * 0.3]].map(([x, y]) => [-x, y] as [number, number]), 0), Math.PI);
      }
    }, turn);
  }
  return b;
}

/** Fruit trees on grass, with a ladder against one of them and crates under it. */
function orchard(leaves: string, fruit: string): Site {
  const b = new Site();
  const [X, Z] = [70, 50];
  b.facing(0).block(paint('#969a5e', 'lawn'), -X, X, 0, 0.6, -Z, Z, false);
  b.facing(Math.PI);
  const coat = paint(leaves, 'leaves');
  for (let i = 0; i < 12; i++) {
    const [u, w] = [-51 + (i % 4) * 34 + (((i * 7) % 5) - 2) * 0.7, -32 + Math.floor(i / 4) * 32 + (((i * 3) % 5) - 2) * 0.7];
    const [high, r] = [15 + ((i * 5) % 4) * 0.8, 9 + ((i * 3) % 4) * 0.4];
    fruitTree(b, u, 0.6, w, high, r, coat, fruit, 13, 0.95, 11);
    b.at(u, 0.65, w, () => b.disc(paint('#8a8352', 'ground'), 0, 0, r * 0.9, 0, 12), 0, Math.PI / 2);
    if (i % 3 === 0) b.ball(paint(fruit), u + 5, 1, w + 6, 0.5, 0.5, 0.5, { round: 6, rows: 4 }).ball(paint(fruit), u + 2.6, 1, w + 7.4, 0.5, 0.5, 0.5, { round: 6, rows: 4 });
  }
  // the ladder has three legs, as they have in orchards
  const ladder = paint('#c7c5b8');
  b.at(-8, 0.6, 12, () => {
    for (const s of [-1, 1]) b.rod(ladder, [s * 2.6, 0, 3], [s * 0.7, 18, -1], 0.28, { sides: 5 });
    for (let i = 1; i < 7; i++) b.rod(ladder, [-2.6 + i * 0.27, i * 2.6, 3 - i * 0.58], [2.6 - i * 0.27, i * 2.6, 3 - i * 0.58], 0.2, { sides: 4 });
    b.rod(ladder, [0, 18, -1], [0, 0, -6.6], 0.25, { sides: 5 });
  });
  for (const [u, v, w] of [[8, 0, 12], [13.6, 0, 12.4], [10.6, 3.2, 12.2]]) {
    b.block(P.crate, u - 2.6, u + 2.6, v + 0.6, v + 3.6, w - 1.8, w + 1.8, false);
    for (let k = 0; k < 6; k++) b.ball(paint(fruit), u - 1.7 + (k % 3) * 1.7, v + 3.7, w - 0.8 + Math.floor(k / 3) * 1.6, 0.75, 0.6, 0.75, { round: 6, rows: 4 });
  }
  return b;
}

/** Three tunnels of plastic sheet over hoops, with something green inside. */
function greenhouse(): Site {
  const b = new Site();
  const [film, hoop, inside, dark] = [paint('#dfe2d4', 'plain', 0.35), paint('#a9afa8', 'bare', 0.7), paint('#a9b98a', 'bare', 0.5), paint('#7d8b83', 'bare')];
  const [R, HIGH, LONG] = [15, 21, 32];
  b.facing(0).block(EARTH, -50, 50, 0, 0.4, -35, 35, false);
  const arch = (k = 1, n = 12): [number, number][] => Array.from({ length: n + 1 }, (_, i) => {
    const a = (i / n) * Math.PI;
    const c = Math.cos(a);
    return [Math.sign(c) * Math.abs(c) ** 0.72 * R * k, 0.4 + Math.sin(a) ** 0.8 * (HIGH - 0.4) * k];
  });
  for (const x of [-33, 0, 33]) {
    b.facing(Math.PI, x);
    b.prism(film, arch(), -LONG, LONG);
    for (let i = 0; i <= 8; i++) {
      const w = -LONG + 0.4 + i * 7.9;
      const line = arch(1.005);
      b.dear(2.5, () => {
        for (let k = 0; k + 1 < line.length; k++) b.rod(hoop, [line[k][0], line[k][1], w], [line[k + 1][0], line[k + 1][1], w], 0.2, { sides: 3, open: true });
      });
    }
    for (const [turn, w] of [[0, LONG], [Math.PI, LONG]]) {
      b.at(0, 0, 0, () => {
        b.shape(inside, [[-R * 0.95, 0.5], [R * 0.95, 0.5], [R * 0.9, 7.6], [-R * 0.9, 7.6]], w + 0.05);
        b.rect(hoop, -5, 5, 0.5, 14.6, w + 0.1).rect(film, -4.4, -0.2, 0.9, 14, w + 0.2).rect(film, 0.2, 4.4, 0.9, 14, w + 0.2).rect(inside, -4.2, -0.4, 1.1, 7.2, w + 0.3).rect(inside, 0.4, 4.2, 1.1, 7.2, w + 0.3);
        b.rect(dark, -2.4, 2.4, 16, 18.6, w + 0.1);
        for (const u of [-9.6, 9.6]) b.rect(hoop, u - 0.2, u + 0.2, 0.5, 16, w + 0.1);
      }, turn);
    }
    // green shows through the sides
    for (const s of [-1, 1]) {
      b.at(s * R * 1.0, 0, 0, () => b.at(0, 0.8, 0.02, () => b.rect(inside, -LONG + 1, LONG - 1, 0, 5.4, 0.12)), (s * Math.PI) / 2);
      b.rod(paint('#8fa6a0'), [s * (R + 0.4), 6.8, -LONG + 1], [s * (R + 0.4), 6.8, LONG - 1], 0.5, { sides: 6 });
    }
  }
  b.facing(Math.PI);
  for (const [u, w] of [[-16.6, 28], [16.4, 24]]) b.rod(paint('#5f86a6'), [u, 0.4, w], [u, 5, w], 1.8, { sides: 10 });
  return b;
}

// ---------------------------------------------------------------------------
// Farm houses

/** Under a roof of thatch as steep as hands laid together, so that the snow slides off it. */
function thatchedHouse(): Site {
  const b = new Site();
  const [X, Z, EAVE, TOP] = [27, 25, 14, 62];
  const [wood, wall, paper, frame] = [paint('#6d5340', 'ribs'), paint('#e6dcc4'), paint('#efe6cf', 'window'), P.brown];
  b.facing(0).block(paint('#b5a988', 'ground'), -38, 38, 0, 0.4, -28, 28, false).block(P.concrete, -X - 1, X + 1, 0.4, 1.6, -Z - 1, Z + 1, false);
  b.block(wood, -X, X, 1.6, EAVE + 2, -Z, Z);
  // the roof: two thick slopes that meet far above, and the gable between them full of windows
  const out = 33;
  const slope = (TOP - 9) / out;
  const thick = 5;
  b.facing(Math.PI);
  for (const s of [-1, 1]) {
    const line: [number, number][] = [[s * out, 9], [s * (out - thick * 0.8), 8], [0, TOP - thick * slope * 0.95], [0, TOP]];
    b.prism(THATCH, s > 0 ? [...line].reverse() : line, -Z - 2.4, Z + 2.4);
  }
  b.prism(paint('#7a6a50', 'planks'), [[-4.4, TOP - 5.4], [4.4, TOP - 5.4], [1.4, TOP + 1.6], [-1.4, TOP + 1.6]], -Z - 3, Z + 3);
  for (const w of [-22, -13, -4, 5, 14, 23]) b.rod(frame, [-5, TOP - 4.6, w], [5, TOP - 4.6, w], 0.6, { sides: 5 });
  for (const turn of [0, Math.PI]) {
    b.at(0, 0, 0, () => {
      b.prism(paint('#7d6249', 'ribs'), [[-24.6, EAVE], [24.6, EAVE], [0, TOP - 9]], Z - 1.2, Z + 0.05, false);
      for (const [v, half, count] of [[EAVE + 3, 15, 4], [EAVE + 16.4, 8, 2]] as const) {
        b.block(frame, -half - 5, half + 5, v - 1.8, v - 1, Z, Z + 0.7, false);
        for (let i = 0; i < count; i++) {
          const u = -half + ((i + 0.5) * 2 * half) / count;
          b.rect(frame, u - 3, u + 3, v, v + 7.4, Z + 0.1).rect(paper, u - 2.5, u + 2.5, v + 0.5, v + 6.9, Z + 0.2);
          bars(b, frame, u - 2.5, u + 2.5, v + 0.5, v + 6.9, Z + 0.3, 3, 0.2);
          b.rect(frame, u - 2.5, u + 2.5, v + 3.6, v + 3.8, Z + 0.3);
        }
      }
      b.rect(frame, -2.6, 2.6, EAVE + 27, EAVE + 32, Z + 0.1).rect(paper, -2.1, 2.1, EAVE + 27.5, EAVE + 31.5, Z + 0.2);
    }, turn);
  }
  // the front: a door, paper screens behind a narrow porch
  b.facing(Math.PI, 0, 0, -Z);
  pent(b, THATCH, -X - 1, X + 1, EAVE + 2.4, 6, 3, 1.4);
  for (const u of [-26, -9.4, 8.6, 26]) b.block(frame, u - 0.6, u + 0.6, 1.6, EAVE, 4, 5.2, false);
  b.rect(wall, -X, X, 1.6, EAVE, 0.05).rect(frame, 10, 24.6, 1.6, EAVE - 0.6, 0.1).rect(paint('#8a6b4b', 'ribs'), 10.6, 17, 1.8, EAVE - 1.2, 0.2).rect(P.dim, 17.6, 24, 1.8, EAVE - 1.2, 0.2);
  for (const u of [-21, -10.4]) {
    b.rect(frame, u - 5, u + 5, 2.4, EAVE - 1, 0.1).rect(paper, u - 4.6, u + 4.6, 2.8, EAVE - 1.4, 0.2);
    bars(b, frame, u - 4.6, u + 4.6, 2.8, EAVE - 1.4, 0.3, 6, 0.18);
    for (const v of [5.6, 8.4]) b.rect(frame, u - 4.6, u + 4.6, v, v + 0.18, 0.3);
  }
  b.block(P.timber, -26, 8, 2, 2.8, 0, 4, false);
  for (const turn of [Math.PI / 2, -Math.PI / 2]) {
    b.facing(turn, turn > 0 ? X : -X);
    sash(b, -10, 5, 8, 5, { frame, glass: paper });
    sash(b, 10, 5, 8, 5, { frame });
  }
  // firewood under the eaves
  b.facing(-Math.PI / 2, -X);
  for (let i = 0; i < 24; i++) b.disc(paint('#c9ab7c'), 1 + (i % 6) * 2.4 + (Math.floor(i / 6) % 2) * 1.2 - 8, 1.6 + 1.1 + Math.floor(i / 6) * 2, 1.05, 3.1, 7);
  b.block(paint('#7a5d44', 'ribs'), -8.4, 6.6, 0.6, 8.8, 0, 3, false);
  b.facing(Math.PI);
  bush(b, 33, 0.4, 24, 2.6);
  bush(b, -34, 0.4, 24, 2.2);
  stoneLantern(b, -31, 17);
  return b;
}

/** White plaster half a metre thick, so that what is in it does not burn, on a foot of black tiles. */
function storehouse(): Site {
  const b = new Site();
  const [plaster, iron] = [paint('#ece5d3'), paint('#4d4843')];
  const tiles = paint('#6f7478', 'pantiles');
  const [X, Z, EAVE] = [15, 12, 27];
  const foot = (): Drawing => drawing('storehouse:foot', 15, 9, (pen) => {
    pen.ground('#5a5754');
    for (let i = -4; i < 8; i++) pen.line([[i * 3, 0], [i * 3 + 9, 9]], 0.5, '#ebe4d2').line([[i * 3, 9], [i * 3 + 9, 0]], 0.5, '#ebe4d2');
    pen.fill(0, 15, 8.5, 9, '#ebe4d2').fill(0, 15, 0, 0.5, '#ebe4d2');
  }, 10);
  b.facing(0).block(P.concrete, -20, 20, 0, 0.5, -17, 17, false).block(plaster, -X, X, 0.5, EAVE, -Z, Z);
  gable(b, tiles, { width: 2 * X, depth: 2 * Z, eave: EAVE, rise: 8.6, over: 2, wall: plaster, thick: 1.3 });
  for (const [turn, x, z, half] of [[Math.PI, 0, -Z, X], [0, 0, Z, X], [Math.PI / 2, X, 0, Z], [-Math.PI / 2, -X, 0, Z]] as const) {
    b.facing(turn, x, 0, z);
    for (const s of [-1, 1]) b.drawn(foot(), (s * half) / 2, 0.6, 0.1, half, 9);
    // the plaster is thicker under the eaves
    b.block(plaster, -half - 0.6, half + 0.6, EAVE - 2, EAVE, 0, 0.8, false);
    if (half === Z) {
      b.block(plaster, -3.4, 3.4, 18, 24.6, 0, 1, false).rect(iron, -2.4, 2.4, 19, 23.6, 1.05).disc(plaster, 0, 31, 1.7, 0.2, 14);
      bars(b, P.steel, -2.4, 2.4, 19, 23.6, 1.15, 5, 0.2);
      b.drawn(drawing('storehouse:mark', 2.6, 2.6, (pen) => pen.ground('#ece5d3').text('水', 1.3, 1.3, 2.3, '#3d3833', { type: 'brush' })), 0, 29.7, 0.3);
    }
  }
  b.facing(Math.PI, 0, 0, -Z);
  b.block(plaster, -6.6, 6.6, 0.5, 15.4, 0, 1.2, false).rect(iron, -4.4, 4.4, 0.6, 13.8, 1.25);
  bars(b, P.steel, -4.4, 4.4, 0.6, 13.8, 1.35, 6, 0.2);
  for (const v of [4, 8, 12]) b.rect(P.steel, -4.4, 4.4, v, v + 0.2, 1.35);
  // the doors stand open, stepped at their edges like a safe
  for (const s of [-1, 1]) b.at(s * 6.6, 0.5, 1.2, () => b.block(plaster, s > 0 ? 0 : -5.4, s > 0 ? 5.4 : 0, 0, 14.2, 0, 1.6, false).block(iron, s > 0 ? 0.6 : -4.8, s > 0 ? 4.8 : -0.6, 0.8, 13.4, 1.6, 1.8, false), -s * 0.35);
  pent(b, tiles, -8, 8, 19.4, 4.4, 1.6, 0.9);
  b.block(P.concrete, -5, 5, 0.5, 1.6, 1.2, 3.6, false);
  bush(b, 17, 0.5, 2.6, 1.8);
  return b;
}

/** A barn for cows under a bent roof, a silo beside it, hay, and two of the cows. */
function barn(): Site {
  const b = new Site();
  const [red, white, roof] = [paint('#a2533f', 'ribs'), paint('#efe7d4'), paint('#6a7072', 'ribs')];
  const [X, Z, CX] = [30, 19, -14];
  const [EAVE, KNEE, TOP] = [17, 32, 40];
  b.facing(0).block(paint('#a5a066', 'lawn'), -48, 48, 0, 0.5, -27, 27, false);
  const outline: [number, number][] = [[-Z, 0.5], [Z, 0.5], [Z, EAVE], [Z * 0.62, KNEE], [0, TOP], [-Z * 0.62, KNEE], [-Z, EAVE]];
  b.facing(Math.PI / 2, CX);
  b.prism(red, outline, -X, X);
  for (const s of [-1, 1]) {
    const line: [number, number][] = [[s * (Z + 2), EAVE - 1.4], [s * (Z * 0.62 + 0.6), KNEE + 0.4], [0, TOP + 0.8]];
    for (let i = 0; i < 2; i++) {
      const [p, q] = [line[i], line[i + 1]];
      const slab: [number, number][] = [p, q, [q[0], q[1] + 1.2], [p[0], p[1] + 1.2]];
      b.prism(roof, s > 0 ? slab : slab.reverse(), -X - 1.6, X + 1.6);
    }
  }
  b.facing(0);
  for (const x of [-32, -14, 4]) b.block(white, x - 1.8, x + 1.8, TOP, TOP + 4, -1.8, 1.8).rod(roof, [x, TOP + 4, 0], [x, TOP + 7, 0], 3.2, { to: 0.2, sides: 4 });
  // the long side faces the front: doors for the cows, windows, and white boards round everything
  for (const [turn, z] of [[Math.PI, -Z], [0, Z]] as const) {
    b.facing(turn, CX, 0, z);
    for (const u of [-20, -10, 10, 20]) {
      b.rect(white, u - 3.2, u + 3.2, 6, 12.6, 0.1).rect(P.dim, u - 2.6, u + 2.6, 6.6, 12, 0.2).rect(white, u - 0.2, u + 0.2, 6.6, 12, 0.3).rect(white, u - 2.6, u + 2.6, 9.1, 9.5, 0.3);
    }
    b.rect(white, -5.4, 5.4, 0.5, 14.4, 0.1).rect(red, -4.6, 4.6, 0.5, 13.6, 0.2).rect(white, -0.3, 0.3, 0.5, 13.6, 0.3);
    for (const s of [-1, 1]) b.shape(white, s > 0 ? [[0.3, 0.6], [1.2, 0.6], [4.6, 13], [4.6, 13.6], [3.8, 13.6]] : [[-1.2, 0.6], [-0.3, 0.6], [-3.8, 13.6], [-4.6, 13.6], [-4.6, 13]], 0.3);
    b.rect(white, -X, X, EAVE - 2.4, EAVE - 1.4, 0.1);
  }
  // the ends: a door for the hay high up
  for (const s of [-1, 1]) {
    b.facing((s * Math.PI) / 2, CX + s * X);
    b.rect(white, -7, 7, 0.5, 16.4, 0.1).rect(red, -6, 6, 0.5, 15.4, 0.2).rect(white, -0.4, 0.4, 0.5, 15.4, 0.3).rect(white, -4, 4, 21, 30, 0.1).rect(paint('#4b3a30', 'bare'), -3.2, 3.2, 21.8, 29.2, 0.2).rect(STRAW, -3.2, 3.2, 21.8, 25, 0.3);
    b.rod(P.iron, [0, TOP - 3, -0.4], [0, TOP - 3, 5], 0.4, { sides: 5 });
  }
  // the silo
  b.facing(0);
  b.rod(paint('#b8a78c', 'bricks'), [34, 0.5, 8], [34, 38, 8], 8.6, { sides: 16, casts: true }).ball(paint('#8d9694'), 34, 38, 8, 8.8, 7, 8.8, { round: 16, rows: 6, casts: true });
  for (const v of [8, 16, 24, 32]) b.rod(P.steel, [34, v, 8], [34, v + 0.5, 8], 8.8, { sides: 16 });
  // bales, and the fence of the yard
  b.facing(Math.PI);
  for (const [u, v, w] of [[27, 2.9, 22.4], [32.8, 2.9, 22.2], [29.9, 7.6, 22.3]]) b.rod(STRAW, [u, v, w - 2.6], [u, v, w + 2.6], 2.8, { sides: 12, casts: true });
  for (const u of [-46, -34, -22, 22, 34, 46]) b.block(white, u - 0.5, u + 0.5, 0.5, 6.6, 25.4, 26.2, false);
  for (const v of [2.8, 5]) b.block(white, -46, -22, v, v + 0.7, 25.6, 26, false).block(white, 22, 46, v, v + 0.7, 25.6, 26, false);
  cow(b, -36, 15, 0.35);
  cow(b, -24, 6, 2.6);
  return b;
}

const hide = (): Drawing =>
  drawing('cow:hide', 13, 6, (pen) => {
    pen.ground('#f0e9d9');
    for (const [x, y, r, k] of [[2, 4.4, 1.9, 1.3], [6.4, 2.4, 1.6, 1.2], [8, 5.4, 1.5, 0.9], [11.6, 3, 1.4, 1.6], [4.2, 0.8, 1, 0.8]]) pen.disc(x, y, r, '#3b3531', r * k);
  }, 12);

/** A cow, looking to the viewer's right at turn 0. */
export function cow(b: Site, u: number, w: number, turn = 0): void {
  const [white, black, pink] = [paint('#f0e9d9'), paint('#3b3531'), paint('#d8a998')];
  b.at(u, 0.5, w, () => {
    b.block(white, -6.4, 6.4, 5, 10.6, -2.3, 2.3);
    for (const s of [0, Math.PI]) b.at(0, 0, 0, () => b.drawn(hide(), 0, 5, 2.35, 12.8, 5.6), s);
    b.at(0, 10.65, 0, () => b.drawn(hide(), 0, -2.3, 0, 12.8, 4.6), 0, Math.PI / 2);
    for (const x of [-5.6, 5.4]) for (const z of [-1.6, 1.6]) b.block(x > 0 ? white : black, x - 0.7, x + 0.7, 0, 5, z - 0.6, z + 0.6, false);
    // the head hangs down to the grass, or nearly
    b.prism(black, [[5.6, 8], [8.6, 7.4], [8.6, 10.75], [6, 10.75]], -1.2, 1.2, false).prism(white, [[8, 6.2], [11.8, 5.4], [12.2, 7.2], [9.6, 10.6], [8, 10.4]], -1.3, 1.3, false).block(pink, 11.6, 12.3, 5.3, 7, -1.1, 1.1, false);
    for (const s of [-1, 1]) b.block(black, 8.2, 8.9, 9.4, 10.2, s * 1.3 - (s > 0 ? 0 : 1.6), s * 1.3 + (s > 0 ? 1.6 : 0), false).disc(P.dark, 0, 0, 0.01, 0, 3);
    b.ball(pink, -3.6, 4.7, 0, 1.6, 1, 1.4, { round: 7, rows: 4 }).rod(white, [-6.4, 10, 0], [-7.2, 5, 0], 0.25, { sides: 4 }).ball(black, -7.2, 4.7, 0, 0.5, 0.8, 0.5, { round: 5, rows: 3 });
  }, turn);
}

/** The stream turns the wheel, and the wheel pounds the rice. */
function waterMill(): Site {
  const b = new Site();
  const [boards, wood, wet, water] = [paint('#8f7355', 'boards'), paint('#7a5d44'), paint('#6a5340'), paint('#9fb8b3', 'water')];
  b.facing(0).block(GRASS, -30, 30, 0, 0.5, -24, 24, false).block(P.concrete, -26, 7, 0.5, 2, -12, 16, false).block(boards, -25, 6, 2, 20, -11, 15);
  b.at(-9.5, 0, 2, () => {
    // straw on a frame of wood, with crossed poles on the ridge
    gable(b, THATCH, { width: 31, depth: 26, eave: 20, rise: 15, over: 3.4, thick: 3, wall: boards, verge: THATCH, ridge: paint('#6f5e44') });
    for (const x of [-14, -7, 0, 7, 14]) for (const s of [-1, 1]) b.rod(wood, [x, 34.4, s * 3.6], [x, 40.4, -s * 1.6], 0.5, { sides: 5 });
  });
  // the wheel stands over its race on the right
  const [cx, cy, cz, r] = [14, 14, 2, 13];
  b.block(paint('#a69a82', 'stones'), 8, 10, 0.5, 5, -24, 24).block(paint('#a69a82', 'stones'), 19, 21, 0.5, 5, -24, 24).block(water, 10, 19, 0.5, 2.4, -24, 24, false);
  b.facing(Math.PI / 2, cx, cy, cz);
  const spokes = 10;
  for (const w of [-2.8, 2.8]) {
    for (let i = 0; i < spokes; i++) {
      const [a, c] = [(i / spokes) * Math.PI * 2, ((i + 1) / spokes) * Math.PI * 2];
      const at = (angle: number, k: number): Spot => [Math.cos(angle) * k, Math.sin(angle) * k, w];
      b.rod(wood, at(a, 1), at(a, r), 0.45, { sides: 4, casts: true });
      for (const k of [r, r - 3]) b.rod(wood, at(a, k), at(c, k), 0.55, { sides: 4, casts: true });
    }
  }
  for (let i = 0; i < spokes * 2; i++) {
    const a = (i / (spokes * 2)) * Math.PI * 2;
    b.at(Math.cos(a) * (r - 1.4), Math.sin(a) * (r - 1.4), 0, () => b.at(0, 0, 0, () => {
      const [c, s] = [Math.cos(a), Math.sin(a)];
      b.prism(wet, [[-c * 1.7 + s * 0.2, -s * 1.7 - c * 0.2], [c * 1.7 + s * 0.2, s * 1.7 - c * 0.2], [c * 1.7 - s * 0.2, s * 1.7 + c * 0.2], [-c * 1.7 - s * 0.2, -s * 1.7 + c * 0.2]], -2.8, 2.8, false);
    }));
  }
  b.rod(wood, [0, 0, -8], [0, 0, 6.6], 1.2, { sides: 8 });
  // a trough brings the water from the back
  b.facing(0);
  b.block(wood, 10.6, 18, 27.4, 28, 1, 24, false).block(wood, 10.6, 11.2, 28, 30.4, 1, 24, false).block(wood, 17.4, 18, 28, 30.4, 1, 24, false).block(water, 11.2, 17.4, 28, 29.6, 1, 24, false);
  for (const z of [10, 22]) for (const x of [11, 17.6]) b.block(wood, x - 0.6, x + 0.6, 0.5, 27.4, z - 0.6, z + 0.6, false);
  b.block(water, 11.4, 17.2, 16, 29.4, 0.4, 1, false);
  b.facing(Math.PI, 9.5 - 19, 0, -11);
  b.rect(wood, -6, 2, 2, 15.6, 0.1).rect(paint('#5f4a3a', 'ribs'), -5.4, 1.4, 2, 15, 0.2);
  sash(b, 9, 8, 7, 5.6, { frame: wood, glass: P.curtain });
  b.block(paint('#c0ad86', 'ribs'), 5.6, 12.4, 2, 6.6, 0.4, 3, false).ball(paint('#d3bd86'), 7.4, 7.2, 1.8, 1.9, 1.2, 1.6, { round: 7, rows: 4 }).ball(paint('#d3bd86'), 10.8, 7.2, 1.8, 1.9, 1.2, 1.6, { round: 7, rows: 4 });
  b.facing(Math.PI);
  bush(b, 24, 0.5, 18, 3);
  bush(b, -26.6, 0.5, 16, 2.4);
  bush(b, 27, 0.5, -14, 2.4);
  return b;
}

export const COUNTRY: Kinds = {
  field: Object.fromEntries(CROPS.map((crop) => [crop.ground, () => rice(crop)])),
  vegetables: { '': vegetables },
  flowers: each(Object.keys(FLOWERS) as (keyof typeof FLOWERS)[], (name) => FLOWERS[name]()),
  tea: { '': tea },
  orchard: { mandarins: () => orchard('#5f7340', '#df8a2f'), apples: () => orchard('#7b8a4a', '#b93c30'), peaches: () => orchard('#84914f', '#e3a48c') },
  greenhouse: { '': greenhouse },
  'thatched-house': { '': thatchedHouse },
  storehouse: { '': storehouse },
  barn: { '': barn },
  'water-mill': { '': waterMill },
  'rice-rack': { '': riceRack },
  scarecrow: { '': scarecrow },
};
