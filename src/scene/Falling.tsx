import { useThree } from '@react-three/fiber';
import { useEffect } from 'react';
import * as THREE from 'three';
import { useAir } from '../app/air';
import { AIR } from './drawing/air';
import { type Falling as What, falling } from './drops';

/** Milliseconds from one picture of it to the next, and the same while somebody works in another window. */
const [EVERY, RESTING] = [40, 90];
/** As three pens draw it: what is far off, and what is near. */
const PENS = [0.85, 1.25, Infinity];

const mix = (day: number[], night: number[], part: number): string => day.map((v, i) => Math.round(v + (night[i] - v) * part)).join(' ');

/**
 * Rain and snow. They fall on a sheet of their own in front of the picture, so
 * that nothing on the table has to be drawn again for them.
 */
export function Falling() {
  const weather = useAir((s) => s.weather);
  const get = useThree((s) => s.get);
  useEffect(() => {
    if (weather !== 'rain' && weather !== 'snow') return;
    const what: What = weather;
    const sheet = document.createElement('canvas');
    sheet.className = 'falling';
    get().gl.domElement.after(sheet);
    const pen = sheet.getContext('2d')!;
    let next = 0;
    let last = 0;
    const axes = new THREE.Matrix3();
    const draw = (now: number): void => {
      next = requestAnimationFrame(draw);
      if (now - last < (document.hasFocus() ? EVERY : RESTING) - 4) return;
      last = now;
      const { camera, size } = get();
      const { width, height } = size;
      if (sheet.width !== width || sheet.height !== height) [sheet.width, sheet.height] = [width, height];
      else pen.clearRect(0, 0, width, height);
      // what is on a camera's right in the world is the first row of how the world is turned for it
      axes.setFromMatrix4(camera.matrixWorldInverse);
      const e = axes.elements;
      const lens = { width, height, spread: Math.tan(THREE.MathUtils.degToRad((camera as THREE.PerspectiveCamera).fov) / 2), axes: [e[0], e[3], e[6], e[1], e[4], e[7], e[2], e[5], e[8]] };
      const paths = PENS.map(() => new Path2D());
      const night = AIR.uNight.value;
      falling(what, lens, now / 1000, (x, y, fromX, fromY, near, there) => {
        const path = paths[PENS.findIndex((most) => near < most)];
        if (what === 'rain') {
          path.moveTo(fromX, fromY);
          path.lineTo(x, y);
        } else {
          const r = 1.75 * near * there;
          path.moveTo(x + r, y);
          path.arc(x, y, r, 0, 7);
        }
      });
      if (what === 'rain') {
        pen.strokeStyle = `rgb(${mix([58, 52, 48], [196, 212, 238], night)} / ${0.3 - 0.06 * night})`;
        paths.forEach((path, i) => {
          pen.lineWidth = 0.7 + 0.25 * i;
          pen.stroke(path);
        });
      } else {
        pen.fillStyle = `rgb(${mix([255, 255, 255], [214, 224, 244], night)} / 0.94)`;
        pen.strokeStyle = `rgb(${mix([108, 116, 124], [60, 74, 112], night)} / 0.34)`;
        pen.lineWidth = 0.7;
        for (const path of paths) {
          pen.fill(path);
          pen.stroke(path);
        }
      }
    };
    next = requestAnimationFrame(draw);
    return () => {
      cancelAnimationFrame(next);
      sheet.remove();
    };
  }, [weather, get]);
  return null;
}
