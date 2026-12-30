import * as THREE from 'three';
import type { Board } from '../../core/board';
import { CELL, WATER } from '../../core/terrain/field';
import type { Ground } from '../../core/terrain/ground';
import { attribute } from '../drawing/attribute';

/** From one dash to the next, more or less, and how much of that is a dash. */
const [PITCH, DRAWN] = [44, 0.6];
/** It lies so high above the ground, which bulges a little between two of its points. */
const LIFT = 1.4;

/** A dashed line so many millimetres wide along the four sides of a rectangle, lying on the ground however uneven that is. Dashes meet in the corners. */
export function dashesRound(ground: Ground, { west, east, south, north }: Board, wide: number): THREE.BufferGeometry {
  const points: number[] = [];
  const corners: number[] = [];
  const put = (x: number, y: number): void => void points.push(x, Math.max(ground.at(x, y), WATER) + LIFT, -y);
  const side = (long: number, at: (along: number, aside: number) => [number, number]): void => {
    const pitch = long / Math.max(Math.round(long / PITCH), 1);
    for (let middle = 0; middle < long + pitch / 2; middle += pitch) {
      const [from, to] = [Math.max(middle - (pitch * DRAWN) / 2, -wide / 2), Math.min(middle + (pitch * DRAWN) / 2, long + wide / 2)];
      const steps = ground.isLevel ? 1 : Math.ceil((to - from) / CELL);
      const first = points.length / 3;
      for (let i = 0; i <= steps; i++) for (const aside of [-wide / 2, wide / 2]) put(...at(from + ((to - from) * i) / steps, aside));
      for (let i = 0; i < steps; i++) {
        const n = first + 2 * i;
        corners.push(n, n + 2, n + 1, n + 1, n + 2, n + 3);
      }
    }
  };
  side(east - west, (along, aside) => [west + along, south + aside]);
  side(east - west, (along, aside) => [west + along, north + aside]);
  side(north - south, (along, aside) => [west - aside, south + along]);
  side(north - south, (along, aside) => [east - aside, south + along]);
  const dashes = new THREE.BufferGeometry().setAttribute('position', attribute(Float32Array.from(points), 3)).setIndex(corners);
  dashes.computeBoundingSphere();
  return dashes;
}
