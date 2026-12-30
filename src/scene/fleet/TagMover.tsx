import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { TRACK } from '../drawing/look';
import { running } from './running';
import { tags } from './tags';

/** How high above the rails the roofs are, which is where the line to a number starts. */
const ROOF = 24;
/** Where the ring round a number is from there, in pixels, and how wide it is. */
const [ASIDE, UP] = [11, -28];
const RING = 28;
/** The rings of two numbers are kept this far apart. */
const APART = RING + 3;

const spot = new THREE.Vector3();
/** To a whole pixel of the screen, or the figures swim. */
const near = (v: number): number => Math.round(v * devicePixelRatio) / devicePixelRatio;

/** Where the line of each number leads to from its ring. Setting it once more, even to the same, has the browser work the page out anew. */
const reaches = new WeakMap<HTMLElement, string>();

function lead(tag: HTMLElement, x: number, y: number): void {
  const [to, up] = [x.toFixed(1), y.toFixed(1)];
  if (reaches.get(tag) === `${to} ${up}`) return;
  reaches.set(tag, `${to} ${up}`);
  const [line, dot] = [tag.querySelector('line')!, tag.querySelector('circle')!];
  line.setAttribute('x2', to);
  line.setAttribute('y2', up);
  dot.setAttribute('cx', to);
  dot.setAttribute('cy', up);
}

/** Push rings apart that would cover each other. They move only a little at a time as the trains go by, and never jump. */
function spread(rings: { x: number; y: number }[]): void {
  for (let round = 0; round < 4; round++) {
    rings.forEach((a, i) => {
      for (const b of rings.slice(i + 1)) {
        const [dx, dy] = [b.x - a.x, b.y - a.y];
        const dist = Math.hypot(dx, dy);
        if (dist >= APART) continue;
        const [x, y] = dist > 0.01 ? [dx / dist, dy / dist] : [1, 0];
        const push = (APART - dist) / 2;
        a.x -= x * push;
        a.y -= y * push;
        b.x += x * push;
        b.y += y * push;
      }
    });
  }
}

/** Keeps the number of every train beside the middle of the train, wherever that is in the picture. */
export function TagMover() {
  // once the trains and the camera are where they will be drawn
  useFrame(({ camera, size }) => {
    if (!tags.size) return;
    camera.updateMatrixWorld();
    const seen = [...tags].flatMap(([id, tag]) => {
      const poses = running.get(id)?.poses ?? [];
      const middle = (poses.length - 1) / 2;
      const [a, b] = [poses[Math.floor(middle)]?.body, poses[Math.ceil(middle)]?.body];
      if (a && b) spot.set((a.x + b.x) / 2, (a.z + b.z) / 2 + TRACK.railTop + ROOF, -(a.y + b.y) / 2).project(camera);
      const inside = !!a && Math.abs(spot.x) < 1 && Math.abs(spot.y) < 1 && Math.abs(spot.z) < 1;
      tag.style.visibility = inside ? 'visible' : 'hidden';
      if (!inside) return [];
      const [x, y] = [((spot.x + 1) / 2) * size.width, ((1 - spot.y) / 2) * size.height];
      return [{ tag, roof: { x, y }, ring: { x: x + ASIDE, y: y + UP } }];
    });
    spread(seen.map(({ ring }) => ring));
    for (const { tag, roof, ring } of seen) {
      tag.style.transform = `translate(${near(ring.x)}px, ${near(ring.y)}px)`;
      lead(tag, roof.x - ring.x, roof.y - ring.y);
    }
  });
  return null;
}
