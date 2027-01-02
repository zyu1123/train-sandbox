import * as THREE from 'three';
import { Assembly, bar, rod } from '../../drawing/build';
import { type Paint, paint } from '../../drawing/ink';
import { withStandIns } from '../../drawing/makeup';
import { P, bush, pine as trained, posy } from '../kit/parts';
import { type Kinds, Site, each, pick } from '../kit/site';

/** All that grows on the table by itself, or in a row along a street. */

// greens that lean towards olive, to keep company with kraft paper
export const LEAVES = ['#737f42', '#838b4c', '#667341', '#8d9152'];
export const NEEDLES = ['#56663f', '#606f45', '#4d5c3a'];
const BARK = '#6a4e36';

/** One ball of a crown: where its middle is, how large, and how much higher or lower than it is wide. */
type Lump = readonly [x: number, y: number, z: number, r: number, tall?: number];

/** So much of its size a lump has at least, where it is dented most. */
const SURE = 0.81;

/** Whether a point is inside a lump for certain. */
const within = ([x, y, z, r, tall = 0.92]: Lump, px: number, py: number, pz: number): boolean => Math.hypot(px - x, (py - y) / tall, pz - z) < r * SURE;

/** A ball whose points have been knocked about: a broad lean, and small tufts all over. The finer it is, the more of them there are. */
function rough(r: number, seed: number, fine: number): THREE.BufferGeometry {
  const ball = new THREE.IcosahedronGeometry(r, fine);
  const { position: p, normal } = ball.attributes;
  for (let i = 0; i < p.count; i++) {
    const [px, py, pz] = [p.getX(i), p.getY(i), p.getZ(i)];
    normal.setXYZ(i, px / r, py / r, pz / r);
    const broad = Math.sin(px * 0.45 + py * 0.3 + seed) * Math.sin(pz * 0.4 - py * 0.35 + 1);
    const tufts = Math.sin(px * 1.25 + seed) * Math.sin(py * 1.35 + 2) * Math.sin(pz * 1.3 + 4);
    const k = 1 + 0.07 * broad + 0.10 * tufts;
    p.setXYZ(i, px * k, py * k, pz * k);
  }
  return ball;
}

/** How much there is in such a ball. */
function volumeOf({ attributes: { position: p } }: THREE.BufferGeometry): number {
  const [a, b, c] = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
  let sum = 0;
  for (let i = 0; i < p.count; i += 3) sum += a.fromBufferAttribute(p, i).dot(b.fromBufferAttribute(p, i + 1).cross(c.fromBufferAttribute(p, i + 2))) / 6;
  return sum;
}

/** From further off a ball may be coarser, where a speck is such a part of its size. */
const COARSER = [
  { fine: 1, from: 0.08 },
  { fine: 0, from: 0.21 },
];

/**
 * A lumpy crown: a few rough balls run together, without what is hidden inside
 * of them. `seed` makes the tufts of one lie elsewhere than those of another.
 */
function crown(lumps: readonly Lump[], seed: number): THREE.BufferGeometry[] {
  return lumps.map((lump) => {
    const [x, y, z, r, tall = 0.92] = lump;
    const others = lumps.filter((other) => other !== lump);
    const placed = (ball: THREE.BufferGeometry, size = 1): THREE.BufferGeometry => {
      const { position: p, normal } = ball.attributes;
      const ways = normal.clone();
      ball.scale(size, size * tall, size).translate(x, y, z).setAttribute('normal', ways);
      const inside = (first: number): boolean => others.some((other) => [0, 1, 2].every((k) => within(other, p.getX(first + k), p.getY(first + k), p.getZ(first + k))));
      const order = Array.from({ length: p.count }, (_, i) => i);
      return ball.setIndex(order.filter((i) => !inside(i - (i % 3))));
    };
    const ball = rough(r, seed, 3);
    const full = volumeOf(ball);
    const coarser = COARSER.map(({ fine, from }) => {
      const other = rough(r, seed, fine);
      return { from: from * r, solid: placed(other, Math.cbrt(full / volumeOf(other))) };
    });
    return withStandIns(placed(ball), coarser);
  });
}

const BROAD: readonly (readonly Lump[])[] = [
  [[0, 27, 0, 11], [7, 22, 3, 8], [-6, 23, -4, 8.5], [1, 33, -2, 7]],
  [[0, 25, 0, 12], [-8, 23, 4, 7.5], [8, 26, -3, 8]],
  [[0, 29, 0, 9.5], [5, 21, -5, 8], [-5, 22, 5, 8], [0, 36, 1, 6]],
];

/** A trunk with a crown on it. From further off it does not get any thinner towards the top, or it would be lost between two pixels there. */
const trunk = (r: number, high: number, to: number): THREE.BufferGeometry =>
  withStandIns(rod(r, high, 'y', 0, high / 2, 0, 7, to), [{ from: 2, solid: rod(r * 1.1, high, 'y', 0, high / 2, 0, 4) }]);

export const tree = (shape: number, leaves: string): Assembly =>
  new Assembly().add(paint(BARK), trunk(1.3, 18, 0.8)).add(paint(leaves, 'leaves'), ...crown(BROAD[shape], shape));

export const conifer = (needles: string): Assembly =>
  new Assembly()
    .add(paint(BARK), trunk(1.2, 12, 0.9))
    .add(paint(needles, 'needles'), rod(10.5, 20, 'y', 0, 18, 0, 9, 0), rod(8.5, 18, 'y', 0, 30, 0, 9, 0), rod(6, 16, 'y', 0, 42, 0, 9, 0));

/** No two trees are quite the same size, or turned the same way. */
export function grown(variant: number, smallest: number, range: number): THREE.Matrix4 {
  const size = smallest + range * pick(variant, 3);
  const girth = size * (0.9 + 0.2 * pick(variant, 4));
  return new THREE.Matrix4().makeRotationY(pick(variant, 5) * Math.PI * 2).scale(new THREE.Vector3(girth, size, girth));
}

/** A trunk that parts into boughs, which run up into the crown. */
function boughs(coat: Paint, fork: number, to: readonly (readonly [x: number, y: number, z: number])[], thick: number): Assembly {
  const kit = new Assembly().add(coat, rod(thick, fork + 1, 'y', 0, (fork + 1) / 2, 0, 8, thick * 0.75));
  for (const [x, y, z] of to) kit.add(coat, bar([0, fork - 0.4, 0], [x, y, z], thick * 0.85));
  return kit;
}

/** In blossom: a wide crown of pale pink, with the dark boughs showing under it, and petals on the ground. */
function cherry(pink: string): Assembly {
  const kit = boughs(paint('#5c463c'), 9, [[-7, 17, 2], [7, 18, -2], [1, 19, 6], [-1, 20, -6]], 1.5);
  const lumps: Lump[] = [[0, 26, 0, 10.5, 0.8], [-9, 21, 3, 7.6, 0.8], [9, 22, -2, 8, 0.8], [2, 20.5, 8, 7, 0.8], [-2, 21.5, -8.4, 7.4, 0.8], [-4, 30, -2, 6.4, 0.85]];
  kit.add(paint(pink, 'leaves', 0.7), ...crown(lumps, 2));
  const petal = paint('#ecd3cb', 'bare', 0.35);
  for (let i = 0; i < 22; i++) {
    const [a, r] = [i * 2.4, 3 + ((i * 5.3) % 9)];
    kit.add(petal, new THREE.CircleGeometry(0.5 + (i % 3) * 0.16, 5).rotateX(-Math.PI / 2).translate(r * Math.cos(a), 0.12, r * Math.sin(a)));
  }
  return kit;
}

/** Tall, narrow at the top, and as yellow in November as nothing else. */
const ginkgo = (leaves: string): Assembly =>
  boughs(paint('#7d6a55'), 14, [[2, 40, 1]], 1.5).add(paint(leaves, 'leaves'), ...crown([[0, 22, 0, 9.6, 1.1], [-3.4, 28, 2.6, 7.4, 1.15], [3.6, 30, -2, 7.4, 1.15], [0, 39, 0, 6.6, 1.35], [0.6, 47, 0.4, 3.6, 1.7]], 5));

/** Low and spreading, in flat layers. */
const maple = (leaves: string): Assembly =>
  boughs(paint('#6b5444'), 7, [[-8, 16, 3], [8, 18, -1], [0, 21, -6], [2, 17, 7]], 1.2).add(
    paint(leaves, 'leaves'),
    ...crown([[-8, 17, 3, 7.4, 0.56], [8.4, 19.6, -1, 7.8, 0.56], [0, 23.4, -5.6, 8, 0.56], [2, 18.4, 8, 7, 0.56], [-1.4, 28, 0, 7, 0.62]], 3),
  );

/** A pine by the sea, or in an old garden. */
function pine(lean: number): Site {
  const b = new Site();
  b.facing(Math.PI);
  trained(b, 0, 0, 0, 38, lean);
  b.rod(P.brown, [lean * 4, 16.4, 0], [lean * -2, 18.4, 7], 0.75, { sides: 4, open: true }).rod(P.brown, [lean * 0.2, 23, 0], [lean * 3, 25.4, -7], 0.75, { sides: 4, open: true });
  b.ball(P.pine, lean * -2, 19, 7, 7, 2.8, 5.6, { round: 9, rows: 4, casts: true, rough: 0.1 }).ball(P.pine, lean * 3, 26, -7, 7.4, 3, 6, { round: 9, rows: 4, casts: true, rough: 0.1 });
  return b;
}

/** Straight up, like a brush. Rows of them stand along roads. */
const poplar = (leaves: string): Assembly =>
  new Assembly().add(paint('#8a7a66'), trunk(1.2, 16, 0.9)).add(paint(leaves, 'leaves'), ...crown([[0.2, 38, 0, 5.4, 4.7], [-2.2, 24, 1.4, 3.8, 3], [2, 27, -1.6, 3.8, 3.2], [1, 21, 2.4, 3.4, 2.6]], 1));

/** What hangs from one bough of a willow: where its top is, how far it reaches to all sides, and how low it hangs. */
type Shower = readonly [x: number, top: number, z: number, r: number, foot: number];

/**
 * One surface from the top over the shoulder and straight down. Below the
 * shoulder it falls into locks, each of which ends in a point of its own. The
 * inside is seen from below, and is made with fewer corners.
 */
function shower([x, top, z, r, foot]: Shower, locks: number, seed: number, inside = false): THREE.BufferGeometry {
  const [around, down] = inside ? [2, 3] : [4, 7];
  const g = new THREE.CylinderGeometry(1, 1, 1, locks * around, down, true);
  const { position: p, uv } = g.attributes;
  const shoulder = 0.42;
  for (let k = 0; k < p.count; k++) {
    const [turn, t] = [uv.getX(k) * locks, 1 - uv.getY(k)];
    const a = (turn / locks) * 2 * Math.PI + seed * 1.7;
    // 1 in the middle of a lock and 0 between two of them
    const full = 0.5 - 0.5 * Math.cos(turn * 2 * Math.PI);
    const lock = Math.floor(turn) % locks;
    const over = Math.min(t / shoulder, 1) * (Math.PI / 2);
    const fall = Math.max((t - shoulder) / (1 - shoulder), 0);
    const bend = top - 0.72 * r;
    const long = (bend - foot) * (0.72 + 0.28 * (((lock * 5 + seed * 3) % 7) / 6));
    const out = r * Math.sin(over) * (1 + 0.1 * Math.sin(2 * a + seed)) * (1 + (0.03 + 0.15 * t) * (full - 0.5)) * (1 + 0.1 * fall - 0.16 * fall ** 2) - (inside ? 0.35 : 0);
    const y = fall ? bend - long * fall * (0.7 + 0.3 * Math.sqrt(full)) : bend + 0.72 * r * Math.cos(over);
    p.setXYZ(k, x + out * Math.sin(a), y - (inside ? 0.3 * (1 - fall) : 0), z + out * Math.cos(a));
  }
  if (inside) g.index!.array.reverse();
  g.computeVertexNormals();
  return g;
}

/**
 * A crooked trunk that forks, and from every bough a shower of its own, at
 * several heights, so that the sky and the wood are seen between them. Each is
 * of two layers, a light one over a longer one in the shade.
 */
function willow(leaves: string): Assembly {
  const kit = new Assembly();
  const bark = paint('#6f5a45');
  const way = new THREE.CatmullRomCurve3([[0, -0.5, 0], [1.3, 5, 0.3], [-1.5, 11.5, 0.5], [-0.3, 17.5, 0], [0.9, 26, -0.4], [0.6, 36, 0]].map(([x, y, z]) => new THREE.Vector3(x, y, z)));
  const wood = new THREE.TubeGeometry(way, 10, 1, 8);
  const p = wood.attributes.position;
  for (let k = 0; k < p.count; k++) {
    const ring = Math.floor(k / 9);
    const middle = way.getPointAt(ring / 10);
    const thick = [3.5, 2.2, 1.9, 1.8, 1.8, 1.5, 1.4, 1.2, 1, 0.8, 0.5][ring];
    p.setXYZ(k, middle.x + (p.getX(k) - middle.x) * thick, middle.y + (p.getY(k) - middle.y) * thick, middle.z + (p.getZ(k) - middle.z) * thick);
  }
  wood.computeVertexNormals();
  kit.add(bark, wood);
  const showers: Shower[] = [[0.6, 42.6, 0, 8.4, 22], [-9, 37.8, 2, 7, 12], [9.4, 39, -1.6, 6.8, 14.5], [3, 34.8, 8.6, 6.4, 14], [-2.4, 36, -8.8, 6.6, 11.5]];
  const [light, shade, dark] = [1.14, 0.84, 0.6].map((k) => paint(`#${new THREE.Color(leaves).multiplyScalar(k).getHexString()}`, 'leaves'));
  showers.forEach((one, i) => {
    const [x, top, z, r, foot] = one;
    if (i) kit.add(bark, bar([-1, 14, 0.3], [x * 0.55, 23 + i, z * 0.55], 1.9), bar([x * 0.53, 22.6 + i, z * 0.53], [x * 0.95, top - 4, z * 0.95], 1.3));
    const over: Shower = [x, top + 0.5, z, r + 0.7, foot + (top - foot) * 0.48];
    kit.add(light, shower(over, 11, i + 1)).add(shade, shower(one, 13, i + 4)).add(dark, shower(one, 13, i + 4, true));
  });
  return kit;
}

/** A grove of bamboo: straight canes with rings, bowed over at the top, and leaves like the blades of knives. */
function bamboo(): Assembly {
  const kit = new Assembly();
  const [cane, ring] = [[paint('#9aa562', 'bare'), paint('#a9a968', 'bare'), paint('#8c9856', 'bare')], paint('#c9c692', 'bare')];
  const leaves = [paint('#7f8b48', 'bare', 0.8), paint('#949d55', 'bare', 0.8), paint('#6f7d42', 'bare', 0.8)];
  for (let i = 0; i < 10; i++) {
    const [a, r] = [i * 2.4, 1.4 + 8.4 * Math.sqrt(i / 10)];
    const [x, z] = [r * Math.cos(a), r * Math.sin(a)];
    const high = 38 + ((i * 5) % 7) * 2.4;
    const [ax, az] = [Math.cos(a) * 3.6, Math.sin(a) * 3.6];
    kit.add(cane[i % 3], rod(0.85, high, 'y', x, high / 2, z, 7, 0.6), bar([x, high - 0.4, z], [x + ax, high + 5, z + az], 0.6));
    for (let v = 5.4; v < high - 10; v += 7.6) kit.add(ring, rod(0.98, 0.45, 'y', x, v, z, 7));
    // sprays all the way up from the middle, each a fan of leaves that hang a little
    for (let k = 0; k < 7; k++) {
      const [up, round] = [high + 4 - k * 3.7, a + k * 2.1 + i];
      const lean = k === 0 ? 1 : 0.1;
      const blade = (n: number, wide: number, thick: number): void => {
        const leaf = new THREE.ConeGeometry(wide, 7.4 - Math.abs(n - 2) * 0.7, 4).scale(1, 1, thick).translate(0, 3.9, 0);
        leaf.rotateX(1.7 + (n % 2) * 0.25).rotateY(round + (n - 2) * 0.5).translate(x + ax * lean, up, z + az * lean);
        kit.add(leaves[(i + k + n) % 3], leaf);
      };
      // from further off a spray looks like one broad leaf
      kit.afar(2, () => [0, 1, 2, 3, 4].forEach((n) => blade(n, 1.25, 0.3)), () => blade(2, 4.4, 0.12));
    }
  }
  return kit;
}

const AZALEAS = ['#c9617a', '#e8dccb', '#b84a63'];
/** A bush, with blossoms on it if they are given. */
function shrub(leaves: string, blossoms?: readonly string[]): Site {
  const b = new Site();
  const coat = paint(leaves, 'leaves');
  const before = b.built;
  b.facing(Math.PI);
  bush(b, 0, 0, 0, 3.6, 0.95, coat);
  bush(b, 2.6, 0, 1.4, 2.5, 0.95, coat);
  bush(b, -2.4, 0, -1.2, 2.7, 1, coat);
  if (!blossoms) return b;
  const open = (size: number, ...counts: readonly number[]): void => {
    let i = 0;
    [[0, 0, 3.6, 0.95], [2.6, 1.4, 2.5, 0.95], [-2.4, -1.2, 2.7, 1]].forEach(([u, w, r, high], ball) => {
      for (let k = 0; k < counts[ball]; k++, i++) {
        const [a, up] = [i * 2.4, Math.asin(0.05 + ((i * 0.618) % 1) * 0.9)];
        b.onto(before, u, r * high * 0.75, w, a, up, () => b.disc(paint(blossoms[i % blossoms.length], 'bare'), 0, 0, size, 0.08 + (i % 7) * 0.03, 6));
      }
    });
  };
  // from further off a few large ones look like many small ones
  return b.afar(1.4, () => b.dear(1.3, () => open(0.72, 16, 10, 10)), () => b.dear(2, () => open(1.2, 6, 4, 4)));
}

/** A length of clipped hedge. */
function hedge(): Site {
  const b = new Site();
  b.facing(Math.PI).block(paint('#8f8264', 'ground'), -25, 25, 0, 0.4, -3, 3, false).block(P.hedge, -25, 25, 0.4, 8.6, -2.4, 2.4);
  return b;
}

/** A bed of flowers in a border of stones, or in one of brick. */
function flowerBed(colours: readonly string[]): Site {
  const b = new Site();
  b.facing(Math.PI).block(paint('#b5714f', 'bricks'), -22, 22, 0, 2.4, -6, 6).block(paint('#7a5f45', 'ground'), -21.2, 21.2, 2.4, 2.6, -5.2, 5.2, false);
  for (let row = 0; row < 3; row++) {
    for (let i = 0; i < 9; i++) {
      const colour = colours[(row + Math.floor(i / 3)) % colours.length];
      posy(b, -18.6 + i * 4.65, 2.2, -3.6 + row * 3.4, 1.9, [colour, colour, '#f1e8d3'], 2.2);
    }
  }
  return b;
}

/** Reeds at the edge of the water, with their plumes. */
function reeds(): Assembly {
  const kit = new Assembly();
  kit.dear(2.2, () => blow(kit));
  return kit;
}

/** They stand about, and all of them lean a little. */
function blow(kit: Assembly): void {
  const [blades, plume, stem] = [[paint('#8f9552', 'bare', 0.8), paint('#a39a5c', 'bare', 0.8), paint('#7f8a4a', 'bare', 0.8)], paint('#dccda6', 'needles'), paint('#a89a62', 'bare')];
  for (let i = 0; i < 20; i++) {
    const [a, r] = [i * 2.4, 6 * Math.sqrt((i + 0.5) / 20)];
    const [x, z] = [r * Math.cos(a), r * Math.sin(a)];
    const [high, lean] = [8.4 + ((i * 7) % 5) * 1.1, 0.14 + ((i * 3) % 4) * 0.09];
    const placed = (g: THREE.BufferGeometry): THREE.BufferGeometry => g.rotateZ(-lean).rotateY(-a * 1.7).translate(x, 0, z);
    // each blade is a narrow leaf, flat and pointed
    kit.add(blades[i % 3], placed(new THREE.ConeGeometry(1.15, high, 4).scale(1, 1, 0.35).translate(0, high / 2, 0)));
    if (i % 4 === 0) kit.add(stem, placed(rod(0.3, high + 1.4, 'y', 0, (high + 1.4) / 2, 0, 4))).add(plume, placed(new THREE.SphereGeometry(1, 7, 5).scale(0.95, 2.7, 0.95).rotateZ(-0.35).translate(0.8, high + 3, 0)));
  }
}

const TULIPS = ['#c5433a', '#e5b53e', '#d98aa0'];
const PANSIES = ['#6d5a94', '#e3b83f', '#efe6d2'];
const SALVIAS = ['#b8392f', '#d9843a', '#c5433a'];

export const PLANTS: Kinds = {
  cherry: each(['#dfb0ac', '#e6c0ba', '#d9a3a5'], cherry),
  ginkgo: each(['#cfa33a', '#c29a35', '#8c9048'], ginkgo),
  maple: each(['#b3502f', '#c06a34', '#a03f31', '#7f8545'], maple),
  pine: { left: () => pine(-1), right: () => pine(1) },
  poplar: each(['#7f8b45', '#8d934e', '#c3a03f'], poplar),
  willow: each(['#9aa852', '#8a9c4c'], willow),
  bamboo: { '': bamboo },
  bush: { round: () => shrub('#66763f'), olive: () => shrub('#7c8548'), pink: () => shrub('#66763f', AZALEAS), blue: () => shrub('#66763f', ['#7f8fbf', '#9a94c4', '#b9c0dc']) },
  hedge: { '': hedge },
  'flower-bed': { tulips: () => flowerBed(TULIPS), pansies: () => flowerBed(PANSIES), salvias: () => flowerBed(SALVIAS) },
  reeds: { '': reeds },
};

/** The smallest that a plant is of its kind, and how much larger others are. */
export const GROWTH: Readonly<Record<string, readonly [smallest: number, range: number]>> = {
  tree: [0.85, 0.55],
  conifer: [0.8, 0.5],
  cherry: [0.85, 0.35],
  ginkgo: [0.8, 0.4],
  maple: [0.85, 0.35],
  pine: [0.8, 0.4],
  poplar: [0.8, 0.35],
  willow: [0.9, 0.25],
  bamboo: [0.9, 0.2],
  bush: [0.75, 0.5],
  reeds: [0.85, 0.35],
  rocks: [0.8, 0.45],
  'cactus-west': [0.8, 0.4],
};
