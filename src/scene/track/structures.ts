import * as THREE from 'three';
import { EASY } from '../../core/bend';
import { pathPoseAt } from '../../core/path';
import { type PieceDef, isSteel, spacingOf } from '../../core/pieces';
import type { Assembly } from '../drawing/build';
import { bridge } from './bridges';
import { CONCRETE, DRESSED_STONE, HILLSIDE, MASONRY, SOOT } from './coats';
import { type Profile, bank, between, box, loft, moveTo, placesOn, sweep } from './sweep';

/**
 * What carries a line that does not lie on the table: the decks of viaducts,
 * bridges, and the hill over a tunnel. Heights are measured from the underside
 * of the roadbed, which is where the piece itself lies.
 */

/** A concrete deck under the ballast, with a wall and a way for cables along either edge, and the beam that all of it rests on. */
function deck(kit: Assembly, def: PieceDef): THREE.BufferGeometry[] {
  const { paths: [path], kind, half = 0 } = def;
  const double = kind === 'double';
  // u runs to the left of the first track, and the second one lies to its right
  const beside = double ? spacingOf(def) / 2 : 0;
  const [middle, reach] = [-beside, beside + half];
  const floor = sweep(path, box(reach, -2.4, 0, middle));
  kit.add(CONCRETE, floor, sweep(path, double ? bank(20, 29, -7, -2.4, middle) : box(8.5, -7, -2.4)));
  const walls = [1, -1].map((side) => {
    const [a, b] = [middle + side * reach, middle + side * (reach - 1.3)];
    return sweep(path, between(Math.min(a, b), Math.max(a, b), 0, double ? 7.8 : 7));
  });
  kit.add(CONCRETE, ...walls);
  if (!double) kit.add(CONCRETE, ...[1, -1].map((side) => sweep(path, box(1.1, 0, 2.4, side * (half - 2.6)))));
  return [floor, ...walls];
}

type Outline = [u: number, v: number][];

/**
 * A wall across the track at the end of a path, facing along it (`facing` 1)
 * or back: what is between an outline and the opening inside it. Both stand on
 * the ground, so the two together are one band, bent into an arch.
 */
function wall(outer: Outline, opening: Outline, facing: 1 | -1, thick = 0): THREE.BufferGeometry {
  // seen from in front, what is to the left of the track is to the right of whoever looks back along it
  const band = [...outer, ...[...opening].reverse()].map(([u, v]) => new THREE.Vector2(facing * u, v));
  const shape = new THREE.Shape(band);
  const g = thick ? new THREE.ExtrudeGeometry(shape, { depth: thick, bevelEnabled: false }) : new THREE.ShapeGeometry(shape);
  return g.rotateY((facing * Math.PI) / 2);
}

/** How many flat strips the back of a hill is made of, from one foot to the other. */
const RIBS = 18;

/** The hill across the track at one place: so far to either side of `middle`, and so high. */
const ridge = (middle: number, half: number, crest: number, rough = (_i: number) => 1): Outline =>
  Array.from({ length: RIBS + 1 }, (_, i) => {
    const t = (Math.PI * i) / RIBS;
    return [middle + half * Math.cos(t), crest * rough(i) * Math.sin(t) ** 0.7];
  });

/**
 * The hill over a tunnel, with a portal of brick at either end and an arch of
 * dressed stone round each mouth. A double line shares one wide bore. Returns
 * the outside of the hill, for showing where the whole of it would lie.
 */
function tunnel(kit: Assembly, def: PieceDef): THREE.BufferGeometry {
  const { paths: [path], cover = 0, kind } = def;
  const double = kind === 'double';
  const beside = double ? spacingOf(def) / 2 : 0;
  const [middle, half] = [-beside, cover + beside];
  const [low, high] = double ? [57, 70] : [53, 66];
  // Wide enough for the corners of a long car, which swing out on a curve, and high enough for its pantograph.
  const [wide, spring, top] = double ? [36.6, 23, 50] : [EASY.reach + 0.4, 26, 46];
  const arch = (grow: number): Outline => [
    [middle + wide + grow, 0],
    ...Array.from({ length: 13 }, (_, i): [number, number] => {
      const t = (Math.PI * i) / 12;
      return [middle + (wide + grow) * Math.cos(t), spring + (top + grow - spring) * Math.sin(t)];
    }),
    [middle - wide - grow, 0],
  ];
  const bore = arch(0);

  // As high as its portals at both ends, where the next hill may begin, and higher and less even in between.
  const slices = Math.max(4, Math.round(path.len / 20));
  const along = Array.from({ length: slices + 1 }, (_, k) => (path.len * k) / slices);
  const outside = loft(
    along.map((s) => pathPoseAt(path, s)),
    along.map((s): Profile => {
      const swell = Math.sin((Math.PI * s) / path.len) ** 0.8;
      return ridge(middle, half, low + (high - low) * swell, (i) => 1 + 0.05 * swell * Math.sin(s / 17 + i * 1.9));
    }),
  );
  // the same from right to left is seen from inside
  const places = placesOn(path);
  kit.add(HILLSIDE, outside).add(SOOT, loft(places, places.map((): Profile => [...bore].reverse())));
  for (const [s, facing] of [[0, -1], [path.len, 1]] as const) {
    const at = pathPoseAt(path, s);
    kit.add(MASONRY, moveTo(wall(ridge(middle, half, low), bore, facing), at));
    kit.add(DRESSED_STONE, moveTo(wall(arch(4.5), bore, facing, 1.6), at));
  }
  return outside;
}

/**
 * Add to a piece of track whatever carries it. Returns what there is of it
 * that belongs to the outline of the piece, besides its bed and rails.
 */
export function carry(kit: Assembly, def: PieceDef): THREE.BufferGeometry[] {
  if (def.frame === 'tunnel') return [tunnel(kit, def)];
  // the deck of a double line of T is the same on the table, which hides the beams under it
  if (def.frame === 'viaduct' || (def.kind === 'double' && def.system === 't' && !isSteel(def))) return deck(kit, def);
  bridge(kit, def);
  return [];
}
