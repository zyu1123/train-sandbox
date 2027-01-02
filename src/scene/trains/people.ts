import * as THREE from 'three';
import { Assembly, box, rod } from '../drawing/build';
import { paint } from '../drawing/ink';
import { type Spot, lathed, stick as smoothStick } from './china/engines';

/**
 * People of the twenties and thirties, for the seats of a coach and for the
 * cab of an engine. One may sit right across the table from them, so they have
 * faces, hats and something to do. They look along x, and whoever sits has the
 * seat at a height of 0.
 */

export interface Person {
  /** The jacket or the dress, and what is under it: trousers, or stockings. */
  coat: string;
  below: string;
  skin?: string;
  hair?: string;
  /** Cut to the height of the chin, as it was in fashion. */
  bob?: boolean;
  /** A dress, whose skirt reaches down to the calves. */
  dress?: boolean;
  /** A white shirt with a tie of this colour, or a string of pearls without one. */
  tie?: string;
  pearls?: boolean;
  moustache?: boolean;
  apron?: string;
  hat?: { kind: 'bowler' | 'felt' | 'flat' | 'peaked' | 'cloche' | 'cook'; colour: string; band?: string };
  /** What the hands do. */
  does?: 'rests' | 'reads' | 'drinks' | 'steers' | 'shovels' | 'serves';
  /** A part of the height of a grown-up. */
  tall?: number;
}

const WHITE = paint('#f2ede0', 'bare');
const DARK = paint('#2b2726', 'bare');
const SHOES = paint('#33261f', 'bare');

/** One of a whole coach full, who is made of fewer faces. */
let isOneOfMany = false;
const few = (wanted: number, enough: number): number => (isOneOfMany ? Math.min(wanted, enough) : wanted);
const stick = (from: Spot, to: Spot, r: number, sides = 12, rTo = r): THREE.BufferGeometry => smoothStick(from, to, r, few(sides, 6), rTo);

const ball = (x: number, y: number, z: number, rx: number, ry: number, rz: number, round = 14, rows = 9): THREE.BufferGeometry =>
  new THREE.SphereGeometry(1, round > 10 ? few(round, 11) : few(round, 6), rows > 7 ? few(rows, 7) : few(rows, 4)).scale(rx, ry, rz).translate(x, y, z);

/** A solid through ovals that lie over one another, each with its middle, and how deep and how wide it is. It is closed at both ends. */
function body(rings: [y: number, deep: number, wide: number, x?: number][], most = 16): THREE.BufferGeometry {
  const sides = few(most, 9);
  const all = [[rings[0][0], 0, 0, rings[0][3] ?? 0], ...rings, [rings[rings.length - 1][0], 0, 0, rings[rings.length - 1][3] ?? 0]];
  const position = all.flatMap(([y, deep, wide, x = 0]) => Array.from({ length: sides }, (_, i) => {
    const a = (i * 2 * Math.PI) / sides;
    return [x + deep * Math.cos(a), y, -wide * Math.sin(a)];
  })).flat();
  const index: number[] = [];
  for (let r = 1; r < all.length; r++) for (let i = 0; i < sides; i++) {
    const [a, b] = [(r - 1) * sides + i, (r - 1) * sides + ((i + 1) % sides)];
    index.push(a, b, b + sides, a, b + sides, a + sides);
  }
  const g = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
  g.setIndex(index);
  g.computeVertexNormals();
  return g;
}

/** How high the hips of somebody are who stands. */
const HIPS = 5;

function dressed(kit: Assembly, who: Person, sits: number | null): void {
  const { coat, below, skin = '#e0b594', hair = '#4a3526', bob, dress, tie, pearls, moustache, apron, hat, does = 'rests' } = who;
  const [cloth, legs, flesh, locks] = [paint(coat, 'bare'), paint(dress ? '#cfa98a' : below, 'bare'), paint(skin, 'bare'), paint(hair, 'bare')];
  // from the hips up it is the same, whether somebody sits or stands
  kit.add(cloth, body([[-0.05, 0.75, 1], [0.5, 0.82, 1.08], [1.5, dress ? 0.62 : 0.74, dress ? 0.82 : 0.95, -0.1], [2.5, 0.8, 1.14, -0.15], [3.05, 0.68, 1.24, -0.2], [3.4, 0.44, 0.95, -0.2], [3.6, 0.3, 0.42, -0.18]]));
  kit.add(flesh, rod(0.28, 0.8, 'y', -0.1, 3.8, 0, 10));
  const top = 4.72;
  kit.add(flesh, ball(0, top, 0, 0.58, 0.74, 0.5), ball(0.58, top - 0.05, 0, 0.13, 0.17, 0.09, 8, 6), ball(0.04, top - 0.02, 0.5, 0.11, 0.17, 0.07, 8, 6), ball(0.04, top - 0.02, -0.5, 0.11, 0.17, 0.07, 8, 6));
  for (const s of [-1, 1]) kit.add(DARK, ball(0.5, top + 0.1, s * 0.2, 0.05, 0.055, 0.06, 6, 5)).add(locks, box(0.07, 0.05, 0.2, 0.515, top + 0.25, s * 0.2));
  kit.add(paint('#a8524a', 'bare'), box(0.05, 0.05, 0.22, 0.49, top - 0.33, 0));
  if (moustache) kit.add(locks, box(0.12, 0.08, 0.34, 0.53, top - 0.22, 0));
  kit.add(locks, ball(-0.12, top + 0.16, 0, 0.58, 0.68, 0.56));
  if (bob) kit.add(locks, ball(-0.2, top - 0.2, 0, 0.48, 0.62, 0.64));
  if (tie) kit.add(WHITE, stick([0.48, 2.35, 0], [0.12, 3.55, 0], 0.16, 8, 0.34)).add(paint(tie, 'bare'), stick([0.66, 2.2, 0], [0.34, 3.45, 0], 0.07, 6, 0.1));
  if (pearls) kit.add(WHITE, ...Array.from({ length: 9 }, (_, i) => {
    const a = ((i - 4) / 4) * 1.2;
    return ball(0.28 + 0.24 * Math.cos(a), 3.05 + 0.3 * (1 - Math.cos(a)) * 1.6, 0.42 * Math.sin(a), 0.07, 0.07, 0.07, 6, 5);
  }));
  if (hat) {
    const felt = paint(hat.colour, 'bare');
    const on = (points: [number, number][], sides = 20): THREE.BufferGeometry => lathed(points.map(([r, y]) => [r, top + y]), -0.05, 0, few(sides, 10));
    if (hat.kind === 'bowler') kit.add(felt, on([[0, 0.34], [0.98, 0.34], [1.02, 0.42], [0.66, 0.42], [0.66, 0.75], [0.5, 1.05], [0, 1.15]]));
    if (hat.kind === 'felt') kit.add(felt, on([[0, 0.3], [1.12, 0.36], [1.12, 0.42], [0.67, 0.4], [0.62, 1], [0.45, 1.12], [0, 1.02]]));
    if (hat.kind === 'cloche') kit.add(felt, on([[0, -0.1], [0.86, -0.12], [0.84, -0.02], [0.7, 0.1], [0.68, 0.5], [0.5, 0.88], [0, 0.98]]));
    if (hat.kind === 'cook') kit.add(felt, on([[0, 0.3], [0.62, 0.3], [0.62, 0.85], [0.84, 1.15], [0.8, 1.45], [0.5, 1.62], [0, 1.66]]));
    if (hat.kind === 'flat') kit.add(felt, ball(0, top + 0.48, 0, 0.78, 0.3, 0.72), ball(0.6, top + 0.38, 0, 0.36, 0.06, 0.4, 10, 5));
    if (hat.kind === 'peaked') kit.add(felt, on([[0, 0.3], [0.62, 0.3], [0.64, 0.56], [0.84, 0.78], [0.8, 0.88], [0, 0.94]])).add(DARK, ball(0.62, top + 0.34, 0, 0.36, 0.05, 0.42, 10, 5));
    if (hat.band) kit.add(paint(hat.band, 'bare'), on([[0.6, hat.kind === 'cloche' ? 0.12 : 0.44], [0.71, hat.kind === 'cloche' ? 0.12 : 0.44], [0.69, hat.kind === 'cloche' ? 0.3 : 0.6], [0.6, hat.kind === 'cloche' ? 0.3 : 0.6]]));
  }
  // the legs, and a skirt over them
  for (const s of [-1, 1]) {
    const shoe = (x: number, y: number): void => void kit.add(SHOES, ball(x + 0.3, y + 0.2, s * 0.5, 0.75, 0.24, 0.3, 10, 6));
    if (sits !== null) {
      const ground = -sits;
      kit.add(dress ? cloth : legs, stick([0, 0.5, s * 0.48], [2.55, 0.55, s * 0.52], 0.52, 10, 0.44));
      kit.add(legs, stick([2.5, 0.6, s * 0.52], [2.45, ground + 0.3, s * 0.5], dress ? 0.3 : 0.44, 10, dress ? 0.2 : 0.34));
      if (!dress) kit.add(legs, ball(2.55, 0.58, s * 0.52, 0.45, 0.45, 0.45, 10, 7));
      shoe(2.45, ground);
    } else {
      kit.add(legs, stick([0, 0.2, s * 0.48], [0, 0.25 - HIPS, s * 0.5], dress ? 0.3 : 0.5, 10, dress ? 0.2 : 0.34));
      shoe(0, -HIPS);
    }
  }
  if (dress) {
    if (sits !== null) kit.add(cloth, body([[-1.5, 0.62, 1.1, 2.35], [0.2, 0.66, 1.06, 2.4], [0.95, 0.5, 1, 2.3], [1.08, 0.2, 0.7, 2.1]]), stick([0.2, 0.5, 0], [2.4, 0.5, 0], 0.56, 10));
    else kit.add(cloth, body([[-2.9, 0.95, 1.2], [-1, 0.85, 1.12], [0.3, 0.78, 1.02]]));
  }
  if (apron) kit.add(paint(apron, 'bare'), body(sits === null ? [[-2.6, 0.7, 1, 0.2], [0.2, 0.74, 0.98, 0.16], [2.4, 0.7, 0.62, 0.08]] : [[0, 0.8, 0.9, 0.12], [2.4, 0.7, 0.62, 0.08]]));
  const arm = (s: number, elbow: Spot, hand: Spot): void => {
    const shoulder: Spot = [-0.2, 3, s * 1.1];
    kit.add(cloth, ball(...shoulder, 0.4, 0.4, 0.38, 10, 7), stick(shoulder, elbow, 0.38, 10, 0.31), ball(...elbow, 0.32, 0.32, 0.32, 10, 7), stick(elbow, hand, 0.31, 10, 0.23));
    kit.add(flesh, ball(hand[0] + 0.12, hand[1], hand[2], 0.27, 0.2, 0.22, 9, 7));
  };
  const rest = (s: number): void => (sits === null ? arm(s, [-0.15, 1.6, s * 1.45], [0.25, 0.1, s * 1.35]) : arm(s, [0.35, 1.5, s * 1.4], [1.7, 1.25, s * 0.8]));
  if (does === 'reads') {
    for (const s of [-1, 1]) {
      arm(s, [0.45, 1.5, s * 1.45], [1.75, 2.35, s * 1.15]);
      // a newspaper, each half of it turned a little towards the reader
      kit.add(paint('#e9e3d0', 'bare'), box(0.05, 2.5, 1.85).rotateY(s * 0.28).rotateZ(-0.16).translate(2.05, 2.9, s * 0.86));
      for (let i = 0; i < 5; i++) kit.add(paint('#8f8a7c', 'bare'), box(0.07, i ? 0.06 : 0.2, 1.3).rotateY(s * 0.28).rotateZ(-0.16).translate(2.05 + (0.85 - i * 0.42) * 0.16, 2.9 + 0.85 - i * 0.42, s * 0.86));
    }
  } else if (does === 'drinks') {
    rest(-1);
    arm(1, [0.5, 1.5, 1.45], [1.15, 3.25, 0.55]);
    kit.add(WHITE, lathed([[0, 3.3], [0.14, 3.32], [0.24, 3.7], [0.2, 3.7], [0.1, 3.4]], 1.25, 0.4, 12));
  } else if (does === 'steers') {
    arm(1, [0.7, 1.7, 1.4], [2.3, 2.2, 0.7]);
    arm(-1, [0.5, 1.5, -1.4], [1.9, 1.5, -0.7]);
  } else if (does === 'shovels') {
    arm(1, [0.5, 1.6, 1.4], [1.6, 0.9, 0.5]);
    arm(-1, [0.3, 1.5, -1.4], [0.9, 1.7, -0.3]);
    kit.add(paint('#8a6a44', 'bare'), stick([0.2, 2.5, -0.7], [3.6, -1.3, 1.5], 0.12, 8)).add(paint('#55565a', 'bare'), box(2, 0.12, 1.5).rotateZ(-0.35).rotateY(-0.55).translate(4.3, -1.75, 1.9));
  } else if (does === 'serves') {
    rest(-1);
    arm(1, [0.3, 1.7, 1.5], [1.3, 2.6, 1.4]);
    kit.add(paint('#c8cac6', 'bare'), rod(1.15, 0.08, 'y', 1.5, 2.84, 1.4, 20)).add(WHITE, lathed([[0, 2.88], [0.24, 2.88], [0.3, 3.35], [0, 3.35]], 1.2, 1.1, 12), lathed([[0, 2.88], [0.2, 2.88], [0.34, 3.1], [0, 3.1]], 1.9, 1.7, 12));
  } else for (const s of [-1, 1]) rest(s);
}

/** Somebody at (x, y, z), turned to the left by `turn` from looking forwards. The y is that of the seat, `sits` above the floor, or that of the floor for whoever stands. In a coach with many like that it is enough to be `oneOfMany`. */
export function person(kit: Assembly, who: Person, [x, y, z]: Spot, turn: number, sits: number | null, oneOfMany = false): void {
  const made = new Assembly();
  isOneOfMany = oneOfMany;
  dressed(made, who, sits);
  isOneOfMany = false;
  const { tall: k = 1 } = who;
  kit.include(made, new THREE.Matrix4().makeRotationY(turn).scale(new THREE.Vector3(k, k, k)).setPosition(x, y + (sits === null ? HIPS * k : 0), z));
}

/** Who travels on an expensive train, in no particular order. */
export const TRAVELLERS: readonly Person[] = [
  { coat: '#3d4350', below: '#3d4350', tie: '#7d2f36', moustache: true, hair: '#3a2c22', does: 'reads' },
  { coat: '#9a5160', below: '#9a5160', dress: true, bob: true, pearls: true, hair: '#2f2420', hat: { kind: 'cloche', colour: '#7c3c4b', band: '#e2c9a4' } },
  { coat: '#6a5a45', below: '#5d4f3d', tie: '#39506b', hair: '#7a5a36', does: 'drinks' },
  { coat: '#54796f', below: '#54796f', dress: true, bob: true, hair: '#a8763c', pearls: true, does: 'drinks' },
  { coat: '#2f3034', below: '#4a4b50', tie: '#2f3034', moustache: true, hair: '#b9b2a6', hat: { kind: 'bowler', colour: '#26272a' } },
  { coat: '#b59a6e', below: '#b59a6e', dress: true, hair: '#8b8278', hat: { kind: 'cloche', colour: '#5f4b3a', band: '#b59a6e' }, does: 'reads' },
  { coat: '#56606b', below: '#56606b', tie: '#a9863c', hair: '#251d1a', hat: { kind: 'felt', colour: '#5b5f60', band: '#2c2d30' } },
  { coat: '#49537a', below: '#49537a', dress: true, bob: true, hair: '#5a2f1f' },
  { coat: '#7a6b58', below: '#4b4740', tie: '#4d6b4a', hair: '#8f8a80', does: 'reads' },
  { coat: '#c6b9cf', below: '#c6b9cf', dress: true, bob: true, hair: '#c49a55', hat: { kind: 'cloche', colour: '#9a86ab', band: '#f0e8da' } },
];
/** Those who work on it. */
export const CREW = {
  waiter: { coat: '#f0ece0', below: '#26272b', tie: '#26272b', hair: '#2c211b', does: 'serves' },
  cook: { coat: '#f2eee4', below: '#6a6f78', apron: '#fbf8f0', hair: '#4a3526', hat: { kind: 'cook', colour: '#fbf8f0' } },
  guard: { coat: '#2b3350', below: '#2b3350', moustache: true, hair: '#4f463c', hat: { kind: 'peaked', colour: '#2b3350', band: '#b0382a' } },
  driver: { coat: '#3a3f4c', below: '#33363f', moustache: true, hair: '#4f463c', hat: { kind: 'peaked', colour: '#25272e' }, does: 'steers', tie: '#8c3a34' },
  fireman: { coat: '#4b5a74', below: '#3c4659', hair: '#3a2c22', hat: { kind: 'flat', colour: '#3a3b3e' }, does: 'shovels' },
} satisfies Record<string, Person>;

