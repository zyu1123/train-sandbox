import * as THREE from 'three';
import type { PlacedPiece } from '../../core/layout';
import { compose } from '../../core/math';
import { type PieceDef, getDef } from '../../core/pieces';
import { type Paint, paint } from '../drawing/ink';
import { TRACK } from '../drawing/look';
import { BOLDEST } from '../drawing/ribbon';
import { placesOn } from './sweep';

/** What is painted between the rails of a set of points, to show which way it is set. */

/** The way that it is not set, and the one that it is, if that is only to be seen from near by. */
const [SHUT, OPEN] = [paint('#5f574c'), paint('#fff1c4')];
/** What tells it from afar as well, like the lamps in a signal box: green for the first of its ways, which is straight on if there is such a one, and amber for any other. */
const [NORMAL, REVERSE] = [paint('#1f9d57'), paint('#f39a12')];
/** That is as wide as so many CSS pixels at the least. */
const WIDTH = 6;

/** They lie on the sleepers. Near the toe they overlap, and the one for the way that is open lies on top. */
const [UNDER, UPPER] = [TRACK.sleeperTop + 0.15, TRACK.sleeperTop + 0.3];
/** From the end of a way it is so far to its stripe. Where two of them go apart, that ends before it comes to the next piece. */
const [BEFORE, PART] = [8, 0.84];
/** The points that have as many ends on one side as on the other. */
const EVEN: readonly PieceDef['form'][] = ['slip', 'scissors', 'crossover'];

/** The stripes of all the points among these pieces, as they are set, for a `RIBBON` to be made of. Null if there are none. */
export function stripesOf(pieces: readonly PlacedPiece[], switches: Readonly<Record<string, number>>, bold: boolean): THREE.BufferGeometry | null {
  const [position, side, colours, index]: number[][] = [[], [], [], []];
  for (const { id, def, pose } of pieces) {
    const { states, form, paths } = getDef(def);
    if (!states) continue;
    const state = switches[id] ?? 0;
    for (const [way, path] of paths.entries()) {
      const isOpen = states[state].includes(way);
      const [r, g, b]: Paint = !isOpen ? SHUT : !bold ? OPEN : state ? REVERSE : NORMAL;
      const width = isOpen && bold ? Math.round((255 * WIDTH) / (2 * BOLDEST)) : 0;
      for (const [i, place] of placesOn(path, BEFORE, EVEN.includes(form) ? path.len - BEFORE : path.len * PART).entries()) {
        const { x, y, z, h } = compose(pose, place);
        const at = position.length / 3;
        if (i) index.push(at - 2, at - 1, at + 1, at - 2, at + 1, at);
        for (const left of [1, -1]) {
          position.push(x, z + (isOpen ? UPPER : UNDER), -y);
          side.push(-Math.sin(h) * left, 0, -Math.cos(h) * left);
          colours.push(r, g, b, width);
        }
      }
    }
  }
  if (!index.length) return null;
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
  g.setAttribute('side', new THREE.Float32BufferAttribute(side, 3));
  g.setAttribute('paint', new THREE.Uint8BufferAttribute(colours, 4, true));
  g.setIndex(index);
  return g;
}
