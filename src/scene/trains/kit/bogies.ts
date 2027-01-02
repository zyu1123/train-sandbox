import * as THREE from 'three';
import { Assembly, type Model, bar, box, once, rod } from '../../drawing/build';
import { paint } from '../../drawing/ink';
import { M } from './materials';
import { holed, spoked } from './wheels';

export interface BogieStyle {
  /** Distance between the axles, and radius of the wheels. */
  base: number;
  wheel: number;
  /**
   * cast: a heavy frame with coil springs; coil: a coach's, all of whose springs can be seen; slim: a modern one without a bolster;
   * arch: a freight bogie; freight: one whose sides are castings with the springs in an opening; pony: a single axle, with a base of 0;
   * none: wheels only.
   */
  frame: 'cast' | 'coil' | 'slim' | 'arch' | 'freight' | 'pony' | 'none';
  /** Where the axles are, as distances from the pivot, if there are more than the two at the ends of the base. */
  axles?: number[];
  /** What the wheels are painted where they are not the usual grey: tyre, disc and hub. */
  wheels?: readonly [tyre: string, disc: string, hub: string];
  /** How many spokes they have, or else openings, if they are not plain discs. */
  spokes?: number;
  holes?: number;
  /** Draws a pair of wheels that is like none of those, turning about the origin. */
  turned?: (kit: Assembly) => void;
  /** It carries a shoe on either side, to take the current from a third rail. */
  shoes?: boolean;
  /** Draws a frame that is like none of those above. */
  own?: (kit: Assembly) => void;
  /** It has been made already, as it is a part of a model that somebody has brought along. */
  made?: { key: string; frame: Model | null; pair: Model | null };
}

/** Where the axles of a bogie are, as distances from its pivot. */
export const axlesOf = ({ base, axles }: BogieStyle): number[] => axles ?? (base ? [base / 2, -base / 2] : [0]);

const drawings: BogieStyle['own'][] = [];

/** What tells one function from the others that draw something. Two of them may read the same and still draw different things. */
function numberOf(draw: BogieStyle['own']): number {
  if (draw && !drawings.includes(draw)) drawings.push(draw);
  return drawings.indexOf(draw);
}

/** A pair of wheels, turning about the origin. The bolts on them show that they do. */
export function wheelset({ wheel, wheels, spokes, holes, turned, made }: Pick<BogieStyle, 'wheel' | 'wheels' | 'spokes' | 'holes' | 'turned' | 'made'>): Model | null {
  if (made) return made.pair;
  return once(`wheelset:${wheel}:${wheels?.join()}:${spokes}:${holes}:${numberOf(turned)}`, () => {
    const kit = new Assembly().add(M.bogie, rod(0.6, 9.6, 'z', 0, 0, 0, 8));
    if (turned) {
      turned(kit);
      return kit.model();
    }
    for (const side of [-1, 1] as const) {
      if (wheels && (spokes || holes)) {
        if (spokes) spoked(kit, { r: wheel, spokes, hub: wheel * 0.25, thin: 0.16 }, wheels, side, side * 4.95);
        else if (holes) holed(kit, wheel, holes, wheels, side, side * 4.95);
        kit.add(paint(wheels[2], 'bare'), rod(wheel * 0.25, 0.4, 'z', 0, 0, side * 5.45, 20));
        continue;
      }
      kit.add(M.tyre, rod(wheel, 0.9, 'z', 0, 0, side * 4.95, 28));
      if (wheels) {
        const [tyre, disc, hub] = wheels;
        kit.add(paint(tyre, 'bare'), rod(wheel * 0.985, 0.06, 'z', 0, 0, side * 5.4, 28));
        kit.add(paint(disc), rod(wheel * 0.86, 0.14, 'z', 0, 0, side * 5.43, 28));
        kit.add(paint(hub, 'bare'), rod(wheel * 0.27, 0.3, 'z', 0, 0, side * 5.55, 16));
      } else kit.add(M.bogie, rod(wheel * 0.8, 0.14, 'z', 0, 0, side * 5.43, 24));
      for (let i = 0; i < 4; i++) {
        const a = (i * Math.PI) / 2;
        kit.add(M.grille, rod(wheel * 0.13, 0.1, 'z', Math.cos(a) * wheel * 0.5, Math.sin(a) * wheel * 0.5, side * 5.52, 8));
      }
    }
    return kit.model();
  });
}

/** What tells a style from the others. */
export const styleKey = ({ own, turned, made, ...rest }: BogieStyle): string => made?.key ?? JSON.stringify([rest, numberOf(own), numberOf(turned)]);

/** A bogie without its wheels. Its origin is the pivot, on the centre line at rail-head height. */
export function bogieFrame(style: BogieStyle): Model | null {
  const { base, wheel, frame, own, made } = style;
  if (made) return made.frame;
  if (frame === 'none' && !own) return null;
  return once(`bogie:${styleKey(style)}`, () => {
    const kit = new Assembly();
    if (own) {
      own(kit);
      return kit.model();
    }
    const half = base / 2;
    const add = (...solids: THREE.BufferGeometry[]) => kit.add(M.bogie, ...solids);
    if (frame === 'pony') {
      add(box(5, 1.2, 0.8, 0, wheel + 0.5, 6.2), box(5, 1.2, 0.8, 0, wheel + 0.5, -6.2), box(1.4, 1, 12.4, 0, wheel + 1.2, 0));
      return kit.model();
    }
    for (const z of [-6.2, 6.2]) {
      if (frame === 'arch') {
        add(bar([-half, wheel + 0.4, z], [-2, wheel + 1.7, z], 0.8), bar([half, wheel + 0.4, z], [2, wheel + 1.7, z], 0.8));
        add(bar([-half, wheel - 0.2, z], [-2, wheel - 1.3, z], 0.7), bar([half, wheel - 0.2, z], [2, wheel - 1.3, z], 0.7));
        add(box(4, 3, 0.9, 0, wheel + 0.2, z));
        for (const x of [-half, half]) add(box(2, 2, 1.1, x, wheel, z));
        continue;
      }
      const out = z * 0.94;
      const coil = (x: number, y0: number, y1: number, r: number, turns = 4): void => {
        const step = (y1 - y0) / turns;
        add(rod(r * 0.8, y1 - y0, 'y', x, (y0 + y1) / 2, out * 1.08, 8));
        for (let i = 0; i < turns; i++) add(rod(r, step * 0.55, 'y', x, y0 + (i + 0.5) * step, out * 1.08, 12));
      };
      if (frame === 'freight') {
        // one casting from box to box: a chord on top, another that dips under the springs, and a post on either side of them
        add(box(5, 0.75, 1, 0, wheel + 2.05, z), box(5, 0.75, 1.2, 0, wheel - 1.45, z));
        for (const s of [-1, 1]) {
          add(bar([s * 2.4, wheel + 2.05, z], [s * (half + 1.3), wheel + 1.25, z], 0.75), bar([s * 2.3, wheel - 1.4, z], [s * (half - 0.9), wheel + 0.75, z], 0.7));
          add(box(0.6, 3.3, 1, s * 2.05, wheel + 0.3, z));
          // the bearing turns in the open, under the end of the casting
          add(box(2.9, 0.7, 1.2, s * half, wheel + 1.15, z), rod(1.05, 1.5, 'z', s * half, wheel, out * 1.1, 16), rod(0.45, 1.7, 'z', s * half, wheel, out * 1.12, 8));
        }
        for (const dx of [-1.1, 0, 1.1]) coil(dx, wheel - 1.1, wheel + 0.75, 0.5, 5);
        add(box(3.4, 0.9, 1.1, 0, wheel + 1.2, out * 1.08));
        continue;
      }
      if (frame === 'coil') {
        // round lids on the axle boxes, each between two springs that stand on its wings and carry the frame
        for (const x of axlesOf(style)) {
          add(rod(1.2, 1.9, 'z', x, wheel, out * 1.09, 16), box(6.2, 0.45, 1.5, x, wheel - 1.15, out * 1.06));
          for (const dx of [-2.05, 2.05]) coil(x + dx, wheel - 0.9, wheel + 1.5, 0.85);
        }
        add(box(base + 7.4, 1, 1, 0, wheel + 2, out), box(4.4, 1.6, 0.7, 0, wheel + 1.7, out * 1.02));
        // the bolster on its own springs, on a plank that hangs from the frame
        for (const dx of [-1.6, 1.6]) coil(dx, wheel - 1.2, wheel + 1.7, 1.15);
        add(box(6.6, 0.5, 1.8, 0, wheel - 1.45, out * 1.06));
        for (const dx of [-3.4, 3.4]) add(box(0.5, 3.4, 0.5, dx, wheel + 0.2, out * 1.12));
        add(rod(0.32, 5.6, 'x', 4.4, wheel + 2.5, out * 1.14, 8), rod(0.75, 0.6, 'z', 7, wheel + 2.5, out * 1.12, 12));
        continue;
      }
      // the side frame dips between the axles to carry the springs
      add(box(base + 7, 1.3, 0.9, 0, wheel + 1.1, z), box(base * 0.54, 1.1, 0.9, 0, wheel - 0.6, z));
      add(bar([-half + 1.4, wheel + 0.9, z], [-base * 0.26, wheel - 0.6, z], 0.9));
      add(bar([half - 1.4, wheel + 0.9, z], [base * 0.26, wheel - 0.6, z], 0.9));
      for (const x of axlesOf(style)) add(box(2.6, 2.4, 1.1, x, wheel, z));
      if (frame === 'cast') {
        for (const x of [-half, half]) {
          add(rod(0.6, 1.9, 'y', x - 2, wheel - 0.2, z, 8), rod(0.6, 1.9, 'y', x + 2, wheel - 0.2, z, 8));
        }
        add(rod(0.85, 2, 'y', -1.15, wheel + 0.3, z, 10), rod(0.85, 2, 'y', 1.15, wheel + 0.3, z, 10));
        add(box(2.6, 1.1, 1, -half - 2.6, wheel + 2.1, z), box(2.6, 1.1, 1, half + 2.6, wheel + 2.1, z));
      } else {
        add(rod(1.5, 2, 'y', 0, wheel + 2.2, z * 0.92, 14)); // air spring
      }
    }
    add(box(3.2, 1.5, 12.4, 0, wheel + 1.4, 0));
    for (const x of [-half - 3, half + 3]) if (frame === 'cast') add(box(1, 1, 12.4, x, wheel + 1.1, 0));
    for (const s of style.shoes ? [-1, 1] : []) {
      kit.add(paint('#a39a8b'), box(4.6, 1.05, 0.55, 0, wheel - 1.15, s * 6.95));
      kit.add(paint('#a8794f'), box(1.7, 0.26, 2.2, 0, 0.98, s * 8.25), bar([-0.5, wheel - 1.2, s * 7.1], [-0.5, 1.05, s * 7.9], 0.3), bar([0.5, wheel - 1.2, s * 7.1], [0.5, 1.05, s * 7.9], 0.3));
    }
    return kit.model();
  });
}
