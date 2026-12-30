import * as THREE from 'three';
import type { Aspect } from '../../core/interlocking';
import { Assembly, type Model, bar, box, once, rod } from '../drawing/build';
import { paint, wash } from '../drawing/ink';

/**
 * What a signal looks like, in model millimetres (1:150). Its rails are on the
 * side of -z, and its lamps look along +x, towards the trains that come to it.
 */

type Lamp = 'green' | 'yellow' | 'red';

/** From the top down, as TOMIX makes them: 5564 has three lamps, and 5562 is the one of four that shows two yellows for the least speed. */
const LAMPS: Record<string, readonly Lamp[]> = {
  signal: ['green', 'yellow', 'red'],
  'signal-home': ['yellow', 'red', 'green', 'yellow'],
};

/** Which lamps are lit for each of the aspects, counted from the top. */
const LIT: Record<string, Record<Aspect, readonly number[]>> = {
  signal: { stop: [2], slow: [1], caution: [1], clear: [0] },
  'signal-home': { stop: [1], slow: [0, 3], caution: [3], clear: [2] },
};

/** From one lamp to the next, how large each is, and how high up the lowest. */
const PITCH = 3.2;
const LENS = 1.25;
const LOWEST = 31;
/** The plate behind the lamps, which is round at both ends, and how thick it is. */
const PLATE = 2.7;
const THICK = 0.5;
/** How far in front of the middle of the post the plate has its face. */
const FACE = 1.6;

const POST = paint('#a9a598');
const IRON = paint('#7d7a72');
const BLACK = paint('#38332d', 'bare');
const HOOD = paint('#4a443c', 'bare');
const COLOURS: Record<Lamp, { dark: string; lit: string }> = {
  green: { dark: '#33473e', lit: '#1fe39a' },
  yellow: { dark: '#5a4a26', lit: '#ffc414' },
  red: { dark: '#5b2f27', lit: '#ff2f12' },
};

/** How high above its foot the middle of the head of a signal is. */
export const headOf = (kind: string): number => LOWEST + ((LAMPS[kind].length - 1) * PITCH) / 2;

/** A flat disc that looks along +x. */
function disc(r: number, x: number, y: number): THREE.BufferGeometry {
  const g = new THREE.CircleGeometry(r, 18);
  g.rotateY(Math.PI / 2);
  g.translate(x, y, 0);
  return g;
}

/** The plate: a strip with half a circle at either end. */
function plate(height: number, middle: number): THREE.BufferGeometry {
  const straight = height / 2 - PLATE;
  const outline = new THREE.Shape();
  outline.absarc(0, straight, PLATE, 0, Math.PI);
  outline.absarc(0, -straight, PLATE, Math.PI, 2 * Math.PI);
  const g = new THREE.ExtrudeGeometry(outline, { depth: THICK, bevelEnabled: false, curveSegments: 10 });
  g.rotateY(Math.PI / 2);
  g.translate(FACE - THICK, middle, 0);
  return g;
}

/** The hood over a lamp, which keeps the sun off it: a gutter, upside down. */
function hood(y: number): THREE.BufferGeometry[] {
  const [deep, count] = [1.3, 7];
  return Array.from({ length: count }, (_, i) => {
    const turn = ((i / (count - 1)) * 2 - 1) * 1.35;
    const slat = box(deep, 0.2, 0.68, 0, LENS + 0.16, 0);
    slat.applyMatrix4(new THREE.Matrix4().makeRotationX(turn));
    slat.translate(FACE + deep / 2, y, 0);
    return slat;
  });
}

/** How far below the foot of the post its stand reaches, where it is not on the ground. */
const BELOW = 12;

/** What a signal stands on: a stone on the ground, a longer post where the line has only begun to climb, or a bracket on the side of a viaduct. */
type Stand = 'stone' | 'post' | 'bracket';
export const standOf = (height: number): Stand => (height >= BELOW ? 'bracket' : height > 0.5 ? 'post' : 'stone');

const STANDS: Record<Stand, (signal: Assembly) => void> = {
  stone: (signal) => void signal.add(paint('#b8b1a0'), box(3, 1.4, 3, 0, 0.7, 0)),
  post: (signal) => void signal.add(POST, rod(0.9, BELOW, 'y', 0, -BELOW / 2, 0, 9)),
  bracket: (signal) => {
    // beside a sharp curve it stands further off, and the bracket has to reach under the bed of the track there as well
    signal.add(IRON, box(5, 0.7, 16.2, 0, -0.35, -6.6), bar([0, -8.5, 0.4], [0, -0.7, -8.5], 0.8), rod(0.9, 9, 'y', 0, -4.5, 0, 8));
    signal.add(IRON, bar([-2.4, 0, 1.4], [-2.4, 7, 1.4], 0.3), bar([2.4, 0, 1.4], [2.4, 7, 1.4], 0.3), bar([-2.4, 7, 1.4], [2.4, 7, 1.4], 0.3), bar([-2.4, 3.6, 1.4], [2.4, 3.6, 1.4], 0.25));
  },
};

/** A signal with none of its lamps lit. Its foot is at the height of the track that it is for. */
export function signal(kind: string, stand: Stand): Assembly {
  const lamps = LAMPS[kind];
  const middle = headOf(kind);
  const tall = (lamps.length - 1) * PITCH + 2 * PLATE;
  const top = middle + tall / 2;
  const made = new Assembly().add(BLACK, plate(tall, middle), box(1.3, tall - 2, 3, FACE - THICK - 0.65, middle, 0));
  lamps.forEach((lamp, i) => {
    const y = LOWEST + (lamps.length - 1 - i) * PITCH;
    made.add(paint(COLOURS[lamp].dark, 'bare'), disc(LENS, FACE + 0.06, y)).add(HOOD, ...hood(y));
  });
  // a ladder behind it for the man who changes the bulbs, and a rail to hold on to
  const [behind, up] = [-2, middle - tall / 2 + 2];
  made.afar(2, () => {
    made.add(POST, rod(0.9, top - 1.2, 'y', 0, (top - 1.2) / 2, 0, 9, 0.75));
    for (const side of [-0.9, 0.9]) made.add(IRON, bar([behind, 0, side], [behind, up, side], 0.28));
    made.add(IRON, ...Array.from({ length: Math.floor((up - 2) / 2.4) }, (_, i) => box(0.24, 0.24, 1.8, behind, 2.4 + i * 2.4, 0)));
  }, () => made.add(POST, box(2.6, up, 1.9, -0.6, up / 2, 0)));
  made.add(IRON, box(2.4, 0.3, 4.4, behind + 0.4, up, 0), bar([behind - 0.8, up, -2.1], [behind - 0.8, up + 5, -2.1], 0.24), bar([behind - 0.8, up, 2.1], [behind - 0.8, up + 5, 2.1], 0.24), bar([behind - 0.8, up + 5, -2.1], [behind - 0.8, up + 5, 2.1], 0.24));
  STANDS[stand](made);
  return made;
}

/** A lamp that is lit, and the shine of it round about. It takes no light from outside. */
const lens = (lamp: Lamp): Model => once(`lamp:${lamp}`, () => ({ geometry: disc(LENS, 0, 0), material: wash(COLOURS[lamp].lit) }));
const shine = (lamp: Lamp): Model => once(`shine:${lamp}`, () => ({ geometry: disc(LENS + 1.3, 0, 0), material: wash(COLOURS[lamp].lit, 0.42) }));

/** The lamps that a signal has lit with the shine of each, and how high up and how far out they are. */
export function lampsLit(kind: string, aspect: Aspect): { model: Model; up: number; out: number }[] {
  const lamps = LAMPS[kind];
  return LIT[kind][aspect].flatMap((i) => {
    const up = LOWEST + (lamps.length - 1 - i) * PITCH;
    return [{ model: lens(lamps[i]), up, out: FACE + 0.12 }, { model: shine(lamps[i]), up, out: FACE + 1.35 }];
  });
}
