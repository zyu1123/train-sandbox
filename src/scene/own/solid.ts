import * as THREE from 'three';
import type { Dip, Solid } from '../../core/own/made';
import type { KeptSheet, KeptSolid, Lamp } from '../../core/own/model';
import { HOME, STUFF } from '../../core/own/soup';
import { attribute } from '../drawing/attribute';
import type { Model } from '../drawing/build';
import { facings, isDrawnOn, spots } from '../drawing/corners';
import { HOMES, OWN_INK, OWN_OPEN_INK, lamplit, paint } from '../drawing/ink';
import { levelled } from '../drawing/levels';
import { type Print, printOf } from '../drawing/print';
import { Sheet } from '../drawing/sheets';

/** Between what is written down of an own model and what is drawn of it. */

/** A solid in as few numbers as it is drawn with. */
export function keptSolid({ position, normal, paint: coat, uv, order, levels }: Solid): KeptSolid {
  const spot = uv && spots(uv);
  return { position, facing: facings(normal), paint: coat, spot: spot && isDrawnOn(spot) ? spot : null, order: position.length / 3 > 65535 ? order : Uint16Array.from(order), levels };
}

/** Where a model has pictures on it, it is these that show what is what, and the pen has less to do. */
const [LINED, PICTURED] = [paint('#000000', 'plain', 1)[3], paint('#000000', 'plain', 0.35)[3]];
const LEAVES = paint('#000000', 'leaves')[3];
const LAMP = lamplit('#000000')[3];

/** What the pen makes of each corner. Behind the windows of a train there is always light at night, and in those of a house only if somebody is at home. */
function coated({ paint: coat, spot }: KeptSolid, isTrain: boolean): Uint8Array<ArrayBuffer> {
  const all = coat.slice();
  for (let i = 3, corner = 0; i < all.length; i += 4, corner++) {
    const stuff = all[i] % HOME;
    if (stuff === STUFF.glass) all[i] = isTrain ? LAMP : HOMES[Math.floor(all[i] / HOME) % HOMES.length];
    else if (stuff === STUFF.lamp) all[i] = LAMP;
    else if (stuff === STUFF.leaves) all[i] = LEAVES;
    else all[i] = spot && spot[2 * corner] >= 0 ? PICTURED : LINED;
  }
  return all;
}

function geometryOf(kept: KeptSolid, isTrain: boolean): THREE.BufferGeometry {
  const { position, facing, spot, order, levels } = kept;
  const geometry = new THREE.BufferGeometry();
  // a train is found by its boxes, but whoever points at a thing is looked for on its faces
  const [places, corners] = isTrain ? [attribute(position, 3), attribute(order, 1)] : [new THREE.BufferAttribute(position, 3), new THREE.BufferAttribute(order, 1)];
  geometry.setAttribute('position', places);
  geometry.computeBoundingSphere();
  geometry.setAttribute('normal', attribute(facing, 4, true));
  geometry.setAttribute('paint', attribute(coated(kept, isTrain), 4, true));
  if (spot) geometry.setAttribute('uv', attribute(spot, 2, true));
  geometry.setIndex(corners);
  // a shadow is hardly looked at, so any of them will do that is not too coarse
  const shade = levels.filter(({ speck }) => speck <= 1).at(-1) ?? levels[0];
  return levelled(geometry, { levels, shade });
}

export const modelOf = (kept: KeptSolid, sheet: Sheet | null, isTrain: boolean): Model => ({
  geometry: geometryOf(kept, isTrain),
  material: kept.spot && sheet ? sheet.material : isTrain ? OWN_INK : OWN_OPEN_INK,
});

/** So many millimetres of a lamp stand out of what it is on. */
const OUT = 0.06;
/** Something round and flat for each of these lamps, a little in front of what they are on. */
export const lensesOf = (lamps: readonly Lamp[], way: 1 | -1): THREE.BufferGeometry[] =>
  lamps.map(([x, y, z, r]) => new THREE.CylinderGeometry(r, r, 0.4, 16).rotateZ(Math.PI / 2).translate(x + way * (OUT - 0.2), y, z));

// ---------------------------------------------------------------------------
// The sheet

/** What is drawn on a model, as it is kept: the small copy, and all of it packed. The canvas is empty afterwards. */
export async function keptSheet(canvas: HTMLCanvasElement, density: number): Promise<KeptSheet> {
  const { width, height } = canvas;
  const { pixels } = printOf(canvas, 4);
  const blob = await new Promise<Blob | null>((done) => canvas.toBlob(done, 'image/webp', 0.92));
  canvas.width = canvas.height = 0;
  if (!blob) throw new Error('there is no room for the picture');
  return { width, height, density, small: pixels, whole: new Uint8Array(await blob.arrayBuffer()) };
}

export const hexOf = (colour: readonly number[]): string => `#${colour.map((part) => Math.round(part).toString(16).padStart(2, '0')).join('')}`;

/** What colour there is on a sheet at some spot. The small copy of it will do for that. */
export function dipInto({ width, height, small }: KeptSheet): Dip {
  const [wide, high] = [width / 4, height / 4];
  return (u, v) => {
    const at = 4 * (Math.min(Math.max(Math.floor(v * high), 0), high - 1) * wide + Math.min(Math.max(Math.floor(u * wide), 0), wide - 1));
    return [small[at], small[at + 1], small[at + 2]];
  };
}

/** The picture once more as it was, or half as wide and as high. */
export async function printFrom({ width, height, whole }: KeptSheet, by: 1 | 2): Promise<Print | null> {
  try {
    const image = await createImageBitmap(new Blob([whole]), { premultiplyAlpha: 'none', colorSpaceConversion: 'none' });
    const canvas = document.createElement('canvas');
    [canvas.width, canvas.height] = [width, height];
    canvas.getContext('2d', { willReadFrequently: true })!.drawImage(image, 0, 0, width, height);
    image.close();
    const print = printOf(canvas, by);
    canvas.width = canvas.height = 0;
    return print;
  } catch {
    return null;
  }
}

/** The sheet of a part. All of it comes from `again` when somebody is near. */
export function sheetOf(kept: KeptSheet, again: () => KeptSheet | null): Sheet {
  const { width, height, density, small } = kept;
  const sheet = new Sheet({ size: { width, height }, small: { width: width / 4, height: height / 4, pixels: small.slice() } }, density, true);
  sheet.comesFrom((by) => {
    const all = again();
    return all ? printFrom(all, by) : Promise.resolve(null);
  });
  return sheet;
}
