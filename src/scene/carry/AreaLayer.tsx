import { useThree } from '@react-three/fiber';
import { useEffect, useLayoutEffect, useMemo } from 'react';
import * as THREE from 'three';
import type { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { type State, tableSeen, useStore } from '../../app/store';
import { namesWithin } from '../../core/moving';
import { isDrawn } from '../../core/roads/drawn';
import { groundOf } from '../../core/terrain/ground';
import { CLICK_SLOP, useCrowd } from '../crowds';
import type { Placed } from '../drawing/crowd';
import { MAT } from '../drawing/look';
import { presses } from '../presses';
import { wholeLook } from '../scenery/looks';
import { buried, plateMark, washed } from '../shown/marks';
import { useGround } from '../terrain/useGround';
import { tinted } from '../track/lying';
import { useGrasp, usePage } from './LiftLayer';

const NONE: readonly string[] = [];
const pickedNow = ({ tool }: State): readonly string[] => (tool.type === 'area' ? tool.picked : NONE);

/** A tint over all that is picked out. Roads that are drawn have one of their own. */
function Picked() {
  const picked = useStore(pickedNow);
  const { pieces, scenery } = useStore((s) => s.layout);
  const ground = useGround();
  const tints = useMemo((): Placed[] => {
    if (!picked.length) return [];
    const names = new Set(picked);
    return [
      ...pieces.flatMap((piece): Placed[] => {
        const { id, def, pose } = piece;
        if (!names.has(id)) return [];
        const tint: Placed = { id, pose, ...tinted('picked over', def, MAT.selected), flat: true };
        return ground.hidesPiece(piece) ? [tint, buried(tint)] : [tint];
      }),
      ...scenery.flatMap((item): Placed[] => {
        const { id, kind, pose } = item;
        if (!names.has(id) || isDrawn(item)) return [];
        const at = { ...pose, z: ground.standing(item) };
        return [
          { id, pose: at, model: plateMark('picked on', kind, MAT.plateSnapped), flat: true },
          washed({ id, pose: at, ...wholeLook(item, ground.under(pose)) }, MAT.selectedAll),
        ];
      }),
    ];
  }, [picked, pieces, scenery, ground]);
  return <primitive object={useCrowd(tints).group} renderOrder={1} />;
}

/** The button is down: where that was in the window, by what, if that is picked out already, and what stays picked out besides whatever is in the frame. */
interface Pressed {
  x: number;
  y: number;
  taken: string | null;
  high: number;
  besides: readonly string[];
}

const seen = new THREE.Vector3();

/** The mouse draws a frame round part of the table. What is picked out already comes off it when it is drawn away. */
function Framing() {
  const controls = useThree((s) => s.controls) as OrbitControls | null;
  const get = useThree((s) => s.get);
  const page = usePage();
  const grasp = useGrasp();
  const over = useStore((s) => s.hovered !== null && pickedNow(s).includes(s.hovered));

  // the left button leaves the camera alone, with Shift as well
  useLayoutEffect(() => {
    if (!controls) return;
    const { mouseButtons } = controls;
    controls.mouseButtons = { ...mouseButtons, LEFT: null };
    return () => void (controls.mouseButtons = mouseButtons);
  }, [controls]);

  useEffect(() => {
    page.style.cursor = over ? 'grab' : 'crosshair';
    return () => void (page.style.cursor = '');
  }, [page, over]);

  useEffect(() => {
    const frame = page.appendChild(Object.assign(document.createElement('div'), { className: 'marquee', hidden: true }));
    let pressed: Pressed | null = null;

    /** Pick out all that is to be seen between the spot where the button went down and this one. */
    const draw = ({ x, y, besides }: Pressed, toX: number, toY: number): void => {
      const [left, right, top, bottom] = [Math.min(x, toX), Math.max(x, toX), Math.min(y, toY), Math.max(y, toY)];
      Object.assign(frame.style, { left: `${left}px`, top: `${top}px`, width: `${right - left}px`, height: `${bottom - top}px` });
      frame.hidden = false;
      const { camera, size } = get();
      const { layout } = tableSeen(useStore.getState());
      const ground = groundOf(layout);
      const isIn = (a: number, b: number, z: number): boolean => {
        seen.set(a, z, -b).project(camera);
        const [u, v] = [((seen.x + 1) / 2) * size.width, ((1 - seen.y) / 2) * size.height];
        return Math.abs(seen.z) < 1 && u >= left && u <= right && v >= top && v <= bottom;
      };
      useStore.getState().pickOut([...besides, ...namesWithin(layout, (item) => ground.standing(item), isIn)]);
    };
    const done = (): void => {
      pressed = null;
      frame.hidden = true;
    };

    const leave = presses.take((id, e) => {
      const { tool } = useStore.getState();
      if (tool.type !== 'area' || e.button !== 0 || e.ctrlKey || e.metaKey) return;
      const { left, top } = page.getBoundingClientRect();
      const taken = !e.shiftKey && id !== null && tool.picked.includes(id) ? id : null;
      pressed = { x: e.clientX - left, y: e.clientY - top, taken, high: e.point.y, besides: e.shiftKey ? tool.picked : NONE };
    });
    const ended = new AbortController();
    const { signal } = ended;
    window.addEventListener('pointermove', ({ clientX, clientY, buttons }) => {
      if (!pressed) return;
      if (!(buttons & 1) || useStore.getState().tool.type !== 'area') return done();
      const { left, top } = page.getBoundingClientRect();
      const [x, y] = [clientX - left, clientY - top];
      if (frame.hidden && Math.hypot(x - pressed.x, y - pressed.y) <= CLICK_SLOP) return;
      presses.spend();
      if (pressed.taken === null) return draw(pressed, x, y);
      grasp(pressed.taken, pressed.high);
      done();
    }, { signal });
    for (const name of ['pointerup', 'pointercancel', 'blur']) window.addEventListener(name, done, { signal });
    window.addEventListener('keydown', ({ key }) => key === 'Escape' && done(), { signal, capture: true });
    return () => {
      leave();
      ended.abort();
      frame.remove();
    };
  }, [page, get, grasp]);
  return null;
}

/** Part of the table is picked out, to be moved or taken away in one go. */
export function AreaLayer() {
  const framing = useStore((s) => s.mode === 'build' && (s.tool.type === 'lift' ? s.tool.back : s.tool).type === 'area');
  return framing && (
    <>
      <Picked />
      <Framing />
    </>
  );
}
