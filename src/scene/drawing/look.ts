import * as THREE from 'three';
import type { Pose } from '../../core/math';
import { paint, wash } from './ink';

/** The colours of the table. Those of the track on it are in track/coats.ts. */
export const PAINT = {
  /** What the table lies on: the sheet it is drawn on. */
  sheet: paint('#e4dcc6', 'paper'),
  boardEdge: paint('#8f6a3c', 'planks'),
  rim: paint('#8f6a3c'),
  /** The ground on top of the table, whose colours the shader mixes by itself. */
  turf: paint('#ffffff', 'turf'),
};

const [BLUE, BROWN, VERMILION, STRAW] = ['#2f66c9', '#5d4f3d', '#c8452e', '#fff1c4'];
const [BRASS, DARK] = ['#e6c473', '#46382b'];

/** A wash that goes over the whole of something which is there already lies right on every side of it. */
const CLOSE = { polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -4 };
const over = (color: string, opacity: number): THREE.ShaderMaterial => Object.assign(wash(color, opacity), CLOSE);

/** Whatever else is there, this is in front of it, and drawn after all the washes that let something show through. */
export const above = (color: string): THREE.ShaderMaterial => Object.assign(wash(color), { depthFunc: THREE.AlwaysDepth, transparent: true, blending: THREE.NoBlending });

/**
 * Washes for what only exists while building: the piece being held, open ends,
 * the selection. Ink blue is where something fits, brown is anywhere else and
 * vermilion is where it cannot go.
 */
export const MAT = {
  grid: wash('#827c55', 0.55),
  ghostSnapped: wash(BLUE, 0.72),
  ghostFree: wash(BROWN, 0.5),
  ghostBlocked: wash(VERMILION, 0.62),
  openEnd: wash('#2c5fb8', 0.8),
  /** Flat patches on the ground under scenery: where it would stand, or which one is picked. */
  plateSnapped: wash(BLUE, 0.45),
  plateFree: wash(BROWN, 0.35),
  plateBlocked: wash(VERMILION, 0.55),
  hover: over(STRAW, 0.45),
  selected: over('#6f9df0', 0.6),
  /** The same over all of a house or a tree, which has to be known by its colours still, and over one that cannot stand where it is held. */
  hoverAll: over(STRAW, 0.42),
  selectedAll: over('#6f9df0', 0.45),
  blockedAll: over(VERMILION, 0.42),
  /** Track that has been picked up, where it is joined to nothing, and where it cannot go. */
  aloftFree: over(BROWN, 0.5),
  aloftBlocked: over(VERMILION, 0.5),
  /** Track with something wrong about it, or with something to mind when it is built. */
  wrong: over('#d9663f', 0.62),
  minded: over('#ddb03c', 0.55),
  /** What is put under such track to be found from afar, and round the very spot. */
  selectedUnder: wash('#8fb4f2'),
  wrongUnder: wash('#ec8f68'),
  mindedUnder: wash('#f2cc68'),
  /** Track in a tunnel, while somebody builds: see `through`. */
  buried: wash('#4a3c2d', 0.62),
  /** The arrows along the track that a signal guards, and the same if it is kept at red. */
  guarded: wash('#f3cf6b'),
  closed: wash(VERMILION),
  /** The knobs by which the table is drawn out, and the arrows on them. */
  knob: wash(BRASS),
  knobMark: wash(DARK),
  /** The same for the one in the middle of everything, where there may be a house. */
  knobAbove: above(BRASS),
  knobMarkAbove: above(DARK),
};

const buried = new Map<THREE.ShaderMaterial, THREE.ShaderMaterial>();

/** What is left of such a wash where something is in front of it: it is meant for what lies in a mountain. */
export function through(material: THREE.ShaderMaterial): THREE.ShaderMaterial {
  let faint = buried.get(material);
  if (!faint) {
    // and not on what lies open: that would be nothing but its own side in front of it
    buried.set(material, (faint = over('#000000', 0.5)));
    const colour: THREE.Vector4 = faint.uniforms.uColour.value.copy(material.uniforms.uColour.value);
    colour.w *= 0.5;
    faint.depthFunc = THREE.GreaterDepth;
  }
  return faint;
}

/** Track profile, millimetres above the table. */
export const TRACK = {
  bedBottom: 18.5,
  bedTop: 14.4,
  bedHeight: 3.2,
  sleeperLength: 13.2,
  sleeperWidth: 1.7,
  sleeperPitch: 4.3,
  sleeperTop: 3.75,
  gauge: 9,
  railWidth: 0.85,
  railTop: 5.4,
} as const;

/**
 * The layout has x and y on the table and z up; the scene has y up.
 * Layout (x, y, z) is scene (x, z, -y), and a heading is a turn about scene y.
 */
export function placeAt(object: THREE.Object3D, p: Pose, lift = 0, turn = 0): void {
  object.position.set(p.x, p.z + lift, -p.y);
  object.rotation.set(0, p.h + turn, 0);
}
