import * as THREE from 'three';
import { onCourse } from '../../core/roads/course';
import { type Drawn, courseFor, halfOf } from '../../core/roads/drawn';
import { HIGH, type RailLine, climbTo } from '../../core/roads/track';
import { getSceneryDef } from '../../core/scenery';
import type { Ground } from '../../core/terrain/ground';

/** A strip that covers a road from edge to edge, to tint it with. It is much less work than the road, and is made anew for every step of the mouse. */

/** It lies so high above the road, or above whatever of the ground looks out between two of its corners. */
const OVER = [0.1, 0.5] as const;
/** Its corners are so far apart where the road goes up and down, and where it does not. */
const [FINE, COARSE] = [8, 40];
/** So round are the corners at its ends. */
const ROUND = 6;
/** There it has corners so far from the end. */
const AT_ENDS = [0, 0.5, 1.8, 3.6, ROUND];

export function stripOver(road: Drawn, ground: Ground, lines: readonly RailLine[]): THREE.BufferGeometry {
  const course = courseFor(road);
  const half = halfOf(road.kind);
  const thick = getSceneryDef(road.kind).top ?? 0;
  const goesUp = !ground.isLevel || lines.length > 0;
  const { s, len } = course;
  const round = Math.min(ROUND, 0.7 * half, len / 2);
  const along = [...s, ...AT_ENDS.flatMap((far) => (far <= round ? [far, len - far] : []))].sort((a, b) => a - b);
  const across = goesUp ? Math.ceil((2 * half) / FINE) : 1;

  const places: number[] = [];
  const order: number[] = [];
  const row = (at: number): void => {
    const { x, y, h } = onCourse(course, at);
    const inside = Math.max(round - Math.min(at, len - at), 0);
    const wide = half - (round - Math.sqrt(round * round - inside * inside));
    for (let i = 0; i <= across; i++) {
      const off = wide * (1 - (2 * i) / across);
      const [px, py] = [x - off * Math.sin(h), y + off * Math.cos(h)];
      const up = lines.length ? climbTo(lines, px, py) : 0;
      places.push(px, ground.at(px, py) + thick + (HIGH - thick) * up + OVER[goesUp ? 1 : 0], -py);
    }
  };
  let rows = 0;
  const add = (at: number): void => {
    row(at);
    if (rows++) {
      for (let i = 0; i < across; i++) {
        const b = (rows - 1) * (across + 1) + i;
        const a = b - across - 1;
        order.push(a, a + 1, b + 1, a, b + 1, b);
      }
    }
  };
  add(0);
  let before = 0;
  for (const at of along) {
    if (at - before < 0.2) continue;
    const parts = Math.ceil((at - before) / (goesUp ? FINE : COARSE));
    for (let i = 1; i <= parts; i++) add(before + ((at - before) * i) / parts);
    before = at;
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(places, 3));
  g.setIndex(order);
  return g;
}
